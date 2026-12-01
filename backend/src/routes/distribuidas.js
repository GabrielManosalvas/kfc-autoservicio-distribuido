const express = require('express');
const { sql, obtenerPool } = require('../db');
const { consultas, expandir, servidor, etiqueta, IDS } = require('../consultas');

const router = express.Router();
const SUCURSAL_ID = Number(process.env.SUCURSAL_ID || 1);
// Backend del nodo coordinador (p. ej. http://localhost:3000, Norte). Lo usan las máquinas
// sin Linked Servers salientes (Azure SQL Database) para consultar a las demás.
const COORDINADOR_URL = (process.env.COORDINADOR_URL || '').replace(/\/+$/, '');

/**
 * Tolerancia a fallos: antes de una consulta distribuida se prueba cada Linked Server
 * con sp_testlinkedserver (en paralelo, cada uno corta a los 5 s por su "connect timeout").
 * Las sucursales que no responden se omiten y se informa cuáles fueron.
 * El resultado se guarda 60 s para no repetir la prueba en cada clic.
 */
const CACHE_MS = 60 * 1000;
let cache = { hasta: 0, disponibles: null, caidas: [] };

async function sucursalesDisponibles(pool) {
  if (Date.now() < cache.hasta) return cache;
  const remotos = IDS.filter((n) => n !== SUCURSAL_ID);
  const pruebas = await Promise.all(remotos.map(async (n) => {
    try {
      await pool.request().input('servername', sql.NVarChar(128), servidor(n)).execute('sp_testlinkedserver');
      return { n, ok: true };
    } catch (e) {
      return { n, ok: false, motivo: String(e.message || '').replace(/\s+/g, ' ').slice(0, 160) };
    }
  }));
  cache = {
    hasta: Date.now() + CACHE_MS,
    disponibles: [SUCURSAL_ID, ...pruebas.filter((p) => p.ok).map((p) => p.n)].sort((a, b) => a - b),
    caidas: pruebas.filter((p) => !p.ok).map((p) => ({ sucursal: etiqueta(p.n), servidor: servidor(p.n), motivo: p.motivo })),
  };
  return cache;
}

// Lista de las 10 consultas con el SQL tal como se ejecuta desde esta sucursal (todas las sucursales)
router.get('/distribuidas', (req, res) => {
  res.json(consultas.map((c) => ({
    id: c.id, titulo: c.titulo, descripcion: c.descripcion, tecnica: c.tecnica,
    sql: expandir(c.sql, SUCURSAL_ID),
  })));
});

// Ejecuta una consulta distribuida con las sucursales que responden y devuelve columnas, filas y tiempo
router.post('/distribuidas/:id/ejecutar', async (req, res, next) => {
  const c = consultas.find((x) => x.id === Number(req.params.id));
  if (!c) return res.status(404).json({ error: 'Consulta no encontrada.' });
  try {
    const pool = await obtenerPool();
    const red = await sucursalesDisponibles(pool);
    if (red.disponibles.length < 2) {
      // Nodo coordinador: esta máquina no puede crear Linked Servers (Azure SQL Database),
      // así que delega la consulta en el nodo que sí alcanza a las demás (COORDINADOR_URL).
      if (COORDINADOR_URL) {
        try {
          const r = await fetch(`${COORDINADOR_URL}/api/distribuidas/${c.id}/ejecutar`, { method: 'POST', signal: AbortSignal.timeout(150000) });
          const datos = await r.json();
          if (!r.ok) return res.status(r.status).json(datos);
          return res.json({ ...datos, via: datos.sucursal_coordinadora || 'coordinador', delegada: true });
        } catch (e) {
          return res.status(503).json({ error: `El nodo coordinador (${COORDINADOR_URL}) no respondió: ${e.message}`, omitidas: red.caidas });
        }
      }
      return res.status(503).json({
        error: 'Desde esta sucursal no se alcanza ninguna otra (Linked Servers no disponibles). '
          + 'Ejecute las consultas distribuidas desde la sucursal Norte.',
        omitidas: red.caidas,
      });
    }
    const texto = expandir(c.sql, SUCURSAL_ID, red.disponibles);
    const inicio = Date.now();
    const r = await pool.request().query(texto);
    const ms = Date.now() - inicio;

    // Si el lote devuelve varios resultados se muestra el último (consulta 10)
    const conjuntos = r.recordsets.filter((x) => x && x.columns);
    const rs = conjuntos[conjuntos.length - 1] || [];
    const columnas = rs.columns
      ? Object.values(rs.columns).sort((a, b) => a.index - b.index).map((col) => col.name)
      : [];
    res.json({
      id: c.id, titulo: c.titulo, ms, total_filas: rs.length, columnas, filas: rs, sql: texto, ejecutado: new Date(),
      incluidas: red.disponibles.map(etiqueta), omitidas: red.caidas, sucursal_coordinadora: etiqueta(SUCURSAL_ID),
    });
  } catch (e) {
    cache.hasta = 0; // ante un fallo, volver a probar la red en la próxima consulta
    next(e);
  }
});

module.exports = router;
