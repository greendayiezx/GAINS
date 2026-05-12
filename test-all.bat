@echo off
color 0A
title GAINS Automation Test Runner

:env_menu
cls
echo =========================================
echo       GAINS AUTOMATION TEST RUNNER
echo =========================================
echo Pilih Environment:
echo 1. Development (DEV)
echo 2. Staging
echo 3. Production
echo =========================================
set /p envChoice="Masukkan pilihan (1/2/3): "

if "%envChoice%"=="1" set TEST_ENV=dev
if "%envChoice%"=="2" set TEST_ENV=staging
if "%envChoice%"=="3" set TEST_ENV=production
if "%TEST_ENV%"=="" goto env_menu

:scenario_menu
cls
echo =========================================
echo       PILIH SKENARIO YANG DIJALANKAN
echo =========================================
echo Environment Terpilih: %TEST_ENV%
echo.
echo 1. Calculator Only 
echo 2. Full Scenario
echo 3. Create Customer Perorangan
echo 4. Buka Playwright UI Mode (Untuk Debugging)
echo =========================================
set /p scenChoice="Masukkan pilihan (1/2/3/4): "

if "%scenChoice%"=="1" set SCENARIO=tests/scenarios/calculator-only.spec.ts
if "%scenChoice%"=="2" set SCENARIO=tests/scenarios/full-scenario.spec.ts
if "%scenChoice%"=="3" set SCENARIO=tests/scenarios/create-customer-perorangan.spec.ts
if "%scenChoice%"=="4" goto run_ui
if "%SCENARIO%"=="" goto scenario_menu

:browser_menu
cls
echo =========================================
echo             MODE TAMPILAN
echo =========================================
echo 1. Tampilkan Browser secara langsung (Headed)
echo 2. Berjalan di Latar Belakang (Headless)
echo =========================================
set /p browserChoice="Masukkan pilihan (1/2): "

set HEADED_FLAG=
if "%browserChoice%"=="1" set HEADED_FLAG=--headed

:run_test
cls
echo =========================================
echo Memulai eksekusi Playwright...
echo Environment : %TEST_ENV%
echo Skenario    : %SCENARIO%
echo =========================================
call npx cross-env ENV=%TEST_ENV% playwright test %SCENARIO% %HEADED_FLAG%
echo.
echo Eksekusi Selesai!
pause
exit

:run_ui
cls
echo =========================================
echo Membuka Playwright UI Mode...
echo Environment : %TEST_ENV%
echo =========================================
call npx cross-env ENV=%TEST_ENV% playwright test --ui
pause
exit
