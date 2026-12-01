/**
 * Genera las capturas del informe con Playwright (Chromium sin ventana).
 *
 *   cd tools/capturas && npm install && npx playwright install chromium
 *   node capturas.js [interfaz] [consultas] [evidencias]     (sin argumentos: todo)
 *
 * Requisitos: backend de Norte en http://localhost:3000 (npm run norte) y, para
 * las evidencias, sqlcmd, aws y az con sesión iniciada. La clave SA de Norte se
 * lee de config/norte.env.
 * Nota: la sección "interfaz" registra un pedido de prueba real en Norte.
 */
const path = require('path');
const fs = require('fs');
const { execSync } = require('child_process');
const { chromium } = require('playwright');

const RAIZ = path.join(__dirname, '..', '..');
const SALIDA = path.join(RAIZ, 'docs', 'capturas');
const URL_NORTE = process.env.URL_NORTE || 'http://localhost:3000';
const secciones = process.argv.slice(2).length ? process.argv.slice(2) : ['interfaz', 'consultas', 'evidencias'];
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

async function nuevaPagina(navegador) {
  const ctx = await navegador.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, locale: 'es-EC' });
  return ctx.newPage();
}
async function guardar(pagina, nombre, opciones = {}) {
  const archivo = path.join(SALIDA, `${nombre}.png`);
  if (opciones.elemento) await pagina.locator(opciones.elemento).screenshot({ path: archivo });
  else await pagina.screenshot({ path: archivo, fullPage: !!opciones.completa });
  console.log('  ✓', path.relative(RAIZ, archivo));
}

// ------------------------------------------------------------------ Interfaz
async function interfaz(navegador) {
  console.log('Interfaz del autoservicio y panel');
  const p = await nuevaPagina(navegador);
  await p.goto(URL_NORTE, { waitUntil: 'networkidle' });
  await pausa(800);
  await guardar(p, 'E1_inicio');

  await p.click('.btn-rojo-xl[data-consumo="LLEVAR"]');
  await p.waitForSelector('#grilla .tarjeta');
  await pausa(1200);
  await guardar(p, 'E2_menu_combos');

  await p.click('.tarjeta[data-codigo="C007"]');
  await p.waitForSelector('#modal:not(.oculto)');
  if (await p.locator('.opcion').count()) await p.locator('.opcion').first().click(); // bebida del combo
  await pausa(600);
  await guardar(p, 'E3_detalle_combo');
  await p.click('#m-agregar');
  await pausa(400);

  // Un adicional desde "Postres y helados"
  await p.locator('.cat', { hasText: /postres/i }).click();
  await p.waitForSelector('.tarjeta[data-codigo="P014"]');
  await p.click('.tarjeta[data-codigo="P014"]');
  await p.waitForSelector('#modal:not(.oculto)');
  await p.click('#m-agregar');
  await pausa(400);
  if (await p.locator('#capa-carrito.oculto, #carrito.oculto').count()) await p.click('#abrir-carrito');
  await pausa(800);
  await guardar(p, 'E4_carrito');

  await p.click('#btn-continuar');
  await p.waitForSelector('#formas .forma');
  await p.locator('#formas .forma', { hasText: /cr[eé]dito/i }).click();
  await pausa(600);
  await guardar(p, 'E5_pago', { completa: true });

  await p.click('#btn-pagar');
  await p.waitForSelector('#procesando:not(.oculto)');
  await pausa(700);
  await guardar(p, 'E6_procesando');
  await p.waitForSelector('#fin-numero:not(:empty)', { timeout: 60000 });
  await pausa(800);
  await guardar(p, 'E7_confirmacion', { completa: true });

  // Panel
  await p.goto(`${URL_NORTE}/panel.html`, { waitUntil: 'networkidle' });
  await p.waitForFunction(() => document.querySelectorAll('#sucursales .sucursal').length >= 4, null, { timeout: 120000 });
  await pausa(800);
  await guardar(p, 'E8_panel_red', { completa: true });
  await p.click('[data-tab="pedidos"]');
  await p.waitForSelector('#tabla-pedidos tbody tr');
  await pausa(800);
  await guardar(p, 'E9_panel_pedidos');

  // Cabecera del kiosko de las otras sucursales (solo si están encendidas)
  for (const [nombre, puerto] of [['centro', 3002], ['sur', 3003], ['oeste', 3004]]) {
    try {
      await p.goto(`http://localhost:${puerto}/`, { waitUntil: 'networkidle', timeout: 8000 });
      await pausa(800);
      await guardar(p, `E10_kiosko_${nombre}`);
    } catch (_) { console.log(`  · kiosko ${nombre} (puerto ${puerto}) apagado: se omite`); }
  }
  await p.context().close();
}

