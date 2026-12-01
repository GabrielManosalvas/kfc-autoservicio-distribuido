/**
 * Generador de los scripts SQL de las tres sucursales (Norte, Centro y Sur).
 *
 *   node tools/generar-sql.js
 *
 * Produce en database/sucursal_norte, sucursal_centro y sucursal_sur:
 *   01_crear_base_datos.sql     esquema (tablas, restricciones, índices, vistas,
 *                               función, trigger y procedimiento almacenado)
 *   02_insertar_datos.sql       catálogo, clientes y pedidos históricos
 *   03_seguridad_logins.sql     logins de la aplicación y del Linked Server
 *   04_linked_servers.sql       Linked Servers hacia las otras dos sucursales
 *   05_consultas_distribuidas.sql  las 10 consultas distribuidas
 *
 * Los datos de prueba se generan con una semilla fija: siempre salen iguales.
 */
const fs = require('fs');
const path = require('path');
const { consultas, expandir, servidor, baseDatos, SUCURSALES, IDS } = require('../backend/src/consultas');

const RAIZ = path.join(__dirname, '..');
const BOM = '﻿'; // SSMS y sqlcmd reconocen así que el archivo está en UTF-8

// ---------------------------------------------------------------------------
// Configuración de la red (modificar aquí si cambian las IP o los endpoints)
//   host       -> IP o nombre DNS del SQL Server de la sucursal
//   plataforma -> dónde está alojado (solo informativo en los scripts)
// ---------------------------------------------------------------------------
const SUCURSAL_INFO = {
  1: { codigo: 'NOR', nombre: 'KFC Sucursal Norte', ubicacion: 'Mall del Sol, patio de comidas', ciudad: 'Guayaquil', host: '192.188.58.24', plataforma: 'Docker en la Mac del laboratorio (SQL Server 2022 Linux, detrás de NAT)' },
  2: { codigo: 'CEN', nombre: 'KFC Sucursal Centro', ubicacion: 'Malecón 2000, zona de comidas', ciudad: 'Guayaquil', host: 'kfc-sucursal-centro-fr.database.windows.net', plataforma: 'Azure SQL Database, oferta gratuita (France Central)', azure: true },
  3: { codigo: 'SUR', nombre: 'KFC Sucursal Sur', ubicacion: 'Mall del Sur, patio de comidas', ciudad: 'Guayaquil', host: 'kfc-sucursal-sur.ctia6k2gu61w.us-east-2.rds.amazonaws.com', plataforma: 'AWS RDS for SQL Server Express (us-east-2)' },
  4: { codigo: 'OES', nombre: 'KFC Sucursal Oeste', ubicacion: 'Riocentro Ceibos, patio de comidas', ciudad: 'Guayaquil', host: 'kfc-sucursal-oeste-fr.database.windows.net', plataforma: 'Azure SQL Database, oferta gratuita (France Central)', azure: true },
};
const PASS_APP = 'Autoservicio#2026';   // Azure exige que no contenga partes del usuario (kfc, app)
const PASS_LINK = 'Enlace#Red2026';      // ídem (kfc, link)

// ---------------------------------------------------------------------------
// Utilidades
// ---------------------------------------------------------------------------
/** Azure SQL Database: sin USE, sin CREATE DATABASE y sin Linked Servers salientes. */
const esAzure = (k) => Boolean(SUCURSAL_INFO[k].azure);
const usar = (k, DB) => (esAzure(k)
  ? `-- Azure SQL Database: ejecutar conectado directamente a ${DB} (no admite USE)\n`
  : `USE ${DB};\nGO\n`);
function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const q = (s) => (s === null || s === undefined ? 'NULL' : `N'${String(s).replace(/'/g, "''")}'`);
const qa = (s) => (s === null || s === undefined ? 'NULL' : `'${String(s).replace(/'/g, "''")}'`);
const money = (n) => (Math.round(n * 100) / 100).toFixed(2);
const pad2 = (n) => String(n).padStart(2, '0');

function cedulaValida(provincia, rnd) {
  const d = [Math.floor(provincia / 10), provincia % 10, Math.floor(rnd() * 6)];
  while (d.length < 9) d.push(Math.floor(rnd() * 10));
  const coef = [2, 1, 2, 1, 2, 1, 2, 1, 2];
  let suma = 0;
  d.forEach((x, i) => { let p = x * coef[i]; if (p > 9) p -= 9; suma += p; });
  d.push((10 - (suma % 10)) % 10);
  return d.join('');
}

// ---------------------------------------------------------------------------
// Catálogo (igual en las tres sucursales; precios y stock pueden variar)
// ---------------------------------------------------------------------------
const CATEGORIAS = [
  ['Presas y alitas', 'Presas de pollo y alitas', 1],
  ['Hamburguesas y Twisters', 'Kentucky Burger y Twister', 2],
  ['Complementos', 'Papas, puré, ensalada y pan', 3],
  ['Bebidas', 'Gaseosas, agua y té', 4],
  ['Postres y helados', 'Helados y postres', 5],
];

// codigo, categoria(1..5), nombre, descripcion, precio, adicional
const PRODUCTOS = [
  ['P001', 1, 'Presa Original', 'Presa de pollo con la receta original de 11 especias', 2.5, 1],
  ['P002', 1, 'Presa Crispy', 'Presa de pollo extra crocante', 2.5, 1],
  ['P003', 1, 'Alitas Hot x6', 'Seis alitas picantes', 4.75, 1],
  ['P004', 3, 'Papas fritas medianas', 'Porción mediana de papas fritas', 1.9, 1],
  ['P005', 3, 'Papas fritas grandes', 'Porción grande de papas fritas', 2.5, 1],
  ['P006', 3, 'Puré de papa', 'Puré de papa con salsa gravy', 1.6, 1],
  ['P007', 3, 'Ensalada de col', 'Ensalada fresca de col', 1.6, 1],
  ['P008', 3, 'Pan', 'Pan suave', 0.6, 1],
  ['P009', 4, 'Gaseosa mediana', 'Bebida gaseosa 16 oz', 1.5, 1],
  ['P010', 4, 'Gaseosa grande', 'Bebida gaseosa 22 oz', 1.9, 1],
  ['P011', 4, 'Agua sin gas', 'Botella de agua 500 ml', 1.1, 1],
  ['P012', 2, 'Twister clásico', 'Tortilla con tiras de pollo, lechuga, tomate y salsa', 3.9, 1],
  ['P013', 2, 'Kentucky Burger', 'Hamburguesa de pollo crispy', 4.2, 1],
  ['P014', 5, 'Sundae de chocolate', 'Helado de vainilla con salsa de chocolate', 1.8, 1],
  ['P015', 5, 'Pie de manzana', 'Pastel horneado de manzana', 1.5, 1],
  ['P016', 4, 'Té helado', 'Té frío de durazno 16 oz', 1.7, 1],
];

