/* Lógica de la pantalla de autoservicio (tienda en línea de la sucursal) */
const estado = {
  vista: 'inicio',
  tipoConsumo: null,          // LOCAL (para servirse) | LLEVAR
  catalogo: null,
  formasPago: [],
  seccion: 'COMBOS',
  carrito: [],                // { clave, tipo, codigo, nombre, precio, cantidad, detalle, observacion }
  formaPago: null,
  facturaConDatos: false,
  modal: null,
  sucursal: null,
};

const BEBIDAS = ['Cola', 'Limón', 'Fresa', 'Manzana', 'Cambio a agua'];
const CON_BEBIDA = ['P009', 'P010'];   // gaseosas: el combo pide elegir sabor
const TIEMPO_INACTIVIDAD = 180000;
const TIEMPO_FIN = 30000;
let temporizadorInactivo = null;
let temporizadorFin = null;

const nombreConsumo = (t) => (t === 'LOCAL' ? 'Para servirse' : 'Para llevar');

// ------------------------------------------------------------ Navegación
function ir(vista) {
  if ((vista === 'menu' || vista === 'pago') && !estado.catalogo) return cargarCatalogo().then(() => ir(vista));
  if (vista === 'pago' && !estado.carrito.length) vista = 'menu';
  if (vista === 'menu' && !estado.tipoConsumo) estado.tipoConsumo = 'LLEVAR';
  estado.vista = vista;
  $$('.vista').forEach((v) => v.classList.toggle('oculto', v.id !== 'v-' + vista));
  $$('.cab-link[data-ir]').forEach((b) => b.classList.toggle('activo', b.dataset.ir === vista || (vista !== 'inicio' && b.dataset.ir === 'menu')));
  if (vista === 'menu') { pintarModo(); pintarCategorias(); pintarGrilla(); }
  if (vista === 'pago') { pintarFormasPago(); pintarResumen(); }
  cerrarCarrito();
  window.scrollTo({ top: 0 });
  return Promise.resolve();
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-ir]');
  if (b) ir(b.dataset.ir);
});
$('#ir-inicio').addEventListener('click', () => ir('inicio'));

function reiniciar() {
  estado.carrito = [];
  estado.formaPago = null;
  estado.facturaConDatos = false;
  estado.tipoConsumo = null;
  $('#form-cliente').reset();
  $('#ayuda-id').textContent = '';
  $$('.seg').forEach((x) => x.classList.toggle('activo', x.dataset.fact === 'CF'));
  $('#form-cliente').classList.add('oculto');
  clearInterval(temporizadorFin);
  pintarCarrito();
  ir('inicio');
}

function vigilarInactividad() {
  clearTimeout(temporizadorInactivo);
  temporizadorInactivo = setTimeout(() => {
    if (estado.carrito.length && estado.vista !== 'fin') { aviso('Pedido cancelado por inactividad'); cerrarModal(); reiniciar(); }
  }, TIEMPO_INACTIVIDAD);
}
['click', 'touchstart', 'keydown'].forEach((ev) => document.addEventListener(ev, vigilarInactividad, { passive: true }));

// ------------------------------------------------------------ Datos
async function comprobarConexion() {
  try {
    const info = await api('/sucursal');
    estado.sucursal = info.local;
    $('#punto-bd').className = 'punto ok';
    $('#nombre-sucursal').textContent = info.local.nombre;
    $('#sub-sucursal').textContent = `${info.local.nombre} · ${info.local.ubicacion}`;
  } catch (e) {
    $('#punto-bd').className = 'punto mal';
    $('#nombre-sucursal').textContent = 'Sin conexión';
  }
}

async function cargarCatalogo() {
  try {
    const [catalogo, formas] = await Promise.all([api('/catalogo'), api('/formas-pago')]);
    estado.catalogo = catalogo;
    estado.formasPago = formas;
    catalogo.combos.forEach((c) => { const el = $('#precio-' + c.codigo); if (el) el.textContent = dinero(c.precio); });
  } catch (e) {
    aviso('El autoservicio no está disponible: ' + e.message, true);
    throw e;
  }
}

