/* ================= AUDIO ENGINE ================= */
function createAudioCtx() {
  if (window._audioCtx) return window._audioCtx;
  window._audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  return window._audioCtx;
}
function playTone(freq, dur = 0.1, type = 'sine', vol = 0.15) {
  try {
    const ctx = createAudioCtx();
    if (ctx.state === 'suspended') ctx.resume();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type; osc.frequency.value = freq;
    gain.gain.value = vol;
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(); osc.stop(ctx.currentTime + dur);
  } catch(e) {}
}
function playClickSound() { playTone(800, 0.08, 'square', 0.1); setTimeout(()=>playTone(1200, 0.08, 'square', 0.08), 50); }
function playCoinSound() { playTone(988, 0.08, 'sine', 0.15); setTimeout(()=>playTone(1319, 0.15, 'sine', 0.12), 80); }
function playWinSound() {
  [523,659,784,1047].forEach((f,i)=>setTimeout(()=>playTone(f, 0.15, 'triangle', 0.15), i*100));
}
function playFailSound() { playTone(200, 0.3, 'sawtooth', 0.15); }

/* ================= AI PARSER ================= */
function parsePrompt(prompt) {
  const p = prompt.toLowerCase();
  const intent = {
    subject: 'emoji',
    winCondition: 'collect',
    is3D: /3d|tiga dimensi|3 dimensi/i.test(prompt),
    hasSound: /suara|sound|audio|musik|bunyi/i.test(p),
    hasScore: /duit|score|skor|poin|nilai|uang|koin|coin/i.test(p),
    hasTimer: /waktu|timer|batas|time/i.test(p),
    hasBgImage: /background|bg|belakang|latar/i.test(p),
    hasCharImage: /karakter|character|player|pemain|tokoh/i.test(p),
    fromPinterest: /pinterest|pinternet|dari internet/i.test(p),
    subjectEmoji: '🎮',
    subjectName: 'objek',
  };

  // Deteksi subjek
  const subjectMap = {
    'tai': { emoji: '💩', name: 'Tai' },
    'kucing': { emoji: '🐱', name: 'Kucing' },
    'anjing': { emoji: '🐶', name: 'Anjing' },
    'ayam': { emoji: '🐔', name: 'Ayam' },
    'babi': { emoji: '🐷', name: 'Babi' },
    'sapi': { emoji: '🐮', name: 'Sapi' },
    'bebek': { emoji: '🦆', name: 'Bebek' },
    'ular': { emoji: '🐍', name: 'Ular' },
    'naga': { emoji: '🐉', name: 'Naga' },
    'robot': { emoji: '🤖', name: 'Robot' },
    'hantu': { emoji: '👻', name: 'Hantu' },
    'alien': { emoji: '👽', name: 'Alien' },
    'zombie': { emoji: '🧟', name: 'Zombie' },
    'monyet': { emoji: '🐵', name: 'Monyet' },
    'harimau': { emoji: '🐯', name: 'Harimau' },
    'singa': { emoji: '🦁', name: 'Singa' },
    'gajah': { emoji: '🐘', name: 'Gajah' },
    'pizza': { emoji: '🍕', name: 'Pizza' },
    'burger': { emoji: '🍔', name: 'Burger' },
    'balon': { emoji: '🎈', name: 'Balon' },
    'bintang': { emoji: '⭐', name: 'Bintang' },
    'buah': { emoji: '🍎', name: 'Buah' },
    'apel': { emoji: '🍎', name: 'Apel' },
    'jeruk': { emoji: '🍊', name: 'Jeruk' },
  };
  for (const [k, v] of Object.entries(subjectMap)) {
    if (p.includes(k)) { intent.subjectEmoji = v.emoji; intent.subjectName = v.name; break; }
  }

  if (p.includes('tangkap') || p.includes('kejar') || p.includes('catch')) intent.winCondition = 'catch';
  if (p.includes('tembak') || p.includes('shoot')) intent.winCondition = 'shoot';
  if (p.includes('lari') || p.includes('hindar') || p.includes('dodge')) intent.winCondition = 'dodge';

  return intent;
}

