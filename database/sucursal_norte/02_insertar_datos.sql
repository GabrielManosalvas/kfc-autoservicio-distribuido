/* =====================================================================
   Script 02 - Inserción de registros en KFC_SucursalNorte
   Sucursal: KFC Sucursal Norte (SUCURSAL_NORTE)
   Pedidos históricos: 32 (noviembre 2026)
   ===================================================================== */
USE KFC_SucursalNorte;
GO
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
SET NOCOUNT ON;
SET XACT_ABORT ON;
BEGIN TRANSACTION;

-- Directorio de sucursales de la red
INSERT INTO dbo.Sucursal (id_sucursal, codigo, nombre, ubicacion, ciudad, servidor, base_datos, ip_servidor, es_local, estado) VALUES
(1, 'NOR', N'KFC Sucursal Norte', N'Mall del Sol, patio de comidas', N'Guayaquil', 'SUCURSAL_NORTE', 'KFC_SucursalNorte', '192.188.58.24', 1, 'ACTIVO'),
(2, 'CEN', N'KFC Sucursal Centro', N'Malecón 2000, zona de comidas', N'Guayaquil', 'SUCURSAL_CENTRO', 'KFC_SucursalCentro', 'kfc-sucursal-centro-fr.database.windows.net', 0, 'ACTIVO'),
(3, 'SUR', N'KFC Sucursal Sur', N'Mall del Sur, patio de comidas', N'Guayaquil', 'SUCURSAL_SUR', 'KFC_SucursalSur', 'kfc-sucursal-sur.ctia6k2gu61w.us-east-2.rds.amazonaws.com', 0, 'ACTIVO'),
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
('P001', 1, N'Presa Original', N'Presa de pollo con la receta original de 11 especias', 2.50, 78, 1, 1),
('P002', 1, N'Presa Crispy', N'Presa de pollo extra crocante', 2.50, 129, 1, 1),
('P003', 1, N'Alitas Hot x6', N'Seis alitas picantes', 4.75, 17, 1, 1),
('P004', 3, N'Papas fritas medianas', N'Porción mediana de papas fritas', 1.90, 77, 1, 1),
('P005', 3, N'Papas fritas grandes', N'Porción grande de papas fritas', 2.50, 174, 1, 1),
('P006', 3, N'Puré de papa', N'Puré de papa con salsa gravy', 1.60, 132, 1, 1),
('P007', 3, N'Ensalada de col', N'Ensalada fresca de col', 1.60, 147, 1, 1),
('P008', 3, N'Pan', N'Pan suave', 0.60, 173, 1, 1),
('P009', 4, N'Gaseosa mediana', N'Bebida gaseosa 16 oz', 1.50, 68, 1, 1),
('P010', 4, N'Gaseosa grande', N'Bebida gaseosa 22 oz', 1.90, 95, 1, 1),
('P011', 4, N'Agua sin gas', N'Botella de agua 500 ml', 1.10, 101, 1, 1),
('P012', 2, N'Twister clásico', N'Tortilla con tiras de pollo, lechuga, tomate y salsa', 3.90, 196, 1, 1),
('P013', 2, N'Kentucky Burger', N'Hamburguesa de pollo crispy', 4.20, 128, 1, 1),
('P014', 5, N'Sundae de chocolate', N'Helado de vainilla con salsa de chocolate', 1.80, 169, 1, 1),
('P015', 5, N'Pie de manzana', N'Pastel horneado de manzana', 1.50, 172, 1, 1),
('P016', 4, N'Té helado', N'Té frío de durazno 16 oz', 1.70, 80, 1, 1);

