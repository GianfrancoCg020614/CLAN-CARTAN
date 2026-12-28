const endpoint = 'https://api.brevo.com/v3/smtp/email';
const sender = { name: 'CLAN CARTAN', email: 'no-reply@clancartan.com' };
const logo = 'https://www.clancartan.com/assets/clan-cartan-brand-original.webp';

export function renderSecurityMail({code, panel}) {
  const panelName = panel === 'admin' ? 'Panel Admin'
    : panel === 'superreseller' ? 'Panel Súper Reseller' : null;
  if (!panelName || typeof code !== 'string' || !/^\d{6}$/.test(code)) {
    throw new Error('No se pudo preparar la verificación por correo.');
  }
  const warning = 'Nunca compartas este código. CLAN CARTAN no te lo pedirá por WhatsApp, correo ni chat.';
  return {
    subject: '🔐 Código de acceso a CLAN CARTAN',
    textContent: [
      'CLAN CARTAN · Código de seguridad (OTP)',
      `Tu código para ingresar a ${panelName} es ${code}.`,
      'Es válido durante 5 minutos y se usa una sola vez.',
      warning,
      'Si no solicitaste este acceso, cambia tu contraseña desde clancartan.com.',
    ].join('\n\n'),
    htmlContent: `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;background:#081421;color:#f5fbff;font-family:Arial,Helvetica,sans-serif">
<div style="display:none;max-height:0;overflow:hidden">Verifica tu acceso a CLAN CARTAN. El código es de un solo uso.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#081421"><tr><td align="center" style="padding:22px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#102437" style="max-width:490px;border-radius:22px;border:1px solid #2f5068">
<tr><td align="center" bgcolor="#0b1c30" style="border-radius:22px 22px 0 0;padding:26px 20px;border-bottom:2px solid #18c8c1">
<img src="${logo}" alt="CLAN CARTAN" width="154" style="display:block;max-width:90%;height:auto;color:#ffffff;font-size:20px;font-weight:bold">
</td></tr>
<tr><td style="padding:26px 22px 24px;color:#f5fbff">
<p style="margin:0 0 9px;font-size:13px;font-weight:bold;color:#78e7da">${panelName} &nbsp;·&nbsp; Paso 2 de 2</p>
<h1 style="font-size:23px;line-height:1.25;margin:0 0 12px;color:#fff">Código de seguridad (OTP)</h1>
<p style="font-size:15px;line-height:1.55;color:#ccdeec;margin:0 0 18px">Ingresa este código en la pantalla de acceso de CLAN CARTAN.</p>
<div style="text-align:center;color:#ffdc70;letter-spacing:5px;padding:17px 4px;font:bold 36px/1.25 monospace;border:1px solid #957c39;border-radius:14px;background:#09192a">${code}</div>
<p style="font-size:14px;color:#ffdf87;text-align:center;margin:12px 0 24px">Válido por <b>5 minutos</b> · Un solo uso</p>
<p style="font-size:14px;line-height:1.55;margin:20px 0 10px;color:#eaf4fa"><b>Nunca compartas este código.</b> CLAN CARTAN no te lo pedirá por WhatsApp, correo ni chat.</p>
<p style="font-size:13px;line-height:1.55;margin:0;color:#b0c8da">Si no solicitaste este acceso, cambia tu contraseña desde clancartan.com.</p>
</td></tr></table></td></tr></table></body></html>`,
  };
}

// Only the address confirmed by Supabase Auth is used as the recipient.
export async function sendPrivilegedEmailCode({
  apiKey, verifiedEmail, code, panel, fetcher = fetch,
}) {
  if (typeof apiKey !== 'string' || !apiKey.trim()) {
    throw new Error('El envío de verificación por correo no está configurado.');
  }
  if (typeof verifiedEmail !== 'string' || !/^[^\s@]+@[^\s@]+$/.test(verifiedEmail)) {
    throw new Error('No se pudo preparar la verificación por correo.');
  }
  const content = renderSecurityMail({code, panel});
  let status = 0;
  try {
    const response = await fetcher(endpoint, {
      method: 'POST',
      headers: {'api-key': apiKey.trim(), 'content-type': 'application/json', accept: 'application/json'},
      body: JSON.stringify({sender, to: [{email:verifiedEmail}], ...content}),
      signal: AbortSignal.timeout(8000), redirect:'error',
    });
    status = response.status || 0;
    if (!response.ok) throw new Error();
  } catch {
    // Log only HTTP status, never the provider payload, address, headers or code.
    const error = new Error('No se pudo enviar el código de verificación.');
    error.deliveryStatus = status;
    throw error;
  }
}
