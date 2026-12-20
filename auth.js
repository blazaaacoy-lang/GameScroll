
let isLoginMode = true;
let authBusy = false;

const authName = document.getElementById("authName");
const authEmail = document.getElementById("authEmail");
const authPass = document.getElementById("authPass");
const authBtn = document.getElementById("authBtn");
const authToggle = document.getElementById("authToggle");
const googleBtn = document.getElementById("googleBtn");

function ensureLocalUser(firebaseUser, preferredName = "") {
  let user = Object.values(DB.users).find(
    u => u.firebaseUid === firebaseUser.uid
  );

  // Pertahankan akun lokal yang sedang dipakai jika belum terhubung.
  if (!user && DB.session && DB.users[DB.session]) {
    const current = DB.users[DB.session];

    if (!current.firebaseUid) {
      user = current;
    }
  }

  // Cocokkan akun lama berdasarkan email.
  if (!user && firebaseUser.email) {
    user = Object.values(DB.users).find(
      u => u.email &&
      u.email.toLowerCase() === firebaseUser.email.toLowerCase()
    );
  }

  if (!user) {
    const name = preferredName ||
      (firebaseUser.displayName || `Pengguna${firebaseUser.uid.slice(-4)}`);

    user = {
      id: uid(),
      firebaseUid: firebaseUser.uid,
      email: firebaseUser.email || "",
      name,
      pass: "",
      pp: PP_POOL[Math.floor(Math.random() * PP_POOL.length)],
      bio: "",
      createdAt: Date.now()
    };

    DB.users[user.id] = user;
  }

  user.firebaseUid = firebaseUser.uid;

  if (firebaseUser.email) {
    user.email = firebaseUser.email;
  }

  if (firebaseUser.displayName && !preferredName) {
    user.name = firebaseUser.displayName;
  }

  DB.session = user.id;

  if (!DB.tokens[user.id]) DB.tokens[user.id] = 1000;
  if (!DB.follows[user.id]) DB.follows[user.id] = [];

  save();
  return user;
}

authToggle.onclick = () => {
  isLoginMode = !isLoginMode;

  authBtn.textContent = isLoginMode ? "Login" : "Daftar";
  authToggle.innerHTML = isLoginMode
    ? 'Belum punya akun? <span>Daftar</span>'
    : 'Sudah punya akun? <span>Login</span>';

  authName.style.display = isLoginMode ? "none" : "block";
};

authBtn.onclick = async () => {
  if (authBusy) return;

  const name = authName.value.trim();
  const email = authEmail.value.trim().toLowerCase();
  const pass = authPass.value;

  if (!email || !pass || (!isLoginMode && !name)) {
    return toast("Lengkapi data yang diperlukan!");
  }

  if (pass.length < 6) {
    return toast("Password minimal 6 karakter.");
  }

  authBusy = true;
  authBtn.disabled = true;
  authBtn.textContent = "Memproses...";

  try {
    let credential;

    if (isLoginMode) {
      credential = await firebaseAuth.signInWithEmailAndPassword(
        email,
        pass
      );
    } else {
      credential = await firebaseAuth.createUserWithEmailAndPassword(
        email,
        pass
      );
    }

    ensureLocalUser(credential.user, name);
    enterApp();

  } catch (error) {
    console.error(error);

    const messages = {
      "auth/email-already-in-use": "Email sudah terdaftar. Coba login.",
      "auth/invalid-email": "Format email tidak valid.",
      "auth/invalid-credential": "Email atau password salah.",
      "auth/user-not-found": "Akun tidak ditemukan.",
      "auth/network-request-failed": "Koneksi internet bermasalah.",
      "auth/too-many-requests": "Terlalu banyak percobaan. Coba lagi nanti."
    };

    toast(messages[error.code] || error.message || "Login gagal.");

  } finally {
    authBusy = false;
    authBtn.disabled = false;
    authBtn.textContent = isLoginMode ? "Login" : "Daftar";
  }
};

googleBtn.onclick = async () => {
  if (authBusy) return;

  authBusy = true;
  googleBtn.disabled = true;
  googleBtn.textContent = "Menghubungkan...";

  try {
    if (!firebaseAuth.currentUser) {
      await firebaseAuth.signInAnonymously();
    }

    const provider = new firebase.auth.GoogleAuthProvider();

    // Tautkan Google ke akun Firebase yang sedang aktif.
    await firebaseAuth.currentUser.linkWithRedirect(provider);

  } catch (error) {
    console.error(error);

    const messages = {
      "auth/credential-already-in-use":
        "Google ini sudah terhubung ke akun lain.",
      "auth/provider-already-linked":
        "Akun ini sudah terhubung ke Google.",
      "auth/popup-blocked":
        "Browser memblokir proses Google. Coba lagi."
    };

    toast(messages[error.code] || error.message || "Gagal menghubungkan Google.");

    authBusy = false;
    googleBtn.disabled = false;
    googleBtn.textContent = "🔗 Hubungkan Google";
  }
};

async function initAuth() {
  try {
    // Menyelesaikan proses Google setelah kembali dari halaman Google.
    const redirectResult = await firebaseAuth.getRedirectResult();

    if (redirectResult && redirectResult.user) {
      ensureLocalUser(redirectResult.user);
    }

    let firebaseUser = firebaseAuth.currentUser;

    // Buat akun anonim jika belum ada akun Firebase.
    if (!firebaseUser) {
      const credential = await firebaseAuth.signInAnonymously();
      firebaseUser = credential.user;
    }

    ensureLocalUser(firebaseUser);
    enterApp();

  } catch (error) {
    console.error("AUTH INIT ERROR:", error);
    toast("Gagal masuk otomatis: " + (error.message || "Coba muat ulang."));
    document.getElementById("authScreen").style.display = "flex";
  }
}

function enterApp() {
  const u = me();
  if (!u) return;

  document.getElementById("authScreen").style.display = "none";
  document.getElementById("main").style.display = "flex";

  document.getElementById("myPP").src = ppDataURL(u.pp);

  renderFeed();

  if (typeof startScrollRewardTimer === "function") {
    startScrollRewardTimer();
  }

  if (typeof updateEconomyHUD === "function") {
    updateEconomyHUD();
  }

  if (typeof refreshGeyuQuota === "function") {
    refreshGeyuQuota();
  }
}
