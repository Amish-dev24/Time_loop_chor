# Builds TimeLoopChor.apk. Optional: .\build-apk.ps1 -SiteUrl https://your-site.vercel.app   (turns on online records and suggestions; remembered for next time)
param([string]$SiteUrl = '')
$ErrorActionPreference = 'Stop'; Set-Location $PSScriptRoot
$env:JAVA_HOME = (Get-ChildItem .tools\jdk -Directory | Select-Object -First 1).FullName
$env:ANDROID_HOME = "$PSScriptRoot\.tools\sdk"; $env:GRADLE_USER_HOME = "$PSScriptRoot\.tools\gradle"
if ($SiteUrl) { "VITE_API_URL=$($SiteUrl.TrimEnd('/'))/api" | Set-Content .env.production }
npx vite build; if ($LASTEXITCODE) { throw 'web build failed' }
npx cap sync android; if ($LASTEXITCODE) { throw 'capacitor sync failed' }
Push-Location android
try { .\gradlew.bat assembleRelease --console=plain --parallel; if ($LASTEXITCODE) { throw 'gradle build failed' } } finally { Pop-Location }
Copy-Item android\app\build\outputs\apk\release\app-release.apk TimeLoopChor.apk -Force
Get-Item TimeLoopChor.apk | Select-Object FullName, Length
