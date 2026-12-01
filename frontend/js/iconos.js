/* Ilustraciones de productos e iconos de interfaz (SVG en línea, sin dependencias).
   - ilus(nombre): ilustración a color, se escala con el font-size del contenedor (1em).
   - ico(nombre):  icono de línea que hereda el color del texto (currentColor).
   - icono(codigo): ilustración que corresponde a un combo o producto del catálogo. */

const C = {
  crust: '#D9892B', crustOsc: '#B0601A', crustClaro: '#F2B45A',
  hueso: '#F3E7D3', rojo: '#C8102E', rojoOsc: '#9E0B23', blanco: '#FFFFFF',
  pan: '#E3A24A', panClaro: '#F4C778', verde: '#5E9E2F', tomate: '#E2442F',
  papa: '#F6C343', papaOsc: '#E0A21E', crema: '#F6E9CF', gravy: '#8A4B1F',
  gris: '#E9E4DC', grisOsc: '#CFC8BD', agua: '#8FD0F0', aguaOsc: '#4FA9D8',
  choco: '#5A2E18', te: '#D9893A',
};

/** Presa de pollo; (x, y, rot, esc) permiten reutilizarla en balde/combos. */
const presa = (x = 32, y = 32, rot = -38, esc = 1, carne = C.crust) => `
  <g transform="translate(${x} ${y}) rotate(${rot}) scale(${esc}) translate(-32 -32)">
    <rect x="29" y="34" width="6" height="17" rx="3" fill="${C.hueso}"/>
    <circle cx="28.4" cy="52.5" r="4.2" fill="${C.hueso}"/><circle cx="35.6" cy="52.5" r="4.2" fill="${C.hueso}"/>
    <path d="M32 5c10.5 0 16.5 9 15.5 18.5C46.6 32 40.3 38 32 38s-14.6-6-15.5-14.5C15.5 14 21.5 5 32 5z" fill="${carne}"/>
    <path d="M23.5 15c2.4-3.6 5.6-5 9-5" stroke="${C.crustClaro}" stroke-width="3" stroke-linecap="round" fill="none"/>
    <circle cx="38" cy="20" r="1.7" fill="${C.crustOsc}"/><circle cx="33" cy="27" r="1.5" fill="${C.crustOsc}"/>
    <circle cx="41" cy="28" r="1.3" fill="${C.crustOsc}"/><circle cx="26" cy="25" r="1.3" fill="${C.crustOsc}"/>
  </g>`;

