/* Panel administrativo: red, consultas distribuidas y pedidos locales */
let consultas = [];
let seleccionada = null;
const resultados = {};   // id -> { ok, datos | error }

// ---------------------------------------------------------------- Pestañas
$$('.p-tab').forEach((t) => t.addEventListener('click', () => {
  $$('.p-tab').forEach((x) => x.classList.toggle('activa', x === t));
  $$('.p-seccion').forEach((s) => s.classList.toggle('oculto', s.id !== 'tab-' + t.dataset.tab));
  if (t.dataset.tab === 'pedidos') cargarPedidos();
}));

function tabla(el, filas, columnas) {
  if (!filas || !filas.length) { el.innerHTML = '<tbody><tr><td class="vacio">Sin registros</td></tr></tbody>'; return; }
  columnas = columnas || Object.keys(filas[0]);
  const celda = (v) => {
    if (v === null || v === undefined) return '<td class="vacio">NULL</td>';
    if (typeof v === 'number') return `<td class="num">${Number.isInteger(v) ? v : v.toFixed(2)}</td>`;
    if (typeof v === 'boolean') return `<td>${v ? 'Sí' : 'No'}</td>`;
    if (typeof v === 'string' && /^\d{4}-\d\d-\d\dT/.test(v)) return `<td>${fechaLocal(v)}</td>`;
    return `<td>${escapar(v)}</td>`;
  };
  el.innerHTML = `<thead><tr>${columnas.map((c) => `<th>${escapar(c)}</th>`).join('')}</tr></thead>
    <tbody>${filas.map((f) => `<tr>${columnas.map((c) => celda(f[c])).join('')}</tr>`).join('')}</tbody>`;
}

// ---------------------------------------------------------------- Red
async function cargarRed() {
  $('#sucursales').innerHTML = '<p class="vacio">Probando conexiones con sp_testlinkedserver…</p>';
  try {
    const r = await api('/red/estado');
    $('#sucursales').innerHTML = r.sucursales.map((m) => `
      <div class="sucursal ${m.en_linea ? 'ok' : 'mal'} ${m.es_local ? 'local' : ''}">
        <h4>${escapar(m.nombre.replace('KFC ', ''))}
          <span class="chip ${m.en_linea ? 'ok' : 'mal'}">${m.es_local ? 'LOCAL' : m.en_linea ? 'EN LÍNEA' : 'SIN CONEXIÓN'}</span></h4>
        <div>${escapar(m.ubicacion)}</div>
        <dl>
          <dt>Linked Server</dt><dd>${m.es_local ? '— (este servidor)' : escapar(m.servidor)}</dd>
          <dt>Base de datos</dt><dd>${escapar(m.base_datos)}</dd>
          <dt>Servidor</dt><dd>${escapar(m.ip_servidor)}:1433</dd>
          <dt>Pedidos</dt><dd>${m.en_linea ? m.pedidos : '—'}</dd>
          <dt>Respuesta</dt><dd>${m.latencia_ms} ms</dd>
        </dl>
        ${m.error ? `<div class="error-txt">${escapar(m.error)}</div>` : ''}
      </div>`).join('');
    tabla($('#tabla-linked'), r.linked_servers);
  } catch (e) {
    $('#sucursales').innerHTML = `<p class="error-txt">${escapar(e.message)}</p>`;
  }
}
$('#btn-red').addEventListener('click', cargarRed);

// ---------------------------------------------------------------- Consultas
function resaltar(sql) {
  return escapar(sql)
    .replace(/\b(SUCURSAL_[A-Z]+)(?=\.|,|\))/g, '<span class="srv">$1</span>')
    .replace(/\b(SELECT|FROM|JOIN|LEFT JOIN|WHERE|GROUP BY|ORDER BY|HAVING|UNION ALL|WITH|AS|ON|AND|OR|TOP|DECLARE|EXEC|AT|UPDATE|SET|OPENQUERY|CASE|WHEN|THEN|ELSE|END|DISTINCT|VALUES|OVER|WITHIN GROUP)\b/g, '<span class="kw">$1</span>');
}

function pintarLista() {
  $('#lista-consultas').innerHTML = consultas.map((c) => {
    const r = resultados[c.id];
    const est = !r ? '' : r.ok ? `<span class="chip ok">${r.datos.total_filas} filas</span>` : '<span class="chip mal">Error</span>';
    return `<li><button data-id="${c.id}" class="${seleccionada === c.id ? 'activa' : ''}">
      <span class="n">${c.id}</span><span class="t">${escapar(c.titulo)}</span><span class="e">${est}</span></button></li>`;
  }).join('');
  $$('.lista-consultas button').forEach((b) => b.addEventListener('click', () => verConsulta(Number(b.dataset.id))));
}

