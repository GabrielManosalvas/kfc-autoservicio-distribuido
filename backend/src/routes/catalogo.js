const express = require('express');
const { obtenerPool } = require('../db');

const router = express.Router();

// Datos de esta sucursal y del resto de la red (tabla Sucursal local)
router.get('/sucursal', async (req, res, next) => {
  try {
    const pool = await obtenerPool();
    const r = await pool.request().query(`
      SELECT id_sucursal, codigo, nombre, ubicacion, ciudad, servidor, base_datos, ip_servidor, es_local, estado,
             @@SERVERNAME AS instancia_sql
      FROM dbo.Sucursal ORDER BY id_sucursal;`);
    res.json({
      local: r.recordset.find((s) => s.es_local) || null,
      red: r.recordset,
    });
  } catch (e) { next(e); }
});

// Catálogo completo para la pantalla del kiosko
router.get('/catalogo', async (req, res, next) => {
  try {
    const pool = await obtenerPool();
    const r = await pool.request().query(`
      SELECT id_categoria, nombre, descripcion, orden FROM dbo.Categoria ORDER BY orden;

      SELECT c.id_combo, c.codigo, c.nombre, c.descripcion, c.precio,
             CASE WHEN EXISTS (SELECT 1 FROM dbo.ComboProducto cp
                               JOIN dbo.Producto p ON p.id_producto = cp.id_producto
                               WHERE cp.id_combo = c.id_combo AND (p.stock < cp.cantidad OR p.activo = 0))
                  THEN CAST(0 AS BIT) ELSE CAST(1 AS BIT) END AS disponible
      FROM dbo.Combo c WHERE c.activo = 1 ORDER BY c.codigo;

      SELECT codigo_combo, codigo_producto, producto, cantidad FROM dbo.vw_ComboContenido;

      SELECT p.id_producto, p.codigo, p.nombre, p.descripcion, p.precio, p.stock,
             p.id_categoria, cat.nombre AS categoria
      FROM dbo.Producto p JOIN dbo.Categoria cat ON cat.id_categoria = p.id_categoria
      WHERE p.activo = 1 AND p.es_adicional = 1
      ORDER BY cat.orden, p.nombre;`);

    const [categorias, combos, contenido, productos] = r.recordsets;
    res.json({
      categorias,
      combos: combos.map((c) => ({
        ...c,
        contenido: contenido
          .filter((x) => x.codigo_combo === c.codigo)
          .map((x) => ({ codigo: x.codigo_producto, producto: x.producto, cantidad: x.cantidad })),
      })),
      productos: productos.map((p) => ({ ...p, disponible: p.stock > 0 })),
    });
  } catch (e) { next(e); }
});

router.get('/formas-pago', async (req, res, next) => {
  try {
    const pool = await obtenerPool();
    const r = await pool.request().query(
      'SELECT id_forma_pago, nombre, requiere_referencia, paga_en_caja FROM dbo.FormaPago WHERE activo = 1 ORDER BY id_forma_pago;');
    res.json(r.recordset);
  } catch (e) { next(e); }
});

module.exports = router;
