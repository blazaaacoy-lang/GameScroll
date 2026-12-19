/* NAV */
document.querySelectorAll('.nav-item').forEach(item => {
  item.onclick = () => {
    const nav = item.dataset.nav;
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    item.classList.add('active');
    if (nav === 'feed') closeAllPages();
    if (nav === 'search') openPage('searchPage');
    if (nav === 'create') { openPage('createPage'); updateTokenDisplay(); }
    if (nav === 'profile') { openPage('profilePage'); renderProfile(me().id); }
  };
});
document.getElementById('searchBtn').onclick = () => openPage('searchPage');
document.getElementById('createBtn').onclick = () => { openPage('createPage'); updateTokenDisplay(); };
document.getElementById('myPP').onclick = () => { openPage('profilePage'); renderProfile(me().id); };

function openPage(id) { closeAllPages(); document.getElementById(id).classList.add('open'); }
function closePage(id) { document.getElementById(id).classList.remove('open'); }
function closeAllPages() { document.querySelectorAll('.page').forEach(p => p.classList.remove('open')); }

/* INIT */
(function init() {
  if (DB.session && DB.users[DB.session]) {
    enterApp();
  } else {
    document.getElementById('authScreen').style.display = 'flex';
  }
})();
