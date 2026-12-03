const postForm = document.getElementById('post-editor');
const postStatus = document.getElementById('post-status');
const postList = document.getElementById('post-list');
const search = document.getElementById('post-search');
const filter = document.getElementById('post-filter');
const panel = document.getElementById('post-panel');
const browser = document.getElementById('post-browser');
const heading = document.getElementById('editor-title');
const viewPost = document.getElementById('view-post');
const linkFields = document.getElementById('link-fields');
const linkLabel = document.getElementById('link-label');
const linkUrl = document.getElementById('link-url');
const bodyField = postForm.elements.body;
let linkRange;
let activePost = null;
let isPublished = false;
let posts = null;
let busy = false;

function openPost(post) {
  activePost = post?.id ?? null;
  isPublished = Boolean(post?.published_at);
  postForm.elements.title.value = post?.title ?? '';
  bodyField.value = post?.body ?? '';
  heading.textContent = activePost ? '글 편집' : '새 글';
  postForm.querySelector('[value="draft"]').textContent = isPublished ? '공개 취소 및 초안 저장' : '초안 저장';
  postForm.querySelector('[value="publish"]').textContent = isPublished ? '공개 글 수정' : '공개 발행';
  viewPost.hidden = !isPublished;
  if (isPublished) viewPost.href = '/posts?id=' + encodeURIComponent(activePost);
  linkFields.hidden = true;
  panel.hidden = false;
  browser.hidden = true;
}

function showPosts() {
  postList.replaceChildren();
  if (!posts) return;
  const query = search.value.trim().toLocaleLowerCase('ko');
  const visible = posts.filter(post =>
    post.title.toLocaleLowerCase('ko').includes(query) &&
    (filter.value === 'all' || (filter.value === 'public') === Boolean(post.published_at))
  );
  if (!visible.length) {
    const empty = document.createElement('li');
    empty.textContent = posts.length ? '검색 조건에 맞는 글이 없습니다.' : '아직 저장된 글이 없습니다.';
    postList.append(empty);
  }
  for (const post of visible) {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.className = 'outline post-row';
    button.type = 'button';
    const title = document.createElement('span');
    title.textContent = post.title;
    const state = document.createElement('span');
    state.className = 'tag';
    state.textContent = post.published_at ? '공개' : '초안';
    button.append(title, state);
    button.addEventListener('click', () => manage(async () => {
      openPost(await postRequest(post.id));
      postForm.elements.title.focus();
      return '';
    }));
    item.append(button);
    postList.append(item);
  }
}

async function refreshPosts() {
  posts = await postRequest();
  showPosts();
  return '';
}

async function manage(action) {
  if (busy) return;
  busy = true;
  const controls = [...document.querySelectorAll('main button')];
  controls.forEach(control => { control.disabled = true; });
  postStatus.textContent = '처리 중…';
  try {
    postStatus.textContent = await action();
  } catch (error) {
    postStatus.textContent = error.message;
  } finally {
    controls.forEach(control => { control.disabled = false; });
    busy = false;
  }
}

document.getElementById('post-access').addEventListener('submit', event => {
  event.preventDefault();
  manage(refreshPosts);
});
document.getElementById('password').addEventListener('input', () => {
  posts = null;
  showPosts();
});
search.addEventListener('input', showPosts);
filter.addEventListener('change', showPosts);
document.getElementById('new-post').addEventListener('click', () => {
  openPost();
  postStatus.textContent = '';
  postForm.elements.title.focus();
});
document.getElementById('back-to-posts').addEventListener('click', () => {
  panel.hidden = true;
  browser.hidden = false;
  search.focus();
});
document.getElementById('insert-link').addEventListener('click', () => {
  linkRange = [bodyField.selectionStart, bodyField.selectionEnd];
  linkLabel.value = bodyField.value.slice(...linkRange).trim();
  linkUrl.value = '';
  linkFields.hidden = false;
  (linkLabel.value ? linkUrl : linkLabel).focus();
});
document.getElementById('cancel-link').addEventListener('click', () => {
  linkFields.hidden = true;
  bodyField.focus();
});
document.getElementById('apply-link').addEventListener('click', () => {
  const label = linkLabel.value.trim();
  const url = linkUrl.value.trim();
  if (!label || /[\[\]\r\n]/.test(label) || !url) {
    postStatus.textContent = '대괄호와 줄바꿈 없이 표시 문구와 주소를 입력하세요.';
    return;
  }
  try {
    if (!/^\/(?!\/)|^https?:\/\//i.test(url) || /[\\\s]/.test(url)) throw Error();
    const parsed = new URL(url, location.origin);
    if (!['https:', 'http:'].includes(parsed.protocol)) throw Error();
    const href = (url.startsWith('/') ? parsed.pathname + parsed.search + parsed.hash : parsed.href)
      .replace(/[()]/g, character => character === '(' ? '%28' : '%29');
    const markup = '[' + label + '](' + href + ')';
    if (bodyField.value.length - (linkRange[1] - linkRange[0]) + markup.length > bodyField.maxLength) {
      postStatus.textContent = '본문은 20,000자까지 입력할 수 있습니다.';
      return;
    }
    bodyField.setRangeText(markup, ...linkRange, 'end');
    linkFields.hidden = true;
    postStatus.textContent = '본문에 링크를 넣었습니다.';
    bodyField.focus();
  } catch {
    postStatus.textContent = '/로 시작하는 가이드 경로나 http(s) 주소를 입력하세요.';
  }
});
linkFields.addEventListener('keydown', event => {
  if (event.key === 'Enter' && event.target.matches('input')) {
    event.preventDefault();
    document.getElementById('apply-link').click();
  }
});
postForm.addEventListener('submit', event => {
  event.preventDefault();
  const publish = event.submitter?.value === 'publish';
  const title = postForm.elements.title.value.trim();
  const body = bodyField.value.trim();
  if (!title || !body) {
    postStatus.textContent = '제목과 본문을 입력하세요.';
    return;
  }
  if (isPublished && !publish && !confirm('이 글을 공개 목록에서 내리고 초안으로 저장할까요?')) return;
  manage(async () => {
    const { id } = await postRequest(activePost, { title, body, publish });
    openPost({ id, title, body, published_at: publish });
    const message = publish ? '공개 글을 저장했습니다.' : '초안을 저장했습니다.';
    try {
      await refreshPosts();
    } catch {
      return message + ' 목록을 다시 불러오세요.';
    }
    return message;
  });
});

async function postRequest(id, data) {
  const password = document.getElementById('password');
  if (!password.value) {
    password.focus();
    throw new Error('관리자 비밀번호를 입력하세요.');
  }
  const url = new URL('/api/posts', location.origin);
  url.searchParams.set('admin', '1');
  if (id) url.searchParams.set('id', id);
  const response = await fetch(url, {
    method: data ? 'PUT' : 'GET',
    headers: { Authorization: 'Bearer ' + password.value, 'Content-Type': 'application/json' },
    body: data ? JSON.stringify(data) : undefined
  });
  if (response.status === 401) throw new Error('관리자 비밀번호를 확인하세요.');
  if (!response.ok) throw new Error('게시글 요청에 실패했습니다. 잠시 후 다시 시도하세요.');
  return response.json();
}