// ------------------------------------------------------------ Inicio
const carrusel = $('#carrusel');
let slideActual = 0;
function irSlide(i) {
  slideActual = (i + 3) % 3;
  carrusel.scrollTo({ left: carrusel.clientWidth * slideActual, behavior: 'smooth' });
}
$('#prev').addEventListener('click', () => irSlide(slideActual - 1));
$('#next').addEventListener('click', () => irSlide(slideActual + 1));
carrusel.addEventListener('scroll', () => {
  slideActual = Math.round(carrusel.scrollLeft / carrusel.clientWidth);
  $$('#puntos i').forEach((p, i) => p.classList.toggle('on', i === slideActual));
}, { passive: true });
setInterval(() => { if (estado.vista === 'inicio' && !document.hidden) irSlide(slideActual + 1); }, 6000);

$$('[data-consumo]').forEach((b) => b.addEventListener('click', () => {
  estado.tipoConsumo = b.dataset.consumo;
  if (estado.vista === 'inicio') { estado.seccion = 'COMBOS'; ir('menu'); } else pintarModo();
}));
$$('[data-promo]').forEach((b) => b.addEventListener('click', async () => {
  estado.seccion = 'COMBOS';
  await ir('menu');
  abrirModal('COMBO', b.dataset.promo);
}));
$$('[data-cat]').forEach((b) => b.addEventListener('click', () => {
  estado.seccion = b.dataset.cat === 'COMBOS' ? 'COMBOS' : Number(b.dataset.cat);
  ir('menu');
}));

// ------------------------------------------------------------ Menú
function pintarModo() {
  $$('.modo-btn').forEach((b) => b.classList.toggle('activo', b.dataset.consumo === estado.tipoConsumo));
}

function pintarCategorias() {
  const cats = [{ id: 'COMBOS', nombre: 'Combos' }].concat(estado.catalogo.categorias.map((c) => ({ id: c.id_categoria, nombre: c.nombre })));
  $('#categorias').innerHTML = cats.map((c) =>
    `<button class="cat ${String(c.id) === String(estado.seccion) ? 'activa' : ''}" data-id="${c.id}">${escapar(c.nombre)}</button>`).join('');
  $$('.cat').forEach((b) => b.addEventListener('click', () => {
    estado.seccion = b.dataset.id === 'COMBOS' ? 'COMBOS' : Number(b.dataset.id);
    pintarCategorias();
    pintarGrilla();
  }));
}

function pintarGrilla() {
  let items, titulo;
  if (estado.seccion === 'COMBOS') {
    titulo = 'Combos';
    items = estado.catalogo.combos.map((c) => ({ ...c, tipo: 'COMBO' }));
  } else {
    const cat = estado.catalogo.categorias.find((c) => c.id_categoria === estado.seccion);
    titulo = cat ? cat.nombre : '';
    items = estado.catalogo.productos.filter((p) => p.id_categoria === estado.seccion).map((p) => ({ ...p, tipo: 'PRODUCTO' }));
  }
  $('#titulo-cat').textContent = titulo;
  $('#miga-cat').textContent = titulo;
  $('#grilla').innerHTML = items.map((i) => `
    <button class="tarjeta ${i.disponible ? '' : 'agotado'}" data-tipo="${i.tipo}" data-codigo="${i.codigo}">
      <div class="tarjeta-img">${icono(i.codigo)}${i.disponible ? '' : '<span class="etiqueta">Agotado</span>'}</div>
      <span class="tarjeta-nombre">${escapar(i.nombre)}</span>
      <span class="tarjeta-precio">${dinero(i.precio)}</span>
      <span class="tarjeta-desc">${escapar(i.descripcion || '')}</span>
    </button>`).join('');
  $$('.tarjeta').forEach((t) => t.addEventListener('click', () => abrirModal(t.dataset.tipo, t.dataset.codigo)));
}

function buscarItem(tipo, codigo) {
  const lista = tipo === 'COMBO' ? estado.catalogo.combos : estado.catalogo.productos;
  return lista.find((x) => x.codigo === codigo);
}

