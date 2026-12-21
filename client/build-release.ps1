$ErrorActionPreference = 'Stop'

$clientRoot = $PSScriptRoot
$configRoot = Join-Path $clientRoot 'config'
$assetsRoot = Join-Path $clientRoot 'assets'
$distRoot = Join-Path $clientRoot 'dist'
$unpackedApp = Join-Path $distRoot 'win-unpacked'
$releaseRoot = Join-Path $clientRoot 'release'
$manifestPath = Join-Path $clientRoot 'package.json'

if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
    throw 'npm is required on the build machine. Install Node.js, then run this script again.'
}
if (-not (Test-Path (Join-Path $configRoot 'map\world-map.png'))) {
    throw 'Missing config\map\world-map.png.'
}
if (-not (Test-Path (Join-Path $configRoot 'population-limits.json'))) {
    throw 'Missing config\population-limits.json.'
}
if (-not (Test-Path $assetsRoot)) {
    throw 'Missing assets folder.'
}

$manifest = Get-Content -LiteralPath $manifestPath -Raw | ConvertFrom-Json
if ($manifest.name -ne 'client' -or $manifest.main -ne 'src/main.js') {
    throw 'This script only packages the Electron client in this directory.'
}

$zipName = 'TheIsle-Nerf-Dash-{0}-win-x64.zip' -f $manifest.version
$zipPath = Join-Path $releaseRoot $zipName
$stagingRoot = Join-Path $env:TEMP (
    'TheIsle-Nerf-Dash-release-{0}' -f [Guid]::NewGuid().ToString('N')
)

function Stop-WorkspaceElectronProcesses {
    $electronRoot = Join-Path $clientRoot 'node_modules\electron\dist'
    Get-Process -Name electron -ErrorAction SilentlyContinue | ForEach-Object {
        try {
            $processPath = $_.MainModule.FileName
            if ($processPath -and $processPath.StartsWith($electronRoot, [System.StringComparison]::OrdinalIgnoreCase)) {
                Write-Warning "Stopping workspace Electron process (PID $($_.Id))."
                Stop-Process -Id $_.Id -Force
            }
        }
        catch {
            # Process details or process lifetime can change while enumerating.
        }
    }
}

function Remove-TreeWithRetry {
    param(
        [Parameter(Mandatory)]
        [string]$Path,
        [Parameter(Mandatory)]
        [string]$Description
    )

    for ($attempt = 1; $attempt -le 5; $attempt++) {
        if (-not (Test-Path -LiteralPath $Path)) {
            return
        }

        try {
            Remove-Item -LiteralPath $Path -Recurse -Force -ErrorAction Stop
            return
        }
        catch {
            if ($attempt -eq 5) {
                throw "Unable to remove $Description at '$Path': $($_.Exception.Message)"
            }

            Write-Warning "Removing $Description failed (attempt $attempt/5); retrying in $attempt seconds."
            Start-Sleep -Seconds $attempt
        }
    }
}

Push-Location $clientRoot
try {
    Stop-WorkspaceElectronProcesses
    Remove-TreeWithRetry -Path $unpackedApp -Description 'Electron Builder output'
    Remove-TreeWithRetry -Path (Join-Path $clientRoot 'node_modules') -Description 'npm dependency directory'

    $npmCiSucceeded = $false
    for ($attempt = 1; $attempt -le 3; $attempt++) {
        & npm ci
        $npmExitCode = $LASTEXITCODE
        if ($npmExitCode -eq 0) {
            $npmCiSucceeded = $true
            break
        }

        if ($attempt -lt 3) {
            Write-Warning "npm ci failed with exit code $npmExitCode (attempt $attempt/3); retrying."
            Start-Sleep -Seconds $attempt
        }
    }
    if (-not $npmCiSucceeded) {
        throw "npm ci failed after 3 attempts. Last exit code: $npmExitCode."
    }

    & npm run build:win
    if ($LASTEXITCODE -ne 0) {
        throw "Windows client packaging failed with exit code $LASTEXITCODE."
    }
}
finally {
    Pop-Location
}

if (-not (Test-Path $unpackedApp)) {
    throw "Electron Builder did not create the expected output folder: $unpackedApp"
}

try {
    New-Item -ItemType Directory -Path $stagingRoot | Out-Null
    Copy-Item -Path (Join-Path $unpackedApp '*') `
        -Destination $stagingRoot -Recurse -Force

    $releaseConfig = Join-Path $stagingRoot 'config'
    New-Item -ItemType Directory -Path $releaseConfig | Out-Null
    Get-ChildItem -LiteralPath $configRoot -Force |
        Where-Object { $_.Name -ne 'environment' } |
        ForEach-Object {
            Copy-Item -LiteralPath $_.FullName `
                -Destination $releaseConfig -Recurse -Force
        }

    $releaseAssets = Join-Path $stagingRoot 'assets'
    New-Item -ItemType Directory -Path $releaseAssets | Out-Null
    Get-ChildItem -LiteralPath $assetsRoot -Force |
        ForEach-Object {
            Copy-Item -LiteralPath $_.FullName `
                -Destination $releaseAssets -Recurse -Force
        }

    $consoleLauncher = @'
@echo off
setlocal
set ELECTRON_ENABLE_LOGGING=1
"%~dp0TheIsle-Nerf-Dash.exe" --enable-logging
set "APP_EXIT_CODE=%ERRORLEVEL%"
if not "%APP_EXIT_CODE%"=="0" echo The app exited with code %APP_EXIT_CODE%.
pause
exit /b %APP_EXIT_CODE%
'@
    Set-Content -LiteralPath (Join-Path $stagingRoot 'Run-With-Console.bat') `
        -Value $consoleLauncher -Encoding ASCII

    New-Item -ItemType Directory -Path $releaseRoot -Force | Out-Null
    if (Test-Path $zipPath) {
        Remove-Item -LiteralPath $zipPath -Force
    }
    Compress-Archive -Path (Join-Path $stagingRoot '*') `
        -DestinationPath $zipPath -CompressionLevel Optimal
}
finally {
    if (Test-Path $stagingRoot) {
        Remove-Item -LiteralPath $stagingRoot -Recurse -Force
    }
}

Write-Output "Client release archive created: $zipPath"
Write-Output 'The archive excludes config\environment. Create config\environment beside the EXE for private settings.'
