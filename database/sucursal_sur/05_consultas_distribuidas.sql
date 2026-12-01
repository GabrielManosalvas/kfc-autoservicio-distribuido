/* =====================================================================
   Script 05 - Diez consultas distribuidas ejecutadas desde SUCURSAL_SUR
   Local : KFC_SucursalSur.dbo  (nombre de 3 partes)
   Remoto: SUCURSAL_NORTE.KFC_SucursalNorte.dbo y SUCURSAL_CENTRO.KFC_SucursalCentro.dbo y SUCURSAL_OESTE.KFC_SucursalOeste.dbo  (4 partes)
   ===================================================================== */
USE KFC_SucursalSur;
GO
SET ANSI_NULLS ON;
SET ANSI_WARNINGS ON;      -- obligatorias para consultas distribuidas
SET QUOTED_IDENTIFIER ON;
SET NOCOUNT ON;
GO

/* ---------------------------------------------------------------------
   CONSULTA 1: Consolidado de pedidos de todas las sucursales
   Técnica: UNION ALL con nombres de 4 partes
   Une con UNION ALL los pedidos almacenados en todos los servidores
   para obtener una vista única de todas las ventas de la red de
   sucursales.
   --------------------------------------------------------------------- */
SELECT s.nombre AS sucursal, p.numero_pedido, p.fecha, p.tipo_consumo, p.total, p.estado
FROM SUCURSAL_NORTE.KFC_SucursalNorte.dbo.Pedido p JOIN SUCURSAL_NORTE.KFC_SucursalNorte.dbo.Sucursal s ON s.id_sucursal = p.id_sucursal
UNION ALL
SELECT s.nombre AS sucursal, p.numero_pedido, p.fecha, p.tipo_consumo, p.total, p.estado
FROM SUCURSAL_CENTRO.KFC_SucursalCentro.dbo.Pedido p JOIN SUCURSAL_CENTRO.KFC_SucursalCentro.dbo.Sucursal s ON s.id_sucursal = p.id_sucursal
UNION ALL
SELECT s.nombre AS sucursal, p.numero_pedido, p.fecha, p.tipo_consumo, p.total, p.estado
FROM KFC_SucursalSur.dbo.Pedido p JOIN KFC_SucursalSur.dbo.Sucursal s ON s.id_sucursal = p.id_sucursal
UNION ALL
SELECT s.nombre AS sucursal, p.numero_pedido, p.fecha, p.tipo_consumo, p.total, p.estado
FROM SUCURSAL_OESTE.KFC_SucursalOeste.dbo.Pedido p JOIN SUCURSAL_OESTE.KFC_SucursalOeste.dbo.Sucursal s ON s.id_sucursal = p.id_sucursal
ORDER BY fecha DESC;
GO

/* ---------------------------------------------------------------------
   CONSULTA 2: Ventas totales y ticket promedio por sucursal
   Técnica: CTE + UNION ALL + GROUP BY
   Agrupa los pedidos no anulados de todos los servidores y calcula el
   número de pedidos, las ventas y el ticket promedio de cada sucursal.
   --------------------------------------------------------------------- */
WITH ventas AS (
    SELECT id_sucursal, total FROM SUCURSAL_NORTE.KFC_SucursalNorte.dbo.Pedido WHERE estado <> 'ANULADO'
    UNION ALL
    SELECT id_sucursal, total FROM SUCURSAL_CENTRO.KFC_SucursalCentro.dbo.Pedido WHERE estado <> 'ANULADO'
    UNION ALL
    SELECT id_sucursal, total FROM KFC_SucursalSur.dbo.Pedido WHERE estado <> 'ANULADO'
    UNION ALL
    SELECT id_sucursal, total FROM SUCURSAL_OESTE.KFC_SucursalOeste.dbo.Pedido WHERE estado <> 'ANULADO'
)
SELECT s.nombre AS sucursal, s.ubicacion,
       COUNT(*)                        AS pedidos,
       SUM(v.total)                    AS ventas_usd,
       CAST(AVG(v.total) AS DECIMAL(10,2)) AS ticket_promedio
FROM ventas v
JOIN KFC_SucursalSur.dbo.Sucursal s ON s.id_sucursal = v.id_sucursal
GROUP BY s.nombre, s.ubicacion
ORDER BY ventas_usd DESC;
GO

/* ---------------------------------------------------------------------
   CONSULTA 3: Top 5 de combos más vendidos en todas las sucursales
   Técnica: JOIN remoto + agregación global
   Combina el detalle de pedidos de todos los servidores con su
   catálogo de combos y obtiene los cinco combos con más unidades
   vendidas.
   --------------------------------------------------------------------- */
