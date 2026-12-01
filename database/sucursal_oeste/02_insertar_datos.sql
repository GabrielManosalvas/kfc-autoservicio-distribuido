/* =====================================================================
   Script 02 - Inserción de registros en KFC_SucursalOeste
   Sucursal: KFC Sucursal Oeste (SUCURSAL_OESTE)
   Pedidos históricos: 24 (noviembre 2026)
   ===================================================================== */
-- Azure SQL Database: ejecutar conectado directamente a KFC_SucursalOeste (no admite USE)
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
SET NOCOUNT ON;
SET XACT_ABORT ON;
BEGIN TRANSACTION;

-- Directorio de sucursales de la red
INSERT INTO dbo.Sucursal (id_sucursal, codigo, nombre, ubicacion, ciudad, servidor, base_datos, ip_servidor, es_local, estado) VALUES
(1, 'NOR', N'KFC Sucursal Norte', N'Mall del Sol, patio de comidas', N'Guayaquil', 'SUCURSAL_NORTE', 'KFC_SucursalNorte', '192.188.58.24', 0, 'ACTIVO'),
(2, 'CEN', N'KFC Sucursal Centro', N'Malecón 2000, zona de comidas', N'Guayaquil', 'SUCURSAL_CENTRO', 'KFC_SucursalCentro', 'kfc-sucursal-centro-fr.database.windows.net', 0, 'ACTIVO'),
(3, 'SUR', N'KFC Sucursal Sur', N'Mall del Sur, patio de comidas', N'Guayaquil', 'SUCURSAL_SUR', 'KFC_SucursalSur', 'kfc-sucursal-sur.ctia6k2gu61w.us-east-2.rds.amazonaws.com', 0, 'ACTIVO'),
(4, 'OES', N'KFC Sucursal Oeste', N'Riocentro Ceibos, patio de comidas', N'Guayaquil', 'SUCURSAL_OESTE', 'KFC_SucursalOeste', 'kfc-sucursal-oeste-fr.database.windows.net', 1, 'ACTIVO');

-- Categorías
INSERT INTO dbo.Categoria (nombre, descripcion, orden) VALUES
(N'Presas y alitas', N'Presas de pollo y alitas', 1),
(N'Hamburguesas y Twisters', N'Kentucky Burger y Twister', 2),
(N'Complementos', N'Papas, puré, ensalada y pan', 3),
(N'Bebidas', N'Gaseosas, agua y té', 4),
(N'Postres y helados', N'Helados y postres', 5);

-- Productos (precio con IVA incluido)
INSERT INTO dbo.Producto (codigo, id_categoria, nombre, descripcion, precio, stock, es_adicional, activo) VALUES
('P001', 1, N'Presa Original', N'Presa de pollo con la receta original de 11 especias', 2.50, 81, 1, 1),
('P002', 1, N'Presa Crispy', N'Presa de pollo extra crocante', 2.50, 102, 1, 1),
('P003', 1, N'Alitas Hot x6', N'Seis alitas picantes', 4.75, 115, 1, 1),
('P004', 3, N'Papas fritas medianas', N'Porción mediana de papas fritas', 1.90, 137, 1, 1),
('P005', 3, N'Papas fritas grandes', N'Porción grande de papas fritas', 2.50, 192, 1, 1),
('P006', 3, N'Puré de papa', N'Puré de papa con salsa gravy', 1.60, 159, 1, 1),
('P007', 3, N'Ensalada de col', N'Ensalada fresca de col', 1.60, 181, 1, 1),
('P008', 3, N'Pan', N'Pan suave', 0.60, 111, 1, 1),
('P009', 4, N'Gaseosa mediana', N'Bebida gaseosa 16 oz', 1.50, 177, 1, 1),
('P010', 4, N'Gaseosa grande', N'Bebida gaseosa 22 oz', 1.90, 18, 1, 1),
('P011', 4, N'Agua sin gas', N'Botella de agua 500 ml', 1.10, 185, 1, 1),
('P012', 2, N'Twister clásico', N'Tortilla con tiras de pollo, lechuga, tomate y salsa', 3.90, 64, 1, 1),
('P013', 2, N'Kentucky Burger', N'Hamburguesa de pollo crispy', 4.20, 89, 1, 1),
('P014', 5, N'Sundae de chocolate', N'Helado de vainilla con salsa de chocolate', 1.80, 131, 1, 1),
('P015', 5, N'Pie de manzana', N'Pastel horneado de manzana', 1.50, 130, 1, 1),
('P016', 4, N'Té helado', N'Té frío de durazno 16 oz', 1.70, 115, 1, 1);

