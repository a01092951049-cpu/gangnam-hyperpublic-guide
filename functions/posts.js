import MarkdownIt from './_markdown-it.js';

const markdown = new MarkdownIt({ html: false });
const site = 'https://gangnam-hyperpublic-guide.pages.dev';
const validSlug = /^[\p{L}\p{N}][\p{L}\p{N}\p{M}·._-]*$/u;
const dateFormatter = new Intl.DateTimeFormat('ko-KR', {
  dateStyle: 'long',
  timeZone: 'Asia/Seoul'
});
const escapeAttribute = value => value.replace(/[&"<]/g, character => ({
  '&': '&amp;', '"': '&quot;', '<': '&lt;'
})[character]);

function defaultDescription(body) {
  const opening = markdown.parse(body, {}).find(token => token.type === 'inline');
  const summary = opening?.children
    ?.filter(token => token.type === 'text' || token.type === 'code_inline')
    .map(token => token.content).join(' ').replace(/\s+/g, ' ').trim() || '';
  return summary.length > 150 ? summary.slice(0, 149) + '…' : summary;
}

export async function onRequestGet({ request, env, next }) {
  const url = new URL(request.url);
  const slug = url.searchParams.get('article');
  if (slug === null) return next();
  if (slug.length > 220 || !validSlug.test(slug)) {
    return new Response('공개된 글을 찾을 수 없습니다.', {
      status: 404,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' }
    });
  }

  const articleUrl = new URL('/cms-posts/' + encodeURIComponent(slug) + '.json', url);
  const article = await env.ASSETS.fetch(articleUrl);
  if (article.status === 404 || (article.ok && !article.headers.get('content-type')?.includes('json'))) {
    return new Response('공개된 글을 찾을 수 없습니다.', {
      status: 404,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' }
    });
  }
  if (!article.ok) return article;

  const entry = await article.json();
  if (typeof entry.title !== 'string' || typeof entry.body !== 'string' ||
      typeof entry.date !== 'string' || Number.isNaN(Date.parse(entry.date))) {
    return new Response('게시글을 불러올 수 없습니다.', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' }
    });
  }

  const template = await env.ASSETS.fetch(new URL('/posts', url));
  if (!template.ok) return template;

  const canonical = site + '/posts?article=' + encodeURIComponent(slug);
  const description = typeof entry.description === 'string' && entry.description.trim()
    ? entry.description.trim() : defaultDescription(entry.body);
  const metadata = '<link rel="canonical" href="' + canonical + '">' +
    (description ? '<meta name="description" content="' + escapeAttribute(description) + '">' : '');
  const image = typeof entry.image === 'string' && entry.image.startsWith('/cms-media/')
    ? '<img src="' + escapeAttribute(entry.image) + '" alt="">' : '';

  const post = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    '@id': canonical + '#post',
    url: canonical,
    mainEntityOfPage: canonical,
    headline: entry.title,
    description: description || undefined,
    datePublished: entry.date,
    inLanguage: 'ko-KR',
    publisher: { '@type': 'Organization', name: '강남 하이퍼블릭 가이드', url: site + '/' },
    image: image ? new URL(entry.image, site).href : undefined
  };
  const jsonLd = '<script type="application/ld+json">' +
    JSON.stringify(post).replaceAll('<', '\\u003c') + '</script>';

  return new HTMLRewriter()
    .on('head', { element: el => el.append(metadata + jsonLd, { html: true }) })
    .on('title', { element: el => el.setInnerContent(entry.title + ' | 강남 하이퍼블릭 가이드') })
    .on('#post-title', { element: el => el.setInnerContent(entry.title) })
    .on('#post-status', { element: el => el.remove() })
    .on('#post-detail', { element: el => el.removeAttribute('hidden') })
    .on('#post-back', { element: el => el.removeAttribute('hidden') })
    .on('#post-date', { element(el) {
      el.setAttribute('datetime', entry.date);
      el.setInnerContent(dateFormatter.format(new Date(entry.date)));
    } })
    .on('#post-body', { element(el) {
      el.setAttribute('style', 'overflow-wrap:anywhere');
      el.setInnerContent(image + markdown.render(entry.body), { html: true });
    } })
    .on('script', { element: el => el.remove() })
    .transform(template);
}
