/**
 * Las 10 consultas distribuidas del sistema.
 *
 * Cada consulta se escribe UNA sola vez como plantilla y se expande según la
 * sucursal desde la que se ejecuta. Este mismo archivo lo usan:
 *   - el Backend (panel de consultas distribuidas), y
 *   - tools/generar-sql.js, que produce los scripts 05_consultas_distribuidas.sql.
 *
 * Marcadores de la plantilla:
 *   {L}                 -> base de datos local (KFC_SucursalNorte.dbo)
 *   {S1} {S2} ...       -> tabla en cada sucursal: local por 3 partes o remota por
 *                          4 partes con el Linked Server (SUCURSAL_CENTRO.KFC_SucursalCentro.dbo)
 *   {CADA}...{/CADA}    -> el bloque se repite para cada sucursal unido con UNION ALL;
 *                          dentro: {S} (prefijo) y {ETIQUETA} ('Norte', 'Centro'...)
 *   {REMOTOS}...{/REMOTOS}       -> se repite para cada sucursal remota (una línea tras otra)
 *   {REMOTOS_UNION}...{/REMOTOS_UNION} -> ídem, unido con UNION ALL
 *                          dentro: {RS} (Linked Server) y {RDB} (base de datos remota)
 */

// 1 = Norte (local), 2 = Centro (Azure), 3 = Sur (AWS), 4 = Oeste (Azure)
const SUCURSALES = {
  1: { servidor: 'SUCURSAL_NORTE', base: 'KFC_SucursalNorte', codigo: 'NOR', etiqueta: 'Norte' },
  2: { servidor: 'SUCURSAL_CENTRO', base: 'KFC_SucursalCentro', codigo: 'CEN', etiqueta: 'Centro' },
  3: { servidor: 'SUCURSAL_SUR', base: 'KFC_SucursalSur', codigo: 'SUR', etiqueta: 'Sur' },
  4: { servidor: 'SUCURSAL_OESTE', base: 'KFC_SucursalOeste', codigo: 'OES', etiqueta: 'Oeste' },
};
const IDS = Object.keys(SUCURSALES).map(Number);

const servidor = (n) => SUCURSALES[n].servidor;   // nombre del Linked Server
const baseDatos = (n) => SUCURSALES[n].base;      // nombre de la base de datos
const etiqueta = (n) => SUCURSALES[n].etiqueta;
const columna = (n) => etiqueta(n).toLowerCase(); // sufijo de columnas: stock_norte...

/** Prefijo para referenciar una tabla de la sucursal n vista desde la sucursal local. */
function prefijo(n, local) {
  return n === local
    ? `${baseDatos(n)}.dbo`                        // nombre de 3 partes (local)
    : `${servidor(n)}.${baseDatos(n)}.dbo`;        // nombre de 4 partes (Linked Server)
}

/** Repite un bloque {MARCA}...{/MARCA} por cada elemento, unido con UNION ALL o con saltos de línea. */
function repetir(sql, marca, lista, rellenar, unirConUnion) {
  const re = new RegExp(`([ \\t]*)\\{${marca}\\}\\n([\\s\\S]*?)\\n[ \\t]*\\{\\/${marca}\\}`, 'g');
  return sql.replace(re, (_, sangria, cuerpo) =>
    lista.map((n) => rellenar(cuerpo, n)).join(unirConUnion ? `\n${sangria}UNION ALL\n` : '\n'));
}

/**
 * Expande la plantilla para la sucursal local. `ids` permite limitar la consulta a las
 * sucursales disponibles (tolerancia a fallos: se omiten las que no responden).
 */