WITH detalle AS (
    SELECT c.codigo, c.nombre, d.cantidad, d.subtotal
    FROM SUCURSAL_NORTE.KFC_SucursalNorte.dbo.DetallePedido d
    JOIN SUCURSAL_NORTE.KFC_SucursalNorte.dbo.Combo c ON c.id_combo = d.id_combo
    JOIN SUCURSAL_NORTE.KFC_SucursalNorte.dbo.Pedido p ON p.id_pedido = d.id_pedido
    WHERE d.tipo_item = 'COMBO' AND p.estado <> 'ANULADO'
    UNION ALL
    SELECT c.codigo, c.nombre, d.cantidad, d.subtotal
    FROM SUCURSAL_CENTRO.KFC_SucursalCentro.dbo.DetallePedido d
    JOIN SUCURSAL_CENTRO.KFC_SucursalCentro.dbo.Combo c ON c.id_combo = d.id_combo
    JOIN SUCURSAL_CENTRO.KFC_SucursalCentro.dbo.Pedido p ON p.id_pedido = d.id_pedido
    WHERE d.tipo_item = 'COMBO' AND p.estado <> 'ANULADO'
    UNION ALL
    SELECT c.codigo, c.nombre, d.cantidad, d.subtotal
    FROM KFC_SucursalSur.dbo.DetallePedido d
    JOIN KFC_SucursalSur.dbo.Combo c ON c.id_combo = d.id_combo
    JOIN KFC_SucursalSur.dbo.Pedido p ON p.id_pedido = d.id_pedido
    WHERE d.tipo_item = 'COMBO' AND p.estado <> 'ANULADO'
    UNION ALL
    SELECT c.codigo, c.nombre, d.cantidad, d.subtotal
    FROM SUCURSAL_OESTE.KFC_SucursalOeste.dbo.DetallePedido d
    JOIN SUCURSAL_OESTE.KFC_SucursalOeste.dbo.Combo c ON c.id_combo = d.id_combo
    JOIN SUCURSAL_OESTE.KFC_SucursalOeste.dbo.Pedido p ON p.id_pedido = d.id_pedido
    WHERE d.tipo_item = 'COMBO' AND p.estado <> 'ANULADO'
)
SELECT TOP (5) codigo, MAX(nombre) AS combo,
       SUM(cantidad) AS unidades_vendidas,
       SUM(subtotal) AS ingresos_usd
FROM detalle
GROUP BY codigo
ORDER BY unidades_vendidas DESC, ingresos_usd DESC;
GO

/* ---------------------------------------------------------------------
   CONSULTA 4: Recaudación por forma de pago y sucursal
   Técnica: UNION ALL + función de ventana SUM() OVER()
   Muestra cuánto se cobró con cada forma de pago en cada sucursal y su
   participación porcentual sobre el total de la red.
   --------------------------------------------------------------------- */
WITH pagos AS (
    SELECT s.nombre AS sucursal, f.nombre AS forma_pago, pg.monto
    FROM SUCURSAL_NORTE.KFC_SucursalNorte.dbo.Pago pg
    JOIN SUCURSAL_NORTE.KFC_SucursalNorte.dbo.FormaPago f ON f.id_forma_pago = pg.id_forma_pago
    JOIN SUCURSAL_NORTE.KFC_SucursalNorte.dbo.Pedido p ON p.id_pedido = pg.id_pedido
    JOIN SUCURSAL_NORTE.KFC_SucursalNorte.dbo.Sucursal s ON s.id_sucursal = p.id_sucursal
    WHERE pg.estado IN ('APROBADO', 'PENDIENTE')
    UNION ALL
    SELECT s.nombre AS sucursal, f.nombre AS forma_pago, pg.monto
    FROM SUCURSAL_CENTRO.KFC_SucursalCentro.dbo.Pago pg
    JOIN SUCURSAL_CENTRO.KFC_SucursalCentro.dbo.FormaPago f ON f.id_forma_pago = pg.id_forma_pago
    JOIN SUCURSAL_CENTRO.KFC_SucursalCentro.dbo.Pedido p ON p.id_pedido = pg.id_pedido
    JOIN SUCURSAL_CENTRO.KFC_SucursalCentro.dbo.Sucursal s ON s.id_sucursal = p.id_sucursal
    WHERE pg.estado IN ('APROBADO', 'PENDIENTE')
    UNION ALL
    SELECT s.nombre AS sucursal, f.nombre AS forma_pago, pg.monto
    FROM KFC_SucursalSur.dbo.Pago pg
    JOIN KFC_SucursalSur.dbo.FormaPago f ON f.id_forma_pago = pg.id_forma_pago
    JOIN KFC_SucursalSur.dbo.Pedido p ON p.id_pedido = pg.id_pedido
    JOIN KFC_SucursalSur.dbo.Sucursal s ON s.id_sucursal = p.id_sucursal
    WHERE pg.estado IN ('APROBADO', 'PENDIENTE')
    UNION ALL
    SELECT s.nombre AS sucursal, f.nombre AS forma_pago, pg.monto
    FROM SUCURSAL_OESTE.KFC_SucursalOeste.dbo.Pago pg
    JOIN SUCURSAL_OESTE.KFC_SucursalOeste.dbo.FormaPago f ON f.id_forma_pago = pg.id_forma_pago
    JOIN SUCURSAL_OESTE.KFC_SucursalOeste.dbo.Pedido p ON p.id_pedido = pg.id_pedido
    JOIN SUCURSAL_OESTE.KFC_SucursalOeste.dbo.Sucursal s ON s.id_sucursal = p.id_sucursal
    WHERE pg.estado IN ('APROBADO', 'PENDIENTE')
)
SELECT forma_pago, sucursal,
       COUNT(*)   AS transacciones,
       SUM(monto) AS monto_usd,
       CAST(100.0 * SUM(monto) / SUM(SUM(monto)) OVER () AS DECIMAL(5,2)) AS porcentaje_red
