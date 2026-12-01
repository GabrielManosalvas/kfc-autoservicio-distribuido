/**
 * Genera docs/Informe_Tecnico_KFC.docx a partir del proyecto:
 * diagramas (docs/diagramas), capturas (docs/capturas) y las consultas (backend/src/consultas.js).
 *
 *   cd tools/informe && npm install && node generar-informe.js
 */
const fs = require('fs');
const path = require('path');
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, ImageRun, Table, TableRow, TableCell, WidthType,
  ShadingType, AlignmentType, TableOfContents, PageBreak, Footer, PageNumber, LevelFormat, BorderStyle,
  PageOrientation, SectionType, TabStopType,
} = require('docx');
const { consultas } = require('../../backend/src/consultas');

const RAIZ = path.join(__dirname, '..', '..');
const DOCS = path.join(RAIZ, 'docs');
const ROJO = 'C8102E';
const FUENTE = 'Calibri';
const ANCHO = 9360; // US Letter con márgenes de 1": 6,5" = 9360 DXA

// ---------------------------------------------------------------- utilidades
const t = (texto, o = {}) => new TextRun({ text: texto, font: FUENTE, ...o });
const p = (contenido, o = {}) => new Paragraph({
  children: (Array.isArray(contenido) ? contenido : [contenido]).map((c) => (typeof c === 'string' ? t(c) : c)),
  spacing: { before: 120, after: 120, line: 276 }, alignment: AlignmentType.JUSTIFIED, ...o,
});
const h1 = (texto) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [t(texto)], pageBreakBefore: true });
const h2 = (texto) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [t(texto)] });
const vin = (texto, nivel = 0) => new Paragraph({ numbering: { reference: 'vinetas', level: nivel }, children: [t(texto)], spacing: { after: 60 } });
const vinRica = (partes) => new Paragraph({ numbering: { reference: 'vinetas', level: 0 }, children: partes, spacing: { after: 60 } });
const b = (texto) => t(texto, { bold: true });
const code = (texto) => t(texto, { font: 'Consolas', size: 19 });
const pendiente = (texto) => t(texto, { shading: { type: ShadingType.CLEAR, fill: 'FFF4CC', color: 'auto' } });

function bloqueCodigo(texto) {
  return texto.split('\n').map((linea, i, arr) => new Paragraph({
    children: [t(linea || ' ', { font: 'Consolas', size: 17 })],
    shading: { type: ShadingType.CLEAR, fill: 'F3F1EE', color: 'auto' },
    spacing: { after: i === arr.length - 1 ? 160 : 0, line: 240 },
    indent: { left: 120, right: 120 },
  }));
}

/** Lee ancho y alto de un PNG (cabecera IHDR). */
function tamanoPng(buf) { return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) }; }

/**
 * Las capturas están a muy alta resolución (hasta 4300 px); Word falla al exportar a PDF
 * con tantas imágenes grandes. Se usa una copia reducida (máx. 1600 px de ancho) con sips (macOS).
 */
const TMP = fs.mkdtempSync(path.join(require('os').tmpdir(), 'informe-'));
function imagenReducida(ruta) {
  const origen = path.join(DOCS, ruta);
  const { w } = tamanoPng(fs.readFileSync(origen));
  if (w <= 1600) return fs.readFileSync(origen);
  const destino = path.join(TMP, ruta.replace(/[\\/]/g, '_'));
  require('child_process').execFileSync('sips', ['--resampleWidth', '1600', origen, '--out', destino], { stdio: 'ignore' });
  return fs.readFileSync(destino);
}

let numFigura = 0;
function figura(ruta, pie, anchoMax = 624, altoMax = 640) {
  const data = imagenReducida(ruta);
  const { w, h } = tamanoPng(data);
  let ancho = anchoMax; let alto = Math.round(ancho * h / w);
  if (alto > altoMax) { alto = altoMax; ancho = Math.round(alto * w / h); }
  numFigura += 1;
  return [
    new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true, spacing: { before: 120, after: 60 },
      children: [new ImageRun({ type: 'png', data, transformation: { width: ancho, height: alto } })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 200 },
      children: [t(`Figura ${numFigura}. `, { bold: true, size: 19, color: '555555' }), t(pie, { italics: true, size: 19, color: '555555' })] }),
  ];
}

// Tablas en tonos naturales: encabezado beige piedra, filas alternas crema y bordes cálidos
const TABLA_CAB = 'E6DFD3';
const TABLA_CAB_TEXTO = '3B3631';
const TABLA_ALTERNA = 'F8F5F0';
const borde = { style: BorderStyle.SINGLE, size: 4, color: 'D2CABE' };
const bordes = { top: borde, bottom: borde, left: borde, right: borde };
function tabla(encabezados, filas, anchos) {
  const total = anchos.reduce((a, c) => a + c, 0);
  const celda = (contenido, i, cab, alterna) => new TableCell({
    width: { size: anchos[i], type: WidthType.DXA }, borders: bordes,
    shading: cab ? { type: ShadingType.CLEAR, fill: TABLA_CAB, color: 'auto' }
      : alterna ? { type: ShadingType.CLEAR, fill: TABLA_ALTERNA, color: 'auto' } : undefined,
    margins: { top: 60, bottom: 60, left: 100, right: 100 },
    children: [new Paragraph({ children: (Array.isArray(contenido) ? contenido : [contenido]).map((c) => (typeof c === 'string'
      ? t(c, { size: 19, bold: cab, color: cab ? TABLA_CAB_TEXTO : undefined }) : c)) })],
  });
  return new Table({
    width: { size: total, type: WidthType.DXA }, columnWidths: anchos,
    rows: [
      new TableRow({ tableHeader: true, children: encabezados.map((e, i) => celda(e, i, true, false)) }),
      ...filas.map((f, r) => new TableRow({ cantSplit: true, children: f.map((c, i) => celda(c, i, false, r % 2 === 1)) })),
    ],
  });
}
const espacio = () => new Paragraph({ children: [t('')], spacing: { after: 60 } });

