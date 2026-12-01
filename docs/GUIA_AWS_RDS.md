# Sucursal Sur en AWS RDS

La sucursal **Sur** (`KFC_SucursalSur`) está alojada en **Amazon RDS for SQL Server Express**.

| Dato | Valor |
|---|---|
| Instancia | `kfc-sucursal-sur` (db.t3.micro, us-east-2) |
| Endpoint | `kfc-sucursal-sur.ctia6k2gu61w.us-east-2.rds.amazonaws.com` |
| Puerto | 1433 |
| Grupo de seguridad | `kfc-sql-sg` (entrada MSSQL 1433 solo desde IPs autorizadas) |
| Usuario maestro | el de la pestaña *Configuración* de RDS (solo para ejecutar scripts) |

## 1. Cliente de SQL Server en macOS
```bash
brew install sqlcmd
```

## 2. Ejecutar los scripts 01 → 03
Desde la carpeta del proyecto. La clave se pide sin mostrarse y no queda en el historial:
```bash
read -s "SQLCMDPASSWORD?Clave del usuario maestro: "; export SQLCMDPASSWORD; echo
H=kfc-sucursal-sur.ctia6k2gu61w.us-east-2.rds.amazonaws.com
for f in 01_crear_base_datos 02_insertar_datos 03_seguridad_logins; do
  echo "== $f"; sqlcmd -S "$H,1433" -U gamanosalvas -C -I -b -i "database/sucursal_sur/$f.sql" || break
done
unset SQLCMDPASSWORD
```

## 3. Linked Servers (script 04)
- RDS **no puede** llegar a las IP privadas `192.168.10.x` sin VPN: desde Sur, el enlace a Norte fallará.
- Los servidores locales **sí** pueden enlazar a RDS: agregue la IP pública de su red en `kfc-sql-sg`.
- Cuando Centro esté en Azure, agregue su IP pública en `kfc-sql-sg` y la IP pública de RDS en el firewall de Azure.

## 4. Backend de la sucursal Sur
En `backend/.env`:
```
SUCURSAL_ID=3
DB_SERVIDOR=kfc-sucursal-sur.ctia6k2gu61w.us-east-2.rds.amazonaws.com
DB_NOMBRE=KFC_SucursalSur
DB_CIFRAR=true
```

## Costos
Detenga la instancia cuando no la use (RDS → Acciones → *Detener temporalmente*; se reinicia sola a los 7 días) y elimínela al terminar el parcial.