const ILUS = {
  presa: presa(),

  dosPresas: presa(24, 34, -30, .78) + presa(41, 30, 22, .78, '#C9771F'),

  tresPresas: presa(20, 36, -38, .66) + presa(44, 36, 30, .66, '#C9771F') + presa(32, 26, -4, .7),

  crispy: presa(32, 32, -38, 1, '#C9771F') + `
    <path d="M40 14l3-2M44 22l3-1M22 30l-3 1" stroke="${C.crustClaro}" stroke-width="2.4" stroke-linecap="round"/>`,

  alitas: presa(25, 34, -20, .7, '#C9461E') + presa(40, 30, -55, .7, '#D2541F') + `
    <path d="M44 50c6-1 11-5 13-11" stroke="${C.rojo}" stroke-width="6" stroke-linecap="round" fill="none"/>
    <path d="M57 39c1-3 0-5-2-6" stroke="${C.verde}" stroke-width="3" stroke-linecap="round" fill="none"/>`,

  balde: `
    ${presa(22, 18, -25, .55)}${presa(42, 17, 20, .55)}${presa(32, 14, -2, .6)}
    <path d="M12 26h40l-5 30H17z" fill="${C.blanco}"/>
    <path d="M12 26h8l3 30h-6zM28 26h8l-1 30h-6zM44 26h8l-5 30h-6z" fill="${C.rojo}"/>
    <rect x="10" y="23" width="44" height="6" rx="2" fill="${C.rojoOsc}"/>`,

  combo: `
    ${presa(38, 18, 18, .6)}
    <path d="M10 26l6-6h32l6 6z" fill="${C.rojoOsc}"/>
    <rect x="10" y="26" width="44" height="30" rx="3" fill="${C.rojo}"/>
    <rect x="10" y="36" width="44" height="8" fill="${C.blanco}"/>
    <rect x="24" y="31" width="16" height="2.5" rx="1.2" fill="${C.blanco}" opacity=".55"/>`,

  wrap: `
    <g transform="rotate(-30 32 32)">
      <rect x="20" y="8" width="24" height="44" rx="12" fill="#EBC98F"/>
      <path d="M22 16c3-6 17-6 20 0" fill="${C.verde}"/>
      <circle cx="28" cy="13" r="2.4" fill="${C.tomate}"/><circle cx="36" cy="14" r="2" fill="${C.crust}"/>
      <path d="M20 32h24v14a10 10 0 0 1-10 10h-4a10 10 0 0 1-10-10z" fill="${C.rojo}"/>
      <path d="M20 36h24" stroke="${C.blanco}" stroke-width="3"/>
    </g>`,

  burger: `
    <path d="M10 30c0-11 10-18 22-18s22 7 22 18z" fill="${C.pan}"/>
    <ellipse cx="24" cy="20" rx="1.6" ry="1" fill="${C.crema}"/><ellipse cx="33" cy="17" rx="1.6" ry="1" fill="${C.crema}"/>
    <ellipse cx="41" cy="22" rx="1.6" ry="1" fill="${C.crema}"/><ellipse cx="29" cy="24" rx="1.6" ry="1" fill="${C.crema}"/>
    <path d="M8 33c4-3 6 2 10-1s6 2 10-1 6 2 10-1 6 2 10-1 6 2 8 1v3H8z" fill="${C.verde}"/>
    <rect x="9" y="35" width="46" height="9" rx="4.5" fill="${C.crustOsc}"/>
    <rect x="12" y="44" width="40" height="3" fill="${C.tomate}"/>
    <path d="M10 47h44v3a6 6 0 0 1-6 6H16a6 6 0 0 1-6-6z" fill="${C.pan}"/>`,

  papas: `
    <g fill="${C.papa}" stroke="${C.papaOsc}" stroke-width="1">
      <rect x="18" y="8" width="5" height="26" rx="1.5" transform="rotate(-10 20 21)"/>
      <rect x="25" y="5" width="5" height="28" rx="1.5"/>
      <rect x="32" y="7" width="5" height="27" rx="1.5" transform="rotate(6 34 20)"/>
      <rect x="39" y="10" width="5" height="24" rx="1.5" transform="rotate(14 41 22)"/>
    </g>
    <path d="M14 26h36l-4 30H18z" fill="${C.rojo}"/>
    <path d="M14 26c6 6 30 6 36 0" fill="${C.rojoOsc}"/>
    <path d="M24 40l3 4 5-7 5 7 3-4" stroke="${C.blanco}" stroke-width="2.5" fill="none" stroke-linejoin="round"/>`,

  pure: `
    <path d="M18 30c0-9 6-14 14-14s14 5 14 14z" fill="${C.crema}"/>
    <path d="M24 22c4-4 12-4 16 0-2 3-4 6-8 6s-6-3-8-6z" fill="${C.gravy}"/>
    <path d="M8 30h48l-6 22a6 6 0 0 1-6 4H20a6 6 0 0 1-6-4z" fill="${C.blanco}" stroke="${C.grisOsc}" stroke-width="1.5"/>
    <path d="M10 37h44" stroke="${C.rojo}" stroke-width="4"/>`,

  ensalada: `
    <path d="M14 26c4-8 32-8 36 0z" fill="${C.verde}"/>
    <path d="M20 22l6 2M30 19l3 4M38 21l5 2" stroke="#F09A36" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M24 22l-2 3M36 19l1 4" stroke="#DDEFC5" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M10 26h44l-5 28a4 4 0 0 1-4 3H19a4 4 0 0 1-4-3z" fill="${C.blanco}" stroke="${C.grisOsc}" stroke-width="1.5"/>
    <path d="M12 34h40" stroke="${C.rojo}" stroke-width="4"/>`,

  pan: `
    <ellipse cx="32" cy="44" rx="22" ry="10" fill="${C.crustOsc}"/>
    <path d="M10 40c0-12 10-20 22-20s22 8 22 20c0 5-10 8-22 8s-22-3-22-8z" fill="${C.pan}"/>
    <path d="M18 32c3-5 8-7 14-7" stroke="${C.panClaro}" stroke-width="3.5" stroke-linecap="round" fill="none"/>`,

  gaseosa: `
    <path d="M38 4l-4 14" stroke="#1B1B1B" stroke-width="3" stroke-linecap="round"/>
    <rect x="14" y="14" width="36" height="6" rx="3" fill="${C.gris}"/>
    <path d="M16 20h32l-4 36H20z" fill="${C.rojo}"/>
    <path d="M17 30h30l-1 9H18z" fill="${C.blanco}"/>
    <path d="M26 34.5c2-2 4 2 6 0s4 2 6 0" stroke="${C.rojo}" stroke-width="2" fill="none" stroke-linecap="round"/>`,

  agua: `
    <rect x="26" y="4" width="12" height="7" rx="2" fill="${C.aguaOsc}"/>
    <path d="M24 11h16v6c4 3 6 7 6 11v24a6 6 0 0 1-6 6H24a6 6 0 0 1-6-6V28c0-4 2-8 6-11z" fill="${C.agua}" opacity=".9"/>
    <rect x="18" y="32" width="28" height="12" fill="${C.blanco}"/>
    <path d="M28 36c0 3 2 5 4 5s4-2 4-5l-4-5z" fill="${C.aguaOsc}"/>
    <path d="M23 22v6" stroke="${C.blanco}" stroke-width="2.5" stroke-linecap="round" opacity=".7"/>`,

  sundae: `
    <path d="M20 26c-2-8 4-14 12-14s14 6 12 14z" fill="${C.crema}"/>
    <path d="M22 20c3 3 7-1 10 2s7-1 10 2c-1-6-5-10-10-10s-9 2-10 6z" fill="${C.choco}"/>
    <circle cx="32" cy="9" r="3.2" fill="${C.rojo}"/>
    <path d="M12 26h40l-6 22a6 6 0 0 1-6 4H24a6 6 0 0 1-6-4z" fill="${C.blanco}" stroke="${C.grisOsc}" stroke-width="1.5"/>
    <path d="M14 33h36" stroke="${C.rojo}" stroke-width="4"/>
    <rect x="26" y="52" width="12" height="6" rx="2" fill="${C.grisOsc}"/>`,

  pie: `
    <rect x="10" y="22" width="44" height="26" rx="6" fill="${C.pan}"/>
    <path d="M14 26h36" stroke="${C.panClaro}" stroke-width="4" stroke-linecap="round"/>
    <path d="M20 33l4 6M30 33l4 6M40 33l4 6" stroke="${C.crustOsc}" stroke-width="3" stroke-linecap="round"/>
    <path d="M10 44h44v2a6 6 0 0 1-6 6H16a6 6 0 0 1-6-6z" fill="${C.crustOsc}"/>`,

  te: `
    <path d="M36 2l-3 16" stroke="#1B1B1B" stroke-width="3" stroke-linecap="round"/>
    <path d="M17 14h30l-4 42H21z" fill="#F3EEE7" stroke="${C.grisOsc}" stroke-width="1.5"/>
    <path d="M19 26h26l-3 28H22z" fill="${C.te}"/>
    <rect x="24" y="29" width="7" height="7" rx="1.5" fill="#FFFFFF" opacity=".55"/>
    <rect x="33" y="34" width="7" height="7" rx="1.5" fill="#FFFFFF" opacity=".55"/>
    <circle cx="44" cy="20" r="6" fill="#F6C343"/><circle cx="44" cy="20" r="3.5" fill="#FBE29A"/>`,

  kids: `
    <path d="M24 18a8 8 0 0 1 16 0" stroke="${C.rojoOsc}" stroke-width="4" fill="none"/>
    <path d="M10 20h44l-4 36H14z" fill="${C.rojo}"/>
    <path d="M32 28l3.2 6.6 7.3 1-5.3 5.1 1.3 7.2L32 44.5l-6.5 3.4 1.3-7.2-5.3-5.1 7.3-1z" fill="#F6C343"/>`,

  plato: `<circle cx="32" cy="34" r="22" fill="${C.blanco}" stroke="${C.grisOsc}" stroke-width="2"/><circle cx="32" cy="34" r="14" fill="${C.gris}"/>`,

  recibo: `
    <path d="M14 6h36v52l-6-4-6 4-6-4-6 4-6-4-6 4z" fill="${C.blanco}" stroke="${C.grisOsc}" stroke-width="2"/>
    <path d="M22 18h20M22 26h20M22 34h12" stroke="${C.grisOsc}" stroke-width="3" stroke-linecap="round"/>
    <path d="M22 44h20" stroke="${C.rojo}" stroke-width="3.5" stroke-linecap="round"/>`,

  tarjeta: `
    <rect x="6" y="14" width="52" height="36" rx="6" fill="#1B1B1B"/>
    <rect x="6" y="22" width="52" height="7" fill="#3A3A3A"/>
    <rect x="12" y="35" width="10" height="8" rx="2" fill="#F6C343"/>
    <path d="M28 40h22" stroke="#8A8A8A" stroke-width="3" stroke-linecap="round"/>`,
};

