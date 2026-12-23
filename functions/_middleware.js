import MarkdownIt from './_markdown-it.js';
const names={"running-rabbit":"달토 (달리는토끼)","you-and-me":"유앤미","aura":"아우라","signet":"시그넷","dopamine":"도파민"};
const md = new MarkdownIt({html:false});
const escape = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function board(slug, data) {
  function list(key, label) {
    const rows = (Array.isArray(data[key]) ? data[key] : []).filter(p => p && typeof p.title==='string' && p.title.trim() && typeof p.body==='string' && p.body.trim());
    rows.sort((a,b)=>String(b.date).localeCompare(String(a.date)));
    const items = rows.map(p=>{
      const date = /^\d{4}-\d{2}-\d{2}/.exec(p.date)?.[0] || '';
      const image = typeof p.image==='string' && p.image.startsWith('/cms-media/') ? '<img loading="lazy" alt="" src="'+escape(p.image)+'">' : '';
      return '<details><summary>'+escape(p.title)+'<time>'+date+'</time></summary><div class="vb-body">'+image+md.render(p.body)+'</div></details>';
    }).join('');
    return '<div id="'+key+'"><h3>'+label+' <small>'+rows.length+'</small></h3>'+(items||'<p>등록된 '+(key==='posts'?'글이':'이용후기가')+' 없습니다.</p>')+'</div>';
  }
  return '<section id="venue-board"><style>#venue-board{border-top:1px solid #393b41;margin-top:28px;padding:32px 0;overflow-wrap:anywhere}#venue-board h2{margin:0 0 22px}#venue-board h3{margin:24px 0 10px}#venue-board small{color:#e1bd80}#venue-board details{background:#191c22;border:1px solid #393b41;border-radius:12px;margin:8px 0}#venue-board summary{padding:16px;cursor:pointer;font-weight:700}#venue-board time{display:block;font-size:13px;font-weight:400;color:#bbc1cb;margin:4px 0 0 17px}#venue-board .vb-body{padding:4px 20px 18px}#venue-board img{max-width:100%;height:auto;border-radius:8px}#venue-board a{text-decoration:underline}#venue-board pre{overflow:auto}</style><h2>'+names[slug]+' 소식과 이용후기</h2>'+list('posts','일반 글')+list('reviews','이용후기')+'</section>';
}

const publicVenue = /^\/venues\/(elite|running-rabbit|you-and-me|aura|signet|dopamine)(?:\/index\.html|\/?)$/;

export async function onRequestGet({ request, next, env }) {
  if (!publicVenue.test(new URL(request.url).pathname)) return next();

  const response = await next();
  if (!response.ok || !response.headers.get('Content-Type')?.includes('text/html')) {
    return response;
  }

  const rewriter = new HTMLRewriter()
    .on('meta[name="robots"]', {
      element(meta) {
        const directives = meta.getAttribute('content')?.toLowerCase().split(',').map(value => value.trim());
        if (directives?.length === 2 && directives.includes('noindex') && directives.includes('follow')) {
          meta.remove();
        }
      }
    })
  ;
  const slug=publicVenue.exec(new URL(request.url).pathname)[1];
  if (Object.hasOwn(names,slug)) {
    try {
      const file=await env.ASSETS.fetch(new URL('/board-'+slug+'.json',request.url));
      if(file.ok) {
        const html=board(slug,await file.json());
        rewriter.on('main',{element: e=>e.append(html,{html:true})});
      }
    } catch { console.warn('Board unavailable',slug); }
  }
  return rewriter.transform(response);
}
