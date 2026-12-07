const origin = 'https://gangnam-hyperpublic-guide.pages.dev';
const postDirectory = 'https://api.github.com/repos/a01092951049-cpu/gangnam-hyperpublic-guide/contents/public/cms-posts?ref=main';
const validSlug = /^[\p{L}\p{N}][\p{L}\p{N}\p{M}·._-]*$/u;

function urlsFor(entries) {
  const slugs = entries
    .filter(entry => entry.type === 'file' && typeof entry.name === 'string' && entry.name.endsWith('.json'))
    .map(entry => entry.name.slice(0, -5))
    .filter(slug => slug.length <= 220 && validSlug.test(slug))
    .sort().reverse();

  return ['/', '/posts', ...slugs.map(slug => '/posts?article=' + encodeURIComponent(slug))];
}

export async function onRequestGet(context) {
  const key = new Request(origin + '/sitemap.xml');
  const cache = caches.default;
  const cached = await cache.match(key);
  if (cached) return cached;

  try {
    const directory = await fetch(postDirectory, {
      headers: { 'Accept': 'application/vnd.github+json', 'User-Agent': 'Gangnam-Hyperpublic-Guide-Sitemap' },
      signal: AbortSignal.timeout(4000)
    });
    if (!directory.ok) return context.next();

    const entries = await directory.json();
    if (!Array.isArray(entries)) return context.next();

    const locations = urlsFor(entries).map(path => '  <url><loc>' + origin + path + '</loc></url>');
    const xml = '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      locations.join('\n') + '\n</urlset>\n';
    const response = new Response(xml, {
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'public, max-age=600',
        'X-Sitemap-Source': 'cms'
      }
    });
    context.waitUntil(cache.put(key, response.clone()));
    return response;
  } catch {
    return context.next();
  }
}
