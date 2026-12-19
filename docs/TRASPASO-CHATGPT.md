# Traspaso de CLAN CARTAN a otra cuenta de ChatGPT

## Prompt para pegar

Continúa el proyecto existente de **CLAN CARTAN** en el repositorio GitHub **GianfrancoCg020614/CLAN-CARTAN**. Trabaja con Codex sobre el checkout del repositorio y lee este documento de esta rama. Empieza verificando el estado real de GitHub, Supabase y Cloudflare, porque los datos de esta entrega corresponden a su fecha de corte. El sitio público es **https://www.clancartan.com/**.

Mi plataforma incluye **Stream Bull’s, Cobra Ya, Mi Alquiler y Mi Cochera**. Quiero cambios funcionales en el proyecto real, probados en móvil y escritorio. Cuando adjunte modelos de mis pantallas, conserva su composición, colores, fondos, iconos y proporciones dentro de los límites de los datos disponibles. Usa los logos oficiales del repositorio y conserva todas las operaciones. Evita textos redundantes. Prueba las rutas reales de entrada, apertura de fichas, botones, regreso, modales y cambios de pestaña. Mantén el contexto del negocio al abrir pantallas compartidas como Soporte, Mi perfil y Billetera. Si falta información para un indicador, usa una etiqueta fiel como **Abonos registrados** y explícame qué dato falta.

Antes de cambiar código, revisa las instrucciones del repositorio, la rama, el commit base, los cambios locales y los archivos del módulo. Trabaja en una rama propia. Conserva mis datos, roles, permisos, RLS, historial, rutas, APIs, precios y reglas financieras. No cambies la autenticación, la asignación de abonos, las comisiones, la billetera, las recargas ni las suscripciones sin una instrucción específica. Respeta la idempotencia de las operaciones. Usa datos sintéticos exclusivamente en pruebas locales y nunca envíes mensajes o realices cobros como prueba en producción.

Implementa, verifica, haz commit y sube la rama cuando tengas permiso. Abre o actualiza un PR. Si te autorizo a publicar, usa las validaciones de GitHub y el flujo existente de Cloudflare Pages. Aplica únicamente las migraciones aprobadas y necesarias para esa versión, en el orden correspondiente. Verifica el estado de Cloudflare y los recursos servidos por el dominio antes de decir que se publicó. Distingue claramente lo implementado, lo probado y lo publicado. No informes que dos diseños son idénticos sin compararlos. Si hay una diferencia visual, explica cuál es y corrígela cuando esté dentro del alcance. No reutilices credenciales de esta conversación. La nueva cuenta debe conectar GitHub, Supabase y Cloudflare con sus propios permisos autorizados.

Mi siguiente tarea es: **[escribe aquí el cambio que quieres hacer]**. Si requiere igualar una referencia, adjunto nuevamente las imágenes.

## Estado verificado para continuar

