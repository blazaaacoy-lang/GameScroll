
const admin = require("firebase-admin");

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

module.exports = async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const authorization = req.headers.authorization || "";

    if (!authorization.startsWith("Bearer ")) {
      return res.status(401).json({ error: "Silakan login." });
    }

    const token = authorization.slice(7);
    const firebase = getAdmin();
    const user = await firebase.auth().verifyIdToken(token);

    const snapshot = await firebase
      .database()
      .ref(`gamescroll/quotas/${user.uid}`)
      .get();

    const used = snapshot.val()?.used || 0;

    return res.status(200).json({
      used,
      remaining: Math.max(0, 5 - used),
      limit: 5
    });

  } catch (error) {
    console.error("GEYU_QUOTA_ERROR:", error.message);

    return res.status(401).json({
      error: "Gagal memeriksa kuota."
    });
  }
};