// ---------------------------------------------------------------- portada
// Carátula con el formato institucional (logos ESPE y carrera, Times New Roman centrado)
const TNR = 'Times New Roman';
const tr = (texto, o = {}) => new TextRun({ text: texto, font: TNR, ...o });
const linea = (texto, o = {}, espacioDespues = 360) => new Paragraph({
  alignment: AlignmentType.CENTER, spacing: { after: espacioDespues, line: 276 }, children: [tr(texto, { size: 44, ...o })],
});
const RECURSOS = path.join(__dirname, 'recursos');
const portada = [
  new Paragraph({
    tabStops: [{ type: TabStopType.RIGHT, position: ANCHO }], spacing: { after: 600 },
    children: [
      new ImageRun({ type: 'png', data: fs.readFileSync(path.join(RECURSOS, 'logo_espe.png')), transformation: { width: 108, height: 97 } }),
      tr('\t'),
      new ImageRun({ type: 'png', data: fs.readFileSync(path.join(RECURSOS, 'logo_carrera.png')), transformation: { width: 96, height: 96 } }),
    ],
  }),
  linea('Universidad de las Fuerzas Armadas – ESPE', { bold: true }),
  linea('Departamento de Ciencias de la Computación'),
  linea('Carrera de Ingeniería de Software', { bold: true }),
  linea('Sistemas Avanzados de Bases de Datos – NRC 36855', { size: 36 }, 480),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 480, line: 276 }, children: [
    tr('Tema: ', { size: 46, bold: true }), tr('Sistema distribuido de máquinas de autoservicio de KFC', { size: 44, bold: true })] }),
  linea('Integrantes:', { bold: true }, 160),
  ...['Bustos Rubén', 'Benalcázar Daniel', 'Guano Víctor'].map((n, i, a) => new Paragraph({
    alignment: AlignmentType.CENTER, spacing: { after: i === a.length - 1 ? 480 : 60 }, children: [tr(n, { size: 32 })] })),
  linea('Profesor: Ing. David Ismael Sosa Zúñiga', { bold: true }),
  linea('Fecha: Quito, 1 de diciembre de 2026', { bold: true }, 240),
  new Paragraph({ alignment: AlignmentType.CENTER, children: [tr('Repositorio: https://github.com/GabrielManosalvas/kfc-autoservicio-distribuido', { size: 22, color: '555555' })] }),
];

const indice = [
  new Paragraph({ children: [t('Contenido', { bold: true, size: 32, color: ROJO })], pageBreakBefore: true, spacing: { after: 160 } }),
  new TableOfContents('Contenido', { hyperlink: true, headingStyleRange: '1-2' }),
  p([t('Para actualizar el índice en Word: clic derecho sobre él → ', { italics: true, size: 18, color: '777777' }), t('Actualizar campo', { italics: true, bold: true, size: 18, color: '777777' }), t('.', { italics: true, size: 18, color: '777777' })]),
];

// ---------------------------------------------------------------- cuerpo
const cuerpoA = []; // secciones 1-4 (vertical)
const cuerpoB = []; // secciones 5.1 en adelante (vertical, después de la página horizontal)
let destino = cuerpoA;
const add = (...x) => destino.push(...x.flat());

add(h1('1. Introducción'),
  p('Las cadenas de comida rápida usan cada vez más máquinas de autoservicio para que el cliente arme su pedido, lo pague y lo retire sin hacer fila en caja. En una cadena con varias sucursales, cada local debe seguir vendiendo aunque falle la comunicación con los demás, y la empresa necesita información consolidada de todas sus ventas, inventarios y precios.'),
  p('Este proyecto diseña, modela e implementa un sistema distribuido de bases de datos para las máquinas de autoservicio de KFC. La red tiene cuatro máquinas de autoservicio, una por sucursal, y cada una cuenta con su propio servidor de base de datos, su Backend y su Frontend. En este informe cada sucursal representa una máquina de autoservicio independiente (un nodo de la red). Para acercar el laboratorio a un escenario real, los servidores se reparten en tres plataformas: la Sucursal Norte en un servidor local (SQL Server 2022 en Docker), la Sucursal Sur en Amazon RDS y las sucursales Centro y Oeste en Azure SQL Database. Las sucursales se comunican mediante Linked Servers, sobre los que se ejecutan diez consultas distribuidas.'),
  p('El informe describe el modelo de datos, la arquitectura, la configuración de servidores, firewall y Linked Servers en cada plataforma, el Backend, el Frontend, las diez consultas distribuidas y las pruebas de integración, junto con los problemas encontrados y cómo se resolvieron.'));

add(h1('2. Objetivos'), h2('2.1 Objetivo general'),
  p('Desarrollar un sistema funcional de máquinas de autoservicio que gestione pedidos, productos, combos y pagos sobre una arquitectura distribuida de cuatro servidores de bases de datos ubicados en un entorno local y en dos proveedores de nube, comunicados mediante Linked Servers.'),
  h2('2.2 Objetivos específicos'),
  vin('Modelar la base de datos relacional de una máquina de autoservicio con sus entidades, atributos, relaciones y cardinalidades.'),
  vin('Implementar cuatro servidores independientes (local, AWS y Azure), cada uno con su base de datos, Backend y Frontend.'),
  vin('Configurar la red, el firewall y el acceso remoto en cada plataforma para que los servidores se comuniquen de forma segura.'),
  vin('Configurar Linked Servers entre los servidores y ejecutar diez consultas distribuidas.'),
  vin('Garantizar que cada sucursal venda de forma autónoma y que las consultas toleren la caída de una sucursal.'),
  vin('Integrar y probar el funcionamiento completo del sistema manteniendo el costo de la nube en cero.'));

