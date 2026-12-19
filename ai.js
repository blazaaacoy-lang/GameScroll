
/* =====================================
   GAMESCROLL AI CONTROLLER
   Free AI + Geyu AI
===================================== */

let selectedAI = "free";
let bgImageData = "";
let charImageData = "";
let lastGeneratedHtml = "";

const aiGet = id => document.getElementById(id);

function aiToast(message) {
  if (typeof toast === "function") toast(message);
}

function setAI(mode) {
  selectedAI = mode === "geyu" ? "geyu" : "free";

  document.querySelectorAll(".ai-chip").forEach(chip => {
    chip.classList.toggle(
      "active",
      chip.dataset.ai === selectedAI
    );
  });

  const label = aiGet("aiStatus");

  if (label) {
    label.textContent = selectedAI === "geyu"
      ? "Geyu AI powered by Gemini"
      : "Free AI - Local Generator";
  }

  refreshGeyuQuota();
}

async function getFirebaseToken() {
  if (!window.firebase || !firebase.auth) {
    throw new Error("Firebase belum siap.");
  }

  const user = firebase.auth().currentUser;

  if (!user) {
    throw new Error("Silakan login terlebih dahulu.");
  }

  return user.getIdToken();
}

async function refreshGeyuQuota() {
  const label = aiGet("geyuQuota");

  if (!label) return;

  try {
    const token = await getFirebaseToken();

    const response = await fetch("/api/quota", {
      method: "GET",
      headers: {
        Authorization: "Bearer " + token
      },
      cache: "no-store"
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Gagal membaca kuota.");
    }

    label.textContent =
      "Kuota Geyu: " + data.remaining + "/" + data.limit;

  } catch (error) {
    label.textContent = "Kuota Geyu: Login diperlukan";
  }
}

async function generateWithGeyu(prompt) {
  const token = await getFirebaseToken();

  const response = await fetch("/api/generate", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + token
    },
    body: JSON.stringify({ prompt })
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Geyu AI gagal membuat game.");
  }

  return data.html;
}

function previewGame(html) {
  lastGeneratedHtml = html;

  const preview = aiGet("aiPreview");

  if (!preview) {
    throw new Error("Preview tidak ditemukan.");
  }

  preview.innerHTML = "";

  const frame = document.createElement("iframe");

  frame.style.width = "100%";
  frame.style.height = "420px";
  frame.style.border = "0";
  frame.style.borderRadius = "14px";

  frame.setAttribute("sandbox", "allow-scripts");
  frame.setAttribute("title", "Preview Game");

  frame.srcdoc = html;

  preview.appendChild(frame);

  const publish = aiGet("publishBtn");

  if (publish) publish.disabled = false;
}

function readImage(file, callback) {
  if (!file) return;

  if (!file.type.startsWith("image/")) {
    return aiToast("File harus berupa gambar.");
  }

  if (file.size > 2 * 1024 * 1024) {
    return aiToast("Ukuran gambar maksimal 2 MB.");
  }

  const reader = new FileReader();

  reader.onload = () => {
    callback(reader.result);
    renderImagePreview();
  };

  reader.onerror = () => {
    aiToast("Gagal membaca gambar.");
  };

  reader.readAsDataURL(file);
}

function renderImagePreview() {
  const preview = aiGet("imgPreview");

  if (!preview) return;

  preview.innerHTML = "";

  if (bgImageData) {
    const img = document.createElement("img");
    img.src = bgImageData;
    img.alt = "Background";
    img.style.width = "90px";
    img.style.height = "70px";
    img.style.objectFit = "cover";
    preview.appendChild(img);
  }

  if (charImageData) {
    const img = document.createElement("img");
    img.src = charImageData;
    img.alt = "Karakter";
    img.style.width = "90px";
    img.style.height = "70px";
    img.style.objectFit = "cover";
    preview.appendChild(img);
  }
}

