const postForm = document.getElementById('post-editor');
const postStatus = document.getElementById('post-status');
const postList = document.getElementById('post-list');
const loadPosts = document.getElementById('load-posts');
const newPost = document.getElementById('new-post');
let activePost = null;
let isPublished = false;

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

function openPost(post) {
  activePost = post?.id ?? null;
  isPublished = Boolean(post?.published_at);
  postForm.elements.title.value = post?.title ?? '';
  postForm.elements.body.value = post?.body ?? '';
  postForm.querySelector('[value="draft"]').textContent = isPublished ? '공개 취소 및 초안 저장' : '초안 저장';
  postForm.querySelector('[value="publish"]').textContent = isPublished ? '공개 글 수정' : '공개 발행';
}

async function refreshPosts() {
  const posts = await postRequest();
  postList.replaceChildren();
  for (const post of posts) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = (post.published_at ? '공개 · ' : '초안 · ') + post.title;
    button.addEventListener('click', () => manage(async () => {
      openPost(await postRequest(post.id));
      postForm.elements.title.focus();
      return '게시글을 불러왔습니다.';
    }));
    postList.append(button);
  }
  return posts.length ? '게시글을 불러왔습니다.' : '저장된 게시글이 없습니다.';
}

async function manage(action) {
  const controls = [loadPosts, newPost, ...postForm.querySelectorAll('button'), ...postList.querySelectorAll('button')];
  controls.forEach(control => { control.disabled = true; });
  postStatus.textContent = '처리 중…';
  try {
    postStatus.textContent = await action();
  } catch (error) {
    postStatus.textContent = error.message;
  } finally {
    controls.forEach(control => { control.disabled = false; });
  }
}

loadPosts.addEventListener('click', () => manage(refreshPosts));
newPost.addEventListener('click', () => {
  openPost();
  postStatus.textContent = '새 글을 작성하세요.';
  postForm.elements.title.focus();
});
postForm.addEventListener('submit', event => {
  event.preventDefault();
  const publish = event.submitter?.value === 'publish';
  const title = postForm.elements.title.value.trim();
  const body = postForm.elements.body.value.trim();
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
