/* ================= AI KARAKTER + MODE ================= */
/*
  Claude: fokus tampilan game, ambil gambar Pinterest, peduli visual,
          agak sedikit peduli sistem.
  Gemini: fokus sistem game (logic, mekanik), sedikit peduli tampilan,
          pakai emoji/minimal gambar.
*/

const AI_PROFILES = {
  claude: {
    name: 'Claude',
    emoji: '🫯',
    personality: 'kreatif visual, suka estetik, ambil referensi dari Pinterest',
    strengths: ['tampilan', 'warna', 'animasi', 'layout', 'gambar Pinterest'],
    weaknesses: ['logic sistem kecil', 'optimasi kode'],
    systemPrompt: 'Kamu Claude, AI pembuat game yang fokus pada tampilan visual. Kamu suka ambil referensi gambar dari Pinterest untuk background & karakter. Buat game dengan visual memukau, animasi halus, warna estetik. Sistem game boleh sederhana tapi tampilan wajib keren.',
    generateGame: (prompt, mode) => generateClaudeGame(prompt, mode),
  },
  gemini: {
    name: 'Gemini',
    emoji: '🌟',
    personality: 'logis, fokus mekanik, suka sistem yang kompleks',
    strengths: ['logic sistem', 'mekanik', 'skor', 'level', 'AI lawan'],
    weaknesses: ['tampilan polos', 'minim visual'],
    systemPrompt: 'Kamu Gemini, AI pembuat game yang fokus pada sistem & mekanik. Kamu bikin logic game yang kompleks, skor, level, AI lawan. Tampilan boleh polos, pakai emoji biar simpel. Sistem game wajib seru & berjalan sempurna.',
    generateGame: (prompt, mode) => generateGeminiGame(prompt, mode),
  },
};

const AI_MODES = {
  berat: {
    label: 'Berat',
    desc: 'AI berusaha maksimal, paham konteks, hasil terbaik',
    tokenBase: 100,
    quality: 3,
  },
  sedang: {
    label: 'Sedang',
    desc: 'AI biasa aja, hasil standar',
    tokenBase: 50,
    quality: 2,
  },
  rendah: {
    label: 'Rendah',
    desc: 'AI cepat tapi hasil minimal, hemat token',
    tokenBase: 15,
    quality: 1,
  },
};

/* ============ PROMPT KARAKTER ============ */
function buildSystemPrompt(ai, mode) {
  const prof = AI_PROFILES[ai];
  const md = AI_MODES[mode];
  return `${prof.systemPrompt}\n\nMode saat ini: ${md.label} (${md.desc}). Kualitas target: ${md.quality}/3.`;
}

