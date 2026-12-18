# Rediseño visual de Stream Bull’s

## Inventario previo

Base revisada en Git: `9f019b9986bc7c0ab8198e065ff6be1a0cfd7b94`. La referencia local `restore/pre-rediseño-stream` apunta a esa versión.

La aplicación usa HTML, CSS y JavaScript nativo. `index.html` monta la portada, tienda, autenticación y módulos existentes. El panel por rol vive en `scripts/v166-portal-roles.js`. Los módulos operativos, el catálogo y las herramientas de cuenta añaden sus vistas al mismo portal. Cloudflare sirve el frontend. Supabase expone Auth, RPC, tablas y Storage a través de las integraciones existentes. El alcance de esta rama es presentación.

| Área | Inventario de controles y acciones | Implementación de origen |
| --- | --- | --- |
| Portada y cuenta | Entrar, crear cuenta, cambiar tema y moneda, acceder a cada negocio, volver al portal, menú, actualizar, abrir perfil y soporte | `index.html`, `v217-home.js`, `v166-portal-roles.js` |
| Panel y roles | Inicio, menú, operaciones, compras, ventas, publicaciones, catálogos, billetera, perfil, soporte, entregas, códigos, correos, solicitudes, administración, bonos y referidos | `v166-portal-roles.js`, `v308-panel-navigation.js`, `v394-account-admin.js` |
| Inicio Stream | Indicadores de pedidos y publicaciones según rol, accesos a solicitudes y entregas, cuentas y perfiles, agenda, filtros, paginación, registros, renovaciones, pagos, historial y WhatsApp | `v166-portal-roles.js`, `v195-streambulls-live.js` |
| Cuentas externas | Activación, renovación, cortesía administrativa, registrar/modificar cuenta, opciones de servicio y correo, método de pago, buscar y filtrar, desplegar ficha, copiado de accesos, avisos, revelar secretos, perfiles, cupos, datos ChatGPT, cobrar, mover, renovar, archivar y ver historial | `v166-portal-roles.js`, RPC externos V430–V455 |
| Catálogo | Buscar, sugerencias, limpiar, filtros, paginar, abrir flyer y ficha, proveedor, términos, precio público y distribuidor, USD referencial, disponibilidad, comprar, ingresar y contacto | `v169-catalogo-unico.js`, `v170-flyers-stream.js`, `v391-usd-reference.js`, RPC de catálogo y Storage |
| Proveedor y pedidos | Alta con logo e ID, publicar, modificar, precios, imágenes, condiciones, ver acceso, entregar, soporte, avisos y renovación según disponibilidad | `v166-portal-roles.js`, `v318-delivery-codes.js`, `v398-support.js` |
| Billetera y administración | Movimientos, recargas, verificación, auditoría, fondos, aprobaciones, cortesías, bonos, permisos y liquidación | `v166-portal-roles.js`, `v320-finance.js`, `v321-recharges.js`, `v409-courtesy.js` |
| Otros negocios | Clientes, préstamos y cobranza en Cobra Ya. Carritos, contratos y movimientos en Mi Cochera. Inmuebles, ocupantes, medidores, cobros e historial en Mi Alquiler | `cobra-v371.js`, `v158-mi-cochera.js`, `v161-*.js` |

Identifiqué variaciones de contraste y espaciado entre el panel y la tienda, encabezados grandes en móvil, estados de cupos poco jerarquizados y formularios con columnas estrechas. Los resultados y los flyers existentes deben seguir usando las mismas respuestas del servidor. La navegación conserva sus controles, jerarquía y condiciones de acceso. Los temas existentes de día y noche se respetan.

La rama usa las cuatro referencias que el usuario compartió después del inventario inicial. El panel, el catálogo, las fichas y los estados toman de ellas el contraste, la jerarquía y los acentos por servicio. El menú móvil conserva la navegación existente por rol.

## Cambios implementados

