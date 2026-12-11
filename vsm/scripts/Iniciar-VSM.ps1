[CmdletBinding()]
param(
    [switch]$NoBrowser
)

$ErrorActionPreference = 'Continue'
$VsmRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$FrontendRoot = Join-Path $VsmRoot 'frontend'
$BackendRoot = Join-Path $VsmRoot 'backend'
$RuntimeRoot = Join-Path $VsmRoot '.vsm-runtime'
$script:LastHttpError = 'Nenhuma resposta HTTP recebida.'

function Write-Info {
    param([string]$Message)
    Write-Host "[VSM] $Message" -ForegroundColor Cyan
}

function Protect-Output {
    param([string]$Text)

    $safe = $Text
    $safe = $safe -replace '(?i)"(ANON_KEY|SERVICE_ROLE_KEY|PUBLISHABLE_KEY|SECRET_KEY|JWT_SECRET|POSTGRES_PASSWORD|S3_PROTOCOL_ACCESS_KEY_ID|S3_PROTOCOL_ACCESS_KEY_SECRET)"\s*:\s*"[^"]*"', '"$1":"[REDACTED]"'
    $safe = $safe -replace '(?i)\b(?:sb_secret|sb_publishable)_[A-Za-z0-9_-]+', '[REDACTED]'
    $safe = $safe -replace 'eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+', '[REDACTED-JWT]'
    $safe = $safe -replace '(?i)(postgresql?://[^:\s]+:)[^@\s]+(@)', '$1[REDACTED]$2'
    $safe = $safe -replace '(?i)\b([A-Z0-9_]*(?:KEY|SECRET|PASSWORD|TOKEN)[A-Z0-9_]*\s*=\s*)[^\s,]+', '$1[REDACTED]'
    return $safe
}

function Invoke-NativeChecked {
    param(
        [string]$Executable,
        [string[]]$Arguments,
        [string]$WorkingDirectory,
        [string]$Description
    )

    Push-Location $WorkingDirectory
    try {
        $output = & $Executable @Arguments 2>&1
        $exitCode = $LASTEXITCODE
    }
    finally {
        Pop-Location
    }

    foreach ($line in $output) {
        Write-Host ([string]$line)
    }

    if ($exitCode -ne 0) {
        throw "$Description falhou (codigo $exitCode)."
    }
}

function Invoke-Supabase {
    param(
        [string]$Command,
        [string[]]$Arguments = @()
    )

    $npm = Get-Command npm.cmd -ErrorAction SilentlyContinue
    if ($null -eq $npm) {
        throw 'npm.cmd nao foi encontrado no PATH.'
    }

    $cliArguments = @(
        'exec',
        '--yes',
        '--package=supabase@3.5.0',
        '--',
        'supabase',
        $Command
    ) + $Arguments

    Push-Location $VsmRoot
    try {
        $output = & $npm.Source @cliArguments 2>&1
        $exitCode = $LASTEXITCODE
    }
    finally {
        Pop-Location
    }

    foreach ($line in $output) {
        Write-Host (Protect-Output ([string]$line))
    }

    if ($exitCode -ne 0) {
        throw "Supabase CLI '$Command' falhou (codigo $exitCode)."
    }
}

function Get-SectionValue {
    param(
        [string]$ConfigText,
        [string]$Section,
        [string]$Key
    )

    $sectionPattern = '(?ms)^\[' + [regex]::Escape($Section) + '\]\s*(.*?)(?=^\[|\z)'
    $sectionMatch = [regex]::Match($ConfigText, $sectionPattern)
    if (-not $sectionMatch.Success) {
        throw "A secao [$Section] nao existe em supabase/config.toml."
    }

    $keyPattern = '(?m)^\s*' + [regex]::Escape($Key) + '\s*=\s*(\d+)'
    $keyMatch = [regex]::Match($sectionMatch.Groups[1].Value, $keyPattern)
    if (-not $keyMatch.Success) {
        throw "A chave '$Key' nao foi encontrada na secao [$Section]."
    }

    return [int]$keyMatch.Groups[1].Value
}

