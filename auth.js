let isLoginMode = true;
document.getElementById('authToggle').onclick = () => {
  isLoginMode = !isLoginMode;
  document.getElementById('authBtn').textContent = isLoginMode ? 'Login / Daftar' : 'Daftar';
  document.getElementById('authToggle').innerHTML = isLoginMode ? 'Belum punya akun? <span>Daftar</span>' : 'Udah punya akun? <span>Login</span>';
};
document.getElementById('authBtn').onclick = () => {
  const name = document.getElementById('authName').value.trim();
  const pass = document.getElementById('authPass').value.trim();
  if (!name || !pass) return toast('Isi nama & password dulu');
  let user = Object.values(DB.users).find(u => u.name.toLowerCase() === name.toLowerCase());
  if (user) {
    if (user.pass !== pass) return toast('Password salah!');
  } else {
    const id = uid();
    user = { id, name, pass, pp: PP_POOL[Math.floor(Math.random()*PP_POOL.length)], bio: '', createdAt: Date.now() };
    DB.users[id] = user;
    DB.follows[id] = [];
    DB.tokens[id] = 1000;
  }
  DB.session = user.id;
  if (!DB.tokens[user.id]) DB.tokens[user.id] = 1000;
  if (!DB.follows[user.id]) DB.follows[user.id] = [];
  save();
  enterApp();
};

function enterApp() {
  document.getElementById('authScreen').style.display = 'none';
  document.getElementById('main').style.display = 'flex';
  const u = me();
  document.getElementById('myPP').src = ppDataURL(u.pp);
  renderFeed();
}
