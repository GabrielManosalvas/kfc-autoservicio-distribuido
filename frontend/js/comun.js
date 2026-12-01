/* Utilidades compartidas por el kiosko y el panel */
const API = '/api';

async function api(ruta, opciones = {}) {
  const resp = await fetch(API + ruta, {
    headers: { 'Content-Type': 'application/json' },
    ...opciones,
    body: opciones.body ? JSON.stringify(opciones.body) : undefined,
  });
  let datos = null;
  try { datos = await resp.json(); } catch (_) { /* sin cuerpo */ }
  if (!resp.ok) throw new Error((datos && datos.error) || `Error ${resp.status}`);
  return datos;
}

const dinero = (n) => '$' + Number(n || 0).toFixed(2);
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

function escapar(texto) {
  return String(texto ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function aviso(mensaje, error = false) {
  const t = document.createElement('div');
  t.className = 'toast' + (error ? ' error' : '');
  t.textContent = mensaje;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3800);
}

function fechaLocal(f) {
  if (!f) return '';
  // SQL Server envía DATETIME2 sin zona; se muestra tal cual se guardó
  const d = new Date(f);
  return d.toLocaleString('es-EC', { timeZone: 'UTC', dateStyle: 'short', timeStyle: 'short' });
}
