# Catálogo y acceso por /control

El catálogo permite buscar servicios, proveedores y tipos de acceso. Las categorías de publicaciones anteriores se estiman por servicio. El tipo de acceso antiguo solo se deduce de títulos explícitos.

## Estado en producción

La dirección /control no se anuncia en el catálogo. La URL por sí misma no concede permisos. El panel comprueba el rol, solicita el código de correo y vuelve a verificar la sesión en Supabase antes de mostrar las herramientas. La sesión del panel privado se conserva en memoria, separada de la del portal habitual.

La primera etapa mantiene los permisos anteriores en el portal habitual mientras se comprueba la recepción del correo y el acceso real a /control. El código de correo protege la nueva entrada. Durante esta transición, el acceso administrativo y la venta aún no se limitan a /control.

- La base requiere las funciones de autorización y correo descritas en ACCESO-PRIVADO-MFA.md y el servicio cc-privileged-email.
- Aplicar control-catalog.sql una sola vez. Crea los datos de diseño y las categorías. Las funciones nuevas comprueban el código validado en la sesión. La categoría y el diseño se guardan en la misma operación que la oferta.
- Comprobar con cuentas autorizadas el inicio de sesión, la recepción del correo y la salida en /control. Nunca compartir los códigos.
- Para el cambio definitivo, probar primero las políticas de datos, Storage y las funciones de cada plataforma junto con la interfaz de permisos separados. El archivo control-guard.sql revoca las entradas antiguas de publicación y configura el control de operaciones de PostgREST. No aplicarlo por separado. No instalar el control global de privileged-panel-enforcement.sql que también exigiría un código al comprar.

## Pruebas locales

Con Python, Chromium y Playwright, ejecutar desde la raíz

- `python3 scripts/test-control-search.py`
- `python3 scripts/test-privileged-login-browser.py`
- `python3 scripts/test-v479-external-slots.py`

Con @electric-sql/pglite instalado, ejecutar `node scripts/test-control-db.mjs`.

Estas pruebas usan datos simulados. No envían correos ni generan ventas.

## Segunda etapa pendiente

Esta rama prepara la separación del panel normal y /control. Antes de activarla, verificar el correo, el cierre de sesión y la cobertura de las operaciones administrativas de cada plataforma. Comprobar los permisos de los servicios Edge que utilizan service_role por separado. Las políticas RLS y el hook de PostgREST por sí solos no cubren estas llamadas.

En una copia aislada de la base con control-catalog.sql instalado, validar control-guard.sql y control-rows.sql como un conjunto. La segunda migración limita la lectura de pedidos y códigos al comprador o al vendedor verificado correspondiente, salvo administración verificada. También limita las operaciones mixtas y el acceso a datos de otras cuentas. Comprobar la navegación y las compras del portal habitual antes del cambio conjunto del servidor y el cliente.

Ejecutar `node scripts/test-control-rows.mjs` para comprobar la matriz de roles con tablas sintéticas. Esta prueba no certifica los permisos efectivos del proyecto en producción.
