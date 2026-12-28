// MAYAR KOZMETIK privacy-conscious analytics endpoint
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, GET, OPTIONS"};
const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{...cors,"Content-Type":"application/json"}});
Deno.serve(async(req)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 const url=Deno.env.get("SUPABASE_URL")!,serviceKey=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,anonKey=Deno.env.get("SUPABASE_ANON_KEY")!;
 const adminClient=createClient(url,serviceKey);
 if(req.method==="POST"){
  const body=await req.json().catch(()=>null);
  if(!body||!["visit","product_view","performance"].includes(body.event_type))return json({error:"Invalid event"},400);
  const ip=req.headers.get("cf-connecting-ip")||req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()||"unknown";
  const salt=Deno.env.get("ANALYTICS_IP_SALT");if(!salt)return json({error:"Analytics salt is not configured"},503);
  const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(salt+":"+ip));
  const ipHash=Array.from(new Uint8Array(digest)).map(x=>x.toString(16).padStart(2,"0")).join("");
  const ua=req.headers.get("user-agent")||"",visitorId=String(body.visitor_id||"").slice(0,80);
  if(!visitorId)return json({error:"Missing visitor id"},400);
  const {error}=await adminClient.from("mayar_analytics_events").insert({event_type:body.event_type,visitor_id:visitorId,ip_hash:ipHash,device_type:/mobile|android|iphone/i.test(ua)?"mobile":/tablet|ipad/i.test(ua)?"tablet":"desktop",page_path:String(body.page_path||"/").slice(0,500),product_id:body.product_id==null?null:String(body.product_id).slice(0,100),product_name:body.product_name==null?null:String(body.product_name).slice(0,250),duration_ms:Number.isFinite(Number(body.duration_ms))?Math.max(0,Math.min(3600000,Number(body.duration_ms))):null,load_ms:Number.isFinite(Number(body.load_ms))?Math.max(0,Math.min(120000,Number(body.load_ms))):null,referrer:String(body.referrer||"").slice(0,500)});
  if(error)return json({error:"Could not save event"},500);return json({ok:true});
 }
 if(req.method==="GET"){
  const auth=req.headers.get("Authorization")||"",userClient=createClient(url,anonKey,{global:{headers:{Authorization:auth}}});
  const {data:{user},error:authError}=await userClient.auth.getUser();if(authError||!user)return json({error:"Unauthorized"},401);
  const {data:admin}=await adminClient.from("admin_users").select("user_id").eq("user_id",user.id).maybeSingle();if(!admin)return json({error:"Forbidden"},403);
  const since=new Date(Date.now()-30*86400000).toISOString(),{data,error}=await adminClient.from("mayar_analytics_events").select("*").gte("created_at",since).order("created_at",{ascending:false}).limit(10000);
  if(error)return json({error:"Could not load analytics"},500);
  const rows=data||[],visits=rows.filter(x=>x.event_type==="visit"),products=rows.filter(x=>x.event_type==="product_view"),perf=rows.filter(x=>x.event_type==="performance"&&x.load_ms!=null);
  const byProduct=new Map(),byVisitor=new Map();
  for(const x of products){const k=x.product_id||x.product_name||"unknown",v=byProduct.get(k)||{product_id:x.product_id,name:x.product_name||"Ürün",views:0,total_ms:0,timed:0};v.views++;if(x.duration_ms!=null){v.total_ms+=x.duration_ms;v.timed++}byProduct.set(k,v)}
  for(const x of [...rows].reverse()){const v=byVisitor.get(x.visitor_id)||{visitor_id:x.visitor_id,ip_hash:x.ip_hash,device:x.device_type,first_seen:x.created_at,last_seen:x.created_at,products:[]};v.last_seen=x.created_at;if(x.event_type==="product_view")v.products.push({name:x.product_name||"Ürün",duration_ms:x.duration_ms});byVisitor.set(x.visitor_id,v)}
  return json({summary:{visits:visits.length,unique_visitors:new Set(visits.map(x=>x.visitor_id)).size,ip_groups:new Set(visits.map(x=>x.ip_hash)).size,product_views:products.length,avg_load_ms:perf.length?Math.round(perf.reduce((a,b)=>a+b.load_ms,0)/perf.length):null},products:[...byProduct.values()].map(x=>({...x,avg_seconds:x.timed?Math.round(x.total_ms/x.timed/1000):null})).sort((a,b)=>b.views-a.views).slice(0,100),visitors:[...byVisitor.values()].sort((a,b)=>b.last_seen.localeCompare(a.last_seen)).slice(0,300),generated_at:new Date().toISOString()});
 }
 return json({error:"Method not allowed"},405);
});