function Get-ListenerIds {
    param([int]$Port)

    $connections = @(Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue)
    $ids = @()
    foreach ($connection in $connections) {
        $id = [int]$connection.OwningProcess
        if ($ids -notcontains $id) {
            $ids += $id
        }
    }
    return $ids
}

function Test-FrontendProcess {
    param($Process)

    $commandLine = [string]$Process.CommandLine
    return (
        $commandLine.IndexOf($FrontendRoot, [StringComparison]::OrdinalIgnoreCase) -ge 0 -and
        $commandLine -match '(?i)vite[\\/]+bin[\\/]+vite\.js'
    )
}

function Test-BackendProcess {
    param($Process)

    $pythonPath = Join-Path $BackendRoot '.venv\Scripts\python.exe'
    $executablePath = [string]$Process.ExecutablePath
    $commandLine = [string]$Process.CommandLine
    if ($executablePath.Equals($pythonPath, [StringComparison]::OrdinalIgnoreCase) -and
        $commandLine -match '(?i)-m\s+uvicorn\s+app\.main:app') {
        return $true
    }

    if ($commandLine -notmatch '(?i)-m\s+uvicorn\s+app\.main:app') {
        return $false
    }

    $parent = Get-CimInstance Win32_Process -Filter "ProcessId=$($Process.ParentProcessId)" -ErrorAction SilentlyContinue
    return (
        $null -ne $parent -and
        ([string]$parent.ExecutablePath).Equals($pythonPath, [StringComparison]::OrdinalIgnoreCase) -and
        [string]$parent.CommandLine -match '(?i)-m\s+uvicorn\s+app\.main:app'
    )
}

function Find-OwnedProcesses {
    param([scriptblock]$Predicate)

    $allProcesses = @(Get-CimInstance Win32_Process -ErrorAction Stop)
    $matches = @($allProcesses | Where-Object { & $Predicate $_ })
    $matchIds = @($matches | ForEach-Object { [int]$_.ProcessId })
    return @($matches | Where-Object { $matchIds -notcontains [int]$_.ParentProcessId })
}

function Test-Http200 {
    param([string]$Uri)

    try {
        $response = Invoke-WebRequest -Uri $Uri -UseBasicParsing -TimeoutSec 5 -ErrorAction Stop
        if ([int]$response.StatusCode -eq 200) {
            $script:LastHttpError = ''
            return $true
        }
        $script:LastHttpError = "HTTP $([int]$response.StatusCode)"
        return $false
    }
    catch {
        $script:LastHttpError = $_.Exception.Message
        return $false
    }
}

function Wait-ForHttp200 {
    param(
        [string]$Name,
        [string]$Uri,
        [int]$TimeoutSeconds = 90
    )

    $deadline = (Get-Date).AddSeconds($TimeoutSeconds)
    while ((Get-Date) -lt $deadline) {
        if (Test-Http200 $Uri) {
            Write-Info "$Name disponivel: $Uri"
            return
        }
        Start-Sleep -Seconds 2
    }

    throw "$Name nao respondeu HTTP 200 em $Uri. Ultimo erro: $script:LastHttpError"
}

function Test-ExistingLocalService {
    param(
        [string]$Name,
        [int]$Port,
        [string]$Uri,
        [scriptblock]$Predicate
    )

    $listenerIds = @(Get-ListenerIds $Port)
    if ($listenerIds.Count -gt 0) {
        if ($listenerIds.Count -gt 1) {
            throw "A porta $Port tem varios processos ouvindo; nenhum processo foi alterado."
        }

        $listener = Get-CimInstance Win32_Process -Filter "ProcessId=$($listenerIds[0])" -ErrorAction SilentlyContinue
        if ($null -eq $listener -or -not (& $Predicate $listener)) {
            throw "A porta $Port esta ocupada por outro processo. Ele nao sera encerrado."
        }

        Wait-ForHttp200 -Name $Name -Uri $Uri
        Write-Info "$Name ja estava em execucao; nenhuma instancia adicional foi iniciada."
        return $true
    }

    $ownedProcesses = @(Find-OwnedProcesses $Predicate)
    if ($ownedProcesses.Count -gt 1) {
        throw "Foram encontrados $($ownedProcesses.Count) processos VSM para $Name. Nenhum processo foi encerrado."
    }
    if ($ownedProcesses.Count -eq 1) {
        Wait-ForHttp200 -Name $Name -Uri $Uri
        Write-Info "$Name ja estava iniciando; nenhuma instancia adicional foi criada."
        return $true
    }

    return $false
}

