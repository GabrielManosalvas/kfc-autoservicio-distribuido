/**
 * Renderiza los diagramas Graphviz de docs/diagramas/*.dot a SVG y PNG sin instalar Graphviz:
 * usa viz.js (Graphviz compilado a WebAssembly) dentro de Chromium (Playwright).
 *
 *   cd tools/capturas && node diagramas.js
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const DIR = path.join(__dirname, '..', '..', 'docs', 'diagramas');
const VIZ = 'https://cdn.jsdelivr.net/npm/@viz-js/viz@3.4.0/lib/viz-standalone.js';

(async () => {
  const navegador = await chromium.launch();
  const pagina = await (await navegador.newContext({ deviceScaleFactor: 2 })).newPage();
  await pagina.setContent('<!doctype html><meta charset="utf-8"><body style="margin:0;background:#fff"><div id="d"></div></body>');
  await pagina.addScriptTag({ url: VIZ });
  for (const archivo of fs.readdirSync(DIR).filter((f) => f.endsWith('.dot'))) {
    const nombre = archivo.replace(/\.dot$/, '');
    const dot = fs.readFileSync(path.join(DIR, archivo), 'utf8');
    const svg = await pagina.evaluate(async (fuente) => {
      const viz = await Viz.instance();
      const el = viz.renderSVGElement(fuente);
      const d = document.getElementById('d');
      d.innerHTML = '';
      d.appendChild(el);
      return el.outerHTML;
    }, dot);
    fs.writeFileSync(path.join(DIR, `${nombre}.svg`), svg);
    await pagina.locator('#d svg').screenshot({ path: path.join(DIR, `${nombre}.png`) });
    console.log('  ✓', `docs/diagramas/${nombre}.svg`, '+ .png');
  }
  await navegador.close();
})().catch((e) => { console.error(e); process.exit(1); });
