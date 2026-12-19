
let isLoginMode = true;
let authBusy = false;

const authName = document.getElementById("authName");
const authEmail = document.getElementById("authEmail");
const authPass = document.getElementById("authPass");
const authBtn = document.getElementById("authBtn");
const authToggle = document.getElementById("authToggle");

authToggle.onclick = () => {
  isLoginMode = !isLoginMode;

  authBtn.textContent = isLoginMode ? "Login" : "Daftar";
  authToggle.innerHTML = isLoginMode
    ? 'Belum punya akun? <span>Daftar</span>'
    : 'Sudah punya akun? <span>Login</span>';

  authEmail.style.display = "block";
};

authBtn.onclick = async () => {
  if (authBusy) return;

  const name = authName.value.trim();
  const email = authEmail.value.trim().toLowerCase();
  const pass = authPass.value;

  if (!name || !email || !pass) {
    return toast("Isi nama, email, dan password!");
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

    const firebaseUser = credential.user;
    const firebaseUid = firebaseUser.uid;

    let user = Object.values(DB.users).find(
      u => u.firebaseUid === firebaseUid
    );

    if (!user) {
      const oldUser = Object.values(DB.users).find(
        u => u.name.toLowerCase() === name.toLowerCase()
      );

      if (oldUser) {
        if (!isLoginMode && oldUser.pass !== pass) {
          throw new Error(
            "Nama ini sudah dipakai akun lokal dengan password berbeda."
          );
        }

        user = oldUser;
        user.firebaseUid = firebaseUid;
        user.email = email;
      } else {
        user = {
          id: uid(),
          firebaseUid,
          email,
          name,
          pass: "",
          pp: PP_POOL[Math.floor(Math.random() * PP_POOL.length)],
          bio: "",
          createdAt: Date.now()
        };

        DB.users[user.id] = user;
      }
    }

    user.firebaseUid = firebaseUid;
    user.email = email;

    DB.session = user.id;

    if (!DB.tokens[user.id]) DB.tokens[user.id] = 1000;
    if (!DB.follows[user.id]) DB.follows[user.id] = [];

    save();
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
