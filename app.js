// 下载区：把访客系统对应的那一行设为主按钮。认不出时三个都保持主按钮。
const ua = navigator.userAgent;
const os = /Android/i.test(ua) ? "android"
  : /iPhone|iPad/i.test(ua) || (/Mac/i.test(ua) && navigator.maxTouchPoints > 1) ? null
  : /Windows/i.test(ua) ? "windows"
  : /Mac/i.test(ua) ? "mac"
  : null;
const mine = os && document.querySelector(`.platforms [data-os="${os}"]`);
if (mine) {
  mine.classList.add("mine");
  mine.parentElement.classList.add("matched");
}

// 首屏节拍柱：数量与配色和客户端播放条一致（apps/beat_bars.rs）。
const COUNT = 28;
const COLORS = [[29, 185, 84], [61, 220, 151], [53, 194, 255], [240, 193, 74], [255, 107, 74], [212, 107, 255]];
const hero = document.querySelector(".hero");
const row = hero.querySelector(".bars");
const bars = Array.from({ length: COUNT }, (_, i) => {
  const at = (i / (COUNT - 1)) * (COLORS.length - 1);
  const left = Math.min(Math.floor(at), COLORS.length - 2);
  const rgb = COLORS[left].map((a, k) => Math.round(a + (COLORS[left + 1][k] - a) * (at - left)));
  const bar = document.createElement("i");
  bar.style.setProperty("--c", `rgb(${rgb})`);
  row.append(bar);
  return bar;
});

const shown = new Array(COUNT).fill(0);
const noise = (n) => {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
};

// 模拟一段四拍节奏：低频跟底鼓，中频跟军鼓，高频跟踩镲。
function level(i, time) {
  const beat = time * 1.55;
  const step = Math.floor(beat);
  const half = Math.floor(beat * 2);
  const x = i / (COUNT - 1);
  const kick = Math.exp(-3.2 * (beat - step)) * Math.exp(-((x - 0.14) ** 2) / 0.03);
  const snare = step % 2 ? Math.exp(-3.6 * (beat - step)) * Math.exp(-((x - 0.5) ** 2) / 0.05) : 0;
  const hat = Math.exp(-4 * (beat * 2 - half)) * Math.exp(-((x - 0.84) ** 2) / 0.03);
  const drift = 0.5 + 0.5 * Math.sin(time * 0.9 + i * 0.75);
  const vary = 0.55 + 0.45 * noise(i + half * 31);
  return Math.min(1, 0.12 + 0.24 * drift + vary * (0.85 * kick + 0.8 * snare + 0.6 * hat));
}

function draw() {
  bars.forEach((bar, i) => {
    bar.style.transform = `translateY(${(1 - shown[i]) * 100}%)`;
    bar.style.opacity = 0.55 + shown[i] * 0.45;
  });
}

const still = window.matchMedia("(prefers-reduced-motion: reduce)");
const toggle = hero.querySelector(".motion");
let paused = false;
let visible = true;
let frame = 0;
let last = 0;
let clock = 0;

function tick(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  clock += dt;
  for (let i = 0; i < COUNT; i++) {
    const next = level(i, clock);
    shown[i] += (next - shown[i]) * (1 - Math.exp(-dt * (next > shown[i] ? 22 : 7)));
  }
  draw();
  frame = requestAnimationFrame(tick);
}

function update() {
  cancelAnimationFrame(frame);
  toggle.hidden = still.matches;
  if (still.matches) {
    for (let i = 0; i < COUNT; i++) shown[i] = level(i, 0.68);
    draw();
  } else if (!paused && visible) {
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
}

toggle.addEventListener("click", () => {
  paused = !paused;
  hero.classList.toggle("paused", paused);
  toggle.setAttribute("aria-label", paused ? "播放动画" : "暂停动画");
  update();
});
still.addEventListener("change", update);
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  update();
}).observe(hero);
update();
