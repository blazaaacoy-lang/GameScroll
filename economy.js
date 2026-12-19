/* ================= EKONOMI: YUCON + TOKEN ================= */
/*
  Aturan:
  - Scroll 1 menit = +10 Yucon (otomatis via timer saat di feed)
  - 100 Yucon = 10 token
  - Limit token habis -> reset tiap 1 jam
  - Reset penuh: 1000 token tiap 1 jam
  - Bisa "beli waktu" reset: 4 jam = 4000 token (instant)
  - Mode berat = 100 token/respon, sedang = 50, rendah = 15
  - Respon sulit (generate game) = 2x biaya; respon ringan (sapaan) = 0.3x
*/

const ECONOMY = {
  YUCON_PER_MINUTE: 10,
  YUCON_PER_10_TOKEN: 100,       // 100 Yucon = 10 token
  RESET_INTERVAL_MS: 60 * 60 * 1000, // 1 jam
  MAX_TOKEN: 1000,               // reset penuh = 1000
  MODE_COST: { berat: 100, sedang: 50, rendah: 15 },
};

function ensureEconomy() {
  const u = me(); if (!u) return;
  // Yucon
  if (DB.yucon[u.id] === undefined) DB.yucon[u.id] = 0;
  // Token pool + last reset
  if (!DB.tokenState[u.id]) {
    DB.tokenState[u.id] = {
      pool: 1000,
      lastReset: Date.now(),
      limitReached: false,
    };
  }
  // Timer scroll
  if (!DB.scrollTimer[u.id]) DB.scrollTimer[u.id] = { lastTick: Date.now(), totalMinutes: 0 };
  save();
}

function getYucon() { ensureEconomy(); return DB.yucon[me().id] || 0; }
function addYucon(n) { ensureEconomy(); DB.yucon[me().id] = (DB.yucon[me().id] || 0) + n; save(); updateEconomyHUD(); }

function getTokenState() {
  ensureEconomy();
  const s = DB.tokenState[me().id];
  // Cek auto-reset 1 jam
  if (Date.now() - s.lastReset >= ECONOMY.RESET_INTERVAL_MS) {
    s.pool = ECONOMY.MAX_TOKEN;
    s.lastReset = Date.now();
    s.limitReached = false;
    save();
  }
  return s;
}

function timeUntilReset() {
  const s = getTokenState();
  const remaining = ECONOMY.RESET_INTERVAL_MS - (Date.now() - s.lastReset);
  return Math.max(0, remaining);
}

function formatTime(ms) {
  const total = Math.ceil(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}j ${m}m ${s}d`;
  if (m > 0) return `${m}m ${s}d`;
  return `${s}d`;
}

/* Hitung biaya token berdasarkan mode + kesulitan */
function calcTokenCost(mode, difficulty = 'normal') {
  const base = ECONOMY.MODE_COST[mode] || 50;
  if (difficulty === 'heavy') return Math.round(base * 2);
  if (difficulty === 'light') return Math.round(base * 0.3);
  return base;
}

function canAfford(cost) {
  const s = getTokenState();
  return s.pool >= cost;
}

function spendTokens(cost) {
  const s = getTokenState();
  if (s.pool < cost) return false;
  s.pool -= cost;
  if (s.pool <= 0) { s.limitReached = true; }
  save();
  updateEconomyHUD();
  return true;
}

function buyTokensWithYucon(amount10Token) {
  const cost = amount10Token * (ECONOMY.YUCON_PER_10_TOKEN / 10);
  if (getYucon() < cost) return { ok: false, msg: 'Yucon kurang!' };
  addYucon(-cost);
  const s = getTokenState();
  s.pool = Math.min(s.pool + amount10Token, ECONOMY.MAX_TOKEN * 2);
  s.limitReached = false;
  save();
  updateEconomyHUD();
  return { ok: true, msg: `+${amount10Token} token berhasil dibeli!` };
}

/* Instant reset pake Yucon (skip 1 jam) */
function instantFullReset(costYucon = 500) {
  if (getYucon() < costYucon) return { ok: false, msg: `Butuh ${costYucon} Yucon!` };
  addYucon(-costYucon);
  const s = getTokenState();
  s.pool = ECONOMY.MAX_TOKEN;
  s.lastReset = Date.now();
  s.limitReached = false;
  save();
  updateEconomyHUD();
  return { ok: true, msg: `Token direset penuh! (${ECONOMY.MAX_TOKEN})` };
}

/* ============ SCROLL REWARD TIMER ============ */
let scrollRewardInterval = null;
function startScrollRewardTimer() {
  if (scrollRewardInterval) clearInterval(scrollRewardInterval);
  ensureEconomy();
  const uid = me().id;
  // tick tiap 10 detik, tapi kasih reward per menit penuh yang aktif
  scrollRewardInterval = setInterval(() => {
    if (!me()) return;
    const st = DB.scrollTimer[uid];
    const now = Date.now();
    const elapsedMin = (now - st.lastTick) / 60000;
    if (elapsedMin >= 1) {
      const menit = Math.floor(elapsedMin);
      const reward = menit * ECONOMY.YUCON_PER_MINUTE;
      st.lastTick += menit * 60000;
      st.totalMinutes += menit;
      addYucon(reward);
      save();
      toast(`+${reward} Yucon (scroll ${menit} menit) 💰`);
    }
  }, 10000);
}

/* ============ HUD ============ */
function updateEconomyHUD() {
  ensureEconomy();
  const y = document.getElementById('yuc onHUD');
  const yEl = document.getElementById('yuc onHUD') || document.getElementById('yuconHUD');
  const y2 = document.getElementById('yuconHUD');
  if (y2) y2.textContent = getYucon().toLocaleString();
  const s = getTokenState();
  const tEl = document.getElementById('tokenNum');
  if (tEl) {
    tEl.textContent = s.pool;
    tEl.classList.toggle('low', s.pool < 50);
  }
  const rEl = document.getElementById('tokenResetTime');
  if (rEl) rEl.textContent = formatTime(timeUntilReset());
}

/* Untuk API yang mungkin dipanggil dari file lain */
window.Economy = {
  getYucon, addYucon, getTokenState, calcTokenCost,
  canAfford, spendTokens, buyTokensWithYucon, instantFullReset,
  timeUntilReset, formatTime, startScrollRewardTimer, updateEconomyHUD,
  ensureEconomy, ECONOMY
};
