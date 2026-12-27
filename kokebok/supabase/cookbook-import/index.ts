import "jsr:@supabase/functions-js/edge-runtime.d.ts";
const headers = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Content-Type": "application/json" };
const allowed = new Set(["www.matprat.no","matprat.no","www.godt.no","godt.no"]);
const reply = (status:number, data:unknown) => new Response(JSON.stringify(data), {status, headers});
Deno.serve(async (request:Request) => {
 if (request.method === "OPTIONS") return new Response("ok", {headers});
 if (request.method !== "POST") return reply(405,{error:"Metoden støttes ikke."});
 try {
  const {url} = await request.json(); const target = new URL(url);
  if(target.protocol !== "https:" || !allowed.has(target.hostname) || target.port || target.username || target.password) return reply(400,{error:"Foreløpig støttes bare lenker fra Matprat og Godt."});
  const response=await fetch(target,{redirect:"manual",signal:AbortSignal.timeout(8000),headers:{"Accept":"text/html"}});
  if(!response.ok) return reply(422,{error:"Nettsiden kunne ikke leses. Fyll inn oppskriften selv."});
  if(!(response.headers.get("content-type")||"").includes("text/html")) return reply(422,{error:"Fant ikke en nettside med oppskrift."});
  const reader=response.body?.getReader(); if(!reader) return reply(422,{error:"Tomt svar fra nettsiden."});
  const chunks:Uint8Array[]=[];let size=0;
  while(true){const part=await reader.read();if(part.done)break;size+=part.value.length;if(size>1500000){await reader.cancel();return reply(422,{error:"Nettsiden er for stor å lese."})}chunks.push(part.value)}
  const buf=new Uint8Array(size);let pos=0;for(const c of chunks){buf.set(c,pos);pos+=c.length}
  const html=new TextDecoder().decode(buf);
  const blocks=[...html.matchAll(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script\s*>/gi)].map(m=>m[1]).slice(0,30);
  const found:unknown[]=[];for(const block of blocks){try{found.push(JSON.parse(block))}catch{}}
  return reply(200,{data:found});
 }catch{return reply(422,{error:"Importen feilet. Fyll inn oppskriften selv."})}
});