// ------------------------------------------------------------ Ventana de producto
function abrirModal(tipo, codigo) {
  const item = buscarItem(tipo, codigo);
  if (!item) return;
  const pideBebida = tipo === 'COMBO' && item.contenido.some((c) => CON_BEBIDA.includes(c.codigo));
  estado.modal = { tipo, item, cantidad: 1, pideBebida, bebida: null };
  $('#m-titulo').textContent = item.nombre;
  $('#m-img').innerHTML = icono(codigo);
  $('#m-nombre').textContent = item.nombre;
  $('#m-precio').textContent = dinero(item.precio);
  $('#m-desc').textContent = item.descripcion || '';
  $('#m-contenido').innerHTML = tipo === 'COMBO'
    ? item.contenido.map((c) => `<li>${icono(c.codigo)} <span>${c.cantidad} × ${escapar(c.producto)}</span></li>`).join('')
    : '';
  pintarOpciones();
  actualizarModal();
  $('#modal').classList.remove('oculto');
}

function pintarOpciones() {
  const m = estado.modal;
  if (!m.pideBebida) { $('#m-opciones').innerHTML = ''; return; }
  $('#m-opciones').innerHTML = `
    <div class="opcion-cab"><div><b>Sabor de bebida</b><small>Es necesario elegir uno</small></div>
      <span class="opcion-cuenta ${m.bebida ? 'ok' : ''}">${m.bebida ? 1 : 0} / 1</span></div>
    ${BEBIDAS.map((b) => `<button class="opcion ${m.bebida === b ? 'activa' : ''}" data-bebida="${b}">${b}<i></i></button>`).join('')}`;
  $$('.opcion').forEach((o) => o.addEventListener('click', () => { m.bebida = o.dataset.bebida; pintarOpciones(); actualizarModal(); }));
}

function actualizarModal() {
  const m = estado.modal;
  $('#m-cant').textContent = m.cantidad;
  $('#m-agregar').textContent = `Agregar ${dinero(m.item.precio * m.cantidad)}`;
  $('#m-agregar').disabled = m.pideBebida && !m.bebida;
}
function cerrarModal() { $('#modal').classList.add('oculto'); estado.modal = null; }
$('#m-cerrar').addEventListener('click', cerrarModal);
$('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal') cerrarModal(); });
$('#m-menos').addEventListener('click', () => { if (estado.modal.cantidad > 1) { estado.modal.cantidad--; actualizarModal(); } });
$('#m-mas').addEventListener('click', () => { if (estado.modal.cantidad < 10) { estado.modal.cantidad++; actualizarModal(); } });
$('#m-agregar').addEventListener('click', () => {
  const { tipo, item, cantidad, bebida } = estado.modal;
  agregar(tipo, item, cantidad, bebida ? `Bebida: ${bebida}` : null);
  cerrarModal();
  aviso(`${item.nombre} agregado a tu pedido`);
  const balde = $('#abrir-carrito');
  balde.classList.remove('salta'); void balde.offsetWidth; balde.classList.add('salta');
});

// ------------------------------------------------------------ Carrito
function agregar(tipo, item, cantidad, observacion) {
  const clave = `${tipo}|${item.codigo}|${observacion || ''}`;
  const linea = estado.carrito.find((l) => l.clave === clave);
  if (linea) linea.cantidad = Math.min(20, linea.cantidad + cantidad);
  else estado.carrito.push({
    clave, tipo, codigo: item.codigo, nombre: item.nombre, precio: item.precio, cantidad, observacion,
    detalle: tipo === 'COMBO' ? item.contenido.map((c) => `${c.cantidad} ${c.producto}`).join(' · ') : '',
  });
  pintarCarrito();
}

const totalCarrito = () => Math.round(estado.carrito.reduce((s, l) => s + l.precio * l.cantidad, 0) * 100) / 100;
const unidades = () => estado.carrito.reduce((s, l) => s + l.cantidad, 0);

