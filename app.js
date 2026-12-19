
/* =====================================
   GAMESCROLL APP NAVIGATION
===================================== */

document.querySelectorAll(".nav-item").forEach(item => {
  item.onclick = () => {
    const nav = item.dataset.nav;

    document.querySelectorAll(".nav-item").forEach(button => {
      button.classList.remove("active");
    });

    item.classList.add("active");

    if (nav === "feed") {
      closeAllPages();
    }

    if (nav === "search") {
      openPage("searchPage");
    }

    if (nav === "create") {
      openPage("createPage");

      if (typeof updateEconomyHUD === "function") {
        updateEconomyHUD();
      }

      if (typeof refreshGeyuQuota === "function") {
        refreshGeyuQuota();
      }
    }

    if (nav === "profile" && me()) {
      openPage("profilePage");

      if (typeof renderProfile === "function") {
        renderProfile(me().id);
      }
    }
  };
});

document.getElementById("searchBtn")?.addEventListener("click", () => {
  openPage("searchPage");
});

document.getElementById("createBtn")?.addEventListener("click", () => {
  openPage("createPage");

  if (typeof updateEconomyHUD === "function") {
    updateEconomyHUD();
  }

  if (typeof refreshGeyuQuota === "function") {
    refreshGeyuQuota();
  }
});

document.getElementById("myPP")?.addEventListener("click", () => {
  if (!me()) return;

  openPage("profilePage");

  if (typeof renderProfile === "function") {
    renderProfile(me().id);
  }
});

function openPage(id) {
  closeAllPages();

  const page = document.getElementById(id);

  if (page) {
    page.classList.add("open");
  }
}

function closePage(id) {
  const page = document.getElementById(id);

  if (page) {
    page.classList.remove("open");
  }
}

function closeAllPages() {
  document.querySelectorAll(".page").forEach(page => {
    page.classList.remove("open");
  });
}

(function init() {
  if (DB.session && DB.users[DB.session]) {
    enterApp();
  } else {
    document.getElementById("authScreen").style.display = "flex";
  }
})();
