const express = require('express');
const { sql, obtenerPool } = require('../db');

const router = express.Router();

/**
 * Estado de la red distribuida: prueba cada Linked Server con
 * sp_testlinkedserver y, si responde, cuenta sus pedidos (consulta remota).
 */
router.get('/red/estado', async (req, res, next) => {
  try {
    const pool = await obtenerPool();
    const sucursales = (await pool.request().query(
      'SELECT id_sucursal, codigo, nombre, ubicacion, ciudad, servidor, base_datos, ip_servidor, es_local FROM dbo.Sucursal ORDER BY id_sucursal;'
    )).recordset;

    const resultados = await Promise.all(sucursales.map(async (k) => {
      const inicio = Date.now();
      try {
        let pedidos;
        if (k.es_local) {
          pedidos = (await pool.request().query('SELECT COUNT(*) AS n FROM dbo.Pedido;')).recordset[0].n;
        } else {
          await pool.request().input('servername', sql.NVarChar(128), k.servidor).execute('sp_testlinkedserver');
          // Nombre de 4 partes construido desde la tabla Sucursal (valores controlados por el sistema)
          const ident = /^[A-Za-z0-9_]+$/;
          if (!ident.test(k.servidor) || !ident.test(k.base_datos)) throw new Error('Nombre de servidor no válido');
          pedidos = (await pool.request().query(
            `SELECT COUNT(*) AS n FROM ${k.servidor}.${k.base_datos}.dbo.Pedido;`)).recordset[0].n;
        }
        return { ...k, en_linea: true, latencia_ms: Date.now() - inicio, pedidos };
      } catch (e) {
        return { ...k, en_linea: false, latencia_ms: Date.now() - inicio, error: limpiar(e.message) };
      }
    }));

    const linked = (await pool.request().query(`
      SELECT name AS linked_server, data_source, provider, is_rpc_out_enabled, is_data_access_enabled
      FROM sys.servers WHERE is_linked = 1 ORDER BY name;`)).recordset;

    res.json({ sucursales: resultados, linked_servers: linked, fecha: new Date() });
  } catch (e) { next(e); }
});

function limpiar(msg) {
  return String(msg || '').replace(/\s+/g, ' ').slice(0, 300);
}

module.exports = router;
