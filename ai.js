
/* =====================================
   GAMESCROLL AI CONTROLLER
   Free AI + Geyu Gemini AI
===================================== */

let selectedAI = "free";
let bgImageData = "";
let charImageData = "";
let lastGeneratedHtml = "";

function getElement(id) {
  return document.getElementById(id);
}

function setAI(mode) {
  selectedAI = mode === "geyu" ? "geyu" : "free";

  document.querySelectorAll(".ai-chip").forEach(chip => {
    const active = chip.dataset.ai === selectedAI;
    chip.classList.toggle("active", active);
  });

  const label = getElement("aiStatus");

  if (label) {
    label.textContent = selectedAI === "geyu"
      ? "Geyu has been strengthened by Gemini"
      : "Free AI - Local Generator";
  }

  refreshGeyuQuota();
}

document.querySelectorAll(".ai-chip").forEach(chip => {
  chip.addEventListener("click", () => {
    setAI(chip.dataset.ai);
  });
});

async function getFirebaseToken() {
  const user = window.firebase?.auth?.().currentUser;

  if (!user) {
    throw new Error("Silakan login terlebih dahulu.");
  }

  return user.getIdToken();
}

async function refreshGeyuQuota() {
  const quotaLabel = getElement("geyuQuota");

  if (!quotaLabel) return;

  try {
    const token = await getFirebaseToken();

    const response = await fetch("/api/quota", {
      headers: {
        Authorization: "Bearer " + token
      }
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Gagal membaca kuota.");
    }

    quotaLabel.textContent =
      "Kuota Geyu: " + data.remaining + "/5";

  } catch (error) {
    quotaLabel.textContent = "Kuota Geyu: Login diperlukan";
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

  const preview = getElement("aiPreview");

  if (!preview) {
    throw new Error("Elemen preview aiPreview tidak ditemukan.");
  }

  preview.innerHTML = "";

  const frame = document.createElement("iframe");

  frame.style.width = "100%";
  frame.style.height = "420px";
  frame.style.border = "0";
  frame.style.borderRadius = "14px";
  frame.setAttribute("sandbox", "allow-scripts");
  frame.srcdoc = html;

  preview.appendChild(frame);

  const publish = getElement("publishBtn");
  if (publish) publish.disabled = false;
}

async function generateGame() {
  const promptInput = getElement("promptInput");
  const button = getElement("generateBtn");

  const prompt = promptInput?.value.trim();

  if (!prompt) {
    return toast("Tulis deskripsi game terlebih dahulu.");
  }

  if (button) {
    button.disabled = true;
    button.textContent = "Membuat game...";
  }

  try {
    let html;

    if (selectedAI === "free") {
      const result = window.FreeAI.generate(prompt);
      html = result.html;
    } else {
      html = await generateWithGeyu(prompt);
    }

    previewGame(html);

    toast("Game berhasil dibuat!");

    await refreshGeyuQuota();

  } catch (error) {
    console.error(error);

    toast(
      error.message ||
      "Geyu AI sedang sibuk. Silakan tunggu hingga layanan tersedia kembali atau gunakan Free AI."
    );

  } finally {
    if (button) {
      button.disabled = false;
      button.textContent = "Generate Game";
    }
  }
}

const generateButton = getElement("generateBtn");

if (generateButton) {
  generateButton.addEventListener("click", generateGame);
}

function publishGeneratedGame() {
  if (!lastGeneratedHtml) {
    return toast("Buat game terlebih dahulu.");
  }

  const user = typeof me === "function" ? me() : null;

  if (!user) {
    return toast("Login terlebih dahulu.");
  }

  const title = getElement("pubTitle")?.value.trim()
    || "Game Baru";

  const bio = getElement("pubBio")?.value.trim() || "";

  const game = {
    id: typeof uid === "function"
      ? uid()
      : "game_" + Date.now(),

    creatorId: user.id,
    title,
    bio,
    thumb: "",
    html: lastGeneratedHtml,
    type: selectedAI,
    likes: [],
    favs: [],
    createdAt: Date.now()
  };

  DB.games.push(game);
  save();

  lastGeneratedHtml = "";

  if (getElement("aiPreview")) {
    getElement("aiPreview").innerHTML = "";
  }

  if (getElement("pubTitle")) {
    getElement("pubTitle").value = "";
  }

  if (getElement("pubBio")) {
    getElement("pubBio").value = "";
  }

  if (typeof renderFeed === "function") {
    renderFeed();
  }

  if (typeof closeAllPages === "function") {
    closeAllPages();
  }

  toast("Game berhasil diterbitkan!");
}

const publishButton = getElement("publishBtn");

if (publishButton) {
  publishButton.addEventListener("click", publishGeneratedGame);
}

window.setAI = setAI;
window.generateGame = generateGame;
window.refreshGeyuQuota = refreshGeyuQuota;
window.publishGeneratedGame = publishGeneratedGame;

setAI("free");
