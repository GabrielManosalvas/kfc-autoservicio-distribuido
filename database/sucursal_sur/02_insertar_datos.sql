/* =====================================================================
   Script 02 - Inserción de registros en KFC_SucursalSur
   Sucursal: KFC Sucursal Sur (SUCURSAL_SUR)
   Pedidos históricos: 22 (noviembre 2026)
   ===================================================================== */
USE KFC_SucursalSur;
GO
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
SET NOCOUNT ON;
SET XACT_ABORT ON;
BEGIN TRANSACTION;

-- Directorio de sucursales de la red
INSERT INTO dbo.Sucursal (id_sucursal, codigo, nombre, ubicacion, ciudad, servidor, base_datos, ip_servidor, es_local, estado) VALUES
(1, 'NOR', N'KFC Sucursal Norte', N'Mall del Sol, patio de comidas', N'Guayaquil', 'SUCURSAL_NORTE', 'KFC_SucursalNorte', '192.188.58.24', 0, 'ACTIVO'),
(2, 'CEN', N'KFC Sucursal Centro', N'Malecón 2000, zona de comidas', N'Guayaquil', 'SUCURSAL_CENTRO', 'KFC_SucursalCentro', 'kfc-sucursal-centro-fr.database.windows.net', 0, 'ACTIVO'),
(3, 'SUR', N'KFC Sucursal Sur', N'Mall del Sur, patio de comidas', N'Guayaquil', 'SUCURSAL_SUR', 'KFC_SucursalSur', 'kfc-sucursal-sur.ctia6k2gu61w.us-east-2.rds.amazonaws.com', 1, 'ACTIVO'),
(4, 'OES', N'KFC Sucursal Oeste', N'Riocentro Ceibos, patio de comidas', N'Guayaquil', 'SUCURSAL_OESTE', 'KFC_SucursalOeste', 'kfc-sucursal-oeste-fr.database.windows.net', 0, 'ACTIVO');

-- Categorías
INSERT INTO dbo.Categoria (nombre, descripcion, orden) VALUES
(N'Presas y alitas', N'Presas de pollo y alitas', 1),
(N'Hamburguesas y Twisters', N'Kentucky Burger y Twister', 2),
(N'Complementos', N'Papas, puré, ensalada y pan', 3),
(N'Bebidas', N'Gaseosas, agua y té', 4),
(N'Postres y helados', N'Helados y postres', 5);

-- Productos (precio con IVA incluido)
INSERT INTO dbo.Producto (codigo, id_categoria, nombre, descripcion, precio, stock, es_adicional, activo) VALUES
('P001', 1, N'Presa Original', N'Presa de pollo con la receta original de 11 especias', 2.50, 171, 1, 1),
('P002', 1, N'Presa Crispy', N'Presa de pollo extra crocante', 2.50, 15, 1, 1),
('P003', 1, N'Alitas Hot x6', N'Seis alitas picantes', 4.75, 106, 1, 1),
('P004', 3, N'Papas fritas medianas', N'Porción mediana de papas fritas', 1.90, 189, 1, 1),
('P005', 3, N'Papas fritas grandes', N'Porción grande de papas fritas', 2.50, 162, 1, 1),
('P006', 3, N'Puré de papa', N'Puré de papa con salsa gravy', 1.60, 126, 1, 1),
('P007', 3, N'Ensalada de col', N'Ensalada fresca de col', 1.60, 90, 1, 1),
('P008', 3, N'Pan', N'Pan suave', 0.60, 75, 1, 1),
('P009', 4, N'Gaseosa mediana', N'Bebida gaseosa 16 oz', 1.50, 197, 1, 1),
('P010', 4, N'Gaseosa grande', N'Bebida gaseosa 22 oz', 1.90, 74, 1, 1),
('P011', 4, N'Agua sin gas', N'Botella de agua 500 ml', 1.10, 65, 1, 1),
('P012', 2, N'Twister clásico', N'Tortilla con tiras de pollo, lechuga, tomate y salsa', 3.90, 126, 1, 1),
('P013', 2, N'Kentucky Burger', N'Hamburguesa de pollo crispy', 4.20, 155, 1, 1),
('P014', 5, N'Sundae de chocolate', N'Helado de vainilla con salsa de chocolate', 1.80, 18, 1, 1),
('P015', 5, N'Pie de manzana', N'Pastel horneado de manzana', 1.50, 130, 1, 1),
('P016', 4, N'Té helado', N'Té frío de durazno 16 oz', 1.70, 93, 1, 1);

