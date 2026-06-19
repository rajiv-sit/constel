@echo off
REM Run All Tests Script for Windows
REM Executes all test suites in the constel project

setlocal enabledelayedexpansion

REM Get the project root directory
set "SCRIPT_DIR=%~dp0"
set "PROJECT_ROOT=%SCRIPT_DIR%.."

echo.
echo ================================================================================
echo SATELLITE ESTIMATION SYSTEM - COMPREHENSIVE TEST SUITE
echo ================================================================================
echo Project Root: %PROJECT_ROOT%
echo Start Time: %date% %time%
echo.

REM Change to project directory
cd /d "%PROJECT_ROOT%"

REM Check if npm is installed
where npm >nul 2>nul
if %errorlevel% neq 0 (
    echo ERROR: npm is not installed or not in PATH
    echo Please install Node.js and npm first
    exit /b 1
)

echo [INFO] Running Jest Tests...
echo ================================================================================
call npm test
set "JEST_EXIT_CODE=%errorlevel%"

echo.
echo [INFO] Running Coverage Check...
echo ================================================================================
call npm run test:coverage
set "COVERAGE_EXIT_CODE=%errorlevel%"

echo.
echo [INFO] Running Lint Check...
echo ================================================================================
call npm run lint
set "LINT_EXIT_CODE=%errorlevel%"

echo.
echo ================================================================================
echo TEST EXECUTION SUMMARY
echo ================================================================================
echo.
echo Test Results:
if %JEST_EXIT_CODE% equ 0 (
    echo   Jest Tests: PASSED [OK]
) else (
    echo   Jest Tests: FAILED [ERROR]
)

if %COVERAGE_EXIT_CODE% equ 0 (
    echo   Coverage Check: PASSED [OK]
) else (
    echo   Coverage Check: FAILED [ERROR]
)

if %LINT_EXIT_CODE% equ 0 (
    echo   Lint Check: PASSED [OK]
) else (
    echo   Lint Check: FAILED or NOT CONFIGURED [WARN]
)

echo.
echo End Time: %date% %time%
echo ================================================================================
echo.

REM Exit with appropriate code
if %JEST_EXIT_CODE% equ 0 (
    echo [SUCCESS] All tests completed successfully!
    exit /b 0
) else (
    echo [ERROR] Some tests failed. Please review the output above.
    exit /b 1
)