-- Combos
INSERT INTO dbo.Combo (codigo, nombre, descripcion, precio, activo) VALUES
('C001', N'Combo 2 Presas', N'2 presas + papas medianas + gaseosa mediana + pan', 6.99, 1),
('C002', N'Combo 3 Presas', N'3 presas + papas medianas + gaseosa mediana + pan', 8.99, 1),
('C003', N'Big Box', N'2 presas + papas + puré + ensalada + gaseosa', 8.50, 1),
('C004', N'Combo Twister', N'Twister clásico + papas medianas + gaseosa mediana', 6.25, 1),
('C005', N'Combo Kentucky Burger', N'Kentucky Burger + papas medianas + gaseosa mediana', 6.50, 1),
('C006', N'Combo Alitas Hot', N'6 alitas picantes + papas medianas + gaseosa mediana', 7.25, 1),
('C007', N'Mega Balde 8 Presas', N'8 presas + 2 papas grandes + 2 gaseosas grandes', 21.99, 1),
('C008', N'Combo Kids', N'1 presa + papas medianas + agua + sundae', 4.49, 1);

-- Contenido de cada combo (N:M)
INSERT INTO dbo.ComboProducto (id_combo, id_producto, cantidad) VALUES
(1, 1, 2),
(1, 4, 1),
(1, 9, 1),
(1, 8, 1),
(2, 1, 3),
(2, 4, 1),
(2, 9, 1),
(2, 8, 1),
(3, 1, 2),
(3, 4, 1),
(3, 6, 1),
(3, 7, 1),
(3, 9, 1),
(4, 12, 1),
(4, 4, 1),
(4, 9, 1),
(5, 13, 1),
(5, 4, 1),
(5, 9, 1),
(6, 3, 1),
(6, 4, 1),
(6, 9, 1),
(7, 1, 4),
(7, 2, 4),
(7, 5, 2),
(7, 10, 2),
(8, 1, 1),
(8, 4, 1),
(8, 11, 1),
(8, 14, 1);

-- Formas de pago
INSERT INTO dbo.FormaPago (nombre, requiere_referencia, paga_en_caja, activo) VALUES
(N'Efectivo (pagar en caja)', 0, 1, 1),
(N'Tarjeta de crédito', 1, 0, 1),
(N'Tarjeta de débito', 1, 0, 1),
(N'Pago con código QR', 1, 0, 1);

-- Clientes (id 1 = consumidor final)
SET IDENTITY_INSERT dbo.Cliente ON;
INSERT INTO dbo.Cliente (id_cliente, identificacion, tipo_identificacion, nombres, correo, telefono, fecha_registro) VALUES
(1, '9999999999999', 'CONSUMIDOR_FINAL', N'CONSUMIDOR FINAL', NULL, NULL, '2026-10-01T00:00:00'),
(2, '0944006360', 'CEDULA', N'Andrea Paola Villacís', N'andrea.villacis@correo.ec', '0988689693', '2026-10-15T00:00:00'),
(3, '0929617983', 'CEDULA', N'Luis Fernando Macías', N'luis.macias@correo.ec', '0999088658', '2026-10-15T00:00:00'),
(4, '1727522789', 'CEDULA', N'Camila Nicole Espinoza', N'camila.espinoza@correo.ec', '0989640995', '2026-10-15T00:00:00'),
(5, '0921888061', 'CEDULA', N'Fernando Xavier Pazmiño', N'fernando.pazmino@correo.ec', '0986109531', '2026-10-15T00:00:00'),
(6, '0950664409', 'CEDULA', N'Karla Lisseth Salazar', N'karla.salazar@correo.ec', '0983096439', '2026-10-15T00:00:00'),
(7, '1720771698', 'CEDULA', N'Miguel Ángel Herrera', N'miguel.herrera@correo.ec', '0984871161', '2026-10-15T00:00:00'),
(8, '1733518185', 'CEDULA', N'Lucía Belén Aguirre', N'lucia.aguirre@correo.ec', '0991587281', '2026-10-15T00:00:00'),
(9, '0930024013', 'CEDULA', N'Bryan Steven Muñoz', N'bryan.munoz@correo.ec', '0992840054', '2026-10-15T00:00:00');
SET IDENTITY_INSERT dbo.Cliente OFF;

