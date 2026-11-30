export async function onRequest({request,env}) {
 const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'};
 const reply=(v,status=200)=>new Response(JSON.stringify(v),{status,headers});
 if(!env.DB)return reply({error:'DB not configured'},503);
 if(request.method==='GET'){const row=await env.DB.prepare('SELECT payload FROM directory WHERE id=1').first();return row?new Response(row.payload,{headers}):reply(null);}
 if(request.method!=='PUT')return reply({error:'method'},405);
 if(!env.ADMIN_PASSWORD||request.headers.get('Authorization')!=='Bearer '+env.ADMIN_PASSWORD)return reply({error:'unauthorized'},401);
 try{const raw=await request.text();if(raw.length>100000)return reply({error:'too large'},413);const a=JSON.parse(raw);if(!Array.isArray(a)||a.length>100||a.some(v=>!v||typeof v.name!=='string'||typeof v.slug!=='string'||! /^[a-z0-9-]+$/.test(v.slug)||Object.values(v).some(x=>typeof x!=='string'))||new Set(a.map(v=>v.slug)).size!==a.length)return reply({error:'invalid data'},400);await env.DB.prepare('INSERT INTO directory(id,payload) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload').bind(JSON.stringify(a)).run();return reply({ok:true});}catch{return reply({error:'save failed'},500);}
}
