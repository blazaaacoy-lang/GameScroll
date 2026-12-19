document.getElementById('searchInput').oninput = (e) => {
  const q = e.target.value.toLowerCase().trim();
  const res = document.getElementById('searchResults');
  if (!q) { res.innerHTML = '<div style="text-align:center;color:#666;padding:20px;">Ketik buat nyari game atau akun</div>'; return; }
  let html = '';
  const myId = me().id;
  const users = Object.values(DB.users).filter(u => u.id !== 'system' && u.name.toLowerCase().includes(q));
  if (users.length) {
    html += '<h3 style="font-size:13px;color:#888;margin:8px 14px;">Akun</h3>';
    users.forEach(u => {
      const following = (DB.follows[myId]||[]).includes(u.id);
      html += `<div class="search-result">
        <img src="${ppDataURL(u.pp)}" onclick="openProfile('${u.id}')">
        <div class="sr-info" onclick="openProfile('${u.id}')">
          <div class="sr-name">${u.name}</div>
          <div class="sr-sub">${DB.games.filter(g=>g.creatorId===u.id).length} game</div>
        </div>
        ${u.id !== myId ? `<button class="${following?'following':''}" onclick="toggleFollow('${u.id}',this)">${following?'Following':'Follow'}</button>` : ''}
      </div>`;
    });
  }
  const games = DB.games.filter(g => g.title.toLowerCase().includes(q) || (g.bio||'').toLowerCase().includes(q));
  if (games.length) {
    html += '<h3 style="font-size:13px;color:#888;margin:8px 14px;">Game</h3>';
    games.forEach(g => {
      const u = DB.users[g.creatorId] || { name: 'Anonim', pp: '😎' };
      html += `<div class="search-result" onclick="jumpToGame('${g.id}')">
        <div style="width:44px;height:44px;border-radius:10px;background:#1a1a2e;display:flex;align-items:center;justify-content:center;font-size:24px;">${g.thumb||'🎮'}</div>
        <div class="sr-info">
          <div class="sr-name">${g.title}</div>
          <div class="sr-sub">by ${u.name} · ❤️ ${(g.likes||[]).length}</div>
        </div>
      </div>`;
    });
  }
  res.innerHTML = html || '<div style="text-align:center;color:#666;padding:20px;">Ga ada hasil buat "'+q+'"</div>';
};

function jumpToGame(gid) {
  closeAllPages();
  const feed = document.getElementById('feed');
  const el = feed.querySelector(`.post[data-id="${gid}"]`);
  if (el) { el.scrollIntoView({ behavior: 'smooth' }); toast('Scroll ke game!'); }
  else toast('Game ada di feed, scroll aja');
}
