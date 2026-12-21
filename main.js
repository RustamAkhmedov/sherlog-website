const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x, a = 0, b = 1) => Math.min(Math.max(x, a), b);
document.documentElement.classList.add('js');

/* Hero: a log runs by, the lens searches it, finds the error, then the call comes in. */
const wall = $('#wall'), stage = $('.stage'), card = $('#call');
const ERROR = "23:16:04 ERROR [research-agent] ValueError: could not convert string to float: '0,7'";
const BEFORE = 46, AFTER = 24, STOP = 2.7;
const rows = Array.from({length: BEFORE + 1 + AFTER}, (_, i) => {
  if (i === BEFORE) return ERROR;
  const r = (n) => (i * 7919 + n * 104729) % 997, s = 64 + Math.floor((i - BEFORE) / 5);
  const at = `23:${15 + Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const tokens = `tokens_in=${400 + r(1) % 600} tokens_out=${40 + r(2) % 90}`;
  return `${at} INFO  ` + [
    `[research-agent] step=${1 + r(3) % 6} tool=web_search args="pool sizing" ${tokens}`,
    `[support-agent] step=${1 + r(4) % 4} tool=crm_lookup ${tokens}`,
    `[scraper-agent] step=${1 + r(5) % 5} tool=fetch_page batch=5 ${tokens}`,
    `[support-agent] task done steps=${2 + r(6) % 4}`,
  ][r(7) % 4];
});
const ctx = wall.getContext('2d');
let W, H, S, size, cw, rowH, x0, errX, errY, R, lens, pointer = null, t0 = 0, last = 0, running = false, visible = true, hit = 0;

function measure() {
  const box = wall.getBoundingClientRect(), s = stage.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
  W = box.width; H = box.height;
  wall.width = W * dpr; wall.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  S = {l: s.left - box.left, t: s.top - box.top, w: s.width, h: s.height};
  const small = W < 760;
  size = small ? 12 : 14; rowH = small ? 24 : 28; R = small ? 74 : 104;
  ctx.font = `500 ${size}px "JetBrains Mono", monospace`; ctx.textBaseline = 'middle';
  cw = ctx.measureText('0'.repeat(50)).width / 50;
  const col = ERROR.indexOf('ValueError') + 8;
  x0 = Math.min(S.l, S.l + S.w * .46 - col * cw);
  errX = x0 + col * cw; errY = S.t + R + 12;
}
function draw(t) {
  const p = clamp(t / STOP), rest = 640 * Math.pow(1 - p, 1.7), found = p === 1;
  const y = (i) => errY + (i - BEFORE) * rowH + rest;
  ctx.clearRect(0, 0, W, H);
  rows.forEach((row, i) => {
    const at = y(i);
    if (at < -rowH || at > H + rowH) return;
    const bad = i === BEFORE;
    ctx.globalAlpha = (bad ? .9 : .07 + .17 * clamp((at - S.t + 20) / 60)) * clamp((H - at) / 140) * clamp((at - 70) / 90);
    ctx.fillStyle = bad ? '#ff8d86' : '#fafafa';
    ctx.fillText(row, x0, at);
  });
  ctx.globalAlpha = 1;
  const {x, y: ly} = lens, z = 1.55;
  ctx.save();
  ctx.beginPath(); ctx.arc(x, ly, R, 0, 7); ctx.fillStyle = '#121212'; ctx.fill(); ctx.clip();
  ctx.translate(x, ly); ctx.scale(z, z); ctx.translate(-x, -ly);
  rows.forEach((row, i) => {
    const at = y(i);
    if (Math.abs(at - ly) > R / z + rowH) return;
    if (i === BEFORE) {
      ctx.fillStyle = 'rgba(255,110,100,.16)'; ctx.fillRect(x - R, at - rowH / 2, 2 * R, rowH);
      ctx.fillStyle = '#ff8d86'; ctx.fillText(row, x0, at);
    } else {
      ctx.fillStyle = '#8a8a8a'; ctx.fillText(row.slice(0, 15), x0, at);
      ctx.fillStyle = '#d4d4d4'; ctx.fillText(row.slice(15), x0 + 15 * cw, at);
    }
  });
  ctx.restore();
  ctx.strokeStyle = '#1fd5f9'; ctx.lineCap = 'round';
  const k = Math.SQRT1_2, w = R / 11;
  ctx.lineWidth = w * 1.7; ctx.beginPath(); ctx.moveTo(x + (R + w * 1.6) * k, ly + (R + w * 1.6) * k); ctx.lineTo(x + (R * 1.62) * k, ly + (R * 1.62) * k); ctx.stroke();
  ctx.lineWidth = w * .8; ctx.beginPath(); ctx.arc(x, ly, R, 0, 7); ctx.stroke();
  if (hit) {
    const q = clamp((t - hit) / .9);
    if (q < 1) { ctx.globalAlpha = 1 - q; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, ly, R + 90 * (1 - Math.pow(1 - q, 3)), 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
  }
  return found;
}
function frame(now) {
  if (!visible) { running = false; return; }
  const dt = Math.min((now - last) / 1000, .05); last = now; t0 += dt;
  const found = t0 >= STOP;
  let tx = errX, ty = errY;
  if (pointer) { tx = pointer.x; ty = pointer.y; }
  else if (!found) { tx = S.l + S.w * (.5 + .34 * Math.sin(t0 * 2.3)); ty = S.t + S.h * (.42 + .22 * Math.sin(t0 * 3.4 + 1)); }
  tx = clamp(tx, S.l + (W < 760 ? R * .6 : R * .4), W - R * .8); ty = clamp(ty, S.t + R * .85, H - R * .7);
  const f = 1 - Math.exp(-dt * (pointer ? 11 : 6)), dx = tx - lens.x, dy = ty - lens.y;
  lens.x += dx * f; lens.y += dy * f;
  const near = Math.abs(dx) + Math.abs(dy) < .4;
  if (found && !hit && (pointer || Math.abs(dx) + Math.abs(dy) < 14)) { hit = t0; setTimeout(() => card.classList.add('on'), 450); }
  draw(t0);
  if (found && near && t0 - hit > 1) { running = false; return; }
  requestAnimationFrame(frame);
}
function run() { if (!running && !still && lens) { running = true; last = performance.now(); requestAnimationFrame(frame); } }

document.fonts.load('500 14px "JetBrains Mono"').finally(() => {
  measure();
  lens = still ? {x: errX, y: errY} : {x: S.l + S.w * .5, y: S.t + S.h * .5};
  if (still) draw(STOP); else run();
  new ResizeObserver(() => { measure(); if (still || !running) { lens = {x: errX, y: errY}; draw(Math.max(t0, STOP)); } }).observe(wall);
});
const hero = $('.hero');
if (matchMedia('(hover: hover)').matches) {
  hero.addEventListener('pointermove', (e) => { const b = wall.getBoundingClientRect(); pointer = {x: e.clientX - b.left, y: e.clientY - b.top}; run(); });
  hero.addEventListener('pointerleave', () => { pointer = null; run(); });
}
new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) run(); }).observe(hero);

/* Video, call buttons, waveform and chapters */
const video = $('#demo'), play = $('#play'), decline = $('#decline'), screen = $('.screen');
const start = (t) => {
  if (t !== undefined) video.currentTime = t;
  video.play().catch(() => {});
};
video.controls = false; play.hidden = false; decline.hidden = false;
play.addEventListener('click', () => { start(); video.focus({preventScroll: true}); });
video.addEventListener('play', () => { play.hidden = true; video.controls = true; follow(); });
video.addEventListener('pause', update);
$('#accept').addEventListener('click', (e) => { e.preventDefault(); screen.scrollIntoView({block: 'center'}); start(0); });
decline.addEventListener('click', () => {
  card.classList.add('missed'); decline.hidden = true;
  $('.card-title').textContent = 'Missed call from Sherlog';
  $('.card-text').textContent = 'The recording of the call is right below.';
  $('#accept').textContent = 'Call back'; $('#accept').focus({preventScroll: true});
});

// Loudness of the real call, and who is speaking: m = me, s = Sherlog.
const PEAKS = [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,47,99,81,99,81,94,70,67,77,79,78,37,96,82,89,57,57,7,77,78,60,68,43,93,88,73,84,87,79,74,70,89,74,81,95,83,75,61,61,63,59,41,90,92,96,94,87,76,93,50,70,85,59,74,57,57,40,56,92,89,78,68,84,0,66,94,96,99,80,80,86,80,60,79,79,57,64,63,70,85,53,51,74,51,88,69,58,77,70,0,39,73,75,87,60,1,0,0,0,15,85,96,77,85,80,80,78,76,80,99,79,76,67,58,83,54,86,72,0,61,19,79,68,76,69,54,52,85,73,71,81,66,85,83,73,31,78,72,76,36,70,99,96,76,65,86,64,66,73,86,79,77,75,84,90,44,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0];
const WHO = '..............................................mmmmmmmmmmmmsssssssssssssssssssssssssssssssssssssssssssssmmmmmmmssssssssssssssssssmmmmmmsssssssss...mmmmmmmmmmmmmmmmmmmssssssssssssssssssssssmmmmsssssssssssss................';
const wave = $('#wave'), wc = $('canvas', wave), wx = wc.getContext('2d'), range = $('input', wave);
const chapters = $$('.chapters button'), from = chapters.map((b) => Number(b.dataset.t));
let grow = still ? 1 : 0;
wave.hidden = false;
function drawWave() {
  const dpr = Math.min(devicePixelRatio || 1, 2), w = wc.clientWidth, h = wc.clientHeight;
  if (wc.width !== Math.round(w * dpr)) { wc.width = Math.round(w * dpr); wc.height = Math.round(h * dpr); }
  wx.setTransform(dpr, 0, 0, dpr, 0, 0); wx.clearRect(0, 0, w, h);
  const group = w < 600 ? 2 : 1, n = PEAKS.length / group, step = w / n, at = video.currentTime / (video.duration || 94.8) * n;
  for (let i = 0; i < n; i++) {
    const j = i * group, who = WHO[j], v = group === 2 ? Math.max(PEAKS[j], PEAKS[j + 1]) : PEAKS[j];
    const g = clamp(grow * 2 - i / n), bar = Math.max(2, v / 99 * h * (1 - Math.pow(1 - g, 3)));
    wx.globalAlpha = at === 0 || i <= at ? 1 : .32;
    wx.fillStyle = who === 's' ? '#1fd5f9' : who === 'm' ? '#fafafa' : '#4a4a4a';
    wx.beginPath(); wx.roundRect(i * step, (h - bar) / 2, Math.max(1.5, step * .5), bar, 2); wx.fill();
  }
}
function update() {
  const t = video.currentTime, end = video.duration || 94.8;
  chapters.forEach((b, i) => {
    const to = from[i + 1] ?? end;
    b.style.setProperty('--p', clamp((t - from[i]) / (to - from[i])));
    if (t >= from[i] && t < to) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
  });
  range.value = t; range.setAttribute('aria-valuetext', `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`);
  drawWave();
}
function follow() {
  update();
  if (!video.paused && !video.ended) requestAnimationFrame(follow);
}
video.addEventListener('seeked', update);
range.addEventListener('input', () => { video.currentTime = Number(range.value); drawWave(); });
range.addEventListener('change', () => start());
chapters.forEach((b, i) => b.addEventListener('click', () => {
  start(from[i]);
  if (screen.getBoundingClientRect().top < 0) screen.scrollIntoView({block: 'start'});
}));
new ResizeObserver(drawWave).observe(wc);
if (!still) new IntersectionObserver(([e], io) => {
  if (!e.isIntersecting) return;
  io.disconnect(); const s = performance.now();
  (function up(n) { grow = clamp((n - s) / 1400); drawWave(); if (grow < 1) requestAnimationFrame(up); })(s);
}, {threshold: .4}).observe(wave);

/* Scroll: the screen tips upright, the 78 tasks fill in */
const tilt = $('.frame'), count = $('#count');
const phases = $$('.phases li').map((li) => ({li, cells: $$('i', li), gate: $('svg', li)}));
let queued = false;
function onScroll() {
  queued = false;
  const vh = innerHeight, p = clamp((vh - screen.getBoundingClientRect().top) / (vh * .75)), q = 1 - Math.pow(1 - p, 2);
  tilt.style.transform = q >= 1 ? '' : `rotateX(${(1 - q) * 22}deg) scale(${.88 + .12 * q})`;
  let sum = 0;
  const box = phases.map(({li}) => li.getBoundingClientRect());
  phases.forEach(({cells, gate}, i) => {
    const f = clamp((vh * .78 - box[i].top) / (box[i].height * .95)), lit = Math.round(f * cells.length);
    sum += lit;
    cells.forEach((c, k) => { c.classList.toggle('off', k >= lit); c.classList.toggle('now', k < lit && f < 1); });
    gate.classList.toggle('off', f < 1);
  });
  count.textContent = sum;
}
if (!still) {
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } };
  addEventListener('scroll', ask, {passive: true}); addEventListener('resize', ask); onScroll();
}

/* Reveals, and the small scenes in the rules */
const seen = new IntersectionObserver((es) => es.forEach((e) => {
  if (!e.isIntersecting) return;
  e.target.classList.add('in'); if (e.target.matches('.rule')) e.target.classList.add('go');
  seen.unobserve(e.target);
}), {threshold: .25});
$$('[data-in]').forEach((el) => still ? el.classList.add('in') : seen.observe(el));
$$('.rule').forEach((el) => el.addEventListener('pointerenter', (e) => {
  if (still || e.pointerType !== 'mouse' || !el.classList.contains('go') || el.getAnimations({subtree: true}).some((a) => a.playState === 'running')) return;
  el.classList.remove('go'); void el.offsetWidth; el.classList.add('go');
}));
