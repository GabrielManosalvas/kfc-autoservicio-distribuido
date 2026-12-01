const sql = require('mssql');

const config = {
  server: process.env.DB_SERVIDOR || 'localhost',
  port: Number(process.env.DB_PUERTO || 1433),
  database: process.env.DB_NOMBRE,
  user: process.env.DB_USUARIO,
  password: process.env.DB_CLAVE,
  options: {
    // false en la red local; true para RDS/Azure (DB_CIFRAR=true en .env)
    encrypt: process.env.DB_CIFRAR === 'true',
    trustServerCertificate: true,
    instanceName: process.env.DB_INSTANCIA || undefined,
    enableArithAbort: true,
  },
  pool: { max: 10, min: 0, idleTimeoutMillis: 30000 },
  connectionTimeout: 8000,
  requestTimeout: 120000,          // consultas distribuidas entre Mac, AWS (Ohio) y Azure (Francia)
};

let poolPromise = null;

/** Devuelve el pool de conexiones al SQL Server LOCAL (se crea una sola vez). */
function obtenerPool() {
  if (!poolPromise) {
    poolPromise = new sql.ConnectionPool(config)
      .connect()
      .then((pool) => {
        console.log(`[BD] Conectado a ${config.server}/${config.database}`);
        pool.on('error', (err) => console.error('[BD] Error en el pool:', err.message));
        return pool;
      })
      .catch((err) => {
        poolPromise = null;          // permite reintentar en la siguiente petición
        throw err;
      });
  }
  return poolPromise;
}

module.exports = { sql, obtenerPool, config };