-- Combos
INSERT INTO dbo.Combo (codigo, nombre, descripcion, precio, activo) VALUES
('C001', N'Combo 2 Presas', N'2 presas + papas medianas + gaseosa mediana + pan', 6.99, 1),
('C002', N'Combo 3 Presas', N'3 presas + papas medianas + gaseosa mediana + pan', 8.99, 1),
('C003', N'Big Box', N'2 presas + papas + puré + ensalada + gaseosa', 8.50, 1),
('C004', N'Combo Twister', N'Twister clásico + papas medianas + gaseosa mediana', 5.99, 1),
('C005', N'Combo Kentucky Burger', N'Kentucky Burger + papas medianas + gaseosa mediana', 6.50, 1),
('C006', N'Combo Alitas Hot', N'6 alitas picantes + papas medianas + gaseosa mediana', 7.25, 1),
('C007', N'Mega Balde 8 Presas', N'8 presas + 2 papas grandes + 2 gaseosas grandes', 21.99, 1),
('C008', N'Combo Kids', N'1 presa + papas medianas + agua + sundae', 4.99, 1);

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
(2, '1740116320', 'CEDULA', N'María Fernanda Zambrano', N'maria.zambrano@correo.ec', '0994857068', '2026-10-15T00:00:00'),
(3, '0937781656', 'CEDULA', N'Carlos Andrés Vera', N'carlos.vera@correo.ec', '0998558960', '2026-10-15T00:00:00'),
(4, '0930979133', 'CEDULA', N'Gabriela Alejandra Mora', N'gabriela.mora@correo.ec', '0980945037', '2026-10-15T00:00:00'),
(5, '1745670503', 'CEDULA', N'José Luis Castro', N'jose.castro@correo.ec', '0985492503', '2026-10-15T00:00:00'),
(6, '1727522789', 'CEDULA', N'Camila Nicole Espinoza', N'camila.espinoza@correo.ec', '0989640995', '2026-10-15T00:00:00'),
(7, '0921888061', 'CEDULA', N'Fernando Xavier Pazmiño', N'fernando.pazmino@correo.ec', '0986109531', '2026-10-15T00:00:00'),
(8, '1733518185', 'CEDULA', N'Lucía Belén Aguirre', N'lucia.aguirre@correo.ec', '0991587281', '2026-10-15T00:00:00'),
(9, '0930024013', 'CEDULA', N'Bryan Steven Muñoz', N'bryan.munoz@correo.ec', '0992840054', '2026-10-15T00:00:00');
SET IDENTITY_INSERT dbo.Cliente OFF;

