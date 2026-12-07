const staffPortraits = new Set(['elite', 'running-rabbit', 'you-and-me', 'aura', 'signet', 'dopamine']);
const entrancePhotoSources = new Map([
  ['elite', 'https://www.gangnamdirect.com/gangnam-highpublic'],
  ['running-rabbit', 'https://www.gangnamdalto.net/'],
  ['you-and-me', 'https://www.gangnamdirect.com/gangnam-highpublic'],
  ['dopamine', 'https://www.gangnamdopamine.com/guide/']
]);
function entrancePhotoLink(slug) {
  const source = entrancePhotoSources.get(slug);
  return source ? `<p><a href="${source}">입구 사진 원본 보기 ↗</a></p>` : '';
}
function staffPortrait(slug) {
  if (!staffPortraits.has(slug)) return '';
  return `<figure class="staff-portrait">
    <img src="/staff-portrait-${slug}.jpg" alt="" width="640" height="640" loading="lazy" decoding="async">
    <figcaption>AI 생성 이미지 · 실제 영업진과 무관</figcaption>
  </figure>`;
}
let venues=loadVenues();const $=id=>document.getElementById(id);const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));const price=s=>s?esc(s):'미확인';const safe=s=>{try{const u=new URL(s);return ['https:','http:'].includes(u.protocol)?esc(u.href):''}catch{return ''}};const money=s=>s&&/^\d[\d,]*$/.test(s)?Number(s.replace(/,/g,"")).toLocaleString("ko-KR")+"원":price(s);function render(){
  const eliteDate = venues.find(venue => venue.slug === 'elite')?.date?.trim();
  $('elite-date').textContent = eliteDate || '미확인';
const list=venues.filter(v=>v.name.includes($('search').value));$('count').textContent=String(venues.length).padStart(2,'0');$('cards').innerHTML=list.map(v=>`<article class="venue-card"><h3>${esc(v.name)}</h3><span class="tag">${esc(v.status)}</span><div class="venue-address"><b>⌖ 업소 주소</b><div>${esc(v.address||'주소 확인 중')}</div>${v.addressDetail?`<small>${esc(v.addressDetail)}</small>`:''}</div>${entrancePhotoLink(v.slug)}<div class="venue-intro"><b>업소 소개</b><p>${esc(v.description)}</p></div><div class="price-grid">${Object.entries({first:"1부 주대",second:"2부 주대",tc:"TC",room:"룸티"}).map(([k,l])=>`<div><small>${l}</small><strong>${money(v[k])}</strong></div>`).join("")}</div><p>영업시간: ${price(v.hours)}<br>정보 확인일: ${price(v.date)}</p>${initialVenues.some(x=>x.slug===v.slug)?`<a class="outline" href="venues/${esc(v.slug)}/index.html">상세 정보 ↗</a>`: ''} ${safe(v.website)?`<a class="outline" href="${safe(v.website)}" rel="noopener">공식 홈페이지 ↗</a>`:''}</article>`).join('')||'<p>검색 결과가 없습니다.</p>';$('rows').innerHTML=venues.map(v=>`<tr><td>${esc(v.name)}</td>${['first','second','tc','room'].map(k=>`<td>${money(v[k])}</td>`).join('')}<td>${esc(v.status)}</td></tr>`).join('');$('people').innerHTML=venues.map(v=>`<article>${staffPortrait(v.slug)}<b>${esc(v.name)}</b><h3>${esc(v.staff||'영업진 정보 등록 대기')}</h3><p>${esc(v.contact||'공개 연락처 확인 전')}</p></article>`).join('')}$('search').addEventListener('input',render);render();refreshVenues().then(a=>{venues=a;render()});
