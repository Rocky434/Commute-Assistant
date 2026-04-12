@echo off

echo 啟動後端 (FastAPI)...
start cmd /k "cd /d D:\programtest\AI\claudeCode\transport\backend && uvicorn app.main:app --reload --port 3001"

echo 啟動前端 (React/Vite)...
start cmd /k "cd /d D:\programtest\AI\claudeCode\transport\commute-app && npm run dev"

echo 全部服務已啟動！
pause