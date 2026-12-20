const endpoint = 'https://api.brevo.com/v3/smtp/email';
const sender = { name: 'CLAN CARTAN', email: 'no-reply@clancartan.com' };

/**
 * Server-only transport. The caller must resolve verifiedEmail through Supabase
 * Auth and reserve a session-bound challenge before sending.
 */
export async function sendPrivilegedEmailCode({
  apiKey, verifiedEmail, code, panel, fetcher = fetch,
}) {
  if (typeof apiKey !== 'string' || !apiKey.trim()) {
    throw new Error('El envío de verificación por correo no está configurado.');
  }

  const panelName = panel === 'admin' ? 'Panel Admin'
    : panel === 'superreseller' ? 'Panel Súper Reseller' : null;
  if (!panelName || typeof code !== 'string' || !/^\d{6}$/.test(code)
    || typeof verifiedEmail !== 'string' || !/^[^\s@]+@[^\s@]+$/.test(verifiedEmail)) {
    throw new Error('No se pudo preparar la verificación por correo.');
  }

  try {
    const response = await fetcher(endpoint, {
      method: 'POST',
      headers: {
        'api-key': apiKey,
        'content-type': 'application/json',
        accept: 'application/json',
      },
      body: JSON.stringify({
        sender,
        to: [{ email: verifiedEmail }],
        subject: 'Código de verificación de CLAN CARTAN',
        textContent: [
          `Tu código para ingresar a ${panelName} es ${code}.`,
          'Vence en 5 minutos y se usa una sola vez.',
          'Si no solicitaste este ingreso, ignora el mensaje. No compartas el código.',
        ].join('\n\n'),
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error('Envío rechazado por el proveedor.');
  } catch {
    // Never expose provider output, API keys or the OTP to logs or the browser.
    throw new Error('No se pudo enviar el código de verificación.');
  }
}
