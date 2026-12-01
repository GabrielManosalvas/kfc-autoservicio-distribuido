/* =====================================================================
   Script 02 - Inserción de registros en KFC_SucursalCentro
   Sucursal: KFC Sucursal Centro (SUCURSAL_CENTRO)
   Pedidos históricos: 27 (noviembre 2026)
   ===================================================================== */
-- Azure SQL Database: ejecutar conectado directamente a KFC_SucursalCentro (no admite USE)
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
SET NOCOUNT ON;
SET XACT_ABORT ON;
BEGIN TRANSACTION;

-- Directorio de sucursales de la red
INSERT INTO dbo.Sucursal (id_sucursal, codigo, nombre, ubicacion, ciudad, servidor, base_datos, ip_servidor, es_local, estado) VALUES
(1, 'NOR', N'KFC Sucursal Norte', N'Mall del Sol, patio de comidas', N'Guayaquil', 'SUCURSAL_NORTE', 'KFC_SucursalNorte', '192.188.58.24', 0, 'ACTIVO'),
(2, 'CEN', N'KFC Sucursal Centro', N'Malecón 2000, zona de comidas', N'Guayaquil', 'SUCURSAL_CENTRO', 'KFC_SucursalCentro', 'kfc-sucursal-centro-fr.database.windows.net', 1, 'ACTIVO'),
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
('P001', 1, N'Presa Original', N'Presa de pollo con la receta original de 11 especias', 2.75, 66, 1, 1),
('P002', 1, N'Presa Crispy', N'Presa de pollo extra crocante', 2.75, 122, 1, 1),
('P003', 1, N'Alitas Hot x6', N'Seis alitas picantes', 5.23, 99, 1, 1),
('P004', 3, N'Papas fritas medianas', N'Porción mediana de papas fritas', 2.09, 172, 1, 1),
('P005', 3, N'Papas fritas grandes', N'Porción grande de papas fritas', 2.75, 115, 1, 1),
('P006', 3, N'Puré de papa', N'Puré de papa con salsa gravy', 1.76, 64, 1, 1),
('P007', 3, N'Ensalada de col', N'Ensalada fresca de col', 1.76, 105, 1, 1),
('P008', 3, N'Pan', N'Pan suave', 0.66, 188, 1, 1),
('P009', 4, N'Gaseosa mediana', N'Bebida gaseosa 16 oz', 1.65, 79, 1, 1),
('P010', 4, N'Gaseosa grande', N'Bebida gaseosa 22 oz', 2.09, 199, 1, 1),
('P011', 4, N'Agua sin gas', N'Botella de agua 500 ml', 1.21, 162, 1, 1),
('P012', 2, N'Twister clásico', N'Tortilla con tiras de pollo, lechuga, tomate y salsa', 4.29, 113, 1, 1),
('P013', 2, N'Kentucky Burger', N'Hamburguesa de pollo crispy', 4.62, 16, 1, 1),
('P014', 5, N'Sundae de chocolate', N'Helado de vainilla con salsa de chocolate', 1.98, 67, 1, 1),
('P015', 5, N'Pie de manzana', N'Pastel horneado de manzana', 1.65, 145, 1, 1),
('P016', 4, N'Té helado', N'Té frío de durazno 16 oz', 1.87, 178, 1, 1);

