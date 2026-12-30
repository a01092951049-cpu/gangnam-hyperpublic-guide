import MarkdownIt from './_markdown-it.js';
const names={"running-rabbit":"달토 (달리는토끼)","you-and-me":"유앤미","aura":"아우라","signet":"시그넷","dopamine":"도파민"};
const md = new MarkdownIt({html:false});
const escape = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const fallback=["2026-12-03-강남-하이퍼블릭-1부와-2부-예약-시간에-따라-확인할-것","2026-12-03-강남-하이퍼블릭-가격표-읽는-법-주대·tc·룸티와-2인-비용-예시","2026-12-07-bill-and-extras","2026-12-07-compare-venues","2026-12-07-dalto-samjeong-hotel","2026-12-07-deposit-cancellation","2026-12-07-group-reservation","2026-12-07-reservation-checklist","2026-12-07-seolleung-elite-dopamine","2026-12-07-you-and-me-tirol-hotel","2026-12-15-four-person-cost","2026-12-23-강남-하이퍼블릭-자정-예약-금요일-밤-12시-반은-언제일까","2026-12-29-review-checklist","2026-12-31-group-split"];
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
    return `<div id="${key}"><h3>${label} <small>${list.length}</small></h3>${list.slice((current-1)*perPage,current*perPage).map(link).join('')||'<p>등록된 '+(key==='posts'?'글이':'이용후기가')+' 없습니다.</p>'}${pager}${key==='reviews'?'<div class="tools"><a href="'+home(slug)+'reviews/">업소 후기 전체 보기</a><a href="/reviews/">모든 업소 후기</a></div>':''}</div>`;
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
  const back=type==="reviews"?home(slug)+"reviews/":home(slug)+(i<perPage?'':'?'+type+'='+(Math.floor(i/perPage)+1))+'#'+type;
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
const archive=s=>s?home(s)+'reviews/':'/reviews/';
async function collection(ctx,slug){
 const keys=Object.keys(names), here=base+archive(slug);
 const list=(await Promise.all((slug?[slug]:keys).map(s=>load(ctx,s)))).flat().filter(p=>p.type==='reviews').sort((a,b)=>b.date.localeCompare(a.date));
 const title=(slug?names[slug]:'강남 하이퍼블릭')+' 이용후기';
 const schema={'@context':'https://schema.org','@type':'CollectionPage',name:title,url:here,mainEntity:{'@type':'ItemList',numberOfItems:list.length,itemListElement:list.map((p,i)=>({'@type':'ListItem',position:i+1,name:p.title,url:base+path(p)}))}};
 const nav=['',...keys].map(s=>s===slug?'<strong>'+(names[s]||'전체')+'</strong>':'<a href="'+archive(s)+'">'+(names[s]||'전체')+'</a>').join('');
 const cards=list.map(p=>link({...p,title:(slug?'':names[p.slug]+' · ')+p.title})).join('');
 const info=(slug?[slug]:keys).map(s=>'<a href="'+home(s)+'">'+names[s]+' 안내 ↗</a>').join('');
 return new Response(`<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} | 강남 하이퍼블릭 가이드</title><link rel="canonical" href="${here}"><meta name="description" content="${title} 모음입니다. 업소별 방문 후기를 최신순으로 읽고 각 업소의 위치와 이용 안내를 확인하세요."><script type="application/ld+json">${JSON.stringify(schema).replaceAll('<','\\u003c')}</script><style>body{background:#f7f5f0;padding:0 10px}${css}</style><main class="vb"><nav><a href="/">강남 하이퍼블릭 가이드</a> · <a href="/posts">전체 글</a></nav><h1>${title}</h1><nav class="tools">${nav}</nav><section class="story"><small>최신순 · 후기 ${list.length}편</small>${cards||'<p>아직 등록된 후기가 없습니다. 아래에서 업소별 위치와 이용 안내를 확인하세요.</p>'}</section><h2>업소 안내</h2><div class="tools">${info}</div></main></html>`,{headers:{'Content-Type':'text/html; charset=utf-8'}});
}
async function slugsForPosts(){
  let entries=fallback;
  try{
    const res=await fetch('https://api.github.com/repos/a01092951049-cpu/gangnam-hyperpublic-guide/contents/public/cms-posts?ref=main',{headers:{'User-Agent':'Guide-Sitemap'},signal:AbortSignal.timeout(1500)});
    if(res.ok){
      const items=await res.json();
      if(Array.isArray(items))entries=items.filter(x=>x.type==='file'&&/^[\p{L}\p{N}][\p{L}\p{N}\p{M}·._-]{0,219}\.json$/u.test(x.name)).map(x=>x.name.slice(0,-5));
    }
  } catch {}
  return entries.length?entries:fallback;
}
async function sitemap(ctx,txt,route){
 if(route==='/sitemap-index.xml')return new Response('<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+['pages','reviews'].map(k=>'<sitemap><loc>'+base+'/'+k+'.xml</loc></sitemap>').join('')+'</sitemapindex>',{headers:{'Content-Type':'application/xml'}});

  const slugs=Object.keys(names);
  const groups=await Promise.all(slugs.map(s=>load(ctx,s)));
  const entries=route==='/reviews.xml'?[]:await slugsForPosts();
  const urls=[...new Set(['/', '/posts','/reviews/',...slugs.map(archive),...entries.map(s=>'/posts?article='+encodeURIComponent(s)),...slugs.map(home),...groups.flat().map(path)])].filter(p=>route==='/reviews.xml'?p.includes('/reviews/'):route==='/pages.xml'?!p.includes('/reviews/'):true).map(p=>base+p);
  const xml='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.map(u=>'<url><loc>'+escape(u)+'</loc></url>').join('\n')+'\n</urlset>';
  return new Response(txt?urls.join('\n')+'\n':xml,{headers:{'Content-Type':(txt?'text/plain':'application/xml')+'; charset=utf-8','Cache-Control':'public, max-age=120'}});
}
function canonicalPage(rewriter,href){
 return rewriter.on('link[rel="canonical"]',{element:e=>e.remove()}).on('head',{element:e=>e.append('<link rel="canonical" href="'+escape(base+href)+'">',{html:true})});
}
const missing=()=>new Response('해당 글을 찾을 수 없습니다.',{status:404,headers:{'X-Robots-Tag':'noindex'}});
export async function onRequestGet(ctx){
  const url=new URL(ctx.request.url), route=url.pathname;
  if(route==='/robots.txt')return new Response('User-agent: *\nDisallow: /admin.html\nDisallow: /api/\n\nSitemap: '+base+'/sitemap-index.xml\nSitemap: '+base+'/sitemap.xml\n');
 if(['/','/posts','/posts.html'].includes(route)){
 const r=await ctx.next();
 if(!r.ok||!r.headers.get('content-type')?.includes('text/html'))return r;
 if(url.searchParams.has('article'))return r;
 const slugs=await slugsForPosts();
 const sorted=slugs.slice().sort().reverse();
 const cards=(await Promise.all(sorted.slice(0,route==='/'?3:20).map(async id=>{
   try{
     const suffix=encodeURIComponent(id);
     const response=await ctx.env.ASSETS.fetch(new URL('/cms-posts/'+suffix+'.json',url));
     if(!response.ok)return '';
     const p=await response.json();
     if(!p.title||!p.body)return '';
     const date=/^\d{4}-\d{2}-\d{2}/.exec(p.date)?.[0]||'';
     return '<article><h2><a href="/posts?article='+suffix+'">'+escape(p.title)+'</a></h2><time>'+date+'</time></article>';
   }catch{return ''}
 }))).join('');
 const rewrite=new HTMLRewriter().on('a[href]',{element(e){
   const link=e.getAttribute('href');
   if(/^\/?venues\/[a-z-]+\/index\.html$/.test(link))e.setAttribute('href','/'+link.replace(/^\//,'').slice(0,-10));
   if(link==='posts.html'||link==='/posts.html')e.setAttribute('href','/posts');
 }});
 if(cards&&route==='/')rewrite.on('#guide-library-title',{element:e=>e.before('<h2>최근 게시글</h2><div class="cards">'+cards+'</div>',{html:true})});
 if(cards&&route!=='/'&&cards.split('<article>').length-1===slugs.length)rewrite.on('#initial-posts',{element:e=>e.setInnerContent(cards,{html:true})});
 return canonicalPage(rewrite,route==='/'?'/':'/posts').on('h1',{element:e=>e.after('<div style="margin:16px 0"><a style="display:inline-block;background:#193145;color:white;padding:10px 18px;border-radius:9px;font:600 15px system-ui" href="/reviews/">업소별 이용후기 →</a></div>',{html:true})}).transform(r);
 }
 const match=route.match(/^\/(?:venues\/([^/]+)\/)?reviews\/?$/);
 if(match&&(!match[1]||Object.hasOwn(names,match[1]))){
 if(!route.endsWith('/'))return Response.redirect(base+route+'/',301);
 try{return await collection(ctx,match[1]||'')}catch{return new Response('잠시 후 다시 시도해 주세요.',{status:503})}
 }
 if(['/sitemap.xml','/sitemap.txt','/sitemap-index.xml','/pages.xml','/reviews.xml'].includes(route)){
    try{return await sitemap(ctx,route.endsWith('.txt'),route)}catch{return new Response('Unavailable',{status:503})}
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
  return canonicalPage(rewriter,home(slug)).transform(res);
}

export async function onRequestHead(ctx){
 const route=new URL(ctx.request.url).pathname;
 if(!/^\/(?:robots\.txt|sitemap\.txt|(?:sitemap(?:-index)?|pages|reviews)\.xml|(?:venues\/[^/]+\/)?reviews(?:\/.*)?)$/.test(route))return ctx.next();
 const r=await onRequestGet(ctx);
 return new Response(null,{status:r.status,headers:r.headers});
}
