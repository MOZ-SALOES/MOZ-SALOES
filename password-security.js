/* Free, privacy-preserving leaked-password pre-check for MOZ SALÕES.
 * Only the first 5 hex characters of a SHA-1 digest are sent to Pwned Passwords.
 * The password and complete digest never leave the browser.
 * This app-level safeguard does not replace Supabase's server-side paid feature.
 */
(function(){
 'use strict';
 async function check(password){
  if(typeof password!=='string'||!password)return {checked:false,compromised:false,reason:'empty'};
  if(!globalThis.crypto?.subtle||!globalThis.fetch)return {checked:false,compromised:false,reason:'unsupported'};
  try{
   const digest=await crypto.subtle.digest('SHA-1',new TextEncoder().encode(password));
   const hash=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('').toUpperCase();
   const response=await fetch('https://api.pwnedpasswords.com/range/'+hash.slice(0,5),{method:'GET',headers:{'Add-Padding':'true'},cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});
   if(!response.ok)throw new Error('Pwned Passwords indisponível ('+response.status+').');
   const suffix=hash.slice(5),body=await response.text();
   const compromised=body.split(/\r?\n/).some(line=>{const separator=line.indexOf(':');return separator>0&&line.slice(0,separator).trim().toUpperCase()===suffix;});
   return {checked:true,compromised};
  }catch(error){return {checked:false,compromised:false,reason:error?.message||'network'};}
 }
 globalThis.MozPasswordSecurity=Object.freeze({check});
})();