-- Combos
INSERT INTO dbo.Combo (codigo, nombre, descripcion, precio, activo) VALUES
('C001', N'Combo 2 Presas', N'2 presas + papas medianas + gaseosa mediana + pan', 7.69, 1),
('C002', N'Combo 3 Presas', N'3 presas + papas medianas + gaseosa mediana + pan', 9.89, 1),
('C003', N'Big Box', N'2 presas + papas + puré + ensalada + gaseosa', 9.35, 1),
('C004', N'Combo Twister', N'Twister clásico + papas medianas + gaseosa mediana', 6.88, 1),
('C005', N'Combo Kentucky Burger', N'Kentucky Burger + papas medianas + gaseosa mediana', 7.15, 1),
('C006', N'Combo Alitas Hot', N'6 alitas picantes + papas medianas + gaseosa mediana', 7.98, 1),
('C007', N'Mega Balde 8 Presas', N'8 presas + 2 papas grandes + 2 gaseosas grandes', 24.19, 1),
('C008', N'Combo Kids', N'1 presa + papas medianas + agua + sundae', 5.49, 1);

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
(2, '1709628364', 'CEDULA', N'Daniela Estefanía León', N'daniela.leon@correo.ec', '0996925521', '2026-10-15T00:00:00'),
(3, '0912265824', 'CEDULA', N'Jorge Enrique Bravo', N'jorge.bravo@correo.ec', '0989934454', '2026-10-15T00:00:00'),
(4, '0911256360', 'CEDULA', N'Valeria Cristina Ortiz', N'valeria.ortiz@correo.ec', '0994992715', '2026-10-15T00:00:00'),
(5, '1749766786', 'CEDULA', N'Diego Sebastián Andrade', N'diego.andrade@correo.ec', '0991068258', '2026-10-15T00:00:00'),
(6, '0902751288', 'CEDULA', N'Paula Michelle Cedeño', N'paula.cedeno@correo.ec', '0994397263', '2026-10-15T00:00:00'),
(7, '0907474852', 'CEDULA', N'Ricardo Javier Torres', N'ricardo.torres@correo.ec', '0981767961', '2026-10-15T00:00:00'),
(8, '1727522789', 'CEDULA', N'Camila Nicole Espinoza', N'camila.espinoza@correo.ec', '0989640995', '2026-10-15T00:00:00'),
(9, '0921888061', 'CEDULA', N'Fernando Xavier Pazmiño', N'fernando.pazmino@correo.ec', '0986109531', '2026-10-15T00:00:00'),
(10, '0950664409', 'CEDULA', N'Karla Lisseth Salazar', N'karla.salazar@correo.ec', '0983096439', '2026-10-15T00:00:00'),
(11, '1720771698', 'CEDULA', N'Miguel Ángel Herrera', N'miguel.herrera@correo.ec', '0984871161', '2026-10-15T00:00:00'),
(12, '0901260612', 'CEDULA', N'Sofía Isabel Guerrero', N'sofia.guerrero@correo.ec', '0989024135', '2026-10-15T00:00:00'),
(13, '0919310318', 'CEDULA', N'Andrés Mauricio Rivas', N'andres.rivas@correo.ec', '0999327962', '2026-10-15T00:00:00');
SET IDENTITY_INSERT dbo.Cliente OFF;

-- Pedidos históricos
SET IDENTITY_INSERT dbo.Pedido ON;
INSERT INTO dbo.Pedido (id_pedido, numero_pedido, id_sucursal, id_cliente, fecha, tipo_consumo, subtotal, iva, total, estado) VALUES
(1, 'CEN-000001', 2, 1, '2026-11-02T12:10:00', 'LLEVAR', 14.90, 2.24, 17.14, 'ENTREGADO'),
(2, 'CEN-000002', 2, 5, '2026-11-03T11:16:29', 'LOCAL', 14.81, 2.22, 17.03, 'ENTREGADO'),
(3, 'CEN-000003', 2, 12, '2026-11-03T12:50:33', 'LOCAL', 16.74, 2.51, 19.25, 'ENTREGADO'),
(4, 'CEN-000004', 2, 1, '2026-11-03T17:21:25', 'LOCAL', 10.96, 1.64, 12.60, 'ENTREGADO'),
(5, 'CEN-000005', 2, 1, '2026-11-04T21:20:13', 'LOCAL', 11.47, 1.72, 13.19, 'ENTREGADO'),
(6, 'CEN-000006', 2, 1, '2026-11-05T13:20:21', 'LLEVAR', 8.13, 1.22, 9.35, 'ENTREGADO'),
(7, 'CEN-000007', 2, 3, '2026-11-05T18:55:10', 'LLEVAR', 22.95, 3.44, 26.39, 'ENTREGADO'),
(8, 'CEN-000008', 2, 12, '2026-11-06T19:04:41', 'LLEVAR', 8.60, 1.29, 9.89, 'ANULADO'),
(9, 'CEN-000009', 2, 13, '2026-11-08T15:42:55', 'LOCAL', 13.37, 2.01, 15.38, 'ENTREGADO'),
(10, 'CEN-000010', 2, 5, '2026-11-10T13:44:27', 'LLEVAR', 15.01, 2.25, 17.26, 'ENTREGADO'),
(11, 'CEN-000011', 2, 1, '2026-11-11T11:24:31', 'LOCAL', 15.97, 2.39, 18.36, 'ENTREGADO'),
(12, 'CEN-000012', 2, 4, '2026-11-12T13:43:50', 'LLEVAR', 6.69, 1.00, 7.69, 'ENTREGADO'),
(13, 'CEN-000013', 2, 1, '2026-11-14T18:16:18', 'LLEVAR', 6.22, 0.93, 7.15, 'ENTREGADO'),
(14, 'CEN-000014', 2, 1, '2026-11-16T15:24:31', 'LLEVAR', 8.57, 1.28, 9.85, 'ENTREGADO'),
(15, 'CEN-000015', 2, 9, '2026-11-17T14:03:05', 'LLEVAR', 14.74, 2.21, 16.95, 'ENTREGADO'),
(16, 'CEN-000016', 2, 9, '2026-11-17T19:43:24', 'LOCAL', 17.20, 2.58, 19.78, 'ENTREGADO'),
(17, 'CEN-000017', 2, 5, '2026-11-18T19:29:04', 'LOCAL', 6.69, 1.00, 7.69, 'ENTREGADO'),
(18, 'CEN-000018', 2, 5, '2026-11-21T13:15:17', 'LLEVAR', 13.37, 2.01, 15.38, 'ENTREGADO'),
(19, 'CEN-000019', 2, 1, '2026-11-21T21:55:22', 'LOCAL', 11.00, 1.65, 12.65, 'ENTREGADO'),
(20, 'CEN-000020', 2, 1, '2026-11-24T13:07:32', 'LOCAL', 6.69, 1.00, 7.69, 'ENTREGADO'),
(21, 'CEN-000021', 2, 11, '2026-11-25T13:54:54', 'LLEVAR', 5.98, 0.90, 6.88, 'ANULADO'),
(22, 'CEN-000022', 2, 1, '2026-11-25T15:44:21', 'LOCAL', 29.63, 4.45, 34.08, 'ENTREGADO'),
(23, 'CEN-000023', 2, 2, '2026-11-26T13:19:05', 'LOCAL', 51.82, 7.77, 59.59, 'ENTREGADO'),
(24, 'CEN-000024', 2, 1, '2026-11-26T14:28:04', 'LOCAL', 27.25, 4.09, 31.34, 'ENTREGADO'),
(25, 'CEN-000025', 2, 11, '2026-11-26T17:01:37', 'LOCAL', 13.63, 2.04, 15.67, 'ENTREGADO'),
(26, 'CEN-000026', 2, 1, '2026-11-28T13:11:00', 'LLEVAR', 13.37, 2.01, 15.38, 'ENTREGADO'),
(27, 'CEN-000027', 2, 1, '2026-11-28T19:12:14', 'LOCAL', 16.10, 2.42, 18.52, 'ENTREGADO');
SET IDENTITY_INSERT dbo.Pedido OFF;