-- Pedidos históricos
SET IDENTITY_INSERT dbo.Pedido ON;
INSERT INTO dbo.Pedido (id_pedido, numero_pedido, id_sucursal, id_cliente, fecha, tipo_consumo, subtotal, iva, total, estado) VALUES
(1, 'OES-000001', 4, 1, '2026-11-03T19:03:55', 'LLEVAR', 12.16, 1.82, 13.98, 'ENTREGADO'),
(2, 'OES-000002', 4, 1, '2026-11-03T20:03:41', 'LLEVAR', 19.33, 2.90, 22.23, 'ENTREGADO'),
(3, 'OES-000003', 4, 2, '2026-11-04T13:51:01', 'LOCAL', 40.42, 6.06, 46.48, 'ENTREGADO'),
(4, 'OES-000004', 4, 1, '2026-11-06T14:02:32', 'LOCAL', 7.39, 1.11, 8.50, 'ENTREGADO'),
(5, 'OES-000005', 4, 5, '2026-11-07T13:25:26', 'LOCAL', 19.77, 2.97, 22.74, 'ENTREGADO'),
(6, 'OES-000006', 4, 8, '2026-11-07T21:22:27', 'LLEVAR', 6.08, 0.91, 6.99, 'ENTREGADO'),
(7, 'OES-000007', 4, 1, '2026-11-08T11:03:38', 'LLEVAR', 20.86, 3.13, 23.99, 'ENTREGADO'),
(8, 'OES-000008', 4, 1, '2026-11-08T19:17:37', 'LOCAL', 7.81, 1.17, 8.98, 'ANULADO'),
(9, 'OES-000009', 4, 2, '2026-11-08T20:30:52', 'LLEVAR', 7.82, 1.17, 8.99, 'ENTREGADO'),
(10, 'OES-000010', 4, 7, '2026-11-11T15:07:14', 'LOCAL', 10.70, 1.60, 12.30, 'ENTREGADO'),
(11, 'OES-000011', 4, 4, '2026-11-13T15:04:45', 'LOCAL', 19.12, 2.87, 21.99, 'ENTREGADO'),
(12, 'OES-000012', 4, 1, '2026-11-14T15:38:28', 'LLEVAR', 6.08, 0.91, 6.99, 'ENTREGADO'),
(13, 'OES-000013', 4, 1, '2026-11-16T19:30:25', 'LLEVAR', 18.86, 2.83, 21.69, 'ENTREGADO'),
(14, 'OES-000014', 4, 4, '2026-11-17T12:27:45', 'LOCAL', 6.08, 0.91, 6.99, 'ENTREGADO'),
(15, 'OES-000015', 4, 9, '2026-11-17T15:56:04', 'LOCAL', 6.08, 0.91, 6.99, 'ENTREGADO'),
(16, 'OES-000016', 4, 8, '2026-11-17T18:35:58', 'LOCAL', 11.64, 1.75, 13.39, 'ENTREGADO'),
(17, 'OES-000017', 4, 5, '2026-11-18T12:11:36', 'LOCAL', 29.12, 4.37, 33.49, 'ENTREGADO'),
(18, 'OES-000018', 4, 1, '2026-11-19T13:32:36', 'LLEVAR', 11.30, 1.70, 13.00, 'ENTREGADO'),
(19, 'OES-000019', 4, 5, '2026-11-19T14:02:04', 'LOCAL', 14.11, 2.12, 16.23, 'ENTREGADO'),
(20, 'OES-000020', 4, 7, '2026-11-23T13:02:13', 'LOCAL', 12.61, 1.89, 14.50, 'ENTREGADO'),
(21, 'OES-000021', 4, 3, '2026-11-25T19:17:38', 'LLEVAR', 6.08, 0.91, 6.99, 'ANULADO'),
(22, 'OES-000022', 4, 2, '2026-11-26T17:50:08', 'LOCAL', 12.60, 1.89, 14.49, 'ENTREGADO'),
(23, 'OES-000023', 4, 8, '2026-11-27T19:15:59', 'LLEVAR', 7.82, 1.17, 8.99, 'ENTREGADO'),
(24, 'OES-000024', 4, 2, '2026-11-27T19:58:44', 'LLEVAR', 15.63, 2.35, 17.98, 'ENTREGADO');
SET IDENTITY_INSERT dbo.Pedido OFF;