/* ============ GENERATE GAME SESUAI KARAKTER ============ */
function generateClaudeGame(prompt, mode) {
  const intent = parsePrompt(prompt);
  const emoji = intent.subjectEmoji;
  const name = intent.subjectName;
  const bgUrl = intent.pinterestBg || null;
  const charUrl = intent.pinterestChar || null;

  // Claude: visual kaya, particle banyak, gradient aesthetic, blur, glow
  const visualLevel = mode === 'rendah' ? 0.4 : mode === 'sedang' ? 0.7 : 1;
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>
*{margin:0;padding:0;box-sizing:border-box;touch-action:none;user-select:none}
html,body{width:100%;height:100%;overflow:hidden;background:#0a0a12;font-family:system-ui}
#wrap{position:relative;width:100vw;height:100vh;overflow:hidden}
${bgUrl ? `#bg{position:absolute;inset:0;background:url('${bgUrl}') center/cover no-repeat;filter:blur(2px) brightness(0.6)}` : `#bg{position:absolute;inset:0;background:radial-gradient(circle at 50% 30%,#2a1a3e,#0a0a12)}`}
#vig{position:absolute;inset:0;background:radial-gradient(circle,transparent 40%,rgba(0,0,0,0.7));pointer-events:none}
canvas{position:relative;width:100%;height:100%;z-index:2}
#hud{position:absolute;top:16px;left:16px;z-index:10;color:#fff;font-weight:800;font-size:22px;text-shadow:0 2px 12px rgba(139,92,246,0.8);letter-spacing:0.5px}
#hud .lbl{font-size:10px;color:#c4b5fd;font-weight:500;display:block;letter-spacing:2px;text-transform:uppercase}
</style></head><body><div id="wrap"><div id="bg"></div><div id="vig"></div>
<div id="hud"><span class="lbl">Duit</span><span id="score">0</span></div>
<canvas id="c"></canvas></div>
<script>
const c=document.getElementById('c'),x=c.getContext('2d'),wrap=document.getElementById('wrap');
let W,H;function resize(){W=wrap.clientWidth;H=wrap.clientHeight;c.width=W;c.height=H;}resize();addEventListener('resize',resize);
let actx;function initA(){if(!actx)try{actx=new (window.AudioContext||window.webkitAudioContext)()}catch(e){}if(actx&&actx.state==='suspended')actx.resume()}
function tone(f,d,t,v){if(!actx)return;const o=actx.createOscillator(),g=actx.createGain();o.type=t||'sine';o.frequency.value=f;g.gain.value=v||0.12;g.gain.exponentialRampToValueAtTime(0.001,actx.currentTime+d);o.connect(g);g.connect(actx.destination);o.start();o.stop(actx.currentTime+d)}
let score=0,combo=0,comboT=0;const items=[],parts=[],floats=[];
const EM='${emoji}',NAME='${name}',IMG=${charUrl?`'${charUrl}'`:'null'};
const charImg=new Image();if(IMG)charImg.src=IMG;
const visualLevel=${visualLevel};
const glowColors=['#8b5cf6','#ec4899','#fbbf24','#22c55e','#06b6d4'];
function spawn(){const r=24+Math.random()*14;items.push({x:r+Math.random()*(W-2*r),y:r+Math.random()*(H-2*r),r,vx:(Math.random()-0.5)*2,vy:(Math.random()-0.5)*2,pulse:Math.random()*Math.PI*2,life:0,maxLife:5+Math.random()*4,rot:Math.random()*6.28});}
for(let i=0;i<5;i++)spawn();
function tap(px,py){
  initA();
  for(let i=items.length-1;i>=0;i--){
    const it=items[i],d=Math.hypot(it.x-px,it.y-py);
    if(d<it.r+20){
      items.splice(i,1);score+=10;combo++;comboT=1.2;
      document.getElementById('score').textContent=score;
      tone(880,0.05,'square',0.1);setTimeout(()=>tone(1320,0.1,'sine',0.12),40);
      // particles BANYAK (Claude visual!)
      const cnt=Math.floor(20*visualLevel);
      for(let k=0;k<cnt;k++){
        parts.push({x:it.x,y:it.y,vx:(Math.random()-0.5)*10,vy:(Math.random()-0.5)*10-2,life:1,maxLife:0.6+Math.random()*0.6,color:glowColors[Math.floor(Math.random()*glowColors.length)],size:3+Math.random()*4});
      }
      // floating text aesthetic
      floats.push({x:it.x,y:it.y,text:'+'+(10+combo*2),life:1,maxLife:1,vy:-2.5,color:'#fbbf24'});
      score+=combo*2;
      spawn();return;
    }
  }
}
c.addEventListener('mousedown',e=>{const r=c.getBoundingClientRect();tap(e.clientX-r.left,e.clientY-r.top)});
c.addEventListener('touchstart',e=>{e.preventDefault();const r=c.getBoundingClientRect(),t=e.touches[0];tap(t.clientX-r.left,t.clientY-r.top)},{passive:false});
let last=performance.now();
function loop(now){
  const dt=Math.min(0.05,(now-last)/1000);last=now;
  for(let i=items.length-1;i>=0;i--){const it=items[i];it.x+=it.vx*60*dt;it.y+=it.vy*60*dt;it.pulse+=dt*3;it.life+=dt;it.rot+=dt*0.5;if(it.x<it.r||it.x>W-it.r)it.vx*=-1;if(it.y<it.r||it.y>H-it.r)it.vy*=-1;if(it.life>it.maxLife){items.splice(i,1);spawn();}}
  if(comboT>0){comboT-=dt;if(comboT<=0)combo=0;}
  for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.life-=dt/p.maxLife;if(p.life<=0){parts.splice(i,1);continue;}p.x+=p.vx*60*dt;p.y+=p.vy*60*dt;p.vy+=0.4;}
  for(let i=floats.length-1;i>=0;i--){const f=floats[i];f.life-=dt/f.maxLife;if(f.life<=0){floats.splice(i,1);continue;}f.y+=f.vy*60*dt;}
  x.clearRect(0,0,W,H);
  // particle glow
  parts.forEach(p=>{x.globalAlpha=Math.max(0,p.life);x.shadowColor=p.color;x.shadowBlur=12;x.fillStyle=p.color;x.beginPath();x.arc(p.x,p.y,p.size*p.life,0,7);x.fill();});
  x.shadowBlur=0;x.globalAlpha=1;
  // items dengan pulse glow
  items.forEach(it=>{
    const pulse=1+Math.sin(it.pulse)*0.15;
    x.save();x.translate(it.x,it.y);
    x.shadowColor='rgba(139,92,246,0.9)';x.shadowBlur=25*visualLevel;
    if(charImg.complete&&IMG){x.rotate(Math.sin(it.rot)*0.2);x.drawImage(charImg,-it.r*pulse,-it.r*pulse,it.r*2*pulse,it.r*2*pulse);}
    else{x.font=(it.r*2*pulse)+'px serif';x.textAlign='center';x.textBaseline='middle';x.fillText(it.emoji||'${emoji}',0,0);}
    x.restore();
  });
  // floats
  floats.forEach(f=>{x.globalAlpha=Math.max(0,f.life);x.fillStyle=f.color;x.font='bold 22px sans-serif';x.textAlign='center';x.shadowColor='#fbbf24';x.shadowBlur=10;x.fillText(f.text,f.x,f.y);});
  x.shadowBlur=0;x.globalAlpha=1;
  requestAnimationFrame(loop);
}requestAnimationFrame(loop);
setInterval(()=>{if(items.length<7)spawn();},1500);
<\/script></body></html>`;
}

function generateGeminiGame(prompt, mode) {
  const intent = parsePrompt(prompt);
  const emoji = intent.subjectEmoji;
  const name = intent.subjectName;
  const quality = mode === 'rendah' ? 1 : mode === 'sedang' ? 2 : 3;

  // Gemini: sistem game kompleks (level, timer, skor, combo, high score)
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>
*{margin:0;padding:0;box-sizing:border-box;touch-action:none;user-select:none}
html,body{width:100%;height:100%;overflow:hidden;background:#0a0a12;font-family:system-ui;color:#fff}
#wrap{position:relative;width:100vw;height:100vh;overflow:hidden;background:#0f0f17}
#hud{position:absolute;top:12px;left:12px;right:12px;display:flex;justify-content:space-between;font-size:14px;font-weight:700;z-index:10}
#hud>div{background:rgba(0,0,0,0.4);padding:6px 12px;border-radius:8px;font-size:13px}
#center{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;z-index:5;pointer-events:none}
canvas{position:relative;width:100%;height:100%;z-index:2}
#msg{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);z-index:20;text-align:center;display:none;background:rgba(0,0,0,0.85);padding:24px;border-radius:16px;border:1px solid #8b5cf6}
#msg h2{font-size:22px;margin-bottom:8px}
#msg button{margin-top:12px;padding:10px 24px;background:#8b5cf6;border:none;border-radius:8px;color:#fff;font-weight:700;cursor:pointer;font-size:14px}
</style></head><body><div id="wrap">
<div id="hud"><div>Level: <span id="lvl">1</span></div><div>Skor: <span id="score">0</span></div><div>⏱️ <span id="time">30</span>s</div></div>
<canvas id="c"></canvas>
<div id="msg"><h2 id="msgTitle">Game Over</h2><div id="msgBody"></div><button onclick="restart()">Main Lagi</button></div>
</div>
<script>
const c=document.getElementById('c'),x=c.getContext('2d'),wrap=document.getElementById('wrap');
let W,H;function resize(){W=wrap.clientWidth;H=wrap.clientHeight;c.width=W;c.height=H;}resize();addEventListener('resize',resize);
const QUALITY=${quality};
const EM='${emoji}',NAME='${name}';
let score=0,level=1,timeLeft=30,playing=true,combo=0,comboT=0,best=parseInt(localStorage.getItem('best_${name}')||'0');
let actx;function initA(){if(!actx)try{actx=new (window.AudioContext||window.webkitAudioContext)()}catch(e){}if(actx&&actx.state==='suspended')actx.resume()}
function tone(f,d,t,v){if(!actx)return;const o=actx.createOscillator(),g=actx.createGain();o.type=t||'sine';o.frequency.value=f;g.gain.value=v||0.12;g.gain.exponentialRampToValueAtTime(0.001,actx.currentTime+d);o.connect(g);g.connect(actx.destination);o.start();o.stop(actx.currentTime+d)}
const items=[];
const targetCount = QUALITY===1 ? 3 : QUALITY===2 ? 5 : 8;
for(let i=0;i<targetCount;i++)spawn();
function spawn(){const r=28;items.push({x:r+Math.random()*(W-2*r),y:r+Math.random()*(H-2*r),r,vx:(Math.random()-0.5)*3,vy:(Math.random()-0.5)*3,pulse:Math.random()*6.28});}
function tap(px,py){
  if(!playing)return;initA();
  for(let i=items.length-1;i>=0;i--){
    const it=items[i],d=Math.hypot(it.x-px,it.y-py);
    if(d<it.r+18){
      items.splice(i,1);
      combo++;comboT=1.5;
      const gain=10*level + combo*5;
      score+=gain;document.getElementById('score').textContent=score;
      tone(880,0.05,'square',0.1);
      if(combo>=3)setTimeout(()=>tone(1568,0.1,'triangle',0.15),50);
      // level up tiap 100 skor
      const newLevel=Math.floor(score/100)+1;
      if(newLevel>level){level=newLevel;document.getElementById('lvl').textContent=level;timeLeft+=5;tone(523,0.1,'triangle',0.1);setTimeout(()=>tone(784,0.15,'triangle',0.1),80);}
      spawn();return;
    }
  }
  // miss = kurangi combo
  combo=0;comboT=0;
}
c.addEventListener('mousedown',e=>{const r=c.getBoundingClientRect();tap(e.clientX-r.left,e.clientY-r.top)});
c.addEventListener('touchstart',e=>{e.preventDefault();const r=c.getBoundingClientRect(),t=e.touches[0];tap(t.clientX-r.left,t.clientY-r.top)},{passive:false});
setInterval(()=>{
  if(!playing)return;
  timeLeft--;document.getElementById('time').textContent=timeLeft;
  if(timeLeft<=0){gameOver();}
},1000);
function gameOver(){
  playing=false;
  if(score>best){localStorage.setItem('best_${name}',score);best=score;}
  document.getElementById('msgTitle').textContent='Game Over!';
  document.getElementById('msgBody').innerHTML='Skor: <b>'+score+'</b><br>Best: '+best+'<br>Level: '+level;
  document.getElementById('msg').style.display='block';
  tone(200,0.5,'sawtooth',0.2);
}
function restart(){
  score=0;level=1;timeLeft=30;playing=true;combo=0;items.length=0;
  for(let i=0;i<targetCount;i++)spawn();
  document.getElementById('score').textContent=0;
  document.getElementById('lvl').textContent=1;
  document.getElementById('time').textContent=30;
  document.getElementById('msg').style.display='none';
}
let last=performance.now();
function loop(now){
  const dt=Math.min(0.05,(now-last)/1000);last=now;
  for(let i=items.length-1;i>=0;i--){const it=items[i];it.x+=it.vx*60*dt;it.y+=it.vy*60*dt;it.pulse+=dt*3;if(it.x<it.r||it.x>W-it.r)it.vx*=-1;if(it.y<it.r||it.y>H-it.r)it.vy*=-1;}
  if(comboT>0){comboT-=dt;if(comboT<=0)combo=0;}
  x.clearRect(0,0,W,H);
  // sistem-focused: simple visual
  items.forEach(it=>{
    x.save();x.translate(it.x,it.y);
    x.shadowColor='#fbbf24';x.shadowBlur=8;
    x.font='bold 48px serif';x.textAlign='center';x.textBaseline='middle';
    x.fillText(EM,0,0);
    x.restore();
  });
  // combo indicator
  if(combo>=2){
    x.fillStyle='#fbbf24';x.font='bold 20px sans-serif';x.textAlign='center';
    x.fillText('x'+combo, W/2, 80);
  }
  requestAnimationFrame(loop);
}requestAnimationFrame(loop);
<\/script></body></html>`;
}

/* Export */
window.AIProfiles = AI_PROFILES;
window.AIModes = AI_MODES;
window.buildSystemPrompt = buildSystemPrompt;
