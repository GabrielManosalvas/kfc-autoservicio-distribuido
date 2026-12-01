# Capturas para el informe

Todas las capturas se generan automáticamente con Playwright y se guardan en `docs/capturas/`:

```bash
cd tools/capturas && npm install && npx playwright install chromium-headless-shell
node capturas.js                      # todo
node capturas.js interfaz             # solo kiosko y panel (registra un pedido de prueba en Norte)
node capturas.js consultas evidencias # consultas y evidencias de infraestructura
```

Requisitos: Docker `kfc-norte` encendido, backend de Norte (`npm run norte`), RDS disponible, y las CLI `aws` y `az` con sesión iniciada.

## A. Servidores (una sucursal local y tres en la nube)
| Archivo | Contenido |
|---|---|
| `A1_docker_norte.png` | Contenedor `kfc-norte` (SQL Server 2022 en Docker) y versión del motor |
| `A2_aws_rds_sur.png` | Instancia Amazon RDS `kfc-sucursal-sur`: motor, clase, endpoint, puerto, acceso público |
| `A3_azure_sql.png` | Servidores y bases de Azure SQL (Centro y Oeste) con la oferta gratuita |

## B. Firewall
| Archivo | Contenido |
|---|---|
| `B1_firewall_aws.png` | Grupo de seguridad `kfc-sql-sg`: TCP 1433 solo desde IPs autorizadas |
| `B2_firewall_azure.png` | Reglas de firewall de los servidores Azure SQL |

## C. Bases de datos y Linked Servers
| Archivo | Contenido |
|---|---|
| `C1_tablas_norte.png` | Tablas de `KFC_SucursalNorte` y número de registros |
| `C2_linked_servers.png` | `sys.servers` (proveedor, origen, catálogo, RPC OUT) y `sys.linked_logins` |
| `C3_test_linked.png` | `sp_testlinkedserver` y conteo remoto de pedidos de las 4 sucursales |

## D. Las 10 consultas distribuidas
`D_consulta01.png` … `D_consulta10.png`: SQL completo, tiempo de ejecución y resultado, ejecutadas desde el panel de la sucursal Norte.

## E. Interfaces gráficas
| Archivo | Pantalla |
|---|---|
| `E1_inicio.png` | Bienvenida del autoservicio |
| `E2_menu_combos.png` | Menú de combos |
| `E3_detalle_combo.png` | Contenido de un combo y elección de bebida |
| `E4_carrito.png` | Carrito con combo y adicional |
| `E5_pago.png` | Facturación y forma de pago |
| `E6_procesando.png` | Pago con tarjeta (simulación) |
| `E7_confirmacion.png` | Número de pedido y ticket |
| `E8_panel_red.png` | Panel: estado de las 4 sucursales y Linked Servers |
| `E9_panel_pedidos.png` | Panel: pedidos de la sucursal |
| `E10_kiosko_*.png` | (opcional) Cabecera del kiosko de Centro, Sur y Oeste si sus backends están encendidos |

> La carpeta `docs/capturas/interfaz/` contiene capturas de una versión anterior de la interfaz; puede eliminarse.