-- Detalle de pedidos
INSERT INTO dbo.DetallePedido (id_pedido, tipo_item, id_combo, id_producto, cantidad, precio_unitario) VALUES
(1, 'COMBO', 1, NULL, 2, 7.69),
(1, 'PRODUCTO', NULL, 7, 1, 1.76),
(2, 'COMBO', 1, NULL, 2, 7.69),
(2, 'PRODUCTO', NULL, 9, 1, 1.65),
(3, 'COMBO', 8, NULL, 1, 5.49),
(3, 'PRODUCTO', NULL, 15, 2, 1.65),
(3, 'PRODUCTO', NULL, 3, 2, 5.23),
(4, 'COMBO', 6, NULL, 1, 7.98),
(4, 'PRODUCTO', NULL, 13, 1, 4.62),
(5, 'COMBO', 1, NULL, 1, 7.69),
(5, 'PRODUCTO', NULL, 5, 2, 2.75),
(6, 'COMBO', 3, NULL, 1, 9.35),
(7, 'COMBO', 3, NULL, 2, 9.35),
(7, 'COMBO', 1, NULL, 1, 7.69),
(8, 'COMBO', 2, NULL, 1, 9.89),
(9, 'COMBO', 1, NULL, 2, 7.69),
(10, 'COMBO', 1, NULL, 1, 7.69),
(10, 'COMBO', 5, NULL, 1, 7.15),
(10, 'PRODUCTO', NULL, 11, 2, 1.21),
(11, 'COMBO', 3, NULL, 1, 9.35),
(11, 'COMBO', 1, NULL, 1, 7.69),
(11, 'PRODUCTO', NULL, 8, 2, 0.66),
(12, 'COMBO', 1, NULL, 1, 7.69),
(13, 'COMBO', 5, NULL, 1, 7.15),
(14, 'COMBO', 4, NULL, 1, 6.88),
(14, 'PRODUCTO', NULL, 11, 1, 1.21),
(14, 'PRODUCTO', NULL, 6, 1, 1.76),
(15, 'COMBO', 6, NULL, 1, 7.98),
(15, 'COMBO', 4, NULL, 1, 6.88),
(15, 'PRODUCTO', NULL, 10, 1, 2.09),
(16, 'COMBO', 2, NULL, 2, 9.89),
(17, 'COMBO', 1, NULL, 1, 7.69),
(18, 'COMBO', 1, NULL, 2, 7.69),
(19, 'COMBO', 5, NULL, 1, 7.15),
(19, 'PRODUCTO', NULL, 14, 1, 1.98),
(19, 'PRODUCTO', NULL, 7, 2, 1.76),
(20, 'COMBO', 1, NULL, 1, 7.69),
(21, 'COMBO', 4, NULL, 1, 6.88),
(22, 'COMBO', 1, NULL, 2, 7.69),
(22, 'COMBO', 3, NULL, 2, 9.35),
(23, 'COMBO', 1, NULL, 1, 7.69),
(23, 'COMBO', 7, NULL, 2, 24.19),
(23, 'PRODUCTO', NULL, 7, 2, 1.76),
(24, 'COMBO', 5, NULL, 1, 7.15),
(24, 'COMBO', 7, NULL, 1, 24.19),
(25, 'COMBO', 1, NULL, 1, 7.69),
(25, 'COMBO', 6, NULL, 1, 7.98),
(26, 'COMBO', 1, NULL, 2, 7.69),
(27, 'COMBO', 8, NULL, 2, 5.49),
(27, 'PRODUCTO', NULL, 8, 1, 0.66),
(27, 'COMBO', 4, NULL, 1, 6.88);