// codigo, nombre, descripcion, precio base, [[producto, cantidad], ...]
const COMBOS = [
  ['C001', 'Combo 2 Presas', '2 presas + papas medianas + gaseosa mediana + pan', 6.99, [['P001', 2], ['P004', 1], ['P009', 1], ['P008', 1]]],
  ['C002', 'Combo 3 Presas', '3 presas + papas medianas + gaseosa mediana + pan', 8.99, [['P001', 3], ['P004', 1], ['P009', 1], ['P008', 1]]],
  ['C003', 'Big Box', '2 presas + papas + puré + ensalada + gaseosa', 8.5, [['P001', 2], ['P004', 1], ['P006', 1], ['P007', 1], ['P009', 1]]],
  ['C004', 'Combo Twister', 'Twister clásico + papas medianas + gaseosa mediana', 6.25, [['P012', 1], ['P004', 1], ['P009', 1]]],
  ['C005', 'Combo Kentucky Burger', 'Kentucky Burger + papas medianas + gaseosa mediana', 6.5, [['P013', 1], ['P004', 1], ['P009', 1]]],
  ['C006', 'Combo Alitas Hot', '6 alitas picantes + papas medianas + gaseosa mediana', 7.25, [['P003', 1], ['P004', 1], ['P009', 1]]],
  ['C007', 'Mega Balde 8 Presas', '8 presas + 2 papas grandes + 2 gaseosas grandes', 21.99, [['P001', 4], ['P002', 4], ['P005', 2], ['P010', 2]]],
  ['C008', 'Combo Kids', '1 presa + papas medianas + agua + sundae', 4.99, [['P001', 1], ['P004', 1], ['P011', 1], ['P014', 1]]],
];

// Variaciones de precio por sucursal (para que la consulta 7 tenga resultados)
function precioCombo(k, codigo, base) {
  if (k === 2) return Math.round(base * 1.1 * 100) / 100; // Centro (zona turística): +10 %
  if (k === 3 && codigo === 'C004') return 5.99;                // promoción Sur
  if (k === 4 && codigo === 'C008') return 4.49;                // promoción Oeste (Combo Kids)
  return base;
}
function precioProducto(k, base) {
  return k === 2 ? Math.round(base * 1.1 * 100) / 100 : base;
}

const FORMAS_PAGO = [
  // nombre, requiere_referencia, paga_en_caja
  ['Efectivo (pagar en caja)', 0, 1],
  ['Tarjeta de crédito', 1, 0],
  ['Tarjeta de débito', 1, 0],
  ['Pago con código QR', 1, 0],
];

const NOMBRES = [
  'María Fernanda Zambrano', 'Carlos Andrés Vera', 'Gabriela Alejandra Mora', 'José Luis Castro',
  'Andrea Paola Villacís', 'Luis Fernando Macías', 'Daniela Estefanía León', 'Jorge Enrique Bravo',
  'Valeria Cristina Ortiz', 'Diego Sebastián Andrade', 'Paula Michelle Cedeño', 'Ricardo Javier Torres',
  'Camila Nicole Espinoza', 'Fernando Xavier Pazmiño', 'Karla Lisseth Salazar', 'Miguel Ángel Herrera',
  'Sofía Isabel Guerrero', 'Andrés Mauricio Rivas', 'Lucía Belén Aguirre', 'Bryan Steven Muñoz',
];