FROM pagos
GROUP BY forma_pago, sucursal
ORDER BY forma_pago, sucursal;
GO

/* ---------------------------------------------------------------------
   CONSULTA 5: Productos adicionales más pedidos en la red
   Técnica: JOIN distribuido + TOP
   Identifica los productos que los clientes agregan por separado
   (fuera de un combo) sumando las ventas de todas las sucursales.
   --------------------------------------------------------------------- */
WITH adicionales AS (
    SELECT pr.codigo, pr.nombre, d.cantidad, d.subtotal
    FROM SUCURSAL_NORTE.KFC_SucursalNorte.dbo.DetallePedido d JOIN SUCURSAL_NORTE.KFC_SucursalNorte.dbo.Producto pr ON pr.id_producto = d.id_producto
    WHERE d.tipo_item = 'PRODUCTO'
    UNION ALL
    SELECT pr.codigo, pr.nombre, d.cantidad, d.subtotal
    FROM SUCURSAL_CENTRO.KFC_SucursalCentro.dbo.DetallePedido d JOIN SUCURSAL_CENTRO.KFC_SucursalCentro.dbo.Producto pr ON pr.id_producto = d.id_producto
    WHERE d.tipo_item = 'PRODUCTO'
    UNION ALL
    SELECT pr.codigo, pr.nombre, d.cantidad, d.subtotal
    FROM KFC_SucursalSur.dbo.DetallePedido d JOIN KFC_SucursalSur.dbo.Producto pr ON pr.id_producto = d.id_producto
    WHERE d.tipo_item = 'PRODUCTO'
    UNION ALL
    SELECT pr.codigo, pr.nombre, d.cantidad, d.subtotal
    FROM SUCURSAL_OESTE.KFC_SucursalOeste.dbo.DetallePedido d JOIN SUCURSAL_OESTE.KFC_SucursalOeste.dbo.Producto pr ON pr.id_producto = d.id_producto
    WHERE d.tipo_item = 'PRODUCTO'
)
SELECT TOP (10) codigo, MAX(nombre) AS producto,
       SUM(cantidad) AS unidades,
       SUM(subtotal) AS ingresos_usd
FROM adicionales
GROUP BY codigo
ORDER BY unidades DESC;
GO

/* ---------------------------------------------------------------------
   CONSULTA 6: Inventario comparativo entre sucursales (alerta de stock)
   Técnica: JOIN entre tablas de servidores distintos
   Cruza el catálogo de productos de todos los servidores por su código
   y muestra el stock de cada sucursal, marcando los productos con
   menos de 25 unidades en alguna de ellas.
   --------------------------------------------------------------------- */
SELECT p1.codigo, p1.nombre,
       p1.stock AS stock_norte,
       p2.stock AS stock_centro,
       p3.stock AS stock_sur,
       p4.stock AS stock_oeste,
       p1.stock + p2.stock + p3.stock + p4.stock AS stock_total,
       CASE WHEN p1.stock < 25 OR p2.stock < 25 OR p3.stock < 25 OR p4.stock < 25
            THEN 'REPONER' ELSE 'OK' END AS alerta
