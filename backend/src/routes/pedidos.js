const express = require('express');
const { sql, obtenerPool } = require('../db');
const { validarCedula } = require('../validaciones');

const router = express.Router();

/**
 * Registra un pedido. Todo el trabajo (precios, stock, totales, IVA, pago)
 * lo hace el procedimiento dbo.sp_RegistrarPedido en una transacción local:
 * la sucursal vende aunque las demás estén desconectadas.
 */
router.post('/pedidos', async (req, res, next) => {
  try {
    const { tipo_consumo, cliente, items, pago } = req.body || {};

    if (!['LOCAL', 'LLEVAR'].includes(tipo_consumo)) {
      return res.status(400).json({ error: 'Seleccione si el pedido es para comer aquí o para llevar.' });
    }
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'El carrito está vacío.' });
    }
    if (!pago || !Number.isInteger(Number(pago.id_forma_pago))) {
      return res.status(400).json({ error: 'Seleccione una forma de pago.' });
    }
    const id = cliente && cliente.identificacion ? String(cliente.identificacion).trim() : '';
    if (id) {
      if (!/^\d{10}$|^\d{13}$/.test(id)) return res.status(400).json({ error: 'La identificación debe tener 10 o 13 dígitos.' });
      if (id.length === 10 && !validarCedula(id)) return res.status(400).json({ error: 'El número de cédula no es válido.' });
    }

    const pedido = {
      tipo_consumo,
      cliente: id ? { ...cliente, identificacion: id } : null,
      items: items.map((i) => ({ tipo: i.tipo, codigo: i.codigo, cantidad: Number(i.cantidad), observacion: i.observacion ? String(i.observacion).slice(0, 100) : null })),
      pago: { id_forma_pago: Number(pago.id_forma_pago), referencia: pago.referencia || null },
    };

    const pool = await obtenerPool();
    const r = await pool.request()
      .input('json', sql.NVarChar(sql.MAX), JSON.stringify(pedido))
      .execute('dbo.sp_RegistrarPedido');

    res.status(201).json(r.recordset[0]);
  } catch (e) { next(e); }
});

// Últimos pedidos de esta sucursal
router.get('/pedidos', async (req, res, next) => {
  try {
    const limite = Math.min(Number(req.query.limite) || 25, 200);
    const pool = await obtenerPool();
    const r = await pool.request()
      .input('limite', sql.Int, limite)
      .query('SELECT TOP (@limite) * FROM dbo.vw_PedidosResumen ORDER BY fecha DESC, id_pedido DESC;');
    res.json(r.recordset);
  } catch (e) { next(e); }
});

// Detalle de un pedido (ticket)
router.get('/pedidos/:numero', async (req, res, next) => {
  try {
    const pool = await obtenerPool();
    const r = await pool.request()
      .input('numero', sql.VarChar(20), req.params.numero)
      .query(`
        SELECT * FROM dbo.vw_PedidosResumen WHERE numero_pedido = @numero;

        SELECT d.tipo_item, COALESCE(c.codigo, p.codigo) AS codigo, COALESCE(c.nombre, p.nombre) AS descripcion,
               d.cantidad, d.precio_unitario, d.subtotal, d.observacion
        FROM dbo.DetallePedido d
        JOIN dbo.Pedido pe ON pe.id_pedido = d.id_pedido
        LEFT JOIN dbo.Combo c ON c.id_combo = d.id_combo
        LEFT JOIN dbo.Producto p ON p.id_producto = d.id_producto
        WHERE pe.numero_pedido = @numero
        ORDER BY d.id_detalle;`);
    const [cab, det] = r.recordsets;
    if (!cab.length) return res.status(404).json({ error: 'Pedido no encontrado.' });
    res.json({ ...cab[0], detalle: det });
  } catch (e) { next(e); }
});

module.exports = router;