// ---------------------------------------------------------------------------
// 01 - Esquema
// ---------------------------------------------------------------------------
function scriptEsquema(k) {
  const DB = baseDatos(k);
  return `${BOM}/* =====================================================================
   SISTEMA DISTRIBUIDO DE MÁQUINAS DE AUTOSERVICIO KFC
   Script 01 - Creación de la base de datos ${DB}
   Servidor  : ${servidor(k)} (${SUCURSAL_INFO[k].host})
   Sucursal  : ${SUCURSAL_INFO[k].nombre}
   Motor     : Microsoft SQL Server 2019 / 2022
   Alojamiento: ${SUCURSAL_INFO[k].plataforma}
   ===================================================================== */
${esAzure(k) ? `-- Azure SQL Database: la base ${DB} ya existe (creada en el portal o con
-- az sql db create, collation Modern_Spanish_CI_AS). Ejecutar conectado a ella.
-- Limpieza para poder re-ejecutar el script:
DROP PROCEDURE IF EXISTS dbo.sp_RegistrarPedido;
DROP VIEW IF EXISTS dbo.vw_PedidosResumen, dbo.vw_ComboContenido;
DROP FUNCTION IF EXISTS dbo.fn_ValidarCedula;
DROP TABLE IF EXISTS dbo.Pago, dbo.DetallePedido, dbo.Pedido, dbo.AuditoriaPrecio, dbo.ComboProducto,
                     dbo.Combo, dbo.Producto, dbo.Categoria, dbo.Cliente, dbo.FormaPago, dbo.Sucursal;
DROP SEQUENCE IF EXISTS dbo.seq_pedido;
GO
` : `USE master;
GO

IF DB_ID(N'${DB}') IS NOT NULL
BEGIN
    ALTER DATABASE ${DB} SET SINGLE_USER WITH ROLLBACK IMMEDIATE;
    DROP DATABASE ${DB};
END
GO

CREATE DATABASE ${DB} COLLATE Modern_Spanish_CI_AS;
GO

USE ${DB};
GO
`}-- Requeridas por el índice filtrado y la columna calculada persistida
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

/* ---------------------------------------------------------------------
   SUCURSAL: directorio de las sucursales de la red.
   Cada base guarda las tres sucursales; es_local = 1 marca la propia.
   --------------------------------------------------------------------- */
CREATE TABLE dbo.Sucursal (
    id_sucursal     INT           NOT NULL,
    codigo        VARCHAR(10)   NOT NULL,
    nombre        NVARCHAR(100) NOT NULL,
    ubicacion     NVARCHAR(150) NOT NULL,
    ciudad        NVARCHAR(60)  NOT NULL,
    servidor      VARCHAR(50)   NOT NULL,   -- nombre del Linked Server
    base_datos    VARCHAR(50)   NOT NULL,
    ip_servidor   VARCHAR(255)  NOT NULL,   -- IP o nombre DNS (p. ej. endpoint de RDS)
    es_local      BIT           NOT NULL CONSTRAINT DF_Sucursal_local DEFAULT (0),
    estado        VARCHAR(15)   NOT NULL CONSTRAINT DF_Sucursal_estado DEFAULT ('ACTIVO'),
    CONSTRAINT PK_Sucursal PRIMARY KEY (id_sucursal),
    CONSTRAINT UQ_Sucursal_codigo UNIQUE (codigo),
    CONSTRAINT CK_Sucursal_estado CHECK (estado IN ('ACTIVO', 'INACTIVO', 'MANTENIMIENTO'))
);
GO
-- Solo una sucursal puede ser la local
CREATE UNIQUE INDEX UX_Sucursal_local ON dbo.Sucursal(es_local) WHERE es_local = 1;
GO

CREATE TABLE dbo.Categoria (
    id_categoria  INT IDENTITY(1,1) NOT NULL,
    nombre        NVARCHAR(50)  NOT NULL,
    descripcion   NVARCHAR(150) NULL,
    orden         TINYINT       NOT NULL CONSTRAINT DF_Categoria_orden DEFAULT (1),
    CONSTRAINT PK_Categoria PRIMARY KEY (id_categoria),
    CONSTRAINT UQ_Categoria_nombre UNIQUE (nombre)
);
GO

CREATE TABLE dbo.Producto (
    id_producto   INT IDENTITY(1,1) NOT NULL,
    codigo        VARCHAR(10)   NOT NULL,
    id_categoria  INT           NOT NULL,
    nombre        NVARCHAR(80)  NOT NULL,
    descripcion   NVARCHAR(200) NULL,
    precio        DECIMAL(10,2) NOT NULL,
    stock         INT           NOT NULL CONSTRAINT DF_Producto_stock DEFAULT (0),
    es_adicional  BIT           NOT NULL CONSTRAINT DF_Producto_adic DEFAULT (1),
    activo        BIT           NOT NULL CONSTRAINT DF_Producto_activo DEFAULT (1),
    CONSTRAINT PK_Producto PRIMARY KEY (id_producto),
    CONSTRAINT UQ_Producto_codigo UNIQUE (codigo),
    CONSTRAINT FK_Producto_Categoria FOREIGN KEY (id_categoria) REFERENCES dbo.Categoria(id_categoria),
    CONSTRAINT CK_Producto_precio CHECK (precio >= 0),
    CONSTRAINT CK_Producto_stock CHECK (stock >= 0)
);
GO

CREATE TABLE dbo.Combo (
    id_combo      INT IDENTITY(1,1) NOT NULL,
    codigo        VARCHAR(10)   NOT NULL,
    nombre        NVARCHAR(80)  NOT NULL,
    descripcion   NVARCHAR(200) NULL,
    precio        DECIMAL(10,2) NOT NULL,
    activo        BIT           NOT NULL CONSTRAINT DF_Combo_activo DEFAULT (1),
    CONSTRAINT PK_Combo PRIMARY KEY (id_combo),
    CONSTRAINT UQ_Combo_codigo UNIQUE (codigo),
    CONSTRAINT CK_Combo_precio CHECK (precio > 0)
);
GO

-- Relación N:M entre Combo y Producto (qué contiene cada combo)
CREATE TABLE dbo.ComboProducto (
    id_combo      INT     NOT NULL,
    id_producto   INT     NOT NULL,
    cantidad      TINYINT NOT NULL CONSTRAINT DF_ComboProducto_cant DEFAULT (1),
    CONSTRAINT PK_ComboProducto PRIMARY KEY (id_combo, id_producto),
    CONSTRAINT FK_ComboProducto_Combo FOREIGN KEY (id_combo) REFERENCES dbo.Combo(id_combo) ON DELETE CASCADE,
    CONSTRAINT FK_ComboProducto_Producto FOREIGN KEY (id_producto) REFERENCES dbo.Producto(id_producto),
    CONSTRAINT CK_ComboProducto_cant CHECK (cantidad > 0)
);
GO

CREATE TABLE dbo.Cliente (
    id_cliente          INT IDENTITY(1,1) NOT NULL,
    identificacion      VARCHAR(13)   NOT NULL,
    tipo_identificacion VARCHAR(20)   NOT NULL,
    nombres             NVARCHAR(100) NOT NULL,
    correo              NVARCHAR(100) NULL,
    telefono            VARCHAR(15)   NULL,
    fecha_registro      DATETIME2(0)  NOT NULL CONSTRAINT DF_Cliente_fecha DEFAULT (SYSDATETIME()),
    CONSTRAINT PK_Cliente PRIMARY KEY (id_cliente),
    CONSTRAINT UQ_Cliente_identificacion UNIQUE (identificacion),
    CONSTRAINT CK_Cliente_tipo CHECK (tipo_identificacion IN ('CEDULA', 'RUC', 'CONSUMIDOR_FINAL')),
    CONSTRAINT CK_Cliente_correo CHECK (correo IS NULL OR correo LIKE '%_@_%._%')
);
GO

CREATE TABLE dbo.FormaPago (
    id_forma_pago       INT IDENTITY(1,1) NOT NULL,
    nombre              NVARCHAR(50) NOT NULL,
    requiere_referencia BIT NOT NULL CONSTRAINT DF_FormaPago_ref DEFAULT (0),
    paga_en_caja        BIT NOT NULL CONSTRAINT DF_FormaPago_caja DEFAULT (0),
    activo              BIT NOT NULL CONSTRAINT DF_FormaPago_activo DEFAULT (1),
    CONSTRAINT PK_FormaPago PRIMARY KEY (id_forma_pago),
    CONSTRAINT UQ_FormaPago_nombre UNIQUE (nombre)
);
GO

CREATE SEQUENCE dbo.seq_pedido AS INT START WITH 1 INCREMENT BY 1;
GO

CREATE TABLE dbo.Pedido (
    id_pedido     INT IDENTITY(1,1) NOT NULL,
    numero_pedido VARCHAR(20)   NOT NULL,
    id_sucursal     INT           NOT NULL,
    id_cliente    INT           NOT NULL,
    fecha         DATETIME2(0)  NOT NULL CONSTRAINT DF_Pedido_fecha DEFAULT (SYSDATETIME()),
    tipo_consumo  VARCHAR(10)   NOT NULL,
    subtotal      DECIMAL(10,2) NOT NULL,
    iva           DECIMAL(10,2) NOT NULL,
    total         DECIMAL(10,2) NOT NULL,
    estado        VARCHAR(15)   NOT NULL CONSTRAINT DF_Pedido_estado DEFAULT ('PENDIENTE'),
    CONSTRAINT PK_Pedido PRIMARY KEY (id_pedido),
    CONSTRAINT UQ_Pedido_numero UNIQUE (numero_pedido),
    CONSTRAINT FK_Pedido_Sucursal FOREIGN KEY (id_sucursal) REFERENCES dbo.Sucursal(id_sucursal),
    CONSTRAINT FK_Pedido_Cliente FOREIGN KEY (id_cliente) REFERENCES dbo.Cliente(id_cliente),
    CONSTRAINT CK_Pedido_tipo CHECK (tipo_consumo IN ('LOCAL', 'LLEVAR')),
    CONSTRAINT CK_Pedido_estado CHECK (estado IN ('PENDIENTE', 'PAGADO', 'ENTREGADO', 'ANULADO')),
    CONSTRAINT CK_Pedido_montos CHECK (subtotal >= 0 AND iva >= 0 AND total = subtotal + iva)
);
GO
CREATE INDEX IX_Pedido_fecha ON dbo.Pedido(fecha) INCLUDE (total, estado);
GO

-- Cada línea del pedido es un combo o un producto adicional (nunca ambos)
CREATE TABLE dbo.DetallePedido (
    id_detalle      INT IDENTITY(1,1) NOT NULL,
    id_pedido       INT           NOT NULL,
    tipo_item       VARCHAR(10)   NOT NULL,
    id_combo        INT           NULL,
    id_producto     INT           NULL,
    cantidad        INT           NOT NULL,
    precio_unitario DECIMAL(10,2) NOT NULL,
    observacion     NVARCHAR(100) NULL,     -- p. ej. sabor de la bebida del combo
    subtotal        AS CAST(cantidad * precio_unitario AS DECIMAL(10,2)) PERSISTED,
    CONSTRAINT PK_DetallePedido PRIMARY KEY (id_detalle),
    CONSTRAINT FK_Detalle_Pedido FOREIGN KEY (id_pedido) REFERENCES dbo.Pedido(id_pedido) ON DELETE CASCADE,
    CONSTRAINT FK_Detalle_Combo FOREIGN KEY (id_combo) REFERENCES dbo.Combo(id_combo),
    CONSTRAINT FK_Detalle_Producto FOREIGN KEY (id_producto) REFERENCES dbo.Producto(id_producto),
    CONSTRAINT CK_Detalle_cantidad CHECK (cantidad > 0),
    CONSTRAINT CK_Detalle_tipo CHECK (
        (tipo_item = 'COMBO'    AND id_combo IS NOT NULL AND id_producto IS NULL) OR
        (tipo_item = 'PRODUCTO' AND id_producto IS NOT NULL AND id_combo IS NULL))
);
GO
CREATE INDEX IX_Detalle_pedido ON dbo.DetallePedido(id_pedido);
GO

CREATE TABLE dbo.Pago (
    id_pago       INT IDENTITY(1,1) NOT NULL,
    id_pedido     INT           NOT NULL,
    id_forma_pago INT           NOT NULL,
    monto         DECIMAL(10,2) NOT NULL,
    referencia    NVARCHAR(50)  NULL,
    fecha         DATETIME2(0)  NOT NULL CONSTRAINT DF_Pago_fecha DEFAULT (SYSDATETIME()),
    estado        VARCHAR(15)   NOT NULL CONSTRAINT DF_Pago_estado DEFAULT ('PENDIENTE'),
    CONSTRAINT PK_Pago PRIMARY KEY (id_pago),
    CONSTRAINT FK_Pago_Pedido FOREIGN KEY (id_pedido) REFERENCES dbo.Pedido(id_pedido) ON DELETE CASCADE,
    CONSTRAINT FK_Pago_FormaPago FOREIGN KEY (id_forma_pago) REFERENCES dbo.FormaPago(id_forma_pago),
    CONSTRAINT CK_Pago_monto CHECK (monto > 0),
    CONSTRAINT CK_Pago_estado CHECK (estado IN ('PENDIENTE', 'APROBADO', 'RECHAZADO', 'REVERSADO'))
);
GO

-- Auditoría de cambios de precio (la llena el trigger; la usa la consulta 10)
CREATE TABLE dbo.AuditoriaPrecio (
    id_auditoria    INT IDENTITY(1,1) NOT NULL,
    tabla           VARCHAR(20)   NOT NULL,
    codigo          VARCHAR(10)   NOT NULL,
    precio_anterior DECIMAL(10,2) NOT NULL,
    precio_nuevo    DECIMAL(10,2) NOT NULL,
    usuario         NVARCHAR(128) NOT NULL CONSTRAINT DF_Auditoria_usuario DEFAULT (SUSER_SNAME()),
    equipo          NVARCHAR(128) NULL CONSTRAINT DF_Auditoria_equipo DEFAULT (HOST_NAME()),
    fecha           DATETIME2(0)  NOT NULL CONSTRAINT DF_Auditoria_fecha DEFAULT (SYSDATETIME()),
    CONSTRAINT PK_AuditoriaPrecio PRIMARY KEY (id_auditoria)
);
GO

/* ---------------------------------------------------------------------
   TRIGGERS de auditoría de precios
   --------------------------------------------------------------------- */
CREATE OR ALTER TRIGGER dbo.trg_Combo_AuditoriaPrecio ON dbo.Combo
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    IF UPDATE(precio)
        INSERT INTO dbo.AuditoriaPrecio (tabla, codigo, precio_anterior, precio_nuevo)
        SELECT 'Combo', i.codigo, d.precio, i.precio
        FROM inserted i JOIN deleted d ON d.id_combo = i.id_combo
        WHERE i.precio <> d.precio;
END;
GO

CREATE OR ALTER TRIGGER dbo.trg_Producto_AuditoriaPrecio ON dbo.Producto
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    IF UPDATE(precio)
        INSERT INTO dbo.AuditoriaPrecio (tabla, codigo, precio_anterior, precio_nuevo)
        SELECT 'Producto', i.codigo, d.precio, i.precio
        FROM inserted i JOIN deleted d ON d.id_producto = i.id_producto
        WHERE i.precio <> d.precio;
END;
GO

/* ---------------------------------------------------------------------
   FUNCIÓN: valida una cédula ecuatoriana (algoritmo módulo 10)
   --------------------------------------------------------------------- */
CREATE OR ALTER FUNCTION dbo.fn_ValidarCedula (@cedula VARCHAR(13))
RETURNS BIT
AS
BEGIN
    IF @cedula IS NULL OR LEN(@cedula) <> 10 OR @cedula LIKE '%[^0-9]%' RETURN 0;
    DECLARE @provincia INT = CAST(LEFT(@cedula, 2) AS INT);
    IF @provincia NOT BETWEEN 1 AND 24 AND @provincia <> 30 RETURN 0;
    IF CAST(SUBSTRING(@cedula, 3, 1) AS INT) > 5 RETURN 0;

    DECLARE @i INT = 1, @suma INT = 0, @p INT;
    WHILE @i <= 9
    BEGIN
        SET @p = CAST(SUBSTRING(@cedula, @i, 1) AS INT) * CASE WHEN @i % 2 = 1 THEN 2 ELSE 1 END;
        IF @p > 9 SET @p = @p - 9;
        SET @suma = @suma + @p;
        SET @i = @i + 1;
    END
    RETURN CASE WHEN (10 - @suma % 10) % 10 = CAST(RIGHT(@cedula, 1) AS INT) THEN 1 ELSE 0 END;
END;
GO

/* ---------------------------------------------------------------------
   VISTAS locales
   --------------------------------------------------------------------- */
CREATE OR ALTER VIEW dbo.vw_PedidosResumen
AS
SELECT p.id_pedido, p.numero_pedido, s.nombre AS sucursal, p.fecha, p.tipo_consumo,
       c.identificacion, c.nombres AS cliente,
       p.subtotal, p.iva, p.total, p.estado,
       f.nombre AS forma_pago, pg.estado AS estado_pago
FROM dbo.Pedido p
JOIN dbo.Sucursal s   ON s.id_sucursal = p.id_sucursal
JOIN dbo.Cliente c  ON c.id_cliente = p.id_cliente
LEFT JOIN dbo.Pago pg     ON pg.id_pedido = p.id_pedido
LEFT JOIN dbo.FormaPago f ON f.id_forma_pago = pg.id_forma_pago;
GO

CREATE OR ALTER VIEW dbo.vw_ComboContenido
AS
SELECT c.codigo AS codigo_combo, c.nombre AS combo, c.precio AS precio_combo,
       p.codigo AS codigo_producto, p.nombre AS producto, cp.cantidad
FROM dbo.Combo c
JOIN dbo.ComboProducto cp ON cp.id_combo = c.id_combo
JOIN dbo.Producto p       ON p.id_producto = cp.id_producto;
GO

/* ---------------------------------------------------------------------
   PROCEDIMIENTO: registra un pedido completo en una sola transacción.
   Recibe el pedido en JSON desde el Backend:
   {
     "tipo_consumo": "LOCAL" | "LLEVAR",
     "cliente": { "identificacion": "0912345678", "nombres": "...", "correo": "...", "telefono": "..." } | null,
     "items":   [ { "tipo": "COMBO" | "PRODUCTO", "codigo": "C001", "cantidad": 1, "observacion": "Bebida: Limón" } ],
     "pago":    { "id_forma_pago": 2, "referencia": "AUT-123456" }
   }
   Los precios se toman SIEMPRE de la base de datos, nunca del cliente.
   --------------------------------------------------------------------- */
CREATE OR ALTER PROCEDURE dbo.sp_RegistrarPedido
    @json NVARCHAR(MAX)
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    DECLARE @tasa_iva DECIMAL(5,4) = 0.15;   -- IVA Ecuador 15 %, precios con IVA incluido

    BEGIN TRY
        IF ISJSON(@json) <> 1
            THROW 50000, N'El pedido no tiene un formato JSON válido.', 1;

        DECLARE @tipo_consumo VARCHAR(10) = UPPER(JSON_VALUE(@json, '$.tipo_consumo'));
        IF @tipo_consumo IS NULL OR @tipo_consumo NOT IN ('LOCAL', 'LLEVAR')
            THROW 50001, N'Tipo de consumo inválido (LOCAL o LLEVAR).', 1;

        DECLARE @id_forma_pago INT = TRY_CAST(JSON_VALUE(@json, '$.pago.id_forma_pago') AS INT);
        DECLARE @referencia NVARCHAR(50) = JSON_VALUE(@json, '$.pago.referencia');
        DECLARE @paga_en_caja BIT;
        SELECT @paga_en_caja = paga_en_caja FROM dbo.FormaPago
        WHERE id_forma_pago = @id_forma_pago AND activo = 1;
        IF @paga_en_caja IS NULL
            THROW 50002, N'La forma de pago no es válida.', 1;

        -- Líneas del pedido
        DECLARE @items TABLE (
            linea INT IDENTITY(1,1), tipo_item VARCHAR(10), codigo VARCHAR(10), cantidad INT,
            observacion NVARCHAR(100) NULL, id_combo INT NULL, id_producto INT NULL, precio DECIMAL(10,2) NULL);

        INSERT INTO @items (tipo_item, codigo, cantidad, observacion)
        SELECT UPPER(tipo), codigo, cantidad, NULLIF(LTRIM(RTRIM(observacion)), '')
        FROM OPENJSON(@json, '$.items')
             WITH (tipo VARCHAR(10) '$.tipo', codigo VARCHAR(10) '$.codigo', cantidad INT '$.cantidad',
                   observacion NVARCHAR(100) '$.observacion');

        IF NOT EXISTS (SELECT 1 FROM @items)
            THROW 50003, N'El pedido no contiene productos.', 1;
        IF EXISTS (SELECT 1 FROM @items WHERE cantidad IS NULL OR cantidad NOT BETWEEN 1 AND 20)
            THROW 50004, N'Cada cantidad debe estar entre 1 y 20.', 1;

        UPDATE i SET id_combo = c.id_combo, precio = c.precio
        FROM @items i JOIN dbo.Combo c ON c.codigo = i.codigo AND c.activo = 1
        WHERE i.tipo_item = 'COMBO';

        UPDATE i SET id_producto = p.id_producto, precio = p.precio
        FROM @items i JOIN dbo.Producto p ON p.codigo = i.codigo AND p.activo = 1 AND p.es_adicional = 1
        WHERE i.tipo_item = 'PRODUCTO';

        IF EXISTS (SELECT 1 FROM @items WHERE precio IS NULL)
            THROW 50005, N'Uno de los productos no existe o no está disponible.', 1;

        -- Unidades de inventario necesarias (los combos descuentan sus componentes)
        DECLARE @requerido TABLE (id_producto INT PRIMARY KEY, unidades INT);
        INSERT INTO @requerido (id_producto, unidades)
        SELECT id_producto, SUM(unidades)
        FROM (
            SELECT i.id_producto, i.cantidad AS unidades
            FROM @items i WHERE i.tipo_item = 'PRODUCTO'
            UNION ALL
            SELECT cp.id_producto, i.cantidad * cp.cantidad
            FROM @items i JOIN dbo.ComboProducto cp ON cp.id_combo = i.id_combo
            WHERE i.tipo_item = 'COMBO'
        ) AS x
        GROUP BY id_producto;

        -- Cliente (consumidor final si no se envía identificación)
        DECLARE @identificacion VARCHAR(13) = NULLIF(LTRIM(RTRIM(JSON_VALUE(@json, '$.cliente.identificacion'))), '');
        DECLARE @nombres NVARCHAR(100) = NULLIF(LTRIM(RTRIM(JSON_VALUE(@json, '$.cliente.nombres'))), '');
        DECLARE @correo NVARCHAR(100) = NULLIF(LTRIM(RTRIM(JSON_VALUE(@json, '$.cliente.correo'))), '');
        DECLARE @telefono VARCHAR(15) = NULLIF(LTRIM(RTRIM(JSON_VALUE(@json, '$.cliente.telefono'))), '');
        DECLARE @id_cliente INT;

        IF @identificacion IS NOT NULL AND LEN(@identificacion) = 10 AND dbo.fn_ValidarCedula(@identificacion) = 0
            THROW 50007, N'El número de cédula no es válido.', 1;
        IF @identificacion IS NOT NULL AND LEN(@identificacion) NOT IN (10, 13)
            THROW 50008, N'La identificación debe tener 10 (cédula) o 13 (RUC) dígitos.', 1;

        BEGIN TRANSACTION;

        -- Bloquea las filas de inventario y verifica existencias
        IF EXISTS (SELECT 1 FROM dbo.Producto p WITH (UPDLOCK, HOLDLOCK)
                   JOIN @requerido r ON r.id_producto = p.id_producto
                   WHERE p.stock < r.unidades)
        BEGIN
            DECLARE @faltantes NVARCHAR(400) =
                (SELECT STRING_AGG(p.nombre, N', ') FROM dbo.Producto p
                 JOIN @requerido r ON r.id_producto = p.id_producto WHERE p.stock < r.unidades);
            DECLARE @mensaje NVARCHAR(500) = N'Stock insuficiente de: ' + @faltantes;
            THROW 50006, @mensaje, 1;
        END

        IF @identificacion IS NULL
            SELECT @id_cliente = id_cliente FROM dbo.Cliente WHERE tipo_identificacion = 'CONSUMIDOR_FINAL';
        ELSE
        BEGIN
            SELECT @id_cliente = id_cliente FROM dbo.Cliente WHERE identificacion = @identificacion;
            IF @id_cliente IS NULL
            BEGIN
                IF @nombres IS NULL
                    THROW 50009, N'Ingrese el nombre del cliente para la factura.', 1;
                INSERT INTO dbo.Cliente (identificacion, tipo_identificacion, nombres, correo, telefono)
                VALUES (@identificacion, CASE WHEN LEN(@identificacion) = 13 THEN 'RUC' ELSE 'CEDULA' END,
                        @nombres, @correo, @telefono);
                SET @id_cliente = SCOPE_IDENTITY();
            END
            ELSE
                UPDATE dbo.Cliente
                SET nombres  = COALESCE(@nombres, nombres),
                    correo   = COALESCE(@correo, correo),
                    telefono = COALESCE(@telefono, telefono)
                WHERE id_cliente = @id_cliente;
        END

        -- Totales (el precio de venta ya incluye IVA)
        DECLARE @total DECIMAL(10,2) = (SELECT SUM(precio * cantidad) FROM @items);
        DECLARE @subtotal DECIMAL(10,2) = ROUND(@total / (1 + @tasa_iva), 2);
        DECLARE @iva DECIMAL(10,2) = @total - @subtotal;

        DECLARE @id_sucursal INT, @codigo_sucursal VARCHAR(10), @secuencia INT;
        SELECT @id_sucursal = id_sucursal, @codigo_sucursal = codigo FROM dbo.Sucursal WHERE es_local = 1;
        SELECT @secuencia = NEXT VALUE FOR dbo.seq_pedido;
        DECLARE @numero VARCHAR(20) = @codigo_sucursal + '-' + RIGHT('000000' + CAST(@secuencia AS VARCHAR(10)), 6);

        INSERT INTO dbo.Pedido (numero_pedido, id_sucursal, id_cliente, tipo_consumo, subtotal, iva, total, estado)
        VALUES (@numero, @id_sucursal, @id_cliente, @tipo_consumo, @subtotal, @iva, @total,
                CASE WHEN @paga_en_caja = 1 THEN 'PENDIENTE' ELSE 'PAGADO' END);
        DECLARE @id_pedido INT = SCOPE_IDENTITY();

        INSERT INTO dbo.DetallePedido (id_pedido, tipo_item, id_combo, id_producto, cantidad, precio_unitario, observacion)
        SELECT @id_pedido, tipo_item, id_combo, id_producto, cantidad, precio, observacion
        FROM @items ORDER BY linea;

        UPDATE p SET p.stock = p.stock - r.unidades
        FROM dbo.Producto p JOIN @requerido r ON r.id_producto = p.id_producto;

        INSERT INTO dbo.Pago (id_pedido, id_forma_pago, monto, referencia, estado)
        VALUES (@id_pedido, @id_forma_pago, @total, @referencia,
                CASE WHEN @paga_en_caja = 1 THEN 'PENDIENTE' ELSE 'APROBADO' END);

        COMMIT TRANSACTION;

        SELECT id_pedido, numero_pedido, sucursal, fecha, tipo_consumo, identificacion, cliente,
               subtotal, iva, total, estado, forma_pago, estado_pago
        FROM dbo.vw_PedidosResumen WHERE id_pedido = @id_pedido;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        THROW;
    END CATCH
END;
GO

PRINT N'Base de datos ${DB} creada correctamente.';
GO
`;
}