function Get-DockerServerVersion {
    param([string]$DockerPath)

    $output = & $DockerPath info --format '{{.ServerVersion}}' 2>&1
    $exitCode = $LASTEXITCODE
    if ($exitCode -eq 0) {
        return [string]($output | Select-Object -Last 1)
    }

    $script:LastDockerError = (($output | ForEach-Object { [string]$_ }) -join ' ')
    return ''
}

function Ensure-Docker {
    $dockerCommand = Get-Command docker.exe -ErrorAction SilentlyContinue
    if ($null -eq $dockerCommand) {
        throw 'docker.exe nao foi encontrado no PATH.'
    }

    $dockerPath = $dockerCommand.Source
    $version = Get-DockerServerVersion $dockerPath
    if ($version) {
        Write-Info "Docker Engine disponivel: $version"
        return $dockerPath
    }

    $desktopPath = Join-Path $env:ProgramFiles 'Docker\Docker\Docker Desktop.exe'
    if (-not (Test-Path -LiteralPath $desktopPath)) {
        throw "Docker Engine nao respondeu e o Docker Desktop nao foi encontrado em $desktopPath. Ultimo erro: $script:LastDockerError"
    }

    Write-Info 'Docker Engine indisponivel. Iniciando o Docker Desktop...'
    try {
        Start-Process -FilePath $desktopPath -ErrorAction Stop | Out-Null
    }
    catch {
        throw "Nao foi possivel iniciar o Docker Desktop: $($_.Exception.Message)"
    }

    for ($attempt = 0; $attempt -lt 60; $attempt++) {
        Start-Sleep -Seconds 3
        $version = Get-DockerServerVersion $dockerPath
        if ($version) {
            Write-Info "Docker Engine disponivel: $version"
            return $dockerPath
        }
    }

    throw "Docker Engine nao ficou pronto apos 180 segundos. Ultimo erro: $script:LastDockerError"
}

function Get-SupabaseLocalEnvironment {
    $npm = Get-Command npm.cmd -ErrorAction SilentlyContinue
    if ($null -eq $npm) {
        throw 'npm.cmd nao foi encontrado no PATH.'
    }

    $cliArguments = @(
        'exec',
        '--yes',
        '--package=supabase@3.5.0',
        '--',
        'supabase',
        'status',
        '--output',
        'env'
    )

    Push-Location $VsmRoot
    try {
        $output = & $npm.Source @cliArguments 2>&1
        $exitCode = $LASTEXITCODE
    }
    finally {
        Pop-Location
    }

    if ($exitCode -ne 0) {
        throw "Nao foi possivel consultar a configuracao do Supabase local (codigo $exitCode)."
    }

    $values = @{}
    foreach ($line in $output) {
        $text = [string]$line
        if ($text -match '^\s*([A-Z0-9_]+)="?(.*?)"?\s*$') {
            $values[$Matches[1]] = $Matches[2]
        }
    }

    foreach ($requiredName in @('API_URL', 'ANON_KEY', 'SERVICE_ROLE_KEY')) {
        if (-not $values.ContainsKey($requiredName) -or -not $values[$requiredName]) {
            throw "A configuracao local do Supabase esta incompleta ($requiredName ausente)."
        }
    }

    return $values
}

