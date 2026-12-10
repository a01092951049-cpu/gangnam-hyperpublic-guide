const publicVenue = /^\/venues\/(elite|running-rabbit|you-and-me|aura|signet|dopamine)(?:\/index\.html|\/?)$/;

export async function onRequestGet({ request, next }) {
  if (!publicVenue.test(new URL(request.url).pathname)) return next();

  const response = await next();
  if (!response.ok || !response.headers.get('Content-Type')?.includes('text/html')) {
    return response;
  }

  return new HTMLRewriter()
    .on('meta[name="robots"]', {
      element(meta) {
        const directives = meta.getAttribute('content')?.toLowerCase().split(',').map(value => value.trim());
        if (directives?.length === 2 && directives.includes('noindex') && directives.includes('follow')) {
          meta.remove();
        }
      }
    })
    .transform(response);
}