-- Combos
INSERT INTO dbo.Combo (codigo, nombre, descripcion, precio, activo) VALUES
('C001', N'Combo 2 Presas', N'2 presas + papas medianas + gaseosa mediana + pan', 6.99, 1),
('C002', N'Combo 3 Presas', N'3 presas + papas medianas + gaseosa mediana + pan', 8.99, 1),
('C003', N'Big Box', N'2 presas + papas + puré + ensalada + gaseosa', 8.50, 1),
('C004', N'Combo Twister', N'Twister clásico + papas medianas + gaseosa mediana', 6.25, 1),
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
(6, '0944006360', 'CEDULA', N'Andrea Paola Villacís', N'andrea.villacis@correo.ec', '0988689693', '2026-10-15T00:00:00'),
(7, '0929617983', 'CEDULA', N'Luis Fernando Macías', N'luis.macias@correo.ec', '0999088658', '2026-10-15T00:00:00'),
(8, '1709628364', 'CEDULA', N'Daniela Estefanía León', N'daniela.leon@correo.ec', '0996925521', '2026-10-15T00:00:00'),
(9, '0912265824', 'CEDULA', N'Jorge Enrique Bravo', N'jorge.bravo@correo.ec', '0989934454', '2026-10-15T00:00:00'),
(10, '0911256360', 'CEDULA', N'Valeria Cristina Ortiz', N'valeria.ortiz@correo.ec', '0994992715', '2026-10-15T00:00:00'),
(11, '1749766786', 'CEDULA', N'Diego Sebastián Andrade', N'diego.andrade@correo.ec', '0991068258', '2026-10-15T00:00:00'),
(12, '0902751288', 'CEDULA', N'Paula Michelle Cedeño', N'paula.cedeno@correo.ec', '0994397263', '2026-10-15T00:00:00'),
(13, '0907474852', 'CEDULA', N'Ricardo Javier Torres', N'ricardo.torres@correo.ec', '0981767961', '2026-10-15T00:00:00');
SET IDENTITY_INSERT dbo.Cliente OFF;