/* ================= ASSET PINTEREST SIMULASI ================= */
// Di produksi: fetch('https://api.pinterest.com/...') atau pakai API gambar lain
// Sekarang: generate SVG data URL cantik sebagai placeholder, atau pakai emoji
async function fetchPinterestImage(keyword, type = 'bg') {
  // Simulasi: bikin SVG gradient random sebagai placeholder
  // GANTI dengan API beneran kalau punya endpoint
  await new Promise(r => setTimeout(r, 300));
  if (type === 'bg') {
    const colors = [['#1a1a2e','#16213e'],['#2d1b3d','#1a1a2e'],['#1e3a2f','#0a1a12'],['#3d1b1b','#1a0a0a']];
    const [c1, c2] = colors[Math.floor(Math.random()*colors.length)];
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="400" height="600" fill="url(#g)"/><circle cx="320" cy="80" r="40" fill="rgba(255,255,255,0.1)"/><circle cx="60" cy="500" r="80" fill="rgba(139,92,246,0.15)"/></svg>`;
    return 'data:image/svg+xml;base64,' + btoa(svg);
  }
  return null;
}

/* ================= GAME BUILDER ================= */
async function buildGeneratedGame(prompt, ai, bgFile, charFile, intent) {
  const sound = intent.hasSound;
  const scoreLabel = intent.hasScore ? 'Duit' : 'Skor';

  if (intent.is3D) {
    return build3DGame(prompt, intent, sound);
  }
  return build2DGame(prompt, intent, bgFile, charFile, sound);
}

function build2DGame(prompt, intent, bgFile, charFile, sound) {
  const emoji = intent.subjectEmoji;
  const name = intent.subjectName;
  const scoreLabel = intent.hasScore ? 'Duit' : 'Skor';
  const bgImage = bgFile ? bgFile : '';
  const charImage = charFile ? charFile : '';

  // Game: click subject -> score naik, sound main, particle
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>
*{margin:0;padding:0;box-sizing:border-box;touch-action:none;user-select:none}
html,body{width:100%;height:100%;overflow:hidden;background:#0a0a12;font-family:system-ui,sans-serif}
#wrap{position:relative;width:100vw;height:100vh;overflow:hidden}
${bgImage ? `#bg{position:absolute;inset:0;background:url('${bgImage}') center/cover no-repeat;opacity:0.85}` : `#bg{position:absolute;inset:0;background:radial-gradient(circle at 50% 30%,#1a1a2e,#0a0a12)}`}
canvas{position:relative;display:block;width:100%;height:100%;z-index:2}
#hud{position:absolute;top:12px;left:12px;z-index:10;color:#fff;font-size:18px;font-weight:800;text-shadow:0 2px 6px #000;pointer-events:none}
#hud .lbl{font-size:11px;color:#aaa;font-weight:500;display:block}
#combo{position:absolute;top:12px;right:12px;z-index:10;color:#fbbf24;font-size:16px;font-weight:800;text-shadow:0 2px 6px #000;pointer-events:none}
</style></head><body>
<div id="wrap">
  <div id="bg"></div>
  <div id="hud"><span class="lbl">${scoreLabel}</span><span id="score">0</span></div>
  <div id="combo"></div>
  <canvas id="c"></canvas>
</div>
<script>
const c=document.getElementById('c'),x=c.getContext('2d');
const wrap=document.getElementById('wrap');
let W,H;function resize(){W=wrap.clientWidth;H=wrap.clientHeight;c.width=W;c.height=H;}resize();addEventListener('resize',resize);

/* AUDIO */
let actx;
function initAudio(){if(!actx){try{actx=new (window.AudioContext||window.webkitAudioContext)();}catch(e){}}if(actx&&actx.state==='suspended')actx.resume();}
function tone(f,d,t,v){if(!actx)return;const o=actx.createOscillator(),g=actx.createGain();o.type=t||'sine';o.frequency.value=f;g.gain.value=v||0.15;g.gain.exponentialRampToValueAtTime(0.001,actx.currentTime+d);o.connect(g);g.connect(actx.destination);o.start();o.stop(actx.currentTime+d);}
const SFX={click:()=>{tone(880,0.06,'square',0.12);setTimeout(()=>tone(1320,0.08,'square',0.1),40);},coin:()=>{tone(988,0.07,'sine',0.15);setTimeout(()=>tone(1319,0.12,'sine',0.12),70);},combo:()=>{tone(1568,0.1,'triangle',0.12);}};

/* GAME STATE */
let score=0,combo=0,comboTimer=0;
const items=[];
const particles=[];
const SUBJECT_EMOJI='${emoji}';
const SUBJECT_NAME='${name}';
const SUBJECT_IMG=${charImage ? `'${charImage}'` : 'null'};
const charImg=new Image();if(SUBJECT_IMG){charImg.src=SUBJECT_IMG;}

function spawnItem(){
  const r=28+Math.random()*14;
  const em=SUBJECT_EMOJI;
  items.push({
    x:r+Math.random()*(W-2*r),
    y:r+Math.random()*(H-2*r),
    r, emoji:em,
    vx:(Math.random()-0.5)*2.5, vy:(Math.random()-0.5)*2.5,
    pulse:Math.random()*Math.PI*2,
    life:0, maxLife: 4 + Math.random()*3,
    rot: Math.random()*Math.PI*2
  });
}
for(let i=0;i<5;i++)spawnItem();

/* INPUT */
let pointerDown=false;
function getPos(e){const rect=c.getBoundingClientRect();const t=e.touches?e.touches[0]:e;return {x:t.clientX-rect.left,y:t.clientY-rect.top};}
function handleTap(px,py){
  initAudio();
  for(let i=items.length-1;i>=0;i--){
    const it=items[i];
    const d=Math.hypot(it.x-px,it.y-py);
    if(d < it.r+18){
      // HIT!
      items.splice(i,1);
      score+=10;
      combo++;
      comboTimer=1.2;
      document.getElementById('score').textContent=score;
      document.getElementById('combo').textContent = combo>1 ? 'x'+combo+' COMBO!' : '';
      if(${sound}) SFX.coin();
      // particles
      for(let k=0;k<12;k++){
        particles.push({
          x:it.x, y:it.y,
          vx:(Math.random()-0.5)*8, vy:(Math.random()-0.5)*8,
          life:1, maxLife:0.6+Math.random()*0.4,
          color:['#fbbf24','#8b5cf6','#ec4899','#22c55e'][Math.floor(Math.random()*4)]
        });
      }
      // floating text
      particles.push({x:it.x, y:it.y, text:'+10', life:1, maxLife:0.8, vy:-2, isText:true, color:'#22c55e'});
      spawnItem();
      return;
    }
  }
}
c.addEventListener('mousedown',e=>{const p=getPos(e);handleTap(p.x,p.y);});
c.addEventListener('touchstart',e=>{e.preventDefault();const p=getPos(e);handleTap(p.x,p.y);},{passive:false});

/* LOOP */
let last=performance.now();
function loop(now){
  const dt=Math.min(0.05,(now-last)/1000);last=now;
  // update
  for(let i=items.length-1;i>=0;i--){
    const it=items[i];
    it.x+=it.vx*60*dt; it.y+=it.vy*60*dt;
    it.pulse+=dt*3; it.life+=dt; it.rot+=dt;
    if(it.x<it.r||it.x>W-it.r)it.vx*=-1;
    if(it.y<it.r||it.y>H-it.r)it.vy*=-1;
    if(it.life>it.maxLife){items.splice(i,1);spawnItem();}
  }
  if(comboTimer>0){comboTimer-=dt;if(comboTimer<=0){combo=0;document.getElementById('combo').textContent='';}}
  for(let i=particles.length-1;i>=0;i--){
    const p=particles[i];
    p.life-=dt/p.maxLife;
    if(p.life<=0){particles.splice(i,1);continue;}
    p.x+=p.vx*60*dt; p.y+=(p.vy||0)*60*dt;
    if(!p.isText) p.vy+=0.4;
  }
  // draw
  x.clearRect(0,0,W,H);
  // glow
  x.globalAlpha=0.5;
  items.forEach(it=>{
    const pulse=1+Math.sin(it.pulse)*0.15;
    x.save();x.translate(it.x,it.y);
    x.shadowColor='rgba(139,92,246,0.8)';x.shadowBlur=20;
    if(charImg.complete && SUBJECT_IMG){
      x.rotate(it.rot);
      x.drawImage(charImg,-it.r*pulse,-it.r*pulse,it.r*2*pulse,it.r*2*pulse);
    } else {
      x.font=(it.r*2*pulse)+'px serif';
      x.textAlign='center';x.textBaseline='middle';
      x.fillText(it.emoji,0,0);
    }
    x.restore();
  });
  x.globalAlpha=1;
  // particles
  particles.forEach(p=>{
    x.globalAlpha=Math.max(0,p.life);
    if(p.isText){
      x.fillStyle=p.color;x.font='bold 22px sans-serif';x.textAlign='center';
      x.fillText(p.text,p.x,p.y);
    } else {
      x.fillStyle=p.color;
      x.beginPath();x.arc(p.x,p.y,4*p.life,0,7);x.fill();
    }
  });
  x.globalAlpha=1;
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

/* Auto spawn */
setInterval(()=>{if(items.length<7)spawnItem();},1500);

/* Hint awal */
setTimeout(()=>{
  x.fillStyle='rgba(255,255,255,0.9)';x.font='bold 16px sans-serif';x.textAlign='center';
  x.fillText('Tap ${name} buat dapet ${scoreLabel}!',W/2,H/2-10);
  x.font='13px sans-serif';x.fillStyle='rgba(255,255,255,0.6)';
  x.fillText('(tap layar)',W/2,H/2+12);
},200);
setTimeout(()=>{},1);
<\/script></body></html>`;
}

function build3DGame(prompt, intent, sound) {
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>
*{margin:0;padding:0;box-sizing:border-box;touch-action:none;user-select:none}
html,body{width:100%;height:100%;overflow:hidden;background:#000;font-family:system-ui,sans-serif}
#hud{position:absolute;top:12px;left:12px;z-index:10;color:#fff;font-size:18px;font-weight:800;text-shadow:0 2px 6px #000}
</style></head><body>
<div id="hud">Skor: <span id="sc">0</span></div>
<canvas id="c" style="display:block;width:100vw;height:100vh"></canvas>
<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"><\/script>
<script>
const scene=new THREE.Scene();scene.background=new THREE.Color(0x0a0a12);
scene.fog=new THREE.Fog(0x0a0a12,10,60);
const cam=new THREE.PerspectiveCamera(70,innerWidth/innerHeight,0.1,1000);
const renderer=new THREE.WebGLRenderer({canvas:document.getElementById('c'),antialias:true});
renderer.setSize(innerWidth,innerHeight);
addEventListener('resize',()=>{cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});

// lights
scene.add(new THREE.AmbientLight(0xffffff,0.4));
const dl=new THREE.DirectionalLight(0xffffff,0.8);dl.position.set(5,10,5);scene.add(dl);
const pl=new THREE.PointLight(0x8b5cf6,1,30);pl.position.set(0,5,0);scene.add(pl);

// ground
const ground=new THREE.Mesh(new THREE.PlaneGeometry(60,60),new THREE.MeshStandardMaterial({color:0x1a1a2e}));
ground.rotation.x=-Math.PI/2;scene.add(ground);
// grid
const grid=new THREE.GridHelper(60,30,0x8b5cf6,0x2a2a3a);scene.add(grid);

// player cube
const player=new THREE.Mesh(new THREE.BoxGeometry(1.2,1.2,1.2),new THREE.MeshStandardMaterial({color:0xec4899,emissive:0xec4899,emissiveIntensity:0.3}));
player.position.y=0.6;scene.add(player);

// collectibles (spheres)
const coins=[];
for(let i=0;i<12;i++){
  const c=new THREE.Mesh(new THREE.SphereGeometry(0.4,16,16),new THREE.MeshStandardMaterial({color:0xfbbf24,emissive:0xfbbf24,emissiveIntensity:0.5}));
  c.position.set((Math.random()-0.5)*40,0.5,(Math.random()-0.5)*40);
  scene.add(c);coins.push(c);
}

let score=0,keys={};
addEventListener('keydown',e=>keys[e.key.toLowerCase()]=true);
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);

// touch move
let targetX=0,targetZ=0;
addEventListener('touchmove',e=>{
  const t=e.touches[0];
  targetX=(t.clientX/innerWidth-0.5)*20;
  targetZ=(t.clientY/innerHeight-0.5)*20;
},{passive:true});
addEventListener('mousemove',e=>{
  if(e.buttons!==1)return;
  targetX=(e.clientX/innerWidth-0.5)*20;
  targetZ=(e.clientY/innerHeight-0.5)*20;
});

function update(){
  // movement
  const speed=0.15;
  if(keys['w']||keys['arrowup'])player.position.z-=speed;
  if(keys['s']||keys['arrowdown'])player.position.z+=speed;
  if(keys['a']||keys['arrowleft'])player.position.x-=speed;
  if(keys['d']||keys['arrowright'])player.position.x+=speed;
  // touch follow
  player.position.x += (targetX-player.position.x)*0.08;
  player.position.z += (targetZ-player.position.z)*0.08;
  player.rotation.y += 0.03;

  // camera follow
  cam.position.x=player.position.x;
  cam.position.z=player.position.z+8;
  cam.position.y=5;
  cam.lookAt(player.position);

  // coins
  coins.forEach(c=>{
    c.rotation.y+=0.05;
    c.position.y=0.5+Math.sin(Date.now()*0.003+c.position.x)*0.15;
    if(c.position.distanceTo(player.position)<1.3){
      c.position.set((Math.random()-0.5)*40,0.5,(Math.random()-0.5)*40);
      score+=10;document.getElementById('sc').textContent=score;
      if(${sound}){try{const a=new (window.AudioContext||window.webkitAudioContext)();const o=a.createOscillator(),g=a.createGain();o.frequency.value=1319;g.gain.value=0.1;g.gain.exponentialRampToValueAtTime(0.001,a.currentTime+0.15);o.connect(g);g.connect(a.destination);o.start();o.stop(a.currentTime+0.15);}catch(e){}}
    }
  });
  renderer.render(scene,cam);
  requestAnimationFrame(update);
}
update();
<\/script></body></html>`;
}