// ---------------------------------------------------------------------------
// 02 - Datos
// ---------------------------------------------------------------------------
function generarDatos(k) {
  const rnd = mulberry32(2026 + k * 101);
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];

  // Clientes compartidos entre sucursales (para la consulta 8)
  const rndCed = mulberry32(777);
  const poolClientes = NOMBRES.map((n, i) => {
    const ced = cedulaValida(i % 3 === 0 ? 17 : 9, rndCed);
    const usuario = n.split(' ')[0].toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '') +
      '.' + n.split(' ').slice(-1)[0].toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    return { identificacion: ced, nombres: n, correo: `${usuario}@correo.ec`, telefono: '09' + String(80000000 + Math.floor(rndCed() * 19999999)) };
  });
  const subconjunto = { 1: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], 2: [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17], 3: [0, 1, 2, 3, 12, 13, 18, 19], 4: [4, 5, 12, 13, 14, 15, 18, 19] }[k];
  const clientes = subconjunto.map((i, idx) => ({ id: idx + 2, ...poolClientes[i] }));

  const combos = COMBOS.map(([codigo, nombre, desc, base, items], i) => ({ id: i + 1, codigo, nombre, desc, precio: precioCombo(k, codigo, base), items }));
  const productos = PRODUCTOS.map(([codigo, cat, nombre, desc, base, adic], i) => ({ id: i + 1, codigo, cat, nombre, desc, precio: precioProducto(k, base), adic }));
  const prodPorCodigo = Object.fromEntries(productos.map((p) => [p.codigo, p]));

  // Stock distinto en cada sucursal; algunos bajos para la consulta 6
  const stock = productos.map((p) => {
    let s = 60 + Math.floor(rnd() * 140);
    if ((k === 1 && p.codigo === 'P003') || (k === 2 && p.codigo === 'P013') || (k === 3 && (p.codigo === 'P014' || p.codigo === 'P002')) || (k === 4 && p.codigo === 'P010')) s = 8 + Math.floor(rnd() * 12);
    return s;
  });

  const nPedidos = { 1: 32, 2: 27, 3: 22, 4: 24 }[k];
  const fechas = [];
  for (let i = 0; i < nPedidos; i++) {
    const dia = 1 + Math.floor(rnd() * 28);
    const hora = [11, 12, 12, 13, 13, 13, 14, 15, 17, 18, 19, 19, 20, 21][Math.floor(rnd() * 14)];
    const min = Math.floor(rnd() * 60);
    fechas.push(new Date(Date.UTC(2026, 10, dia, hora, min, Math.floor(rnd() * 60))));
  }
  fechas.sort((a, b) => a - b);

  const adicionales = productos.filter((p) => p.adic);
  const pedidos = fechas.map((f, i) => {
    const lineas = [];
    const nLineas = 1 + Math.floor(rnd() * 3);
    for (let l = 0; l < nLineas; l++) {
      if (l === 0 || rnd() < 0.35) {
        const c = rnd() < 0.3 ? combos[0] : pick(combos);
        const ya = lineas.find((x) => x.tipo === 'COMBO' && x.ref.id === c.id);
        if (ya) ya.cantidad++; else lineas.push({ tipo: 'COMBO', ref: c, cantidad: rnd() < 0.2 ? 2 : 1 });
      } else {
        const p = pick(adicionales);
        const ya = lineas.find((x) => x.tipo === 'PRODUCTO' && x.ref.id === p.id);
        if (ya) ya.cantidad++; else lineas.push({ tipo: 'PRODUCTO', ref: p, cantidad: 1 + Math.floor(rnd() * 2) });
      }
    }
    const total = Math.round(lineas.reduce((s, x) => s + x.ref.precio * x.cantidad, 0) * 100) / 100;
    const subtotal = Math.round((total / 1.15) * 100) / 100;
    const iva = Math.round((total - subtotal) * 100) / 100;
    const cliente = rnd() < 0.4 ? 1 : pick(clientes).id;
    const r = rnd();
    const forma = r < 0.2 ? 1 : r < 0.6 ? 2 : r < 0.85 ? 3 : 4;
    const anulado = i % 13 === 7;
    const estado = anulado ? 'ANULADO' : 'ENTREGADO';
    const estadoPago = anulado ? 'REVERSADO' : 'APROBADO';
    const ref = forma === 1 ? null : forma === 4 ? `QR-${100000 + Math.floor(rnd() * 899999)}` : `AUT-${100000 + Math.floor(rnd() * 899999)}`;
    return { id: i + 1, numero: `${SUCURSAL_INFO[k].codigo}-${String(i + 1).padStart(6, '0')}`, fecha: f, tipo: rnd() < 0.6 ? 'LOCAL' : 'LLEVAR', cliente, lineas, total, subtotal, iva, forma, estado, estadoPago, ref };
  });
  return { clientes, combos, productos, prodPorCodigo, stock, pedidos };
}

