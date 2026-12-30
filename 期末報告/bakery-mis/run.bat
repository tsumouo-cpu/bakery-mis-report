@echo off
setlocal EnableExtensions DisableDelayedExpansion

:: Save original console code page and switch to UTF-8 (65001)
set "ORIG_CP=950"
for /f "tokens=2 delims=:" %%A in ('chcp 2^>nul') do set "ORIG_CP=%%A"
set "ORIG_CP=%ORIG_CP: =%"
chcp 65001 >nul

set "APP_DIR=%~dp0"
if "%APP_DIR:~-1%"=="\" set "APP_DIR=%APP_DIR:~0,-1%"
set "SERVER_PORT=5173"
set "SERVER_URL=http://127.0.0.1:%SERVER_PORT%/"
set "NO_OPEN=0"
if /I "%~2"=="--no-open" set "NO_OPEN=1"

pushd "%APP_DIR%" >nul 2>&1
if errorlevel 1 (
    echo [錯誤] 無法切換至專案目錄: "%APP_DIR%"
    call :RESTORE_CP
    exit /b 1
)

:: Locate Node.js & npm.cmd
set "NODE_EXE="
for /f "delims=" %%I in ('where node.exe 2^>nul') do (
    if not defined NODE_EXE set "NODE_EXE=%%I"
)
if not defined NODE_EXE (
    if exist "C:\Program Files\nodejs\node.exe" (
        set "NODE_EXE=C:\Program Files\nodejs\node.exe"
        set "PATH=C:\Program Files\nodejs;%PATH%"
    )
)
if not defined NODE_EXE (
    echo [錯誤] 找不到 Node.js，請先安裝 Node.js 後再試。
    popd
    call :RESTORE_CP
    exit /b 1
)

set "NPM_CMD="
for /f "delims=" %%I in ('where npm.cmd 2^>nul') do (
    if not defined NPM_CMD set "NPM_CMD=%%I"
)
if not defined NPM_CMD (
    if exist "C:\Program Files\nodejs\npm.cmd" set "NPM_CMD=C:\Program Files\nodejs\npm.cmd"
)

:: Pass paths via UTF-16 environment variables to avoid CP950/UTF-8 path mangling
set "BAKERY_APP_DIR=%APP_DIR%"
set "BAKERY_NODE_EXE=%NODE_EXE%"
set "BAKERY_PORT=%SERVER_PORT%"
set "BAKERY_NO_OPEN=%NO_OPEN%"

set "ARG1=%~1"
if not defined ARG1 goto :MENU
if /I "%ARG1%"=="start" goto :CLI_START
if /I "%ARG1%"=="up" goto :CLI_START
if /I "%ARG1%"=="stop" goto :CLI_STOP
if /I "%ARG1%"=="down" goto :CLI_STOP
if /I "%ARG1%"=="kill" goto :CLI_STOP
if /I "%ARG1%"=="restart" goto :CLI_RESTART
if /I "%ARG1%"=="status" goto :CLI_STATUS
if /I "%ARG1%"=="help" goto :CLI_HELP
if /I "%ARG1%"=="-h" goto :CLI_HELP
if /I "%ARG1%"=="--help" goto :CLI_HELP
if "%ARG1%"=="/?" goto :CLI_HELP

echo [錯誤] 不支援的參數: "%ARG1%"
goto :CLI_HELP

:MENU
cls
echo ============================================================
echo   麥香手作工坊｜線上烘焙店預定 + 原物料管理系統
echo   專案路徑: %APP_DIR%
echo   服務網址: %SERVER_URL%
echo ============================================================
call :DO_STATUS
echo.
echo   [1] 啟動網路服務並開啟瀏覽器 (Start)
echo   [2] 關閉網路服務 (Stop)
echo   [3] 重新啟動網路服務 (Restart)
echo   [4] 重新整理狀態 (Status)
echo   [0] 離開 (Exit)
echo.
set "CHOICE="
set /p "CHOICE=請輸入選項 [1/2/3/4/0]: "
if "%CHOICE%"=="1" (
    call :DO_START
    pause
    goto :MENU
)
if "%CHOICE%"=="2" (
    call :DO_STOP
    pause
    goto :MENU
)
if "%CHOICE%"=="3" (
    call :DO_STOP
    call :DO_START
    pause
    goto :MENU
)
if "%CHOICE%"=="4" goto :MENU
if "%CHOICE%"=="0" goto :END_OK
goto :MENU

