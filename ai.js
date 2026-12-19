/* ================= AI CREATE PAGE LOGIC ================= */
let selectedAI = 'claude';
let bgImageData = null; // base64
let charImageData = null;
let lastGeneratedHtml = null;

document.querySelectorAll('.ai-chip').forEach(chip => {
  chip.onclick = () => {
    document.querySelectorAll('.ai-chip').forEach(c => c.classList.remove('active'));
    chip.classList.add('active');
    selectedAI = chip.dataset.ai;
  };
});

function updateTokenDisplay() {
  const t = DB.tokens[me().id] || 0;
  const el = document.getElementById('tokenNum');
  el.textContent = t;
  el.classList.toggle('low', t < 50);
}

/* ============ FILE UPLOAD (GALLERY HP BENERAN) ============ */
function fileToDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = e => resolve(e.target.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
document.getElementById('bgFile').addEventListener('change', async e => {
  const f = e.target.files[0]; if (!f) return;
  if (!f.type.startsWith('image/')) return toast('Harus gambar!');
  if (f.size > 3*1024*1024) return toast('Gambar kegedean (max 3MB)');
  bgImageData = await fileToDataURL(f);
  updateImgPreview();
});
document.getElementById('charFile').addEventListener('change', async e => {
  const f = e.target.files[0]; if (!f) return;
  if (!f.type.startsWith('image/')) return toast('Harus gambar!');
  if (f.size > 2*1024*1024) return toast('Gambar kegedean (max 2MB)');
  charImageData = await fileToDataURL(f);
  updateImgPreview();
});
function updateImgPreview() {
  const p = document.getElementById('imgPreview');
  let txt = '';
  if (bgImageData) txt += '🖼️ BG: ✅ (' + Math.round(bgImageData.length/1024) + 'KB) ';
  if (charImageData) txt += '🧑 Karakter: ✅ (' + Math.round(charImageData.length/1024) + 'KB)';
  p.textContent = txt;
}

/* ============ GENERATE ============ */
document.getElementById('generateBtn').onclick = async () => {
  const prompt = document.getElementById('promptInput').value.trim();
  if (!prompt) return toast('Tulis prompt dulu');
  let t = DB.tokens[me().id] || 0;
  if (t < 50) return toast('Token habis! Tunggu reset atau beli');
  t -= 50; DB.tokens[me().id] = t; save(); updateTokenDisplay();

  const preview = document.getElementById('aiPreview');
  preview.textContent = '';
  preview.innerHTML = `<div class="ai-loading"><div class="spinner"></div><div class="msg">🤖 ${selectedAI === 'claude' ? 'Claude' : 'Gemini'} lagi baca prompt & bikin game...<br>"${prompt.slice(0,80)}"</div></div>`;

  // Parse intent
  const intent = parsePrompt(prompt);

  // Kalau user minta "dari pinterest" dan ga upload gambar, simulasikan fetch
  let bgToUse = bgImageData;
  let charToUse = charImageData;
  if (intent.fromPinterest || (!bgToUse && /background|bg/i.test(prompt))) {
    const pbg = await fetchPinterestImage(intent.subjectName + ' background', 'bg');
    if (pbg) bgToUse = pbg;
  }

  // Generate game
  const html = await buildGeneratedGame(prompt, selectedAI, bgToUse, charToUse, intent);

  await new Promise(r => setTimeout(r, 500)); // sisa loading feel

  preview.classList.add('has');
  preview.innerHTML = `<div style="color:#22c55e;font-weight:700;margin-bottom:6px;">✅ Game berhasil dibuat!</div>
    <div style="font-size:11px;color:#888;margin-bottom:6px;">Tipe: ${intent.is3D?'3D':'2D'} · AI: ${selectedAI} · Subjek: ${intent.subjectEmoji} ${intent.subjectName} · Suara: ${intent.hasSound?'✅':'❌'}</div>
    <div style="font-size:11px;color:#8b5cf6;margin-bottom:6px;">${intent.hasScore ? '💰 Duit system aktif' : '🎯 Skor system aktif'}</div>
    <div style="font-size:12px;color:#aaa;">"${prompt.slice(0,100)}"</div>`;
  lastGeneratedHtml = html;
  toast('Game siap! Isi judul lalu publish 🚀');
};

/* ============ PUBLISH ============ */
document.getElementById('publishBtn').onclick = () => {
  if (!lastGeneratedHtml) return toast('Generate game dulu!');
  const title = document.getElementById('pubTitle').value.trim();
  const bio = document.getElementById('pubBio').value.trim();
  const thumb = document.getElementById('pubThumb').value.trim() || '🎮';
  if (!title) return toast('Isi nama game');
  const g = {
    id: 'g' + Date.now(),
    creatorId: me().id,
    title, bio, thumb,
    html: lastGeneratedHtml,
    type: /3d/i.test(bio) ? '3d' : '2d',
    likes: [], favs: [], createdAt: Date.now()
  };
  DB.games.push(g);
  save();
  lastGeneratedHtml = null;
  document.getElementById('pubTitle').value = '';
  document.getElementById('pubBio').value = '';
  document.getElementById('pubThumb').value = '';
  document.getElementById('aiPreview').textContent = 'Hasil game akan muncul di sini...';
  document.getElementById('aiPreview').classList.remove('has');
  bgImageData = null; charImageData = null;
  updateImgPreview();
  closePage('createPage');
  renderFeed();
  document.querySelector('[data-nav="feed"]').click();
  toast('🚀 Game dipublish!');
};

/* ============ CLEAR DATA ============ */
document.getElementById('clearDataBtn').onclick = () => {
  if (!confirm('Hapus semua data game, komentar, dan reset token?')) return;
  DB.games = []; DB.comments = {}; DB.tokens[me().id] = 1000;
  save(); renderFeed(); updateTokenDisplay();
  document.getElementById('aiPreview').textContent = 'Hasil game akan muncul di sini...';
  document.getElementById('aiPreview').classList.remove('has');
  toast('Data di-refresh ✅');
};