function Ensure-BootstrapSecret {
    $secretPath = Join-Path $RuntimeRoot 'bootstrap-code'
    if (-not (Test-Path -LiteralPath $secretPath)) {
        $randomBytes = New-Object byte[] 32
        $randomGenerator = [System.Security.Cryptography.RandomNumberGenerator]::Create()
        try {
            $randomGenerator.GetBytes($randomBytes)
            $bootstrapCode = [Convert]::ToBase64String($randomBytes).TrimEnd('=').Replace('+', '-').Replace('/', '_')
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

    return [System.IO.File]::ReadAllText($secretPath).Trim()
}

function Sync-FrontendLocalEnv {
    param([hashtable]$SupabaseValues)

    $frontendEnvironment = Join-Path $FrontendRoot '.env.local'
    $frontendEnvContent = @"
VITE_SUPABASE_URL=$($SupabaseValues['API_URL'])
VITE_SUPABASE_ANON_KEY=$($SupabaseValues['ANON_KEY'])
"@
    [System.IO.File]::WriteAllText(
        $frontendEnvironment,
        $frontendEnvContent,
        (New-Object System.Text.UTF8Encoding($false))
    )
}

function Start-Frontend {
    param(
        [int]$Port,
        [hashtable]$SupabaseValues
    )

    Sync-FrontendLocalEnv -SupabaseValues $SupabaseValues

    $uri = "http://127.0.0.1:$Port/"
    if (Test-ExistingLocalService -Name 'Frontend' -Port $Port -Uri $uri -Predicate { param($p) Test-FrontendProcess $p }) {
        return
    }

    $viteCli = Join-Path $FrontendRoot 'node_modules\vite\bin\vite.js'
    if (-not (Test-Path -LiteralPath $viteCli)) {
        $npm = Get-Command npm.cmd -ErrorAction SilentlyContinue
        if ($null -eq $npm) {
            throw 'npm.cmd nao foi encontrado; nao foi possivel instalar as dependencias do frontend.'
        }
        Invoke-NativeChecked -Executable $npm.Source -Arguments @('ci') -WorkingDirectory $FrontendRoot -Description 'Instalacao do frontend (npm ci)'
    }

    if (-not (Test-Path -LiteralPath $viteCli)) {
        throw "O executavel local do Vite nao existe: $viteCli"
    }

    $node = Get-Command node.exe -ErrorAction SilentlyContinue
    if ($null -eq $node) {
        throw 'node.exe nao foi encontrado no PATH.'
    }

    $logId = Get-Date -Format 'yyyyMMdd-HHmmss'
    $stdout = Join-Path $RuntimeRoot "frontend-$logId.out.log"
    $stderr = Join-Path $RuntimeRoot "frontend-$logId.err.log"
    $arguments = '"' + $viteCli + '" --host 127.0.0.1 --port ' + $Port + ' --strictPort'
    try {
        $process = Start-Process -FilePath $node.Source -ArgumentList $arguments -WorkingDirectory $FrontendRoot -RedirectStandardOutput $stdout -RedirectStandardError $stderr -WindowStyle Hidden -PassThru -ErrorAction Stop
    }
    catch {
        throw "Nao foi possivel iniciar o Vite: $($_.Exception.Message)"
    }

    Write-Info "Frontend iniciado pelo processo Vite PID $($process.Id)."
    try {
        Wait-ForHttp200 -Name 'Frontend' -Uri $uri
    }
    catch {
        if (Test-Path -LiteralPath $stderr) {
            Get-Content -LiteralPath $stderr -Tail 20 | ForEach-Object { Write-Host (Protect-Output ([string]$_)) }
        }
        throw
    }
}

function Start-Backend {
    param(
        [int]$Port,
        [hashtable]$SupabaseValues,
        [string]$BootstrapCode
    )

    $uri = "http://127.0.0.1:$Port/health"
    $setupStatusUri = "http://127.0.0.1:$Port/api/consultant/setup-status"
    if (Test-ExistingLocalService -Name 'Backend' -Port $Port -Uri $uri -Predicate { param($p) Test-BackendProcess $p }) {
        if (Test-Http200 $setupStatusUri) {
            Write-Info "Backend confirmado com comunicacao ativa com o Supabase local: $setupStatusUri"
            return
        }
        Write-Info 'Backend existente nao respondeu HTTP 200 em /api/consultant/setup-status; reiniciando apenas o processo VSM com a configuracao atual...'
        $staleProcesses = @(Find-OwnedProcesses { param($p) Test-BackendProcess $p })
        foreach ($stale in $staleProcesses) {
            Stop-Process -Id ([int]$stale.ProcessId) -Force -ErrorAction SilentlyContinue
        }
        Start-Sleep -Seconds 1
    }

    $uv = Get-Command uv.exe -ErrorAction SilentlyContinue
    if ($null -eq $uv) {
        throw 'uv.exe nao foi encontrado no PATH; instale uv antes de iniciar o backend.'
    }

    Invoke-NativeChecked -Executable $uv.Source -Arguments @('sync', '--locked') -WorkingDirectory $BackendRoot -Description 'Sincronizacao do backend (uv sync --locked)'

    $python = Join-Path $BackendRoot '.venv\Scripts\python.exe'
    if (-not (Test-Path -LiteralPath $python)) {
        throw "O ambiente Python do backend nao foi criado: $python"
    }

    $logId = Get-Date -Format 'yyyyMMdd-HHmmss'
    $stdout = Join-Path $RuntimeRoot "backend-$logId.out.log"
    $stderr = Join-Path $RuntimeRoot "backend-$logId.err.log"
    $arguments = '-m uvicorn app.main:app --host 127.0.0.1 --port ' + $Port
    try {
        $env:VSM_SUPABASE_URL = $SupabaseValues['API_URL']
        $env:VSM_SUPABASE_ANON_KEY = $SupabaseValues['ANON_KEY']
        $env:VSM_SUPABASE_SERVICE_ROLE_KEY = $SupabaseValues['SERVICE_ROLE_KEY']
        $env:VSM_INITIAL_CONSULTANT_CODE = $BootstrapCode
        $env:VSM_ENV = 'development'
        $process = Start-Process -FilePath $python -ArgumentList $arguments -WorkingDirectory $BackendRoot -RedirectStandardOutput $stdout -RedirectStandardError $stderr -WindowStyle Hidden -PassThru -ErrorAction Stop
    }
    catch {
        throw "Nao foi possivel iniciar o backend: $($_.Exception.Message)"
    }
    finally {
        $env:VSM_SUPABASE_URL = $null
        $env:VSM_SUPABASE_ANON_KEY = $null
        $env:VSM_SUPABASE_SERVICE_ROLE_KEY = $null
        $env:VSM_INITIAL_CONSULTANT_CODE = $null
        $env:VSM_ENV = $null
    }

    Write-Info "Backend iniciado pelo processo Uvicorn PID $($process.Id)."
    try {
        Wait-ForHttp200 -Name 'Backend' -Uri $uri
        Wait-ForHttp200 -Name 'Backend (Supabase)' -Uri $setupStatusUri
    }
    catch {
        if (Test-Path -LiteralPath $stderr) {
            Get-Content -LiteralPath $stderr -Tail 20 | ForEach-Object { Write-Host (Protect-Output ([string]$_)) }
        }
        throw
    }
}

try {
    New-Item -ItemType Directory -Path $RuntimeRoot -Force -ErrorAction Stop | Out-Null

    $expectedNode = (Get-Content -LiteralPath (Join-Path $VsmRoot '.nvmrc') -Raw -ErrorAction Stop).Trim()
    $nodeCommand = Get-Command node.exe -ErrorAction SilentlyContinue
    if ($null -eq $nodeCommand) {
        throw 'node.exe nao foi encontrado no PATH.'
    }
    $nodeOutput = & $nodeCommand.Source --version 2>&1
    $nodeExitCode = $LASTEXITCODE
    if ($nodeExitCode -ne 0) {
        throw 'Nao foi possivel consultar a versao do Node.js.'
    }
    $actualNode = ([string]($nodeOutput | Select-Object -Last 1)).Trim() -replace '^v', ''
    if ($actualNode -ne $expectedNode) {
        throw "Node.js $actualNode esta ativo; o ambiente VSM espera $expectedNode conforme .nvmrc. A versao global nao sera alterada."
    }
    Write-Info "Node.js $actualNode corresponde a versao esperada do VSM."

    $dockerPath = Ensure-Docker
    $configPath = Join-Path $VsmRoot 'supabase\config.toml'
    $configText = Get-Content -LiteralPath $configPath -Raw -ErrorAction Stop
    $projectMatch = [regex]::Match($configText, '(?m)^\s*project_id\s*=\s*"([^"]+)"')
    if (-not $projectMatch.Success) {
        throw 'project_id nao foi encontrado em supabase/config.toml.'
    }
    $projectId = $projectMatch.Groups[1].Value
    $apiPort = Get-SectionValue -ConfigText $configText -Section 'api' -Key 'port'
    $databasePort = Get-SectionValue -ConfigText $configText -Section 'db' -Key 'port'
    $studioPort = Get-SectionValue -ConfigText $configText -Section 'studio' -Key 'port'
    $backendPort = 8000
    $frontendPort = 5173
    $mailpitPort = 54324

    Write-Info "Iniciando Supabase local para o projeto '$projectId'..."
    Invoke-Supabase -Command 'start'

    $databaseContainer = "supabase_db_$projectId"
    $pgOutput = & $dockerPath exec $databaseContainer pg_isready -U postgres -d postgres 2>&1
    $pgExitCode = $LASTEXITCODE
    foreach ($line in $pgOutput) {
        Write-Host ([string]$line)
    }
    if ($pgExitCode -ne 0) {
        throw "PostgreSQL nao esta pronto no container $databaseContainer (codigo $pgExitCode)."
    }
    Write-Info "PostgreSQL disponivel na porta $databasePort."

    Wait-ForHttp200 -Name 'Auth' -Uri "http://127.0.0.1:$apiPort/auth/v1/health"
    Wait-ForHttp200 -Name 'API' -Uri "http://127.0.0.1:$apiPort/rest/v1/"
    Wait-ForHttp200 -Name 'Storage' -Uri "http://127.0.0.1:$apiPort/storage/v1/status"
    Wait-ForHttp200 -Name 'Supabase Studio' -Uri "http://127.0.0.1:$studioPort/"
    Wait-ForHttp200 -Name 'Mailpit' -Uri "http://127.0.0.1:$mailpitPort/"

    $supabaseValues = Get-SupabaseLocalEnvironment
    $bootstrapCode = Ensure-BootstrapSecret

    Start-Backend -Port $backendPort -SupabaseValues $supabaseValues -BootstrapCode $bootstrapCode
    Wait-ForHttp200 -Name 'Documentacao do backend' -Uri "http://127.0.0.1:$backendPort/docs"
    Start-Frontend -Port $frontendPort -SupabaseValues $supabaseValues

    $frontendCount = @(Find-OwnedProcesses { param($p) Test-FrontendProcess $p }).Count
    $backendCount = @(Find-OwnedProcesses { param($p) Test-BackendProcess $p }).Count
    if ($frontendCount -ne 1 -or $backendCount -ne 1) {
        throw "Contagem inesperada de processos VSM: frontend=$frontendCount, backend=$backendCount."
    }
    Write-Info 'Processos confirmados: um frontend Vite e um backend Uvicorn.'

    $vectorContainer = "supabase_vector_$projectId"
    $vectorState = & $dockerPath inspect --format '{{.State.Status}}' $vectorContainer 2>&1
    if ($LASTEXITCODE -eq 0 -and [string]($vectorState | Select-Object -Last 1) -ne 'running') {
        Write-Warning "Pendencia de observabilidade: o coletor Vector esta '$([string]($vectorState | Select-Object -Last 1))'. Nao foi alterado."
    }

    if ($NoBrowser) {
        Write-Info 'A opcao -NoBrowser foi informada; nenhuma pagina foi aberta.'
    }
    else {
        $pages = @(
            "http://127.0.0.1:$frontendPort/",
            "http://127.0.0.1:$backendPort/docs",
            "http://127.0.0.1:$studioPort/",
            "http://127.0.0.1:$mailpitPort/"
        )
        foreach ($page in $pages) {
            try {
                Start-Process -FilePath $page -ErrorAction Stop | Out-Null
                Write-Info "Pagina aberta: $page"
            }
            catch {
                throw "Nao foi possivel abrir $page no navegador padrao: $($_.Exception.Message)"
            }
        }
    }

    Write-Info 'VSM iniciado e validado.'
    Write-Info 'Para encerrar, use scripts\Encerrar-VSM.cmd. O Docker Desktop permanecera ativo.'
    exit 0
}
catch {
    Write-Host "[VSM] FALHA: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}
