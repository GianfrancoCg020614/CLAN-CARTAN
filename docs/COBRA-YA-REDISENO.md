# Rediseño de Cobra Ya

## Auditoría de la base V460

El portal se sirve como HTML, CSS y JavaScript en Cloudflare Pages. Cobra Ya reutiliza la sesión y la billetera de Clan Cartan. El navegador obtiene clientes, préstamos, cuotas, abonos, historial y reportes a través de RPC de Supabase. Las consultas aplican propiedad y activación. Las operaciones de escritura mantienen sus protecciones de concurrencia e idempotencia.

- `scripts/cobra-v371.js` construye la navegación, el panel, las fichas y los formularios. Ya existen búsqueda con espera de 250 ms, paginación, filtros, moneda por préstamo, agenda, comprobantes y vista previa de WhatsApp.
- `scripts/cobra-v372-tools.js` contiene utilidades de fechas, mensajes y representación exacta de importes. Las migraciones V371 y V372 contienen las consultas del módulo. V411 y V416 desarrollan las reglas de fecha de inicio y las correcciones.
- `styles/cobra-v371.css` contiene las reglas del módulo. `styles/v411-platform.css` y `styles/stream-premium.css` también intervienen en su presentación. Conviene concentrar el acabado nuevo en reglas con alcance exclusivo de Cobra Ya.
- `assets/logo-cobraya-v304.avif`, `assets/clan-cartan-brand-original.webp` y `assets/panel-cobra-andes-v451.webp` son los recursos oficiales disponibles para la interfaz.
- El tablero consulta indicadores y billetera en paralelo, después carga el listado. Medir cuánto tarda cada tramo y cuántas veces se repite antes de cambiar la estrategia. El listado descarta respuestas obsoletas. Conviene verificar cancelaciones y reentradas antes de emplear caché.
- Los abonos históricos se aplican a cuotas. La aplicación no dispone de un desglose contable entre capital recuperado e interés recibido. Los gráficos pueden representar abonos registrados, capital prestado e interés pactado. Mostrar interés recibido requiere una regla contable aprobada y trazable.
- Los importes de monedas distintas conservan sus totales separados. El acceso y la suscripción se conservan en los flujos actuales.

## Etapas y criterio de salida

1. Auditoría y diagnóstico. Referencia Git de la versión publicada e inventario de datos y operación.
2. Sistema visual. Colores semánticos, marcas oficiales y componentes compatibles con ambos temas.
3. Dashboard. Cartera, billetera, indicadores, acciones rápidas y listado conectados a sus datos.
4. Detalle. Jerarquía de importes, cliente, fechas, acciones, cronograma e historial.
5. Clientes. Búsqueda, contacto, préstamos e historial.
6. Cobros y abonos. Confirmación, envío único y actualización consistente.
7. Vencimientos. Categorías y filtros sobre las fechas vigentes del servidor.
8. Reportes. Gráficos por periodo y moneda, con origen verificable.
9. Rendimiento. Medición inicial y final, reducción de solicitudes y trabajo visual repetido.
10. Pruebas. Regresión por rol, aislamiento, concurrencia, móvil, teclado y ambos temas.
11. Publicación. Validaciones aprobadas, despliegue autorizado y verificación en el dominio.

Las pruebas de abonos y permisos se ejecutan únicamente con datos locales de prueba.

## Reporte mensual y medición local

La respuesta de `cy372_financials` agrega una serie de capital por mes de inicio y cobros por mes de abono, dentro del periodo seleccionado y por moneda. Usa los importes de capital vigentes y las fechas registradas. La información permite comparar flujos mensuales. Los saldos históricos de cierre requerirían una fuente contable histórica.

La migración V465 conserva la firma, los permisos, el modo invocador y las reglas de alcance por propietario. No altera tablas ni movimientos. Se debe aplicar antes de activar la versión web para que aparezca la serie mensual.

En PostgreSQL 16 local con datos de prueba, 30 ejecuciones del informe anterior tomaron 1.330 s y el informe con serie mensual tomó 1.402 s. La diferencia observada fue de unos 2,4 ms por consulta. Reportes sigue usando una solicitud por periodo. Esta medición es de base de datos local. El rendimiento del dominio público queda por medir después del despliegue.
