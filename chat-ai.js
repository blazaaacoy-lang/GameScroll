/* ================= AI CHAT ENGINE ================= */
/*
  AI bisa ngobrol (halo -> respon), jawab pertanyaan, atau generate game.
  Deteksi otomatis: apakah user minta game atau cuma ngobrol.
*/

let chatHistory = [];
let currentAIModel = 'claude';
let currentAIMode = 'sedang';

function initChat() {
  // Toggle AI
  document.querySelectorAll('#chatAISelect .ai-chip').forEach(ch => {
    ch.onclick = () => {
      document.querySelectorAll('#chatAISelect .ai-chip').forEach(c => c.classList.remove('active'));
      ch.classList.add('active');
      currentAIModel = ch.dataset.ai;
      updateChatHeader();
    };
  });
  // Toggle Mode
  document.querySelectorAll('#chatModeSelect .ai-chip').forEach(ch => {
    ch.onclick = () => {
      document.querySelectorAll('#chatModeSelect .ai-chip').forEach(c => c.classList.remove('active'));
      ch.classList.add('active');
      currentAIMode = ch.dataset.mode;
      updateChatHeader();
    };
  });
  document.getElementById('chatSendBtn').onclick = sendChat;
  document.getElementById('chatInput').addEventListener('keypress', e => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendChat(); }
  });
  updateChatHeader();
  renderChatHistory();
}

function updateChatHeader() {
  const prof = AIProfiles[currentAIModel];
  const mode = AIModes[currentAIMode];
  const h = document.getElementById('chatHeaderInfo');
  if (h) h.innerHTML = `${prof.emoji} <b>${prof.name}</b> · ${mode.label} · <span style="color:#8b5cf6">${mode.desc}</span>`;
}

function detectIntent(text) {
  const t = text.toLowerCase().trim();
  // Sapaan ringan
  if (/^(halo+|hai+|hi+|hey|hello|pagi|siang|sore|malam|assalam|selamat)/i.test(t)) return 'greeting';
  // Pertanyaan umum
  if (/^(apa|siapa|kapan|dimana|kenapa|bagaimana|gimana|\?)/i.test(t) || t.includes('?')) return 'question';
  // Minta game
  if (/(buat|bikin|create|generate|game|mainan|permainan)/i.test(t)) return 'game_request';
  // Permintaan lain
  if (/(bantu|help|tolong|terima kasih|makasih|thanks)/i.test(t)) return 'help';
  return 'chat';
}

async function sendChat() {
  const inp = document.getElementById('chatInput');
  const text = inp.value.trim();
  if (!text) return;

  const userId = me().id;
  // Tentukan intent + biaya
  const intent = detectIntent(text);
  let difficulty = 'normal';
  if (intent === 'game_request') difficulty = 'heavy';
  else if (intent === 'greeting' || intent === 'help') difficulty = 'light';

  const cost = calcTokenCost(currentAIMode, difficulty);
  if (!canAfford(cost)) {
    const s = getTokenState();
    toast(`Token kurang! Butuh ${cost}, punya ${s.pool}. Reset dalam ${formatTime(timeUntilReset())} atau beli pake Yucon.`);
    return;
  }

  inp.value = '';
  addChatMessage('user', text);
  chatHistory.push({ role: 'user', content: text, ts: Date.now() });

  // Spinner
  const loadingId = 'load_' + Date.now();
  addChatMessage('ai', '<div class="spinner" style="width:24px;height:24px"></div>', loadingId);

  // Spend
  spendTokens(cost);
  updateEconomyHUD();

  // Response delay (simulasi)
  await new Promise(r => setTimeout(r, 600 + Math.random() * 800));

  let reply = '';
  let gameHtml = null;

  if (intent === 'greeting') {
    reply = getGreetingReply(currentAIModel);
  } else if (intent === 'help') {
    reply = getHelpReply(currentAIModel);
  } else if (intent === 'question') {
    reply = getQuestionReply(text, currentAIModel);
  } else if (intent === 'game_request') {
    // Generate game pakai profil AI sesuai karakter
    const prof = AIProfiles[currentAIModel];
    // Simulasi "Pinterest fetch" khusus Claude
    let pinterestBg = null, pinterestChar = null;
    if (currentAIModel === 'claude') {
      pinterestBg = await fetchPinterestImage('bg ' + text, 'bg');
    }
    const intentData = parsePrompt(text);
    intentData.pinterestBg = pinterestBg;
    intentData.pinterestChar = pinterestChar;

    gameHtml = prof.generateGame(text, currentAIMode);
    reply = getGameReply(currentAIModel, currentAIMode, intentData, cost);
  } else {
    reply = getGeneralReply(text, currentAIModel, currentAIMode);
  }

  // Remove loading, add reply
  removeChatMessage(loadingId);
  addChatMessage('ai', reply, null, gameHtml);
  chatHistory.push({ role: 'ai', content: reply, ts: Date.now() });
}

