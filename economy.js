
/* =====================================
   GAMESCROLL ECONOMY
   JATAH + YUCON
===================================== */

const ECONOMY = {
  STARTING_JATAH: 5,
  YUCON_PER_MINUTE: 10,
  YUCON_PER_JATAH: 500
};

function ensureEconomy() {
  const user = me();
  if (!user) return;

  if (DB.yucon[user.id] === undefined) {
    DB.yucon[user.id] = 0;
  }

  // Jatah awal diberikan satu kali saat data akun belum ada.
  if (DB.jatah[user.id] === undefined) {
    DB.jatah[user.id] = ECONOMY.STARTING_JATAH;
  }

  if (!DB.scrollTimer[user.id]) {
    DB.scrollTimer[user.id] = {
      lastTick: Date.now(),
      totalMinutes: 0
    };
  }

  save();
}

function getYucon() {
  if (!me()) return 0;
  ensureEconomy();
  return DB.yucon[me().id] || 0;
}

function getJatah() {
  if (!me()) return 0;
  ensureEconomy();
  return Number(DB.jatah[me().id]) || 0;
}

function addYucon(amount) {
  if (!me()) return;

  ensureEconomy();

  DB.yucon[me().id] = Math.max(
    0,
    (DB.yucon[me().id] || 0) + amount
  );

  save();
  updateEconomyHUD();
}

function spendJatah(amount) {
  if (!me()) return false;

  ensureEconomy();

  const current = getJatah();

  if (current < amount) return false;

  DB.jatah[me().id] = Math.round(
    (current - amount) * 2
  ) / 2;

  save();
  updateEconomyHUD();

  return true;
}

function refundJatah(amount) {
  if (!me()) return;

  ensureEconomy();

  DB.jatah[me().id] = Math.round(
    (getJatah() + amount) * 2
  ) / 2;

  save();
  updateEconomyHUD();
}

function exchangeYucon() {
  if (!me()) {
    return { ok: false, msg: "Login terlebih dahulu." };
  }

  ensureEconomy();

  if (getYucon() < ECONOMY.YUCON_PER_JATAH) {
    return {
      ok: false,
      msg: "Butuh 500 Yucon untuk mendapatkan 1 jatah."
    };
  }

  DB.yucon[me().id] -= ECONOMY.YUCON_PER_JATAH;
  DB.jatah[me().id] = getJatah() + 1;

  save();
  updateEconomyHUD();

  return {
    ok: true,
    msg: "Berhasil menukar 500 Yucon menjadi 1 jatah!"
  };
}

function startScrollRewardTimer() {
  if (window.scrollRewardInterval) {
    clearInterval(window.scrollRewardInterval);
  }

  if (!me()) return;

  ensureEconomy();

  const userId = me().id;

  window.scrollRewardInterval = setInterval(() => {
    const user = me();

    if (!user || user.id !== userId) {
      clearInterval(window.scrollRewardInterval);
      return;
    }

    const state = DB.scrollTimer[userId];
    const now = Date.now();

    const elapsed = (now - state.lastTick) / 60000;

    if (elapsed >= 1) {
      const minutes = Math.floor(elapsed);
      const reward = minutes * ECONOMY.YUCON_PER_MINUTE;

      state.lastTick += minutes * 60000;
      state.totalMinutes += minutes;

      addYucon(reward);
      save();

      toast("+" + reward + " Yucon dari aktivitas scroll!");
    }
  }, 10000);
}

function updateEconomyHUD() {
  const user = me();

  const yuconElement = document.getElementById("yuconHUD");
  const tokenElement = document.getElementById("tokenNum");

  if (!user) {
    if (yuconElement) yuconElement.textContent = "0";
    if (tokenElement) tokenElement.textContent = "0";
    return;
  }

  ensureEconomy();

  if (yuconElement) {
    yuconElement.textContent = getYucon().toLocaleString();
  }

  if (tokenElement) {
    tokenElement.textContent = getJatah().toLocaleString("id-ID");
  }

  const label = document.querySelector(".t-left");

  if (label && tokenElement) {
    label.innerHTML = '⚡ Jatah: <span class="t-num" id="tokenNum">' +
      getJatah().toLocaleString("id-ID") +
      "</span>";
  }
}

window.Economy = {
  getYucon,
  getJatah,
  addYucon,
  spendJatah,
  refundJatah,
  exchangeYucon,
  startScrollRewardTimer,
  updateEconomyHUD,
  ensureEconomy,
  ECONOMY
};

window.getJatah = getJatah;
window.spendJatah = spendJatah;
window.refundJatah = refundJatah;
window.exchangeYucon = exchangeYucon;
window.updateEconomyHUD = updateEconomyHUD;
// =====================================
// YUCON SHOP
// =====================================

function renderShop() {
  const shop = document.getElementById("shopBody");
  if (!shop) return;

  if (!me()) {
    shop.innerHTML = "<p>Login terlebih dahulu.</p>";
    return;
  }

  shop.innerHTML = `
    <div style="padding:16px">
      <h2>💰 Yucon Shop</h2>

      <div style="padding:15px;background:#222;border-radius:12px;margin:12px 0">
        <h3>Saldo Yucon</h3>
        <h2 id="shopYucon">${getYucon().toLocaleString("id-ID")}</h2>
      </div>

      <div style="padding:15px;background:#222;border-radius:12px">
        <h3>⚡ Tukar Yucon</h3>
        <p>500 Yucon = 1 Jatah</p>
        <p>Jatah sekarang: <b id="shopJatah">${getJatah()}</b></p>

        <button
          onclick="exchangeYuconFromShop()"
          style="width:100%;padding:12px;border:0;border-radius:8px;cursor:pointer">
          Tukar 500 Yucon
        </button>
      </div>
    </div>
  `;
}

function exchangeYuconFromShop() {
  const result = exchangeYucon();

  toast(result.msg);
  renderShop();
  updateEconomyHUD();
}

window.renderShop = renderShop;
window.exchangeYuconFromShop = exchangeYuconFromShop;