function pintarCarrito() {
  const vacio = estado.carrito.length === 0;
  $('#contador').textContent = unidades();
  $('#carrito-vacio').classList.toggle('oculto', !vacio);
  $('#carrito-lineas').classList.toggle('oculto', vacio);
  $('#carrito-lineas').innerHTML = estado.carrito.map((l, i) => `
    <div class="linea">
      <div class="linea-img">${icono(l.codigo)}</div>
      <span class="linea-nombre">${escapar(l.nombre)}${l.observacion ? `<small>${escapar(l.observacion)}</small>` : ''}</span>
      <span class="linea-precio">${dinero(l.precio * l.cantidad)}</span>
      <div class="linea-ctrl">
        <button data-i="${i}" data-acc="-" aria-label="Menos">−</button><b>${l.cantidad}</b><button data-i="${i}" data-acc="+" aria-label="Más">+</button>
        <button class="quitar" data-i="${i}" data-acc="x">Quitar</button>
      </div>
    </div>`).join('');
  $$('.linea-ctrl button').forEach((b) => b.addEventListener('click', () => {
    const l = estado.carrito[b.dataset.i];
    if (b.dataset.acc === '+') l.cantidad = Math.min(20, l.cantidad + 1);
    if (b.dataset.acc === '-') l.cantidad--;
    if (b.dataset.acc === 'x' || l.cantidad <= 0) estado.carrito.splice(b.dataset.i, 1);
    pintarCarrito();
    if (estado.vista === 'pago') pintarResumen();
  }));
  $('#carrito-total').textContent = dinero(totalCarrito());
  $('#btn-continuar').disabled = vacio;
  $('#btn-continuar').textContent = vacio ? 'Continuar' : `Continuar ${dinero(totalCarrito())}`;
}

function abrirCarrito() {
  $('#carrito').classList.add('abierto');
  $('#carrito').setAttribute('aria-hidden', 'false');
  $('#capa-carrito').classList.remove('oculto');
}
function cerrarCarrito() {
  $('#carrito').classList.remove('abierto');
  $('#carrito').setAttribute('aria-hidden', 'true');
  $('#capa-carrito').classList.add('oculto');
}
$('#abrir-carrito').addEventListener('click', abrirCarrito);
$('#cerrar-carrito').addEventListener('click', cerrarCarrito);
$('#capa-carrito').addEventListener('click', cerrarCarrito);
$('#btn-continuar').addEventListener('click', () => ir('pago'));

// ------------------------------------------------------------ Pago
$$('.seg').forEach((s) => s.addEventListener('click', () => {
  $$('.seg').forEach((x) => x.classList.toggle('activo', x === s));
  estado.facturaConDatos = s.dataset.fact === 'DATOS';
  $('#form-cliente').classList.toggle('oculto', !estado.facturaConDatos);
  validarPago();
}));

const ICONO_PAGO = (f) => ico(f.paga_en_caja ? 'efectivo' : /QR/i.test(f.nombre) ? 'qr' : /crédito/i.test(f.nombre) ? 'tarjeta' : 'banco');
function pintarFormasPago() {
  $('#formas').innerHTML = estado.formasPago.map((f) => `
    <button class="forma ${estado.formaPago === f.id_forma_pago ? 'activa' : ''}" data-id="${f.id_forma_pago}">
      <span class="ico">${ICONO_PAGO(f)}</span>
      <span>${escapar(f.nombre)}<small>${f.paga_en_caja ? 'Pagas al retirar en caja' : 'Pagas en esta pantalla'}</small></span>
    </button>`).join('');
  $$('.forma').forEach((b) => b.addEventListener('click', () => { estado.formaPago = Number(b.dataset.id); pintarFormasPago(); validarPago(); }));
}

function pintarResumen() {
  $('#res-consumo').textContent = nombreConsumo(estado.tipoConsumo);
  $('#res-lineas').innerHTML = estado.carrito.map((l) =>
    `<div class="res-linea"><span>${l.cantidad} × ${escapar(l.nombre)}${l.observacion ? `<small>${escapar(l.observacion)}</small>` : ''}</span><b>${dinero(l.precio * l.cantidad)}</b></div>`).join('');
  const total = totalCarrito();
  const subtotal = Math.round((total / 1.15) * 100) / 100;
  $('#res-subtotal').textContent = dinero(subtotal);
  $('#res-iva').textContent = dinero(total - subtotal);
  $('#res-total').textContent = dinero(total);
  $('#btn-pagar').textContent = `Pagar ${dinero(total)}`;
  validarPago();
}

