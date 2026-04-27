if (!window.SUPABASE_URL || !window.SUPABASE_ANON_KEY) {
  document.body.innerHTML = '<p style="color:#f87171;padding:2rem;font-family:sans-serif">config.js が見つかりません。README.md を参照してセットアップしてください。</p>';
  throw new Error('config.js missing');
}

const { createClient } = window.supabase;
const sb = createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY);

let currentMode = 'login';
let currentUser = null;
let feedChannel = null;

const authSection   = document.getElementById('auth-section');
const appSection    = document.getElementById('app-section');
const userInfo      = document.getElementById('user-info');
const userEmailEl   = document.getElementById('user-email');
const authForm      = document.getElementById('auth-form');
const emailInput    = document.getElementById('email-input');
const passwordInput = document.getElementById('password-input');
const authSubmitBtn = document.getElementById('auth-submit-btn');
const authError     = document.getElementById('auth-error');
const postForm      = document.getElementById('post-form');
const postContent   = document.getElementById('post-content');
const charCount     = document.getElementById('char-count');
const postError     = document.getElementById('post-error');
const postBtn       = document.getElementById('post-btn');
const feedEl        = document.getElementById('feed');
const logoutBtn     = document.getElementById('logout-btn');

// ─── Auth state ───────────────────────────────────────────────────────────────

async function checkSession() {
  const { data: { session } } = await sb.auth.getSession();
  session ? showApp(session.user) : showAuth();
}

function showAuth() {
  currentUser = null;
  authSection.style.display = 'flex';
  appSection.style.display = 'none';
  userInfo.style.display = 'none';
  if (feedChannel) { feedChannel.unsubscribe(); feedChannel = null; }
}

function showApp(user) {
  currentUser = user;
  authSection.style.display = 'none';
  appSection.style.display = 'block';
  userInfo.style.display = 'flex';
  userEmailEl.textContent = user.email;
  loadFeed();
  subscribeToFeed();
}

// ─── Auth form ────────────────────────────────────────────────────────────────

document.querySelectorAll('.tab').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    btn.classList.add('active');
    currentMode = btn.dataset.tab;
    authSubmitBtn.textContent = currentMode === 'login' ? 'ログイン' : '登録する';
    authError.textContent = '';
    authError.style.color = '';
    passwordInput.autocomplete = currentMode === 'login' ? 'current-password' : 'new-password';
  });
});

authForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  authError.textContent = '';
  authError.style.color = '';
  authSubmitBtn.disabled = true;
  authSubmitBtn.textContent = '処理中…';

  const email = emailInput.value.trim();
  const password = passwordInput.value;

  const result = currentMode === 'login'
    ? await sb.auth.signInWithPassword({ email, password })
    : await sb.auth.signUp({ email, password });

  authSubmitBtn.disabled = false;
  authSubmitBtn.textContent = currentMode === 'login' ? 'ログイン' : '登録する';

  if (result.error) {
    authError.textContent = translateAuthError(result.error.message);
    return;
  }

  if (result.data.session) {
    showApp(result.data.session.user);
  } else if (currentMode === 'signup') {
    authError.style.color = '#4ade80';
    authError.textContent = '確認メールを送りました。メールをご確認ください。';
  }
});

function translateAuthError(msg) {
  if (msg.includes('Invalid login credentials')) return 'メールアドレスまたはパスワードが違います。';
  if (msg.includes('Email not confirmed'))       return 'メールアドレスの確認が完了していません。';
  if (msg.includes('User already registered'))   return 'このメールアドレスはすでに登録されています。';
  if (msg.includes('Password should be at least')) return 'パスワードは6文字以上にしてください。';
  return msg;
}

// ─── Logout ───────────────────────────────────────────────────────────────────

logoutBtn.addEventListener('click', async () => {
  await sb.auth.signOut();
  showAuth();
});

// ─── Post form ────────────────────────────────────────────────────────────────

postContent.addEventListener('input', () => {
  const remaining = 140 - postContent.value.length;
  charCount.textContent = remaining;
  charCount.className = remaining <= 10 ? 'danger' : remaining <= 30 ? 'warn' : '';
});

postForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  postError.textContent = '';
  const content = postContent.value.trim();
  if (!content) return;

  postBtn.disabled = true;
  postBtn.textContent = '送信中…';

  const { error } = await sb.from('posts').insert({
    user_id: currentUser.id,
    email: currentUser.email,
    content,
  });

  postBtn.disabled = false;
  postBtn.textContent = 'つぶやく';

  if (error) {
    postError.textContent = '投稿に失敗しました: ' + error.message;
    return;
  }
  postContent.value = '';
  charCount.textContent = '140';
  charCount.className = '';
});

// ─── Feed ─────────────────────────────────────────────────────────────────────

async function loadFeed() {
  feedEl.innerHTML = '<p class="empty-feed">読み込み中…</p>';

  const { data, error } = await sb
    .from('posts')
    .select('id, email, content, created_at, user_id')
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) {
    feedEl.innerHTML = `<p class="empty-feed">取得エラー: ${escapeHTML(error.message)}</p>`;
    return;
  }
  renderFeed(data);
}

function renderFeed(posts) {
  if (!posts || posts.length === 0) {
    feedEl.innerHTML = '<p class="empty-feed">まだつぶやきはありません。</p>';
    return;
  }
  feedEl.innerHTML = posts.map(buildPostHTML).join('');
  attachDeleteListeners();
}

function buildPostHTML(post) {
  const isOwn = currentUser && post.user_id === currentUser.id;
  const time = new Date(post.created_at).toLocaleString('ja-JP', {
    month: 'numeric', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
  const deleteBtn = isOwn
    ? `<button class="post-delete" data-id="${post.id}" title="削除">✕</button>`
    : '';
  return `
    <div class="post" data-id="${post.id}">
      <div class="post-header">
        <span class="post-author">${escapeHTML(post.email)}</span>
        <span>
          <span class="post-time">${time}</span>
          ${deleteBtn}
        </span>
      </div>
      <div class="post-content">${escapeHTML(post.content)}</div>
    </div>`;
}

function attachDeleteListeners() {
  feedEl.querySelectorAll('.post-delete').forEach(btn => {
    btn.addEventListener('click', () => deletePost(btn.dataset.id));
  });
}

async function deletePost(id) {
  const { error } = await sb.from('posts').delete().eq('id', id);
  if (error) { alert('削除に失敗しました: ' + error.message); return; }
  const el = feedEl.querySelector(`.post[data-id="${id}"]`);
  if (el) el.remove();
  if (!feedEl.querySelector('.post')) {
    feedEl.innerHTML = '<p class="empty-feed">まだつぶやきはありません。</p>';
  }
}

// ─── Realtime ─────────────────────────────────────────────────────────────────

function subscribeToFeed() {
  if (feedChannel) { feedChannel.unsubscribe(); feedChannel = null; }

  feedChannel = sb
    .channel('public:posts')
    .on('postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'posts' },
      (payload) => {
        const empty = feedEl.querySelector('.empty-feed');
        if (empty) empty.remove();

        const wrapper = document.createElement('div');
        wrapper.innerHTML = buildPostHTML(payload.new);
        const postEl = wrapper.firstElementChild;

        const delBtn = postEl.querySelector('.post-delete');
        if (delBtn) delBtn.addEventListener('click', () => deletePost(delBtn.dataset.id));

        feedEl.insertBefore(postEl, feedEl.firstChild);
      }
    )
    .subscribe();
}

// ─── Utils ────────────────────────────────────────────────────────────────────

function escapeHTML(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ─── Boot ─────────────────────────────────────────────────────────────────────

checkSession();