add(h1('3. Caso de estudio y requerimientos'),
  p('KFC requiere máquinas interactivas en las que el cliente selecciona combos, agrega productos adicionales, elige una forma de pago y finaliza su compra. Cada máquina tiene su propio servidor, Backend y base de datos, opera de forma independiente y, cuando hay conectividad, consulta la información de las demás. Para el proyecto se modelan cuatro máquinas, una en cada sucursal de la ciudad de Guayaquil (en adelante, «sucursal» y «máquina» designan al mismo nodo):'),
  tabla(['Sucursal', 'Ubicación', 'Plataforma', 'Servidor / endpoint', 'Base de datos'], [
    ['Norte (NOR)', 'Mall del Sol', 'Local · Docker (SQL Server 2022)', 'localhost,1433 (contenedor kfc-norte)', 'KFC_SucursalNorte'],
    ['Centro (CEN)', 'Malecón 2000', 'Azure SQL Database', 'kfc-sucursal-centro-fr.database.windows.net', 'KFC_SucursalCentro'],
    ['Sur (SUR)', 'Mall del Sur', 'AWS RDS SQL Server Express', 'kfc-sucursal-sur.ctia6k2gu61w.us-east-2.rds.amazonaws.com', 'KFC_SucursalSur'],
    ['Oeste (OES)', 'Riocentro Ceibos', 'Azure SQL Database', 'kfc-sucursal-oeste-fr.database.windows.net', 'KFC_SucursalOeste'],
  ], [1300, 1400, 1900, 3060, 1700]),
  h2('3.1 Requerimientos funcionales'),
  vin('RF1. El cliente elige si come en el local o para llevar.'),
  vin('RF2. El cliente ve los combos con su contenido y los productos adicionales por categoría, con foto, precio y disponibilidad.'),
  vin('RF3. El cliente agrega, modifica y quita productos del carrito y ve el total con IVA.'),
  vin('RF4. El cliente pide factura con cédula o RUC (validados) o como consumidor final.'),
  vin('RF5. El cliente paga en efectivo en caja, con tarjeta de crédito o débito, o con código QR.'),
  vin('RF6. El sistema registra el pedido, descuenta el inventario y entrega un número de pedido y un ticket.'),
  vin('RF7. Un panel muestra el estado de las sucursales de la red y ejecuta las consultas distribuidas.'),
  h2('3.2 Requerimientos no funcionales'),
  vin('RNF1. Autonomía: cada sucursal vende aunque las otras estén desconectadas.'),
  vin('RNF2. Integridad: el pedido se registra en una sola transacción local; los precios se toman de la base de datos y no del cliente.'),
  vin('RNF3. Seguridad: usuarios de mínimo privilegio para el Backend y los Linked Servers; firewalls de nube abiertos solo a direcciones IP autorizadas; conexiones cifradas hacia la nube.'),
  vin('RNF4. Disponibilidad y tolerancia a fallos: si una sucursal no responde, la conexión falla en 5 segundos y las consultas distribuidas continúan con las sucursales disponibles.'),
  vin('RNF5. Usabilidad: interfaz táctil con botones grandes, fotos de producto y regreso automático al inicio por inactividad.'),
  vin('RNF6. Costo: los servicios de nube deben operar sin costo (capa gratuita, créditos de estudiante y ofertas gratuitas).'));

add(h1('4. Modelado de la base de datos'), h2('4.1 Entidades'),
  p('Las cuatro bases de datos tienen el mismo esquema (11 tablas). Cambian los datos que guarda cada una: sus pedidos, sus clientes, su inventario y sus precios.'),
  tabla(['Entidad', 'Descripción'], [
    ['Sucursal', 'Directorio de las sucursales de la red: Linked Server, base de datos y dirección (IP o nombre DNS). es_local = 1 marca la propia.'],
    ['Categoria', 'Agrupa los productos: Pollo, Sánduches, Acompañantes, Bebidas y Postres.'],
    ['Producto', 'Producto individual con precio (IVA incluido) y stock de esa sucursal.'],
    ['Combo', 'Combinación de productos que se vende a un precio especial.'],
    ['ComboProducto', 'Entidad asociativa: qué productos y en qué cantidad contiene cada combo (N:M).'],
    ['Cliente', 'Persona con cédula o RUC, o el registro especial CONSUMIDOR FINAL.'],
    ['FormaPago', 'Efectivo en caja, tarjeta de crédito, tarjeta de débito y pago QR.'],
    ['Pedido', 'Cabecera de la compra: sucursal, cliente, fecha, tipo de consumo, subtotal, IVA, total y estado.'],
    ['DetallePedido', 'Cada línea del pedido: un combo o un producto adicional, con cantidad y precio unitario.'],
    ['Pago', 'Pago aplicado al pedido, con forma de pago, monto, referencia de autorización y estado.'],
    ['AuditoriaPrecio', 'Historial de cambios de precio de combos y productos (lo llenan triggers).'],
  ], [2000, 7360]),
  h2('4.2 Diagrama entidad-relación'),
  figura('diagramas/er.png', 'Diagrama entidad-relación de la base de datos de cada sucursal', 470, 640),
  h2('4.3 Relaciones y cardinalidades'),
  tabla(['Relación', 'Cardinalidad', 'Implementación'], [
    ['Sucursal registra Pedido', '1 : N', 'FK Pedido.id_sucursal'],
    ['Cliente realiza Pedido', '1 : N', 'FK Pedido.id_cliente'],
    ['Pedido contiene DetallePedido', '1 : N', 'FK DetallePedido.id_pedido (ON DELETE CASCADE)'],
    ['Combo se vende en DetallePedido', '1 : N (opcional)', 'FK DetallePedido.id_combo NULL'],
    ['Producto se vende como adicional', '1 : N (opcional)', 'FK DetallePedido.id_producto NULL'],
    ['Combo incluye Producto', 'N : M', 'Tabla ComboProducto con PK compuesta'],
    ['Categoria agrupa Producto', '1 : N', 'FK Producto.id_categoria'],
    ['Pedido se paga con Pago', '1 : N', 'FK Pago.id_pedido'],
    ['FormaPago se usa en Pago', '1 : N', 'FK Pago.id_forma_pago'],
  ], [3360, 1800, 4200]),
  h2('4.4 Reglas de integridad'),
  vin('Claves primarias y únicas: cada tabla tiene PK; los códigos de producto y combo, la identificación del cliente y el número de pedido son UNIQUE. Los códigos coinciden en las cuatro bases, lo que permite cruzarlas.'),
  vin('CHECK: precios y stock no negativos; estados válidos de pedido y pago; tipo de consumo LOCAL o LLEVAR; total = subtotal + IVA; formato de correo.'),
  vin('Línea de pedido exclusiva: un CHECK obliga a que cada línea sea un combo o un producto, nunca ambos.'),
  vin('Columna calculada persistida: DetallePedido.subtotal = cantidad × precio_unitario.'),
  vin('Índice filtrado único: solo un registro de Sucursal puede tener es_local = 1.'),
  vin('Secuencia: dbo.seq_pedido genera el número de pedido con el prefijo de la sucursal (NOR-000035), único en toda la red.'),
  h2('4.5 Objetos programables'),
  tabla(['Objeto', 'Tipo', 'Función'], [
    ['sp_RegistrarPedido', 'Procedimiento', 'Recibe el pedido en JSON y, en una transacción local, valida productos y precios, verifica y descuenta stock (también los componentes de los combos), registra o actualiza el cliente, calcula el IVA del 15 % y registra el pago.'],
    ['fn_ValidarCedula', 'Función escalar', 'Valida la cédula ecuatoriana con el algoritmo módulo 10.'],
    ['trg_Combo_AuditoriaPrecio / trg_Producto_AuditoriaPrecio', 'Triggers AFTER UPDATE', 'Registran en AuditoriaPrecio cada cambio de precio, con usuario y equipo.'],
    ['vw_PedidosResumen', 'Vista', 'Pedido con sucursal, cliente, forma de pago y estado del pago.'],
    ['vw_ComboContenido', 'Vista', 'Combos con los productos que contienen.'],
  ], [3000, 1600, 4760]));

