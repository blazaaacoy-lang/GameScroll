let currentPost = null;

function renderFeed() {
  const feed = document.getElementById('feed');
  feed.innerHTML = '';
  let games = DB.games.slice().reverse();
  if (games.length === 0) {
    games = seedGames();
    DB.games = games.slice().reverse();
    save();
  }
  games.forEach(g => {
    const post = document.createElement('div');
    post.className = 'post';
    post.dataset.id = g.id;
    const creator = DB.users[g.creatorId] || { name: 'Anonim', pp: '😎', id: g.creatorId };
    const myId = me().id;
    const isFollowed = (DB.follows[myId] || []).includes(g.creatorId);
    const liked = (g.likes || []).includes(myId);
    const faved = (g.favs || []).includes(myId);
    const cmts = DB.comments[g.id] || [];

    post.innerHTML = `
      <div class="game-view" id="gv_${g.id}">
        ${g.html
          ? `<iframe srcdoc="${escapeAttr(g.html)}" sandbox="allow-scripts allow-same-origin" scrolling="no"></iframe>`
          : `<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;color:#666;"><div style="font-size:64px;">${g.thumb || '🎮'}</div><div>${g.title}</div></div>`
        }
      </div>
            <button
        class="restart-game-btn"
        onclick="restartGame('${g.id}')"
        style="margin:8px;padding:8px 14px;border-radius:8px;cursor:pointer">
        ↻ Restart Game
      </button>
      <div class="post-info">
        <div class="creator" onclick="openProfile('${g.creatorId}')">
          <img src="${ppDataURL(creator.pp)}">
          <div class="name">${creator.name}</div>
          ${g.creatorId !== myId ? `<button class="follow-btn ${isFollowed?'following':''}" onclick="event.stopPropagation();toggleFollow('${g.creatorId}',this)">${isFollowed?'Following':'Follow'}</button>` : ''}
        </div>
        <div class="title">${g.title}</div>
        <div class="bio">${g.bio || ''}</div>
      </div>
      <div class="post-actions">
        <div class="act" onclick="toggleLike('${g.id}',this)">
          <div class="ico ${liked?'liked':''}">❤️</div>
          <div class="count">${(g.likes||[]).length}</div>
        </div>
        <div class="act" onclick="openComments('${g.id}')">
          <div class="ico">💬</div>
          <div class="count">${cmts.length}</div>
        </div>
        <div class="act" onclick="toggleFav('${g.id}',this)">
          <div class="ico ${faved?'faved':''}">⭐</div>
          <div class="count">${(g.favs||[]).length}</div>
        </div>
      </div>
    `;
    feed.appendChild(post);
  });
}

function escapeAttr(s) { return s.replace(/"/g, '&quot;').replace(/\n/g, ' '); }

function seedGames() {
  const seeds = [
    {
      title: 'Tai Clicker 💩',
      bio: 'Pencet tai, dapat duit! Ada suara juga 🔥',
      thumb: '💩', type: '2d',
      prompt: 'buatin game tai pencet tai dapat duit ada suara'
    }
  ];
  const sysId = 'system';
  if (!DB.users[sysId]) {
    DB.users[sysId] = { id: sysId, name: 'GameScroll Official', pass: 'x', pp: '🤖', bio: 'Akun resmi', createdAt: Date.now() };
    DB.follows[sysId] = [];
    DB.tokens[sysId] = 99999;
  }
  // Generate game beneran pakai AI builder (sync di sini)
  const intent = { subjectEmoji: '💩', subjectName: 'Tai', hasSound: true, hasScore: true, is3D: false };
  return seeds.map((s, i) => ({
    id: 'seed' + i + '_' + Date.now(),
    creatorId: sysId, title: s.title, bio: s.bio, thumb: s.thumb,
    html: build2DGame(s.prompt, intent, null, null, true),
    type: s.type, likes: [], favs: [], createdAt: Date.now() - i * 1000
  }));
}

function toggleLike(gid, el) {
  const g = DB.games.find(x => x.id === gid); if (!g) return;
  g.likes = g.likes || [];
  const i = g.likes.indexOf(me().id);
  if (i >= 0) g.likes.splice(i, 1); else g.likes.push(me().id);
  el.querySelector('.ico').classList.toggle('liked');
  el.querySelector('.count').textContent = g.likes.length;
  save();
}
function toggleFav(gid, el) {
  const g = DB.games.find(x => x.id === gid); if (!g) return;
  g.favs = g.favs || [];
  const i = g.favs.indexOf(me().id);
  if (i >= 0) g.favs.splice(i, 1); else g.favs.push(me().id);
  el.querySelector('.ico').classList.toggle('faved');
  el.querySelector('.count').textContent = g.favs.length;
  save();
}
function toggleFollow(uidToFollow, btn) {
  const myId = me().id;
  DB.follows[myId] = DB.follows[myId] || [];
  const i = DB.follows[myId].indexOf(uidToFollow);
  if (i >= 0) { DB.follows[myId].splice(i, 1); btn.textContent = 'Follow'; btn.classList.remove('following'); }
  else { DB.follows[myId].push(uidToFollow); btn.textContent = 'Following'; btn.classList.add('following'); }
  save();
}
function restartGame(gameId) {
  const game = DB.games.find(g => g.id === gameId);

  if (!game || !game.html) {
    return toast("Game tidak ditemukan.");
  }

  const container = document.getElementById("gv_" + gameId);
  if (!container) return;

  const frame = container.querySelector("iframe");

  if (!frame) {
    return toast("Game belum tersedia.");
  }

  frame.srcdoc = "";
  requestAnimationFrame(() => {
    frame.srcdoc = game.html;
  });

  toast("Game berhasil diulang!");
}

window.restartGame = restartGame;
