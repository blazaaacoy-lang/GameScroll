
/* =====================================
   GAMESCROLL AI MODES
===================================== */

window.AIProfiles = {
  free: {
    id: "free",
    name: "Free AI",
    description: "Generator game lokal gratis."
  },

  geyu: {
    id: "geyu",
    name: "Geyu AI",
    description: "Powered by Gemini."
  }
};

window.AIModes = {
  free: {
    tokenCost: 0,
    quotaCost: 0
  },

  geyu: {
    tokenCost: 0,
    quotaCost: 1
  }
};

window.buildSystemPrompt = function () {
  return [
    "You are Geyu AI, a game generator.",
    "Create complete playable HTML games.",
    "Return HTML only.",
    "Include CSS and JavaScript.",
    "Support mobile touch controls.",
    "Do not return explanations or markdown."
  ].join(" ");
};