const arquitectura = [
  new Paragraph({ heading: HeadingLevel.HEADING_1, children: [t('5. Arquitectura distribuida')] }),
  ...figura('diagramas/arquitectura.png', 'Arquitectura distribuida: cuatro sucursales en tres plataformas', 870, 360),
  p('La Sucursal Norte se ejecuta en la red local del laboratorio y es la única que puede crear Linked Servers hacia todas las demás. La Sucursal Sur, en AWS, enlaza con las dos sucursales de Azure. Centro y Oeste, en Azure SQL Database, participan como destino. Las flechas rojas son Linked Servers; la línea discontinua indica el enlace de Sur hacia Norte, que no es alcanzable porque la red local está detrás de NAT.'),
];

destino = cuerpoB;
add(new Paragraph({ heading: HeadingLevel.HEADING_2, children: [t('5.1 Componentes de cada sucursal')] }),
  vin('Frontend: aplicación web (HTML, CSS y JavaScript) con la pantalla de autoservicio (index.html) y el panel administrativo (panel.html).'),
  vin('Backend: API REST en Node.js con Express y el driver mssql. Cada sucursal ejecuta su instancia (npm run norte, centro, sur u oeste) y se conecta solo a su base con el usuario kfc_app; hacia la nube la conexión va cifrada (DB_CIFRAR=true).'),
  vin('Servidor de base de datos: SQL Server 2022 en Docker (Norte), Amazon RDS for SQL Server Express (Sur) o Azure SQL Database (Centro y Oeste), con la base KFC_Sucursal… correspondiente.'),
  h2('5.2 Estrategia de distribución de datos'),
  vin('Fragmentación horizontal: Pedido, DetallePedido, Pago y Cliente están repartidas por sucursal; cada una guarda solo lo que vendió. La unión de los cuatro fragmentos es la información completa de la empresa.'),
  vin('Catálogo replicado: Categoria, Producto, Combo, ComboProducto y FormaPago existen en las cuatro bases con los mismos códigos. Precio y stock pueden variar por local (Centro +10 %, promociones en Sur y Oeste).'),
  vin('Directorio de la red: la tabla Sucursal de cada base conoce las cuatro sucursales, su Linked Server, su base de datos y su dirección.'),
  vin('Autonomía local: la venta usa solo la base local; los Linked Servers se usan para consultas y sincronización, no para vender.'),
  vin('Transparencia de ubicación: las consultas acceden a los datos remotos con nombres de cuatro partes (servidor.base.esquema.tabla), OPENQUERY y EXEC … AT.'),
  h2('5.3 Tolerancia a fallos'),
  p('Antes de ejecutar una consulta distribuida, el Backend prueba cada Linked Server con sp_testlinkedserver (en paralelo, cada uno con un límite de 5 segundos) y guarda el resultado durante 60 segundos. La consulta se genera solo con las sucursales que responden y el panel indica cuáles se omitieron. Por ejemplo, desde la Sucursal Sur la consulta se ejecuta con Centro, Sur y Oeste y avisa que se omitió Norte. Las consultas se escriben una sola vez como plantillas en backend/src/consultas.js y se expanden para cualquier número de sucursales.'),
  h2('5.4 Nodo coordinador'),
  p('Azure SQL Database no permite crear Linked Servers salientes, por lo que las máquinas Centro y Oeste no pueden consultar directamente a las demás. Para que todas las máquinas cumplan el requisito de consultar la información de la red, su Backend delega la consulta distribuida en un nodo coordinador (la máquina Norte, configurado con COORDINADOR_URL): Norte la ejecuta con sus Linked Servers y devuelve el resultado, y el panel de Centro u Oeste lo muestra indicando que se delegó. Si el coordinador no responde, la máquina lo informa y sigue vendiendo con normalidad.'));