/* ============ REPLY GENERATORS ============ */
function getGreetingReply(ai) {
  if (ai === 'claude') return 'Halo! 👋 Aku Claude — siap bantu kamu bikin game yang visualnya memukau! Mau bikin game apa hari ini? Ceritain aja idenya, nanti aku ambil referensi Pinterest biar keren! 🎨';
  return 'Halo! Aku Gemini ✨ Siap bantu bikin game dengan sistem seru & mekanik kompleks. Mau game apa? Tinggal bilang, aku racik logic-nya biar asik dimainin! 🎮';
}

function getHelpReply(ai) {
  if (ai === 'claude') return 'Aku bisa bantu kamu:\n🎨 Bikin game dengan visual aesthetic + referensi Pinterest\n💬 Ngobrol soal ide game\n✨ Edit & percantik tampilan game\nCoba bilang: "buatin game kucing aesthetic" atau "bikin game tangkap bintang yang cantik"';
  return 'Yang bisa aku bantu:\n🎮 Bikin game dengan logic solid (skor, level, combo, timer)\n🧠 Rancang sistem game seru\n⚙️ Debug mekanik game\nCoba: "bikin game tembak zombie ada level" atau "buat game reflex cepat"';
}

function getQuestionReply(q, ai) {
  const ql = q.toLowerCase();
  if (/nama.*kamu|siapa.*kamu|kamu.*siapa/.test(ql)) {
    if (ai === 'claude') return 'Aku Claude 🤖 — AI pembuat game yang fokus ke tampilan visual. Aku suka estetika, warna, animasi halus, dan referensi dari Pinterest. Sistem game aku bikin sederhana aja, yang penting enak dilihat! 🎨';
    return 'Aku Gemini ✨ — AI pembuat game yang fokus ke sistem & mekanik. Aku suka logic kompleks, skor, level, AI lawan. Tampilan sederhana pakai emoji, yang penting gameplay-nya seru! 🎮';
  }
  if (/token|yucon|limit|reset/.test(ql)) {
    return 'Token kamu bisa habis kalau terus-terusan generate. Tiap 1 jam reset penuh 1000 token. Atau scroll 1 menit = +10 Yucon, 100 Yucon = 10 token. Bisa juga reset instan pake 500 Yucon. Cek di halaman Toko 🪙';
  }
  if (/mode|berat|sedang|rendah/.test(ql)) {
    return 'Mode: 🟢 Rendah = hemat token (15) tapi hasil minimal. 🟡 Sedang = standar (50). 🔴 Berat = maksimal (100) tapi AI usaha banget. Pilih sesuai kebutuhan ya!';
  }
  if (/claude|gemini|beda/.test(ql)) {
    return 'Claude fokus tampilan visual + Pinterest, Gemini fokus sistem & mekanik game. Coba dua-duanya biar tahu bedanya! 😄';
  }
  return 'Pertanyaan menarik! 🤔 Aku belum punya jawaban spesifik soal itu, tapi kalau soal bikin game atau ide game, aku siap bantu. Coba tanya yang lebih spesifik atau langsung minta "bikin game ..." ya!';
}

