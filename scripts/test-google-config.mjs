import assert from 'node:assert/strict';
import {publicClient} from '../supabase/functions/cc-google-client/handler.mjs';
const project='https://project.example',url=project+'/functions/v1/cc-google-client';
const origin='https://www.clancartan.com',apikey='sb_publishable_123456789abcdefgh';
const id='12345678-abcdefg12345.apps.googleusercontent.com';
const redirect='https://accounts.google.com/o/oauth2/v2/auth?state=PRIVATE&client_id='+id+'&redirect_uri='+encodeURIComponent(project+'/auth/v1/callback');
async function check({site=origin,key=apikey,auth=true,location=redirect,status=200,expected=null,signups=true}={}){
 let count=0;
 const res=await publicClient(new Request(url,{headers:{origin:site,apikey:key}}),project,async(u,init)=>{
  count++;
  assert.equal(init.redirect,'manual');assert.equal(u.origin,project);
  if(u.pathname==='/auth/v1/settings')return Response.json({external:{google:auth,email:true},disable_signup:!signups});
  assert.equal(u.pathname,'/auth/v1/authorize');return Response.redirect(location,302);
 });
 assert.equal(res.status,status);
 if(status===200)assert.deepEqual(await res.json(),{client_id:expected});
 if(status>300)assert.equal(count,0);
 if(!auth||!signups)assert.equal(count,1);
}
await check({expected:id});
await check({site:'https://clancartan.com',expected:id});
await check({site:'https://example.test',status:403});
await check({key:'',status:401});
await check({auth:false});await check({signups:false});
await check({location:redirect.replace('accounts.google.com','accounts.google.com.fake.invalid')});
await check({location:redirect.replace('project.example','other.example')});
console.log('PASS Google public configuration, disabled provider, origin, key, signup, redirect and state isolation');
