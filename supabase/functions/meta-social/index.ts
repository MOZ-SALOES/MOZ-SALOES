import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.58.0";
const cors={"Access-Control-Allow-Origin":"https://moz-saloes.github.io","Access-Control-Allow-Headers":"authorization, apikey, x-client-info, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"};
const reply=(status:number,body:Record<string,unknown>)=>new Response(JSON.stringify(body),{status,headers:cors});
const decode=(v:string)=>Uint8Array.from(atob(v),c=>c.charCodeAt(0));
const encode=(v:Uint8Array)=>btoa(String.fromCharCode(...v));
const clean=(v:unknown,max:number)=>typeof v==="string"?v.replace(/[\u0000-\u001f\u007f]/g," ").replace(/\s+/g," ").trim().slice(0,max):"";
const sleep=(ms:number)=>new Promise(resolve=>setTimeout(resolve,ms));
class MetaError extends Error{code:string;constructor(code:string){super(code);this.code=code;}}
async function decryptToken(ciphertext:string,ivValue:string,keyValue:string){
 const raw=decode(keyValue);if(raw.length!==32)throw new Error("invalid_encryption_key");
 const key=await crypto.subtle.importKey("raw",raw,{name:"AES-GCM"},false,["decrypt"]);
 const plain=await crypto.subtle.decrypt({name:"AES-GCM",iv:decode(ivValue)},key,decode(ciphertext));
 return new TextDecoder().decode(plain);
}
async function graphGet(version:string,path:string,params:Record<string,string>){
 const url=new URL("https://graph.facebook.com/"+version+"/"+path);
 for(const [k,v] of Object.entries(params))url.searchParams.set(k,v);
 const response=await fetch(url);
 const data=await response.json();
 if(!response.ok||data.error)throw new MetaError(String(data.error?.code??"meta_api_error"));
 return data;
}
async function graphPost(version:string,path:string,params:Record<string,string>){
 const response=await fetch("https://graph.facebook.com/"+version+"/"+path,{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams(params)});
 const data=await response.json();
 if(!response.ok||data.error)throw new MetaError(String(data.error?.code??"meta_api_error"));
 return data;
}
async function publishFacebook(version:string,pageId:string,token:string,url:string,caption:string){
 const result=await graphPost(version,pageId+"/photos",{url,caption,published:"true",access_token:token});
 return String(result.post_id??result.id??"");
}
async function publishInstagram(version:string,igId:string,token:string,url:string,caption:string){
 const created=await graphPost(version,igId+"/media",{image_url:url,caption,access_token:token});
 const containerId=String(created.id??"");if(!containerId)throw new MetaError("instagram_container_failed");
 let ready=false;
 for(let i=0;i<20;i++){
  await sleep(2000);
  const status=await graphGet(version,containerId,{fields:"status_code",access_token:token});
  if(status.status_code==="FINISHED"){ready=true;break;}
  if(status.status_code==="ERROR"||status.status_code==="EXPIRED")throw new MetaError("instagram_media_processing_failed");
 }
 if(!ready)throw new MetaError("instagram_media_processing_timeout");
 const published=await graphPost(version,igId+"/media_publish",{creation_id:containerId,access_token:token});
 return String(published.id??"");
}
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="POST")return reply(405,{error:"method_not_allowed"});
 const bearer=(req.headers.get("authorization")??"").replace(/^Bearer\s+/i,"");
 if(!bearer)return reply(401,{error:"authentication_required"});
 const url=Deno.env.get("SUPABASE_URL")??"";
 let publishable="",secret="";
 try{publishable=JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")??"{}").default??"";secret=JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")??"{}").default??"";}catch{return reply(503,{error:"server_configuration_invalid"});}
 const appId=Deno.env.get("META_APP_ID")??"",appSecret=Deno.env.get("META_APP_SECRET")??"",redirectUri=Deno.env.get("META_REDIRECT_URI")??"",encryptionKey=Deno.env.get("MOZ_META_TOKEN_ENCRYPTION_KEY")??"";
 const version=Deno.env.get("META_GRAPH_API_VERSION")??"v27.0";
 if(!url||!publishable||!secret)return reply(503,{error:"server_configuration_missing"});
 const userClient=createClient(url,publishable,{global:{headers:{Authorization:"Bearer "+bearer}},auth:{autoRefreshToken:false,persistSession:false}});
 const {data:userData,error:userError}=await userClient.auth.getUser(bearer);
 if(userError||!userData.user)return reply(401,{error:"invalid_session"});
 const userId=userData.user.id;
 const {data:salon,error:salonError}=await userClient.from("salons").select("id").eq("owner_id",userId).eq("status","active").limit(1).maybeSingle();
 if(salonError||!salon)return reply(403,{error:"active_salon_required"});
 let body:Record<string,unknown>;try{body=await req.json();}catch{return reply(400,{error:"invalid_json"});}
 const admin=createClient(url,secret,{auth:{autoRefreshToken:false,persistSession:false}});
 let encryptionValid=false;try{encryptionValid=decode(encryptionKey).length===32;}catch{}
 const configured=Boolean(appId&&appSecret&&redirectUri&&encryptionValid);
 if(body.action==="status")return reply(200,{enabled:configured});
 if(!configured)return reply(503,{error:"meta_integration_not_configured"});
 if(body.action==="disconnect"){
  const pageId=clean(body.page_id,80);if(!pageId)return reply(400,{error:"page_id_required"});
  const {error}=await admin.from("meta_social_connections").update({status:"revoked",token_ciphertext:"",token_iv:"",updated_at:new Date().toISOString()}).eq("user_id",userId).eq("page_id",pageId);
  if(error)return reply(503,{error:"disconnect_failed"});
  return reply(200,{disconnected:true});
 }
 if(body.action==="list"){
  const {data:connections,error}=await admin.from("meta_social_connections").select("page_id,page_name,instagram_user_id,instagram_username,status,token_expires_at").eq("user_id",userId).eq("status","active").order("page_name");
  if(error)return reply(503,{error:"connection_list_unavailable"});
  const {data:publications}=await admin.from("meta_publications").select("page_id,destination,status,caption,provider_post_id,error_code,created_at").eq("user_id",userId).order("created_at",{ascending:false}).limit(20);
  return reply(200,{connections:connections??[],publications:publications??[]});
 }
 if(body.action!=="publish")return reply(400,{error:"unsupported_action"});
 const pageId=clean(body.page_id,80),rawCaption=typeof body.caption==="string"?body.caption:"",caption=clean(rawCaption,2200),idempotencyKey=clean(body.idempotency_key,64);
 const targets=Array.isArray(body.targets)?body.targets.filter((x):x is string=>x==="facebook"||x==="instagram"):[];
 const mime=clean(body.mime_type,40);
 const imageBase64=typeof body.image_base64==="string"?body.image_base64:"";
 if(!pageId||!targets.length||new Set(targets).size!==targets.length||!idempotencyKey.match(/^[a-f0-9]{64}$/)||!caption||!["image/png","image/jpeg","image/webp"].includes(mime)||imageBase64.length<1000||imageBase64.length>8000000)return reply(400,{error:"invalid_publication_payload"});
 const {data:connection,error:connectionError}=await admin.from("meta_social_connections").select("*").eq("user_id",userId).eq("page_id",pageId).eq("status","active").maybeSingle();
 if(connectionError||!connection)return reply(404,{error:"meta_page_not_connected"});
 if(connection.token_expires_at&&new Date(connection.token_expires_at).getTime()<Date.now()){
  await admin.from("meta_social_connections").update({status:"reconnect_required",updated_at:new Date().toISOString()}).eq("id",connection.id);
  return reply(401,{error:"meta_reconnect_required"});
 }
 let pageToken:string;try{pageToken=await decryptToken(connection.token_ciphertext,connection.token_iv,encryptionKey);}catch{return reply(503,{error:"token_decryption_failed"});}
 const results:Record<string,unknown>[]=[];
 const claimed:{destination:string,id:string,claim:string}[]=[];
 const staleBefore=new Date(Date.now()-15*60*1000).toISOString();
 for(const destination of targets){
  if(destination==="instagram"&&!connection.instagram_user_id){results.push({destination,status:"failed",error:"instagram_not_linked"});continue;}
  const {data:existing}=await admin.from("meta_publications").select("id,status,updated_at").eq("user_id",userId).eq("page_id",pageId).eq("idempotency_key",idempotencyKey).eq("destination",destination).maybeSingle();
  if(existing?.status==="published"){results.push({destination,status:"already_published",provider_post_id:undefined});continue;}
  if(existing?.status==="processing"&&new Date(existing.updated_at).getTime()>Date.now()-15*60*1000){results.push({destination,status:"already_processing"});continue;}
  const claim=crypto.randomUUID();
  if(existing){
   let update=admin.from("meta_publications").update({status:"processing",claim_token:claim,caption,updated_at:new Date().toISOString(),error_code:null}).eq("id",existing.id).eq("status",existing.status);
   if(existing.status==="processing")update=update.lt("updated_at",staleBefore);
   const {data:updated,error}=await update.select("id").maybeSingle();
   if(error||!updated){results.push({destination,status:"already_processing"});continue;}
   claimed.push({destination,id:updated.id,claim});
  }else{
   const {data:inserted,error}=await admin.from("meta_publications").insert({user_id:userId,page_id:pageId,idempotency_key:idempotencyKey,destination,status:"processing",claim_token:claim,caption}).select("id").maybeSingle();
   if(error||!inserted){results.push({destination,status:"already_processing"});continue;}
   claimed.push({destination,id:inserted.id,claim});
  }
 }
 if(!claimed.length)return reply(200,{results});
 let bytes:Uint8Array;try{bytes=decode(imageBase64);}catch{return reply(400,{error:"invalid_image_data"});}
 if(bytes.length>5*1024*1024)return reply(413,{error:"image_too_large"});
 const captionBytes=new TextEncoder().encode(rawCaption+"|"+pageId);
 const keyMaterial=new Uint8Array(bytes.length+captionBytes.length);keyMaterial.set(bytes);keyMaterial.set(captionBytes,bytes.length);
 const digest=new Uint8Array(await crypto.subtle.digest("SHA-256",keyMaterial));
 const expectedKey=Array.from(digest).map(x=>x.toString(16).padStart(2,"0")).join("");
 if(expectedKey!==idempotencyKey)return reply(400,{error:"idempotency_key_mismatch"});
 const extension=mime==="image/png"?"png":mime==="image/jpeg"?"jpg":"webp";
 const mediaPath=userId+"/"+new Date().toISOString().slice(0,10)+"/"+crypto.randomUUID()+"."+extension;
 const {error:uploadError}=await admin.storage.from("meta-social-media").upload(mediaPath,bytes,{contentType:mime,upsert:false});
 if(uploadError){
  for(const item of claimed)await admin.from("meta_publications").update({status:"failed",claim_token:null,error_code:"media_upload_failed",updated_at:new Date().toISOString()}).eq("id",item.id).eq("claim_token",item.claim);
  return reply(503,{error:"media_upload_failed",results});
 }
 const {data:signed,error:signedError}=await admin.storage.from("meta-social-media").createSignedUrl(mediaPath,900);
 if(signedError||!signed?.signedUrl){
  for(const item of claimed)await admin.from("meta_publications").update({status:"failed",claim_token:null,error_code:"media_url_failed",updated_at:new Date().toISOString()}).eq("id",item.id).eq("claim_token",item.claim);
  return reply(503,{error:"media_url_failed",results});
 }
 for(const item of claimed){
  await admin.from("meta_publications").update({media_path:mediaPath,updated_at:new Date().toISOString()}).eq("id",item.id).eq("claim_token",item.claim);
  try{
   const postId=item.destination==="facebook"
    ?await publishFacebook(version,pageId,pageToken,signed.signedUrl,caption)
    :await publishInstagram(version,String(connection.instagram_user_id),pageToken,signed.signedUrl,caption);
   await admin.from("meta_publications").update({status:"published",provider_post_id:postId,claim_token:null,error_code:null,updated_at:new Date().toISOString()}).eq("id",item.id).eq("claim_token",item.claim);
   results.push({destination:item.destination,status:"published",provider_post_id:postId});
  }catch(error){
   const code=error instanceof MetaError?error.code:"meta_publish_failed";
   if(code==="190")await admin.from("meta_social_connections").update({status:"reconnect_required",updated_at:new Date().toISOString()}).eq("id",connection.id);
   const status=code==="190"?"reconnect_required":"failed";
   await admin.from("meta_publications").update({status,claim_token:null,error_code:code,updated_at:new Date().toISOString()}).eq("id",item.id).eq("claim_token",item.claim);
   results.push({destination:item.destination,status,error:code});
  }
 }
 return reply(200,{results});
});