/** Ilustración para cada combo o producto del catálogo. */
const ILUS_PRODUCTO = {
  C001: 'dosPresas', C002: 'tresPresas', C003: 'combo', C004: 'wrap', C005: 'burger', C006: 'alitas', C007: 'balde', C008: 'kids',
  P001: 'presa', P002: 'crispy', P003: 'alitas', P004: 'papas', P005: 'papas', P006: 'pure', P007: 'ensalada', P008: 'pan',
  P009: 'gaseosa', P010: 'gaseosa', P011: 'agua', P012: 'wrap', P013: 'burger', P014: 'sundae', P015: 'pie', P016: 'te',
};

function ilus(nombre) {
  return `<svg class="ilus" viewBox="0 0 64 64" aria-hidden="true" focusable="false">${ILUS[nombre] || ILUS.plato}</svg>`;
}

/* Fotos de producto (frontend/img/productos). Fuente: kfc.com.ec, uso exclusivamente académico.
   Los productos sin foto usan su ilustración SVG. */
const FOTOS = new Set(['C001', 'C002', 'C003', 'C004', 'C005', 'C006', 'C007', 'C008', 'P001', 'P002', 'P003', 'P004',
  'P005', 'P007', 'P009', 'P010', 'P011', 'P013', 'P014', 'P016']);
