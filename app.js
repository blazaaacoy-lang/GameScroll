
document.querySelectorAll(".nav-item").forEach(item => {
  item.onclick = () => {
    const nav = item.dataset.nav;

    document.querySelectorAll(".nav-item").forEach(n => {
      n.classList.remove("active");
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
      updateTokenDisplay();
      refreshGeyuQuota();
    }

    if (nav === "profile" && me()) {
      openPage("profilePage");
      renderProfile(me().id);
    }
  };
});

document.getElementById("searchBtn").onclick = () => {
  openPage("searchPage");
};

document.getElementById("createBtn").onclick = () => {
  openPage("createPage");
  updateTokenDisplay();
  refreshGeyuQuota();
};

document.getElementById("myPP").onclick = () => {
  if (!me()) return;
  openPage("profilePage");
  renderProfile(me().id);
};

function openPage(id) {
  closeAllPages();
  const page = document.getElementById(id);
  if (page) page.classList.add("open");
}

function closePage(id) {
  const page = document.getElementById(id);
  if (page) page.classList.remove("open");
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