function fechaSql(d) {
  return `'${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}T${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}:${pad2(d.getUTCSeconds())}'`;
}

function scriptDatos(k) {
  const DB = baseDatos(k);
  const d = generarDatos(k);
  const L = [];
  L.push(`${BOM}/* =====================================================================
   Script 02 - Inserción de registros en ${DB}
   Sucursal: ${SUCURSAL_INFO[k].nombre} (${servidor(k)})
   Pedidos históricos: ${d.pedidos.length} (noviembre 2026)
   ===================================================================== */
${usar(k, DB)}SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
SET NOCOUNT ON;
SET XACT_ABORT ON;
BEGIN TRANSACTION;

-- Directorio de sucursales de la red
INSERT INTO dbo.Sucursal (id_sucursal, codigo, nombre, ubicacion, ciudad, servidor, base_datos, ip_servidor, es_local, estado) VALUES`);
  L.push(IDS.map((n) => {
    const i = SUCURSAL_INFO[n];
    return `(${n}, ${qa(i.codigo)}, ${q(i.nombre)}, ${q(i.ubicacion)}, ${q(i.ciudad)}, ${qa(servidor(n))}, ${qa(baseDatos(n))}, ${qa(i.host)}, ${n === k ? 1 : 0}, 'ACTIVO')`;
  }).join(',\n') + ';\n');

  L.push('-- Categorías\nINSERT INTO dbo.Categoria (nombre, descripcion, orden) VALUES');
  L.push(CATEGORIAS.map(([n, de, o]) => `(${q(n)}, ${q(de)}, ${o})`).join(',\n') + ';\n');

  L.push('-- Productos (precio con IVA incluido)\nINSERT INTO dbo.Producto (codigo, id_categoria, nombre, descripcion, precio, stock, es_adicional, activo) VALUES');
  L.push(d.productos.map((p, i) => `(${qa(p.codigo)}, ${p.cat}, ${q(p.nombre)}, ${q(p.desc)}, ${money(p.precio)}, ${d.stock[i]}, ${p.adic}, 1)`).join(',\n') + ';\n');

  L.push('-- Combos\nINSERT INTO dbo.Combo (codigo, nombre, descripcion, precio, activo) VALUES');
  L.push(d.combos.map((c) => `(${qa(c.codigo)}, ${q(c.nombre)}, ${q(c.desc)}, ${money(c.precio)}, 1)`).join(',\n') + ';\n');

  L.push('-- Contenido de cada combo (N:M)\nINSERT INTO dbo.ComboProducto (id_combo, id_producto, cantidad) VALUES');
  const cp = [];
  d.combos.forEach((c) => c.items.forEach(([pc, cant]) => cp.push(`(${c.id}, ${d.prodPorCodigo[pc].id}, ${cant})`)));
  L.push(cp.join(',\n') + ';\n');

  L.push('-- Formas de pago\nINSERT INTO dbo.FormaPago (nombre, requiere_referencia, paga_en_caja, activo) VALUES');
  L.push(FORMAS_PAGO.map(([n, r, c]) => `(${q(n)}, ${r}, ${c}, 1)`).join(',\n') + ';\n');

  L.push('-- Clientes (id 1 = consumidor final)\nSET IDENTITY_INSERT dbo.Cliente ON;\nINSERT INTO dbo.Cliente (id_cliente, identificacion, tipo_identificacion, nombres, correo, telefono, fecha_registro) VALUES');
  const cl = [`(1, '9999999999999', 'CONSUMIDOR_FINAL', N'CONSUMIDOR FINAL', NULL, NULL, '2026-10-01T00:00:00')`];
  d.clientes.forEach((c) => cl.push(`(${c.id}, ${qa(c.identificacion)}, 'CEDULA', ${q(c.nombres)}, ${q(c.correo)}, ${qa(c.telefono)}, '2026-10-15T00:00:00')`));
  L.push(cl.join(',\n') + ';\nSET IDENTITY_INSERT dbo.Cliente OFF;\n');

  L.push('-- Pedidos históricos\nSET IDENTITY_INSERT dbo.Pedido ON;\nINSERT INTO dbo.Pedido (id_pedido, numero_pedido, id_sucursal, id_cliente, fecha, tipo_consumo, subtotal, iva, total, estado) VALUES');
  L.push(d.pedidos.map((p) => `(${p.id}, ${qa(p.numero)}, ${k}, ${p.cliente}, ${fechaSql(p.fecha)}, ${qa(p.tipo)}, ${money(p.subtotal)}, ${money(p.iva)}, ${money(p.total)}, ${qa(p.estado)})`).join(',\n') + ';\nSET IDENTITY_INSERT dbo.Pedido OFF;\n');

  L.push('-- Detalle de pedidos\nINSERT INTO dbo.DetallePedido (id_pedido, tipo_item, id_combo, id_producto, cantidad, precio_unitario) VALUES');
  const det = [];
  d.pedidos.forEach((p) => p.lineas.forEach((x) => det.push(
    x.tipo === 'COMBO'
      ? `(${p.id}, 'COMBO', ${x.ref.id}, NULL, ${x.cantidad}, ${money(x.ref.precio)})`
      : `(${p.id}, 'PRODUCTO', NULL, ${x.ref.id}, ${x.cantidad}, ${money(x.ref.precio)})`)));
  L.push(det.join(',\n') + ';\n');

  L.push('-- Pagos\nINSERT INTO dbo.Pago (id_pedido, id_forma_pago, monto, referencia, fecha, estado) VALUES');
  L.push(d.pedidos.map((p) => `(${p.id}, ${p.forma}, ${money(p.total)}, ${p.ref ? qa(p.ref) : 'NULL'}, ${fechaSql(p.fecha)}, ${qa(p.estadoPago)})`).join(',\n') + ';\n');

  L.push(`COMMIT TRANSACTION;
GO

-- La numeración de nuevos pedidos continúa después de los históricos
ALTER SEQUENCE dbo.seq_pedido RESTART WITH ${d.pedidos.length + 1};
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
`);
  return { sql: L.join('\n'), datos: d };
}

