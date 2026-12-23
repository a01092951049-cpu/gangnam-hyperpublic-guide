import MarkdownIt from './_markdown-it.js';
const names={"running-rabbit":"달토 (달리는토끼)","you-and-me":"유앤미","aura":"아우라","signet":"시그넷","dopamine":"도파민"};
const md = new MarkdownIt({html:false});
const escape = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const fallback=["2026-12-03-강남-하이퍼블릭-1부와-2부-예약-시간에-따라-확인할-것","2026-12-03-강남-하이퍼블릭-가격표-읽는-법-주대·tc·룸티와-2인-비용-예시","2026-12-07-bill-and-extras","2026-12-07-compare-venues","2026-12-07-dalto-samjeong-hotel","2026-12-07-deposit-cancellation","2026-12-07-group-reservation","2026-12-07-reservation-checklist","2026-12-07-seolleung-elite-dopamine","2026-12-07-you-and-me-tirol-hotel","2026-12-15-four-person-cost","2026-12-23-강남-하이퍼블릭-자정-예약-금요일-밤-12시-반은-언제일까"];
const base='https://gangnam-hyperpublic-guide.pages.dev';
const types={posts:'일반 글', reviews:'이용후기'};
const perPage=8;
const css=`
.vb{color:#172333;max-width:850px;margin:0 auto;padding:32px 18px 64px;overflow-wrap:anywhere;font:16px/1.8 system-ui,sans-serif}
.vb h1,.vb h2,.vb h3{line-height:1.35;letter-spacing:-.035em;margin:1.4em 0 .55em}
.vb h1{font-size:clamp(26px,5vw,38px);margin-top:12px;text-wrap:balance}
.vb h2{font-size:25px}.vb h3{font-size:20px}.vb a{color:#155079;text-decoration:underline;text-underline-offset:4px}
.vb .row{display:flex;align-items:center;justify-content:space-between;gap:16px;background:white;padding:15px 18px;border:1px solid #e4dbcb;border-radius:12px;margin:9px 0;text-decoration:none;color:#162b40;font-weight:650}
.vb .row:hover{border-color:#997339}.vb small,.vb time{font-size:14px;color:#6b5531;font-weight:500}
.vb time{white-space:nowrap}.vb img{max-width:100%;height:auto;border-radius:10px}.vb pre,.vb table{display:block;overflow:auto}
.vb .tools{display:flex;flex-wrap:wrap;align-items:center;gap:16px;margin:16px 0}
.vb .tools a,.vb button{font:inherit;border:1px solid #c9bfad;background:#fff;padding:7px 14px;border-radius:8px;color:#193145;cursor:pointer;text-decoration:none}
.vb .story{padding:24px 0;border-top:1px solid #d5c7ac;margin-top:22px}.vb .story p{margin:0 0 18px;color:#223043}
@media(max-width:560px){.vb .row{display:block}.vb time{display:block}.vb{padding:24px 8px}}
`;
const home=s=>'/venues/'+s+'/';
const path=p=>home(p.slug)+p.type+'/'+p.id+'/';
function rows(slug,data){
  return Object.keys(types).flatMap(type=>{
    const seen=new Set();
    return (Array.isArray(data[type])?data[type]:[]).flatMap(p=>{
      if(!p||typeof p.title!=='string'||!p.title.trim()||typeof p.body!=='string'||!p.body.trim())return [];
      let id=p.uid;
      if(!/^[a-f0-9]{20}$/.test(id||'')){
        let h=2166136261;
        for(const c of p.title+'|'+p.date) h=Math.imul(h^c.codePointAt(0),16777619);
        id='legacy-'+(h>>>0).toString(36);
      }
      const stem=id;
      for(let n=2;seen.has(id);n++)id=stem+'-'+n;
      seen.add(id);
      return [{...p,type,slug,id,date:/^\d{4}-\d{2}-\d{2}/.exec(p.date)?.[0]||''}];
    });
  }).sort((a,b)=>b.date.localeCompare(a.date));
}
async function load(ctx,slug){
  const res=await ctx.env.ASSETS.fetch(new URL('/board-'+slug+'.json',ctx.request.url));
  if(!res.ok)throw Error('board file');
  return rows(slug,await res.json());
}
function link(p){
  return `<a class="row" href="${path(p)}"><span>${escape(p.title)}</span><time>${p.date}</time></a>`;
}
function board(slug,all,url){
  const lists=Object.entries(types).map(([key,label])=>{
    const list=all.filter(p=>p.type===key);
    const total=Math.max(1,Math.ceil(list.length/perPage));
    const current=Math.max(1,Math.min(total,parseInt(url.searchParams.get(key),10)||1));
    const jump=(n,t)=>`<a href="${home(slug)}${n===1?'':'?'+key+'='+n}#${key}">${t}</a>`;
    const pager=total===1?'':`<div class="tools">${current>1?jump(current-1,'이전'):''}<span>${current} / ${total}</span>${current<total?jump(current+1,'다음'):''}</div>`;
    return `<div id="${key}"><h3>${label} <small>${list.length}</small></h3>${list.slice((current-1)*perPage,current*perPage).map(link).join('')||'<p>등록된 '+(key==='posts'?'글이':'이용후기가')+' 없습니다.</p>'}${pager}</div>`;
  });
  return `<section id="venue-board" class="vb"><style>${css}</style><h2>${names[slug]} 소식과 이용후기</h2>${lists.join('')}</section>`;
}
function article(p,all){
  const {slug,type,title,date}=p, url=base+path(p), venue=names[slug], label=types[type];
  const summary=md.parse(p.body,{}).filter(t=>t.type==='inline').flatMap(t=>t.children||[]).filter(t=>t.type==='text'||t.type==='code_inline').map(t=>t.content).join(' ');
  const description=Array.from((String(p.description||'').trim()||summary||title).replace(/\s+/g,' ')).slice(0,155).join('');
  const image=typeof p.image==='string'&&p.image.startsWith('/cms-media/')?base+p.image:'';
  const full=title+' | '+venue+' '+label;
  const schema={'@context':'https://schema.org','@type':'BlogPosting',headline:title,articleSection:label,description,mainEntityOfPage:url,url,inLanguage:'ko-KR',datePublished:date||undefined,image:image||undefined};
  const same=all.filter(x=>x.type===type),i=same.indexOf(p);
  const related=all.filter(x=>x!==p&&x!==same[i-1]&&x!==same[i+1]).slice(0,3);
  const back=home(slug)+(i<perPage?'':'?'+type+'='+(Math.floor(i/perPage)+1))+'#'+type;
  const meta=(k,v)=>`<meta property="og:${k}" content="${escape(v)}">`;
  const html=`<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(full)}</title><meta name="description" content="${escape(description)}"><link rel="canonical" href="${url}">
${meta('type','article')+meta('title',full)+meta('description',description)+meta('url',url)+(image?meta('image',image):'')}
<script type="application/ld+json">${JSON.stringify(schema).replaceAll('<','\\u003c')}</script>
<style>body{background:#f7f5f0;margin:0;padding:0 14px}*{box-sizing:border-box}${css}</style></head>
<body><main class="vb"><nav><a href="/">강남 하이퍼블릭 가이드</a> › <a href="${home(slug)}">${venue}</a> › ${label}</nav>
<article><h1>${escape(title)}</h1><time>${date}</time><div class="story">${image?'<img src="'+escape(image)+'" alt="">':''}${md.render(p.body)}</div></article>
<div class="tools"><a href="${back}">목록으로</a><button id="copy" type="button">링크 복사</button><span role="status" id="notice"></span></div>
${same[i+1]?'<small>이전 글</small>'+link(same[i+1]):''}${same[i-1]?'<small>다음 글</small>'+link(same[i-1]):''}
${related.length?'<h2>함께 읽기</h2>'+related.map(link).join(''):''}</main>
<script>document.getElementById('copy').onclick=async()=>{const msg=document.getElementById('notice');try{await navigator.clipboard.writeText('${url}');msg.textContent='주소를 복사했습니다.'}catch{msg.textContent='${url}'}}</script></body></html>`;
  return new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache'}});
}
async function sitemap(ctx,txt){
  const slugs=Object.keys(names);
  const groups=await Promise.all(slugs.map(s=>load(ctx,s)));
  let entries=fallback;
  try{
    const res=await fetch('https://api.github.com/repos/a01092951049-cpu/gangnam-hyperpublic-guide/contents/public/cms-posts?ref=main',{headers:{'User-Agent':'Guide-Sitemap'},signal:AbortSignal.timeout(3500)});
    if(res.ok){
      const items=await res.json();
      if(Array.isArray(items))entries=items.filter(x=>x.type==='file'&&/^[\p{L}\p{N}][\p{L}\p{N}\p{M}·._-]{0,219}\.json$/u.test(x.name)).map(x=>x.name.slice(0,-5));
    }
  } catch {}
  const urls=[...new Set(['/', '/posts',...entries.map(s=>'/posts?article='+encodeURIComponent(s)),...slugs.map(home),...groups.flat().map(path)])].map(p=>base+p);
  const xml='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.map(u=>'<url><loc>'+escape(u)+'</loc></url>').join('\n')+'\n</urlset>';
  return new Response(txt?urls.join('\n')+'\n':xml,{headers:{'Content-Type':(txt?'text/plain':'application/xml')+'; charset=utf-8','Cache-Control':'public, max-age=120'}});
}
const missing=()=>new Response('해당 글을 찾을 수 없습니다.',{status:404,headers:{'X-Robots-Tag':'noindex'}});
export async function onRequestGet(ctx){
  const url=new URL(ctx.request.url), route=url.pathname;
  if(route==='/sitemap.xml'||route==='/sitemap.txt'){
    try{return await sitemap(ctx,route.endsWith('.txt'))}catch{return ctx.next()}
  }
  const m=route.match(/^\/venues\/([^/]+)(?:\/(posts|reviews)(?:\/([^/]+))?\/?|\/(?:index\.html)?|)$/);
  if(!m||(!Object.hasOwn(names,m[1])&&m[1]!=='elite'))return ctx.next();
  const [,slug,type,id]=m;
  if(type){
    if(slug==='elite'||!id)return missing();
    let all;
    try{all=await load(ctx,slug)}catch{return new Response('잠시 후 다시 시도해 주세요.',{status:503})}
    const p=all.find(x=>x.type===type&&x.id===id);
    if(!p)return missing();
    if(route!==path(p))return Response.redirect(base+path(p),301);
    return article(p,all);
  }
  const res=await ctx.next();
  if(!res.ok||!res.headers.get('content-type')?.includes('text/html'))return res;
  const rewriter=new HTMLRewriter().on('meta[name="robots"]',{element(el){
    if(/^noindex,\s*follow$/i.test(el.getAttribute('content')||''))el.remove();
  }});
  if(slug!=='elite'){
    try{
      const content=board(slug,await load(ctx,slug),url);
      rewriter.on('main',{element:el=>el.append(content,{html:true})});
    } catch{console.warn('Board unavailable',slug)}
  }
  return rewriter.transform(res);
}