:CLI_START
call :DO_START
set "RC=%ERRORLEVEL%"
popd
call :RESTORE_CP
exit /b %RC%

:CLI_STOP
call :DO_STOP
set "RC=%ERRORLEVEL%"
popd
call :RESTORE_CP
exit /b %RC%

:CLI_RESTART
call :DO_STOP
call :DO_START
set "RC=%ERRORLEVEL%"
popd
call :RESTORE_CP
exit /b %RC%

:CLI_STATUS
call :DO_STATUS
set "RC=%ERRORLEVEL%"
popd
call :RESTORE_CP
exit /b %RC%

:CLI_HELP
echo.
echo 使用方式 (CMD 與 PowerShell 皆適用):
echo   run.bat              進入互動式管理選單
echo   run.bat start        在背景啟動網路服務並開啟瀏覽器
echo   run.bat stop         關閉執行中的網路服務
echo   run.bat restart      重新啟動網路服務
echo   run.bat status       查詢目前服務狀態與 PID
echo.
popd
call :RESTORE_CP
exit /b 0

:DO_START
if not exist "%APP_DIR%\node_modules\vite\bin\vite.js" (
    if not defined NPM_CMD (
        echo [錯誤] 找不到 npm.cmd，無法自動安裝套件。
        exit /b 1
    )
    echo [1/2] 首次啟動，正在安裝專案套件...
    call "%NPM_CMD%" install
    if errorlevel 1 (
        echo [錯誤] npm install 執行失敗。
        exit /b 1
    )
)

powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$ErrorActionPreference = 'Stop';" ^
  "$appDir = $env:BAKERY_APP_DIR;" ^
  "$nodeExe = $env:BAKERY_NODE_EXE;" ^
  "$port = [int]$env:BAKERY_PORT;" ^
  "$noOpen = $env:BAKERY_NO_OPEN -eq '1';" ^
  "$pidFile = Join-Path $appDir '.server.pid';" ^
  "$outLog = Join-Path $appDir '.server.log';" ^
  "$errLog = Join-Path $appDir '.server.err.log';" ^
  "function Test-PortOpen([int]$p) {" ^
  "  try { $c = New-Object System.Net.Sockets.TcpClient; $iar = $c.BeginConnect('127.0.0.1', $p, $null, $null); $ok = $iar.AsyncWaitHandle.WaitOne(250, $false); if ($ok -and $c.Connected) { $c.EndConnect($iar); $c.Close(); return $true }; $c.Close() } catch {}; return $false" ^
  "}" ^
  "if (Test-PortOpen $port) {" ^
  "  Write-Host ('[提示] 網路服務已在執行中: http://127.0.0.1:' + $port + '/');" ^
  "  if (-not $noOpen) { Start-Process ('http://127.0.0.1:' + $port + '/') };" ^
  "  exit 0" ^
  "}" ^
  "$viteArgs = @('node_modules\vite\bin\vite.js', '--host', '127.0.0.1', '--port', $port.ToString(), '--strictPort');" ^
  "$proc = Start-Process -FilePath $nodeExe -ArgumentList $viteArgs -WorkingDirectory $appDir -WindowStyle Hidden -RedirectStandardOutput $outLog -RedirectStandardError $errLog -PassThru;" ^
  "Set-Content -Path $pidFile -Value $proc.Id -Encoding ASCII;" ^
  "$ready = $false;" ^
  "for ($i = 0; $i -lt 40; $i++) {" ^
  "  Start-Sleep -Milliseconds 250;" ^
  "  if ($proc.HasExited) { break };" ^
  "  if (Test-PortOpen $port) { $ready = $true; break }" ^
  "}" ^
  "if ($ready) {" ^
  "  Write-Host ('[成功] 網路服務已啟動 (PID: ' + $proc.Id + ') -> http://127.0.0.1:' + $port + '/');" ^
  "  if (-not $noOpen) { Start-Process ('http://127.0.0.1:' + $port + '/') };" ^
  "  exit 0" ^
  "} else {" ^
  "  Write-Host '[錯誤] 服務啟動失敗或逾時，詳細資訊請檢查 .server.err.log。';" ^
  "  if (Test-Path $errLog) { Get-Content $errLog -Tail 20 };" ^
  "  exit 1" ^
  "}"
