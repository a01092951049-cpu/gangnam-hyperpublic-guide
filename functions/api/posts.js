const createTable = `CREATE TABLE IF NOT EXISTS guide_posts (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  published_at TEXT
)`;
const listPublished = 'SELECT id, title, published_at FROM guide_posts WHERE published_at IS NOT NULL ORDER BY published_at DESC, id DESC';
const listAll = 'SELECT id, title, updated_at, published_at FROM guide_posts ORDER BY updated_at DESC, id DESC';

export async function onRequest({ request, env }) {
  const json = (value, status = 200) => new Response(JSON.stringify(value), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
  });
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  const admin = searchParams.get('admin') === '1';
  if (!env.DB) return json({ error: 'database unavailable' }, 503);
  if (id !== null && !/^[a-f0-9-]{36}$/.test(id)) return json({ error: 'invalid id' }, 400);
  if (request.method !== 'GET' && request.method !== 'PUT') return json({ error: 'method' }, 405);
  if ((admin || request.method === 'PUT') && (!env.ADMIN_PASSWORD ||
    request.headers.get('Authorization') !== 'Bearer ' + env.ADMIN_PASSWORD)) {
    return json({ error: 'unauthorized' }, 401);
  }

  try {
    if (request.method === 'GET') {
      const table = await env.DB.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'guide_posts'").first();
      if (!table) return id ? json({ error: 'not found' }, 404) : json([]);
      if (id) {
        const query = 'SELECT id, title, body, published_at FROM guide_posts WHERE id = ?' +
          (admin ? '' : ' AND published_at IS NOT NULL');
        const post = await env.DB.prepare(query).bind(id).first();
        return post ? json(post) : json({ error: 'not found' }, 404);
      }
      const { results } = await env.DB.prepare(admin ? listAll : listPublished).all();
      return json(results);
    }

    const raw = await request.text();
    if (raw.length > 150000) return json({ error: 'too large' }, 413);
    let post;
    try { post = JSON.parse(raw); } catch { return json({ error: 'invalid JSON' }, 400); }
    if (!post || typeof post.title !== 'string' || typeof post.body !== 'string' ||
      typeof post.publish !== 'boolean') return json({ error: 'invalid data' }, 400);
    const title = post.title.trim();
    const body = post.body.trim();
    if (!title || title.length > 120 || !body || body.length > 20000) return json({ error: 'invalid data' }, 400);

    await env.DB.prepare(createTable).run();
    const now = new Date().toISOString();
    if (id) {
      const result = await env.DB.prepare(
        'UPDATE guide_posts SET title = ?, body = ?, updated_at = ?, published_at = CASE WHEN ? = 1 THEN COALESCE(published_at, ?) ELSE NULL END WHERE id = ?'
      ).bind(title, body, now, Number(post.publish), now, id).run();
      return result.meta.changes ? json({ id }) : json({ error: 'not found' }, 404);
    }
    const newId = crypto.randomUUID();
    await env.DB.prepare('INSERT INTO guide_posts (id, title, body, updated_at, published_at) VALUES (?, ?, ?, ?, ?)')
      .bind(newId, title, body, now, post.publish ? now : null).run();
    return json({ id: newId }, 201);
  } catch {
    return json({ error: 'database operation failed' }, 500);
  }
}