// ------------------------------------------------------------------ Consultas
async function consultas(navegador) {
  console.log('Diez consultas distribuidas (panel de Norte)');
  const p = await nuevaPagina(navegador);
  await p.goto(`${URL_NORTE}/panel.html`, { waitUntil: 'networkidle' });
  await p.click('[data-tab="consultas"]');
  await p.waitForSelector('.lista-consultas button');
  // Mostrar el SQL completo (sin recorte del bloque de código)
  await p.addStyleTag({ content: '#detalle-consulta pre, #detalle-consulta code { max-height: none !important; overflow: visible !important; }' });
  for (let id = 1; id <= 10; id++) {
    await p.click(`.lista-consultas button[data-id="${id}"]`);
    await p.click('#btn-ejecutar');
    await p.waitForSelector('#resultado .resultado-info, #resultado .error-txt', { timeout: 180000 });
    await pausa(500);
    const n = String(id).padStart(2, '0');
    await guardar(p, `D_consulta${n}`, { elemento: '#detalle-consulta' });
  }
  await p.context().close();
}

// ------------------------------------------------------------------ Evidencias
function ejecutar(cmd, env = {}) {
  try { return execSync(cmd, { encoding: 'utf8', env: { ...process.env, ...env }, timeout: 180000, shell: '/bin/zsh' }); }
  catch (e) { return (e.stdout || '') + (e.stderr || e.message); }
}
const escapar = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

/** Muestra la salida real de un comando en una "terminal" y la captura. */
async function terminal(navegador, nombre, titulo, bloques) {
  const html = `<!doctype html><meta charset="utf-8"><body style="margin:0;background:#1e1e1e;font:14px/1.45 Menlo,monospace;color:#e6e6e6">
  <div style="background:#2d2d2d;padding:8px 14px;color:#bbb;font:13px -apple-system,sans-serif">● ● ●&nbsp;&nbsp;&nbsp;${escapar(titulo)}</div>
  <div style="padding:16px 20px">${bloques.map(([cmd, out]) =>
    `<div style="color:#7ee787">$ <span style="color:#fff">${escapar(cmd)}</span></div><pre style="margin:4px 0 18px;white-space:pre-wrap">${escapar(out.trim())}</pre>`).join('')}</div></body>`;
  const p = await nuevaPagina(navegador);
  await p.setViewportSize({ width: 1200, height: 120 });
  await p.setContent(html);
  await guardar(p, nombre, { completa: true });
  await p.context().close();
}

