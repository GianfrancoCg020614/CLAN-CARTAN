import { openPrivilegedEmailStep } from './privileged-email-step.mjs?v=479otp2';

export async function beginPrivilegedLogin({ panel, auth, root, key, onVerified, onCancel }) {
  if (!auth?.access_token || !auth?.refresh_token) throw new Error('Respuesta de ingreso incompleta.');

  let challenge;
  async function request(action, { signal, code } = {}) {
    const response = await fetch(root + '/functions/v1/cc-privileged-email', {
      method: 'POST',
      headers: {
        apikey: key,
        Authorization: 'Bearer ' + auth.access_token,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(action === 'issue' ? { action, panel } : { action, panel, challenge, code }),
      signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(20000)]) : AbortSignal.timeout(20000),
      cache: 'no-store',
      redirect: 'error',
    });
    const result = await response.json();
    if (response.status === 429 && action === 'issue') {
      const seconds = result.resendAfterSeconds;
      return { sent: false, limited: true, resendAfterSeconds: Number.isFinite(seconds) && seconds > 0 ? Math.ceil(seconds) : 60 };
    }
    if (response.status === 403) throw new Error('Tu cuenta no tiene acceso a este panel.');
    if (response.status === 503 && result.reason === 'delivery') {
      throw new Error('No se pudo enviar el código de CLAN CARTAN. Espera antes de volver a solicitarlo.');
    }
    if (!response.ok) throw new Error('La verificación por correo no está disponible. Intenta de nuevo.');
    if (action === 'issue') {
      if (result.sent !== true || typeof result.challenge !== 'string'
        || !Number.isFinite(result.resendAfterSeconds) || result.resendAfterSeconds < 0) {
        throw new Error('No se confirmó el envío del código.');
      }
      challenge = result.challenge;
    }
    return result;
  }

  const first = await request('issue');
  if (!first.sent) {
    throw new Error(`Límite de envíos. Espera al menos ${first.resendAfterSeconds} segundos. Si ya pediste tres códigos, el límite es de 15 minutos desde el primer intento.`);
  }
  let completed = false;
  const dialog = openPrivilegedEmailStep({
    resendAfterSeconds: first.resendAfterSeconds,
    verify: (code, { signal }) => request('verify', { code, signal }),
    resend: ({ signal }) => request('issue', { signal }),
    onVerified: async () => {
      await onVerified();
      completed = true;
    },
  });
  dialog.addEventListener('close', () => {
    if (!completed) onCancel();
  }, { once: true });
}

export function presentPrivilegedLogin(gate, panel) {
  const box = gate.querySelector('.cc-authbox');
  const label = panel === 'control' ? 'Control de catálogo' : panel === 'admin' ? 'Panel Admin' : 'Panel Súper Reseller';
  box.querySelector('small').textContent = 'Paso 1 de 2';
  box.querySelector('h2').textContent = label;
  box.querySelector('p').textContent = 'Ingresa con tu cuenta autorizada. Te enviaremos un código a tu correo registrado.';
  box.querySelector('#cc-real-button').textContent = 'Continuar';

  const brand = document.createElement('aside');
  brand.className = 'cc-private-brand';
  const logo = document.createElement('img');
  logo.src = '/assets/clan-cartan-brand-original.webp';
  logo.alt = 'CLAN CARTAN';
  const caption = document.createElement('strong');
  caption.textContent = 'Acceso en dos pasos';
  brand.append(logo, caption);
  box.prepend(brand);

  const back = document.createElement('a');
  back.className = 'cc-private-back';
  back.href = '/';
  back.textContent = 'Volver a CLAN CARTAN';
  box.append(back);
  gate.style.display = 'flex';
  document.documentElement.dataset.ccPrivateReady = '';
}
