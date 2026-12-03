const origin = 'https://gangnam-hyperpublic-guide.pages.dev';
const callback = origin + '/api/cms-auth';
const cookieName = '__Host-guide-oauth';
const cookieFlags = 'Path=/; Secure; HttpOnly; SameSite=Lax';
const clearCookie = cookieName + '=; Max-Age=0; ' + cookieFlags;

function randomHex() {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), byte => byte.toString(16).padStart(2, '0')).join('');
}

function notice(message, status, headers = {}) {
  return new Response(message, {
    status,
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', ...headers }
  });
}

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  if (url.origin !== origin) return notice('가이드 운영 주소에서 로그인해 주세요.', 400);
  if (!env.GUIDE_GITHUB_CLIENT_ID || !env.GUIDE_GITHUB_CLIENT_SECRET) {
    return notice('가이드 GitHub 로그인 설정이 아직 완료되지 않았습니다.', 503);
  }

  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const denied = url.searchParams.has('error');
  if (code === null && state === null && !denied) {
    if (url.searchParams.get('provider') !== 'github') return notice('GitHub 계정으로 로그인해 주세요.', 400);
    const verifier = randomHex();
    const nonce = randomHex();
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
    const challenge = btoa(String.fromCharCode(...new Uint8Array(digest))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const authorize = new URL('https://github.com/login/oauth/authorize');
    authorize.search = new URLSearchParams({
      client_id: env.GUIDE_GITHUB_CLIENT_ID,
      redirect_uri: callback,
      scope: 'public_repo',
      state: nonce,
      code_challenge: challenge,
      code_challenge_method: 'S256'
    });
    return new Response(null, {
      status: 302,
      headers: {
        Location: authorize.href,
        'Cache-Control': 'no-store',
        'Referrer-Policy': 'no-referrer',
        'Set-Cookie': cookieName + '=' + nonce + '.' + verifier + '; Max-Age=600; ' + cookieFlags
      }
    });
  }

  const cleared = { 'Set-Cookie': clearCookie };
  if (denied) return notice('GitHub 로그인이 취소되었습니다. 이 창을 닫고 다시 시도하세요.', 400, cleared);
  const saved = (request.headers.get('Cookie') || '').split(';').map(part => part.trim())
    .find(part => part.startsWith(cookieName + '='));
  const [expectedState, verifier] = (saved?.slice(cookieName.length + 1) || '').split('.');
  if (!code || !state || state !== expectedState || !/^[0-9a-f]{64}$/.test(verifier || '')) {
    return notice('로그인 요청이 만료되었거나 일치하지 않습니다. 편집기에서 다시 로그인하세요.', 400, cleared);
  }

  let token;
  try {
    const response = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: new URLSearchParams({
        client_id: env.GUIDE_GITHUB_CLIENT_ID,
        client_secret: env.GUIDE_GITHUB_CLIENT_SECRET,
        redirect_uri: callback,
        code,
        code_verifier: verifier
      })
    });
    const result = await response.json();
    if (!response.ok || typeof result.access_token !== 'string' || !/^[a-zA-Z0-9_]+$/.test(result.access_token)) {
      return notice('GitHub 로그인 확인에 실패했습니다. 앱의 콜백 주소와 비밀 키 설정을 확인하세요.', 502, cleared);
    }
    token = result.access_token;
  } catch {
    return notice('GitHub와 연결하지 못했습니다. 잠시 후 다시 로그인하세요.', 502, cleared);
  }

  const scriptNonce = randomHex();
  const payload = JSON.stringify('authorization:github:success:' + JSON.stringify({ token, provider: 'github' }));
  const allowed = JSON.stringify(origin);
  return new Response(`<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>가이드 로그인</title></head>
<body><p id="status">가이드 편집기에 로그인 결과를 전달하는 중입니다.</p>
<script nonce="${scriptNonce}">
  const openerWindow = window.opener;
  const origin = ${allowed};
  if (!openerWindow) {
    document.getElementById('status').textContent = '편집기에서 로그인 창을 다시 열어 주세요.';
  } else {
    window.addEventListener('message', function receive(event) {
      if (event.origin !== origin || event.source !== openerWindow || event.data !== 'authorizing:github') return;
      window.removeEventListener('message', receive);
      openerWindow.postMessage(${payload}, origin);
    });
    openerWindow.postMessage('authorizing:github', origin);
  }
</script></body></html>`, {
    headers: {
      ...cleared,
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
      'Content-Security-Policy': "default-src 'none'; script-src 'nonce-" + scriptNonce + "'; base-uri 'none'; frame-ancestors 'none'"
    }
  });
}
