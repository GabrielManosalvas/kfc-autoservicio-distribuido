# Sistema distribuido de sucursales KFC con máquinas de autoservicio

Proyecto del segundo parcial de **Bases de Datos**: diseño, modelado e implementación de un sistema distribuido de bases de datos para vender combos en sucursales con autoservicio. Cada sucursal tiene su propio **servidor SQL Server, Backend y Frontend**, y las sucursales se comunican mediante **Linked Servers**.

![Arquitectura](docs/diagramas/arquitectura.png)

**Repositorio (privado):** https://github.com/GabrielManosalvas/kfc-autoservicio-distribuido

## Tecnologías
- **Base de datos:** Microsoft SQL Server 2019/2022 (T-SQL, Linked Server, OPENQUERY, EXEC AT)
- **Backend:** Node.js 18+, Express, mssql
- **Frontend:** HTML5, CSS3 y JavaScript (sin frameworks)
- **Infraestructura:** 3 servidores Windows en la red 192.168.10.0/24, Firewall de Windows

## Estructura
```
Proyecto/
├── backend/                  API REST (Node.js + Express)
│   ├── src/server.js         servidor y manejo de errores
│   ├── src/db.js             conexión al SQL Server local
│   ├── src/consultas.js      las 10 consultas distribuidas (plantillas)
│   └── src/routes/           catálogo, pedidos, red, consultas distribuidas
├── frontend/
│   ├── index.html            pantalla de autoservicio (cliente)
│   └── panel.html            panel de la red y consultas distribuidas
├── database/
│   ├── sucursal_norte/ sucursal_centro/ sucursal_sur/
│   │   ├── 01_crear_base_datos.sql
│   │   ├── 02_insertar_datos.sql
│   │   ├── 03_seguridad_logins.sql
│   │   ├── 04_linked_servers.sql
│   │   └── 05_consultas_distribuidas.sql
├── config/                   firewall, pruebas de red, inicio rápido
├── tools/generar-sql.js      regenera todos los scripts SQL (p. ej. si cambian las IP)
└── docs/                     informe, presentación, diagramas y guías
```

## Despliegue actual: 4 sucursales (local + AWS + Azure)

Arranque del backend por sucursal: `npm run norte` (3000), `npm run centro` (3002), `npm run sur` (3003), `npm run oeste` (3004).
Para registrar una sucursal nueva en bases ya cargadas: `database/actualizar_directorio_sucursales.sql`.

| Sucursal | Dónde | Servidor | Notas |
|---|---|---|---|
| Norte | Docker en la Mac (`kfc-norte`, SQL Server 2022 Developer) | `localhost,1433` | Ejecuta las 10 consultas distribuidas: llega a AWS y a Azure. Clave SA en `config/norte.env` (no se sube). |
| Sur | **AWS RDS** for SQL Server Express (us-east-2) | `kfc-sucursal-sur.ctia6k2gu61w.us-east-2.rds.amazonaws.com` | Grupo de seguridad `kfc-sql-sg`. Linked Server a Centro OK. Ver [docs/GUIA_AWS_RDS.md](docs/GUIA_AWS_RDS.md). |
| Centro | **Azure SQL Database**, oferta gratuita con AutoPause (France Central) | `kfc-sucursal-centro-fr.database.windows.net` | Grupo `kfc-rg`. Solo es destino: Azure SQL Database no admite Linked Servers salientes. Usuarios contenidos. |
| Oeste | **Azure SQL Database**, oferta gratuita con AutoPause (France Central) | `kfc-sucursal-oeste-fr.database.windows.net` | Grupo `kfc-rg`. Igual que Centro (solo destino). |

Limitaciones: las sucursales en la nube no pueden conectarse *hacia* Norte (está detrás de NAT, sin puerto abierto). Los firewalls de RDS y Azure solo permiten la IP pública del laboratorio y la de RDS.

Lecciones de la integración: las claves no pueden contener partes del usuario (política de Azure); `MSOLEDBSQL` 18 de RDS solo acepta `Encrypt=yes/no`; sin `User ID` en `@provstr` el Linked Server falla con el Msg 7416.

## Puesta en marcha rápida
1. Configure red, SQL Server y firewall: [docs/GUIA_CONFIGURACION.md](docs/GUIA_CONFIGURACION.md).
2. En cada sucursal, ejecute en SSMS los scripts 01 → 05 de su carpeta `database/sucursal_xxx`.
3. En cada sucursal:
   ```bash
   cd backend
   cp .env.example .env     # ajuste SUCURSAL_ID y DB_NOMBRE
   npm install
   npm start
   ```
4. Autoservicio: `http://localhost:3000/` · Panel: `http://localhost:3000/panel.html`

## Funcionalidades
- Compra completa en el autoservicio: comer aquí o para llevar, combos con su contenido, productos adicionales, carrito, factura con cédula/RUC validada o consumidor final, pago (efectivo en caja, tarjeta de crédito o débito, QR), número de pedido y ticket.
- El pedido se registra con el procedimiento `sp_RegistrarPedido` en **una transacción local**: valida precios y stock, descuenta inventario (también los componentes de los combos), calcula el IVA del 15 % y registra el pago. La sucursal vende aunque las demás estén desconectadas.
- El panel muestra el estado de cada sucursal (prueba de Linked Server en vivo) y ejecuta las **10 consultas distribuidas**.

## Las 10 consultas distribuidas (se generan para todas las sucursales)
| # | Consulta | Técnica |
|---|---|---|
| 1 | Consolidado de pedidos de las tres sucursales | UNION ALL con nombres de 4 partes |
| 2 | Ventas y ticket promedio por sucursal | CTE + GROUP BY |
| 3 | Top 5 de combos más vendidos en la red | JOIN remoto + agregación |
| 4 | Recaudación por forma de pago y sucursal | Función de ventana |
| 5 | Productos adicionales más pedidos | JOIN distribuido |
| 6 | Inventario comparativo y alerta de stock | JOIN entre 3 servidores |
| 7 | Diferencias de precios de combos | JOIN distribuido |
| 8 | Clientes que compraron en más de una sucursal | HAVING + STRING_AGG |
| 9 | Horas pico de la red | OPENQUERY |
| 10 | Sincronización de precios | EXEC (...) AT (escritura remota) |

## Credenciales de laboratorio
| Login | Clave | Uso |
|---|---|---|
| `kfc_app` | `Autoservicio#2026` | Backend → SQL Server local |
| `kfc_link` | `Enlace#Red2026` | Linked Server → SQL Server remoto |

> Son credenciales de laboratorio. En producción deben cambiarse y guardarse fuera del repositorio.

## Imágenes de producto
Las fotos de `frontend/img/productos/` provienen de kfc.com.ec y se usan **exclusivamente con fines académicos** (proyecto universitario, sin fines comerciales). No publicar este proyecto con esas imágenes en repositorios o sitios públicos. Los productos sin foto (puré, pan, pie) usan ilustraciones SVG propias (`frontend/js/iconos.js`).