FROM SUCURSAL_NORTE.KFC_SucursalNorte.dbo.Producto p1
JOIN SUCURSAL_CENTRO.KFC_SucursalCentro.dbo.Producto p2 ON p2.codigo = p1.codigo
JOIN KFC_SucursalSur.dbo.Producto p3 ON p3.codigo = p1.codigo
JOIN SUCURSAL_OESTE.KFC_SucursalOeste.dbo.Producto p4 ON p4.codigo = p1.codigo
ORDER BY alerta DESC, stock_total ASC;
GO

/* ---------------------------------------------------------------------
   CONSULTA 7: Diferencias de precios de combos entre sucursales
   Técnica: JOIN distribuido + filtro de inconsistencias
   Compara el precio de cada combo en todas las sucursales y lista solo
   aquellos cuyo precio no coincide en todas ellas.
   --------------------------------------------------------------------- */
SELECT c1.codigo, c1.nombre,
       c1.precio AS precio_norte,
       c2.precio AS precio_centro,
       c3.precio AS precio_sur,
       c4.precio AS precio_oeste,
       (SELECT MAX(v) - MIN(v) FROM (VALUES (c1.precio), (c2.precio), (c3.precio), (c4.precio)) AS t(v)) AS diferencia_max
FROM SUCURSAL_NORTE.KFC_SucursalNorte.dbo.Combo c1
JOIN SUCURSAL_CENTRO.KFC_SucursalCentro.dbo.Combo c2 ON c2.codigo = c1.codigo
JOIN KFC_SucursalSur.dbo.Combo c3 ON c3.codigo = c1.codigo
JOIN SUCURSAL_OESTE.KFC_SucursalOeste.dbo.Combo c4 ON c4.codigo = c1.codigo
WHERE (SELECT MAX(v) - MIN(v) FROM (VALUES (c1.precio), (c2.precio), (c3.precio), (c4.precio)) AS t(v)) > 0
ORDER BY diferencia_max DESC;
GO

/* ---------------------------------------------------------------------
   CONSULTA 8: Clientes que compraron en más de una sucursal
   Técnica: UNION ALL + GROUP BY + HAVING + STRING_AGG
   Busca por número de identificación a los clientes registrados que
   han hecho pedidos en dos o más sucursales de la red.
   --------------------------------------------------------------------- */
WITH visitas AS (
    SELECT DISTINCT cl.identificacion, cl.nombres, p.id_sucursal
    FROM SUCURSAL_NORTE.KFC_SucursalNorte.dbo.Pedido p JOIN SUCURSAL_NORTE.KFC_SucursalNorte.dbo.Cliente cl ON cl.id_cliente = p.id_cliente
    WHERE cl.tipo_identificacion <> 'CONSUMIDOR_FINAL'
    UNION ALL
    SELECT DISTINCT cl.identificacion, cl.nombres, p.id_sucursal
    FROM SUCURSAL_CENTRO.KFC_SucursalCentro.dbo.Pedido p JOIN SUCURSAL_CENTRO.KFC_SucursalCentro.dbo.Cliente cl ON cl.id_cliente = p.id_cliente
    WHERE cl.tipo_identificacion <> 'CONSUMIDOR_FINAL'
    UNION ALL
    SELECT DISTINCT cl.identificacion, cl.nombres, p.id_sucursal
    FROM KFC_SucursalSur.dbo.Pedido p JOIN KFC_SucursalSur.dbo.Cliente cl ON cl.id_cliente = p.id_cliente
    WHERE cl.tipo_identificacion <> 'CONSUMIDOR_FINAL'
    UNION ALL
    SELECT DISTINCT cl.identificacion, cl.nombres, p.id_sucursal
    FROM SUCURSAL_OESTE.KFC_SucursalOeste.dbo.Pedido p JOIN SUCURSAL_OESTE.KFC_SucursalOeste.dbo.Cliente cl ON cl.id_cliente = p.id_cliente
    WHERE cl.tipo_identificacion <> 'CONSUMIDOR_FINAL'
)
SELECT v.identificacion, MAX(v.nombres) AS cliente,
       COUNT(DISTINCT v.id_sucursal) AS sucursales_visitadas,
       STRING_AGG(s.nombre, ', ') WITHIN GROUP (ORDER BY s.nombre) AS sucursales
FROM visitas v
JOIN KFC_SucursalSur.dbo.Sucursal s ON s.id_sucursal = v.id_sucursal
GROUP BY v.identificacion
HAVING COUNT(DISTINCT v.id_sucursal) > 1
ORDER BY sucursales_visitadas DESC, cliente;
GO

