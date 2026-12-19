
/* =====================================
   GAMESCROLL AI MODES
===================================== */

window.AIProfiles = {
  free: {
    id: "free",
    name: "Free AI",
    description: "Generator lokal gratis."
  },

  geyu: {
    id: "geyu",
    name: "Geyu AI",
    description: "Powered by Gemini."
  }
};

window.AIModes = {
  free: {
    cost: 0,
    name: "Free AI"
  },

  berat: {
    cost: 2,
    name: "Berat",
    instruction:
      "Buat game dengan kualitas dan detail maksimal. " +
      "Rancang gameplay lengkap, UI menarik, animasi halus, " +
      "efek suara yang sesuai, karakter, background, dan sistem permainan " +
      "yang konsisten. Berikan kode lengkap dan perhatikan setiap detail."
  },

  sedang: {
    cost: 1,
    name: "Sedang",
    instruction:
      "Buat game berkualitas standar yang lengkap, playable, " +
      "responsif, memiliki gameplay jelas dan tampilan menarik."
  },

  rendah: {
    cost: 0.5,
    name: "Rendah",
    instruction:
      "Buat implementasi sederhana berdasarkan prompt. " +
      "Prioritaskan fitur inti dan struktur dasar game."
  }
};
