import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.58.0";
const siteUrl=(Deno.env.get("MOZ_SITE_URL")??"https://moz-saloes.github.io/MOZ-SALOES").replace(/\/$/,"");
const version=Deno.env.get("META_GRAPH_API_VERSION")??"v27.0";
const b64=(bytes:Uint8Array)=>btoa(String.fromCharCode(...bytes));
const unb64=(value:string)=>Uint8Array.from(atob(value),c=>c.charCodeAt(0));
async function sha(value:string){return b64(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value))));}
function redirect(result:string){return Response.redirect(siteUrl+"/moz-divulga.html?"+result,302);}
async function encryptToken(token:string,keyValue:string){
 const keyBytes=unb64(keyValue);
 if(keyBytes.length!==32)throw new Error("invalid_encryption_key");
 const key=await crypto.subtle.importKey("raw",keyBytes,{name:"AES-GCM"},false,["encrypt"]);
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const encrypted=await crypto.subtle.encrypt({name:"AES-GCM",iv},key,new TextEncoder().encode(token));
 return {ciphertext:b64(new Uint8Array(encrypted)),iv:b64(iv)};
}
Deno.serve(async(req:Request)=>{
 if(req.method!=="GET")return new Response("Method not allowed",{status:405});
 const params=new URL(req.url).searchParams;
 const code=params.get("code")??"",state=params.get("state")??"",metaError=params.get("error");
 if(metaError)return redirect("meta_error=access_denied");
 if(!code||!state)return redirect("meta_error=invalid_callback");
 const url=Deno.env.get("SUPABASE_URL")??"",appId=Deno.env.get("META_APP_ID")??"",appSecret=Deno.env.get("META_APP_SECRET")??"",redirectUri=Deno.env.get("META_REDIRECT_URI")??"",encryptionKey=Deno.env.get("MOZ_META_TOKEN_ENCRYPTION_KEY")??"";
 let secret="";
 try{secret=JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")??"{}").default??"";}catch{return redirect("meta_error=server_configuration");}
 if(!url||!secret||!appId||!appSecret||!redirectUri||!encryptionKey)return redirect("meta_error=server_configuration");
 const admin=createClient(url,secret,{auth:{autoRefreshToken:false,persistSession:false}});
 const stateHash=await sha(state);
 const {data:stateRow,error:stateError}=await admin.from("meta_oauth_states").select("id,user_id,redirect_uri").eq("state_hash",stateHash).is("used_at",null).gt("expires_at",new Date().toISOString()).maybeSingle();
 if(stateError||!stateRow)return redirect("meta_error=state_invalid_or_expired");
 const {error:consumeError}=await admin.from("meta_oauth_states").update({used_at:new Date().toISOString()}).eq("id",stateRow.id).is("used_at",null);
 if(consumeError)return redirect("meta_error=state_replay");
 try{
  const exchange=new URLSearchParams({client_id:appId,client_secret:appSecret,redirect_uri:stateRow.redirect_uri,code});
  const shortResponse=await fetch("https://graph.facebook.com/"+version+"/oauth/access_token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:exchange});
  const shortToken=await shortResponse.json();
  if(!shortResponse.ok||!shortToken.access_token)return redirect("meta_error=token_exchange_failed");
  const longParams=new URLSearchParams({grant_type:"fb_exchange_token",client_id:appId,client_secret:appSecret,fb_exchange_token:shortToken.access_token});
  const longUrl=new URL("https://graph.facebook.com/"+version+"/oauth/access_token");longUrl.search=longParams.toString();
  const longResult=await fetch(longUrl);
  const longToken=await longResult.json();
  const userToken=longResult.ok&&longToken.access_token?longToken.access_token:shortToken.access_token;
  const pagesUrl=new URL("https://graph.facebook.com/"+version+"/me/accounts");
  pagesUrl.searchParams.set("fields","id,name,access_token,tasks,instagram_business_account{id,username}");
  pagesUrl.searchParams.set("access_token",userToken);
  const pagesResponse=await fetch(pagesUrl);
  const pages=await pagesResponse.json();
  if(!pagesResponse.ok||!Array.isArray(pages.data)||!pages.data.length)return redirect("meta_error=no_pages_or_permissions");
  const expiresIn=longResult.ok&&longToken.expires_in?longToken.expires_in:shortToken.expires_in;
  const expiresAt=expiresIn?new Date(Date.now()+Number(expiresIn)*1000).toISOString():null;
  let savedPages=0;
  for(const page of pages.data){
   if(!page.id||!page.access_token)continue;
   const tasks=Array.isArray(page.tasks)?page.tasks:[];
   if(!tasks.includes("CREATE_CONTENT")&&!tasks.includes("MANAGE"))continue;
   const encrypted=await encryptToken(page.access_token,encryptionKey);
   const {error:saveError}=await admin.from("meta_social_connections").upsert({
    user_id:stateRow.user_id,page_id:String(page.id),page_name:String(page.name??"Página Facebook"),
    instagram_user_id:page.instagram_business_account?.id?String(page.instagram_business_account.id):null,
    instagram_username:page.instagram_business_account?.username?String(page.instagram_business_account.username):null,
    token_ciphertext:encrypted.ciphertext,token_iv:encrypted.iv,token_expires_at:expiresAt,
    scopes:[],page_tasks:tasks,
    status:"active",updated_at:new Date().toISOString()
   },{onConflict:"user_id,page_id"});
   if(saveError)throw new Error("connection_save_failed");
   savedPages++;
  }
  if(!savedPages)return redirect("meta_error=no_publishable_pages");
  return redirect("meta_connected=1");
 }catch(error){console.error("Meta OAuth callback failed",{name:error instanceof Error?error.name:"unknown"});return redirect("meta_error=connection_failed");}
});
