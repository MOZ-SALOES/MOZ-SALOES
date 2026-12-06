import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.58.0";
const cors={"Access-Control-Allow-Origin":"https://moz-saloes.github.io","Access-Control-Allow-Headers":"authorization, apikey, x-client-info, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"};
const reply=(status:number,body:Record<string,unknown>)=>new Response(JSON.stringify(body),{status,headers:cors});
const b64=(bytes:Uint8Array)=>btoa(String.fromCharCode(...bytes));
async function sha(value:string){return b64(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value))));}
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="POST")return reply(405,{error:"method_not_allowed"});
 const token=(req.headers.get("authorization")??"").replace(/^Bearer\s+/i,"");
 if(!token)return reply(401,{error:"authentication_required"});
 const url=Deno.env.get("SUPABASE_URL")??"";
 let publishable="",secret="";
 try{publishable=JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")??"{}").default??"";secret=JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")??"{}").default??"";}catch{return reply(503,{error:"server_configuration_invalid"});}
 const appId=Deno.env.get("META_APP_ID")??"",appSecret=Deno.env.get("META_APP_SECRET")??"",redirectUri=Deno.env.get("META_REDIRECT_URI")??"",encryptionKey=Deno.env.get("MOZ_META_TOKEN_ENCRYPTION_KEY")??"";
 const version=Deno.env.get("META_GRAPH_API_VERSION")??"v27.0";
 let encryptionBytes:Uint8Array;try{encryptionBytes=Uint8Array.from(atob(encryptionKey),c=>c.charCodeAt(0));}catch{return reply(503,{error:"meta_integration_not_configured"});}
 if(!url||!publishable||!secret||!appId||!appSecret||!redirectUri||encryptionBytes.length!==32)return reply(503,{error:"meta_integration_not_configured"});
 const userClient=createClient(url,publishable,{global:{headers:{Authorization:"Bearer "+token}},auth:{autoRefreshToken:false,persistSession:false}});
 const {data:userData,error:userError}=await userClient.auth.getUser(token);
 if(userError||!userData.user)return reply(401,{error:"invalid_session"});
 const {data:salon,error:salonError}=await userClient.from("salons").select("id").eq("owner_id",userData.user.id).eq("status","active").limit(1).maybeSingle();
 if(salonError||!salon)return reply(403,{error:"active_salon_required"});
 const admin=createClient(url,secret,{auth:{autoRefreshToken:false,persistSession:false}});
 const stateBytes=crypto.getRandomValues(new Uint8Array(32));
 const state=b64(stateBytes).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
 const stateHash=await sha(state);
 await admin.from("meta_oauth_states").delete().eq("user_id",userData.user.id).lt("expires_at",new Date().toISOString());
 const {error:insertError}=await admin.from("meta_oauth_states").insert({user_id:userData.user.id,state_hash:stateHash,redirect_uri:redirectUri,expires_at:new Date(Date.now()+10*60*1000).toISOString()});
 if(insertError)return reply(503,{error:"oauth_state_storage_failed"});
 const authUrl=new URL("https://www.facebook.com/"+version+"/dialog/oauth");
 authUrl.searchParams.set("client_id",appId);
 authUrl.searchParams.set("redirect_uri",redirectUri);
 authUrl.searchParams.set("state",state);
 authUrl.searchParams.set("response_type","code");
 authUrl.searchParams.set("scope","pages_show_list,pages_manage_posts,pages_read_engagement,instagram_basic,instagram_content_publish");
 authUrl.searchParams.set("auth_type","rerequest");
 return reply(200,{authorization_url:authUrl.toString()});
});