function verConsulta(id) {
  seleccionada = id;
  const c = consultas.find((x) => x.id === id);
  const r = resultados[id];
  $('#detalle-consulta').innerHTML = `
    <h3>Consulta ${c.id}. ${escapar(c.titulo)}</h3>
    <span class="tec">${escapar(c.tecnica)}</span>
    <p>${escapar(c.descripcion)}</p>
    <pre class="sql">${resaltar(c.sql)}</pre>
    <button class="btn btn-rojo btn-chico" id="btn-ejecutar">▶ Ejecutar</button>
    <div id="resultado"></div>`;
  $('#btn-ejecutar').addEventListener('click', () => ejecutar(id, true));
  if (r) pintarResultado(r);
  pintarLista();
}

function pintarResultado(r) {
  const cont = $('#resultado');
  if (!cont) return;
  if (!r.ok) { cont.innerHTML = `<p class="error-txt">${ico('alerta')} ${escapar(r.error)}</p>`; return; }
  const d = r.datos;
  const aviso = d.omitidas && d.omitidas.length
    ? `<p class="aviso-omitidas">${ico('alerta')} Tolerancia a fallos: se omitió ${d.omitidas.map((o) => `<b>${escapar(o.sucursal)}</b>`).join(', ')}
       porque no respondió. Consulta ejecutada con: ${d.incluidas.map(escapar).join(', ')}.</p>` : '';
  // Consulta delegada al nodo coordinador: se muestra el SQL que realmente se ejecutó allí
  const delegada = d.delegada
    ? `<p class="aviso-delegada">${ico('red')} Esta máquina no admite Linked Servers salientes (Azure SQL Database):
       la consulta se delegó al <b>nodo coordinador ${escapar(d.via)}</b>, que consultó a ${d.incluidas.map(escapar).join(', ')}.</p>` : '';
  const pre = document.querySelector('#detalle-consulta pre.sql');
  if (d.delegada && pre && d.sql) pre.innerHTML = resaltar(d.sql);
  cont.innerHTML = `${delegada}${aviso}<div class="resultado-info"><span>${ico('check')} ${d.total_filas} fila(s)</span><span>${ico('reloj')} ${d.ms} ms</span>
    <span class="vacio">${new Date(d.ejecutado).toLocaleString('es-EC')}</span></div>
    <div class="tabla-caja"><table id="tabla-resultado"></table></div>`;
  tabla($('#tabla-resultado'), d.filas, d.columnas);
}

async function ejecutar(id, mostrarAhora) {
  if (mostrarAhora) $('#resultado').innerHTML = '<p class="vacio">Ejecutando en los servidores…</p>';
  try {
    resultados[id] = { ok: true, datos: await api(`/distribuidas/${id}/ejecutar`, { method: 'POST' }) };
  } catch (e) {
    resultados[id] = { ok: false, error: e.message };
  }
  if (seleccionada === id) pintarResultado(resultados[id]);
  pintarLista();
}

$('#btn-todas').addEventListener('click', async () => {
  const b = $('#btn-todas');
  b.disabled = true;
  for (const c of consultas) { b.textContent = `Ejecutando ${c.id}/10…`; await ejecutar(c.id, false); }
  b.disabled = false; b.textContent = '▶ Ejecutar las 10';
  verConsulta(seleccionada || 1);
});

// ---------------------------------------------------------------- Pedidos
async function cargarPedidos() {
  try {
    const filas = await api('/pedidos?limite=50');
    tabla($('#tabla-pedidos'), filas, ['numero_pedido', 'fecha', 'tipo_consumo', 'cliente', 'forma_pago', 'estado_pago', 'subtotal', 'iva', 'total', 'estado']);
  } catch (e) {
    $('#tabla-pedidos').innerHTML = `<tbody><tr><td class="error-txt">${escapar(e.message)}</td></tr></tbody>`;
  }
}
$('#btn-pedidos').addEventListener('click', cargarPedidos);

// ---------------------------------------------------------------- Inicio
(async function iniciar() {
  try {
    const k = await api('/sucursal');
    $('#p-local').innerHTML = `<span class="punto ok"></span> Conectado a <strong>${escapar(k.local.nombre)}</strong> · ${escapar(k.local.instancia_sql)} · ${escapar(k.local.base_datos)}`;
  } catch (e) {
    $('#p-local').innerHTML = `<span class="punto mal"></span> ${escapar(e.message)}`;
  }
  try {
    consultas = await api('/distribuidas');
    pintarLista();
    verConsulta(1);
  } catch (e) { /* sin backend */ }
  cargarRed();
})();
