$ErrorActionPreference = "Stop"

$repositoryRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$backendRoot = Join-Path $repositoryRoot "backend"
$frontendRoot = Join-Path $repositoryRoot "frontend"
$runtimeRoot = Join-Path $repositoryRoot ".vsm-runtime"
$secretPath = Join-Path $runtimeRoot "bootstrap-code"
$frontendEnvironment = Join-Path $frontendRoot ".env.local"
$backendOutput = Join-Path $runtimeRoot "backend.out.log"
$backendError = Join-Path $runtimeRoot "backend.err.log"
$frontendOutput = Join-Path $runtimeRoot "frontend.out.log"
$frontendError = Join-Path $runtimeRoot "frontend.err.log"

[void][System.IO.Directory]::CreateDirectory($runtimeRoot)

$statusLines = & $env:ComSpec /d /c "npm.cmd exec --offline --yes --package=supabase@3.5.0 -- supabase status --output env 2>&1"
if ($LASTEXITCODE -ne 0) {
    throw "Nao foi possivel consultar a configuracao do Supabase local. Inicie o stack local e tente novamente."
}

$supabaseValues = @{}
foreach ($line in $statusLines) {
    if ($line -match '^([A-Z0-9_]+)="?(.*?)"?$') {
        $supabaseValues[$Matches[1]] = $Matches[2]
    }
}

foreach ($requiredName in @("API_URL", "ANON_KEY", "SERVICE_ROLE_KEY")) {
    if (-not $supabaseValues.ContainsKey($requiredName) -or -not $supabaseValues[$requiredName]) {
        throw "A configuracao local do Supabase esta incompleta ($requiredName ausente)."
    }
}

if (-not (Test-Path $secretPath)) {
    $randomBytes = New-Object byte[] 32
    $randomGenerator = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try {
        $randomGenerator.GetBytes($randomBytes)
        $bootstrapCode = [Convert]::ToBase64String($randomBytes).TrimEnd("=").Replace("+", "-").Replace("/", "_")
        [System.IO.File]::WriteAllText(
            $secretPath,
            $bootstrapCode,
            (New-Object System.Text.UTF8Encoding($false))
        )
    }
    finally {
        [Array]::Clear($randomBytes, 0, $randomBytes.Length)
        $randomGenerator.Dispose()
    }
}

$currentIdentity = [System.Security.Principal.WindowsIdentity]::GetCurrent()
$secretAcl = New-Object System.Security.AccessControl.FileSecurity
$secretAcl.SetAccessRuleProtection($true, $false)
$secretRule = New-Object System.Security.AccessControl.FileSystemAccessRule(
    $currentIdentity.User,
    [System.Security.AccessControl.FileSystemRights]::FullControl,
    [System.Security.AccessControl.AccessControlType]::Allow
)
$secretAcl.SetAccessRule($secretRule)
[System.IO.File]::SetAccessControl($secretPath, $secretAcl)

$env:VSM_SUPABASE_URL = $supabaseValues["API_URL"]
$env:VSM_SUPABASE_ANON_KEY = $supabaseValues["ANON_KEY"]
$env:VSM_SUPABASE_SERVICE_ROLE_KEY = $supabaseValues["SERVICE_ROLE_KEY"]
$env:VSM_INITIAL_CONSULTANT_CODE = [System.IO.File]::ReadAllText($secretPath).Trim()

$frontendEnvContent = @"
VITE_SUPABASE_URL=$($supabaseValues["API_URL"])
VITE_SUPABASE_ANON_KEY=$($supabaseValues["ANON_KEY"])
"@
[System.IO.File]::WriteAllText(
    $frontendEnvironment,
    $frontendEnvContent,
    (New-Object System.Text.UTF8Encoding($false))
)

$python = Join-Path $backendRoot ".venv\Scripts\python.exe"
if (-not (Test-Path $python)) {
    throw "O ambiente Python local nao foi encontrado em backend\.venv. Use o ambiente de desenvolvimento ja configurado."
}

function Stop-VsmListenerIfPresent {
    param(
        [int]$Port,
        [string]$ExpectedPath
    )

    $connections = Get-NetTCPConnection -State Listen -LocalPort $Port -ErrorAction SilentlyContinue
    foreach ($connection in $connections) {
        $processId = [int]$connection.OwningProcess
        $processInfo = Get-CimInstance Win32_Process -Filter "ProcessId = $processId"
        if (
            -not $processInfo -or
            $processInfo.CommandLine.IndexOf(
                $ExpectedPath,
                [System.StringComparison]::OrdinalIgnoreCase
            ) -lt 0
        ) {
            throw "A porta $Port ja esta ocupada por um processo que nao pertence a este workspace."
        }
        Stop-Process -Id $processId -Force
    }
}

Stop-VsmListenerIfPresent -Port 8000 -ExpectedPath $backendRoot
Stop-VsmListenerIfPresent -Port 5173 -ExpectedPath $frontendRoot

Start-Process `
    -FilePath $python `
    -ArgumentList @(
        "-m", "uvicorn", "app.main:app",
        "--app-dir", $backendRoot,
        "--host", "127.0.0.1",
        "--port", "8000"
    ) `
    -WorkingDirectory $backendRoot `
    -RedirectStandardOutput $backendOutput `
    -RedirectStandardError $backendError `
    -WindowStyle Hidden | Out-Null

$env:VSM_SUPABASE_URL = $null
$env:VSM_SUPABASE_ANON_KEY = $null
$env:VSM_SUPABASE_SERVICE_ROLE_KEY = $null
$env:VSM_INITIAL_CONSULTANT_CODE = $null

$frontendCommand = "npm.cmd --prefix `"$frontendRoot`" run dev"
Start-Process `
    -FilePath $env:ComSpec `
    -ArgumentList @("/d", "/c", $frontendCommand) `
    -WorkingDirectory $repositoryRoot `
    -RedirectStandardOutput $frontendOutput `
    -RedirectStandardError $frontendError `
    -WindowStyle Hidden | Out-Null

$backendReady = $false
$frontendReady = $false
for ($attempt = 0; $attempt -lt 30; $attempt++) {
    Start-Sleep -Milliseconds 500
    try {
        $health = Invoke-RestMethod -Uri "http://127.0.0.1:8000/health" -TimeoutSec 2
        $setupStatus = Invoke-WebRequest -Uri "http://127.0.0.1:8000/api/consultant/setup-status" -UseBasicParsing -TimeoutSec 2
        $backendReady = ($health.status -eq "ok") -and ($setupStatus.StatusCode -eq 200)
    }
    catch {
        $backendReady = $false
    }
    try {
        $frontendResponse = Invoke-WebRequest -Uri "http://127.0.0.1:5173" -TimeoutSec 2
        $frontendReady = $frontendResponse.StatusCode -eq 200
    }
    catch {
        $frontendReady = $false
    }
    if ($backendReady -and $frontendReady) {
        break
    }
}

if (-not $backendReady -or -not $frontendReady) {
    throw "O ambiente VSM nao iniciou corretamente. Consulte os logs locais em .vsm-runtime."
}

Write-Output "Aplicacao local disponivel em http://127.0.0.1:5173"
Write-Output "Backend local disponivel em http://127.0.0.1:8000"
Write-Output "O codigo de configuracao esta protegido em .vsm-runtime\bootstrap-code."
