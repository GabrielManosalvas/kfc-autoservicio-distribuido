# =====================================================================
#  Prueba de conectividad entre las sucursales (evidencia para el informe)
#  Ejecutar en cada servidor:  .\probar_conectividad.ps1
# =====================================================================
$sucursales = @(
    @{ Nombre = "SUCURSAL_NORTE"; IP = "192.168.10.11" },
    @{ Nombre = "SUCURSAL_CENTRO"; IP = "192.168.10.12" },
    @{ Nombre = "SUCURSAL_SUR"; IP = "192.168.10.13" }
)

Write-Host "Equipo actual: $env:COMPUTERNAME" -ForegroundColor Cyan
Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.IPAddress -like "192.168.*" } |
    Select-Object InterfaceAlias, IPAddress, PrefixLength | Format-Table -AutoSize

foreach ($m in $sucursales) {
    $ping = Test-Connection -ComputerName $m.IP -Count 2 -Quiet
    $sql  = (Test-NetConnection -ComputerName $m.IP -Port 1433 -WarningAction SilentlyContinue).TcpTestSucceeded
    $web  = (Test-NetConnection -ComputerName $m.IP -Port 3000 -WarningAction SilentlyContinue).TcpTestSucceeded
    "{0,-16} {1,-15} Ping: {2,-5}  SQL 1433: {3,-5}  Backend 3000: {4}" -f $m.Nombre, $m.IP, $ping, $sql, $web
}
