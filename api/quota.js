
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

module.exports = async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  try {
    const authorization = req.headers.authorization || "";

    if (!authorization.startsWith("Bearer ")) {
      return res.status(401).json({
        error: "Silakan login."
      });
    }

    const token = authorization.slice(7);
    const firebase = getAdmin();

    const user = await firebase.auth().verifyIdToken(token);

    const ref = firebase
      .database()
      .ref(`gamescroll/quotas/${user.uid}`);

    const today = getTodayWIB();

    const result = await ref.transaction(current => {
      if (!current || current.day !== today) {
        return {
          used: 0,
          day: today,
          updatedAt: Date.now()
        };
      }

      return current;
    });

    const quota = result.snapshot.val() || {
      used: 0,
      day: today
    };

    const used = quota.day === today
      ? Number(quota.used) || 0
      : 0;

    return res.status(200).json({
      used,
      remaining: Math.max(0, LIMIT - used),
      limit: LIMIT,
      day: today,
      timezone: TIMEZONE
    });

  } catch (error) {
    console.error("GEYU_QUOTA_ERROR:", error.message);

    return res.status(401).json({
      error: "Gagal memeriksa kuota."
    });
  }
};
