@echo off
rem Starts the sticker helper. Keep the window open while printing.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0print-helper.ps1"
