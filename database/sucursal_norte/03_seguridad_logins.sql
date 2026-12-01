/* =====================================================================
   Script 03 - Logins y permisos en SUCURSAL_NORTE
   Requisito: la instancia debe estar en modo de autenticación mixta
   (SQL Server y Windows). Ver docs/GUIA_CONFIGURACION.md, paso 3.
   ===================================================================== */
USE master;
GO

-- Opcional: activar autenticación mixta por T-SQL (luego REINICIAR el servicio)
-- EXEC xp_instance_regwrite N'HKEY_LOCAL_MACHINE',
--      N'Software\Microsoft\MSSQLServer\MSSQLServer', N'LoginMode', REG_DWORD, 2;

-- Login que usa el Backend de esta sucursal
IF SUSER_ID(N'kfc_app') IS NULL
    CREATE LOGIN kfc_app WITH PASSWORD = N'Autoservicio#2026', CHECK_POLICY = OFF, DEFAULT_DATABASE = KFC_SucursalNorte;
ELSE
    ALTER LOGIN kfc_app WITH PASSWORD = N'Autoservicio#2026';
GO

-- Login con el que las OTRAS sucursales entran a esta por el Linked Server
IF SUSER_ID(N'kfc_link') IS NULL
    CREATE LOGIN kfc_link WITH PASSWORD = N'Enlace#Red2026', CHECK_POLICY = OFF, DEFAULT_DATABASE = KFC_SucursalNorte;
ELSE
    ALTER LOGIN kfc_link WITH PASSWORD = N'Enlace#Red2026';
GO

USE KFC_SucursalNorte;
GO
IF USER_ID(N'kfc_app') IS NULL CREATE USER kfc_app FOR LOGIN kfc_app;
IF USER_ID(N'kfc_link') IS NULL CREATE USER kfc_link FOR LOGIN kfc_link;
GO

-- Backend: lee y escribe, y ejecuta el procedimiento de pedidos
ALTER ROLE db_datareader ADD MEMBER kfc_app;
ALTER ROLE db_datawriter ADD MEMBER kfc_app;
GRANT EXECUTE ON dbo.sp_RegistrarPedido TO kfc_app;
GRANT EXECUTE ON dbo.fn_ValidarCedula TO kfc_app;
GRANT VIEW DEFINITION TO kfc_app;
GO

-- Linked Server: lectura de todo y actualización solo del catálogo (consulta 10)
ALTER ROLE db_datareader ADD MEMBER kfc_link;
GRANT UPDATE ON dbo.Combo TO kfc_link;
GRANT UPDATE ON dbo.Producto TO kfc_link;
GRANT INSERT ON dbo.AuditoriaPrecio TO kfc_link;
GO

PRINT N'Logins kfc_app y kfc_link listos en SUCURSAL_NORTE.';
GO