async function evidencias(navegador) {
  console.log('Evidencias de servidores, firewall y Linked Servers');
  const env = Object.fromEntries(fs.readFileSync(path.join(RAIZ, 'config', 'norte.env'), 'utf8')
    .split('\n').filter((l) => /^\w+=/.test(l)).map((l) => [l.split('=')[0], l.slice(l.indexOf('=') + 1)]));
  // Salida de sqlcmd con columnas alineadas (separador | y luego column -t)
  const sqlNorte = (q) => ejecutar(`sqlcmd -S localhost,1433 -U sa -C -I -W -s '|' -Q "${q}" | grep -v '^[-|]*$' | column -t -s '|'`, { SQLCMDPASSWORD: env.MSSQL_SA_PASSWORD });
  const RDS = 'kfc-sucursal-sur';

  await terminal(navegador, 'A1_docker_norte', 'Sucursal Norte · Docker en la Mac', [
    ['docker ps --filter name=kfc-norte', ejecutar("docker ps --filter name=kfc-norte --format 'table {{.Names}}\\t{{.Image}}\\t{{.Status}}\\t{{.Ports}}'")],
    ['sqlcmd -S localhost -Q "SELECT @@VERSION"', sqlNorte('SET NOCOUNT ON; SELECT @@SERVERNAME AS servidor, SERVERPROPERTY(\'Edition\') AS edicion, SERVERPROPERTY(\'ProductVersion\') AS version;')],
  ]);
  await terminal(navegador, 'A2_aws_rds_sur', 'Sucursal Sur · Amazon RDS for SQL Server (us-east-2)', [
    [`aws rds describe-db-instances --db-instance-identifier ${RDS}`, ejecutar(`aws rds describe-db-instances --region us-east-2 --db-instance-identifier ${RDS} --query "DBInstances[0].{Instancia:DBInstanceIdentifier,Estado:DBInstanceStatus,Motor:Engine,Version:EngineVersion,Clase:DBInstanceClass,Endpoint:Endpoint.Address,Puerto:Endpoint.Port,Publica:PubliclyAccessible,Zona:AvailabilityZone}" --output table`)],
  ]);
  await terminal(navegador, 'A3_azure_sql', 'Sucursales Centro y Oeste · Azure SQL Database (oferta gratuita)', [
    ['az sql server list -g kfc-rg', ejecutar('az sql server list -g kfc-rg --query "[].{Servidor:fullyQualifiedDomainName,Region:location,Estado:state,Admin:administratorLogin}" -o table 2>/dev/null')],
    ['az sql db list (Centro y Oeste)', ejecutar('for s in kfc-sucursal-centro-fr kfc-sucursal-oeste-fr; do az sql db list -g kfc-rg -s $s --query "[?name!=\'master\'].{Base:name,Estado:status,SKU:currentSku.name,Gratis:useFreeLimit,AlAgotar:freeLimitExhaustionBehavior,Collation:collation}" -o table 2>/dev/null; done')],
  ]);
  await terminal(navegador, 'B1_firewall_aws', 'Firewall de AWS · grupo de seguridad kfc-sql-sg (entrada TCP 1433)', [
    ['aws ec2 describe-security-groups --group-names kfc-sql-sg', ejecutar('aws ec2 describe-security-groups --region us-east-2 --filters Name=group-name,Values=kfc-sql-sg --query "SecurityGroups[0].IpPermissions[].{Protocolo:IpProtocol,Desde:FromPort,Hasta:ToPort,Origenes:join(\', \', IpRanges[].CidrIp)}" --output table')],
  ]);
  await terminal(navegador, 'B2_firewall_azure', 'Firewall de Azure SQL · reglas por IP', [
    ['az sql server firewall-rule list (Centro)', ejecutar('az sql server firewall-rule list -g kfc-rg -s kfc-sucursal-centro-fr --query "[].{Regla:name,IP:startIpAddress}" -o table 2>/dev/null')],
    ['az sql server firewall-rule list (Oeste)', ejecutar('az sql server firewall-rule list -g kfc-rg -s kfc-sucursal-oeste-fr --query "[].{Regla:name,IP:startIpAddress}" -o table 2>/dev/null')],
  ]);
  await terminal(navegador, 'C1_tablas_norte', 'KFC_SucursalNorte · tablas y registros', [
    ['sqlcmd · conteo de registros por tabla', sqlNorte("SET NOCOUNT ON; USE KFC_SucursalNorte; SELECT t.name AS tabla, SUM(p.rows) AS registros FROM sys.tables t JOIN sys.partitions p ON p.object_id = t.object_id AND p.index_id IN (0,1) GROUP BY t.name ORDER BY t.name;")],
  ]);
  await terminal(navegador, 'C2_linked_servers', 'Linked Servers configurados en Norte (sys.servers)', [
    ['SELECT ... FROM sys.servers WHERE is_linked = 1', sqlNorte('SET NOCOUNT ON; SELECT name AS linked_server, provider, data_source, catalog, is_rpc_out_enabled AS rpc_out FROM sys.servers WHERE is_linked = 1;')],
    ['SELECT ... FROM sys.linked_logins', sqlNorte("SET NOCOUNT ON; SELECT s.name AS linked_server, ISNULL(SUSER_NAME(l.local_principal_id), '(todos)') AS login_local, l.remote_name AS login_remoto FROM sys.linked_logins l JOIN sys.servers s ON s.server_id = l.server_id WHERE s.is_linked = 1 ORDER BY s.name;")],
  ]);
  await terminal(navegador, 'C3_test_linked', 'Prueba de los Linked Servers desde Norte', [
    ['EXEC sp_testlinkedserver + conteo remoto', sqlNorte("SET NOCOUNT ON; EXEC sp_testlinkedserver N'SUCURSAL_CENTRO'; EXEC sp_testlinkedserver N'SUCURSAL_SUR'; EXEC sp_testlinkedserver N'SUCURSAL_OESTE'; SELECT 'Norte (local)' AS sucursal, COUNT(*) AS pedidos FROM KFC_SucursalNorte.dbo.Pedido UNION ALL SELECT 'Centro (Azure)', COUNT(*) FROM SUCURSAL_CENTRO.KFC_SucursalCentro.dbo.Pedido UNION ALL SELECT 'Sur (AWS)', COUNT(*) FROM SUCURSAL_SUR.KFC_SucursalSur.dbo.Pedido UNION ALL SELECT 'Oeste (Azure)', COUNT(*) FROM SUCURSAL_OESTE.KFC_SucursalOeste.dbo.Pedido;")],
  ]);
}

