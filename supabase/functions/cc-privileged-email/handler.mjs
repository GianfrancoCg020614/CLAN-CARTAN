import { sendPrivilegedEmailCode } from '../_shared/privileged-email-delivery.mjs';

const allowedOrigins = new Set(['https://clancartan.com', 'https://www.clancartan.com']);
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const encoder = new TextEncoder();

function readVerifiedClaims(token) {
  const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(payload), c => c.charCodeAt(0))));
}

function generateCode() {
  const sample = new Uint32Array(1);
  do crypto.getRandomValues(sample);
  while (sample[0] >= 4294000000);
  return String(sample[0] % 1000000).padStart(6, '0');
}

export function createHandler({ env, fetcher = fetch }) {
  const root = env('SUPABASE_URL');
  const anon = env('SUPABASE_ANON_KEY');
  const service = env('SUPABASE_SERVICE_ROLE_KEY');
  const mailKey = env('BREVO_API_KEY_CONTROL');
  const signingSecret = env('CC_PRIVILEGED_OTP_SECRET');

  async function call(path, key, token, body) {
    const response = await fetcher(root + path, {
      method: body === undefined ? 'GET' : 'POST',
      headers: {
        apikey: key, authorization: `Bearer ${token}`, 'content-type': 'application/json',
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return null;
    return response.json();
  }

  return async request => {
    const origin = request.headers.get('origin');
    const headers = {
      'content-type': 'application/json',
      'cache-control': 'no-store',
      vary: 'Origin',
    };
    function reply(status, body) {
      return new Response(body === null ? null : JSON.stringify(body), { status, headers });
    }
    if (!allowedOrigins.has(origin)) return reply(403, { error: 'Acceso denegado.' });
    headers['access-control-allow-origin'] = origin;
    headers['access-control-allow-headers'] = 'authorization, apikey, content-type';
    headers['access-control-allow-methods'] = 'POST, OPTIONS';
    if (request.method === 'OPTIONS') return reply(204, null);
    if (request.method !== 'POST') return reply(405, { error: 'Método inválido.' });
    if (!root || !anon || !service || !mailKey || !signingSecret || encoder.encode(signingSecret).length < 32) {
      return reply(503, { error: 'La verificación por correo no está disponible.' });
    }

    try {
      const token = /^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/.exec(
        request.headers.get('authorization') || '',
      )?.[1];
      if (!token) return reply(401, { error: 'Inicia sesión.' });
      const raw = await request.text();
      if (raw.length > 1024) return reply(400, { error: 'Solicitud inválida.' });
      const { action, panel, challenge, code } = JSON.parse(raw);
      if (!['issue', 'verify'].includes(action) || !['admin', 'superreseller'].includes(panel)
        || (action === 'verify' && (!uuid.test(challenge || '') || typeof code !== 'string' || !/^\d{6}$/.test(code)))) {
        return reply(400, { error: 'Solicitud inválida.' });
      }

      // Supabase validates the signed token before any claims are consumed here.
      const user = await call('/auth/v1/user', anon, token);
      if (!user?.id || !user.email || !user.email_confirmed_at) {
        return reply(403, { error: 'Acceso denegado.' });
      }
      const claims = readVerifiedClaims(token);
      if (claims.sub !== user.id || !uuid.test(claims.session_id || '')
        || !Array.isArray(claims.amr) || !claims.amr.some(entry => entry?.method === 'password')) {
        return reply(403, { error: 'Acceso denegado.' });
      }
      const allowed = await call('/rest/v1/rpc/cc_privileged_panel_eligible', anon, token, { p_panel: panel });
      if (allowed !== true) return reply(403, { error: 'Acceso denegado.' });

      const id = action === 'issue' ? crypto.randomUUID() : challenge;
      const digits = action === 'issue' ? generateCode() : code;
      const key = await crypto.subtle.importKey(
        'raw', encoder.encode(signingSecret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'],
      );
      const signature = await crypto.subtle.sign('HMAC', key,
        encoder.encode(JSON.stringify([user.id, claims.session_id, panel, id, digits])));
      const digest = Array.from(new Uint8Array(signature), value => value.toString(16).padStart(2, '0')).join('');
      const accepted = await call('/rest/v1/rpc/cc_privileged_email_service', service, service, {
        p_action: action, p_user: user.id, p_session: claims.session_id, p_panel: panel,
        p_challenge: id, p_digest: digest,
      });
      if (accepted === null) return reply(503, { error: 'La verificación por correo no está disponible.' });
      if (action === 'verify') return reply(200, { verified: accepted === true });
      if (accepted !== true) return reply(429, { sent: false, resendAfterSeconds: 60 });
      await sendPrivilegedEmailCode({ apiKey: mailKey, verifiedEmail: user.email, code: digits, panel, fetcher });
      return reply(200, { sent: true, challenge: id, resendAfterSeconds: 60 });
    } catch (error) {
      if (Number.isInteger(error?.deliveryStatus)) {
        console.error('CC_OTP_DELIVERY_FAILURE', error.deliveryStatus);
        return reply(503,{reason:'delivery',error:'No se pudo enviar el código al correo registrado.'});
      }
      console.error('CC_OTP_SERVICE_FAILURE');
      return reply(503, { error: 'No se pudo completar la verificación por correo.' });
    }
  };
}