-- Detalle de pedidos
INSERT INTO dbo.DetallePedido (id_pedido, tipo_item, id_combo, id_producto, cantidad, precio_unitario) VALUES
(1, 'COMBO', 1, NULL, 2, 6.99),
(2, 'COMBO', 1, NULL, 1, 6.99),
(2, 'COMBO', 4, NULL, 1, 6.25),
(2, 'COMBO', 2, NULL, 1, 8.99),
(3, 'COMBO', 7, NULL, 2, 21.99),
(3, 'PRODUCTO', NULL, 2, 1, 2.50),
(4, 'COMBO', 3, NULL, 1, 8.50),
(5, 'COMBO', 3, NULL, 1, 8.50),
(5, 'COMBO', 6, NULL, 1, 7.25),
(5, 'COMBO', 1, NULL, 1, 6.99),
(6, 'COMBO', 1, NULL, 1, 6.99),
(7, 'COMBO', 3, NULL, 2, 8.50),
(7, 'COMBO', 1, NULL, 1, 6.99),
(8, 'COMBO', 8, NULL, 2, 4.49),
(9, 'COMBO', 2, NULL, 1, 8.99),
(10, 'COMBO', 3, NULL, 1, 8.50),
(10, 'PRODUCTO', NULL, 7, 2, 1.60),
(10, 'PRODUCTO', NULL, 8, 1, 0.60),
(11, 'COMBO', 7, NULL, 1, 21.99),
(12, 'COMBO', 1, NULL, 1, 6.99),
(13, 'COMBO', 3, NULL, 1, 8.50),
(13, 'PRODUCTO', NULL, 13, 1, 4.20),
(13, 'COMBO', 2, NULL, 1, 8.99),
(14, 'COMBO', 1, NULL, 1, 6.99),
(15, 'COMBO', 1, NULL, 1, 6.99),
(16, 'COMBO', 1, NULL, 1, 6.99),
(16, 'PRODUCTO', NULL, 11, 2, 1.10),
(16, 'PRODUCTO', NULL, 13, 1, 4.20),
(17, 'COMBO', 7, NULL, 1, 21.99),
(17, 'PRODUCTO', NULL, 5, 2, 2.50),
(17, 'COMBO', 5, NULL, 1, 6.50),
(18, 'COMBO', 5, NULL, 1, 6.50),
(18, 'PRODUCTO', NULL, 5, 2, 2.50),
(18, 'PRODUCTO', NULL, 15, 1, 1.50),
(19, 'COMBO', 8, NULL, 2, 4.49),
(19, 'COMBO', 6, NULL, 1, 7.25),
(20, 'COMBO', 5, NULL, 1, 6.50),
(20, 'PRODUCTO', NULL, 15, 2, 1.50),
(20, 'PRODUCTO', NULL, 1, 2, 2.50),
(21, 'COMBO', 1, NULL, 1, 6.99),
(22, 'COMBO', 1, NULL, 1, 6.99),
(22, 'PRODUCTO', NULL, 14, 2, 1.80),
(22, 'PRODUCTO', NULL, 12, 1, 3.90),
(23, 'COMBO', 2, NULL, 1, 8.99),
(24, 'COMBO', 2, NULL, 2, 8.99);