// ------------------------------------------------------------------ Pruebas
/** Agrega el Combo 2 Presas al carrito y avanza a la pantalla de pago. */
async function hastaPago(p) {
  await p.goto(URL_NORTE, { waitUntil: 'networkidle' });
  await p.click('.btn-rojo-xl[data-consumo="LLEVAR"]');
  await p.waitForSelector('.tarjeta[data-codigo="C001"]');
  await p.click('.tarjeta[data-codigo="C001"]');
  await p.waitForSelector('#modal:not(.oculto)');
  if (await p.locator('.opcion').count()) await p.locator('.opcion').first().click();
  await p.click('#m-agregar');
  await pausa(400);
  if (await p.locator('#capa-carrito.oculto').count()) await p.click('#abrir-carrito');
  await p.click('#btn-continuar');
  await p.waitForSelector('#formas .forma');
}

async function pruebas(navegador) {
  console.log('Pruebas de integración (sucursal Norte)');
  const env = Object.fromEntries(fs.readFileSync(path.join(RAIZ, 'config', 'norte.env'), 'utf8')
    .split('\n').filter((l) => /^\w+=/.test(l)).map((l) => [l.split('=')[0], l.slice(l.indexOf('=') + 1)]));
  const sqlNorte = (q) => ejecutar(`sqlcmd -S localhost,1433 -U sa -C -I -W -s '|' -Q "${q}" | grep -v '^[-|]*$' | column -t -s '|'`, { SQLCMDPASSWORD: env.MSSQL_SA_PASSWORD });
  const api = (cuerpo) => ejecutar(`curl -s -w '\\nHTTP %{http_code}' -X POST ${URL_NORTE}/api/pedidos -H 'Content-Type: application/json' -d '${JSON.stringify(cuerpo)}'`);

  // Prueba 2: pago en efectivo en caja -> pedido y pago PENDIENTE
  let p = await nuevaPagina(navegador);
  await hastaPago(p);
  await p.locator('#formas .forma', { hasText: /efectivo/i }).click();
  await p.click('#btn-pagar');
  await p.waitForSelector('#fin-numero:not(:empty)', { timeout: 60000 });
  await pausa(800);
  await guardar(p, 'F1_pago_efectivo', { completa: true });
  const numero = (await p.textContent('#fin-numero')).trim();
  await p.context().close();
  await terminal(navegador, 'F1b_pago_efectivo_bd', `Prueba: pago en efectivo · pedido ${numero}`, [
    [`SELECT ... FROM vw_PedidosResumen WHERE numero_pedido = '${numero}'`, sqlNorte(`SET NOCOUNT ON; SELECT numero_pedido, total, estado AS estado_pedido, forma_pago, estado_pago FROM KFC_SucursalNorte.dbo.vw_PedidosResumen WHERE numero_pedido = '${numero}';`)],
  ]);

  // Prueba 3: cédula inválida -> rechazada en la pantalla y en el Backend
  p = await nuevaPagina(navegador);
  await hastaPago(p);
  await p.click('[data-fact="DATOS"]');
  await p.locator('#formas .forma', { hasText: /cr[eé]dito/i }).click(); // con forma de pago elegida, solo la cédula bloquea el pago
  await p.fill('#cli-id', '1234567890');
  await p.fill('#cli-nombres', 'Cliente de prueba');
  await pausa(600);
  await guardar(p, 'F2_cedula_invalida', { completa: true });
  await p.context().close();
  await terminal(navegador, 'F2b_cedula_invalida_api', 'Prueba: cédula inválida enviada directamente al Backend', [
    ['POST /api/pedidos  (identificación 1234567890)', api({ tipo_consumo: 'LLEVAR', cliente: { identificacion: '1234567890', nombres: 'Cliente de prueba' }, items: [{ tipo: 'COMBO', codigo: 'C001', cantidad: 1 }], pago: { id_forma_pago: 1 } })],
  ]);

  // Prueba 4: pedido mayor al stock -> error y rollback (stock y pedidos sin cambios)
  const estado = () => sqlNorte("SET NOCOUNT ON; SELECT (SELECT stock FROM KFC_SucursalNorte.dbo.Producto WHERE codigo = 'P003') AS stock_P003, (SELECT COUNT(*) FROM KFC_SucursalNorte.dbo.Pedido) AS pedidos;");
  const antes = estado();
  const intento = api({ tipo_consumo: 'LLEVAR', cliente: null, items: [{ tipo: 'PRODUCTO', codigo: 'P003', cantidad: 20 }], pago: { id_forma_pago: 2, referencia: 'AUT-PRUEBA' } });
  await terminal(navegador, 'F3_stock_insuficiente', 'Prueba: pedido mayor al stock (20 × Alitas Hot x6) · transacción revertida', [
    ['Estado antes', antes],
    ['POST /api/pedidos  (P003 × 20)', intento],
    ['Estado después (sin cambios: ROLLBACK)', estado()],
  ]);
}