add(h1('6. Implementación de servidores y red'),
  h2('6.1 Sucursal Norte: servidor local en Docker'),
  p('La Sucursal Norte usa SQL Server 2022 Developer Edition sobre Linux en un contenedor Docker (kfc-norte) con el puerto 1433 publicado, la intercalación Modern_Spanish_CI_AS y un volumen persistente para los datos. La contraseña de administración se guarda fuera del repositorio (config/norte.env).'),
  ...figura('capturas/A1_docker_norte.png', 'Contenedor kfc-norte y versión de SQL Server de la Sucursal Norte'),
  h2('6.2 Sucursal Sur: Amazon RDS for SQL Server'),
  p('La Sucursal Sur usa una instancia Amazon RDS for SQL Server Express (db.t3.micro, región us-east-2) con acceso público habilitado y protegido por un grupo de seguridad. La base se cargó con los scripts 01 a 04 usando sqlcmd desde la máquina del laboratorio. Para no generar costos, la instancia se detiene cuando no se usa (AWS la reinicia automáticamente a los 7 días).'),
  ...figura('capturas/A2_aws_rds_sur.png', 'Instancia Amazon RDS kfc-sucursal-sur'),
  h2('6.3 Sucursales Centro y Oeste: Azure SQL Database'),
  p('Centro y Oeste usan Azure SQL Database con la oferta gratuita (serverless GP_S_Gen5_2, 32 GB, 100 000 segundos de vCore al mes). La opción AutoPause pausa la base al agotar el límite en lugar de cobrar, y la base se pausa sola tras 60 minutos sin uso. Por las políticas de la suscripción de estudiante, los servidores se crearon en France Central, la región permitida donde la oferta gratuita estaba disponible.'),
  ...figura('capturas/A3_azure_sql.png', 'Servidores y bases de Azure SQL Database con la oferta gratuita'),
  h2('6.4 Firewall'),
  p('En la nube no hay un firewall de Windows que configurar: cada proveedor ofrece su propio firewall, y en ambos se permite solo el puerto 1433 desde direcciones IP autorizadas.'),
  tabla(['Plataforma', 'Mecanismo', 'Regla'], [
    ['AWS (Sur)', 'Grupo de seguridad kfc-sql-sg', 'Entrada TCP 1433 solo desde la IP pública del laboratorio'],
    ['Azure (Centro y Oeste)', 'Reglas de firewall del servidor', 'Acceso desde la IP pública del laboratorio y la IP pública de la instancia RDS (para el Linked Server Sur → Azure)'],
    ['Local (Norte)', 'Puerto publicado por Docker', 'Accesible desde la Mac; no se expone a internet (red detrás de NAT)'],
  ], [2000, 2700, 4660]),
  ...figura('capturas/B1_firewall_aws.png', 'Grupo de seguridad de AWS: TCP 1433 solo desde IPs autorizadas'),
  ...figura('capturas/B2_firewall_azure.png', 'Reglas de firewall de los servidores Azure SQL'),
  h2('6.5 Seguridad de acceso'),
  tabla(['Usuario', 'Permisos', 'Uso'], [
    ['kfc_app', 'db_datareader, db_datawriter, EXECUTE sp_RegistrarPedido', 'Backend de la sucursal'],
    ['kfc_link', 'db_datareader, UPDATE en Combo y Producto, INSERT en AuditoriaPrecio', 'Acceso de las otras sucursales por Linked Server'],
  ], [1600, 4300, 3460]),
  p('En SQL Server (Norte y Sur) son logins del servidor; en Azure SQL Database son usuarios contenidos de la base (CREATE USER … WITH PASSWORD), porque el servicio no tiene logins de servidor para la aplicación. Azure exige que la contraseña no contenga partes del nombre de usuario, por lo que se usan claves sin "kfc", "app" ni "link".'),
  ...figura('capturas/C1_tablas_norte.png', 'Tablas de KFC_SucursalNorte y número de registros'));