function getGameReply(ai, mode, intent, cost) {
  const emoji = intent.subjectEmoji;
  const name = intent.subjectName;
  let reply = '';
  if (ai === 'claude') {
    reply = `Siap! 🎨 Aku bikinin game **${name} ${emoji}** dengan tampilan aesthetic — ada glow, particle, gradient keren${intent.pinterestBg ? ', plus background dari Pinterest' : ''}. `;
    if (mode === 'berat') reply += 'Mode berat aktif, aku bikin maksimal sampai detail visual terkecil! ';
    else if (mode === 'rendah') reply += 'Mode rendah: visual sederhana tapi tetap jalan. ';
    reply += `\n\n💰 Biaya: ${cost} token. Game muncul di bawah, cek & publish ya! 🚀`;
  } else {
    reply = `Oke! 🎮 Game **${name} ${emoji}** siap — sistem lengkap: skor, level naik, combo, timer, high score tersimpan! `;
    if (mode === 'berat') reply += 'Mode berat: logic game aku racik sedetail mungkin, ada level system & combo multiplier! ';
    else if (mode === 'rendah') reply += 'Mode rendah: logic basic tapi tetap seru. ';
    reply += `\n\n💰 Biaya: ${cost} token. Game ada di bawah — publish kalau udah cocok! 🚀`;
  }
  return reply;
}

function getGeneralReply(text, ai, mode) {
  const t = text.toLowerCase();
  if (/terima kasih|makasih|thanks/.test(t)) return 'Sama-sama! 😊 Senang bisa bantu. Kalau mau bikin game lagi, tinggal bilang ya!';
  if (/kamu.*bisa|bisa.*apa/.test(t)) return getHelpReply(ai);
  return `Hmm, menarik! 🤔 "${text.slice(0,60)}" — aku belum paham konteksnya. Coba langsung bilang "bikin game ..." atau tanya soal cara pakai GameScroll ya! Kalau mau ngobrol santai juga boleh 😄`;
}

/* ============ CHAT UI ============ */
function addChatMessage(role, content, id = null, gameHtml = null) {
  const list = document.getElementById('chatList');
  const msgId = id || ('m_' + Date.now() + Math.random());
  const div = document.createElement('div');
  div.className = 'chat-msg ' + role;
  div.id = msgId;
  const u = me();
  if (role === 'ai') {
    const prof = AIProfiles[currentAIModel];
    div.innerHTML = `<div class="chat-avatar">${prof.emoji}</div><div class="chat-bubble">${content}${gameHtml ? `<div class="chat-game-embed">${gameHtml}</div>` : ''}</div>`;
  } else {
    div.innerHTML = `<div class="chat-bubble">${escapeHtml(content)}</div><div class="chat-avatar"><img src="${ppDataURL(u.pp)}"></div>`;
  }
  list.appendChild(div);
  list.scrollTop = list.scrollHeight;
}
function removeChatMessage(id) { const el = document.getElementById(id); if (el) el.remove(); }
function escapeHtml(s) { return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
function renderChatHistory() {
  const list = document.getElementById('chatList');
  if (!list) return;
  list.innerHTML = '';
  // Welcome msg
  const prof = AIProfiles[currentAIModel];
  const welcome = document.createElement('div');
  welcome.className = 'chat-welcome';
  welcome.innerHTML = `${prof.emoji} Halo! Aku <b>${prof.name}</b>.<br><span style="font-size:12px;color:#888">${prof.personality}</span><br><br>Coba bilang "halo" atau "buatin game ..." ya!`;
  list.appendChild(welcome);
}
