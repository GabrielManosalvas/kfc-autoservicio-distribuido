# =====================================================================
#  Configuración del Firewall de Windows para una sucursal de autoservicio
#  Ejecutar en PowerShell COMO ADMINISTRADOR en cada uno de los 3 servidores:
#     Set-ExecutionPolicy -Scope Process Bypass
#     .\configurar_firewall.ps1
# =====================================================================

$red = "192.168.10.0/24"   # Red de las sucursales (cambiar si usan otra)

Write-Host "Creando reglas de firewall para la red $red ..." -ForegroundColor Cyan

# Elimina reglas anteriores con el mismo nombre (para poder re-ejecutar)
Get-NetFirewallRule -DisplayName "KFC *" -ErrorAction SilentlyContinue | Remove-NetFirewallRule

# SQL Server (motor de base de datos)
New-NetFirewallRule -DisplayName "KFC SQL Server TCP 1433" -Direction Inbound -Protocol TCP -LocalPort 1433 `
    -RemoteAddress $red -Action Allow -Profile Any | Out-Null

# SQL Server Browser (solo si usan instancias con nombre, p. ej. SQLEXPRESS)
New-NetFirewallRule -DisplayName "KFC SQL Browser UDP 1434" -Direction Inbound -Protocol UDP -LocalPort 1434 `
    -RemoteAddress $red -Action Allow -Profile Any | Out-Null

# Backend Node.js (autoservicio y panel)
New-NetFirewallRule -DisplayName "KFC Backend TCP 3000" -Direction Inbound -Protocol TCP -LocalPort 3000 `
    -RemoteAddress $red -Action Allow -Profile Any | Out-Null

# Ping entre servidores (prueba de conectividad)
New-NetFirewallRule -DisplayName "KFC Ping ICMPv4" -Direction Inbound -Protocol ICMPv4 -IcmpType 8 `
    -RemoteAddress $red -Action Allow -Profile Any | Out-Null

# MSDTC (solo si se usan transacciones distribuidas BEGIN DISTRIBUTED TRANSACTION)
New-NetFirewallRule -DisplayName "KFC MSDTC" -Direction Inbound -Program "$env:windir\system32\msdtc.exe" `
    -RemoteAddress $red -Action Allow -Profile Any | Out-Null

Write-Host "`nReglas creadas:" -ForegroundColor Green
Get-NetFirewallRule -DisplayName "KFC *" |
    Select-Object DisplayName, Enabled, Direction, Action |
    Format-Table -AutoSize

Write-Host "Puertos en escucha (1433 y 3000):" -ForegroundColor Green
Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue |
    Where-Object { $_.LocalPort -in 1433, 3000 } |
    Select-Object LocalAddress, LocalPort, OwningProcess | Format-Table -AutoSize