add(h1('7. Configuración de los Linked Servers'),
  p('El script 04_linked_servers.sql de cada sucursal crea un Linked Server hacia cada una de las otras. Extracto del enlace de Norte hacia Centro (Azure):'),
  ...bloqueCodigo(`EXEC sp_addlinkedserver
     @server     = N'SUCURSAL_CENTRO', @srvproduct = N'',
     @provider   = N'MSOLEDBSQL',
     @datasrc    = N'kfc-sucursal-centro-fr.database.windows.net,1433',
     @provstr    = N'Encrypt=yes;TrustServerCertificate=no;User ID=kfc_link',
     @catalog    = N'KFC_SucursalCentro';
EXEC sp_addlinkedsrvlogin @rmtsrvname = N'SUCURSAL_CENTRO', @useself = N'FALSE',
     @locallogin = NULL, @rmtuser = N'kfc_link', @rmtpassword = N'********';
EXEC sp_addlinkedsrvlogin @rmtsrvname = N'SUCURSAL_CENTRO', @useself = N'FALSE',
     @locallogin = N'kfc_app', @rmtuser = N'kfc_link', @rmtpassword = N'********';
EXEC sp_serveroption N'SUCURSAL_CENTRO', N'rpc out', N'true';
EXEC sp_serveroption N'SUCURSAL_CENTRO', N'connect timeout', N'5';
EXEC sp_testlinkedserver N'SUCURSAL_CENTRO';`),
  tabla(['Opción', 'Valor', 'Motivo'], [
    ['provider', 'MSOLEDBSQL', 'Driver OLE DB actual de Microsoft; disponible en Docker y en RDS'],
    ['Encrypt', 'yes (nube) / no (local)', 'Azure exige cifrado; el MSOLEDBSQL 18 de RDS solo acepta yes/no'],
    ['User ID en @provstr', 'kfc_link', 'Sin él, MSOLEDBSQL falla antes de aplicar el mapeo de login (Msg 7416)'],
    ['@catalog', 'KFC_SucursalCentro / Oeste', 'Los usuarios contenidos de Azure SQL necesitan la base inicial'],
    ['Mapeos de login', 'NULL, kfc_app y el usuario actual', 'RDS no aplicaba el mapeo general; se agregan mapeos explícitos'],
    ['rpc / rpc out', 'true', 'Permiten ejecutar instrucciones remotas con EXEC … AT'],
    ['connect timeout', '5 s', 'Si una sucursal está apagada, la prueba falla rápido'],
    ['remote proc transaction promotion', 'false', 'Evita promover a MSDTC (no disponible en la nube)'],
  ], [2500, 2400, 4460]),
  ...figura('capturas/C2_linked_servers.png', 'Linked Servers de Norte (sys.servers) y sus mapeos de login'),
  ...figura('capturas/C3_test_linked.png', 'Prueba de los Linked Servers y conteo de pedidos remotos de las cuatro sucursales'),
  h2('7.1 Matriz de conectividad'),
  tabla(['Desde \\ hacia', 'Norte', 'Centro', 'Sur', 'Oeste'], [
    ['Norte (local)', '—', 'Sí', 'Sí', 'Sí'],
    ['Sur (AWS)', 'No (NAT, se omite)', 'Sí', '—', 'Sí'],
    ['Centro (Azure)', 'No', '—', 'No', 'No'],
    ['Oeste (Azure)', 'No', 'No', 'No', '—'],
  ], [2160, 1800, 1800, 1800, 1800]),
  p('Azure SQL Database no permite crear Linked Servers salientes; por eso Centro y Oeste no enlazan directamente con otras máquinas. Sus consultas distribuidas se delegan en el nodo coordinador Norte (sección 5.4), de modo que las cuatro máquinas pueden consultar la información de la red.'),
  h2('7.2 Problemas encontrados y soluciones'),
  tabla(['Problema', 'Causa', 'Solución'], [
    ['El Backend no conectaba (Login failed for kfc_app)', 'dotenv interpreta "#" como comentario y recortaba la clave', 'Clave entre comillas en el archivo .env'],
    ['Password validation failed en Azure', 'La clave contenía partes del nombre de usuario', 'Nuevas claves sin "kfc", "app" ni "link"'],
    ['Msg 7416 "no login-mapping exists"', 'MSOLEDBSQL sin User ID en la cadena de conexión', 'User ID=kfc_link en @provstr y mapeos explícitos'],
    ['Invalid value for attribute Encrypt', 'RDS trae MSOLEDBSQL 18 (Optional/Mandatory son de la versión 19)', 'Encrypt=yes / Encrypt=no'],
    ['Consultas lentas en RDS', 'db.t3.micro con 1 GB y la caché fría tras arrancar', 'Calentar la instancia antes de usarla; apagarla cuando no se usa'],
    ['Docker sin DNS tras suspender la Mac', 'El resolvedor de Docker Desktop deja de responder', 'docker restart kfc-norte'],
    ['Consultas fallaban desde Sur', 'AWS no alcanza la red local (NAT)', 'Tolerancia a fallos: se omiten las sucursales caídas'],
    ['Centro y Oeste no podían consultar a las demás', 'Azure SQL Database no admite Linked Servers salientes', 'Nodo coordinador: la consulta se delega en Norte'],
    ['El aviso de cédula inválida no aparecía', 'La validación se omitía si no había forma de pago elegida', 'Validar la cédula siempre mientras se escribe'],
  ], [2900, 3230, 3230]));

add(h1('8. Backend'),
  p('El Backend es una API REST en Node.js (Express + mssql). Cada sucursal ejecuta su propia instancia con su archivo de configuración (.env, .env.centro, .env.sur, .env.oeste) y se conecta únicamente a su base de datos.'),
  tabla(['Método y ruta', 'Descripción'], [
    ['GET /api/salud', 'Estado de la conexión con la base local'],
    ['GET /api/sucursal', 'Datos de la sucursal local y directorio de la red'],
    ['GET /api/catalogo', 'Categorías, combos con su contenido y disponibilidad, y productos adicionales'],
    ['GET /api/formas-pago', 'Formas de pago activas'],
    ['POST /api/pedidos', 'Registra un pedido con dbo.sp_RegistrarPedido'],
    ['GET /api/pedidos', 'Últimos pedidos de la sucursal'],
    ['GET /api/pedidos/:numero', 'Cabecera y detalle de un pedido (ticket)'],
    ['GET /api/red/estado', 'Prueba cada Linked Server y cuenta sus pedidos'],
    ['GET /api/distribuidas', 'Lista de las 10 consultas distribuidas'],
    ['POST /api/distribuidas/:id/ejecutar', 'Ejecuta una consulta con las sucursales disponibles (o la delega en el nodo coordinador) y devuelve columnas, filas, tiempo y sucursales omitidas'],
  ], [3400, 5960]),
  p([b('Plantillas de consultas. '), t('Las 10 consultas se escriben una vez en backend/src/consultas.js con marcadores ({CADA}, {REMOTOS}, {S1}…). Al ejecutarse se expanden con nombres de 3 partes para la base local y de 4 partes para las remotas. El mismo archivo genera los scripts 05_consultas_distribuidas.sql de cada sucursal (tools/generar-sql.js).')]),
  p([b('Manejo de errores. '), t('Los errores de negocio del procedimiento (THROW 50000–50999, como stock insuficiente o cédula inválida) se devuelven como HTTP 400 con un mensaje claro; los fallos de conexión como HTTP 503.')]));