-- Pedidos históricos
SET IDENTITY_INSERT dbo.Pedido ON;
INSERT INTO dbo.Pedido (id_pedido, numero_pedido, id_sucursal, id_cliente, fecha, tipo_consumo, subtotal, iva, total, estado) VALUES
(1, 'NOR-000001', 1, 10, '2026-11-02T11:21:33', 'LOCAL', 6.08, 0.91, 6.99, 'ENTREGADO'),
(2, 'NOR-000002', 1, 7, '2026-11-02T11:47:56', 'LLEVAR', 25.20, 3.78, 28.98, 'ENTREGADO'),
(3, 'NOR-000003', 1, 6, '2026-11-03T13:14:41', 'LOCAL', 23.64, 3.55, 27.19, 'ENTREGADO'),
(4, 'NOR-000004', 1, 5, '2026-11-04T19:36:06', 'LOCAL', 11.73, 1.76, 13.49, 'ENTREGADO'),
(5, 'NOR-000005', 1, 1, '2026-11-07T13:28:17', 'LLEVAR', 7.82, 1.17, 8.99, 'ENTREGADO'),
(6, 'NOR-000006', 1, 1, '2026-11-08T13:58:48', 'LLEVAR', 40.85, 6.13, 46.98, 'ENTREGADO'),
(7, 'NOR-000007', 1, 1, '2026-11-09T14:21:39', 'LLEVAR', 25.63, 3.85, 29.48, 'ENTREGADO'),
(8, 'NOR-000008', 1, 1, '2026-11-10T13:33:39', 'LLEVAR', 19.33, 2.90, 22.23, 'ANULADO'),
(9, 'NOR-000009', 1, 1, '2026-11-11T18:20:49', 'LOCAL', 21.29, 3.19, 24.48, 'ENTREGADO'),
(10, 'NOR-000010', 1, 5, '2026-11-13T19:11:48', 'LLEVAR', 7.39, 1.11, 8.50, 'ENTREGADO'),
(11, 'NOR-000011', 1, 12, '2026-11-13T21:46:41', 'LLEVAR', 21.20, 3.18, 24.38, 'ENTREGADO'),
(12, 'NOR-000012', 1, 1, '2026-11-14T13:32:51', 'LLEVAR', 7.39, 1.11, 8.50, 'ENTREGADO'),
(13, 'NOR-000013', 1, 11, '2026-11-14T19:10:00', 'LLEVAR', 22.58, 3.39, 25.97, 'ENTREGADO'),
(14, 'NOR-000014', 1, 9, '2026-11-14T19:34:59', 'LOCAL', 5.65, 0.85, 6.50, 'ENTREGADO'),
(15, 'NOR-000015', 1, 7, '2026-11-18T14:28:32', 'LLEVAR', 11.99, 1.80, 13.79, 'ENTREGADO'),
(16, 'NOR-000016', 1, 1, '2026-11-19T11:20:48', 'LOCAL', 13.47, 2.02, 15.49, 'ENTREGADO'),
(17, 'NOR-000017', 1, 9, '2026-11-19T19:57:33', 'LOCAL', 17.81, 2.67, 20.48, 'ENTREGADO'),
(18, 'NOR-000018', 1, 7, '2026-11-19T21:42:33', 'LLEVAR', 27.37, 4.11, 31.48, 'ENTREGADO'),
(19, 'NOR-000019', 1, 3, '2026-11-21T18:12:12', 'LOCAL', 15.65, 2.35, 18.00, 'ENTREGADO'),
(20, 'NOR-000020', 1, 11, '2026-11-22T12:21:25', 'LOCAL', 14.78, 2.22, 17.00, 'ENTREGADO'),
(21, 'NOR-000021', 1, 8, '2026-11-23T19:56:22', 'LOCAL', 11.99, 1.80, 13.79, 'ANULADO'),
(22, 'NOR-000022', 1, 12, '2026-11-24T13:04:15', 'LLEVAR', 9.21, 1.38, 10.59, 'ENTREGADO'),
(23, 'NOR-000023', 1, 1, '2026-11-24T14:30:40', 'LLEVAR', 7.12, 1.07, 8.19, 'ENTREGADO'),
(24, 'NOR-000024', 1, 12, '2026-11-24T15:40:42', 'LOCAL', 17.89, 2.68, 20.57, 'ENTREGADO'),
(25, 'NOR-000025', 1, 7, '2026-11-24T20:16:06', 'LOCAL', 14.78, 2.22, 17.00, 'ENTREGADO'),
(26, 'NOR-000026', 1, 2, '2026-11-25T12:44:12', 'LLEVAR', 7.82, 1.17, 8.99, 'ENTREGADO'),
(27, 'NOR-000027', 1, 8, '2026-11-25T19:50:31', 'LLEVAR', 7.82, 1.17, 8.99, 'ENTREGADO'),
(28, 'NOR-000028', 1, 4, '2026-11-26T12:54:09', 'LLEVAR', 10.87, 1.63, 12.50, 'ENTREGADO'),
(29, 'NOR-000029', 1, 1, '2026-11-26T13:11:07', 'LLEVAR', 7.64, 1.15, 8.79, 'ENTREGADO'),
(30, 'NOR-000030', 1, 1, '2026-11-26T13:14:27', 'LOCAL', 7.39, 1.11, 8.50, 'ENTREGADO'),
(31, 'NOR-000031', 1, 1, '2026-11-26T14:07:23', 'LLEVAR', 7.47, 1.12, 8.59, 'ENTREGADO'),
(32, 'NOR-000032', 1, 10, '2026-11-28T17:14:09', 'LLEVAR', 6.08, 0.91, 6.99, 'ENTREGADO');
SET IDENTITY_INSERT dbo.Pedido OFF;

