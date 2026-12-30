$ErrorActionPreference = "Stop"

$ProjectDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $ProjectDir

# Keep portable build tools on D: inside .android-tools so C: drive stays clean
$ToolsDir = Join-Path $ProjectDir ".android-tools"
$JdkDir = Join-Path $ToolsDir "jdk"
$SdkDir = Join-Path $ToolsDir "android-sdk"
$env:GRADLE_USER_HOME = Join-Path $ToolsDir "gradle-home"

New-Item -ItemType Directory -Force -Path $ToolsDir | Out-Null
New-Item -ItemType Directory -Force -Path $env:GRADLE_USER_HOME | Out-Null

# 1. Check or download portable JDK 21 (Eclipse Temurin)
if (-not $env:JAVA_HOME -or -not (Test-Path "$env:JAVA_HOME\bin\javac.exe")) {
    $ExistingJdk = Get-ChildItem -Path $JdkDir -Directory -ErrorAction SilentlyContinue | Select-Object -First 1
    if (-not $ExistingJdk) {
        Write-Host "Downloading portable Eclipse Temurin JDK 21 to $JdkDir ..." -ForegroundColor Cyan
        $JdkZip = Join-Path $ToolsDir "jdk21.zip"
        Invoke-WebRequest -Uri "https://api.adoptium.net/v3/binary/latest/21/ga/windows/x64/jdk/hotspot/normal/eclipse" -OutFile $JdkZip
        Expand-Archive -Path $JdkZip -DestinationPath $JdkDir -Force
        Remove-Item $JdkZip -Force
        $ExistingJdk = Get-ChildItem -Path $JdkDir -Directory | Select-Object -First 1
    }
    $env:JAVA_HOME = $ExistingJdk.FullName
}
$env:PATH = "$env:JAVA_HOME\bin;$env:PATH"
Write-Host "Using JAVA_HOME=$env:JAVA_HOME" -ForegroundColor Green

# 2. Check or download Android Command-Line Tools
if (-not $env:ANDROID_HOME -or -not (Test-Path "$env:ANDROID_HOME\platform-tools\adb.exe")) {
    $CmdToolsBin = Join-Path $SdkDir "cmdline-tools\latest\bin\sdkmanager.bat"
    if (-not (Test-Path $CmdToolsBin)) {
        Write-Host "Downloading Android Command-Line Tools to $SdkDir ..." -ForegroundColor Cyan
        $CmdZip = Join-Path $ToolsDir "cmdline-tools.zip"
        Invoke-WebRequest -Uri "https://dl.google.com/android/repository/commandlinetools-win-11076708_latest.zip" -OutFile $CmdZip
        $TempExtract = Join-Path $ToolsDir "cmd-extract"
        Expand-Archive -Path $CmdZip -DestinationPath $TempExtract -Force
        New-Item -ItemType Directory -Force -Path (Join-Path $SdkDir "cmdline-tools") | Out-Null
        Move-Item -Path (Join-Path $TempExtract "cmdline-tools") -Destination (Join-Path $SdkDir "cmdline-tools\latest") -Force
        Remove-Item $CmdZip, $TempExtract -Recurse -Force
    }
    $env:ANDROID_HOME = $SdkDir
    $env:ANDROID_SDK_ROOT = $SdkDir

    Write-Host "Installing Android SDK platform & build-tools (API 37)..." -ForegroundColor Cyan
    $Yes = "y`ny`ny`ny`ny`ny`ny`ny`ny`ny"
    $Yes | & $CmdToolsBin --licenses | Out-Null
    & $CmdToolsBin "platform-tools" "platforms;android-37" "build-tools;37.0.0"
}
$env:PATH = "$env:ANDROID_HOME\platform-tools;$env:PATH"
Write-Host "Using ANDROID_HOME=$env:ANDROID_HOME" -ForegroundColor Green

# 3. Build web bundle & sync Capacitor Android project
Write-Host "Building web bundle and syncing Capacitor Android..." -ForegroundColor Cyan
npm run cap:sync

# 4. Write local.properties for Gradle
$SdkPropPath = $env:ANDROID_HOME -replace '\\', '/'
Set-Content -Path (Join-Path $ProjectDir "android\local.properties") -Value "sdk.dir=$SdkPropPath"

# 5. Compile debug APK
Write-Host "Compiling debug APK with Gradle..." -ForegroundColor Cyan
Push-Location (Join-Path $ProjectDir "android")
try {
    .\gradlew.bat assembleDebug
} finally {
    Pop-Location
}

$ApkSrc = Join-Path $ProjectDir "android\app\build\outputs\apk\debug\app-debug.apk"
$ApkDst = Join-Path $ProjectDir "NEVEX-Doctor-debug.apk"
if (Test-Path $ApkSrc) {
    Copy-Item $ApkSrc $ApkDst -Force
    Write-Host "`nSUCCESS! APK created at: $ApkDst" -ForegroundColor Green
} else {
    throw "APK output not found at $ApkSrc"
}