add(h1('9. Frontend'),
  p('La pantalla de autoservicio sigue la estructura de una tienda en línea de comida rápida: cabecera con la sucursal y el carrito, menú por categorías con fotos de producto, ventana de detalle del combo, carrito lateral, facturación, pago y confirmación con ticket. Las fotos de producto provienen de kfc.com.ec y se usan exclusivamente con fines académicos.'),
  ...figura('capturas/E1_inicio.png', 'Inicio: promociones y cómo quiere ordenar el cliente'),
  ...figura('capturas/E2_menu_combos.png', 'Menú por categorías con tarjetas de producto'),
  ...figura('capturas/E3_detalle_combo.png', 'Ventana del combo: contenido, bebida y cantidad'),
  ...figura('capturas/E4_carrito.png', 'Carrito con un combo y un producto adicional'),
  ...figura('capturas/E5_pago.png', 'Datos de facturación y forma de pago', 624, 520),
  ...figura('capturas/E6_procesando.png', 'Pago con tarjeta (simulación del datáfono)'),
  ...figura('capturas/E7_confirmacion.png', 'Confirmación con número de pedido y ticket', 624, 520),
  h2('9.1 Panel de la red'),
  p('El panel (panel.html) tiene tres pestañas: estado de la red (cada sucursal en línea o sin conexión, con su tiempo de respuesta y los Linked Servers configurados), consultas distribuidas (SQL, ejecución y resultado) y pedidos de la sucursal.'),
  ...figura('capturas/E8_panel_red.png', 'Panel: estado de las cuatro sucursales y Linked Servers'),
  ...figura('capturas/E9_panel_pedidos.png', 'Panel: pedidos de la sucursal'));

add(h1('10. Consultas distribuidas'),
  p('Las diez consultas se ejecutan desde la Sucursal Norte, que alcanza a las cuatro sucursales: KFC_SucursalNorte.dbo es local, y SUCURSAL_CENTRO, SUCURSAL_SUR y SUCURSAL_OESTE son remotas. Cada captura muestra el SQL ejecutado, el tiempo y el resultado. Los scripts completos están en database/sucursal_*/05_consultas_distribuidas.sql.'));
consultas.forEach((c) => {
  add(h2(`10.${c.id} ${c.titulo}`),
    p([b('Técnica: '), t(c.tecnica)]),
    p(c.descripcion),
    ...figura(`capturas/D_consulta${String(c.id).padStart(2, '0')}.png`, `Consulta ${c.id}: ${c.titulo}`, 560, 600));
});

add(h1('11. Integración y pruebas'),
  tabla(['#', 'Caso de prueba', 'Resultado esperado', 'Resultado'], [
    ['1', 'Compra de un combo y un adicional con tarjeta como consumidor final (Norte)', 'Pedido PAGADO, pago APROBADO, ticket', 'OK · NOR-000035 (Figura 17)'],
    ['2', 'Compra pagando en efectivo en caja', 'Pedido y pago quedan PENDIENTE', 'OK · NOR-000083'],
    ['3', 'Factura con cédula inválida', 'La pantalla y el Backend rechazan la cédula', 'OK · HTTP 400'],
    ['4', 'Pedido mayor al stock disponible', 'Error «Stock insuficiente» y rollback', 'OK · stock sin cambios'],
    ['5', 'Pedido en el kiosko de Sur (AWS)', 'Se guarda en RDS y aparece en la consulta 1 desde Norte', 'OK · SUR-000023'],
    ['6', 'Panel de Sur con Norte inalcanzable', 'La consulta se ejecuta con Centro, Sur y Oeste y avisa la omisión', 'OK'],
    ['7', 'Las 10 consultas con las cuatro sucursales en línea', 'Devuelven datos de las cuatro sucursales', 'OK · 4–9 s por consulta'],
    ['8', 'Consulta 10 (sincronizar precio)', 'El precio de C001 queda igual en las cuatro bases', 'OK (Figura de la consulta 10)'],
    ['9', 'Bases de Azure en pausa', 'Se reanudan con la primera conexión (~1 min)', 'OK'],
    ['10', 'Infraestructura apagada (costo)', 'RDS detenida, Docker apagado, Azure en pausa', 'OK · costo USD 0'],
    ['11', 'Consulta distribuida desde la máquina Centro (Azure)', 'Se delega en el coordinador Norte y muestra datos de las 4 máquinas', 'OK'],
  ], [500, 3500, 3100, 2260]),
  h2('11.1 Evidencias de las pruebas'),
  ...figura('capturas/F1_pago_efectivo.png', 'Prueba 2: pedido pagado en efectivo en caja', 624, 520),
  ...figura('capturas/F1b_pago_efectivo_bd.png', 'Prueba 2: el pedido y el pago quedan PENDIENTE en la base'),
  ...figura('capturas/F2_cedula_invalida.png', 'Prueba 3: la pantalla rechaza la cédula inválida y bloquea el pago', 624, 520),
  ...figura('capturas/F2b_cedula_invalida_api.png', 'Prueba 3: el Backend también rechaza la cédula (HTTP 400)'),
  ...figura('capturas/F3_stock_insuficiente.png', 'Prueba 4: pedido mayor al stock, error y ROLLBACK (stock y pedidos sin cambios)'),
  ...figura('capturas/G1_coordinador_centro.png', 'Prueba 11: la máquina Centro (Azure) consulta la red a través del nodo coordinador Norte', 560, 600));

