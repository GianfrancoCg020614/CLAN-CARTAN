# V411 · Fecha del préstamo y apariencia

En **COBRA YA → Nuevo préstamo**, el calendario empieza con la fecha de Lima. Al cambiar el inicio o el plazo, el vencimiento se ajusta al mismo día del mes de destino o al último día de ese mes. El usuario puede editar el vencimiento final. El cronograma se actualiza al modificar las fechas o la cantidad de cuotas y distribuye los días con el mismo redondeo de PostgreSQL.

La RPC existente conserva el control de acceso y la protección contra reintentos. Guarda la fecha en `cy_loans.issued_on`. La ficha y el documento del cronograma muestran la fecha registrada. El vencimiento debe ser futuro según la fecha UTC del servidor y posterior al inicio. La migración cambia funciones y deja intactas las filas existentes. La firma anterior sigue disponible y conserva su fecha predeterminada.

**Apariencia.** Los cuatro negocios tienen acentos propios en fondos, encabezados y controles. La interfaz conserva el tema compartido y el flujo existente de navegación. Las transiciones nuevas respetan la preferencia de movimiento reducido.

## Verificación

- `node scripts/test-v372-tools.mjs` verifica el calendario, los cambios de año y los años bisiestos.
- El flujo de COBRA YA ejecuta `scripts/check-v411-loan-start.sql` con datos de prueba en PostgreSQL. Verifica persistencia, cuotas, redondeo, garantía, reintentos y validación.
- El flujo de navegación genera capturas con datos sintéticos en `artifacts/v411/`. Comprueba 1920, 1366, 768, 390 y 320 px en Chromium y revisa los temas claro y oscuro. Android e iPhone físicos requieren comprobación adicional.

## Recuperación

1. Ejecuta `git bundle verify /ruta/al/respaldo.bundle` desde un repositorio Git y clónalo con `git clone /ruta/al/respaldo.bundle CLAN-CARTAN-recuperado`.
2. Comprueba el commit con `git rev-parse HEAD`. Para volver a la aplicación anterior, usa como referencia V410 (`c9ce1ebd827b397e9fb8580b59ff71593a85a646`) y publica la reversión mediante el flujo de revisión y Cloudflare Pages desde `main`.
3. Si también necesitas revertir las funciones de Supabase, primero restaura la interfaz y después aplica las definiciones originales incluidas en `restaurar-funciones-v410.sql` mediante una migración revisada. Ese archivo restaura funciones. El bundle Git conserva el repositorio. Los datos de Supabase se recuperan mediante los respaldos gestionados del proyecto.
