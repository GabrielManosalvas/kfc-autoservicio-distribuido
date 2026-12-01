@echo off
REM Inicia el Backend de esta sucursal (y con él el Frontend en http://localhost:3000)
cd /d "%~dp0..\backend"
if not exist node_modules (
  echo Instalando dependencias...
  call npm install
)
if not exist .env (
  echo Falta el archivo backend\.env  -  copie .env.example como .env y ajuste SUCURSAL_ID y DB_NOMBRE
  pause
  exit /b 1
)
start "" http://localhost:3000/
call npm start
pause
