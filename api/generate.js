
const admin = require("firebase-admin");

const STARTING_JATAH = 5;

function getAdmin() {
  if (admin.apps.length) return admin;

  const serviceAccount = JSON.parse(
    process.env.FIREBASE_SERVICE_ACCOUNT_JSON
  );

  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    databaseURL: process.env.FIREBASE_DATABASE_URL
  });

  return admin;
}

function send(res, status, data) {
  return res.status(status).json(data);
}

async function verifyUser(req) {
  const authorization = req.headers.authorization || "";
  const token = authorization.startsWith("Bearer ")
    ? authorization.slice(7)
    : "";

  if (!token) throw new Error("LOGIN_REQUIRED");

  return getAdmin().auth().verifyIdToken(token);
}

function getCost(mode) {
  const costs = {
    berat: 2,
    sedang: 1,
    rendah: 0.5
  };

  return costs[mode] ?? null;
}

async function reserveJatah(uid, cost) {
  const ref = getAdmin()
    .database()
    .ref(`gamescroll/economy/${uid}/jatah`);

  const result = await ref.transaction(current => {
    const balance = current === null
      ? STARTING_JATAH
      : Number(current) || 0;

    if (balance < cost) return;

    return Math.round((balance - cost) * 2) / 2;
  });

  if (!result.committed) {
    const balance = result.snapshot.val() === null
  ? STARTING_JATAH
  : Number(result.snapshot.val()) || 0;

    if (balance < cost) {
      throw new Error("JATAH_NOT_ENOUGH");
    }

    throw new Error("JATAH_TRANSACTION_FAILED");
  }

  return {
    ref,
    cost,
    remaining: Number(result.snapshot.val()) || 0
  };
}

async function refundJatah(reservation) {
  await reservation.ref.transaction(current => {
    const balance = current === null
      ? STARTING_JATAH
      : Number(current) || 0;

    return Math.round((balance + reservation.cost) * 2) / 2;
  });
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return send(res, 405, { error: "Method not allowed" });
  }

  if (
    !process.env.FIREBASE_SERVICE_ACCOUNT_JSON ||
    !process.env.FIREBASE_DATABASE_URL ||
    !process.env.GEMINI_API_KEY
  ) {
    return send(res, 500, {
      error: "Konfigurasi Firebase atau Gemini belum lengkap."
    });
  }

  let reservation = null;

  try {
    const user = await verifyUser(req);
    const prompt = String(req.body?.prompt || "").trim();
    const mode = String(req.body?.mode || "sedang").toLowerCase();
    const cost = getCost(mode);

    if (!prompt) {
      return send(res, 400, { error: "Prompt game masih kosong." });
    }

    if (prompt.length > 2500) {
      return send(res, 400, {
        error: "Prompt maksimal 2500 karakter."
      });
    }

    if (cost === null) {
      return send(res, 400, { error: "Mode Geyu tidak valid." });
    }

    reservation = await reserveJatah(user.uid, cost);

    const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{
              text:
                "You are Geyu AI, a game generator for GameScroll. " +
                "Generate one complete, playable, self-contained HTML game. " +
                "Return HTML only, without Markdown fences or explanations. " +
                "Include CSS and JavaScript inside the HTML. " +
                "Make it mobile-friendly, responsive, and playable with touch controls. " +
                "Do not include external scripts, tracking, or network requests."
            }]
          },
          contents: [{
            role: "user",
            parts: [{
              text: "Buat game berdasarkan permintaan ini:\n" + prompt
            }]
          }],
          generationConfig: {
            temperature: 0.8,
            maxOutputTokens: 8192
          }
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data?.error?.message || "Gemini gagal menghasilkan game."
      );
    }

    let html = data?.candidates?.[0]?.content?.parts
      ?.map(part => part.text || "")
      .join("")
      .trim();

    if (!html) {
      throw new Error("Gemini tidak mengembalikan kode game.");
    }

    html = html
      .replace(/^```html\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();

    if (!/<html[\s>]|<!doctype html/i.test(html)) {
      throw new Error("Hasil Gemini bukan dokumen HTML lengkap.");
    }

    return send(res, 200, {
      success: true,
      html,
      jatah: reservation.remaining,
      cost
    });

  } catch (error) {
    if (reservation) {
      try {
        await refundJatah(reservation);
      } catch (refundError) {
        console.error("JATAH_REFUND_ERROR:", refundError.message);
      }
    }

    if (error.message === "LOGIN_REQUIRED") {
      return send(res, 401, {
        error: "Silakan login terlebih dahulu."
      });
    }

    if (error.message === "JATAH_NOT_ENOUGH") {
      return send(res, 402, {
        error: "Jatah tidak cukup untuk mode yang dipilih."
      });
    }

    console.error("GEYU_GENERATE_ERROR:", error.message);

    return send(res, 502, {
      error: "Geyu AI gagal membuat game. Jika Jatah sempat terpotong, sistem akan mengembalikannya."
    });
  }
};
