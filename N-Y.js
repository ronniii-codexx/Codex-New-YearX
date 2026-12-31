const $ = s => document.querySelector(s);
const cv = $('#fx'), ctx = cv.getContext('2d');
const COLORS = ['#ffd56b','#ff3b4f','#3da5ff','#b66bff','#3dff9a','#e6eeff','#ffb52e'];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let W, H, sparks = [], rockets = [], dust = [], mode = 'idle', nextLaunch = 0, last = 0, timers = [];
const rand = (a, b) => a + Math.random() * (b - a);
const pick = () => COLORS[Math.random() * COLORS.length | 0];

function resize() {
  const d = Math.min(devicePixelRatio || 1, 2);
  W = innerWidth; H = innerHeight;
  cv.width = W * d; cv.height = H * d;
  ctx.setTransform(d, 0, 0, d, 0, 0);
  dust = Array.from({ length: W < 600 ? 40 : 80 }, () => ({ x: rand(0, W), y: rand(0, H), v: rand(.15, .6), r: rand(.6, 2), p: rand(0, 6) }));
}

function explode(x, y, color = pick(), power = 1) {
  const n = (W < 600 ? 80 : 140) * (calm ? .4 : 1);
  const gold = color === '#ffd56b';
  const max = Math.min(W, H) / 75 * power + 2;
  for (let i = 0; i < n; i++) {
    const a = rand(0, Math.PI * 2), v = Math.sqrt(Math.random()) * max;
    sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1,
      decay: gold ? rand(.006, .012) : rand(.01, .022),
      color: Math.random() < .1 ? '#fff' : color, size: rand(1, 2.6) });
  }
  if (sparks.length > 1800) sparks.splice(0, sparks.length - 1800);
}

function launch() {
  const ty = rand(H * .1, H * .5);
  rockets.push({ x: rand(W * .1, W * .9), y: H, vx: rand(-1, 1), vy: -Math.sqrt(2 * .12 * (H - ty)), color: pick() });
}

function line(x, y, px, py, color, size, alpha) {
  ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = size;
  ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x, y); ctx.stroke();
}

function loop(t) {
  const k = Math.min((t - last) / 16.67 || 1, 3); last = t;
  // fade old frames to leave glowing trails
  ctx.globalCompositeOperation = 'destination-out';
  ctx.globalAlpha = 1;
  ctx.fillStyle = `rgba(0,0,0,${Math.min(.22 * k, 1)})`;
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';

  for (const d of dust) {
    d.y -= d.v * k; if (d.y < 0) { d.y = H; d.x = rand(0, W); }
    ctx.globalAlpha = .25 + .35 * Math.abs(Math.sin(t / 500 + d.p));
    ctx.fillStyle = '#ffd56b';
    ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, 7); ctx.fill();
  }

  if (mode !== 'idle' && t > nextLaunch && !document.hidden) {
    launch();
    if (mode === 'intense') launch();
    nextLaunch = t + (calm ? 1500 : mode === 'intense' ? 280 : 650);
  }

  rockets = rockets.filter(r => {
    const px = r.x, py = r.y;
    r.x += r.vx * k; r.y += r.vy * k; r.vy += .12 * k;
    line(r.x, r.y, px, py, '#ffe7a6', 2.5, 1);
    if (r.vy >= -1) { explode(r.x, r.y, r.color); return false; }
    return true;
  });

  sparks = sparks.filter(p => {
    const px = p.x, py = p.y, drag = Math.pow(.97, k);
    p.vx *= drag; p.vy = p.vy * drag + .05 * k;
    p.x += p.vx * k; p.y += p.vy * k; p.life -= p.decay * k;
    if (p.life <= 0) return false;
    const twinkle = p.life < .35 && Math.random() < .4 ? .2 : 1;
    line(p.x, p.y, px, py, p.color, p.size, p.life * twinkle);
    return true;
  });
  requestAnimationFrame(loop);
}

// Original chime melody made with Web Audio, so no music file is needed
let audio, master, musicOn = true, step = 0, ticker;
const NOTES = [523, 659, 784, 1047, 880, 784, 659, 784, 587, 698, 880, 1175, 1047, 880, 784, 659];
function tone(freq, len, vol, type = 'sine') {
  const o = audio.createOscillator(), g = audio.createGain(), now = audio.currentTime;
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(vol, now);
  g.gain.exponentialRampToValueAtTime(.001, now + len);
  o.connect(g).connect(master); o.start(now); o.stop(now + len);
}
function startMusic() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  if (!audio) { audio = new AC(); master = audio.createGain(); master.connect(audio.destination); }
  if (musicOn) audio.resume();
  $('#music').hidden = false;
  clearInterval(ticker); step = 0;
  ticker = setInterval(() => {
    if (!musicOn || audio.state !== 'running') return;
    tone(NOTES[step % 16], .7, .09, 'triangle');
    if (step % 4 === 0) tone(NOTES[step % 16] / 4, 1.2, .12);
    step++;
  }, 270);
}
$('#music').onclick = () => {
  musicOn = !musicOn;
  if (audio) musicOn ? audio.resume() : audio.suspend();
  $('#music').textContent = musicOn ? '🔊 Music ON' : '🔇 Music OFF';
};

const later = (ms, fn) => timers.push(setTimeout(fn, ms));
const screen = id => document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id));

function openGift() {
  if ($('#gift').classList.contains('open')) return;
  $('#gift').classList.add('open');
  $('#open').disabled = true;
  startMusic();
  later(600, () => {
    const r = $('#gift').getBoundingClientRect();
    explode(r.left + r.width / 2, r.top + r.height * .4, '#ffd56b', 1.3);
  });
  later(1700, () => { screen(''); mode = 'intense'; });
  later(5500, () => { mode = 'calm'; screen('reveal'); $('#name').classList.add('show'); });
  later(7300, () => $('#sub').classList.add('show'));
  later(9100, () => $('#card').classList.add('show'));
  later(18000, () => screen('final'));
}

function replay() {
  timers.forEach(clearTimeout); timers = [];
  clearInterval(ticker);
  mode = 'idle'; sparks = []; rockets = [];
  document.querySelectorAll('.show').forEach(e => e.classList.remove('show'));
  $('#gift').classList.remove('open');
  $('#open').disabled = false;
  screen('intro');
}

$('#open').onclick = openGift;
$('#gift').onclick = openGift;
$('#replay').onclick = replay;
addEventListener('pointerdown', e => {
  if (mode !== 'idle' && !e.target.closest('button')) explode(e.clientX, e.clientY);
});
addEventListener('resize', resize);
resize();
requestAnimationFrame(loop);