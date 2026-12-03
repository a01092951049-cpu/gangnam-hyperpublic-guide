const guideCms = (() => {
  const repository = 'a01092951049-cpu/gangnam-hyperpublic-guide';
  const validSlug = slug => typeof slug === 'string' && slug.length <= 220 && /^[\p{L}\p{N}][\p{L}\p{N}\p{M}·._-]*$/u.test(slug);

  async function listPosts() {
    const response = await fetch('https://api.github.com/repos/' + repository + '/contents/public/cms-posts?ref=main', { credentials: 'omit' });
    if (response.status === 404) return [];
    if (!response.ok) throw new Error('Post list unavailable');
    const files = await response.json();
    return files.filter(file => file.type === 'file' && file.name.endsWith('.json'))
      .map(file => file.name.slice(0, -5)).filter(validSlug).sort().reverse();
  }

  async function readPost(slug) {
    if (!validSlug(slug)) return null;
    const response = await fetch('/cms-posts/' + encodeURIComponent(slug) + '.json');
    if (response.status === 404 || !response.headers.get('content-type')?.includes('json') && response.ok) return null;
    if (!response.ok) throw new Error('Post unavailable');
    const entry = await response.json();
    return typeof entry.title === 'string' && typeof entry.body === 'string' &&
      typeof entry.date === 'string' && !Number.isNaN(Date.parse(entry.date)) &&
      (entry.image === undefined || typeof entry.image === 'string') ? entry : null;
  }

  return { listPosts, readPost };
})();