function expandir(sql, local, ids = IDS) {
  if (typeof sql === 'function') sql = sql(ids);
  const remotos = ids.filter((k) => k !== local);
  const remoto = (cuerpo, n) => cuerpo.replace(/\{RS\}/g, servidor(n)).replace(/\{RDB\}/g, baseDatos(n));
  let s = repetir(sql, 'CADA', ids, (cuerpo, n) => cuerpo.replace(/\{S\}/g, `{S${n}}`).replace(/\{ETIQUETA\}/g, etiqueta(n)), true);
  s = repetir(s, 'REMOTOS_UNION', remotos, remoto, true);
  s = repetir(s, 'REMOTOS', remotos, remoto, false);
  return s
    .replace(/\{L\}/g, prefijo(local, local))
    .replace(/\{S(\d+)\}/g, (_, n) => prefijo(Number(n), local));
}

// Columnas por sucursal para las consultas 6 y 7: se generan según las sucursales incluidas
const listaCols = (ids, fn, sep = ',\n       ') => ids.map(fn).join(sep);

const consultas = [
  {
    id: 1,
    titulo: 'Consolidado de pedidos de todas las sucursales',
    descripcion:
      'Une con UNION ALL los pedidos almacenados en todos los servidores para obtener una vista única de todas las ventas de la red de sucursales.',
    tecnica: 'UNION ALL con nombres de 4 partes',
    sql: `{CADA}
SELECT s.nombre AS sucursal, p.numero_pedido, p.fecha, p.tipo_consumo, p.total, p.estado
FROM {S}.Pedido p JOIN {S}.Sucursal s ON s.id_sucursal = p.id_sucursal
{/CADA}
ORDER BY fecha DESC;`,
  },
  {
    id: 2,
    titulo: 'Ventas totales y ticket promedio por sucursal',
    descripcion:
      'Agrupa los pedidos no anulados de todos los servidores y calcula el número de pedidos, las ventas y el ticket promedio de cada sucursal.',
    tecnica: 'CTE + UNION ALL + GROUP BY',
    sql: `WITH ventas AS (
    {CADA}
    SELECT id_sucursal, total FROM {S}.Pedido WHERE estado <> 'ANULADO'
    {/CADA}
)
SELECT s.nombre AS sucursal, s.ubicacion,
       COUNT(*)                        AS pedidos,
       SUM(v.total)                    AS ventas_usd,
       CAST(AVG(v.total) AS DECIMAL(10,2)) AS ticket_promedio
FROM ventas v
JOIN {L}.Sucursal s ON s.id_sucursal = v.id_sucursal
GROUP BY s.nombre, s.ubicacion
ORDER BY ventas_usd DESC;`,
  },
  {
    id: 3,
    titulo: 'Top 5 de combos más vendidos en todas las sucursales',
    descripcion:
      'Combina el detalle de pedidos de todos los servidores con su catálogo de combos y obtiene los cinco combos con más unidades vendidas.',
    tecnica: 'JOIN remoto + agregación global',
    sql: `WITH detalle AS (
    {CADA}
    SELECT c.codigo, c.nombre, d.cantidad, d.subtotal
    FROM {S}.DetallePedido d
    JOIN {S}.Combo c ON c.id_combo = d.id_combo
    JOIN {S}.Pedido p ON p.id_pedido = d.id_pedido
    WHERE d.tipo_item = 'COMBO' AND p.estado <> 'ANULADO'
    {/CADA}
)
SELECT TOP (5) codigo, MAX(nombre) AS combo,
       SUM(cantidad) AS unidades_vendidas,
       SUM(subtotal) AS ingresos_usd
FROM detalle
GROUP BY codigo
ORDER BY unidades_vendidas DESC, ingresos_usd DESC;`,
  },
  {
    id: 4,
    titulo: 'Recaudación por forma de pago y sucursal',
    descripcion:
      'Muestra cuánto se cobró con cada forma de pago en cada sucursal y su participación porcentual sobre el total de la red.',
    tecnica: 'UNION ALL + función de ventana SUM() OVER()',
    sql: `WITH pagos AS (
    {CADA}
    SELECT s.nombre AS sucursal, f.nombre AS forma_pago, pg.monto
    FROM {S}.Pago pg
    JOIN {S}.FormaPago f ON f.id_forma_pago = pg.id_forma_pago
    JOIN {S}.Pedido p ON p.id_pedido = pg.id_pedido
    JOIN {S}.Sucursal s ON s.id_sucursal = p.id_sucursal
    WHERE pg.estado IN ('APROBADO', 'PENDIENTE')
    {/CADA}
)
SELECT forma_pago, sucursal,
       COUNT(*)   AS transacciones,
       SUM(monto) AS monto_usd,
       CAST(100.0 * SUM(monto) / SUM(SUM(monto)) OVER () AS DECIMAL(5,2)) AS porcentaje_red
FROM pagos
GROUP BY forma_pago, sucursal
ORDER BY forma_pago, sucursal;`,
  },
  {
    id: 5,
    titulo: 'Productos adicionales más pedidos en la red',
    descripcion:
      'Identifica los productos que los clientes agregan por separado (fuera de un combo) sumando las ventas de todas las sucursales.',
    tecnica: 'JOIN distribuido + TOP',
    sql: `WITH adicionales AS (
    {CADA}
    SELECT pr.codigo, pr.nombre, d.cantidad, d.subtotal
    FROM {S}.DetallePedido d JOIN {S}.Producto pr ON pr.id_producto = d.id_producto
    WHERE d.tipo_item = 'PRODUCTO'
    {/CADA}
)
SELECT TOP (10) codigo, MAX(nombre) AS producto,
       SUM(cantidad) AS unidades,
       SUM(subtotal) AS ingresos_usd
FROM adicionales
GROUP BY codigo
ORDER BY unidades DESC;`,
  },
  {
    id: 6,
    titulo: 'Inventario comparativo entre sucursales (alerta de stock)',
    descripcion:
      'Cruza el catálogo de productos de todos los servidores por su código y muestra el stock de cada sucursal, marcando los productos con menos de 25 unidades en alguna de ellas.',
    tecnica: 'JOIN entre tablas de servidores distintos',
    sql: ([PRIMERA, ...OTRAS] = IDS) => `SELECT p${PRIMERA}.codigo, p${PRIMERA}.nombre,
       ${listaCols([PRIMERA, ...OTRAS], (n) => `p${n}.stock AS stock_${columna(n)}`)},
       ${listaCols([PRIMERA, ...OTRAS], (n) => `p${n}.stock`, ' + ')} AS stock_total,
       CASE WHEN ${listaCols([PRIMERA, ...OTRAS], (n) => `p${n}.stock < 25`, ' OR ')}
            THEN 'REPONER' ELSE 'OK' END AS alerta
FROM {S${PRIMERA}}.Producto p${PRIMERA}
${OTRAS.map((n) => `JOIN {S${n}}.Producto p${n} ON p${n}.codigo = p${PRIMERA}.codigo`).join('\n')}
ORDER BY alerta DESC, stock_total ASC;`,
  },
  {
    id: 7,
    titulo: 'Diferencias de precios de combos entre sucursales',
    descripcion:
      'Compara el precio de cada combo en todas las sucursales y lista solo aquellos cuyo precio no coincide en todas ellas.',
    tecnica: 'JOIN distribuido + filtro de inconsistencias',
    sql: ([PRIMERA, ...OTRAS] = IDS) => {
      const ids = [PRIMERA, ...OTRAS];
      const rango = `(SELECT MAX(v) - MIN(v) FROM (VALUES ${listaCols(ids, (n) => `(c${n}.precio)`, ', ')}) AS t(v))`;
      return `SELECT c${PRIMERA}.codigo, c${PRIMERA}.nombre,
       ${listaCols(ids, (n) => `c${n}.precio AS precio_${columna(n)}`)},
       ${rango} AS diferencia_max
FROM {S${PRIMERA}}.Combo c${PRIMERA}
${OTRAS.map((n) => `JOIN {S${n}}.Combo c${n} ON c${n}.codigo = c${PRIMERA}.codigo`).join('\n')}
WHERE ${rango} > 0
ORDER BY diferencia_max DESC;`;
    },
  },
  {
    id: 8,
    titulo: 'Clientes que compraron en más de una sucursal',
    descripcion:
      'Busca por número de identificación a los clientes registrados que han hecho pedidos en dos o más sucursales de la red.',
    tecnica: 'UNION ALL + GROUP BY + HAVING + STRING_AGG',
    sql: `WITH visitas AS (
    {CADA}
    SELECT DISTINCT cl.identificacion, cl.nombres, p.id_sucursal
    FROM {S}.Pedido p JOIN {S}.Cliente cl ON cl.id_cliente = p.id_cliente
    WHERE cl.tipo_identificacion <> 'CONSUMIDOR_FINAL'
    {/CADA}
)
SELECT v.identificacion, MAX(v.nombres) AS cliente,
       COUNT(DISTINCT v.id_sucursal) AS sucursales_visitadas,
       STRING_AGG(s.nombre, ', ') WITHIN GROUP (ORDER BY s.nombre) AS sucursales
FROM visitas v
JOIN {L}.Sucursal s ON s.id_sucursal = v.id_sucursal
GROUP BY v.identificacion
HAVING COUNT(DISTINCT v.id_sucursal) > 1
ORDER BY sucursales_visitadas DESC, cliente;`,
  },
  {
    id: 9,
    titulo: 'Horas pico de la red con OPENQUERY',
    descripcion:
      'Envía la agregación por hora a cada servidor remoto con OPENQUERY (la consulta se ejecuta en el servidor remoto y solo viaja el resultado) y la combina con la del servidor local.',
    tecnica: 'OPENQUERY (consulta de paso a través)',
    sql: `WITH por_hora AS (
    SELECT DATEPART(HOUR, fecha) AS hora, COUNT(*) AS pedidos, SUM(total) AS ventas
    FROM {L}.Pedido WHERE estado <> 'ANULADO'
    GROUP BY DATEPART(HOUR, fecha)
    UNION ALL
    {REMOTOS_UNION}
    SELECT hora, pedidos, ventas FROM OPENQUERY({RS},
        'SELECT DATEPART(HOUR, fecha) AS hora, COUNT(*) AS pedidos, SUM(total) AS ventas
         FROM {RDB}.dbo.Pedido WHERE estado <> ''ANULADO''
         GROUP BY DATEPART(HOUR, fecha)')
    {/REMOTOS_UNION}
)
SELECT RIGHT('0' + CAST(hora AS VARCHAR(2)), 2) + ':00' AS franja_horaria,
       SUM(pedidos) AS pedidos,
       SUM(ventas)  AS ventas_usd
FROM por_hora
GROUP BY hora
ORDER BY pedidos DESC, hora;`,
  },
  {
    id: 10,
    titulo: 'Sincronización distribuida de precios (EXEC ... AT)',
    descripcion:
      'Toma el precio oficial del combo C001 en el servidor local y lo actualiza en los servidores remotos ejecutando el UPDATE directamente en cada uno con EXEC ... AT. El trigger de auditoría de cada servidor remoto registra el cambio. Al final se verifica el resultado leyendo todos los servidores.',
    tecnica: 'Escritura remota con EXEC (...) AT (RPC OUT)',
    sql: `DECLARE @codigo VARCHAR(10) = 'C001';
DECLARE @precio DECIMAL(10,2) = (SELECT precio FROM {L}.Combo WHERE codigo = @codigo);

{REMOTOS}
EXEC ('UPDATE {RDB}.dbo.Combo SET precio = ? WHERE codigo = ? AND precio <> ?', @precio, @codigo, @precio) AT {RS};
{/REMOTOS}

{CADA}
SELECT '{ETIQUETA}' AS sucursal, codigo, nombre, precio FROM {S}.Combo WHERE codigo = @codigo
{/CADA};`,
  },
];

module.exports = { consultas, expandir, servidor, baseDatos, prefijo, etiqueta, SUCURSALES, IDS };
