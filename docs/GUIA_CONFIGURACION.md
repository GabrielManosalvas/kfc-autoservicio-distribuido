# Guía de instalación y configuración

Esta guía monta la red de 3 sucursales. El servidor de cada sucursal puede ser una **máquina virtual** (VirtualBox/VMware/Hyper-V) o un **portátil** de un integrante del grupo, siempre que estén en la misma red.

| Sucursal | Equipo | IP | Linked Server | Base de datos | Ubicación simulada |
|---|---|---|---|---|---|
| Norte | SRV-NORTE | 192.168.10.11 | SUCURSAL_NORTE | KFC_SucursalNorte | Mall del Sol, Guayaquil |
| Centro | SRV-CENTRO | 192.168.10.12 | SUCURSAL_CENTRO | KFC_SucursalCentro | Malecón 2000, Guayaquil |
| Sur | SRV-SUR | 192.168.10.13 | SUCURSAL_SUR | KFC_SucursalSur | Mall del Sur, Guayaquil |

> **¿Sus IP son otras?** (por ejemplo, portátiles en el WiFi de la casa o de la universidad, con IP 192.168.1.x). No hace falta cambiar todo el proyecto: edite `SUCURSAL_INFO` al inicio de `tools/generar-sql.js`, ejecute `node tools/generar-sql.js` y se regeneran todos los scripts con las IP nuevas. Cambie también `$red` en `config/configurar_firewall.ps1`.

---

## Paso 1. Software en cada sucursal

1. **Windows 10/11 o Windows Server 2019/2022**.
2. **SQL Server 2022 Developer o Express** (gratuitos) con autenticación **mixta**.
3. **SQL Server Management Studio (SSMS)**.
4. **Node.js 18 o superior** (LTS).
5. Opcional: **Git** para subir el repositorio.

## Paso 2. Red

**Con máquinas virtuales (VirtualBox):** en cada VM, *Configuración → Red → Adaptador 1 → Red interna* (nombre `kfcnet`) o *Adaptador puente*. Luego, dentro de Windows, asigne la IP fija:

*Panel de control → Redes → Adaptador → IPv4 → Propiedades*
- IP: `192.168.10.11` en Norte, `.12` en Centro y `.13` en Sur
- Máscara: `255.255.255.0`
- Puerta de enlace: vacía (red interna) o la del router (puente)

Cambie el nombre del equipo (`SRV-NORTE`, `SRV-CENTRO`, `SRV-SUR`) en *Configuración → Sistema → Acerca de → Cambiar nombre* y reinicie.

**Captura de evidencia:** `ipconfig` en cada sucursal.

## Paso 3. Configurar SQL Server para recibir conexiones remotas

En **SQL Server Configuration Manager**:
1. *Configuración de red de SQL Server → Protocolos de MSSQLSERVER* (o SQLEXPRESS) → **TCP/IP → Habilitar**.
2. Propiedades de TCP/IP → pestaña *Direcciones IP* → sección **IPAll**:
   - *Puertos dinámicos TCP*: **vacío**
   - *Puerto TCP*: **1433**
3. *Servicios de SQL Server* → reiniciar **SQL Server (MSSQLSERVER)**.
4. Si es instancia con nombre (SQLEXPRESS), inicie también **SQL Server Browser**.

En **SSMS**: clic derecho sobre el servidor → *Propiedades → Seguridad* → **Modo de autenticación de SQL Server y Windows** → Aceptar → reiniciar el servicio.

**Captura de evidencia:** pantalla de TCP/IP con el puerto 1433 y el modo de autenticación mixto.

## Paso 4. Firewall

En cada sucursal, abra **PowerShell como administrador** dentro de la carpeta `config`:

```powershell
Set-ExecutionPolicy -Scope Process Bypass
.\configurar_firewall.ps1
```

Abre los puertos TCP 1433, UDP 1434, TCP 3000 y el ping, solo para la red 192.168.10.0/24.

**Captura de evidencia:** la salida del script y *Firewall de Windows Defender con seguridad avanzada → Reglas de entrada*, filtrando por "KFC".

Verifique la red desde cada sucursal:

```powershell
.\probar_conectividad.ps1
```

Todos los valores deben salir `True` (el puerto 3000 saldrá `False` hasta iniciar el backend en el paso 7).

## Paso 5. Bases de datos (en cada sucursal, su carpeta)

En SSMS, conectado al servidor **local** de esa sucursal, abra y ejecute **en orden** (F5) los scripts de `database/sucursal_xxx/`:

| Orden | Script | Qué hace |
|---|---|---|
| 1 | `01_crear_base_datos.sql` | Base de datos, 11 tablas, restricciones, índices, vistas, función, triggers y `sp_RegistrarPedido` |
| 2 | `02_insertar_datos.sql` | Catálogo (16 productos, 8 combos), clientes y pedidos de noviembre 2026 |
| 3 | `03_seguridad_logins.sql` | Logins `kfc_app` (backend) y `kfc_link` (Linked Server) |

La Sucursal Norte ejecuta `sucursal_norte/`, la Centro `sucursal_centro/` y la Sur `sucursal_sur/`.

> Ejecute el script 03 en **las tres** sucursales antes de seguir: cada Linked Server entra a la sucursal remota con el login `kfc_link` de esa sucursal.

**Captura de evidencia:** el Explorador de objetos con las tablas y el resultado del `SELECT` de verificación al final del script 02.

## Paso 6. Linked Servers

En cada sucursal ejecute `database/sucursal_xxx/04_linked_servers.sql`. El script:
- crea los dos Linked Servers hacia las otras sucursales (`sp_addlinkedserver` con el proveedor MSOLEDBSQL),
- mapea todos los logins locales al usuario remoto `kfc_link` (`sp_addlinkedsrvlogin`),
- activa `rpc out` (necesario para `EXEC ... AT`) y un timeout de conexión de 5 s,
- prueba cada enlace con `sp_testlinkedserver` y cuenta los pedidos remotos.

Si usa **SQL Server 2019** y da error de proveedor, cambie al inicio del script `@proveedor = N'SQLNCLI11'` y `@opciones = N''`.

**Captura de evidencia:** *Objetos de servidor → Servidores vinculados* desplegado (se ven las tablas remotas) y el resultado de las pruebas.

## Paso 7. Backend y Frontend (en cada sucursal)

```bat
cd backend
copy .env.example .env
notepad .env
npm install
npm start
```

En `.env` cambie según la sucursal:

| Sucursal | SUCURSAL_ID | DB_NOMBRE |
|---|---|---|
| Norte | 1 | KFC_SucursalNorte |
| Centro | 2 | KFC_SucursalCentro |
| Sur | 3 | KFC_SucursalSur |

Si usa SQL Server Express con instancia con nombre, ponga `DB_INSTANCIA=SQLEXPRESS` (o fije el puerto 1433 como en el paso 3).

También puede iniciar todo con doble clic en `config/iniciar_sucursal.bat`.

- **Autoservicio (cliente):** `http://localhost:3000/`
- **Panel de la red y consultas distribuidas:** `http://localhost:3000/panel.html`
- Desde otra sucursal: `http://192.168.10.12:3000/panel.html`

## Paso 8. Consultas distribuidas

Hay dos formas de ejecutarlas (conviene mostrar ambas en el informe):
1. **SSMS:** abra `database/sucursal_xxx/05_consultas_distribuidas.sql` y ejecute cada bloque.
2. **Panel web:** pestaña *Consultas distribuidas* → **Ejecutar las 10**. Muestra el SQL, el resultado y el tiempo de cada una.

## Paso 9. Prueba de operación independiente

1. Apague (o desconecte la red de) la Sucursal Sur.
2. En la Sucursal Norte, haga una compra en el autoservicio: **funciona**, porque el pedido solo usa la base local.
3. En el panel de la Sucursal Norte, la tarjeta Sucursal Sur aparece **SIN CONEXIÓN** y las consultas distribuidas que la usan muestran el error del Linked Server.
4. Vuelva a encender la Sucursal Sur: al pulsar *Probar conectividad* vuelve a aparecer **EN LÍNEA** y las consultas incluyen sus datos.

## Problemas frecuentes

| Error | Causa y solución |
|---|---|
| `Login failed for user 'kfc_link'` | Falta el script 03 en la sucursal remota o no está en modo de autenticación mixto (paso 3). |
| `Named Pipes Provider: Could not open a connection` / timeout | Firewall cerrado, TCP/IP deshabilitado o puerto dinámico. Revise los pasos 3 y 4 y use `Test-NetConnection IP -Port 1433`. |
| `SSL Provider: The certificate chain was issued by an authority that is not trusted` | Use el script 04 tal cual (incluye `TrustServerCertificate=Yes`). |
| `Server 'SUCURSAL_CENTRO' is not configured for RPC` | Falta `rpc out = true` (lo pone el script 04). |
| `Heterogeneous queries require the ANSI_NULLS and ANSI_WARNINGS options` | Ejecute las consultas desde el script 05, que ya fija esas opciones. |
| El backend dice `No hay conexión con la base de datos` | Revise `backend/.env` (usuario `kfc_app`, clave, nombre de la base y de la instancia). |