-- Detalle de pedidos
INSERT INTO dbo.DetallePedido (id_pedido, tipo_item, id_combo, id_producto, cantidad, precio_unitario) VALUES
(1, 'COMBO', 1, NULL, 1, 6.99),
(2, 'COMBO', 7, NULL, 1, 21.99),
(2, 'COMBO', 1, NULL, 1, 6.99),
(3, 'COMBO', 3, NULL, 2, 8.50),
(3, 'PRODUCTO', NULL, 6, 2, 1.60),
(3, 'COMBO', 1, NULL, 1, 6.99),
(4, 'COMBO', 8, NULL, 1, 4.99),
(4, 'COMBO', 3, NULL, 1, 8.50),
(5, 'COMBO', 2, NULL, 1, 8.99),
(6, 'COMBO', 7, NULL, 2, 21.99),
(6, 'PRODUCTO', NULL, 9, 2, 1.50),
(7, 'COMBO', 3, NULL, 2, 8.50),
(7, 'COMBO', 8, NULL, 2, 4.99),
(7, 'PRODUCTO', NULL, 5, 1, 2.50),
(8, 'COMBO', 4, NULL, 1, 6.25),
(8, 'COMBO', 1, NULL, 1, 6.99),
(8, 'COMBO', 2, NULL, 1, 8.99),
(9, 'COMBO', 1, NULL, 1, 6.99),
(9, 'COMBO', 4, NULL, 2, 6.25),
(9, 'COMBO', 8, NULL, 1, 4.99),
(10, 'COMBO', 3, NULL, 1, 8.50),
(11, 'COMBO', 1, NULL, 1, 6.99),
(11, 'COMBO', 2, NULL, 1, 8.99),
(11, 'PRODUCTO', NULL, 13, 2, 4.20),
(12, 'COMBO', 3, NULL, 1, 8.50),
(13, 'COMBO', 1, NULL, 3, 6.99),
(13, 'PRODUCTO', NULL, 5, 2, 2.50),
(14, 'COMBO', 5, NULL, 1, 6.50),
(15, 'COMBO', 1, NULL, 1, 6.99),
(15, 'PRODUCTO', NULL, 10, 2, 1.90),
(15, 'PRODUCTO', NULL, 15, 2, 1.50),
(16, 'COMBO', 1, NULL, 1, 6.99),
(16, 'COMBO', 3, NULL, 1, 8.50),
(17, 'COMBO', 1, NULL, 2, 6.99),
(17, 'COMBO', 5, NULL, 1, 6.50),
(18, 'COMBO', 1, NULL, 1, 6.99),
(18, 'COMBO', 7, NULL, 1, 21.99),
(18, 'PRODUCTO', NULL, 5, 1, 2.50),
(19, 'COMBO', 5, NULL, 2, 6.50),
(19, 'PRODUCTO', NULL, 5, 2, 2.50),
(20, 'COMBO', 3, NULL, 2, 8.50),
(21, 'COMBO', 1, NULL, 1, 6.99),
(21, 'PRODUCTO', NULL, 14, 1, 1.80),
(21, 'PRODUCTO', NULL, 5, 2, 2.50),
(22, 'COMBO', 1, NULL, 1, 6.99),
(22, 'PRODUCTO', NULL, 14, 2, 1.80),
(23, 'COMBO', 1, NULL, 1, 6.99),
(23, 'PRODUCTO', NULL, 8, 2, 0.60),
(24, 'COMBO', 1, NULL, 1, 6.99),
(24, 'COMBO', 8, NULL, 2, 4.99),
(24, 'PRODUCTO', NULL, 14, 2, 1.80),
(25, 'COMBO', 3, NULL, 2, 8.50),
(26, 'COMBO', 2, NULL, 1, 8.99),
(27, 'COMBO', 2, NULL, 1, 8.99),
(28, 'COMBO', 4, NULL, 2, 6.25),
(29, 'COMBO', 1, NULL, 1, 6.99),
(29, 'PRODUCTO', NULL, 14, 1, 1.80),
(30, 'COMBO', 3, NULL, 1, 8.50),
(31, 'COMBO', 1, NULL, 1, 6.99),
(31, 'PRODUCTO', NULL, 6, 1, 1.60),
(32, 'COMBO', 1, NULL, 1, 6.99);

