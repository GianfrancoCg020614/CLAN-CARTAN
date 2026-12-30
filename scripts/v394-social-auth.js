/* Run before analytics so a one-use authorization code never reaches page views. */
(function () {
  'use strict';
  const page = document.documentElement;
  if (page.hasAttribute('data-cc-private-panel') || location.pathname !== '/') return;
  const root='https://pqalxtrcyrpmwqdlibqd.supabase.co',key='sb_publishable_nsp19gAqsdRak3JqWpusUg_Qd6mQr0n';
  const storageKey = 'cc394-oauth-pkce';
  const providers = { google: 'Google', apple: 'Apple' };
  const canonical = ['https://www.clancartan.com', 'https://clancartan.com'].includes(location.origin);
  const icons={google:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.5-.2-2.2H12v4.2h5.4a4.6 4.6 0 0 1-2 3v2.7h3.2c1.9-1.8 3-4.4 3-7.7Z"/><path fill="#34A853" d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.7c-.9.6-2 .9-3.4.9-2.6 0-4.8-1.8-5.6-4.2H3.1v2.8A10 10 0 0 0 12 22Z"/><path fill="#FBBC05" d="M6.4 13.6a6 6 0 0 1 0-3.2V7.6H3.1a10 10 0 0 0 0 8.8l3.3-2.8Z"/><path fill="#EA4335" d="M12 6.2c1.5 0 2.8.5 3.8 1.5l2.9-2.9A9.6 9.6 0 0 0 12 2a10 10 0 0 0-8.9 5.6l3.3 2.8C7.2 8 9.4 6.2 12 6.2Z"/></svg>',apple:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M17.1 12.4c0-2.1 1.7-3.1 1.8-3.2-1-1.5-2.6-1.7-3.1-1.7-1.3-.1-2.6.8-3.3.8-.6 0-1.6-.8-2.7-.8-1.4 0-2.7.8-3.4 2-1.4 2.4-.4 6 1 8 .7 1 1.5 2.1 2.6 2.1 1 0 1.5-.7 2.8-.7s1.7.7 2.9.7 1.9-1 2.6-2c.8-1.1 1.1-2.1 1.1-2.2-.1 0-2.3-.9-2.3-3Zm-2.2-6.1c.6-.8 1.1-1.8 1-2.8-1 .1-2 .7-2.7 1.4-.6.7-1.1 1.8-1 2.8 1 .1 2.1-.6 2.7-1.4Z"/></svg>'};

  // Only consume a return for a request started in this tab. Leave recovery and referral links alone.
  function takeReturn() {
    if (!canonical) return;
    const url = new URL(location.href);
    const hash = new URLSearchParams(url.hash.slice(1));
    const failed = params => ['error','error_description','error_code'].some(k => params.has(k));
    const code = url.searchParams.get('code');
    if ((!code && !failed(hash) && !failed(url.searchParams)) || hash.has('type') || hash.has('access_token')) return;
    let saved;
    try {
      saved = sessionStorage.getItem(storageKey);
      if (!saved) return;
      sessionStorage.removeItem(storageKey);
    } catch { return; }
    const error = failed(url.searchParams) || failed(hash);
    for (const k of ['error','error_description','error_code']) {
      url.searchParams.delete(k);
      hash.delete(k);
    }
    url.searchParams.delete('code');
    if (failed(new URLSearchParams(url.hash.slice(1)))) url.hash = hash.toString();
    history.replaceState(history.state, '', url.pathname + url.search + url.hash);
    try { saved = JSON.parse(saved); } catch { saved = null; }
    return { saved, code, error };
  }
  let pending = takeReturn();
  if (pending) page.setAttribute('data-cc-oauth-return','');

  function mount() {
    const gate = document.getElementById('cc-real-login');
    const form = document.getElementById('cc-real-form');
    const submit = document.getElementById('cc-real-button');
    if (!gate || !form) {
      page.removeAttribute('data-cc-oauth-return');
      return;
    }
    const area = document.createElement('div');
    area.className = 'cc394-social';
    area.hidden = true;
    area.setAttribute('role', 'group');
    area.setAttribute('aria-label','Ingresar con una cuenta vinculada');
    const message = document.createElement('p');
    message.className = 'cc-social-notice';
    message.setAttribute('role','status');
    const divider = document.createElement('span');
    divider.className = 'cc-social-divider';
    divider.textContent = 'o usa tu correo';
    const buttons = {};
    let busy = false;
    for (const [provider, label] of Object.entries(providers)) {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.provider = provider;
      button.hidden = button.disabled = true;
      button.innerHTML = icons[provider];
      button.append('Continuar con ' + label);
      button.addEventListener('click', () => begin(provider));
      buttons[provider] = button;
      area.append(button);
    }
    area.append(divider);
    form.before(message,area);

    function sync() {
      area.hidden = Object.values(buttons).every(button => button.hidden);
      for (const button of Object.values(buttons)) button.disabled = button.hidden || busy || !!submit?.disabled;
      area.setAttribute('aria-busy', String(busy));
    }
    if (submit) new MutationObserver(sync).observe(submit,{ attributes:true, attributeFilter:['disabled'] });
    gate.querySelector('#cc-register-toggle')?.addEventListener('click', () => { message.textContent = ''; });
    form.addEventListener('submit', () => { message.textContent = ''; });
    // Google fills the public profile. Supabase verifies the email independently
    // and enforces the same declarations before creating a new account.
    function googleSignup() {
      const email=gate.querySelector('#cc-real-email'),name=gate.querySelector('#cc-v81-name');
      const controls=document.createElement('section');
      controls.className='cc-google-register';controls.hidden=true;
      const select=document.createElement('button'),info=document.createElement('p');
      select.type='button';info.setAttribute('role','status');
      controls.append(select,info);form.before(controls);
      const password=gate.querySelector('#cc-real-pass'),confirm=gate.querySelector('#cc-v81-confirm');
      const help=gate.querySelector('#cc-register-help');
      const oldHelp=help.textContent;
      let ready=false,requesting=false,active='',seq=0,clientId,loading;
      const signup=()=>gate.hasAttribute('data-signup');
      const pending=()=>gate.querySelector('#cc-register-toggle')?.disabled;
      function reset(){
        seq++;requesting=false;select.disabled=false;
        if(active&&gate.querySelector('#cc91-confirm')?.style.display!=='block')email.value='';
        active='';email.readOnly=false;password.required=true;
        gate.removeAttribute('data-google-signup');help.textContent=oldHelp;
        select.innerHTML=icons.google;select.append('Registrarme con Google');
        info.textContent='Usa tu nombre y correo de Google. Confirmarás el correo con un código de CLAN CARTAN.';
      }
      async function prepare(){
        if(!signup()){reset();controls.hidden=true;return;}
        if(ready){controls.hidden=false;return;}
        if(loading)return;
        loading=true;
        try{
          const res=await fetch(root+'/functions/v1/cc-google-client',{headers:{apikey:key},cache:'no-store',signal:AbortSignal.timeout(8500)});
          if(!res.ok)return;
          clientId=(await res.json()).client_id;
          if(!/^[0-9]{3,32}-[a-z0-9_-]{8,150}\.apps\.googleusercontent\.com$/i.test(clientId||''))return;
          if(!window.google?.accounts?.oauth2){
            await new Promise((resolve,reject)=>{
              const sdk=document.createElement('script');
              sdk.src='https://accounts.google.com/gsi/client';sdk.async=true;
              sdk.onload=resolve;sdk.onerror=reject;document.head.append(sdk);
            });
          }
          if(!window.google?.accounts?.oauth2)return;
          ready=true;controls.hidden=!signup();
        }catch{/* Email registration remains available. */}
        finally{loading=false;}
      }
      select.addEventListener('click',()=>{
        if(!signup()||pending()||requesting)return;
        if(active){reset();email.focus();return;}
        const turn=++seq;
        const here=()=>turn===seq&&signup()&&!pending()&&!window.CC_V53_SESSION&&gate.style.display!=='none';
        const done=()=>{if(seq===turn){select.disabled=false;requesting=false;}};
        const failed=()=>{
          if(here())info.textContent='No se completó la selección. Intenta de nuevo o usa el registro con correo.';
          done();
        };
        requesting=true;select.disabled=true;
        info.textContent='Selecciona tu cuenta de Google…';
        try{
          window.google.accounts.oauth2.initTokenClient({
            client_id:clientId,scope:'openid email profile',prompt:'select_account',
            include_granted_scopes:false,error_callback:failed,
            callback:async response=>{
              if(!here()||!response?.access_token||response.error){failed();return;}
              try{
                const profile=await fetch('https://openidconnect.googleapis.com/v1/userinfo',{
                  headers:{Authorization:'Bearer '+response.access_token},credentials:'omit',
                  redirect:'error',cache:'no-store',signal:AbortSignal.timeout(12000)
                });
                if(!profile.ok)throw Error();
                const person=await profile.json();
                if(person.email_verified!==true||typeof person.email!=='string'||!person.email.includes('@'))throw Error();
                if(!here())return;
                active=person.email.trim().toLowerCase();email.value=active;email.readOnly=true;
                if(!name.value.trim()&&person.name)name.value=String(person.name).slice(0,150);
                password.value='';confirm.value='';password.required=false;
                gate.setAttribute('data-google-signup','');
                select.textContent='Usar otro método';
                info.textContent='Correo de Google seleccionado. Completa el perfil y confirma con el código que recibirás por correo.';
                help.textContent='Después de confirmar, podrás ingresar con Google.';
              }catch{failed();}finally{done();}
            }
          }).requestAccessToken();
        }catch{failed();}
      });
      reset();
      window.ccGoogleRegistration=Object.freeze({matches:value=>!!active&&signup()&&value===active});
      new MutationObserver(prepare).observe(gate,{attributes:true,attributeFilter:['data-signup']});
      void prepare();
    }
    async function availability() {
      if (!canonical) return;
      try {
        const response = await fetch(root + '/auth/v1/settings', {
          cache: 'no-store', headers: { apikey: key }, signal: AbortSignal.timeout(9000)
        });
        if (!response.ok) return;
        const { external,disable_signup } = await response.json();
        if(external?.google&&external?.email&&disable_signup===false)googleSignup();
        for (const [name,button] of Object.entries(buttons)) button.hidden = external?.[name] !== true;
        sync();
      } catch { /* Email stays usable if the settings endpoint is unreachable. */ }
    }

    const base64url = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes)))
      .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    async function begin(provider) {
      if (!canonical || busy || buttons[provider].disabled || gate.hasAttribute('data-signup')) return;
      busy = true;
      sync();
      message.textContent = 'Conectando con ' + providers[provider] + '…';
      try {
        const verifier = base64url(crypto.getRandomValues(new Uint8Array(48)));
        const challenge = base64url(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier)));
        sessionStorage.setItem(storageKey, JSON.stringify({ verifier, provider, created: Date.now() }));
        const url = new URL(root + '/auth/v1/authorize');
        url.search = new URLSearchParams({
          provider, redirect_to: location.origin + '/', code_challenge: challenge, code_challenge_method: 's256'
        });
        location.assign(url.href);
      } catch {
        busy = false;
        sync();
        message.textContent = 'No se pudo abrir el acceso seguro. Permite el almacenamiento de este sitio o usa tu correo.';
      }
    }
    window.addEventListener('pageshow', e => {
      if (!e.persisted || !busy) return;
      busy = false;
      message.textContent = '';
      try { sessionStorage.removeItem(storageKey); } catch {}
      sync();
    });

    async function finish({ saved, code, error }) {
      window.cc77Auth?.(false);
      const age = Date.now() - saved?.created;
      if (!Object.hasOwn(providers,saved?.provider) || !/^[A-Za-z0-9_-]{64}$/.test(saved?.verifier) ||
          !Number.isFinite(age) || age < 0 || age > 900000) {
        message.textContent = 'Este intento venció. Vuelve a iniciar sesión.';
        return;
      }
      if (error) {
        message.textContent = 'No se completó el acceso con ' + providers[saved.provider] +
          '. Usa el correo de tu cuenta. Si eres nuevo, selecciona «Crear cuenta nueva».';
        return;
      }
      busy = true;
      sync();
      message.textContent = 'Verificando tu cuenta de ' + providers[saved.provider] + '…';
      const install = window.cc394BeginOAuthSession?.();
      let token;
      try {
        if (!install) throw Error();
        const response = await fetch(root + '/auth/v1/token?grant_type=pkce', {
          method: 'POST', headers: { apikey: key, 'Content-Type': 'application/json' },
          body: JSON.stringify({ auth_code: code, code_verifier: saved.verifier }),
          signal: AbortSignal.timeout(20000)
        });
        const auth = await response.json();
        if (!response.ok || !auth.access_token || !auth.refresh_token) throw Error();
        token = auth.access_token;
        if (!await install(auth)) throw Error();
        message.textContent = '';
      } catch {
        if (token) void fetch(root + '/auth/v1/logout?scope=local', {
          method:'POST', headers:{ apikey:key, Authorization:'Bearer ' + token }
        }).catch(() => {});
        if (!window.CC_V53_SESSION) message.textContent = 'No pudimos verificar tu cuenta. Vuelve a intentarlo o ingresa con tu correo.';
      } finally {
        busy = false;
        sync();
      }
    }
    void availability();
    if (pending) {
      void finish(pending).finally(() => page.removeAttribute('data-cc-oauth-return'));
      pending = null;
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',mount,{once:true});
  else mount();
})();
