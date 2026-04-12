@echo off

echo 關閉 FastAPI (port 3001)...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :3001') do (
    taskkill /PID %%a /F
)

echo 關閉前端 (Node.js)...
taskkill /IM node.exe /F

echo 全部服務已關閉！
pause