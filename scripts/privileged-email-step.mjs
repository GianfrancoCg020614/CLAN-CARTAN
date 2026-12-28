// A presenter only. The caller owns the pending login, sends the first challenge
// and supplies the server operations. This component never installs a session.
export function openPrivilegedEmailStep({ resendAfterSeconds, verify, resend, onVerified }) {
  const dialog = document.createElement('dialog');
  dialog.className = 'cc-private-email';
  dialog.setAttribute('aria-labelledby', 'cc-private-email-title');
  dialog.innerHTML = `
    <button type="button" class="cc-private-email-close" aria-label="Cancelar verificación">×</button>
    <p class="cc-private-email-step">Paso 2 de 2</p>
    <h2 id="cc-private-email-title">Verifica tu ingreso</h2>
    <p>Ingresa el código de seis dígitos que CLAN CARTAN envió a tu correo. Es válido por 5 minutos. Si no lo ves, revisa la carpeta de spam.</p>
    <form class="cc-private-email-form">
      <label for="cc-private-email-code">Código de verificación</label>
      <input id="cc-private-email-code" inputmode="numeric" autocomplete="one-time-code"
        type="text" pattern="[0-9]{6}" maxlength="6" required autofocus>
      <button type="submit">Verificar</button>
    </form>
    <button class="cc-private-email-resend" type="button">Reenviar código</button>
    <p class="cc-private-email-status" role="status" aria-live="polite"></p>
  `;
  const form = dialog.querySelector('form');
  const field = form.querySelector('input');
  const submit = form.querySelector('button');
  const resendButton = dialog.querySelector('.cc-private-email-resend');
  const closeButton = dialog.querySelector('.cc-private-email-close');
  const status = dialog.querySelector('[role=status]');
  let blockedUntil = 0;
  let busy = false;
  let installing = false;
  const cancel = new AbortController();

  function setWait(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) {
      throw new Error('Falta el tiempo de espera del servidor.');
    }
    blockedUntil = Date.now() + seconds * 1000;
  }
  function render() {
    const seconds = Math.max(0, Math.ceil((blockedUntil - Date.now()) / 1000));
    resendButton.disabled = busy || seconds > 0;
    resendButton.textContent = seconds ? `Reenviar en ${seconds} s` : 'Reenviar código';
    submit.disabled = busy;
    form.toggleAttribute('aria-busy', busy);
  }
  async function run(action) {
    if (busy || cancel.signal.aborted) return;
    busy = true;
    status.textContent = '';
    render();
    try {
      await action();
    } catch {
      if (!cancel.signal.aborted) status.textContent = 'No se pudo completar la operación. Intenta de nuevo.';
    } finally {
      busy = false;
      if (!cancel.signal.aborted) render();
    }
  }

  setWait(resendAfterSeconds);
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    void run(async () => {
      const result = await verify(field.value, { signal: cancel.signal });
      if (cancel.signal.aborted) return;
      if (result?.verified !== true) {
        field.value = '';
        field.focus();
        status.textContent = 'El código no es válido o ya venció.';
        return;
      }
      installing = true;
      closeButton.disabled = true;
      try {
        await onVerified(result);
        if (dialog.open) dialog.close();
      } finally {
        installing = false;
        closeButton.disabled = false;
      }
    });
  });
  resendButton.addEventListener('click', () => {
    if (Date.now() < blockedUntil) return;
    void run(async () => {
      const result = await resend({ signal: cancel.signal });
      if (cancel.signal.aborted) return;
      setWait(result?.resendAfterSeconds);
      if (result?.limited) {
        status.textContent = 'Límite de envíos. Puedes solicitar hasta tres códigos cada 15 minutos. Si el anterior sigue vigente, úsalo aquí.';
      } else if (result?.sent === true) {
        field.value = '';
        field.focus();
        status.textContent = 'Enviamos un código nuevo. Usa el último que recibiste.';
      } else {
        status.textContent = 'No se confirmó el envío del código.';
      }
    });
  });
  closeButton.addEventListener('click', () => dialog.close());
  dialog.addEventListener('cancel', event => {
    if (installing) event.preventDefault();
  });
  dialog.addEventListener('close', () => {
    clearInterval(clock);
    cancel.abort();
    field.value = '';
    dialog.remove();
  }, { once: true });

  render();
  document.body.append(dialog);
  dialog.showModal();
  const clock = setInterval(render, 500);
  return dialog;
}