| Área | Estado al traspaso |
|---|---|
| Base de producción | `main` · `4ef1fce011fcddae24f43210ba949fefad087add` · [PR 220](https://github.com/GianfrancoCg020614/CLAN-CARTAN/pull/220) |
| Cobra Ya | Revisión visual publicada. Cartera, filtros, tabla, ficha, adornos y banderas. El sitio sirve `cobra-v371.js?v=471` y `stream-premium.css?v=471`. La etiqueta global del portal puede mostrar V460 porque esta revisión actualizó los recursos del módulo. |
| Reportes de Cobra Ya | [PR 219](https://github.com/GianfrancoCg020614/CLAN-CARTAN/pull/219) publicado. La migración de lectura `cobra_monthly_reports_v465` ya se aplicó en producción. Consultar el historial remoto antes de intentar cualquier reaplicación o sincronización de versiones. |
| Límites contables | El reporte muestra desembolsos y cobros por mes y moneda. El interés recibido y los saldos de cierre históricos necesitan datos o reglas contables aprobadas. Medición disponible en PostgreSQL local en [la auditoría de Cobra Ya](COBRA-YA-REDISENO.md). La medición en producción queda pendiente. |
| Stream Bull’s y navegación | V458, V459 y V460 incorporadas a `main`. Soporte conserva el contexto de Stream Bull’s. Mi perfil y Billetera vuelven al Catálogo mediante Atrás. |
| Perfiles externos V461 | [PR 218](https://github.com/GianfrancoCg020614/CLAN-CARTAN/pull/218), rama `feat/v461-conexiones-perfil`, commit `5489b74b9613a908b87df72dc2705d54c3a86286`. Guarda hasta dos dispositivos con conexión en hora de Perú. Probado localmente. Separado de la publicación de Cobra Ya, con migración y despliegue propios pendientes de confirmar. |
| Mi Alquiler y Mi Cochera | Conservar las pantallas y flujos de `main`. Auditar y probar sus cambios por separado. |

El código está en GitHub. Los artefactos de pruebas, cachés y archivos de trabajo del entorno anterior no son parte del repositorio. Vuelve a adjuntar las imágenes de referencia si hacen falta. El proyecto usa HTML, CSS y JavaScript sin paso de compilación para estas páginas, Supabase como backend y Cloudflare Pages para el sitio público.

## Rutas del repositorio

- `index.html` carga los módulos y versiona los recursos con `?v=`.
- `scripts/cobra-v371.js`, `scripts/cobra-v372-tools.js`, `styles/cobra-v371.css` y `styles/stream-premium.css` cubren Cobra Ya.
- `scripts/v166-portal-roles.js` y `scripts/v151-portal-polish.js` gestionan el panel compartido. `scripts/v169-catalogo-unico.js` gestiona el catálogo y `scripts/v398-support.js` gestiona Soporte.
- `styles/panel-shared.css` unifica el panel general. `scripts/ui-icons.js`, `assets/flags/` y `assets/` contienen iconos, banderas e imágenes.
- `supabase/migrations/` y `.github/workflows/` contienen las migraciones y validaciones. Cobra Ya usa `.github/workflows/validar-cobra-v371.yml`.
- Cloudflare Pages publica el proyecto `clan-cartan` desde `main`. Verifica el proyecto Supabase conectado y el alcance de los conectores antes de tocar producción.

## Comandos de trabajo

Desde el checkout existente:

```bash
git status -sb
git remote -v
git fetch origin --prune
git log -8 --oneline origin/main
git branch -r
git switch -c fix/nombre-del-cambio origin/main
git diff --check
git diff --stat
```

Para retomar específicamente los dispositivos de cuentas externas:

```bash
git fetch origin feat/v461-conexiones-perfil
git switch --create feat/v461-conexiones-perfil --track origin/feat/v461-conexiones-perfil
git merge origin/main
git diff origin/main...HEAD --stat
```

Si la rama ya existe localmente usa `git switch feat/v461-conexiones-perfil`. Si hay conflictos, conserva y verifica los cambios de ambos módulos antes de resolverlos.

Validación rápida de JavaScript:

```bash
node --check scripts/cobra-v371.js
node --check scripts/ui-icons.js
node --check scripts/v166-portal-roles.js
node --check scripts/v151-portal-polish.js
node --check scripts/v169-catalogo-unico.js
node --check scripts/v398-support.js
node scripts/test-v304-inline-syntax.mjs
node scripts/test-v372-tools.mjs
git diff --check
```

### Pruebas de navegador y PostgreSQL

Los tests Python existentes usan Chromium y Playwright. Las pruebas dependientes de PostgreSQL necesitan Docker y las variables `V371_PG_CONTAINER` y `V371_PG_DATABASE`, con una base aislada. Usa el orden de preparación exacto de `.github/workflows/validar-cobra-v371.yml`. Ese flujo instala Playwright, pypdf y Pillow, prepara los fixtures, aplica las migraciones de prueba y ejecuta RLS, concurrencia y navegador. Usa las versiones fijadas por el workflow.

Los siguientes comandos se ejecutan con los fixtures ya cargados y con el servidor de pruebas que exige cada script:

```bash
python scripts/test-v371-concurrency.py
python scripts/test-v372-browser.py
python scripts/test-v371-dni-navigation.py
python scripts/test-v391-catalog.py
python scripts/test-v400-support-races.py
```

Las suites V372 y V391 apuntan al puerto 8000 por defecto y V400 a 8173. En una máquina local o en CI puedes iniciar `python -m http.server 8000 --bind 127.0.0.1` y, cuando corresponda, `python -m http.server 8173 --bind 127.0.0.1`. En Codex Cloud revisa primero los puertos reservados. Usa un puerto libre como 9058 para una copia temporal del test y conserva las rutas del checkout, o deja que el workflow haga la prueba. Conserva las capturas de comparación fuera del commit, salvo que se solicite incluirlas.

### Commit, PR y publicación

```bash
git status --short
git diff
git add ruta/al/archivo1 ruta/al/archivo2
git diff --cached --check
git diff --cached --stat
git commit -m "Módulo: descripción concreta del cambio"
git push -u origin nombre-de-la-rama
```

Usa el conector de GitHub para abrir el PR y validar las comprobaciones del SHA exacto. Si `gh` ya está autenticado, también puedes usar:

```bash
gh pr status
gh pr checks NUMERO_DEL_PR --watch
gh pr view NUMERO_DEL_PR --json headRefOid,baseRefName,mergeStateStatus
```

Antes de publicar, revisa el diff de migraciones y verifica que la rama se basa en el `main` vigente. Usa `supabase migration list --help` y `supabase db push --help` para consultar los comandos instalados. Audita la migración real y el historial remoto. Evita ejecutar un push de base de datos que incluya cambios pendientes ajenos al PR. Para revertir, conserva el historial, identifica el último commit publicado y prepara una reversión explícita. La migración de reportes de Cobra Ya es compatible con la interfaz previa.

Después de aprobar el PR, verifica en Cloudflare Pages que el despliegue de producción corresponda al SHA de la fusión. Confirma también los recursos públicos. Para esta versión:

```bash
curl -fsSL 'https://www.clancartan.com/?verificar=cobra-471' -o /tmp/clancartan-publico.html
rg 'cobra-v371.js\?v=471|stream-premium.css\?v=471' /tmp/clancartan-publico.html
curl -fsSL 'https://www.clancartan.com/scripts/cobra-v371.js?v=471' | cmp - scripts/cobra-v371.js
curl -fsSL 'https://www.clancartan.com/styles/stream-premium.css?v=471' | cmp - styles/stream-premium.css
```

Personaliza la versión y los recursos para el siguiente despliegue. Confirma el flujo autenticado con datos simulados o desde una sesión autorizada. Menciona cualquier parte que solo se verificó a nivel de archivos públicos.
