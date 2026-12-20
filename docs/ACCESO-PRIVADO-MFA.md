# Acceso privado para Admin y Súper Reseller

## Auditoría

- El ingreso normal vive en `index.html`. Valida correo y contraseña en Supabase Auth, usa el flujo existente de CAPTCHA y verifica la identidad antes de instalar la sesión. OAuth, recuperación, confirmación de correo y refresco de sesión comparten esa infraestructura.
- El panel compartido obtiene la condición de Admin de `cc_admins`. Para Súper Reseller comprueba el permiso habilitado, la membresía, la suscripción y la vigencia de Stream Bull’s. La etiqueta en el navegador sirve para presentar la interfaz.
- El checkout auditado carece de un flujo de MFA y de guardas generalizadas de `aal2`. También existen RPC privilegiadas, políticas y funciones Edge con comprobaciones propias. Una pantalla separada puede añadirse sin tocar el inicio de sesión normal, pero la exclusividad exige cubrir esas rutas de servidor.
- El correo de confirmación y la recuperación existentes tienen propósitos distintos y no se usarán como segundo factor. Supabase Auth documenta MFA con TOTP y, según la configuración del proyecto, por teléfono. Se evaluó MFA nativo antes de elegir el código por correo.

## Implementación por etapas

1. Rutas directas `/auth/admin-login` y `/auth/superreseller-login`, fuera de los menús y con directiva de no indexación. Las URLs pueden compartirse con usuarios autorizados. La autorización depende de Supabase.
2. Pantallas propias de CLAN CARTAN con degradados azul y violeta, detalle dorado para Súper Reseller, dos columnas adaptables y dos pasos. Mantener los factores y los tokens preliminares fuera de la sesión de la aplicación hasta completar la comprobación autorizada.
3. Con el flujo existente de Supabase Auth y CAPTCHA, iniciar sesión por contraseña y completar el desafío por correo. Instalar la sesión en el portal tras comprobar el rol y el código. Los controles de expiración, intentos y frecuencia deben estar en el servidor. El temporizador de interfaz refleja ese estado.
4. Inventariar operaciones privilegiadas del portal y aplicar el mismo requisito en RPC, RLS y funciones Edge. Conservar las reglas de roles existentes. La comprobación de admisión en `supabase/patches/privileged-panel-authorization.sql` es una base, separada de las migraciones de producción hasta cubrir todos los puntos de entrada.
5. Antes de activar en producción, inscribir y probar los factores de los usuarios privilegiados y acordar el procedimiento de recuperación. Validar rol equivocado, sesión de un solo factor, token vencido, revocación de rol y continuidad de usuarios convencionales.
6. Agregar auditoría de eventos, alertas y administración de sesiones mediante las capacidades verificadas del proyecto. Definir retención y acceso a IP y dispositivo. Mostrar solo las funciones realmente habilitadas y comprobar la revocación en servidor, incluido el comportamiento durante la vigencia de un token.

Documentación: https://supabase.com/docs/guides/auth/auth-mfa

La referencia del segundo paso pide un campo de seis dígitos, una ventana centrada y un estado de reenvío. La interfaz deberá permitir pegar el código completo y usar autocompletado de código de un solo uso cuando el canal lo admita. El reenvío y su cuenta regresiva solo se mostrarán para un canal de envío verificado por el servidor. La validación SQL local comprobó que la guarda rechaza las sesiones sin código verificado y el panel equivocado.

## Decisión del propietario: OTP por correo en cada ingreso

El segundo paso será un código de seis dígitos dirigido al correo confirmado de la identidad que el servidor acaba de autenticar. El destinatario no sale de un campo editable del cliente. La verificación de registro actual usa `type: signup`; ese desafío no aprueba un ingreso posterior. Supabase Auth no documenta el OTP de correo como un factor nativo que eleve esta sesión a `aal2`. Por ello el código de correo requiere una autorización de sesión propia, verificada por cada operación privilegiada. No debe fabricar ni modificar claims de Supabase.

`supabase/patches/privileged-panel-email-otp.sql` prepara la emisión y consumo serializados del desafío para el servidor. Está fuera de las migraciones de despliegue. Expira en cinco minutos, admite cinco intentos acumulados y exige esperar 60 segundos antes de reenviar en la misma sesión. El servidor de envío deberá aplicar además un límite por usuario y por IP, incluso si se abre otra sesión. No se almacenan códigos en claro. Un nuevo inicio de sesión crea un identificador distinto y requiere su propio código.

La función Edge `cc-privileged-email` verifica el usuario con Supabase Auth, comprueba el rol y usa Brevo para el envío. Requiere los secretos `BREVO_API_KEY` y `CC_PRIVILEGED_OTP_SECRET` (al menos 32 bytes). La guarda de sesión comprueba el rol vigente y el registro vinculado a la sesión Auth. Las pruebas locales cubren el RPC de servicio, reenvío inmediato, código incorrecto, reutilización del código, una sesión nueva y eliminación de la sesión en Auth. Falta integrar las rutas del portal, aplicar la guarda a todas las operaciones privilegiadas y verificar una entrega real antes de publicar.

## Transporte identificado: Brevo

El [registro de configuración de correo](BREVO-AUTENTICACION-V106-2026-10-18.md) documenta Brevo como remitente de Supabase Auth y la dirección `no-reply@clancartan.com`. Para el segundo paso se reutiliza el proveedor y el remitente mediante la API transaccional de Brevo. El SMTP de registro lo administra Supabase Auth y permanece separado del desafío de ingreso.

`supabase/functions/_shared/privileged-email-delivery.mjs` prepara el mensaje en el servidor. El servicio que lo llame debe recibir la clave de API `BREVO_API_KEY` desde un gestor de secretos y obtener el correo confirmado de Supabase Auth. No debe aceptar el destinatario del navegador. El adaptador ya se probó con respuestas controladas y sin enviar correos. La entrega real depende de que exista una clave autorizada para este remitente en el entorno del servicio. Sigue pendiente conectar las rutas privadas y las guardas de sus operaciones.

El borrador agrega un límite por usuario compartido entre sesiones: tres envíos y diez intentos por ventana de 15 minutos. Los límites por IP y el control de todas las operaciones privilegiadas siguen siendo necesarios antes de activar estas rutas.

## Ventana de verificación

`scripts/privileged-email-step.mjs` y `styles/privileged-email-step.css` preparan el paso 2. El montaje requiere la confirmación del primer envío y utiliza el tiempo de reenvío devuelto por el servidor. El componente acepta pegado y autocompletado de seis dígitos mediante un solo campo accesible. No inicia una sesión por su cuenta. Todavía no se carga desde el portal, porque queda por conectar la operación real y verificar su control de acceso.
