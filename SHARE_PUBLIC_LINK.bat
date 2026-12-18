@echo off
chcp 65001 >nul
title DXP Secret Santa - Public Link (Mutual Access)
cd /d "%~dp0"
echo ====================================================================
echo   DXP SECRET SANTA - TAO LINK CONG KHAI (TRUY CAP TU MOI THIET BI)
echo ====================================================================
echo.
echo Luu y: Hay dam bao ban da chay START_SECRET_SANTA.bat truoc!
echo Dang tao duong dan HTTPS cong khai qua localhost.run...
echo Khi thay dong "https://xxxx.lhr.life", hay gui link do cho anh em!
echo (Giu cua so nay mo trong suot thoi gian anh em boc tham)
echo.
ssh -o StrictHostKeyChecking=no -o ServerAliveInterval=30 -R 80:localhost:8080 nokey@localhost.run
pause
