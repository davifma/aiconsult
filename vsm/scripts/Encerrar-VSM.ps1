$ErrorActionPreference = 'Continue'
$VsmRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$FrontendRoot = Join-Path $VsmRoot 'frontend'
$BackendRoot = Join-Path $VsmRoot 'backend'
$script:FailureCount = 0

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

function Stop-OwnedProcess {
    param(
        $Process,
        [string]$ServiceName
    )

    $processId = [int]$Process.ProcessId
    $current = Get-CimInstance Win32_Process -Filter "ProcessId=$processId" -ErrorAction SilentlyContinue
    if ($null -eq $current) {
        Write-Info "$ServiceName PID $processId ja havia sido encerrado."
        return
    }

    try {
        Stop-Process -Id $processId -ErrorAction Stop
    }
    catch {
        $current = Get-CimInstance Win32_Process -Filter "ProcessId=$processId" -ErrorAction SilentlyContinue
        if ($null -eq $current) {
            Write-Info "$ServiceName PID $processId encerrou durante a operacao."
            return
        }
        Write-Host "[VSM] Falha ao encerrar $ServiceName PID ${processId}: $($_.Exception.Message)" -ForegroundColor Red
        $script:FailureCount++
        return
    }

    for ($attempt = 0; $attempt -lt 10; $attempt++) {
        $current = Get-CimInstance Win32_Process -Filter "ProcessId=$processId" -ErrorAction SilentlyContinue
        if ($null -eq $current) {
            Write-Info "$ServiceName encerrado (PID $processId)."
            return
        }
        Start-Sleep -Seconds 1
    }

    $current = Get-CimInstance Win32_Process -Filter "ProcessId=$processId" -ErrorAction SilentlyContinue
    if ($null -ne $current) {
        try {
            Stop-Process -Id $processId -Force -ErrorAction Stop
            Write-Info "$ServiceName encerrado a forca (PID $processId)."
        }
        catch {
            Write-Host "[VSM] Falha ao finalizar $ServiceName PID ${processId}: $($_.Exception.Message)" -ForegroundColor Red
            $script:FailureCount++
        }
    }
}

function Stop-VsmProcesses {
    param(
        [string]$Name,
        [scriptblock]$Predicate,
        [int]$Port
    )

    $processes = @(Get-CimInstance Win32_Process -ErrorAction Stop | Where-Object { & $Predicate $_ })
    if ($processes.Count -eq 0) {
        $listenerIds = @(Get-ListenerIds $Port)
        if ($listenerIds.Count -eq 0) {
            Write-Info "$Name ja estava encerrado."
        }
        else {
            Write-Warning "A porta $Port esta ocupada por PID(s) $($listenerIds -join ', '), sem identificacao como VSM. Nenhum deles foi encerrado."
        }
        return
    }

    foreach ($process in $processes) {
        Stop-OwnedProcess -Process $process -ServiceName $Name
    }
}

function Invoke-SupabaseStop {
    param([string]$ProjectId)

    $dockerCommand = Get-Command docker.exe -ErrorAction SilentlyContinue
    if ($null -eq $dockerCommand) {
        Write-Host '[VSM] docker.exe nao foi encontrado; nao foi possivel verificar o Supabase.' -ForegroundColor Red
        $script:FailureCount++
        return
    }

    $dockerOutput = & $dockerCommand.Source info --format '{{.ServerVersion}}' 2>&1
    if ($LASTEXITCODE -ne 0) {
        Write-Host '[VSM] Docker Engine esta indisponivel; nenhum container foi alterado.' -ForegroundColor Red
        foreach ($line in $dockerOutput) {
            Write-Host (Protect-Output ([string]$line))
        }
        $script:FailureCount++
        return
    }

    $containerOutput = & $dockerCommand.Source ps --format '{{.Names}}' 2>&1
    if ($LASTEXITCODE -ne 0) {
        Write-Host '[VSM] Falha ao listar containers; nenhum container foi alterado.' -ForegroundColor Red
        foreach ($line in $containerOutput) {
            Write-Host (Protect-Output ([string]$line))
        }
        $script:FailureCount++
        return
    }

    $projectPattern = '^supabase_.+_' + [regex]::Escape($ProjectId) + '$'
    $projectContainers = @($containerOutput | Where-Object { ([string]$_).Trim() -match $projectPattern })
    if ($projectContainers.Count -eq 0) {
        Write-Info "Supabase do projeto '$ProjectId' ja estava encerrado."
        return
    }

    $npm = Get-Command npm.cmd -ErrorAction SilentlyContinue
    if ($null -eq $npm) {
        Write-Host '[VSM] npm.cmd nao foi encontrado; nao foi possivel encerrar o Supabase pelo CLI.' -ForegroundColor Red
        $script:FailureCount++
        return
    }

    Write-Info "Encerrando somente o Supabase do projeto '$ProjectId'. Os volumes de dados serao preservados."
    Push-Location $VsmRoot
    try {
        $output = & $npm.Source exec --yes --package=supabase@3.5.0 -- supabase stop --project-id $ProjectId 2>&1
        $exitCode = $LASTEXITCODE
    }
    finally {
        Pop-Location
    }

    foreach ($line in $output) {
        Write-Host (Protect-Output ([string]$line))
    }
    if ($exitCode -ne 0) {
        Write-Host "Supabase CLI stop falhou (codigo $exitCode)." -ForegroundColor Red
        $script:FailureCount++
        return
    }

    $running = & $dockerCommand.Source ps --format '{{.Names}}' 2>&1
    $stillRunning = @($running | Where-Object { ([string]$_).Trim() -match $projectPattern })
    if ($stillRunning.Count -gt 0) {
        Write-Host "Ainda ha containers VSM em execucao: $($stillRunning -join ', ')" -ForegroundColor Red
        $script:FailureCount++
    }
    else {
        Write-Info 'Supabase VSM encerrado; os dados locais foram mantidos.'
    }
}

try {
    Write-Info "Encerrando processos pertencentes a $VsmRoot."
    Stop-VsmProcesses -Name 'Frontend Vite' -Predicate { param($p) Test-FrontendProcess $p } -Port 5173
    Stop-VsmProcesses -Name 'Backend Uvicorn' -Predicate { param($p) Test-BackendProcess $p } -Port 8000

    $configPath = Join-Path $VsmRoot 'supabase\config.toml'
    $configText = Get-Content -LiteralPath $configPath -Raw -ErrorAction Stop
    $projectMatch = [regex]::Match($configText, '(?m)^\s*project_id\s*=\s*"([^"]+)"')
    if (-not $projectMatch.Success) {
        throw 'project_id nao foi encontrado em supabase/config.toml.'
    }
    Invoke-SupabaseStop -ProjectId $projectMatch.Groups[1].Value

    $docker = Get-Command docker.exe -ErrorAction SilentlyContinue
    if ($null -ne $docker) {
        $dockerVersion = & $docker.Source info --format '{{.ServerVersion}}' 2>&1
        if ($LASTEXITCODE -eq 0) {
            Write-Info "Docker Desktop permanece ativo (Engine $([string]($dockerVersion | Select-Object -Last 1)))."
        }
    }

    if ($script:FailureCount -gt 0) {
        throw "$script:FailureCount operacao(oes) de encerramento falhou(falharam)."
    }
    Write-Info 'Encerramento do VSM concluido.'
    exit 0
}
catch {
    Write-Host "[VSM] FALHA: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}
