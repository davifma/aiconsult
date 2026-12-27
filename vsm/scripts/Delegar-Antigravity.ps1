[CmdletBinding()]
param(
    [Parameter(Mandatory)][ValidateSet('RED','GREEN','CORRECAO','DIAGNOSTICO')]
    [string]$Etapa,
    [Parameter(Mandatory)][ValidateNotNullOrEmpty()][string]$Pedido,
    [string]$Python = "$HOME\OneDrive\Documentos\ChatGPT\Consultoria agentica\.venv-antigravity\Scripts\python.exe"
)

$ErrorActionPreference = 'Stop'
$previousKey = $env:GEMINI_API_KEY
$previousEncoding = $OutputEncoding
Push-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
try {
    if (!(Test-Path -LiteralPath $Python -PathType Leaf)) { throw 'Python do Antigravity ausente.' }
    if (![string]::IsNullOrWhiteSpace($Pedido)) {
        $request = @{stage=$Etapa; task=$Pedido} | ConvertTo-Json -Compress
    } else { throw 'Pedido vazio.' }
    $secret = Import-Clixml -LiteralPath "$env:LOCALAPPDATA\gemini-antigravity-key.xml"
    if ($secret -isnot [Security.SecureString] -or !$secret.Length) { throw 'SecureString invalida.' }
    $OutputEncoding = [Text.UTF8Encoding]::new($false)
    $env:GEMINI_API_KEY = [Net.NetworkCredential]::new('', $secret).Password
    $response = $request | & $Python -I -B "$PSScriptRoot\delegar_antigravity.py"
    if ($LASTEXITCODE -ne 0 -or !$response) { throw 'Falha no processo Python do SDK.' }
    $result = $response | ConvertFrom-Json
    if ($result.error) { throw $result.error }
    $result.answer
} finally {
    $env:GEMINI_API_KEY = $previousKey
    $OutputEncoding = $previousEncoding
    Pop-Location
}
