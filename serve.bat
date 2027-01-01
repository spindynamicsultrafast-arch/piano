@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo.
echo  피아노 서버 실행 중. 이 창을 닫으면 꺼짐.
echo  갤탭 주소: http://[아래 Wi-Fi IPv4 주소]:8770/
echo.
ipconfig | findstr /c:"IPv4"
echo.
python -m http.server 8770 --bind 0.0.0.0
pause