-- Pagos
INSERT INTO dbo.Pago (id_pedido, id_forma_pago, monto, referencia, fecha, estado) VALUES
(1, 2, 17.14, 'AUT-331129', '2026-11-02T12:10:00', 'APROBADO'),
(2, 1, 17.03, NULL, '2026-11-03T11:16:29', 'APROBADO'),
(3, 1, 19.25, NULL, '2026-11-03T12:50:33', 'APROBADO'),
(4, 3, 12.60, 'AUT-919826', '2026-11-03T17:21:25', 'APROBADO'),
(5, 2, 13.19, 'AUT-988963', '2026-11-04T21:20:13', 'APROBADO'),
(6, 3, 9.35, 'AUT-402902', '2026-11-05T13:20:21', 'APROBADO'),
(7, 4, 26.39, 'QR-102259', '2026-11-05T18:55:10', 'APROBADO'),
(8, 4, 9.89, 'QR-875200', '2026-11-06T19:04:41', 'REVERSADO'),
(9, 1, 15.38, NULL, '2026-11-08T15:42:55', 'APROBADO'),
(10, 4, 17.26, 'QR-733565', '2026-11-10T13:44:27', 'APROBADO'),
(11, 2, 18.36, 'AUT-334900', '2026-11-11T11:24:31', 'APROBADO'),
(12, 4, 7.69, 'QR-304732', '2026-11-12T13:43:50', 'APROBADO'),
(13, 2, 7.15, 'AUT-675367', '2026-11-14T18:16:18', 'APROBADO'),
(14, 1, 9.85, NULL, '2026-11-16T15:24:31', 'APROBADO'),
(15, 3, 16.95, 'AUT-468755', '2026-11-17T14:03:05', 'APROBADO'),
(16, 2, 19.78, 'AUT-334608', '2026-11-17T19:43:24', 'APROBADO'),
(17, 3, 7.69, 'AUT-931771', '2026-11-18T19:29:04', 'APROBADO'),
(18, 1, 15.38, NULL, '2026-11-21T13:15:17', 'APROBADO'),
(19, 2, 12.65, 'AUT-287084', '2026-11-21T21:55:22', 'APROBADO'),
(20, 1, 7.69, NULL, '2026-11-24T13:07:32', 'APROBADO'),
(21, 1, 6.88, NULL, '2026-11-25T13:54:54', 'REVERSADO'),
(22, 4, 34.08, 'QR-457196', '2026-11-25T15:44:21', 'APROBADO'),
(23, 2, 59.59, 'AUT-731457', '2026-11-26T13:19:05', 'APROBADO'),
(24, 2, 31.34, 'AUT-158872', '2026-11-26T14:28:04', 'APROBADO'),
(25, 1, 15.67, NULL, '2026-11-26T17:01:37', 'APROBADO'),
(26, 2, 15.38, 'AUT-281546', '2026-11-28T13:11:00', 'APROBADO'),
(27, 2, 18.52, 'AUT-289069', '2026-11-28T19:12:14', 'APROBADO');

COMMIT TRANSACTION;
GO

-- La numeración de nuevos pedidos continúa después de los históricos
ALTER SEQUENCE dbo.seq_pedido RESTART WITH 28;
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