function validarCedula(c) {
  if (!/^\d{10}$/.test(c)) return false;
  const prov = Number(c.slice(0, 2));
  if (!((prov >= 1 && prov <= 24) || prov === 30) || Number(c[2]) > 5) return false;
  let suma = 0;
  for (let i = 0; i < 9; i++) { let p = Number(c[i]) * (i % 2 === 0 ? 2 : 1); if (p > 9) p -= 9; suma += p; }
  return (10 - (suma % 10)) % 10 === Number(c[9]);
}

function datosClienteValidos() {
  if (!estado.facturaConDatos) return true;
  const id = $('#cli-id').value.trim();
  let okId = false;
  if (id.length === 10) okId = validarCedula(id);
  else if (id.length === 13) okId = /^\d{13}$/.test(id) && id.endsWith('001');
  $('#ayuda-id').textContent = !id ? '' : okId ? '✓ Identificación válida' : 'Cédula o RUC no válido';
  $('#ayuda-id').className = 'ayuda' + (okId ? ' bien' : '');
  $('#cli-id').classList.toggle('invalido', !!id && !okId);
  const correo = $('#cli-correo').value.trim();
  const okCorreo = !correo || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo);
  $('#cli-correo').classList.toggle('invalido', !okCorreo);
  return okId && $('#cli-nombres').value.trim().length >= 3 && okCorreo;
}
function validarPago() {
  const datosOk = datosClienteValidos(); // siempre: así el aviso de la cédula aparece mientras se escribe
  $('#btn-pagar').disabled = !(estado.formaPago && estado.carrito.length && datosOk);
}
['#cli-id', '#cli-nombres', '#cli-correo', '#cli-telefono'].forEach((s) => $(s).addEventListener('input', validarPago));
$('#cli-id').addEventListener('input', (e) => { e.target.value = e.target.value.replace(/\D/g, ''); });
$('#cli-telefono').addEventListener('input', (e) => { e.target.value = e.target.value.replace(/\D/g, ''); });

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
function qrDemostracion(texto) {
  // Patrón visual de demostración (no es un código QR real)
  let h = 0; for (const ch of texto) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const n = 21, t = 8; let celdas = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const esq = (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13);
    let on;
    if (esq) { const cx = x > 13 ? x - 14 : x, cy = y > 13 ? y - 14 : y; on = cx === 0 || cy === 0 || cx === 6 || cy === 6 || (cx > 1 && cx < 5 && cy > 1 && cy < 5); }
    else { h = (h * 1103515245 + 12345) >>> 0; on = (h >> 16) & 1; }
    if (on) celdas += `<rect x="${x * t}" y="${y * t}" width="${t}" height="${t}"/>`;
  }
  return `<svg viewBox="0 0 ${n * t} ${n * t}" fill="#121212">${celdas}</svg>`;
}

$('#btn-pagar').addEventListener('click', async () => {
  const forma = estado.formasPago.find((f) => f.id_forma_pago === estado.formaPago);
  const total = totalCarrito();
  let referencia = null;
  $('#procesando').classList.remove('oculto');
  if (forma.paga_en_caja) {
    $('#proc-visual').innerHTML = ilus('recibo');
    $('#proc-titulo').textContent = 'Registrando tu pedido';
    $('#proc-texto').textContent = 'Pagarás en caja al retirarlo.';
    await esperar(800);
  } else if (/QR/i.test(forma.nombre)) {
    referencia = 'QR-' + Math.floor(100000 + Math.random() * 899999);
    $('#proc-visual').innerHTML = qrDemostracion(referencia);
    $('#proc-titulo').textContent = `Escanea para pagar ${dinero(total)}`;
    $('#proc-texto').textContent = 'Usa la app de tu banco (simulación).';
    await esperar(3000);
  } else {
    referencia = 'AUT-' + Math.floor(100000 + Math.random() * 899999);
    $('#proc-visual').innerHTML = ilus('tarjeta');
    $('#proc-titulo').textContent = `Acerca o inserta tu tarjeta · ${dinero(total)}`;
    $('#proc-texto').textContent = 'Comunicando con el datáfono (simulación)…';
    await esperar(2200);
  }

  const cliente = estado.facturaConDatos ? {
    identificacion: $('#cli-id').value.trim(),
    nombres: $('#cli-nombres').value.trim(),
    correo: $('#cli-correo').value.trim() || null,
    telefono: $('#cli-telefono').value.trim() || null,
  } : null;

  try {
    const r = await api('/pedidos', {
      method: 'POST',
      body: {
        tipo_consumo: estado.tipoConsumo,
        cliente,
        items: estado.carrito.map((l) => ({ tipo: l.tipo, codigo: l.codigo, cantidad: l.cantidad, observacion: l.observacion })),
        pago: { id_forma_pago: estado.formaPago, referencia },
      },
    });
    const pedido = await api('/pedidos/' + encodeURIComponent(r.numero_pedido));
    $('#procesando').classList.add('oculto');
    mostrarFin(pedido, forma);
  } catch (e) {
    $('#procesando').classList.add('oculto');
    aviso(e.message, true);
    if (/stock/i.test(e.message)) estado.catalogo = await api('/catalogo').catch(() => estado.catalogo);
  }
});

