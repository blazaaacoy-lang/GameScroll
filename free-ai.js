
/* =====================================
   GAMESCROLL FREE AI
   Local game generator
   No API, no token, no Geyu quota
===================================== */

window.FreeAI = {
  generate(prompt) {
    prompt = String(prompt || "").trim();

    if (!prompt) {
      throw new Error("Masukkan deskripsi game terlebih dahulu.");
    }

    const safePrompt = prompt
      .replace(/[<>&"]/g, char => ({
        "<": "&lt;",
        ">": "&gt;",
        "&": "&amp;",
        '"': "&quot;"
      })[char]);

    const lower = prompt.toLowerCase();

    let title = "Game Buatanmu";
    let target = "⭐";
    let background = "#111827";
    let targetCount = 10;
    let instruction = "Klik objek sebanyak mungkin!";

    if (/ayam|chicken/.test(lower)) {
      title = "Chicken Clicker";
      target = "🐔";
    } else if (/telur|egg/.test(lower)) {
      title = "Egg Hunter";
      target = "🥚";
    } else if (/buah|fruit|apel/.test(lower)) {
      title = "Fruit Catcher";
      target = "🍎";
    } else if (/bola|ball/.test(lower)) {
      title = "Ball Clicker";
      target = "⚽";
    } else if (/hantu|ghost/.test(lower)) {
      title = "Ghost Hunter";
      target = "👻";
    } else if (/mobil|car|balap|race/.test(lower)) {
      title = "Car Clicker";
      target = "🏎️";
    } else if (/koin|coin/.test(lower)) {
      title = "Coin Collector";
      target = "🪙";
    } else if (/monster/.test(lower)) {
      title = "Monster Clicker";
      target = "👾";
    }

    if (/gelap|dark|malam/.test(lower)) {
      background = "#080812";
    }

    if (/mudah|easy/.test(lower)) {
      targetCount = 5;
    }

    if (/sulit|hard|susah/.test(lower)) {
      targetCount = 20;
    }

    const html = `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<title>${title}</title>
<style>
*{box-sizing:border-box}
body{
 margin:0;
 min-height:100vh;
 background:${background};
 color:white;
 font-family:Arial,sans-serif;
 display:flex;
 align-items:center;
 justify-content:center;
 overflow:hidden;
}
.game{
 width:min(94%,500px);
 text-align:center;
 padding:22px;
}
h1{font-size:28px;margin:5px}
.desc{color:#cbd5e1;font-size:14px}
.stats{
 display:flex;
 justify-content:space-around;
 margin:22px 0;
 gap:10px;
}
.stat{
 background:#ffffff15;
 border:1px solid #ffffff20;
 padding:12px;
 border-radius:12px;
 flex:1;
}
.stat strong{display:block;font-size:24px;margin-top:5px}
#arena{
 height:300px;
 background:#ffffff0d;
 border:2px solid #ffffff25;
 border-radius:18px;
 position:relative;
 overflow:hidden;
}
#target{
 position:absolute;
 font-size:48px;
 border:0;
 background:transparent;
 cursor:pointer;
 touch-action:manipulation;
 transform:translate(-50%,-50%);
}
button.control{
 margin-top:18px;
 padding:13px 28px;
 border:0;
 border-radius:12px;
 background:#6366f1;
 color:white;
 font-weight:bold;
 font-size:16px;
}
#message{min-height:22px;margin-top:12px;color:#a5f3fc}
</style>
</head>
<body>
<div class="game">
<h1>${title}</h1>
<p class="desc">${safePrompt}</p>
<p class="desc">${instruction}</p>
<div class="stats">
 <div class="stat">Skor<strong id="score">0</strong></div>
 <div class="stat">Target<strong>${targetCount}</strong></div>
 <div class="stat">Waktu<strong id="time">30</strong></div>
</div>
<div id="arena">
 <button id="target" style="left:50%;top:50%">${target}</button>
</div>
<button class="control" id="start">MULAI GAME</button>
<div id="message">Tekan mulai untuk bermain.</div>
</div>
<script>
const target=document.getElementById("target");
const arena=document.getElementById("arena");
const scoreEl=document.getElementById("score");
const timeEl=document.getElementById("time");
const message=document.getElementById("message");
const start=document.getElementById("start");
let score=0,time=30,running=false,timer=null;

function moveTarget(){
 const maxX=Math.max(25,arena.clientWidth-25);
 const maxY=Math.max(25,arena.clientHeight-25);
 target.style.left=(25+Math.random()*(maxX-25))+"px";
 target.style.top=(25+Math.random()*(maxY-25))+"px";
}
function finish(){
 running=false;
 clearInterval(timer);
 target.style.display="none";
 message.textContent=score>=${targetCount}
  ?"MENANG! Target berhasil dicapai!"
  :"Waktu habis! Coba lagi.";
 start.textContent="MAIN LAGI";
}
start.onclick=()=>{
 clearInterval(timer);
 score=0;time=30;running=true;
 scoreEl.textContent=score;
 timeEl.textContent=time;
 target.style.display="block";
 start.textContent="SEDANG BERMAIN";
 message.textContent="Ayo kumpulkan skor!";
 moveTarget();
 timer=setInterval(()=>{
  time--;
  timeEl.textContent=time;
  if(time<=0)finish();
 },1000);
};
target.onclick=()=>{
 if(!running)return;
 score++;
 scoreEl.textContent=score;
 moveTarget();
 if(score>=${targetCount})finish();
};
</script>
</body>
</html>`;

    return {
      html,
      title,
      type: "free"
    };
  }
};