-- Pedidos históricos
SET IDENTITY_INSERT dbo.Pedido ON;
INSERT INTO dbo.Pedido (id_pedido, numero_pedido, id_sucursal, id_cliente, fecha, tipo_consumo, subtotal, iva, total, estado) VALUES
(1, 'SUR-000001', 3, 1, '2026-11-01T13:21:18', 'LOCAL', 25.20, 3.78, 28.98, 'ENTREGADO'),
(2, 'SUR-000002', 3, 5, '2026-11-01T18:30:31', 'LOCAL', 4.34, 0.65, 4.99, 'ENTREGADO'),
(3, 'SUR-000003', 3, 1, '2026-11-04T17:21:57', 'LOCAL', 12.16, 1.82, 13.98, 'ENTREGADO'),
(4, 'SUR-000004', 3, 4, '2026-11-05T17:48:40', 'LOCAL', 25.37, 3.81, 29.18, 'ENTREGADO'),
(5, 'SUR-000005', 3, 1, '2026-11-06T15:56:01', 'LLEVAR', 6.08, 0.91, 6.99, 'ENTREGADO'),
(6, 'SUR-000006', 3, 1, '2026-11-10T13:17:09', 'LOCAL', 22.24, 3.34, 25.58, 'ENTREGADO'),
(7, 'SUR-000007', 3, 1, '2026-11-11T13:29:01', 'LOCAL', 6.08, 0.91, 6.99, 'ENTREGADO'),
(8, 'SUR-000008', 3, 1, '2026-11-14T15:23:11', 'LOCAL', 24.33, 3.65, 27.98, 'ANULADO'),
(9, 'SUR-000009', 3, 1, '2026-11-15T11:11:51', 'LOCAL', 8.69, 1.30, 9.99, 'ENTREGADO'),
(10, 'SUR-000010', 3, 8, '2026-11-15T12:25:58', 'LLEVAR', 6.30, 0.95, 7.25, 'ENTREGADO'),
(11, 'SUR-000011', 3, 1, '2026-11-15T19:03:54', 'LLEVAR', 10.86, 1.63, 12.49, 'ENTREGADO'),
(12, 'SUR-000012', 3, 4, '2026-11-16T12:14:15', 'LOCAL', 6.08, 0.91, 6.99, 'ENTREGADO'),
(13, 'SUR-000013', 3, 1, '2026-11-16T19:14:51', 'LLEVAR', 12.96, 1.94, 14.90, 'ENTREGADO'),
(14, 'SUR-000014', 3, 8, '2026-11-17T19:22:53', 'LOCAL', 12.86, 1.93, 14.79, 'ENTREGADO'),
(15, 'SUR-000015', 3, 1, '2026-11-18T14:15:01', 'LOCAL', 11.21, 1.68, 12.89, 'ENTREGADO'),
(16, 'SUR-000016', 3, 8, '2026-11-18T15:57:35', 'LOCAL', 6.08, 0.91, 6.99, 'ENTREGADO'),
(17, 'SUR-000017', 3, 3, '2026-11-18T17:30:35', 'LOCAL', 6.08, 0.91, 6.99, 'ENTREGADO'),
(18, 'SUR-000018', 3, 7, '2026-11-19T12:09:47', 'LOCAL', 5.82, 0.87, 6.69, 'ENTREGADO'),
(19, 'SUR-000019', 3, 1, '2026-11-19T15:34:22', 'LLEVAR', 6.08, 0.91, 6.99, 'ENTREGADO'),
(20, 'SUR-000020', 3, 2, '2026-11-24T21:32:41', 'LOCAL', 6.08, 0.91, 6.99, 'ENTREGADO'),
(21, 'SUR-000021', 3, 1, '2026-11-26T13:07:47', 'LOCAL', 6.08, 0.91, 6.99, 'ANULADO'),
(22, 'SUR-000022', 3, 7, '2026-11-26T21:02:02', 'LLEVAR', 21.90, 3.29, 25.19, 'ENTREGADO');
SET IDENTITY_INSERT dbo.Pedido OFF;