// ---------------------------------------------------------------------------
// 03 - Seguridad
// ---------------------------------------------------------------------------
function scriptSeguridad(k) {
  const DB = baseDatos(k);
  if (esAzure(k)) return scriptSeguridadAzure(k);
  return `${BOM}/* =====================================================================
   Script 03 - Logins y permisos en ${servidor(k)}
   Requisito: la instancia debe estar en modo de autenticación mixta
   (SQL Server y Windows). Ver docs/GUIA_CONFIGURACION.md, paso 3.
   ===================================================================== */
USE master;
GO

-- Opcional: activar autenticación mixta por T-SQL (luego REINICIAR el servicio)
-- EXEC xp_instance_regwrite N'HKEY_LOCAL_MACHINE',
--      N'Software\\Microsoft\\MSSQLServer\\MSSQLServer', N'LoginMode', REG_DWORD, 2;

-- Login que usa el Backend de esta sucursal
IF SUSER_ID(N'kfc_app') IS NULL
    CREATE LOGIN kfc_app WITH PASSWORD = N'${PASS_APP}', CHECK_POLICY = OFF, DEFAULT_DATABASE = ${DB};
ELSE
    ALTER LOGIN kfc_app WITH PASSWORD = N'${PASS_APP}';
GO

-- Login con el que las OTRAS sucursales entran a esta por el Linked Server
IF SUSER_ID(N'kfc_link') IS NULL
    CREATE LOGIN kfc_link WITH PASSWORD = N'${PASS_LINK}', CHECK_POLICY = OFF, DEFAULT_DATABASE = ${DB};
ELSE
    ALTER LOGIN kfc_link WITH PASSWORD = N'${PASS_LINK}';
GO

USE ${DB};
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

PRINT N'Logins kfc_app y kfc_link listos en ${servidor(k)}.';
GO
`;
}