add(h1('12. Conclusiones y recomendaciones'), h2('12.1 Conclusiones'),
  vin('Fragmentar horizontalmente los pedidos por sucursal y replicar el catálogo permite que cada sucursal venda sola y que, aun así, la empresa obtenga información global con consultas distribuidas.'),
  vin('Los Linked Servers dan transparencia de ubicación incluso entre plataformas distintas: una misma consulta T-SQL combina una base local en Docker, una en AWS RDS y dos en Azure SQL Database.'),
  vin('Los servicios gestionados imponen restricciones que afectan el diseño: Azure SQL Database no admite Linked Servers salientes y RDS trae una versión concreta del driver y no permite administración completa. Por eso la sucursal local actúa como nodo central de consulta.'),
  vin('La tolerancia a fallos (omitir sucursales caídas e informarlo) convierte un error total en un resultado parcial útil, un comportamiento esperable en un sistema distribuido real.'),
  vin('OPENQUERY reduce el tráfico de red porque la agregación se hace en el servidor remoto; EXEC … AT permite escribir en servidores remotos para sincronizar precios, registrado por los triggers de auditoría.'),
  vin('La seguridad de red en la nube (grupos de seguridad y firewalls por IP), el cifrado de las conexiones y los usuarios de mínimo privilegio son tan importantes como el modelo de datos.'),
  h2('12.2 Recomendaciones'),
  vin('Usar una VPN o un túnel seguro entre la red local y la nube para que todas las sucursales puedan consultarse entre sí.'),
  vin('Usar Azure SQL Managed Instance o máquinas virtuales con SQL Server si se necesitan Linked Servers salientes desde Azure.'),
  vin('Sincronizar el catálogo con replicación o un proceso programado, en lugar de actualizaciones manuales.'),
  vin('Guardar las credenciales en un gestor de secretos (AWS Secrets Manager / Azure Key Vault) y no en archivos de configuración.'),
  vin('Configurar alertas de presupuesto y el apagado automático de los recursos de nube para controlar costos.'),
  vin('Integrar una pasarela de pagos real y la facturación electrónica del SRI.'));

add(h1('13. Referencias'),
  vin('Microsoft. (2024). Linked servers (Database Engine). https://learn.microsoft.com/sql/relational-databases/linked-servers/linked-servers-database-engine'),
  vin('Microsoft. (2024). sp_addlinkedserver (Transact-SQL). https://learn.microsoft.com/sql/relational-databases/system-stored-procedures/sp-addlinkedserver-transact-sql'),
  vin('Microsoft. (2024). OPENQUERY (Transact-SQL). https://learn.microsoft.com/sql/t-sql/functions/openquery-transact-sql'),
  vin('Microsoft. (2024). Azure SQL Database free offer. https://learn.microsoft.com/azure/azure-sql/database/free-offer'),
  vin('Amazon Web Services. (2024). Implement linked servers with Amazon RDS for Microsoft SQL Server. https://aws.amazon.com/blogs/database/implement-linked-servers-with-amazon-rds-for-microsoft-sql-server'),
  vin('Amazon Web Services. Amazon RDS for Microsoft SQL Server – User Guide. https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/CHAP_SQLServer.html'),
  vin('Özsu, M. T., y Valduriez, P. (2020). Principles of Distributed Database Systems (4.ª ed.). Springer.'),
  vin('Elmasri, R., y Navathe, S. (2016). Fundamentals of Database Systems (7.ª ed.). Pearson.'),
  vin('OpenJS Foundation. Express. https://expressjs.com'),
  vin('node-mssql. Microsoft SQL Server client for Node.js. https://www.npmjs.com/package/mssql'));

add(h1('Anexo A. Estructura del repositorio'),
  ...bloqueCodigo(`Proyecto/
├── backend/            API REST (Node.js + Express + mssql) · .env por sucursal
├── frontend/           index.html (autoservicio), panel.html (red y consultas), img/productos
├── database/
│   ├── sucursal_norte/  01 esquema · 02 datos · 03 logins · 04 linked servers · 05 consultas
│   ├── sucursal_centro/ (Azure SQL: usuarios contenidos, solo destino)
│   ├── sucursal_sur/    (AWS RDS)
│   ├── sucursal_oeste/  (Azure SQL)
│   └── actualizar_directorio_sucursales.sql
├── config/             norte.env (no se sube), scripts de red
├── tools/              generar-sql.js · capturas/ (Playwright) · informe/
└── docs/               informe, diagramas, capturas y guías`),
  p([t('Repositorio: '), t('https://github.com/GabrielManosalvas/kfc-autoservicio-distribuido (privado)')]));

// ---------------------------------------------------------------- documento
const pie = new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [
  t('Sistema distribuido de autoservicio KFC · ', { size: 16, color: '888888' }),
  new TextRun({ children: [PageNumber.CURRENT], font: FUENTE, size: 16, color: '888888' })] })] });
const pagina = { size: { width: 12240, height: 15840 }, margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 } };

const doc = new Document({
  creator: 'Gabriel Alexander Manosalvas Clavijo',
  title: 'Informe técnico · Sistema distribuido de autoservicio KFC',
  styles: {
    default: { document: { run: { font: FUENTE, size: 22 } } },
    paragraphStyles: [
      { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { font: FUENTE, size: 32, bold: true, color: ROJO }, paragraph: { spacing: { before: 240, after: 160 }, keepNext: true, outlineLevel: 0 } },
      { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { font: FUENTE, size: 26, bold: true, color: '1B1B1B' }, paragraph: { spacing: { before: 240, after: 120 }, keepNext: true, outlineLevel: 1 } },
    ],
  },
  numbering: { config: [{ reference: 'vinetas', levels: [
    { level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 270 } } } },
    { level: 1, format: LevelFormat.BULLET, text: '◦', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 1080, hanging: 270 } } } }] }] },
  sections: [
    { properties: { page: pagina }, footers: { default: pie }, children: [...portada, ...indice, ...cuerpoA] },
    { properties: { type: SectionType.NEXT_PAGE, page: { ...pagina, size: { ...pagina.size, orientation: PageOrientation.LANDSCAPE } } },
      footers: { default: pie }, children: arquitectura },
    { properties: { type: SectionType.NEXT_PAGE, page: pagina }, footers: { default: pie }, children: cuerpoB },
  ],
});

const salida = path.join(DOCS, 'Informe_Tecnico_KFC.docx');
Packer.toBuffer(doc).then((buf) => {
  fs.writeFileSync(salida, buf);
  console.log('Informe generado:', path.relative(RAIZ, salida), `(${numFigura} figuras)`);
});
