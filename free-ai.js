
/* =====================================
   GAMESCROLL FREE AI
   Local Game Generator
===================================== */

window.FreeAI = {
  generate(prompt) {
    prompt = String(prompt || "").trim();

    if (!prompt) {
      throw new Error("Masukkan deskripsi game.");
    }

    const escapeHTML = value => String(value).replace(
      /[&<>"']/g,
      char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      })[char]
    );

    const safePrompt = escapeHTML(prompt);

    let title = "Game Buatanmu";
    let target = "⭐";
    let background = "#111827";
    let targetCount = 10;

    const lower = prompt.toLowerCase();

    const types = [
      [/ayam|chicken/, "Chicken Clicker", "🐔"],
      [/telur|egg/, "Egg Hunter", "🥚"],
      [/buah|fruit|apel/, "Fruit Catcher", "🍎"],
      [/bola|ball/, "Ball Clicker", "⚽"],
      [/hantu|ghost/, "Ghost Hunter", "👻"],
      [/mobil|car|balap|race/, "Car Clicker", "🏎️"],
      [/koin|coin/, "Coin Collector", "🪙"],
      [/monster/, "Monster Clicker", "👾"]
    ];

    for (const [pattern, name, emoji] of types) {
      if (pattern.test(lower)) {
        title = name;
        target = emoji;
        break;
      }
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
<title>${escapeHTML(title)}</title>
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
}
.game{
 width:min(94%,500px);
 text-align:center;
 padding:20px;
}
h1{font-size:28px}
.desc{color:#cbd5e1;font-size:14px}
.stats{
 display:flex;
 gap:10px;
 margin:20px 0;
}
.stat{
 flex:1;
 padding:12px;
 border-radius:12px;
 background:#ffffff15;
}
.stat strong{
 display:block;
 font-size:24px;
 margin-top:5px;
}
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
 transform:translate(-50%,-50%);
 touch-action:manipulation;
}
.control{
 margin-top:18px;
 padding:13px 28px;
 border:0;
 border-radius:12px;
 background:#6366f1;
 color:white;
 font-weight:bold;
 font-size:16px;
}
#message{
 min-height:22px;
 margin-top:12px;
 color:#a5f3fc;
}
</style>
</head>
<body>
<div class="game">
<h1>${escapeHTML(title)}</h1>
<p class="desc">${safePrompt}</p>
<p class="desc">Klik objek sebanyak mungkin!</p>

<div class="stats">
 <div class="stat">Skor<strong id="score">0</strong></div>
 <div class="stat">Target<strong>${targetCount}</strong></div>
 <div class="stat">Waktu<strong id="time">30</strong></div>
</div>

<div id="arena">
 <button id="target">${target}</button>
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

let score=0;
let time=30;
let running=false;
let timer=null;

function moveTarget(){
 const x=25+Math.random()*Math.max(1,arena.clientWidth-50);
 const y=25+Math.random()*Math.max(1,arena.clientHeight-50);

 target.style.left=x+"px";
 target.style.top=y+"px";
}

function finish(){
 running=false;
 clearInterval(timer);
 target.style.display="none";
 start.textContent="MAIN LAGI";

 message.textContent=score>=${targetCount}
  ?"MENANG! Target berhasil dicapai!"
  :"Waktu habis! Coba lagi.";
}

start.onclick=()=>{
 clearInterval(timer);

 score=0;
 time=30;
 running=true;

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

 if(score>=${targetCount}){
  finish();
 }else{
  moveTarget();
 }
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