// ------------------------------------------------------------ Confirmación
function mostrarFin(p, forma) {
  const enCaja = !!forma.paga_en_caja;
  $('#fin-check').classList.toggle('caja', enCaja);
  $('#fin-check').innerHTML = ico(enCaja ? 'reloj' : 'check');
  $('#fin-titulo').textContent = enCaja ? '¡Pedido registrado!' : '¡Gracias por tu compra!';
  $('#fin-msg').textContent = enCaja
    ? `Acércate a caja y paga ${dinero(p.total)} para que preparemos tu pedido.`
    : 'Pago aprobado. Tu pedido se está preparando, mira la pantalla de turnos.';
  $('#fin-numero').textContent = p.numero_pedido;
  $('#ticket').innerHTML = `
    <div style="text-align:center"><strong>KFC AUTOSERVICIO</strong><br>${escapar(estado.sucursal ? estado.sucursal.nombre : '')}</div><hr>
    <div class="t-fila"><span>Pedido</span><span>${escapar(p.numero_pedido)}</span></div>
    <div class="t-fila"><span>Fecha</span><span>${fechaLocal(p.fecha)}</span></div>
    <div class="t-fila"><span>Cliente</span><span>${escapar(p.cliente)}</span></div>
    <div class="t-fila"><span>Consumo</span><span>${nombreConsumo(p.tipo_consumo)}</span></div><hr>
    ${p.detalle.map((d) => `<div class="t-fila"><span>${d.cantidad} × ${escapar(d.descripcion)}${d.observacion ? `<br>&nbsp;&nbsp;${escapar(d.observacion)}` : ''}</span><span>${dinero(d.subtotal)}</span></div>`).join('')}<hr>
    <div class="t-fila"><span>Subtotal</span><span>${dinero(p.subtotal)}</span></div>
    <div class="t-fila"><span>IVA 15 %</span><span>${dinero(p.iva)}</span></div>
    <div class="t-fila"><strong>TOTAL</strong><strong>${dinero(p.total)}</strong></div>
    <div class="t-fila"><span>Pago</span><span>${escapar(p.forma_pago)} · ${escapar(p.estado_pago)}</span></div>`;
  estado.carrito = [];
  pintarCarrito();
  ir('fin');

  let resta = TIEMPO_FIN / 1000;
  $('#fin-auto').textContent = `Volviendo al inicio en ${resta} s`;
  clearInterval(temporizadorFin);
  temporizadorFin = setInterval(() => {
    resta--;
    $('#fin-auto').textContent = `Volviendo al inicio en ${resta} s`;
    if (resta <= 0) reiniciar();
  }, 1000);
}
$('#btn-nuevo').addEventListener('click', reiniciar);
$('#btn-imprimir').addEventListener('click', () => { try { window.print(); } catch (_) { aviso('No se pudo imprimir desde aquí', true); } });

// ------------------------------------------------------------ Arranque
comprobarConexion();
cargarCatalogo().catch(() => {});
pintarCarrito();