-- Pagos
INSERT INTO dbo.Pago (id_pedido, id_forma_pago, monto, referencia, fecha, estado) VALUES
(1, 2, 13.98, 'AUT-333066', '2026-11-03T19:03:55', 'APROBADO'),
(2, 4, 22.23, 'QR-192265', '2026-11-03T20:03:41', 'APROBADO'),
(3, 2, 46.48, 'AUT-704717', '2026-11-04T13:51:01', 'APROBADO'),
(4, 2, 8.50, 'AUT-540896', '2026-11-06T14:02:32', 'APROBADO'),
(5, 2, 22.74, 'AUT-985866', '2026-11-07T13:25:26', 'APROBADO'),
(6, 2, 6.99, 'AUT-297970', '2026-11-07T21:22:27', 'APROBADO'),
(7, 4, 23.99, 'QR-258821', '2026-11-08T11:03:38', 'APROBADO'),
(8, 2, 8.98, 'AUT-869918', '2026-11-08T19:17:37', 'REVERSADO'),
(9, 3, 8.99, 'AUT-663891', '2026-11-08T20:30:52', 'APROBADO'),
(10, 4, 12.30, 'QR-748328', '2026-11-11T15:07:14', 'APROBADO'),
(11, 2, 21.99, 'AUT-128457', '2026-11-13T15:04:45', 'APROBADO'),
(12, 4, 6.99, 'QR-608176', '2026-11-14T15:38:28', 'APROBADO'),
(13, 4, 21.69, 'QR-541034', '2026-11-16T19:30:25', 'APROBADO'),
(14, 3, 6.99, 'AUT-921704', '2026-11-17T12:27:45', 'APROBADO'),
(15, 4, 6.99, 'QR-677558', '2026-11-17T15:56:04', 'APROBADO'),
(16, 1, 13.39, NULL, '2026-11-17T18:35:58', 'APROBADO'),
(17, 3, 33.49, 'AUT-573324', '2026-11-18T12:11:36', 'APROBADO'),
(18, 2, 13.00, 'AUT-600986', '2026-11-19T13:32:36', 'APROBADO'),
(19, 4, 16.23, 'QR-581003', '2026-11-19T14:02:04', 'APROBADO'),
(20, 1, 14.50, NULL, '2026-11-23T13:02:13', 'APROBADO'),
(21, 3, 6.99, 'AUT-447485', '2026-11-25T19:17:38', 'REVERSADO'),
(22, 4, 14.49, 'QR-749636', '2026-11-26T17:50:08', 'APROBADO'),
(23, 3, 8.99, 'AUT-900035', '2026-11-27T19:15:59', 'APROBADO'),
(24, 2, 17.98, 'AUT-541077', '2026-11-27T19:58:44', 'APROBADO');

COMMIT TRANSACTION;
GO

-- La numeración de nuevos pedidos continúa después de los históricos
ALTER SEQUENCE dbo.seq_pedido RESTART WITH 25;
GO

-- Verificación
SELECT 'Sucursal' AS tabla, COUNT(*) AS registros FROM dbo.Sucursal UNION ALL
SELECT 'Categoria', COUNT(*) FROM dbo.Categoria UNION ALL
SELECT 'Producto', COUNT(*) FROM dbo.Producto UNION ALL
SELECT 'Combo', COUNT(*) FROM dbo.Combo UNION ALL
SELECT 'ComboProducto', COUNT(*) FROM dbo.ComboProducto UNION ALL
SELECT 'FormaPago', COUNT(*) FROM dbo.FormaPago UNION ALL
SELECT 'Cliente', COUNT(*) FROM dbo.Cliente UNION ALL
SELECT 'Pedido', COUNT(*) FROM dbo.Pedido UNION ALL
SELECT 'DetallePedido', COUNT(*) FROM dbo.DetallePedido UNION ALL
SELECT 'Pago', COUNT(*) FROM dbo.Pago;
GO
