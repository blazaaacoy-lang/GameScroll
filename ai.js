
/* =====================================
   GAMESCROLL AI CONTROLLER
===================================== */

let selectedAI = "free";
let selectedGeyuMode = "sedang";
let lastGeneratedHtml = "";

const aiGet = id => document.getElementById(id);

function aiMessage(message) {
  if (typeof toast === "function") toast(message);
}

function buildModeSelector() {
  const selector = document.querySelector(".ai-selector");

  if (!selector || aiGet("geyuModeSelector")) return;

  const wrapper = document.createElement("div");
  wrapper.id = "geyuModeSelector";
  wrapper.style.display = "none";
  wrapper.style.gap = "8px";
  wrapper.style.flexWrap = "wrap";
  wrapper.style.margin = "12px 0";

  const modes = [
    ["berat", "🔥 Berat · 2 Jatah"],
    ["sedang", "⚡ Sedang · 1 Jatah"],
    ["rendah", "🌱 Rendah · 0,5 Jatah"]
  ];

  modes.forEach(([mode, label]) => {
    const button = document.createElement("button");

    button.type = "button";
    button.textContent = label;
    button.dataset.mode = mode;
    button.className = "ai-mode-btn";

    button.addEventListener("click", () => {
      selectedGeyuMode = mode;
      updateModeButtons();
    });

    wrapper.appendChild(button);
  });

  selector.after(wrapper);
  updateModeButtons();
}

function updateModeButtons() {
  document.querySelectorAll(".ai-mode-btn").forEach(button => {
    const active = button.dataset.mode === selectedGeyuMode;

    button.classList.toggle("active", active);
    button.style.opacity = active ? "1" : "0.65";
  });
}

function setAI(mode) {
  selectedAI = mode === "geyu" ? "geyu" : "free";

  document.querySelectorAll(".ai-chip").forEach(chip => {
    chip.classList.toggle(
      "active",
      chip.dataset.ai === selectedAI
    );
  });

  const status = aiGet("aiStatus");
  const modeSelector = aiGet("geyuModeSelector");

  if (status) {
    status.textContent = selectedAI === "geyu"
      ? "Geyu AI powered by Gemini"
      : "Free AI - Gratis";
  }

  if (modeSelector) {
    modeSelector.style.display =
      selectedAI === "geyu" ? "flex" : "none";
  }

  updateEconomyHUD();
}

function buildPrompt(prompt) {
  if (selectedAI !== "geyu") return prompt;

  const mode = window.AIModes[selectedGeyuMode];

  return [
    mode.instruction,
    "",
    "Permintaan pengguna:",
    prompt,
    "",
    "Ketentuan teknis:",
    "- Berikan HTML lengkap.",
    "- Sertakan CSS dan JavaScript.",
    "- Pastikan bisa dimainkan di HP.",
    "- Buat kontrol sentuh.",
    "- Jangan mengarang fitur yang tidak berfungsi.",
    "- Jangan memakai script eksternal yang tidak diperlukan."
  ].join("\n");
}

async function getFirebaseToken() {
  const auth = firebase.auth();

  // Tunggu Firebase memulihkan sesi login.
  let user = auth.currentUser;

  if (!user) {
    user = await new Promise((resolve, reject) => {
      let unsubscribe = null;

      const timeout = setTimeout(() => {
        if (unsubscribe) unsubscribe();
        reject(new Error(
          "Sesi login Firebase belum tersedia. Coba login ulang."
        ));
      }, 10000);

      unsubscribe = auth.onAuthStateChanged(
        firebaseUser => {
          clearTimeout(timeout);
          if (unsubscribe) unsubscribe();
          resolve(firebaseUser);
        },
        error => {
          clearTimeout(timeout);
          if (unsubscribe) unsubscribe();
          reject(error);
        }
      );
    });
  }

  if (!user) {
    throw new Error("Silakan login ulang terlebih dahulu.");
  }

  return await user.getIdToken();
}

