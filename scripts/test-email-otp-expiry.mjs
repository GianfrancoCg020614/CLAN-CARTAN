import {PGlite} from '@electric-sql/pglite';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const db=new PGlite();
const setup=readFileSync('scripts/test-privileged-panel-authorization.sh','utf8').split("cat <<'SQL'\n")[1].split('\nSQL\n')[0];
await db.exec(setup);
for (const name of ['privileged-panel-authorization','privileged-panel-email-otp']) {
  await db.exec(readFileSync('supabase/patches/'+name+'.sql','utf8'));
}
const action=async (op,session,digest='1')=>{
  await db.exec('set role service_role');
  const {rows}=await db.query(`select cc_privileged_email_service($1,'00000000-0000-0000-0000-000000000001',$2,'admin',$3,$4) ok`,
    [op,'00000000-0000-0000-0000-0000000000'+session,'00000000-0000-0000-0000-0000000001'+session,digest.repeat(64)]);
  await db.exec('reset role');
  return rows[0].ok;
};
assert.equal(await action('issue',11),true);
assert.equal((await db.query('select extract(epoch from expires_at-issued_at)::integer as duration from cc_internal.privileged_email_challenges')).rows[0].duration,300);
assert.equal(await action('verify',11,'3'),false);
assert.equal(await action('verify',11),true);
assert.equal(await action('verify',11),false);
assert.equal(await action('issue',12),true);
await db.exec("update cc_internal.privileged_email_challenges set expires_at=now()-interval '1 second' where verified_at is null");
assert.equal(await action('verify',12),false);
console.log('PASS: 300 seconds, incorrect, successful, reused and expired codes.');
await db.close();
