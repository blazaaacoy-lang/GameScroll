
const DB = {
  users: JSON.parse(localStorage.getItem('gs_users') || '{}'),
  session: localStorage.getItem('gs_session') || null,
  games: JSON.parse(localStorage.getItem('gs_games') || '[]'),
  comments: JSON.parse(localStorage.getItem('gs_comments') || '{}'),
  follows: JSON.parse(localStorage.getItem('gs_follows') || '{}'),
  tokens: JSON.parse(localStorage.getItem('gs_tokens') || '{}'),

  // NEW ECONOMY DATA
  yucon: JSON.parse(localStorage.getItem('gs_yucon') || '{}'),
  tokenState: JSON.parse(localStorage.getItem('gs_tokenState') || '{}'),
  scrollTimer: JSON.parse(localStorage.getItem('gs_scrollTimer') || '{}'),
};

function save() {
  localStorage.setItem('gs_users', JSON.stringify(DB.users));
  localStorage.setItem('gs_session', DB.session || '');
  localStorage.setItem('gs_games', JSON.stringify(DB.games));
  localStorage.setItem('gs_comments', JSON.stringify(DB.comments));
  localStorage.setItem('gs_follows', JSON.stringify(DB.follows));
  localStorage.setItem('gs_tokens', JSON.stringify(DB.tokens));

  // SAVE ECONOMY DATA
  localStorage.setItem('gs_yucon', JSON.stringify(DB.yucon));
  localStorage.setItem('gs_tokenState', JSON.stringify(DB.tokenState));
  localStorage.setItem('gs_scrollTimer', JSON.stringify(DB.scrollTimer));
}

function me() {
  return DB.session ? DB.users[DB.session] : null;
}

function uid() {
  return 'u' + Math.random().toString(36).slice(2, 9);
}

function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');

  clearTimeout(window._toastTimer);

  window._toastTimer = setTimeout(() => {
    t.classList.remove('show');
  }, 2000);
}

/* PP pool emoji */
const PP_POOL = [
  '😎','🐱','🐶','🦊','🐼','🐸','🦄',
  '👾','🤖','👻','🐙','🦁','🐯','🐨',
  '🐵','🦖','💩','🔥','🌙','⭐','🔱',
  '🗿','💸','❤️','🤯','🔥','🌀','💀'
];

function ppDataURL(emoji) {
  const c = document.createElement('canvas');
  c.width = c.height = 80;

  const ctx = c.getContext('2d');

  ctx.fillStyle = '#2a1a3e';
  ctx.fillRect(0, 0, 80, 80);

  ctx.font = '48px serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillText(emoji, 40, 44);

  return c.toDataURL();
}