const FOTO_ALTERNA = { P012: 'C004' };   // Twister clásico: se muestra con la foto del Combo Twister

function foto(codigo, perezosa = true) {
  const c = FOTOS.has(codigo) ? codigo : FOTO_ALTERNA[codigo];
  return c ? `<img class="foto" src="img/productos/${c}.webp" alt="" ${perezosa ? 'loading="lazy"' : ''} decoding="async">` : '';
}
const icono = (codigo) => foto(codigo) || ilus(ILUS_PRODUCTO[codigo]);

/* Iconos de línea (24x24, trazo 2) */
const ICO = {
  cerrar: '<path d="M6 6l12 12M18 6L6 18"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  alerta: '<path d="M12 3.5l9.5 16.5h-19z"/><path d="M12 10v4.5M12 17.5v.01"/>',
  reloj: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  red: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3.2 3.2 3.2 14.8 0 18M12 3c-3.2 3.2-3.2 14.8 0 18"/>',
  buscar: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  recibo: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
  actualizar: '<path d="M20 12a8 8 0 1 1-2.34-5.66"/><path d="M20 4v5h-5"/>',
  flecha: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  efectivo: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 9.5v.01M18 14.5v.01"/>',
  tarjeta: '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M2.5 10h19M6 15h4"/>',
  qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20.5h.01M17.5 20.5H21V17"/>',
  banco: '<path d="M3 10l9-6 9 6"/><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20.5h18"/>',
  datos: '<ellipse cx="12" cy="5.5" rx="8" ry="3"/><path d="M4 5.5v13c0 1.7 3.6 3 8 3s8-1.3 8-3v-13M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  tiempo: '<path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9"/>',
  balde: '<path d="M4 8h16l-2 13H6z"/><path d="M3 8h18M8 8c0-2.5 1.8-4 4-4s4 1.5 4 4"/>',
};

function ico(nombre) {
  return `<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICO[nombre] || ''}</svg>`;
}

/** Rellena los elementos <span data-ico="..."> y <span data-ilus="..."> del HTML estático. */
function pintarIconosEstaticos(raiz = document) {
  raiz.querySelectorAll('[data-ico]').forEach((el) => { el.innerHTML = ico(el.dataset.ico); });
  raiz.querySelectorAll('[data-ilus]').forEach((el) => { el.innerHTML = ilus(el.dataset.ilus); });
  raiz.querySelectorAll('[data-foto]').forEach((el) => { el.innerHTML = foto(el.dataset.foto, false); });
}
document.addEventListener('DOMContentLoaded', () => pintarIconosEstaticos());