- `styles/stream-premium.css` centraliza colores, bordes, superficies, tipografía y elevación para ambos temas. Presenta el panel de Stream Bull’s, la navegación existente, el catálogo público y las fichas de cuentas. Los demás negocios reciben los tokens comunes en sus superficies.
- `scripts/stream-premium-visual.js` genera una marca visual neutral y accesible para cada servicio. Si un nombre no tiene recurso registrado en el mapa, se muestra un monograma junto al nombre que ya ofrece la interfaz.
- `scripts/v166-portal-roles.js` monta las marcas en las pestañas existentes y en la cabecera de las fichas. La barra de cupos usa el cálculo de disponibilidad existente. Se omite cuando la cuenta tiene cupos ilimitados o carece de vigencia.
- `scripts/v169-catalogo-unico.js` coloca el logo de servicio junto a la categoría. La imagen comercial, logo del proveedor, descripción, precio y acciones mantienen sus fuentes y controles.
- `styles/v217-home.css` usa versiones WebP de 760 px de los cuatro logos de portada. `scripts/v166-portal-roles.js` reaprovecha la versión optimizada del logo de Stream Bull’s en su encabezado. Los archivos AVIF originales siguen en el repositorio.
- `index.html` y `scripts/v151-portal-polish.js` cargan los recursos de interfaz de la candidata V456 con su invalidación de caché.
- `assets/stream-service-icons.svg` reúne los logotipos vectoriales locales de Netflix, YouTube, ChatGPT/OpenAI, Prime Video, Max, Spotify, Canva y Crunchyroll. Fuente: [Simple Icons 14.15.0](https://www.npmjs.com/package/simple-icons/v/14.15.0).
- Los recursos para [Disney+](https://commons.wikimedia.org/wiki/File:Disney%2B_logo.svg), [Google One](https://commons.wikimedia.org/wiki/File:Google_One_logo.svg) y [CapCut](https://commons.wikimedia.org/wiki/File:Capcut-icon.svg) se sirven localmente y se cargan al aparecer. El logo original de Stream Bull’s se conserva.

Cada ruta, acción y cálculo sigue usando la implementación de origen. El conjunto de archivos modificados excluye migraciones, funciones de servidor, trabajadores, APIs, cabeceras y automatizaciones. Las pruebas usan datos de prueba aislados. El código de aplicación conserva sus fuentes de datos reales.

## Rendimiento

Los logos se agrupan en un recurso vectorial reutilizable y los recursos de marca secundarios se cargan de forma diferida. No se añadieron fuentes remotas, dependencias de ejecución ni filtros de desenfoque de pantalla completa. El CSS y el componente de marcas agregan cerca de 14 KB en archivos sin comprimir. Los recursos de imágenes de marca se solicitan cuando aparecen. Los cuatro logos de portada pasan de 903 023 a 476 526 bytes, una reducción de 47,2 %.

La auditoría móvil de Lighthouse se realizó contra la portada pública de dos servidores locales, desde la referencia de restauración y la rama de trabajo. No representa el rendimiento real del panel autenticado. LCP y CLS son mediciones de laboratorio. INP requiere mediciones de campo y no se midió.

| Medición local de Lighthouse 12.8.2 | V455 base | V456 candidata |
| --- | ---: | ---: |
| Puntuación de rendimiento | 76/100 | 100/100 |
| LCP | 1,16 s | 0,94 s |
| CLS | 1,000 | 0,042 |
| Tiempo total de bloqueo | 0 ms | 0 ms |
| Bytes transferidos | 3 818 064 | 3 663 940 |

Una corrida por versión, Chromium móvil emulado y limitación de red y CPU proporcionada por el entorno local. Una primera medición concurrente resultó ruidosa y se sustituyó por esta corrida secuencial. Los resultados no establecen una mejora de campo ni atribuyen todos los cambios al rediseño. Algunos recursos de versiones anteriores aún cargan durante el inicio.

## Pruebas y entrega

- Portada y accesos protegidos en Chromium: cinco anchos, ambos temas, preferencias, acceso y catálogo.
- Catálogo: visitante, afiliado y administrador en 320, 390 y 1366 px. Se comprobaron búsqueda, sugerencias, filtros, ficha, flyer, términos, proveedor, precio y estados de carga, error y reintento.
- Stream Bull’s: 37 casos de navegador y roles. La prueba de Cuentas externas conservó el borrador al volver, validó el método de renovación y verificó el guardado simulado.
- Navegación entre negocios: 22 casos en cinco anchos. La primera corrida concurrente falló en el momento de aparición del selector de tema. La repetición aislada pasó.
- Contrato de roles V177, persistencia de sesión V192, sintaxis y comparación Git del alcance: correctos.
- Búsqueda de nuevas marcas: los servicios conocidos usan activos vectoriales. Un nuevo nombre no reconocido conserva su identidad textual y un monograma hasta que se añada su logotipo.

La rama local de entrega es `feat/stream-premium-ui`. No se realizó despliegue en producción.

## Segundo ajuste según las referencias

La barra inferior móvil reutiliza Inicio, Cuentas externas, Catálogo y Perfil. Para ADMIN, conserva Supervisar pedidos en el espacio que corresponde a Catálogo. El menú completo y los filtros existentes siguen disponibles. El catálogo muestra dos tarjetas por fila en móviles de 361 a 620 px si hay más de un resultado y usa el ancho completo para un solo producto.

Los logos también aparecen junto al título de la tarjeta y en la cabecera del detalle. Si una publicación carece de flyer, su portada muestra la marca del servicio. El componente reconoce nombres como Netflix Premium, ChatGPT Plus y Canva Pro sin cambiar el nombre que muestra el sistema. Los filtros de Cuentas externas mantienen sus opciones reales y presentan el logo encima del nombre.

## Cuentas externas y detalle

El listado usa una columna en escritorio y móvil. Cada cuenta agrupa su logo, correo, vencimiento, estados y cupos. Al seleccionar una cuenta se muestra su detalle con los perfiles, acciones e historial existentes. Volver al listado conserva filtros y devuelve el foco a la cuenta. La vigencia y tarifa mensual siguen consultables debajo del listado.

## Revisión de las cuatro referencias

1. Encabezado móvil con marca, saldo y perfil, más accesos inferiores por rol.
2. Listado en una columna con cursor de detalle, estados, filtros rápidos y pestañas de servicios.
3. Detalle separado con indicadores calculados a partir de los perfiles, historial real y acceso a las acciones existentes. Los importes de esta ficha representan pagos de sus perfiles.
4. Catálogo compacto con dos columnas cuando caben, miniaturas de los flyers, títulos junto a los logos, precios y botones existentes. El buscador queda arriba y el acceso al precio distribuidor se presenta como una franja dorada.

Las pantallas secundarias comparten superficies, bordes, sombras y color de foco. Las categorías y los accesos mantienen las opciones reales de la plataforma y los permisos de cada usuario.

## Ajustes tras la comparación

- La tarjeta del catálogo reúne precio y compra en un pie que se sitúa después de la información del producto.
- En móvil, los controles del encabezado con icono mantienen sus nombres accesibles y ocupan 44 px. El buscador de Cuentas externas comparte línea con Buscar.
- Inicio muestra los servicios de las cuentas reales, los indicadores operativos existentes y un resumen de cuentas, clientes asignados y posiciones libres. Se mantienen las pestañas y acciones anteriores.
- La ficha reduce el espacio entre datos y estados de cada perfil. Mantiene a la vista los avisos y permite consultar el historial registrado.

## Extensión a Cobra Ya, Mi Cochera y Mi Alquiler

Los tres módulos usan cabeceras con el mismo tratamiento visual de Stream Bull’s, buscadores redondeados y tarjetas de cifras con el color de cada negocio y sus estados. También se armonizaron pestañas, encabezados de tablas y formularios existentes. Estos ajustes se limitan a CSS y conservan la disposición operativa y los permisos de cada módulo.

## Paisajes de los paneles

Los cuatro negocios recuperan el protagonismo de los fondos de la V451. Cobra Ya usa los Andes con aurora violeta, Mi Cochera la costa azul con tormenta, Mi Alquiler un halo solar sobre el valle y Stream Bull’s un halo dorado entre dunas. Los paneles comparten el degradado por tema y el catálogo recupera el paisaje de Stream Bull’s. No se añadieron descargas de imágenes nuevas.

Las fichas de perfil se organizan en una cuadrícula dentro del detalle de cuenta. Los perfiles que coinciden con un filtro y los que aparecen en «Otros perfiles» conservan sus grupos. Una ficha con «Más acciones» abierto usa toda la fila para dejar espacio a los controles.
