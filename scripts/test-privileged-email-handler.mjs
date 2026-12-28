import assert from 'node:assert/strict';
import { createHandler } from '../supabase/functions/cc-privileged-email/handler.mjs';

const origin = 'https://www.clancartan.com';
const user = '10000000-0000-4000-8000-000000000001';
const session = '10000000-0000-4000-8000-000000000002';
const env = new Map([
  ['SUPABASE_URL', 'https://auth.example.test'], ['SUPABASE_ANON_KEY', 'local-anon'],
  ['SUPABASE_SERVICE_ROLE_KEY', 'local-service'], ['BREVO_API_KEY_CONTROL', 'local-mail'],
  ['BREVO_API_KEY', 'not-for-control'],
  ['CC_PRIVILEGED_OTP_SECRET', 'test-only-secret-for-validation-not-production'],
]);
const token = payload => `test.${Buffer.from(JSON.stringify(payload)).toString('base64url')}.test`;
const passwordSession = token({ sub: user, session_id: session, amr: [{ method: 'password' }] });
const codes = [];
const attempts = [];
let canAccess = true;
let senderAvailable = true;
let issued = null;
const handler = createHandler({
  env: name => env.get(name),
  fetcher: async (url, request) => {
    if (url.endsWith('/auth/v1/user')) {
      return Response.json({ id: user, email: 'confirmed@example.test', email_confirmed_at: '2026-01-01' });
    }
    if (url.endsWith('/cc_privileged_panel_eligible')) {
      assert.equal(request.headers.apikey, 'local-anon');
      return Response.json(canAccess);
    }
    if (url.endsWith('/cc_privileged_email_service')) {
      assert.equal(request.headers.authorization, 'Bearer local-service');
      const body = JSON.parse(request.body);
      attempts.push(body);
      assert.equal(body.p_user, user);
      assert.equal(body.p_session, session);
      assert.match(body.p_digest, /^[a-f0-9]{64}$/);
      if (body.p_action === 'issue') {
        issued = body;
        return Response.json(true);
      }
      return Response.json(body.p_digest === issued.p_digest);
    }
    assert.equal(url, 'https://api.brevo.com/v3/smtp/email');
    assert.equal(request.headers['api-key'], 'local-mail');
    const mail = JSON.parse(request.body);
    assert.deepEqual(mail.to, [{ email: 'confirmed@example.test' }]);
    codes.push(mail.textContent.match(/\b\d{6}\b/)[0]);
    return Response.json({}, { status: senderAvailable ? 201 : 503 });
  },
});
const request = (body, jwt = passwordSession) => handler(new Request(origin + '/otp', {
  method: 'POST', headers: { origin, authorization: `Bearer ${jwt}`, 'content-type': 'application/json' },
  body: JSON.stringify(body),
}));
const payload = { action: 'issue', panel: 'admin', email: 'ignored@example.test' };
canAccess = false;
assert.equal((await request(payload)).status, 403);
assert.equal(codes.length, 0);
canAccess = true;
assert.equal((await request(payload, token({ sub: user, session_id: session, amr: [{ method: 'otp' }] }))).status, 403);
const response = await request(payload);
assert.equal(response.status, 200);
const result = await response.json();
assert.equal(result.sent, true);
assert.equal(result.resendAfterSeconds, 60);
assert.equal(Object.hasOwn(result, 'code'), false);
assert.equal(codes.length, 1);
const verified = await request({ action: 'verify', panel: 'admin', challenge: result.challenge, code: codes[0] });
assert.deepEqual(await verified.json(), { verified: true });
assert.equal(attempts.length, 2);
senderAvailable = false;
const failed = await request(payload);
assert.equal(failed.status, 503);
const detail = await failed.json();
assert.equal(detail.sent, undefined);
console.log('PASS role and password checks, verified recipient, server-side digest, and failed-send handling. No email sent.');
assert.equal(detail.reason,'delivery');

const unconfigured = createHandler({env: name => name === 'BREVO_API_KEY_CONTROL' ? undefined : env.get(name),
  fetcher: () => {throw new Error('unexpected request');}});
const noSecret = await unconfigured(new Request(origin + '/otp',{method:'POST',headers:{origin}}));
assert.equal(noSecret.status,503);
assert.match((await noSecret.json()).error,/no está disponible/);
console.log('PASS: private sender uses only BREVO_API_KEY_CONTROL.');