/* ---------------------------------------------------------------------
   CONSULTA 9: Horas pico de la red con OPENQUERY
   Técnica: OPENQUERY (consulta de paso a través)
   Envía la agregación por hora a cada servidor remoto con OPENQUERY
   (la consulta se ejecuta en el servidor remoto y solo viaja el
   resultado) y la combina con la del servidor local.
   --------------------------------------------------------------------- */
WITH por_hora AS (
    SELECT DATEPART(HOUR, fecha) AS hora, COUNT(*) AS pedidos, SUM(total) AS ventas
    FROM KFC_SucursalSur.dbo.Pedido WHERE estado <> 'ANULADO'
    GROUP BY DATEPART(HOUR, fecha)
    UNION ALL
    SELECT hora, pedidos, ventas FROM OPENQUERY(SUCURSAL_NORTE,
        'SELECT DATEPART(HOUR, fecha) AS hora, COUNT(*) AS pedidos, SUM(total) AS ventas
         FROM KFC_SucursalNorte.dbo.Pedido WHERE estado <> ''ANULADO''
         GROUP BY DATEPART(HOUR, fecha)')
    UNION ALL
    SELECT hora, pedidos, ventas FROM OPENQUERY(SUCURSAL_CENTRO,
        'SELECT DATEPART(HOUR, fecha) AS hora, COUNT(*) AS pedidos, SUM(total) AS ventas
         FROM KFC_SucursalCentro.dbo.Pedido WHERE estado <> ''ANULADO''
         GROUP BY DATEPART(HOUR, fecha)')
    UNION ALL
    SELECT hora, pedidos, ventas FROM OPENQUERY(SUCURSAL_OESTE,
        'SELECT DATEPART(HOUR, fecha) AS hora, COUNT(*) AS pedidos, SUM(total) AS ventas
         FROM KFC_SucursalOeste.dbo.Pedido WHERE estado <> ''ANULADO''
         GROUP BY DATEPART(HOUR, fecha)')
)
SELECT RIGHT('0' + CAST(hora AS VARCHAR(2)), 2) + ':00' AS franja_horaria,
       SUM(pedidos) AS pedidos,
       SUM(ventas)  AS ventas_usd
FROM por_hora
GROUP BY hora
ORDER BY pedidos DESC, hora;
GO

/* ---------------------------------------------------------------------
   CONSULTA 10: Sincronización distribuida de precios (EXEC ... AT)
   Técnica: Escritura remota con EXEC (...) AT (RPC OUT)
   Toma el precio oficial del combo C001 en el servidor local y lo
   actualiza en los servidores remotos ejecutando el UPDATE
   directamente en cada uno con EXEC ... AT. El trigger de auditoría de
   cada servidor remoto registra el cambio. Al final se verifica el
   resultado leyendo todos los servidores.
   --------------------------------------------------------------------- */
DECLARE @codigo VARCHAR(10) = 'C001';
DECLARE @precio DECIMAL(10,2) = (SELECT precio FROM KFC_SucursalSur.dbo.Combo WHERE codigo = @codigo);

EXEC ('UPDATE KFC_SucursalNorte.dbo.Combo SET precio = ? WHERE codigo = ? AND precio <> ?', @precio, @codigo, @precio) AT SUCURSAL_NORTE;
EXEC ('UPDATE KFC_SucursalCentro.dbo.Combo SET precio = ? WHERE codigo = ? AND precio <> ?', @precio, @codigo, @precio) AT SUCURSAL_CENTRO;
EXEC ('UPDATE KFC_SucursalOeste.dbo.Combo SET precio = ? WHERE codigo = ? AND precio <> ?', @precio, @codigo, @precio) AT SUCURSAL_OESTE;

SELECT 'Norte' AS sucursal, codigo, nombre, precio FROM SUCURSAL_NORTE.KFC_SucursalNorte.dbo.Combo WHERE codigo = @codigo
UNION ALL
SELECT 'Centro' AS sucursal, codigo, nombre, precio FROM SUCURSAL_CENTRO.KFC_SucursalCentro.dbo.Combo WHERE codigo = @codigo
UNION ALL
SELECT 'Sur' AS sucursal, codigo, nombre, precio FROM KFC_SucursalSur.dbo.Combo WHERE codigo = @codigo
UNION ALL
SELECT 'Oeste' AS sucursal, codigo, nombre, precio FROM SUCURSAL_OESTE.KFC_SucursalOeste.dbo.Combo WHERE codigo = @codigo;
GO
