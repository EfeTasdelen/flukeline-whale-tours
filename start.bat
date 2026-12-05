@echo off
rem Starts Flukeline, the whale-watching tour booking site, on http://127.0.0.1:5530
rem Deepwatch (the whale guide, another repository) runs beside it on http://localhost:5520 and can ask Flukeline for tours.
rem The two sites use different host names (localhost and 127.0.0.1) so their saved settings stay apart.
rem Flukeline's AI key goes in backend\.env (copy backend\.env.example).
cd /d "%~dp0"
echo Starting Flukeline on http://127.0.0.1:5530 ...
start "" http://127.0.0.1:5530
if exist ".venv\Scripts\python.exe" (
  if not exist "backend\.env" echo No backend\.env yet: the site works, but its chat cannot answer until you add a key.
  echo Flukeline server: API docs at http://127.0.0.1:5530/api/docs
  ".venv\Scripts\python.exe" -m uvicorn backend.app:app --host 127.0.0.1 --port 5530
  goto :eof
)
echo The Python environment (.venv) is not set up, so Flukeline runs without its server and its chat cannot answer.
echo To set it up once: python -m venv .venv   then   .venv\Scripts\python -m pip install -r requirements.txt
where python >nul 2>nul && (python tools\serve.py 5530 & goto :eof)
echo Python is needed to run the local server.
pause
