@echo off
rem Serves the game on your home Wi-Fi so you can play it on a phone or tablet.
rem Keep this window open while you play. Close it to stop.
cd /d "%~dp0..\greyvoth.com\public_html\ai_bored_meeting"
echo.
echo   AI BORED MEETING - play on your phone
echo   ------------------------------------
echo   1. Make sure your phone is on the same Wi-Fi as this PC.
echo   2. On the phone, open the browser and type one of these addresses:
echo.
powershell -NoProfile -Command "Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*' } | ForEach-Object { '        http://' + $_.IPAddress + ':8000' }"
echo.
echo   3. Turn the phone sideways. Tip: "Add to Home Screen" makes it full screen like an app.
echo   If Windows asks about the firewall, click Allow (Private networks).
echo.
python -m http.server 8000
pause
