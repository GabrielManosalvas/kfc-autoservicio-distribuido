/* =====================================================================
   SISTEMA DISTRIBUIDO DE MÁQUINAS DE AUTOSERVICIO KFC
   Script 01 - Creación de la base de datos KFC_SucursalCentro
   Servidor  : SUCURSAL_CENTRO (kfc-sucursal-centro-fr.database.windows.net)
   Sucursal  : KFC Sucursal Centro
   Motor     : Microsoft SQL Server 2019 / 2022
   Alojamiento: Azure SQL Database, oferta gratuita (France Central)
   ===================================================================== */
-- Azure SQL Database: la base KFC_SucursalCentro ya existe (creada en el portal o con
-- az sql db create, collation Modern_Spanish_CI_AS). Ejecutar conectado a ella.
-- Limpieza para poder re-ejecutar el script:
DROP PROCEDURE IF EXISTS dbo.sp_RegistrarPedido;
DROP VIEW IF EXISTS dbo.vw_PedidosResumen, dbo.vw_ComboContenido;
DROP FUNCTION IF EXISTS dbo.fn_ValidarCedula;
DROP TABLE IF EXISTS dbo.Pago, dbo.DetallePedido, dbo.Pedido, dbo.AuditoriaPrecio, dbo.ComboProducto,
                     dbo.Combo, dbo.Producto, dbo.Categoria, dbo.Cliente, dbo.FormaPago, dbo.Sucursal;
DROP SEQUENCE IF EXISTS dbo.seq_pedido;
GO
-- Requeridas por el índice filtrado y la columna calculada persistida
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

PRINT N'Base de datos KFC_SucursalCentro creada correctamente.';
GO