async function generateWithGeyu(prompt) {
  const token = await getFirebaseToken();

  const response = await fetch("/api/generate", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": "Bearer " + token
    },
    body: JSON.stringify({
      prompt: buildPrompt(prompt),
      mode: selectedGeyuMode
    })
  });

  let data;

  try {
    data = await response.json();
  } catch {
    throw new Error(
      "Server Geyu mengirim respons yang tidak valid."
    );
  }

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error(
        "Sesi login Firebase tidak valid. Coba login ulang."
      );
    }

    if (response.status === 429) {
      throw new Error(
        data.error || "Permintaan Geyu sedang dibatasi."
      );
    }

    throw new Error(
      data.error || "Geyu gagal membuat game."
    );
  }

  if (!data.html || typeof data.html !== "string") {
    throw new Error(
      "Geyu tidak memberikan kode HTML game."
    );
  }

  return data.html;
}
function previewGame(html) {
  lastGeneratedHtml = html;

  const preview = aiGet("aiPreview");
  preview.innerHTML = "";

  const frame = document.createElement("iframe");

  frame.style.width = "100%";
  frame.style.height = "420px";
  frame.style.border = "0";
  frame.style.borderRadius = "14px";
  frame.setAttribute("sandbox", "allow-scripts");
  frame.srcdoc = html;

  preview.appendChild(frame);
}

async function generateGame() {
  const prompt = aiGet("promptInput")?.value.trim();
  const button = aiGet("generateBtn");

  if (!prompt) {
    return aiMessage("Tulis deskripsi game terlebih dahulu.");
  }

  if (selectedAI === "free") {
    try {
      const result = window.FreeAI.generate(prompt);
      previewGame(result.html);
      aiMessage("Free AI berhasil membuat game!");
    } catch (error) {
      aiMessage(error.message);
    }

    return;
  }

  const cost = window.AIModes[selectedGeyuMode].cost;

  if (getJatah() < cost) {
    return aiMessage(
      "Jatah tidak cukup! Kumpulkan Yucon atau tukar 500 Yucon menjadi 1 jatah."
    );
  }

  if (button) {
    button.disabled = true;
    button.textContent = "Geyu sedang membuat game...";
  }

  // Potong jatah sementara. Jika generate gagal, kembalikan.
  const paid = spendJatah(cost);

  if (!paid) {
    if (button) button.disabled = false;
    return aiMessage("Jatah tidak cukup.");
  }

  try {
    const html = await generateWithGeyu(prompt);

    previewGame(html);

    aiMessage(
      "Game berhasil dibuat! Jatah terpakai: " + cost
    );

  } catch (error) {
    refundJatah(cost);

    console.error(error);
    aiMessage(error.message || "Geyu AI gagal membuat game.");

  } finally {
    if (button) {
      button.disabled = false;
      button.textContent = "✨ Generate Game";
    }

    updateEconomyHUD();
  }
}

function publishGeneratedGame() {
  if (!lastGeneratedHtml) {
    return aiMessage("Buat game terlebih dahulu.");
  }

  const user = me();

  if (!user) {
    return aiMessage("Login terlebih dahulu.");
  }

  const game = {
    id: uid(),
    creatorId: user.id,
    title: aiGet("pubTitle")?.value.trim() || "Game Baru",
    bio: aiGet("pubBio")?.value.trim() || "",
    thumb: aiGet("pubThumb")?.value.trim() || "🎮",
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

  ["promptInput", "pubTitle", "pubBio", "pubThumb"].forEach(id => {
    if (aiGet(id)) aiGet(id).value = "";
  });

  renderFeed();
  closeAllPages();

  aiMessage("Game berhasil diterbitkan!");
}

function clearAIDraft() {
  lastGeneratedHtml = "";

  ["promptInput", "pubTitle", "pubBio", "pubThumb"].forEach(id => {
    if (aiGet(id)) aiGet(id).value = "";
  });

  if (aiGet("aiPreview")) {
    aiGet("aiPreview").textContent =
      "Hasil game akan muncul di sini...";
  }

  aiMessage("Draft dibersihkan.");
}

aiGet("generateBtn")?.addEventListener("click", generateGame);
aiGet("publishBtn")?.addEventListener("click", publishGeneratedGame);
aiGet("clearDataBtn")?.addEventListener("click", clearAIDraft);

document.querySelectorAll(".ai-chip").forEach(chip => {
  chip.addEventListener("click", () => setAI(chip.dataset.ai));
});

buildModeSelector();
setAI("free");

window.setAI = setAI;
window.generateGame = generateGame;
window.publishGeneratedGame = publishGeneratedGame;
window.clearAIDraft = clearAIDraft;