-- Detalle de pedidos
INSERT INTO dbo.DetallePedido (id_pedido, tipo_item, id_combo, id_producto, cantidad, precio_unitario) VALUES
(1, 'COMBO', 7, NULL, 1, 21.99),
(1, 'COMBO', 1, NULL, 1, 6.99),
(2, 'COMBO', 8, NULL, 1, 4.99),
(3, 'COMBO', 1, NULL, 2, 6.99),
(4, 'COMBO', 7, NULL, 1, 21.99),
(4, 'COMBO', 8, NULL, 1, 4.99),
(4, 'PRODUCTO', NULL, 11, 2, 1.10),
(5, 'COMBO', 1, NULL, 1, 6.99),
(6, 'COMBO', 2, NULL, 2, 8.99),
(6, 'PRODUCTO', NULL, 4, 2, 1.90),
(6, 'PRODUCTO', NULL, 10, 2, 1.90),
(7, 'COMBO', 1, NULL, 1, 6.99),
(8, 'COMBO', 7, NULL, 1, 21.99),
(8, 'COMBO', 4, NULL, 1, 5.99),
(9, 'COMBO', 1, NULL, 1, 6.99),
(9, 'PRODUCTO', NULL, 15, 2, 1.50),
(10, 'COMBO', 6, NULL, 1, 7.25),
(11, 'COMBO', 5, NULL, 1, 6.50),
(11, 'COMBO', 4, NULL, 1, 5.99),
(12, 'COMBO', 1, NULL, 1, 6.99),
(13, 'COMBO', 5, NULL, 1, 6.50),
(13, 'PRODUCTO', NULL, 13, 2, 4.20),
(14, 'COMBO', 1, NULL, 1, 6.99),
(14, 'PRODUCTO', NULL, 12, 2, 3.90),
(15, 'COMBO', 2, NULL, 1, 8.99),
(15, 'PRODUCTO', NULL, 16, 1, 1.70),
(15, 'PRODUCTO', NULL, 11, 2, 1.10),
(16, 'COMBO', 1, NULL, 1, 6.99),
(17, 'COMBO', 1, NULL, 1, 6.99),
(18, 'COMBO', 8, NULL, 1, 4.99),
(18, 'PRODUCTO', NULL, 16, 1, 1.70),
(19, 'COMBO', 1, NULL, 1, 6.99),
(20, 'COMBO', 1, NULL, 1, 6.99),
(21, 'COMBO', 1, NULL, 1, 6.99),
(22, 'COMBO', 7, NULL, 1, 21.99),
(22, 'PRODUCTO', NULL, 7, 2, 1.60);

-- Pagos
INSERT INTO dbo.Pago (id_pedido, id_forma_pago, monto, referencia, fecha, estado) VALUES
(1, 3, 28.98, 'AUT-377364', '2026-11-01T13:21:18', 'APROBADO'),
(2, 1, 4.99, NULL, '2026-11-01T18:30:31', 'APROBADO'),
(3, 3, 13.98, 'AUT-316586', '2026-11-04T17:21:57', 'APROBADO'),
(4, 2, 29.18, 'AUT-902300', '2026-11-05T17:48:40', 'APROBADO'),
(5, 2, 6.99, 'AUT-167010', '2026-11-06T15:56:01', 'APROBADO'),
(6, 3, 25.58, 'AUT-730544', '2026-11-10T13:17:09', 'APROBADO'),
(7, 2, 6.99, 'AUT-587271', '2026-11-11T13:29:01', 'APROBADO'),
(8, 1, 27.98, NULL, '2026-11-14T15:23:11', 'REVERSADO'),
(9, 2, 9.99, 'AUT-186064', '2026-11-15T11:11:51', 'APROBADO'),
(10, 1, 7.25, NULL, '2026-11-15T12:25:58', 'APROBADO'),
(11, 2, 12.49, 'AUT-146918', '2026-11-15T19:03:54', 'APROBADO'),
(12, 3, 6.99, 'AUT-820064', '2026-11-16T12:14:15', 'APROBADO'),
(13, 4, 14.90, 'QR-713041', '2026-11-16T19:14:51', 'APROBADO'),
(14, 4, 14.79, 'QR-261330', '2026-11-17T19:22:53', 'APROBADO'),
(15, 1, 12.89, NULL, '2026-11-18T14:15:01', 'APROBADO'),
(16, 1, 6.99, NULL, '2026-11-18T15:57:35', 'APROBADO'),
(17, 4, 6.99, 'QR-456260', '2026-11-18T17:30:35', 'APROBADO'),
(18, 1, 6.69, NULL, '2026-11-19T12:09:47', 'APROBADO'),
(19, 2, 6.99, 'AUT-919579', '2026-11-19T15:34:22', 'APROBADO'),
(20, 1, 6.99, NULL, '2026-11-24T21:32:41', 'APROBADO'),
(21, 1, 6.99, NULL, '2026-11-26T13:07:47', 'REVERSADO'),
(22, 4, 25.19, 'QR-650619', '2026-11-26T21:02:02', 'APROBADO');

COMMIT TRANSACTION;
GO

-- La numeración de nuevos pedidos continúa después de los históricos
ALTER SEQUENCE dbo.seq_pedido RESTART WITH 23;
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
