
const admin = require("firebase-admin");

const LIMIT = 5;
const TIMEZONE = "Asia/Jakarta";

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

function getTodayWIB() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(new Date());

  const values = {};

  for (const part of parts) {
    values[part.type] = part.value;
  }

  return `${values.year}-${values.month}-${values.day}`;
}

async function verifyUser(req) {
  const authorization = req.headers.authorization || "";

  const token = authorization.startsWith("Bearer ")
    ? authorization.slice(7)
    : "";

  if (!token) {
    throw new Error("LOGIN_REQUIRED");
  }

  const firebase = getAdmin();

  return firebase.auth().verifyIdToken(token);
}

async function reserveQuota(uid) {
  const db = getAdmin().database();

  const ref = db.ref(`gamescroll/quotas/${uid}`);
  const today = getTodayWIB();

  const result = await ref.transaction(current => {
    if (!current || current.day !== today) {
      current = {
        used: 0,
        day: today
      };
    }

    const used = Number(current.used) || 0;

    if (used >= LIMIT) {
      return;
    }

    return {
      used: used + 1,
      day: today,
      updatedAt: Date.now()
    };
  });

  if (!result.committed) {
    throw new Error("QUOTA_LIMIT");
  }

  return {
    ref,
    day: today
  };
}

async function rollbackQuota(quota) {
  await quota.ref.transaction(current => {
    if (!current || current.day !== quota.day) {
      return current;
    }

    return {
      ...current,
      used: Math.max(0, (Number(current.used) || 0) - 1),
      updatedAt: Date.now()
    };
  });
}

function send(res, status, data) {
  return res.status(status).json(data);
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return send(res, 405, {
      error: "Method not allowed"
    });
  }

  if (!process.env.GEMINI_API_KEY) {
    return send(res, 500, {
      error: "GEMINI_API_KEY belum diatur."
    });
  }

  if (
    !process.env.FIREBASE_SERVICE_ACCOUNT_JSON ||
    !process.env.FIREBASE_DATABASE_URL
  ) {
    return send(res, 500, {
      error: "Konfigurasi Firebase server belum lengkap."
    });
  }

  let reservedQuota = null;

  try {
    const user = await verifyUser(req);

    const prompt = String(req.body?.prompt || "").trim();

    if (!prompt) {
      return send(res, 400, {
        error: "Prompt game masih kosong."
      });
    }

    if (prompt.length > 2500) {
      return send(res, 400, {
        error: "Prompt maksimal 2500 karakter."
      });
    }

    reservedQuota = await reserveQuota(user.uid);

    const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{
              text:
                "You are Geyu AI, a game generator for GameScroll. " +
                "Generate one complete, playable, self-contained HTML game. " +
                "Return HTML only, without Markdown fences or explanations. " +
                "Include CSS and JavaScript inside the HTML. " +
                "Make it mobile-friendly, responsive, and playable with touch controls. " +
                "Do not include external scripts, external tracking, or network requests."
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

    const quotaSnapshot = await reservedQuota.ref.get();
    const quotaData = quotaSnapshot.val() || {};

    const used = quotaData.day === reservedQuota.day
      ? Number(quotaData.used) || 0
      : 0;

    return send(res, 200, {
      success: true,
      html,
      remaining: Math.max(0, LIMIT - used),
      limit: LIMIT,
      day: reservedQuota.day,
      timezone: TIMEZONE
    });

  } catch (error) {
    if (reservedQuota) {
      try {
        await rollbackQuota(reservedQuota);
      } catch (rollbackError) {
        console.error("GEYU_ROLLBACK_ERROR:", rollbackError.message);
      }
    }

    if (error.message === "LOGIN_REQUIRED") {
      return send(res, 401, {
        error: "Silakan login terlebih dahulu."
      });
    }

    if (error.message === "QUOTA_LIMIT") {
      return send(res, 429, {
        error: "Kuota Geyu AI lu sudah habis. Maksimal 5 game per hari."
      });
    }

    console.error("GEYU_GENERATE_ERROR:", error.message);

    return send(res, 502, {
      error: "Geyu AI sedang sibuk. Silakan coba lagi atau gunakan Free AI."
    });
  }
};
