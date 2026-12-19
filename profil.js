function openProfile(uid) {
  openPage('profilePage');
  renderProfile(uid);
}
function renderProfile(uid) {
  const body = document.getElementById('profileBody');
  const u = DB.users[uid]; if (!u) return;
  const myId = me().id;
  const isMe = uid === myId;
  const myGames = DB.games.filter(g => g.creatorId === uid).reverse();
  const followers = Object.values(DB.follows).filter(f => f.includes(uid)).length;
  const following = (DB.follows[uid] || []).length;
  const isFollowed = (DB.follows[myId]||[]).includes(uid);
  body.innerHTML = `
    <div class="profile-head">
      <img src="${ppDataURL(u.pp)}">
      <div class="p-name">${u.name}</div>
      <div style="font-size:12px;color:#888;">${u.bio || ''}</div>
      <div class="p-stats">
        <div><div class="num">${myGames.length}</div><div class="lbl">Game</div></div>
        <div><div class="num">${followers}</div><div class="lbl">Follower</div></div>
        <div><div class="num">${following}</div><div class="lbl">Following</div></div>
      </div>
      <div class="profile-edit">
        ${isMe ? `<button onclick="openPPGallery()">🖼️ Ganti PP</button><button onclick="editName()">✏️ Ganti Nama</button>` : `<button onclick="toggleFollow('${uid}', this)" style="${isFollowed?'background:#333':''}">${isFollowed?'Following':'Follow'}</button>`}
      </div>
    </div>
    <div class="game-grid">${myGames.length ? myGames.map(g => gameCard(g, isMe)).join('') : '<div style="grid-column:1/-1;text-align:center;color:#666;padding:20px;">Belum ada game.</div>'}</div>
  `;
}
function gameCard(g, canDelete) {
  return `<div class="game-card">
    <div class="gc-thumb">${g.thumb||'🎮'}</div>
    <div class="gc-info">
      <div class="gc-title">${g.title}</div>
      <div class="gc-meta">❤️ ${(g.likes||[]).length} · 💬 ${(DB.comments[g.id]||[]).length}</div>
    </div>
    ${canDelete ? `<button class="gc-del" onclick="event.stopPropagation();deleteGame('${g.id}')">Hapus</button>` : ''}
  </div>`;
}
function deleteGame(gid) {
  if (!confirm('Hapus game ini?')) return;
  DB.games = DB.games.filter(g => g.id !== gid);
  delete DB.comments[gid];
  save(); renderProfile(me().id); renderFeed(); toast('Game dihapus');
}
function editName() {
  const n = prompt('Nama baru:', me().name);
  if (n && n.trim()) { me().name = n.trim(); save(); renderProfile(me().id); toast('Nama diganti'); }
}
function openPPGallery() {
  openPage('ppPage');
  const grid = document.getElementById('ppGrid');
  grid.innerHTML = PP_POOL.map((e, i) => `<img class="pp-option" src="${ppDataURL(e)}" onclick="setPP('${e}')">`).join('');
}
function setPP(e) {
  me().pp = e; save();
  document.getElementById('myPP').src = ppDataURL(e);
  closePage('ppPage'); renderFeed(); toast('PP diganti!');
}