exit /b %ERRORLEVEL%

:DO_STOP
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$ErrorActionPreference = 'SilentlyContinue';" ^
  "$appDir = $env:BAKERY_APP_DIR;" ^
  "$port = [int]$env:BAKERY_PORT;" ^
  "$pidFile = Join-Path $appDir '.server.pid';" ^
  "$pids = New-Object System.Collections.Generic.HashSet[int];" ^
  "if (Test-Path $pidFile) {" ^
  "  $raw = (Get-Content $pidFile -Raw).Trim();" ^
  "  $parsed = 0; if ([int]::TryParse($raw, [ref]$parsed) -and $parsed -gt 0) { [void]$pids.Add($parsed) }" ^
  "}" ^
  "if (Get-Command Get-NetTCPConnection) {" ^
  "  Get-NetTCPConnection -LocalPort $port -State Listen | ForEach-Object { if ($_.OwningProcess -gt 0) { [void]$pids.Add([int]$_.OwningProcess) } }" ^
  "} else {" ^
  "  netstat -ano -p TCP | Select-String (':' + $port + '\s+.*LISTENING\s+(\d+)$') | ForEach-Object { $m = [regex]::Match($_.Line, '(\d+)$'); if ($m.Success) { [void]$pids.Add([int]$m.Groups[1].Value) } }" ^
  "}" ^
  "if ($pids.Count -eq 0) {" ^
  "  if (Test-Path $pidFile) { Remove-Item $pidFile -Force };" ^
  "  Write-Host ('[提示] 目前沒有執行中的服務 (Port ' + $port + ' 未開啟)。');" ^
  "  exit 0" ^
  "}" ^
  "foreach ($id in $pids) {" ^
  "  $p = Get-Process -Id $id;" ^
  "  if ($p) {" ^
  "    & taskkill.exe /PID $id /T /F | Out-Null;" ^
  "    Write-Host ('[成功] 已關閉網路服務行程 (PID: ' + $id + ')。');" ^
  "  }" ^
  "}" ^
  "if (Test-Path $pidFile) { Remove-Item $pidFile -Force };" ^
  "exit 0"
exit /b %ERRORLEVEL%

:DO_STATUS
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$ErrorActionPreference = 'SilentlyContinue';" ^
  "$appDir = $env:BAKERY_APP_DIR;" ^
  "$port = [int]$env:BAKERY_PORT;" ^
  "$pidFile = Join-Path $appDir '.server.pid';" ^
  "$pids = @();" ^
  "if (Get-Command Get-NetTCPConnection) {" ^
  "  $pids = @(Get-NetTCPConnection -LocalPort $port -State Listen | Select-Object -ExpandProperty OwningProcess -Unique)" ^
  "}" ^
  "if ($pids.Count -gt 0) {" ^
  "  Write-Host ('[狀態] 執行中 (PID: ' + ($pids -join ', ') + ') -> http://127.0.0.1:' + $port + '/');" ^
  "  exit 0" ^
  "} else {" ^
  "  if (Test-Path $pidFile) { Remove-Item $pidFile -Force };" ^
  "  Write-Host ('[狀態] 已停止 (Port ' + $port + ' 未啟用)');" ^
  "  exit 0" ^
  "}"
exit /b %ERRORLEVEL%

:END_OK
popd
call :RESTORE_CP
exit /b 0

:RESTORE_CP
if defined ORIG_CP chcp %ORIG_CP% >nul 2>&1
exit /b 0
