# Avance de NEXUS ERP

Carpeta inicial vacía. Node 24 y npm 11 disponibles.

| Fase | Estado |
| --- | --- |
| 1. Base, identidad, navegación y dashboard | Completada. Perfiles de acceso, navegación y gráficos verificados en Edge |
| 2. Persistencia y catálogo | Completada. Alta, traslado, existencias por sede y recuperación tras recargar verificados |
| 3. Operaciones comerciales | Completada. Cobro, cambio, pago mixto, anulación y conversión de cotizaciones verificados |
| 4. Abastecimiento y sedes | Completada. Recepción única y registro de deuda verificados |
| 5. Finanzas y administración | Completada. Liquidación, cierre, apertura y acceso por rol verificados |
| 6. Informes y asistente | Completada. Descargas PDF y Excel, preguntas locales y proyecciones verificadas |
| 7. Verificación y documentación | Completada. README, capturas y compilación estática en dist/ |

## Verificación del 21 de diciembre de 2026

- `npm run build` finalizó con código 0. Vite omitió dos anotaciones de optimización en comentarios de Zod. Los gráficos se cargan por separado y las bibliotecas de exportación se solicitan al descargar.
- `npm run lint` terminó sin errores ni advertencias.
- `npm test` pasó 16 pruebas. Incluyen importes, pagos, descuentos, stock, recepción, anulación, caja, catálogo, permisos, filtros, asistente, proyecciones, conciliación por categoría y persistencia con reversión transaccional.
- `npm run e2e` pasó 8 pruebas en Microsoft Edge con 4 resoluciones (375 × 812, 768 × 1024, 1366 × 768 y 1920 × 1080). Se comprobó la navegación por 27 módulos sin desbordamiento horizontal de la página. Se guardaron 24 capturas en `docs/`.
- Se verificaron en navegador el carrito móvil, el pago con Yape, el pago mixto, la confirmación de una cotización, los archivos descargables, el traslado de stock, el restablecimiento de datos y el ciclo de caja.
- Se corrigieron el stock inicial insuficiente antes de una recepción futura, la distribución de descuentos e impuestos, el filtro móvil, el borde del gráfico circular y la confirmación visual de la venta convertida.

## Para retomar

1. Ejecutar `npm ci` si faltan dependencias y `npm run dev`. La dirección configurada es http://127.0.0.1:5187/.
2. Revisar el recorrido sugerido en `README.md`. Para repetir las pruebas de navegador se requiere Edge o Chromium compatible.
3. Conservar el origen de navegación para retener IndexedDB. Las pruebas usan perfiles aislados.

## Límites y pendientes

- La impresión depende del visor PDF. Falta comprobarla con impresoras físicas A4 y térmicas. La navegación se probó con tamaños de ventana emulados en Edge. Queda validar dispositivos físicos y otros motores de navegador.
- Las devoluciones y liquidaciones son completas. El pago mixto combina efectivo y un medio digital. La moneda es una preferencia de presentación, sin cambio de divisas.
- IndexedDB usa una instantánea transaccional local. Antes de operar con datos reales harían falta una API, permisos verificados en servidor, persistencia multiusuario y una estrategia de respaldo.
- El asistente usa reglas y las proyecciones usan estadística descriptiva y regresión. No hay pagos reales ni integración fiscal.
- No se publicó el proyecto ni se conectó GitHub.
