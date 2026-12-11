const venueEntranceImages = new Set(['elite', 'running-rabbit', 'you-and-me', 'aura', 'signet', 'dopamine']);

function venueEntranceImage(slug, name) {
  if (!venueEntranceImages.has(slug)) return '';
  return `<div class="venue-entrance" aria-hidden="true"><img src="/venue-entrance-${slug}.jpg" alt="" width="900" height="600" loading="lazy" decoding="async"><span>${esc(name)}</span></div>`;
}


const visitGuides = new Map([
  ['elite', '2026-12-07-seolleung-elite-dopamine'],
  ['dopamine', '2026-12-07-seolleung-elite-dopamine'],
  ['running-rabbit', '2026-12-07-dalto-samjeong-hotel'],
  ['you-and-me', '2026-12-07-you-and-me-tirol-hotel']
]);

function venueDirections(venue) {
  const slug = visitGuides.get(venue.slug);
  if (!slug) return '';
  return `<a class="venue-directions" href="/posts?article=${slug}" aria-label="${esc(venue.name)} 찾아가는 길">찾아가는 길</a>`;
}

function venueActions(venue) {
  const address = String(venue.address ?? '').trim();
  const contact = String(venue.contact ?? '').trim();
  const presentation = contact.replace(/[\s().-]/g, '');
  const phone = /^\+?\d{8,15}$/.test(presentation) ? presentation : '';
  const map = address ? 'https://map.naver.com/p/search/' + encodeURIComponent(address) : '';
  const links = [
    map && `<a href="${map}" aria-label="${esc(venue.name)} 지도에서 보기">지도에서 보기</a>`,
    phone && `<a href="tel:${phone}" aria-label="${esc(venue.name)} 전화 문의">전화 문의</a>`
  ].filter(Boolean);
  return links.length ? `<div class="venue-actions">${links.join('')}</div>` : '';
}

let venues=loadVenues();const $=id=>document.getElementById(id);const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));const price=s=>s?esc(s):'미확인';const safe=s=>{try{const u=new URL(s);return ['https:','http:'].includes(u.protocol)?esc(u.href):''}catch{return ''}};const money=s=>s&&/^\d[\d,]*$/.test(s)?Number(s.replace(/,/g,"")).toLocaleString("ko-KR")+"원":price(s);function render(){
  const eliteDate = venues.find(venue => venue.slug === 'elite')?.date?.trim();
  $('elite-date').textContent = eliteDate || '미확인';
const list=venues.filter(v=>v.name.includes($('search').value));$('count').textContent=String(venues.length).padStart(2,'0');$('cards').innerHTML=list.map(v=>`<article class="venue-card">${venueEntranceImage(v.slug, v.name)}<h3>${esc(v.name)}</h3><span class="tag">${esc(v.status)}</span><div class="venue-address"><b>⌖ 업소 주소</b><div>${esc(v.address||'주소 확인 중')}</div>${v.addressDetail?`<small>${esc(v.addressDetail)}</small>`:''}</div>${venueActions(v)}${venueDirections(v)}<div class="venue-intro"><b>업소 소개</b><p>${esc(v.description)}</p></div><div class="price-grid">${Object.entries({first:"1부 주대",second:"2부 주대",tc:"TC",room:"룸티"}).map(([k,l])=>`<div><small>${l}</small><strong>${money(v[k])}</strong></div>`).join("")}</div><p>영업시간: ${price(v.hours)}<br>정보 확인일: ${price(v.date)}</p>${initialVenues.some(x=>x.slug===v.slug)?`<a class="outline venue-details-link" href="venues/${esc(v.slug)}/index.html">상세 정보 ↗</a>`: ''} ${v.slug === "running-rabbit" ? `<a class="outline" href="https://gangnam-dalto-running-rabbit.arisendell3.chatgpt.site/">공식 홈페이지 ↗</a>` : v.slug === "you-and-me" ? `<a class="outline" href="https://gangnam-you-and-me.arisendell3.chatgpt.site/">공식 홈페이지 ↗</a>` : v.slug === "aura" ? `<a class="outline" href="https://gangnam-aura-guide.arisendell3.chatgpt.site/">공식 홈페이지 ↗</a>` : v.slug === "signet" ? `<a class="outline" href="https://gangnam-signet-guide.arisendell3.chatgpt.site/">공식 홈페이지 ↗</a>` : v.slug === "dopamine" ? `<a class="outline" href="https://gangnam-dopamine-guide.arisendell3.chatgpt.site/">공식 홈페이지 ↗</a>` : safe(v.website)?`<a class="outline" href="${safe(v.website)}" rel="noopener">공식 홈페이지 ↗</a>`:''}</article>`).join('')||'<p>검색 결과가 없습니다.</p>';$('rows').innerHTML=venues.map(v=>`<tr><td>${esc(v.name)}</td>${['first','second','tc','room'].map(k=>`<td>${money(v[k])}</td>`).join('')}<td>${esc(v.status)}</td></tr>`).join('');$('people').innerHTML=venues.map(v=>`<article><b>${esc(v.name)}</b><h3>${esc(v.staff||'영업진 정보 등록 대기')}</h3><p>${esc(v.contact||'공개 연락처 확인 전')}</p></article>`).join('')}$('search').addEventListener('input',render);render();refreshVenues().then(a=>{venues=a;render()});
