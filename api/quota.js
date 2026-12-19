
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

module.exports = async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  try {
    if (
      !process.env.FIREBASE_SERVICE_ACCOUNT_JSON ||
      !process.env.FIREBASE_DATABASE_URL
    ) {
      return res.status(500).json({
        error: "Konfigurasi Firebase server belum lengkap."
      });
    }

    const authorization = req.headers.authorization || "";

    if (!authorization.startsWith("Bearer ")) {
      return res.status(401).json({
        error: "Silakan login."
      });
    }

    const firebase = getAdmin();
    const token = authorization.slice(7);
    const user = await firebase.auth().verifyIdToken(token);

    const ref = firebase
      .database()
      .ref(`gamescroll/economy/${user.uid}/jatah`);

    const result = await ref.transaction(current => {
      if (current === null) return STARTING_JATAH;
      return current;
    });

    return res.status(200).json({
      jatah: Number(result.snapshot.val()) || 0
    });

  } catch (error) {
    console.error("JATAH_BALANCE_ERROR:", error.message);

    return res.status(500).json({
      error: "Gagal memeriksa saldo Jatah."
    });
  }
};
