/* =====================================================================
   Actualiza la tabla dbo.Sucursal de una base YA cargada para que conozca
   la 4.ª sucursal (Oeste) y las direcciones actuales, sin borrar pedidos.
   Ejecutar conectado a la base de cada sucursal existente
   (KFC_SucursalNorte, KFC_SucursalCentro, KFC_SucursalSur).
   ===================================================================== */
SET NOCOUNT ON;

IF NOT EXISTS (SELECT 1 FROM dbo.Sucursal WHERE id_sucursal = 4)
    INSERT INTO dbo.Sucursal (id_sucursal, codigo, nombre, ubicacion, ciudad, servidor, base_datos, ip_servidor, es_local, estado)
    VALUES (4, 'OES', N'KFC Sucursal Oeste', N'Riocentro Ceibos, patio de comidas', N'Guayaquil',
            'SUCURSAL_OESTE', 'KFC_SucursalOeste', 'kfc-sucursal-oeste-fr.database.windows.net', 0, 'ACTIVO');

UPDATE dbo.Sucursal SET ip_servidor = '192.188.58.24' WHERE id_sucursal = 1;
UPDATE dbo.Sucursal SET ip_servidor = 'kfc-sucursal-centro-fr.database.windows.net' WHERE id_sucursal = 2;
UPDATE dbo.Sucursal SET ip_servidor = 'kfc-sucursal-sur.ctia6k2gu61w.us-east-2.rds.amazonaws.com' WHERE id_sucursal = 3;

SELECT id_sucursal, codigo, nombre, ip_servidor, es_local FROM dbo.Sucursal ORDER BY id_sucursal;