-- Pagos
INSERT INTO dbo.Pago (id_pedido, id_forma_pago, monto, referencia, fecha, estado) VALUES
(1, 2, 6.99, 'AUT-331493', '2026-11-02T11:21:33', 'APROBADO'),
(2, 2, 28.98, 'AUT-887525', '2026-11-02T11:47:56', 'APROBADO'),
(3, 2, 27.19, 'AUT-966816', '2026-11-03T13:14:41', 'APROBADO'),
(4, 3, 13.49, 'AUT-606682', '2026-11-04T19:36:06', 'APROBADO'),
(5, 4, 8.99, 'QR-339141', '2026-11-07T13:28:17', 'APROBADO'),
(6, 3, 46.98, 'AUT-344212', '2026-11-08T13:58:48', 'APROBADO'),
(7, 1, 29.48, NULL, '2026-11-09T14:21:39', 'APROBADO'),
(8, 2, 22.23, 'AUT-153288', '2026-11-10T13:33:39', 'REVERSADO'),
(9, 4, 24.48, 'QR-530285', '2026-11-11T18:20:49', 'APROBADO'),
(10, 4, 8.50, 'QR-248655', '2026-11-13T19:11:48', 'APROBADO'),
(11, 2, 24.38, 'AUT-116540', '2026-11-13T21:46:41', 'APROBADO'),
(12, 2, 8.50, 'AUT-632945', '2026-11-14T13:32:51', 'APROBADO'),
(13, 4, 25.97, 'QR-395908', '2026-11-14T19:10:00', 'APROBADO'),
(14, 2, 6.50, 'AUT-789951', '2026-11-14T19:34:59', 'APROBADO'),
(15, 1, 13.79, NULL, '2026-11-18T14:28:32', 'APROBADO'),
(16, 2, 15.49, 'AUT-158051', '2026-11-19T11:20:48', 'APROBADO'),
(17, 2, 20.48, 'AUT-225022', '2026-11-19T19:57:33', 'APROBADO'),
(18, 3, 31.48, 'AUT-616614', '2026-11-19T21:42:33', 'APROBADO'),
(19, 4, 18.00, 'QR-494217', '2026-11-21T18:12:12', 'APROBADO'),
(20, 2, 17.00, 'AUT-118216', '2026-11-22T12:21:25', 'APROBADO'),
(21, 1, 13.79, NULL, '2026-11-23T19:56:22', 'REVERSADO'),
(22, 1, 10.59, NULL, '2026-11-24T13:04:15', 'APROBADO'),
(23, 4, 8.19, 'QR-613541', '2026-11-24T14:30:40', 'APROBADO'),
(24, 2, 20.57, 'AUT-140155', '2026-11-24T15:40:42', 'APROBADO'),
(25, 4, 17.00, 'QR-333265', '2026-11-24T20:16:06', 'APROBADO'),
(26, 2, 8.99, 'AUT-110693', '2026-11-25T12:44:12', 'APROBADO'),
(27, 2, 8.99, 'AUT-571718', '2026-11-25T19:50:31', 'APROBADO'),
(28, 4, 12.50, 'QR-286752', '2026-11-26T12:54:09', 'APROBADO'),
(29, 4, 8.79, 'QR-297401', '2026-11-26T13:11:07', 'APROBADO'),
(30, 1, 8.50, NULL, '2026-11-26T13:14:27', 'APROBADO'),
(31, 2, 8.59, 'AUT-923147', '2026-11-26T14:07:23', 'APROBADO'),
(32, 2, 6.99, 'AUT-766171', '2026-11-28T17:14:09', 'APROBADO');

COMMIT TRANSACTION;
GO

-- La numeración de nuevos pedidos continúa después de los históricos
ALTER SEQUENCE dbo.seq_pedido RESTART WITH 33;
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