function generateGame() {
  const prompt = aiGet("promptInput")?.value.trim();
  const button = aiGet("generateBtn");

  if (!prompt) {
    return aiToast("Tulis deskripsi game terlebih dahulu.");
  }

  if (button) {
    button.disabled = true;
    button.textContent = "Membuat game...";
  }

  const task = async () => {
    try {
      let html;

      if (selectedAI === "free") {
        if (!window.FreeAI) {
          throw new Error("Free AI belum dimuat.");
        }

        const result = window.FreeAI.generate(prompt);
        html = result.html;
      } else {
        html = await generateWithGeyu(prompt);
      }

      previewGame(html);
      aiToast("Game berhasil dibuat!");

    } catch (error) {
      console.error("AI ERROR:", error);
      aiToast(error.message || "Gagal membuat game.");

    } finally {
      if (button) {
        button.disabled = false;
        button.textContent = "✨ Generate Game";
      }

      refreshGeyuQuota();
      if (typeof updateEconomyHUD === "function") {
        updateEconomyHUD();
      }
    }
  };

  task();
}

function publishGeneratedGame() {
  if (!lastGeneratedHtml) {
    return aiToast("Buat game terlebih dahulu.");
  }

  const user = typeof me === "function" ? me() : null;

  if (!user) {
    return aiToast("Login terlebih dahulu.");
  }

  if (!Array.isArray(DB.games)) {
    DB.games = [];
  }

  const title = aiGet("pubTitle")?.value.trim() || "Game Baru";
  const bio = aiGet("pubBio")?.value.trim() || "";
  const thumb = aiGet("pubThumb")?.value.trim() || "🎮";

  const game = {
    id: typeof uid === "function"
      ? uid()
      : "game_" + Date.now(),

    creatorId: user.id,
    title,
    bio,
    thumb,
    html: lastGeneratedHtml,
    type: selectedAI,
    likes: [],
    favs: [],
    createdAt: Date.now()
  };

  DB.games.push(game);
  save();

  lastGeneratedHtml = "";

  if (aiGet("aiPreview")) {
    aiGet("aiPreview").textContent =
      "Hasil game akan muncul di sini...";
  }

  ["pubTitle", "pubBio", "pubThumb", "promptInput"].forEach(id => {
    if (aiGet(id)) aiGet(id).value = "";
  });

  bgImageData = "";
  charImageData = "";

  if (aiGet("bgFile")) aiGet("bgFile").value = "";
  if (aiGet("charFile")) aiGet("charFile").value = "";

  renderImagePreview();

  if (typeof renderFeed === "function") {
    renderFeed();
  }

  if (typeof closeAllPages === "function") {
    closeAllPages();
  }

  aiToast("Game berhasil diterbitkan!");
}

function clearAIDraft() {
  lastGeneratedHtml = "";
  bgImageData = "";
  charImageData = "";

  ["promptInput", "pubTitle", "pubBio", "pubThumb"].forEach(id => {
    if (aiGet(id)) aiGet(id).value = "";
  });

  if (aiGet("bgFile")) aiGet("bgFile").value = "";
  if (aiGet("charFile")) aiGet("charFile").value = "";

  if (aiGet("aiPreview")) {
    aiGet("aiPreview").textContent =
      "Hasil game akan muncul di sini...";
  }

  renderImagePreview();

  aiToast("Draft berhasil dibersihkan.");
}

aiGet("generateBtn")?.addEventListener("click", generateGame);
aiGet("publishBtn")?.addEventListener("click", publishGeneratedGame);
aiGet("clearDataBtn")?.addEventListener("click", clearAIDraft);

aiGet("bgFile")?.addEventListener("change", event => {
  readImage(event.target.files[0], data => {
    bgImageData = data;
  });
});

aiGet("charFile")?.addEventListener("change", event => {
  readImage(event.target.files[0], data => {
    charImageData = data;
  });
});

document.querySelectorAll(".ai-chip").forEach(chip => {
  chip.addEventListener("click", () => {
    setAI(chip.dataset.ai);
  });
});

window.setAI = setAI;
window.generateGame = generateGame;
window.refreshGeyuQuota = refreshGeyuQuota;
window.publishGeneratedGame = publishGeneratedGame;
window.clearAIDraft = clearAIDraft;

setAI("free");
