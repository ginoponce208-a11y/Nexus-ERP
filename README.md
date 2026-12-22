# NEXUS ERP

Demostración interactiva de gestión comercial para **Nexus Technology**, una tienda ficticia de tecnología con tres sucursales en Lima. El proyecto permite seguir una venta desde el catálogo hasta el cierre de caja y consultar sus efectos en inventario, finanzas y analítica.

![Panel principal de la demostración](docs/dashboard-1920.png)

## Ejecutar en local

Requiere Node.js 22.12 o superior y npm. El desarrollo se verificó con Node.js 24 y npm 11. Desde la raíz del proyecto, ejecuta los siguientes comandos.

```sh
npm ci
npm run dev
```

Abre [NEXUS ERP en tu equipo](http://127.0.0.1:5187/). Si el puerto está ocupado, usa la dirección que imprima Vite. Para mantener la misma demostración al volver, conserva el navegador, el perfil y el origen, incluido el puerto.

## Acceso para entrevistas

Elige un perfil con un clic. Los datos de acceso precargados son ficticios. Nunca introduzcas una contraseña real ni datos personales. La opción de recordar conserva el identificador del perfil en este navegador.

| Perfil | Recorrido sugerido |
| --- | --- |
| Administrador | Dashboard, indicadores, compras, caja, informes y configuración |
| Vendedor | Punto de venta, existencias disponibles, clientes y ventas propias |
| Almacenero | Productos, marcas, categorías, movimientos, almacenes y proveedores |

También puedes probar los perfiles Gerente y Cajero desde **Usuarios y roles**. La matriz de permisos se aplica en la interfaz. Para volver a elegir un perfil, abre el avatar y cierra sesión.

![Ingreso a Nexus](docs/login-1366.png)

## Recorrido de cinco minutos

1. Entra como administrador. Compara Lima Centro, San Juan de Lurigancho y Miraflores con el selector superior. Elige una sucursal antes de vender.
2. En **Productos** busca un SKU o crea una referencia con stock. Abre los tres puntos para ver el Kardex, duplicarla o editarla.
3. Pulsa **Nueva venta**, agrega dos artículos y aplica un descuento en soles. Prueba un efectivo insuficiente y luego un pago mixto. Descarga el ticket.
4. Revisa la operación en **Ventas**, **Movimientos de stock** y **Caja**. Al anular o devolver la operación completa, el sistema repone las unidades y revierte los importes por medio de pago.
5. Crea una cotización en **Cotizaciones** y conviértela en una venta. Desde **Órdenes de compra**, recibe un pedido a crédito y liquídalo en **Cuentas por pagar**.
6. Compara los reportes de ventas y ganancias. Prueba «¿Cuánto vendimos hoy?» en **Nexus AI** y consulta la estimación de los próximos 30 días.

![Punto de venta](docs/pos-1366.png)

Otras capturas reales muestran el [catálogo](docs/productos-1366.png), el [panel oscuro](docs/oscuro-1920.png), el [carrito móvil](docs/pos-375.png) y el [asistente](docs/ai-1366.png).

## Funcionalidades y datos iniciales

- 27 vistas agrupadas en siete áreas, con búsqueda global, notificaciones, auditoría, tema oscuro y navegación adaptable.
- 84 productos con ilustraciones SVG originales, 17 categorías, 17 marcas, 50 clientes, 15 proveedores y 12 empleados. Se pueden cargar imágenes locales PNG, JPEG o WebP de hasta 1,5 MB.
- Tres sucursales con un almacén y una caja por sede. Historial reproducible de 365 días con más de 500 ventas, 102 compras recibidas, órdenes en tránsito, cotizaciones, cuentas, gastos, ingresos y cierres.
- Inventario con transferencias, ajustes, entradas, salidas, daños, devoluciones, alertas y trazabilidad del saldo antes y después.
- POS con lector que emula un teclado y envía Enter, pagos simulados por efectivo, Yape, Plin, tarjeta, transferencia y combinación de efectivo con un medio digital.
- Reportes diarios y mensuales, por vendedor, categoría, demanda de productos, stock, compras, ganancias, gastos y rendimiento de sucursales. Exportación a Excel y PDF. Impresión mediante el visor PDF del navegador.
- Chat con historial y reglas locales, proyección estadística y sugerencias de reposición por producto.

## Criterios de cálculo

Los precios del catálogo se ingresan antes del impuesto. Se almacenan importes en centavos y la tasa en puntos básicos. El descuento reduce la base gravable. La utilidad bruta descuenta el costo registrado en el momento de la venta y excluye el impuesto. El resultado operativo estimado suma ingresos adicionales y resta gastos operativos. El flujo neto incluye compras, cobros, pagos y retiros. El arqueo físico considera exclusivamente el fondo inicial y los movimientos en efectivo.

El resumen diario y mensual usa la fecha de Lima. Los gráficos y la utilidad del panel siguen el periodo elegido. Las existencias corresponden al saldo actual. El directorio de clientes es compartido. La vista consolidada agrega las sucursales. Las operaciones que requieren una sede usan la indicada en pantalla, con la sucursal predeterminada como respaldo.

Las estimaciones combinan, a partes iguales, el promedio de los últimos siete días completos y la tendencia lineal de los últimos 60. Requieren ventas en al menos 14 días. La reposición considera las unidades vendidas en 30 días y el stock mínimo. Son cálculos orientativos, sin estimaciones de precisión.

## Arquitectura

| Directorio | Responsabilidad |
| --- | --- |
| `src/features` | Vistas y formularios por área de negocio |
| `src/components` | Controles compartidos, navegación, tablas y gráficos |
| `src/services` | Operaciones comerciales, cálculos, reportes, alertas y asistente |
| `src/database` | Catálogo, semilla determinista y repositorio Dexie |
| `src/stores` | Sesión, preferencias de interfaz y coordinación de cambios con Zustand |
| `src/types`, `src/utils`, `src/routes` | Contratos, formatos y mapa de navegación |
| `src/tests`, `e2e` | Pruebas de dominio, persistencia y flujos de navegador |

React y TypeScript estricto sobre Vite, React Router con hash, Tailwind CSS, componentes shadcn/ui adaptados con Radix, Lucide, Motion y Recharts. React Hook Form y Zod validan el acceso. Los formularios comerciales combinan controles HTML y reglas de dominio. TanStack Table organiza las tablas. Las fechas usan date-fns y America/Lima. ExcelJS y jsPDF se cargan al exportar.

Dexie guarda un estado versionado en IndexedDB. Cada escritura lee la versión vigente y aplica los cambios dentro de una transacción. Si falla una validación o aparece un conflicto entre pestañas, se descarta la operación. El navegador conserva los registros hasta que se borren los datos del sitio. **Configuración → Restablecer datos de demostración** regenera la semilla tras confirmar.

El contrato `Repository` separa el almacenamiento de las vistas. Una evolución a REST requerirá convertir las funciones de cambio locales en comandos serializables y ejecutar las reglas y transacciones en el servidor. El contrato `Assistant` permite sustituir el motor local desde un servicio seguro. No se incluyen claves, pagos reales, validación fiscal ni autenticación de servidor. Los comprobantes son de demostración y carecen de valor fiscal.

## Verificación

```sh
npm run lint
npm test
npm run build
npm run e2e
npm run preview
```

Vitest usa fake-indexeddb con una base aislada. Las pruebas Playwright inician Vite si es necesario y usan Edge instalado en Windows. Para usar Chromium de Playwright, instala el navegador compatible y define la variable de entorno `PW_CHANNEL` con el valor `chromium`. Las pruebas generan capturas en `docs/` para cuatro tamaños de pantalla.

## Alojamiento estático

`npm run build` produce `dist/`. La base relativa y las rutas con hash permiten servir su contenido en un subdirectorio de GitHub Pages o en Vercel. Configura la compilación con `npm run build` y el directorio de salida `dist`. Cada origen tendrá su propia demostración. No se necesita un servidor de aplicaciones.

## Alcance

El histórico y las imágenes locales se guardan en una instantánea diseñada para el volumen de una demostración. No hay sincronización entre dispositivos. Las devoluciones son completas, las cuentas se liquidan en una operación y el cambio de moneda modifica el símbolo sin convertir importes. Las proyecciones y el asistente funcionan sin llamadas externas. Las existencias y los accesos de esta maqueta no son adecuados para gestionar una empresa real.
