# Catálogo y acceso por /control

La ruta pública conserva compras y búsquedas. El menú de ventas y administración requiere iniciar sesión desde /control y verificar el código enviado por correo. El rol se consulta en Supabase. El enlace no aparece en el catálogo. La URL no es un secreto ni concede permisos.

## Preparación en un entorno de prueba

1. Comprobar las funciones de autorización y de código de correo descritas en ACCESO-PRIVADO-MFA.md. Para este flujo no activar el hook global de privileged-panel-enforcement.sql, que también exigiría OTP al comprar.
2. Probar control-catalog.sql y control-guard.sql en una copia aislada con el portal actualizado. La primera migración sustituye la publicación directa por cc_control_publish y revoca las entradas anteriores. La segunda configura el hook para las RPC administrativas y comerciales indicadas. Revisar cualquier hook existente antes de combinarlos.
3. Comprobar correo real, caducidad y cierre de sesión con cuentas de prueba. Validar la propiedad de cuentas, los pedidos de compradores y vendedores y los permisos de tablas, Storage y Edge Functions de cada plataforma. El hook solo cubre las RPC indicadas. No habilitar en producción hasta validar los accesos de cada módulo.
4. Revisar las publicaciones antiguas. Las categorías previas se estiman por servicio y el tipo de acceso solo se deduce de títulos explícitos. Las nuevas publicaciones guardan los datos en la misma transacción.

## Pruebas locales

Desde la raíz, con Python, Chromium y Playwright instalados, ejecutar
`python3 scripts/test-control-search.py` y `python3 scripts/test-privileged-login-browser.py`.
Con @electric-sql/pglite instalado, ejecutar `node scripts/test-control-db.mjs`.
Las pruebas usan datos simulados. No envían correos, generan ventas ni prueban el servicio real.
