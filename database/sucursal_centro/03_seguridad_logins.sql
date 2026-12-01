/* =====================================================================
   Script 03 - Usuarios y permisos en SUCURSAL_CENTRO (kfc-sucursal-centro-fr.database.windows.net)
   Azure SQL Database no tiene logins de servidor para la aplicación:
   se usan USUARIOS CONTENIDOS en la base KFC_SucursalCentro. Ejecutar conectado a ella.
   ===================================================================== */
-- Usuario que usa el Backend de esta sucursal
IF USER_ID(N'kfc_app') IS NULL
    CREATE USER kfc_app WITH PASSWORD = N'Autoservicio#2026', DEFAULT_SCHEMA = dbo;
ELSE
    ALTER USER kfc_app WITH PASSWORD = N'Autoservicio#2026';
GO
-- Usuario con el que las OTRAS sucursales entran por el Linked Server
-- (el Linked Server debe indicar @catalog = N'KFC_SucursalCentro')
IF USER_ID(N'kfc_link') IS NULL
    CREATE USER kfc_link WITH PASSWORD = N'Enlace#Red2026', DEFAULT_SCHEMA = dbo;
ELSE
    ALTER USER kfc_link WITH PASSWORD = N'Enlace#Red2026';
GO

ALTER ROLE db_datareader ADD MEMBER kfc_app;
ALTER ROLE db_datawriter ADD MEMBER kfc_app;
GRANT EXECUTE ON dbo.sp_RegistrarPedido TO kfc_app;
GRANT EXECUTE ON dbo.fn_ValidarCedula TO kfc_app;
GRANT VIEW DEFINITION TO kfc_app;
GO

ALTER ROLE db_datareader ADD MEMBER kfc_link;
GRANT UPDATE ON dbo.Combo TO kfc_link;
GRANT UPDATE ON dbo.Producto TO kfc_link;
GRANT INSERT ON dbo.AuditoriaPrecio TO kfc_link;
GO

PRINT N'Usuarios contenidos kfc_app y kfc_link listos en SUCURSAL_CENTRO.';
GO
