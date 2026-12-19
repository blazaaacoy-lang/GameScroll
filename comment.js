function openComments(gid) {
  currentPost = gid;
  const panel = document.getElementById('commentsPanel');
  panel.classList.add('open');
  document.getElementById('commentsTitle').textContent = 'Komentar (' + (DB.comments[gid]||[]).length + ')';
  renderComments();
}
document.getElementById('closeComments').onclick = () => document.getElementById('commentsPanel').classList.remove('open');
function renderComments() {
  const list = document.getElementById('commentsList');
  const cmts = DB.comments[currentPost] || [];
  if (cmts.length === 0) { list.innerHTML = '<div style="text-align:center;color:#666;padding:20px;">Belum ada komentar. Jadi yang pertama!</div>'; return; }
  list.innerHTML = cmts.map(c => {
    const u = DB.users[c.userId] || { name: 'Anonim', pp: '😎' };
    return `<div class="comment"><img src="${ppDataURL(u.pp)}"><div class="cmt-body"><div class="cmt-name">${u.name}</div><div class="cmt-text">${c.text}</div></div></div>`;
  }).join('');
}
document.getElementById('commentSend').onclick = () => {
  const inp = document.getElementById('commentInput');
  const text = inp.value.trim(); if (!text) return;
  DB.comments[currentPost] = DB.comments[currentPost] || [];
  DB.comments[currentPost].push({ userId: me().id, text, ts: Date.now() });
  inp.value = ''; save(); renderComments();
  document.getElementById('commentsTitle').textContent = 'Komentar (' + DB.comments[currentPost].length + ')';
};
