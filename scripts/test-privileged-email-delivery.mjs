import assert from 'node:assert/strict';
import { sendPrivilegedEmailCode } from '../supabase/functions/_shared/privileged-email-delivery.mjs';

const sends = [];
const sample = {
  apiKey: 'local-test-key', verifiedEmail: 'owner@example.test', code: '028164', panel: 'admin',
  fetcher: async (url, request) => {
    sends.push({ url, request });
    return { ok: true };
  },
};
await sendPrivilegedEmailCode(sample);
await sendPrivilegedEmailCode({ ...sample, panel: 'superreseller' });
assert.equal(sends.length, 2);
assert.equal(sends[0].url, 'https://api.brevo.com/v3/smtp/email');
assert.equal(sends[0].request.headers['api-key'], sample.apiKey);
const mail = JSON.parse(sends[0].request.body);
assert.deepEqual(mail.to, [{ email: sample.verifiedEmail }]);
assert.equal(mail.sender.email, 'no-reply@clancartan.com');
assert.match(mail.textContent, /Panel Admin.*028164/);
assert.match(JSON.parse(sends[1].request.body).textContent, /Panel Súper Reseller/);

await assert.rejects(() => sendPrivilegedEmailCode({ ...sample, apiKey: '' }), /no está configurado/);
await assert.rejects(() => sendPrivilegedEmailCode({ ...sample, panel: 'customer' }), /preparar/);
await assert.rejects(() => sendPrivilegedEmailCode({ ...sample, code: '12345' }), /preparar/);
await assert.rejects(() => sendPrivilegedEmailCode({ ...sample, verifiedEmail: 'incorrecto' }), /preparar/);
assert.equal(sends.length, 2);
await assert.rejects(
  () => sendPrivilegedEmailCode({ ...sample, fetcher: async () => { throw new Error(sample.apiKey); } }),
  { message: 'No se pudo enviar el código de verificación.' },
);
await assert.rejects(
  () => sendPrivilegedEmailCode({ ...sample, fetcher: async () => ({ ok: false }) }),
  { message: 'No se pudo enviar el código de verificación.' },
);
console.log('PASS Brevo transport, argument validation and sanitized errors. No email sent.');
assert.match(mail.htmlContent,/CLAN CARTAN/);
assert.match(mail.htmlContent,/028164/);
assert.match(mail.textContent,/5 minutos/);
assert.match(mail.htmlContent,/5 minutos/);
assert.doesNotMatch(mail.htmlContent+mail.textContent,/Ubicación|IP:|cf-connecting-ip/i);
assert.deepEqual(Object.keys(mail).sort(),['htmlContent','sender','subject','textContent','to']);
console.log('PASS: branded HTML and plain text without network metadata.');
