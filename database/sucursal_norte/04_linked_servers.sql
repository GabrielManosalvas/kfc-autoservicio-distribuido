/* =====================================================================
   Script 04 - Linked Servers en SUCURSAL_NORTE (192.188.58.24)
   Crea los enlaces hacia las otras sucursales de la red:
     SUCURSAL_CENTRO  ->  kfc-sucursal-centro-fr.database.windows.net:1433  (KFC_SucursalCentro)
     SUCURSAL_SUR  ->  kfc-sucursal-sur.ctia6k2gu61w.us-east-2.rds.amazonaws.com:1433  (KFC_SucursalSur)
     SUCURSAL_OESTE  ->  kfc-sucursal-oeste-fr.database.windows.net:1433  (KFC_SucursalOeste)
   Antes de ejecutarlo: TCP/IP habilitado, puerto 1433 fijo, firewall
   abierto y script 03 ejecutado en TODAS las sucursales.
   Sucursales en la nube (RDS/Azure): el grupo de seguridad o firewall de
   cada una debe permitir el puerto 1433 desde la IP PÚBLICA de las demás.
   Una sucursal en la nube no puede llegar a una IP privada (192.168.x.x)
   sin VPN: ese enlace fallará en sp_testlinkedserver.
   ===================================================================== */
USE master;
GO

-- SQL Server 2022 trae MSOLEDBSQL. En SQL Server 2019 sin ese driver use N'SQLNCLI11'
-- y cambie @opciones por N'' (SQLNCLI11 no cifra por defecto).
DECLARE @proveedor NVARCHAR(50) = N'MSOLEDBSQL';
DECLARE @usuario   NVARCHAR(50) = N'kfc_link';
DECLARE @clave     NVARCHAR(50) = N'Enlace#Red2026';

DECLARE @enlaces TABLE (nombre SYSNAME, origen NVARCHAR(200), catalogo SYSNAME, opciones NVARCHAR(200));
INSERT INTO @enlaces VALUES
    (N'SUCURSAL_CENTRO', N'kfc-sucursal-centro-fr.database.windows.net,1433', N'KFC_SucursalCentro', N'Encrypt=yes;TrustServerCertificate=no;User ID=kfc_link'),
    (N'SUCURSAL_SUR', N'kfc-sucursal-sur.ctia6k2gu61w.us-east-2.rds.amazonaws.com,1433', N'', N'Encrypt=no;TrustServerCertificate=yes;User ID=kfc_link'),
    (N'SUCURSAL_OESTE', N'kfc-sucursal-oeste-fr.database.windows.net,1433', N'KFC_SucursalOeste', N'Encrypt=yes;TrustServerCertificate=no;User ID=kfc_link');

DECLARE @nombre SYSNAME, @origen NVARCHAR(200), @catalogo SYSNAME, @opciones NVARCHAR(200), @yo SYSNAME;
DECLARE c CURSOR LOCAL FAST_FORWARD FOR SELECT nombre, origen, NULLIF(catalogo, N''), opciones FROM @enlaces;
OPEN c;
FETCH NEXT FROM c INTO @nombre, @origen, @catalogo, @opciones;
WHILE @@FETCH_STATUS = 0
BEGIN
    IF EXISTS (SELECT 1 FROM sys.servers WHERE name = @nombre AND is_linked = 1)
        EXEC sp_dropserver @server = @nombre, @droplogins = 'droplogins';

    EXEC sp_addlinkedserver
         @server     = @nombre,
         @srvproduct = N'',
         @provider   = @proveedor,
         @datasrc    = @origen,
         @provstr    = @opciones,
         @catalog    = @catalogo;   -- obligatorio para Azure SQL (usuarios contenidos)

    -- Todos los logins locales se conectan al remoto como kfc_link
    EXEC sp_addlinkedsrvlogin
         @rmtsrvname  = @nombre,
         @useself     = N'FALSE',
         @locallogin  = NULL,
         @rmtuser     = @usuario,
         @rmtpassword = @clave;

    -- Mapeos explícitos (RDS y algunas instancias no aplican el mapeo general):
    -- el Backend (kfc_app) y el usuario que ejecuta este script
    EXEC sp_addlinkedsrvlogin @rmtsrvname = @nombre, @useself = N'FALSE', @locallogin = N'kfc_app',
         @rmtuser = @usuario, @rmtpassword = @clave;
    SET @yo = SUSER_SNAME();
    IF @yo <> N'kfc_app'
        EXEC sp_addlinkedsrvlogin @rmtsrvname = @nombre, @useself = N'FALSE', @locallogin = @yo,
             @rmtuser = @usuario, @rmtpassword = @clave;

    EXEC sp_serveroption @nombre, N'data access', N'true';
    EXEC sp_serveroption @nombre, N'rpc', N'true';
    EXEC sp_serveroption @nombre, N'rpc out', N'true';          -- necesario para EXEC ... AT
    EXEC sp_serveroption @nombre, N'collation compatible', N'true';
    EXEC sp_serveroption @nombre, N'connect timeout', N'5';     -- falla rápido si la sucursal está apagada
    EXEC sp_serveroption @nombre, N'query timeout', N'30';
    EXEC sp_serveroption @nombre, N'remote proc transaction promotion', N'false';

    PRINT N'Linked Server creado: ' + @nombre + N' -> ' + @origen;
    FETCH NEXT FROM c INTO @nombre, @origen, @catalogo, @opciones;
END
CLOSE c; DEALLOCATE c;
GO

-- Verificación de conectividad
SELECT name AS linked_server, data_source, provider, is_rpc_out_enabled, modify_date
FROM sys.servers WHERE is_linked = 1;
GO
EXEC sp_testlinkedserver N'SUCURSAL_CENTRO';
SELECT 'SUCURSAL_CENTRO' AS servidor, @@SERVERNAME AS desde, COUNT(*) AS pedidos_remotos FROM SUCURSAL_CENTRO.KFC_SucursalCentro.dbo.Pedido;
GO
EXEC sp_testlinkedserver N'SUCURSAL_SUR';
SELECT 'SUCURSAL_SUR' AS servidor, @@SERVERNAME AS desde, COUNT(*) AS pedidos_remotos FROM SUCURSAL_SUR.KFC_SucursalSur.dbo.Pedido;
GO
EXEC sp_testlinkedserver N'SUCURSAL_OESTE';
SELECT 'SUCURSAL_OESTE' AS servidor, @@SERVERNAME AS desde, COUNT(*) AS pedidos_remotos FROM SUCURSAL_OESTE.KFC_SucursalOeste.dbo.Pedido;
GO