function scriptSeguridadAzure(k) {
  const DB = baseDatos(k);
  return `${BOM}/* =====================================================================
   Script 03 - Usuarios y permisos en ${servidor(k)} (${SUCURSAL_INFO[k].host})
   Azure SQL Database no tiene logins de servidor para la aplicación:
   se usan USUARIOS CONTENIDOS en la base ${DB}. Ejecutar conectado a ella.
   ===================================================================== */
-- Usuario que usa el Backend de esta sucursal
IF USER_ID(N'kfc_app') IS NULL
    CREATE USER kfc_app WITH PASSWORD = N'${PASS_APP}', DEFAULT_SCHEMA = dbo;
ELSE
    ALTER USER kfc_app WITH PASSWORD = N'${PASS_APP}';
GO
-- Usuario con el que las OTRAS sucursales entran por el Linked Server
-- (el Linked Server debe indicar @catalog = N'${DB}')
IF USER_ID(N'kfc_link') IS NULL
    CREATE USER kfc_link WITH PASSWORD = N'${PASS_LINK}', DEFAULT_SCHEMA = dbo;
ELSE
    ALTER USER kfc_link WITH PASSWORD = N'${PASS_LINK}';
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

PRINT N'Usuarios contenidos kfc_app y kfc_link listos en ${servidor(k)}.';
GO
`;
}

