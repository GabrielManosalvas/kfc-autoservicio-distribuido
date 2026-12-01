// Archivo de configuración: .env por defecto, u otro con --env=.env.sur (npm run sur)
const argEnv = process.argv.find((a) => a.startsWith('--env='));
require('dotenv').config({ path: require('path').join(__dirname, '..', argEnv ? argEnv.slice(6) : '.env') });

const path = require('path');
const express = require('express');
const cors = require('cors');

const { obtenerPool, config } = require('./db');

const app = express();
const PUERTO = Number(process.env.PUERTO || 3000);
const SUCURSAL_ID = Number(process.env.SUCURSAL_ID || 1);
const { SUCURSALES } = require('./consultas');

app.use(cors());
app.use(express.json({ limit: '100kb' }));

// Registro simple de peticiones
app.use((req, res, next) => {
  const t = Date.now();
  res.on('finish', () => {
    if (req.path.startsWith('/api')) console.log(`${req.method} ${req.originalUrl} -> ${res.statusCode} (${Date.now() - t} ms)`);
  });
  next();
});

// API
app.get('/api/salud', async (req, res) => {
  try {
    const pool = await obtenerPool();
    const r = await pool.request().query('SELECT @@SERVERNAME AS servidor, DB_NAME() AS base, SYSDATETIME() AS hora;');
    res.json({ ok: true, sucursal: SUCURSAL_ID, ...r.recordset[0] });
  } catch (e) {
    res.status(503).json({ ok: false, sucursal: SUCURSAL_ID, error: e.message });
  }
});
app.use('/api', require('./routes/catalogo'));
app.use('/api', require('./routes/pedidos'));
app.use('/api', require('./routes/red'));
app.use('/api', require('./routes/distribuidas'));

// Frontend (pantalla de autoservicio en / y panel administrativo en /panel.html)
app.use(express.static(path.join(__dirname, '..', '..', 'frontend')));

app.use('/api', (req, res) => res.status(404).json({ error: 'Ruta no encontrada.' }));

// Manejo de errores: los THROW 50000-50999 del procedimiento son errores del usuario
app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
  const numero = err && (err.number || (err.originalError && err.originalError.info && err.originalError.info.number));
  if (numero >= 50000 && numero < 51000) {
    return res.status(400).json({ error: err.message });
  }
  console.error('[ERROR]', err && err.message);
  const sinConexion = err && ['ESOCKET', 'ETIMEOUT', 'ELOGIN', 'ECONNCLOSED'].includes(err.code);
  res.status(sinConexion ? 503 : 500).json({
    error: sinConexion ? 'No hay conexión con la base de datos de esta sucursal.' : (err.message || 'Error interno.'),
  });
});

app.listen(PUERTO, '0.0.0.0', () => {
  console.log('==============================================');
  console.log(` KFC Autoservicio - ${SUCURSALES[SUCURSAL_ID] ? SUCURSALES[SUCURSAL_ID].servidor : 'SUCURSAL ' + SUCURSAL_ID}`);
  console.log(` Autoservicio : http://localhost:${PUERTO}/`);
  console.log(` Panel        : http://localhost:${PUERTO}/panel.html`);
  console.log(` BD           : ${config.server}:${config.port}/${config.database}`);
  console.log('==============================================');
  obtenerPool().catch((e) => console.error('[BD] No se pudo conectar todavía:', e.message));
});