/** La máquina Centro (Azure SQL, sin Linked Servers salientes) consulta la red vía el coordinador Norte. */
async function coordinador(navegador) {
  console.log('Nodo coordinador (panel de la máquina Centro)');
  const p = await nuevaPagina(navegador);
  await p.goto('http://localhost:3002/panel.html', { waitUntil: 'networkidle' });
  await p.click('[data-tab="consultas"]');
  await p.waitForSelector('.lista-consultas button');
  await p.addStyleTag({ content: '#detalle-consulta pre, #detalle-consulta code { max-height: none !important; overflow: visible !important; }' });
  await p.click('.lista-consultas button[data-id="2"]');
  await p.click('#btn-ejecutar');
  await p.waitForSelector('#resultado .resultado-info, #resultado .error-txt', { timeout: 180000 });
  await pausa(500);
  await guardar(p, 'G1_coordinador_centro', { elemento: '#detalle-consulta' });
  await p.context().close();
}

(async () => {
  fs.mkdirSync(SALIDA, { recursive: true });
  const navegador = await chromium.launch();
  try {
    if (secciones.includes('interfaz')) await interfaz(navegador);
    if (secciones.includes('consultas')) await consultas(navegador);
    if (secciones.includes('evidencias')) await evidencias(navegador);
    if (secciones.includes('pruebas')) await pruebas(navegador);
    if (secciones.includes('coordinador')) await coordinador(navegador);
  } finally { await navegador.close(); }
  console.log('Listo:', path.relative(RAIZ, SALIDA));
})().catch((e) => { console.error(e); process.exit(1); });