// ---------------------------------------------------------------------------
// 04 - Linked Servers
// ---------------------------------------------------------------------------
function scriptLinked(k) {
  const remotos = IDS.filter((n) => n !== k);
  if (esAzure(k)) {
    return `${BOM}/* =====================================================================
   Script 04 - ${servidor(k)} (${SUCURSAL_INFO[k].host})
   Azure SQL Database NO permite crear Linked Servers salientes.
   Esta sucursal participa como DESTINO: los Linked Servers hacia ella se
   crean en ${remotos.map(servidor).join(' y ')} (sus scripts 04).
   ===================================================================== */
PRINT N'Nada que ejecutar en ${servidor(k)}: ver los scripts 04 de las otras sucursales.';
GO
`;
  }
  // Azure SQL exige cifrado y, con usuarios contenidos, la base inicial (@catalog)
  // Encrypt=yes/no: lo aceptan MSOLEDBSQL 18 (el de RDS) y 19 (Optional/Mandatory solo el 19)
  // User ID en @provstr: sin él MSOLEDBSQL puede fallar antes de aplicar el mapeo
  // de sp_addlinkedsrvlogin y SQL Server responde con el engañoso Msg 7416.
  const opcionesDe = (n) => (esAzure(n) ? 'Encrypt=yes;TrustServerCertificate=no' : 'Encrypt=no;TrustServerCertificate=yes') + ';User ID=kfc_link';
  const filas = remotos.map((n) => `    (N'${servidor(n)}', N'${SUCURSAL_INFO[n].host},1433', N'${esAzure(n) ? baseDatos(n) : ''}', N'${opcionesDe(n)}')`).join(',\n');
  return `${BOM}/* =====================================================================
   Script 04 - Linked Servers en ${servidor(k)} (${SUCURSAL_INFO[k].host})
   Crea los enlaces hacia las otras sucursales de la red:
${remotos.map((n) => `     ${servidor(n)}  ->  ${SUCURSAL_INFO[n].host}:1433  (${baseDatos(n)})`).join('\n')}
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
DECLARE @clave     NVARCHAR(50) = N'${PASS_LINK}';

DECLARE @enlaces TABLE (nombre SYSNAME, origen NVARCHAR(200), catalogo SYSNAME, opciones NVARCHAR(200));
INSERT INTO @enlaces VALUES
${filas};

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
${remotos.map((n) => `EXEC sp_testlinkedserver N'${servidor(n)}';\nSELECT '${servidor(n)}' AS servidor, @@SERVERNAME AS desde, COUNT(*) AS pedidos_remotos FROM ${servidor(n)}.${baseDatos(n)}.dbo.Pedido;\nGO`).join('\n')}
`;
}

// ---------------------------------------------------------------------------
// 05 - Consultas distribuidas
// ---------------------------------------------------------------------------
function scriptConsultas(k) {
  if (esAzure(k)) {
    return `${BOM}/* =====================================================================
   Script 05 - ${servidor(k)} (${SUCURSAL_INFO[k].host})
   Azure SQL Database no puede consultar otros servidores. Las 10 consultas
   distribuidas que incluyen a esta sucursal se ejecutan desde
   ${IDS.filter((n) => n !== k).map(servidor).join(' o ')} (sus scripts 05).
   ===================================================================== */
PRINT N'Ejecute las consultas distribuidas desde otra sucursal.';
GO
`;
  }
  const partes = consultas.map((c) => `/* ---------------------------------------------------------------------
   CONSULTA ${c.id}: ${c.titulo}
   Técnica: ${c.tecnica}
   ${c.descripcion.replace(/(.{1,68})(\s|$)/g, '$1\n   ').trim()}
   --------------------------------------------------------------------- */
${expandir(c.sql, k)}
GO
`);
  return `${BOM}/* =====================================================================
   Script 05 - Diez consultas distribuidas ejecutadas desde ${servidor(k)}
   Local : ${baseDatos(k)}.dbo  (nombre de 3 partes)
   Remoto: ${IDS.filter((n) => n !== k).map((n) => `${servidor(n)}.${baseDatos(n)}.dbo`).join(' y ')}  (4 partes)
   ===================================================================== */
USE ${baseDatos(k)};
GO
SET ANSI_NULLS ON;
SET ANSI_WARNINGS ON;      -- obligatorias para consultas distribuidas
SET QUOTED_IDENTIFIER ON;
SET NOCOUNT ON;
GO

${partes.join('\n')}`;
}

// ---------------------------------------------------------------------------
// Escritura de archivos
// ---------------------------------------------------------------------------
const resumen = {};
for (const k of IDS) {
  const dir = path.join(RAIZ, 'database', `sucursal_${SUCURSALES[k].base.replace('KFC_Sucursal', '').toLowerCase()}`);
  fs.mkdirSync(dir, { recursive: true });
  const { sql: datosSql, datos } = scriptDatos(k);
  fs.writeFileSync(path.join(dir, '01_crear_base_datos.sql'), scriptEsquema(k));
  fs.writeFileSync(path.join(dir, '02_insertar_datos.sql'), datosSql);
  fs.writeFileSync(path.join(dir, '03_seguridad_logins.sql'), scriptSeguridad(k));
  fs.writeFileSync(path.join(dir, '04_linked_servers.sql'), scriptLinked(k));
  fs.writeFileSync(path.join(dir, '05_consultas_distribuidas.sql'), scriptConsultas(k));
  resumen[k] = { pedidos: datos.pedidos.length, clientes: datos.clientes.length + 1, detalle: datos.pedidos.reduce((s, p) => s + p.lineas.length, 0) };
}


console.log('Scripts generados:', resumen);

module.exports = { generarDatos, SUCURSAL_INFO, CATEGORIAS, FORMAS_PAGO, COMBOS, PRODUCTOS };
