@echo off
rem Replace local Claude Code skills with the versions in this repo's .claude\skills\.
rem
rem Usage:
rem   install-skills.bat                        all skills -> %USERPROFILE%\.claude\skills
rem   install-skills.bat react-from-design vue-from-design
rem   install-skills.bat --target C:\path\to\project\.claude\skills
rem   install-skills.bat --dry-run
rem
rem Each named skill folder in the target is deleted and copied fresh, so files
rem removed from the repo disappear locally too. Skills in the target that are not
rem in this repo are left alone. Build output and caches are not copied.
setlocal EnableExtensions EnableDelayedExpansion

set "SRC=%~dp0.claude\skills"
set "TARGET=%USERPROFILE%\.claude\skills"
set "DRY_RUN=0"
set "SKILLS="
set "FAILED=0"

:parse
if "%~1"=="" goto parsed
if /i "%~1"=="--target"  ( if "%~2"=="" ( echo --target needs a directory 1>&2 & exit /b 1 )
                           set "TARGET=%~f2" & shift & shift & goto parse )
if /i "%~1"=="-t"        ( if "%~2"=="" ( echo -t needs a directory 1>&2 & exit /b 1 )
                           set "TARGET=%~f2" & shift & shift & goto parse )
if /i "%~1"=="--dry-run" ( set "DRY_RUN=1" & shift & goto parse )
if /i "%~1"=="-n"        ( set "DRY_RUN=1" & shift & goto parse )
if /i "%~1"=="--help"    goto usage
if /i "%~1"=="-h"        goto usage
set "ARG=%~1"
if "!ARG:~0,1!"=="-" ( echo Unknown option: %~1 1>&2 & goto usage_err )
set "SKILLS=!SKILLS! "%~1""
shift
goto parse

:parsed
if not exist "%SRC%\" ( echo No skills folder at %SRC% 1>&2 & exit /b 1 )
if "%TARGET%"=="" ( echo Refusing to use an empty target 1>&2 & exit /b 1 )
if /i "%TARGET%"=="%USERPROFILE%" ( echo Refusing to use target %TARGET% 1>&2 & exit /b 1 )
for %%A in ("%SRC%") do for %%B in ("%TARGET%") do if /i "%%~fA"=="%%~fB" (
  echo Target is the repo's own skills folder; nothing to do. 1>&2 & exit /b 1 )

if not defined SKILLS (
  for /d %%D in ("%SRC%\*") do if exist "%%D\SKILL.md" set "SKILLS=!SKILLS! "%%~nxD""
)

echo Source: %SRC%
echo Target: %TARGET%
if "%DRY_RUN%"=="1" echo (dry run - nothing is changed)
if "%DRY_RUN%"=="0" if not exist "%TARGET%\" mkdir "%TARGET%"

for %%S in (%SKILLS%) do (
  set "NAME=%%~S"
  if "!NAME:~-1!"=="\" set "NAME=!NAME:~0,-1!"
  if "!NAME:~-1!"=="/" set "NAME=!NAME:~0,-1!"
  if not exist "%SRC%\!NAME!\SKILL.md" (
    echo   skip     !NAME! ^(not a skill in %SRC%^) 1>&2
    set "FAILED=1"
  ) else (
    set "DEST=%TARGET%\!NAME!"
    if exist "!DEST!\" ( echo   replace  !NAME! ) else ( echo   install  !NAME! )
    if "%DRY_RUN%"=="0" (
      if exist "!DEST!\" rmdir /s /q "!DEST!"
      robocopy "%SRC%\!NAME!" "!DEST!" /E /NFL /NDL /NJH /NJS /NP ^
        /XD node_modules bin obj dist target elm-stuff .angular .svelte-kit ^
        /XF package-lock.json _check-*.png .DS_Store >nul
      if errorlevel 8 ( echo   FAILED   !NAME! ^(robocopy error^) 1>&2 & set "FAILED=1" )
    )
  )
)

echo Done. Restart Claude Code (or start a new session) to load the updated skills.
exit /b %FAILED%

:usage
for /f "usebackq skip=1 tokens=* delims=" %%L in ("%~f0") do (
  set "LINE=%%L"
  if /i not "!LINE:~0,3!"=="rem" exit /b 0
  echo(!LINE:~4!
)
exit /b 0

:usage_err
call :usage
exit /b 1
