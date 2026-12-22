/* FruitWave · 浏览器版游戏逻辑
 * 规则对齐 tvOS 版 fruitWave：90 秒 / 每果 10 分 / 0.8 秒生成 / 同屏最多 6 个 / 12 种水果
 * 输入：① 摄像头手势（MediaPipe Hand Landmarker，本地推理，画面与坐标不出浏览器）
 *       ② 鼠标 / 触控板 / 触摸（无摄像头或未授权时自动回退）
 */
(() => {
'use strict';

/* ---------------- DOM ---------------- */
const $ = (id) => document.getElementById(id);
const canvas = $('game-canvas');
const ctx = canvas.getContext('2d');
const video = $('cam-video');
const camOverlay = $('cam-overlay');
const octx = camOverlay.getContext('2d');
const cameraStack = $('camera-stack');
const camPicker = $('cam-picker');
const toastEl = $('toast');
const overlay = $('overlay');
const panelMenu = $('panel-menu');
const panelLoading = $('panel-loading');
const loadingText = $('loading-text');
const panelPause = $('panel-pause');
const panelGameover = $('panel-gameover');
const panelCamPermission = $('panel-cam-permission');
const btnPermMouse = $('btn-perm-mouse');
const btnPermBack = $('btn-perm-back');
const btnPermStandalone = $('btn-perm-standalone');
const iframeTip = $('iframe-tip');
const btnMenuStandalone = $('btn-menu-standalone');
const hudEl = $('hud');
const hudTime = $('hud-time');
const hudScore = $('hud-score');
const hudCombo = $('hud-combo');
const hudComboChip = $('hud-combo-chip');
const hudBest = $('hud-best');
const hudClapChip = $('hud-clap-chip');
const hudClap = $('hud-clap');
const hudMode = $('hud-mode');
const hudButtons = $('hud-buttons');
const btnPause = $('btn-pause');
const btnSound = $('btn-sound');
const btnFullscreen = $('btn-fullscreen');
const btnFullscreenMenu = $('btn-fullscreen-menu');
const bestMenu = $('best-menu');
const goScore = $('go-score');
const goBest = $('go-best');
const goNewRecord = $('go-new-record');

/* ---------------- 常量（对齐 fruitWave 规格） ---------------- */
const ROUND_MS = 90000;          // 90 秒一局
const SCORE_PER_FRUIT = 10;      // 每个水果 10 分
const SPAWN_MS = 800;            // 0.8 秒生成一个
const MAX_FRUITS = 6;            // 同屏最多 6 个
const COMBO_WINDOW = 0.9;        // 连击窗口（秒）
const TRAIL_MS = 140;            // 刀光轨迹时长（ms）
const MAX_JUMP_FACTOR = 0.3;     // 刀光跳点保护（相对画布高度）
const G_FACTOR = 1.9;            // 重力（相对画布高度 / 秒²）
function getScriptBase() {
  const scriptTag = document.getElementById('fruitwave-script') ||
                    document.querySelector('script[src*="fruitwave/game.js"]');
  if (scriptTag) {
    if (scriptTag.dataset && scriptTag.dataset.gameDir) {
      return new URL(scriptTag.dataset.gameDir, window.location.origin).href;
    }
    if (scriptTag.src) {
      return new URL('./', scriptTag.src).href;
    }
  }
  if (document.currentScript && document.currentScript.src) {
    return new URL('./', document.currentScript.src).href;
  }
  const path = window.location.pathname;
  const match = path.match(/^(.*\/games\/fruitwave)(\/.*)?$/);
  if (match) {
    return new URL(match[1] + '/', window.location.origin).href;
  }
  return new URL('/games/fruitwave/', window.location.origin).href;
}

const SCRIPT_BASE = getScriptBase();
const HAND_BUNDLE = new URL('vendor/vision_bundle.mjs', SCRIPT_BASE).href;
const HAND_WASM = new URL('vendor/wasm', SCRIPT_BASE).href.replace(/\/$/, '');
const HAND_MODEL = new URL('vendor/models/hand_landmarker.task', SCRIPT_BASE).href;

const CAMERA_TIMEOUT_MS = 10000;
const MODEL_STEP_TIMEOUT_MS = 8000;

// 针对第三方超清/外置/虚拟摄像头性能优化的视频流约束（640x480 @ 30fps）
// 严防 1080p/4K 导致 USB 传输抖动、WebGL 纹理上传过重及 WASM 推理线程阻塞
const CAMERA_VIDEO_CONSTRAINTS = {
  width: { ideal: 640, max: 960 },
  height: { ideal: 480, max: 540 },
  frameRate: { ideal: 30, max: 30 },
};

let detectCanvas = null;
let detectCtx = null;

// 动态降采样保护：针对固定 1080p/4K 输出且不服从 getUserMedia 约束的特殊第三方摄像头（如 OBS 虚拟摄像头、部分外置采集卡）
// 将输入帧等比等宽压缩至 480 宽以内，MediaPipe 像素处理量暴降 75% 以上，彻底杜绝帧率骤降与游戏卡顿
function getDetectSource() {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw || !vh || video.readyState < 2) return video;
  if (vw <= 640 && vh <= 480) return video;

  const targetW = 480;
  const targetH = Math.max(1, Math.round((vh / vw) * targetW));
  if (!detectCanvas) {
    detectCanvas = document.createElement('canvas');
    detectCtx = detectCanvas.getContext('2d', { willReadFrequently: false });
  }
  if (detectCanvas.width !== targetW || detectCanvas.height !== targetH) {
    detectCanvas.width = targetW;
    detectCanvas.height = targetH;
  }
  detectCtx.drawImage(video, 0, 0, targetW, targetH);
  return detectCanvas;
}

const FRUITS = [
  { name: '西瓜',   emoji: '🍉', color: '#22c55e', flesh: '#ff2d55', rind: '#15803d', seeds: true,  juice: ['#ff2a5f', '#ff477e', '#ffe4e6', '#22c55e'] },
  { name: '草莓',   emoji: '🍓', color: '#f43f5e', flesh: '#ff244a', rind: '#be123c', seeds: false, juice: ['#ff2247', '#ff6b8b', '#fff1f2', '#facc15'] },
  { name: '菠萝',   emoji: '🍍', color: '#eab308', flesh: '#facc15', rind: '#a16207', seeds: false, juice: ['#facc15', '#fde047', '#fef9c3', '#ca8a04'] },
  { name: '苹果',   emoji: '🍎', color: '#ef4444', flesh: '#fef08a', rind: '#b91c1c', seeds: true,  juice: ['#ef4444', '#fef08a', '#fee2e2', '#ffffff'] },
  { name: '橙子',   emoji: '🍊', color: '#f97316', flesh: '#fb923c', rind: '#ea580c', seeds: false, juice: ['#fb923c', '#ffedd5', '#fed7aa', '#f97316'] },
  { name: '香蕉',   emoji: '🍌', color: '#facc15', flesh: '#fef9c3', rind: '#ca8a04', seeds: false, juice: ['#fef08a', '#fef9c3', '#ffffff', '#eab308'] },
  { name: '猕猴桃', emoji: '🥝', color: '#84cc16', flesh: '#a3e635', rind: '#78350f', seeds: true,  juice: ['#84cc16', '#bef264', '#1c1917', '#ffffff'] },
  { name: '桃子',   emoji: '🍑', color: '#fb7185', flesh: '#fecdd3', rind: '#e11d48', seeds: true,  juice: ['#fb7185', '#fda4af', '#fff1f2', '#f43f5e'] },
  { name: '芒果',   emoji: '🥭', color: '#f59e0b', flesh: '#fbbf24', rind: '#d97706', seeds: false, juice: ['#fbbf24', '#fde68a', '#fffbeb', '#f59e0b'] },
  { name: '柠檬',   emoji: '🍋', color: '#fde047', flesh: '#fef08a', rind: '#eab308', seeds: false, juice: ['#fde047', '#fef08a', '#ffffff', '#ca8a04'] },
  { name: '葡萄',   emoji: '🍇', color: '#a855f7', flesh: '#d8b4fe', rind: '#7e22ce', seeds: false, juice: ['#c084fc', '#e9d5ff', '#faf5ff', '#9333ea'] },
  { name: '火龙果', emoji: '',    color: '#ec4899', flesh: '#ffffff', rind: '#db2777', seeds: true,  juice: ['#ec4899', '#f472b6', '#0f172a', '#ffffff'] },
];

/* ---------------- 状态 ---------------- */
// 全屏支持检测：iPhone Safari 没有 Fullscreen API（document.fullscreenEnabled 为 false），直接隐藏入口
const FS_SUPPORTED = document.fullscreenEnabled !== false &&
  !!(Element.prototype.requestFullscreen || Element.prototype.webkitRequestFullscreen);
let state = 'menu';            // menu | playing | paused | gameover
let mode = null;               // hand | pointer
let W = 0, H = 0, dpr = 1;
let score = 0, combo = 0, comboTimer = 0;
let remaining = ROUND_MS, spawnAcc = 0, ambientAcc = 0;
let best = 0, soundOn = true;
let pointerActive = false;
let handPresent = false, lastHandT = 0, lastDetect = 0, lastVideoTime = -1, detectErrors = 0;
let camStream = null, handLandmarker = null;
let camDevices = []; // 可用摄像头列表（授权后可见 label）
let camEpoch = 0;    // teardown 时递增，用于丢弃「迟到的」授权流
let cameraRequestSeq = 0;
const candidateStreams = new Set();
let savedCamId = '';
try { savedCamId = localStorage.getItem('fruitwave-cam') || ''; } catch (e) { /* 忽略 */ }

const fruits = [];       // 完整水果（有界：同屏最多 MAX_FRUITS）
const halves = [];       // 切开的果瓣（有界对象池，最多 40）
const particles = [];    // 果汁粒子（有界对象池，最多 120）
const splats = [];       // 果汁扩散冲击波（最多 20）
const flashes = [];      // 刀锋切割光芒（最多 12）
const pops = [];         // 得分飘字（有界对象池，最多 24）
const wallSplats = [];   // 墙面果汁喷溅效果池（最多 25）
const sparks = [];       // 刀芒斩击火花池（最多 70）
const comboBanners = []; // 连击荣耀大横幅（最多 4）
const screenShake = { intensity: 0, duration: 0, t: 0, timer: 0, x: 0, y: 0 }; // 屏幕打击感微震
let lastTickSec = -1;    // 倒计时最后 10 秒音效上一次触发秒数
let bombFlashTimer = 0;  // 炸弹爆炸全屏闪光震感倒计时
/* ---------------- 刀芒状态（支持单手/双手双刀，每只手独立滤波与轨迹） ---------------- */
function createBlade(id, color) {
  return {
    id,
    color,
    x: 0, y: 0, px: 0, py: 0, tx: 0, ty: 0,
    targetSet: false, active: false, hasPrev: false,
    speed: 0,
    gesture: 'point', // 'point' | 'chop' | 'peace' | 'fist' | 'thumbs-up'
    reachScale: 1.0,  // 手刀斩模式可达 1.35x 判定范围
    filter2d: new OneEuroFilter2D({ minCutoff: 1.5, beta: 6.5, dCutoff: 1.2 }), // 儿童小手动作幅度小：提高低速响应（1.1→1.5Hz），减少跟手延迟
    oex: new OneEuroFilter(1.2, 0.05, 1),
    oey: new OneEuroFilter(1.2, 0.05, 1),
    trail: [],
  };
}
let blades = [];

/* ---------------- 借鉴 open-source-hands：One Euro 2D 矢量滤波 ---------------- */
// 论文算法 (Casiez, Roussel & Vogel, CHI 2012)：低速时 1.1Hz 强力抑制静止手部抖动，
// 快速斩击时通过矢量速度 hypot(dx, dy) 动态提升 cutoff（延迟 < 25ms），且对角线挥砍绝不弯曲
function smoothingAlpha(cutoffHz, dt) {
  const tau = 1 / (2 * Math.PI * cutoffHz);
  return 1 / (1 + tau / dt);
}

function OneEuroFilter2D(params = {}) {
  this.minCutoff = params.minCutoff ?? 1.1;
  this.beta = params.beta ?? 5.5;
  this.dCutoff = params.dCutoff ?? 1.2;
  this.x = 0; this.y = 0;
  this.dx = 0; this.dy = 0;
  this.speed = 0;
  this.lastT = -1;
  this.initialised = false;
}
OneEuroFilter2D.prototype.reset = function () {
  this.initialised = false;
  this.dx = 0; this.dy = 0; this.speed = 0;
};
OneEuroFilter2D.prototype.filter = function (vx, vy, tMs) {
  const t = tMs / 1000;
  if (!this.initialised) {
    this.x = vx; this.y = vy;
    this.dx = 0; this.dy = 0; this.speed = 0;
    this.lastT = t;
    this.initialised = true;
    return { x: vx, y: vy, speed: 0 };
  }
  let dt = t - this.lastT;
  this.lastT = t;
  if (dt < 0.001) dt = 0.001;
  if (dt > 0.1) dt = 0.1;

  const ad = smoothingAlpha(this.dCutoff, dt);
  this.dx += ad * ((vx - this.x) / dt - this.dx);
  this.dy += ad * ((vy - this.y) / dt - this.dy);
  this.speed = Math.hypot(this.dx, this.dy);

  const screenDim = Math.max(W, H, 600);
  const cutoff = this.minCutoff + this.beta * (this.speed / screenDim);
  const a = smoothingAlpha(cutoff, dt);
  this.x += a * (vx - this.x);
  this.y += a * (vy - this.y);
  return { x: this.x, y: this.y, speed: this.speed };
};

/* 兼容旧 1D 滤波器（用于鼠标平滑兜底） */
function OneEuroFilter(minCutoff, beta, dCutoff) {
  this.minCutoff = minCutoff; this.beta = beta; this.dCutoff = dCutoff;
  this.x = null; this.dx = 0; this.lastT = 0; this.first = true;
}
OneEuroFilter.prototype.reset = function () {
  this.x = null; this.dx = 0; this.first = true;
};
OneEuroFilter.prototype.filter = function (x, t) {
  if (this.first) { this.first = false; this.x = x; this.dx = 0; this.lastT = t; return x; }
  let dt = (t - this.lastT) / 1000;
  this.lastT = t;
  if (dt <= 0) return this.x;
  if (dt > 0.25) dt = 0.25;
  const dx = (x - this.x) / dt;
  const aD = 1 / (1 + 1 / (2 * Math.PI * this.dCutoff * dt));
  this.dx = this.dx + aD * (dx - this.dx);
  const cutoff = this.minCutoff + this.beta * Math.abs(this.dx);
  const a = 1 / (1 + 1 / (2 * Math.PI * cutoff * dt));
  this.x = this.x + a * (x - this.x);
  return this.x;
};

/* ---------------- 借鉴 open-source-hands：交互舒适区 (DEFAULT_REGION) 映射 ---------------- */
// 边缘补偿：玩家在摄像头取景框 0.08~0.92 范围内即可触及游戏画布 0~100% 边缘，避免手移出摄像头丢失定位
const DEFAULT_REGION = { x0: 0.08, x1: 0.92, y0: 0.10, y1: 0.88 };

/* ---------------- 儿童小手自适应映射区 (Adaptive Region) ----------------
 * 小手离摄像头远 → 手在取景框内物理可达范围小 → 默认映射区放大倍数不足，
 * 画面上方的果实够不到。仅当手很小时（handScale < 0.26），把映射区按
 * 「实际观测到的活动范围」压缩，让小范围活动也能覆盖整个游戏画布；
 * 成人大手保持 DEFAULT_REGION 完全不变。
 */
const ADAPT_MIN_SPAN = 0.35;   // 映射区最小跨度，防止静止手时过度放大
const ADAPT_MARGIN = 0.04;     // 观测范围内缩边距，玩家不必贴到物理极限就能触及屏幕边缘
const ADAPT_KID_SCALE_LO = 0.14; // handScale ≤ 此值 → 完全自适应（儿童小手）
const ADAPT_KID_SCALE_HI = 0.26; // handScale ≥ 此值 → 保持默认（成人大手）
let obsRegion = { x0: DEFAULT_REGION.x0, x1: DEFAULT_REGION.x1, y0: DEFAULT_REGION.y0, y1: DEFAULT_REGION.y1 };
let adaptRegion = { ...DEFAULT_REGION };
let lastObsT = 0;

// 每帧用手掌原始坐标更新观测范围：向外扩张快（~0.1s），向内收缩慢（~4s），
// 避免手短暂移开就丢掉已学到的活动范围
function updateAdaptiveRegion(rawX, rawY, handScale, now) {
  lastObsT = now;
  const EX = 0.3, SH = 0.008;
  obsRegion.x0 += (rawX - obsRegion.x0) * (rawX < obsRegion.x0 ? EX : SH);
  obsRegion.x1 += (rawX - obsRegion.x1) * (rawX > obsRegion.x1 ? EX : SH);
  obsRegion.y0 += (rawY - obsRegion.y0) * (rawY < obsRegion.y0 ? EX : SH);
  obsRegion.y1 += (rawY - obsRegion.y1) * (rawY > obsRegion.y1 ? EX : SH);

  // 儿童系数：小手 → 1（全自适应），大手 → 0（保持默认），中间线性过渡
  const k = 1 - Math.max(0, Math.min(1, (handScale - ADAPT_KID_SCALE_LO) / (ADAPT_KID_SCALE_HI - ADAPT_KID_SCALE_LO)));

  // 自适应范围取「观测范围内缩边距 ∩ 默认范围」：只会压缩映射区（放大增益），
  // 且边距向内收缩，让孩子无需贴到物理极限就能触及屏幕边缘；成人大手 k=0 不受影响
  let x0 = Math.max(DEFAULT_REGION.x0, obsRegion.x0 + ADAPT_MARGIN);
  let x1 = Math.min(DEFAULT_REGION.x1, obsRegion.x1 - ADAPT_MARGIN);
  let y0 = Math.max(DEFAULT_REGION.y0, obsRegion.y0 + ADAPT_MARGIN);
  let y1 = Math.min(DEFAULT_REGION.y1, obsRegion.y1 - ADAPT_MARGIN);
  // 观测范围过窄导致区间反转时，收敛到中点再交给跨度保护
  if (x1 <= x0) { x0 = (x0 + x1) / 2; x1 = x0; }
  if (y1 <= y0) { y0 = (y0 + y1) / 2; y1 = y0; }
  // 最小跨度保护：手近乎静止时以中心对称撑开，防止映射增益爆炸
  if (x1 - x0 < ADAPT_MIN_SPAN) { const c = (x0 + x1) / 2; x0 = c - ADAPT_MIN_SPAN / 2; x1 = c + ADAPT_MIN_SPAN / 2; }
  if (y1 - y0 < ADAPT_MIN_SPAN) { const c = (y0 + y1) / 2; y0 = c - ADAPT_MIN_SPAN / 2; y1 = c + ADAPT_MIN_SPAN / 2; }

  adaptRegion.x0 = DEFAULT_REGION.x0 + (x0 - DEFAULT_REGION.x0) * k;
  adaptRegion.x1 = DEFAULT_REGION.x1 + (x1 - DEFAULT_REGION.x1) * k;
  adaptRegion.y0 = DEFAULT_REGION.y0 + (y0 - DEFAULT_REGION.y0) * k;
  adaptRegion.y1 = DEFAULT_REGION.y1 + (y1 - DEFAULT_REGION.y1) * k;
}

function resetAdaptiveRegion() {
  obsRegion = { x0: DEFAULT_REGION.x0, x1: DEFAULT_REGION.x1, y0: DEFAULT_REGION.y0, y1: DEFAULT_REGION.y1 };
  adaptRegion = { ...DEFAULT_REGION };
  lastObsT = 0;
}

function toGameScreen(normX, normY) {
  const r = adaptRegion;
  const spanX = r.x1 - r.x0, spanY = r.y1 - r.y0;
  const cx = Math.max(0, Math.min(1, spanX > 0 ? (normX - r.x0) / spanX : 0.5));
  const cy = Math.max(0, Math.min(1, spanY > 0 ? (normY - r.y0) / spanY : 0.5));
  return { x: cx * W, y: cy * H };
}

/* ---------------- 借鉴 open-source-hands：双手击掌 (Clap) 与点赞 (Thumbs-Up) 机制 ---------------- */
let clapCooldown = 0;        // 双手击掌气刃技能冷却时间 (秒)
let lastHandsDist = -1;      // 双手掌心历史间距
const sonicBlasts = [];      // 气刃合掌破全屏冲击波池
let thumbsUpTimer = 0;       // 大拇指点赞免触控开局计时
let thumbsUpHandPos = null;  // 大拇指点赞屏幕提示位置

blades = [
  createBlade(0, 'emerald'),
  createBlade(1, 'amber'),
];

/* ---------------- 颜色工具 ---------------- */
function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function hexToRgba(hex, alpha = 1) {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${alpha})`;
}
function shade(hex, k) { // k>0 变亮
  const [r, g, b] = hexToRgb(hex);
  const f = (v) => Math.round(Math.max(0, Math.min(255, v + (255 - v) * k)));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}
function shadeRgba(hex, k, alpha = 1) {
  const [r, g, b] = hexToRgb(hex);
  const f = (v) => Math.round(Math.max(0, Math.min(255, v + (255 - v) * k)));
  return `rgba(${f(r)},${f(g)},${f(b)},${alpha})`;
}
function shadeDark(hex, k) { // k>0 变暗
  const [r, g, b] = hexToRgb(hex);
  const f = (v) => Math.round(Math.max(0, Math.min(255, v * (1 - k))));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}

/* ---------------- 水果贴图预渲染（渐变立体 + 旋转动画） ---------------- */
const SPRITE_S = 320;
const SPRITE_R = 118;
const SPRITE_SCALE = SPRITE_S / (2 * SPRITE_R);
const sprites = FRUITS.map(makeSprite);

function makeSprite(f) {
  const c = document.createElement('canvas');
  c.width = c.height = SPRITE_S;
  const g = c.getContext('2d');
  const cx = SPRITE_S / 2, cy = SPRITE_S / 2;

  // 1. 柔和环境光晕（透出多汁果色，不生硬遮挡）
  const glow = g.createRadialGradient(cx, cy, SPRITE_R * 0.25, cx, cy, SPRITE_R * 0.95);
  glow.addColorStop(0, shadeRgba(f.color, 0.4, 0.25));
  glow.addColorStop(0.6, hexToRgba(f.color, 0.14));
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = glow;
  g.beginPath(); g.arc(cx, cy, SPRITE_R, 0, Math.PI * 2); g.fill();

  if (f.emoji) {
    // 2. 水果主体投影（增强立体感与悬浮感）
    g.save();
    g.shadowColor = 'rgba(0, 0, 0, 0.38)';
    g.shadowBlur = 18;
    g.shadowOffsetY = 10;
    g.font = `${Math.round(SPRITE_R * 1.58)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(f.emoji, cx, cy + SPRITE_R * 0.03);
    g.restore();

    // 3. 顶部微光弧高光（饱满多汁反光）
    const gleam = g.createRadialGradient(cx - SPRITE_R * 0.28, cy - SPRITE_R * 0.32, 2, cx - SPRITE_R * 0.25, cy - SPRITE_R * 0.28, SPRITE_R * 0.42);
    gleam.addColorStop(0, 'rgba(255,255,255,0.42)');
    gleam.addColorStop(0.6, 'rgba(255,255,255,0.12)');
    gleam.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gleam;
    g.beginPath();
    g.arc(cx - SPRITE_R * 0.25, cy - SPRITE_R * 0.25, SPRITE_R * 0.45, 0, Math.PI * 2);
    g.fill();
  } else {
    drawDragonfruit(g, cx, cy, SPRITE_R);
  }
  return c;
}

const bombSprite = makeBombSprite();

function makeBombSprite() {
  const c = document.createElement('canvas');
  c.width = c.height = SPRITE_S;
  const g = c.getContext('2d');
  const cx = SPRITE_S / 2, cy = SPRITE_S / 2 + 10;
  const r = SPRITE_R * 0.88;

  // 1. 危险红色脉冲外晕
  const aura = g.createRadialGradient(cx, cy, r * 0.4, cx, cy, r * 1.3);
  aura.addColorStop(0, 'rgba(239, 68, 68, 0.32)');
  aura.addColorStop(0.7, 'rgba(220, 38, 38, 0.1)');
  aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
  g.fillStyle = aura;
  g.beginPath();
  g.arc(cx, cy, r * 1.3, 0, Math.PI * 2);
  g.fill();

  // 2. 导火索引信绳子（弯曲麻绳）
  g.save();
  g.lineWidth = 7;
  g.lineCap = 'round';
  g.strokeStyle = '#d97706';
  g.beginPath();
  g.moveTo(cx, cy - r * 0.95);
  g.bezierCurveTo(cx + r * 0.25, cy - r * 1.25, cx - r * 0.1, cy - r * 1.48, cx + r * 0.25, cy - r * 1.62);
  g.stroke();
  // 引信编织纹理
  g.lineWidth = 2.5;
  g.strokeStyle = '#fef3c7';
  g.stroke();
  g.restore();

  // 3. 炸弹铁铸底座锁扣
  const collarGrad = g.createLinearGradient(cx - r * 0.2, 0, cx + r * 0.2, 0);
  collarGrad.addColorStop(0, '#475569');
  collarGrad.addColorStop(0.5, '#94a3b8');
  collarGrad.addColorStop(1, '#334155');
  g.fillStyle = collarGrad;
  g.beginPath();
  g.roundRect(cx - r * 0.2, cy - r * 1.08, r * 0.4, r * 0.22, 4);
  g.fill();

  // 4. 重磅黑铁球体（多层次径向渐变，极具重工业质感）
  g.save();
  g.shadowColor = 'rgba(0, 0, 0, 0.65)';
  g.shadowBlur = 24;
  g.shadowOffsetY = 14;

  const sphereGrad = g.createRadialGradient(cx - r * 0.32, cy - r * 0.38, r * 0.05, cx, cy, r);
  sphereGrad.addColorStop(0, '#64748b'); // 高光铁灰
  sphereGrad.addColorStop(0.25, '#334155'); // 中间深铁
  sphereGrad.addColorStop(0.65, '#0f172a'); // 铸铁暗色
  sphereGrad.addColorStop(1, '#020617'); // 边缘近纯黑
  g.fillStyle = sphereGrad;
  g.beginPath();
  g.arc(cx, cy, r, 0, Math.PI * 2);
  g.fill();
  g.restore();

  // 5. 球面反射高光弧
  const gleam = g.createRadialGradient(cx - r * 0.32, cy - r * 0.38, 2, cx - r * 0.28, cy - r * 0.34, r * 0.45);
  gleam.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
  gleam.addColorStop(0.5, 'rgba(255, 255, 255, 0.15)');
  gleam.addColorStop(1, 'rgba(255, 255, 255, 0)');
  g.fillStyle = gleam;
  g.beginPath();
  g.arc(cx - r * 0.28, cy - r * 0.34, r * 0.45, 0, Math.PI * 2);
  g.fill();

  // 6. 危险警示骷髅符号（醒目、威慑）
  g.save();
  g.font = `bold ${Math.round(r * 0.85)}px sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.shadowColor = 'rgba(239, 68, 68, 0.85)';
  g.shadowBlur = 12;
  g.fillStyle = '#f87171';
  g.fillText('☠️', cx, cy + r * 0.05);
  g.restore();

  return c;
}

// 火龙果手绘：艳粉果身 + 翠绿鳞尖 + 珍珠白果肉与黑芝麻籽
function drawDragonfruit(g, cx, cy, r) {
  g.save();
  g.translate(cx, cy);

  // 投影
  g.shadowColor = 'rgba(0, 0, 0, 0.4)';
  g.shadowBlur = 16;
  g.shadowOffsetY = 10;

  // 绿色鳞叶
  for (let i = 0; i < 10; i++) {
    g.save();
    g.rotate((i / 10) * Math.PI * 2);
    g.translate(0, -r * 0.85);
    const lg = g.createLinearGradient(0, -r * 0.3, 0, 0);
    lg.addColorStop(0, '#4ade80');
    lg.addColorStop(0.7, '#22c55e');
    lg.addColorStop(1, '#db2777');
    g.fillStyle = lg;
    g.beginPath();
    g.moveTo(-r * 0.16, 0);
    g.quadraticCurveTo(0, -r * 0.42, r * 0.16, 0);
    g.closePath();
    g.fill();
    g.restore();
  }
  g.shadowColor = 'transparent';

  // 饱满玫红果体
  const grad = g.createRadialGradient(-r * 0.32, -r * 0.35, r * 0.05, 0, 0, r);
  grad.addColorStop(0, '#f472b6');
  grad.addColorStop(0.45, '#ec4899');
  grad.addColorStop(1, '#be185d');
  g.fillStyle = grad;
  g.beginPath();
  g.arc(0, 0, r * 0.94, 0, Math.PI * 2);
  g.fill();

  // 表面鳞瓣纹理
  g.strokeStyle = '#fbcfe8';
  g.lineWidth = 2.5;
  for (let s = 0; s < 5; s++) {
    const a = (s / 5) * Math.PI * 2 + 0.3;
    g.beginPath();
    g.arc(Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45, r * 0.22, 0, Math.PI);
    g.stroke();
  }

  // 顶部弧面高光
  const hl = g.createRadialGradient(-r * 0.35, -r * 0.4, 0, -r * 0.35, -r * 0.4, r * 0.55);
  hl.addColorStop(0, 'rgba(255,255,255,0.6)');
  hl.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = hl;
  g.beginPath();
  g.arc(-r * 0.2, -r * 0.25, r * 0.45, 0, Math.PI * 2);
  g.fill();

  g.restore();
}

/* ---------------- 高保真 WebAudio 本地合成音效引擎（媲美《水果忍者》） ---------------- */
let audioCtx = null;
let lastWhooshT = 0;
let lastTossT = 0;

function ensureAudio() {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
  } catch (e) { /* 忽略 */ }
}

// 1. 刀锋空中破空呼啸声 (Whoosh / Swoosh)
function playWhoosh(speed = 800) {
  if (!soundOn || !audioCtx) return;
  const now = performance.now();
  if (now - lastWhooshT < 100) return;
  lastWhooshT = now;
  const t = audioCtx.currentTime;
  const dur = 0.12;
  const buf = audioCtx.createBuffer(1, Math.floor(audioCtx.sampleRate * dur), audioCtx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    const k = i / data.length;
    data[i] = (Math.random() * 2 - 1) * Math.sin(k * Math.PI);
  }
  const src = audioCtx.createBufferSource();
  src.buffer = buf;
  const bp = audioCtx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.Q.value = 2.4;
  const baseFreq = 500 + Math.min(speed, 2000) * 0.45;
  bp.frequency.setValueAtTime(baseFreq * 0.7, t);
  bp.frequency.exponentialRampToValueAtTime(baseFreq * 2.2, t + 0.04);
  bp.frequency.exponentialRampToValueAtTime(baseFreq * 0.5, t + dur);

  const g = audioCtx.createGain();
  const vol = Math.min(0.28, 0.12 + (speed / 2400) * 0.16);
  g.gain.setValueAtTime(0.001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.03);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);

  src.connect(bp);
  bp.connect(g);
  g.connect(audioCtx.destination);
  src.start(t);
  src.stop(t + dur);
}

// 2. 多汁爆裂切碎复合音 (Sharp Metallic Cut + Juicy Squish Burst + Visceral Body Thud)
function playJuicySlice(fi, comboCount) {
  if (!soundOn || !audioCtx) return;
  const t = audioCtx.currentTime;

  // ① 极快金属刀刃切入咔嚓声 (Crisp metallic sheen, 0.035s)
  const oEdge = audioCtx.createOscillator();
  const gEdge = audioCtx.createGain();
  oEdge.type = 'triangle';
  const edgeBase = 2200 + (fi % 4) * 240;
  oEdge.frequency.setValueAtTime(edgeBase, t);
  oEdge.frequency.exponentialRampToValueAtTime(500, t + 0.035);
  gEdge.gain.setValueAtTime(0.22, t);
  gEdge.gain.exponentialRampToValueAtTime(0.001, t + 0.035);
  oEdge.connect(gEdge);
  gEdge.connect(audioCtx.destination);
  oEdge.start(t);
  oEdge.stop(t + 0.04);

  // ② 多汁肉质挤压爆浆声 (Wet pulp squirt & burst)
  const squishDur = 0.13;
  const sBuf = audioCtx.createBuffer(1, Math.floor(audioCtx.sampleRate * squishDur), audioCtx.sampleRate);
  const sData = sBuf.getChannelData(0);
  for (let i = 0; i < sData.length; i++) {
    const k = i / sData.length;
    sData[i] = (Math.random() * 2 - 1) * Math.pow(1 - k, 1.6);
  }
  const sSrc = audioCtx.createBufferSource();
  sSrc.buffer = sBuf;
  const sFilter = audioCtx.createBiquadFilter();
  sFilter.type = 'bandpass';
  const centerF = 750 + fi * 60;
  sFilter.frequency.setValueAtTime(centerF * 1.5, t);
  sFilter.frequency.exponentialRampToValueAtTime(centerF * 0.6, t + squishDur);
  sFilter.Q.value = 1.8;

  const sGain = audioCtx.createGain();
  sGain.gain.setValueAtTime(0.5, t);
  sGain.gain.exponentialRampToValueAtTime(0.001, t + squishDur);
  sSrc.connect(sFilter);
  sFilter.connect(sGain);
  sGain.connect(audioCtx.destination);
  sSrc.start(t);
  sSrc.stop(t + squishDur);

  // ③ 低频肉质冲击破裂 (Visceral flesh thud)
  const oThud = audioCtx.createOscillator();
  const gThud = audioCtx.createGain();
  oThud.type = 'sine';
  oThud.frequency.setValueAtTime(145, t);
  oThud.frequency.exponentialRampToValueAtTime(42, t + 0.08);
  gThud.gain.setValueAtTime(0.35, t);
  gThud.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
  oThud.connect(gThud);
  gThud.connect(audioCtx.destination);
  oThud.start(t);
  oThud.stop(t + 0.09);

  // ④ 连击音调鸣响（阶梯升调，连击越高音色越清亮）
  if (comboCount > 1) {
    const oCombo = audioCtx.createOscillator();
    const gCombo = audioCtx.createGain();
    const cFreq = (520 + (comboCount % 8) * 80) * Math.pow(2, Math.min(comboCount, 10) / 14);
    oCombo.type = 'sine';
    oCombo.frequency.setValueAtTime(cFreq, t + 0.02);
    oCombo.frequency.exponentialRampToValueAtTime(cFreq * 1.25, t + 0.12);
    gCombo.gain.setValueAtTime(0.001, t);
    gCombo.gain.linearRampToValueAtTime(0.18, t + 0.03);
    gCombo.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    oCombo.connect(gCombo);
    gCombo.connect(audioCtx.destination);
    oCombo.start(t);
    oCombo.stop(t + 0.18);
  }
}

// 3. 水果出场抛物升空音 (Fruit Launch Whoosh)
function playFruitToss() {
  if (!soundOn || !audioCtx) return;
  const now = performance.now();
  if (now - lastTossT < 220) return;
  lastTossT = now;
  const t = audioCtx.currentTime;
  const dur = 0.15;
  const o = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(180, t);
  o.frequency.exponentialRampToValueAtTime(75, t + dur);
  g.gain.setValueAtTime(0.001, t);
  g.gain.linearRampToValueAtTime(0.15, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g);
  g.connect(audioCtx.destination);
  o.start(t);
  o.stop(t + dur);
}

// 4. 连击太鼓重击与和风庆贺声 (Taiko Drum Strike & Chime Fanfare)
function playComboFanfare(comboCount) {
  if (!soundOn || !audioCtx) return;
  const t = audioCtx.currentTime;

  // 太鼓重击 (Taiko Deep Bass Strike)
  const oDrum = audioCtx.createOscillator();
  const gDrum = audioCtx.createGain();
  oDrum.type = 'sine';
  oDrum.frequency.setValueAtTime(110, t);
  oDrum.frequency.exponentialRampToValueAtTime(36, t + 0.32);
  gDrum.gain.setValueAtTime(0.55, t);
  gDrum.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
  oDrum.connect(gDrum);
  gDrum.connect(audioCtx.destination);
  oDrum.start(t);
  oDrum.stop(t + 0.36);

  // 和风铜锣 / 五声音阶鸣响
  const notes = comboCount >= 5 ? [523, 659, 784, 1046] : [587, 880];
  notes.forEach((freq, idx) => {
    const oBell = audioCtx.createOscillator();
    const gBell = audioCtx.createGain();
    const t0 = t + idx * 0.07;
    oBell.type = 'triangle';
    oBell.frequency.setValueAtTime(freq, t0);
    gBell.gain.setValueAtTime(0.001, t0);
    gBell.gain.linearRampToValueAtTime(0.18, t0 + 0.02);
    gBell.gain.exponentialRampToValueAtTime(0.001, t0 + 0.45);
    oBell.connect(gBell);
    gBell.connect(audioCtx.destination);
    oBell.start(t0);
    oBell.stop(t0 + 0.46);
  });
}

// 5. 倒计时警报滴答声 (Countdown Tick)
function playTick(urgent = false) {
  if (!soundOn || !audioCtx) return;
  const t = audioCtx.currentTime;
  const o = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(urgent ? 1050 : 780, t);
  o.frequency.exponentialRampToValueAtTime(200, t + 0.035);
  g.gain.setValueAtTime(urgent ? 0.22 : 0.14, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.035);
  o.connect(g);
  g.connect(audioCtx.destination);
  o.start(t);
  o.stop(t + 0.04);
}

// 6. 游戏结束铜锣鸣响 (Authentic Gong)
function playGameOverGong() {
  if (!soundOn || !audioCtx) return;
  const t = audioCtx.currentTime;
  const gongFreqs = [110, 175, 260, 395, 580];
  gongFreqs.forEach((freq, i) => {
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = i === 0 ? 'sine' : 'triangle';
    o.frequency.setValueAtTime(freq, t);
    const initialVol = 0.35 / (i + 1);
    g.gain.setValueAtTime(initialVol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 2.2);
    o.connect(g);
    g.connect(audioCtx.destination);
    o.start(t);
    o.stop(t + 2.3);
  });
}

// 7. 双手合十气刃爆破音效（Sub-Bass 次声冲击波 + 白噪刀风 + 高频清鸣）
function playClapSonicBlast() {
  if (!soundOn || !audioCtx) return;
  const t = audioCtx.currentTime;

  // ① 低频次声爆破冲击（冲击震颤）
  const osc = audioCtx.createOscillator();
  const oscGain = audioCtx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(160, t);
  osc.frequency.exponentialRampToValueAtTime(34, t + 0.45);
  oscGain.gain.setValueAtTime(0.65, t);
  oscGain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
  osc.connect(oscGain);
  oscGain.connect(audioCtx.destination);
  osc.start(t);
  osc.stop(t + 0.52);

  // ② 气刃撕裂爆风（呼啸扩散）
  try {
    const bufferSize = Math.floor(audioCtx.sampleRate * 0.35);
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (audioCtx.sampleRate * 0.08));
    }
    const noise = audioCtx.createBufferSource();
    noise.buffer = buffer;
    const noiseFilter = audioCtx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.setValueAtTime(1400, t);
    noiseFilter.frequency.exponentialRampToValueAtTime(280, t + 0.35);
    const noiseGain = audioCtx.createGain();
    noiseGain.gain.setValueAtTime(0.48, t);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(audioCtx.destination);
    noise.start(t);
  } catch (e) {}

  // ③ 高频剑鸣清音（余音绕梁）
  const chime = audioCtx.createOscillator();
  const chimeGain = audioCtx.createGain();
  chime.type = 'triangle';
  chime.frequency.setValueAtTime(880, t);
  chime.frequency.exponentialRampToValueAtTime(1760, t + 0.1);
  chime.frequency.exponentialRampToValueAtTime(520, t + 0.6);
  chimeGain.gain.setValueAtTime(0.24, t);
  chimeGain.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
  chime.connect(chimeGain);
  chimeGain.connect(audioCtx.destination);
  chime.start(t);
  chime.stop(t + 0.62);
}

// 8. 大拇指点赞免触控开始确认音
function playThumbsUpChime() {
  if (!soundOn || !audioCtx) return;
  const t = audioCtx.currentTime;
  const freqs = [523.25, 659.25, 783.99, 1046.50];
  freqs.forEach((freq, idx) => {
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(freq, t + idx * 0.06);
    g.gain.setValueAtTime(0.18, t + idx * 0.06);
    g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.06 + 0.4);
    o.connect(g);
    g.connect(audioCtx.destination);
    o.start(t + idx * 0.06);
    o.stop(t + idx * 0.06 + 0.42);
  });
}

// 9. 炸弹起飞低鸣声
function playBombToss() {
  if (!soundOn || !audioCtx) return;
  const now = performance.now();
  if (now - lastTossT < 180) return;
  lastTossT = now;
  const t = audioCtx.currentTime;
  const o = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(130, t);
  o.frequency.exponentialRampToValueAtTime(45, t + 0.22);
  g.gain.setValueAtTime(0.001, t);
  g.gain.linearRampToValueAtTime(0.18, t + 0.03);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
  o.connect(g);
  g.connect(audioCtx.destination);
  o.start(t);
  o.stop(t + 0.24);
}

// 10. 炸弹剧烈爆炸复合重音（次声重低音 + 真实爆破白噪 + 金属震荡）
function playBombExplosion() {
  if (!soundOn || !audioCtx) return;
  const t = audioCtx.currentTime;

  // ① 极低频地动山摇重低音
  const oBoom = audioCtx.createOscillator();
  const gBoom = audioCtx.createGain();
  oBoom.type = 'sawtooth';
  oBoom.frequency.setValueAtTime(160, t);
  oBoom.frequency.exponentialRampToValueAtTime(26, t + 0.55);
  gBoom.gain.setValueAtTime(0.72, t);
  gBoom.gain.exponentialRampToValueAtTime(0.001, t + 0.58);
  oBoom.connect(gBoom);
  gBoom.connect(audioCtx.destination);
  oBoom.start(t);
  oBoom.stop(t + 0.6);

  // ② 剧烈白噪爆炸冲击
  try {
    const dur = 0.5;
    const buf = audioCtx.createBuffer(1, Math.floor(audioCtx.sampleRate * dur), audioCtx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      const k = i / data.length;
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - k, 1.4);
    }
    const src = audioCtx.createBufferSource();
    src.buffer = buf;
    const lp = audioCtx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1200, t);
    lp.frequency.exponentialRampToValueAtTime(80, t + dur);
    const gNoise = audioCtx.createGain();
    gNoise.gain.setValueAtTime(0.75, t);
    gNoise.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(lp);
    lp.connect(gNoise);
    gNoise.connect(audioCtx.destination);
    src.start(t);
  } catch (e) {}

  // ③ 刺耳金属爆碎脆鸣
  const oMetal = audioCtx.createOscillator();
  const gMetal = audioCtx.createGain();
  oMetal.type = 'square';
  oMetal.frequency.setValueAtTime(850, t);
  oMetal.frequency.exponentialRampToValueAtTime(90, t + 0.18);
  gMetal.gain.setValueAtTime(0.3, t);
  gMetal.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
  oMetal.connect(gMetal);
  gMetal.connect(audioCtx.destination);
  oMetal.start(t);
  oMetal.stop(t + 0.2);
}

/* ---------------- 背景果汁喷溅与流淌系统（经典街机木墙水渍） ---------------- */
function addWallSplat(x, y, fi) {
  const f = FRUITS[fi] || FRUITS[0];
  const color = fi === -1 ? 'rgba(20, 20, 25, 0.78)' : (f.flesh || f.color);
  const baseR = fruitRadius() * (fi === -1 ? 1.6 : (1.1 + Math.random() * 0.45));
  const drips = [];
  const dripCount = (Math.random() * 3 + 1) | 0;
  for (let d = 0; d < dripCount; d++) {
    drips.push({
      x: x + (Math.random() - 0.5) * baseR * 0.7,
      y: y + Math.random() * baseR * 0.25,
      len: 0,
      maxLen: baseR * (0.8 + Math.random() * 1.6),
      speed: H * (0.045 + Math.random() * 0.08),
      r: 2.2 + Math.random() * 2.5,
    });
  }
  const spots = [];
  const spotCount = 6 + ((Math.random() * 6) | 0);
  for (let s = 0; s < spotCount; s++) {
    const a = Math.random() * Math.PI * 2;
    const dist = baseR * (0.6 + Math.random() * 0.85);
    spots.push({
      x: x + Math.cos(a) * dist,
      y: y + Math.sin(a) * dist,
      r: baseR * (0.12 + Math.random() * 0.18),
    });
  }

  wallSplats.push({
    x, y,
    r: baseR,
    color,
    drips,
    spots,
    t: 0,
    life: 12.0,
  });

  if (wallSplats.length > 25) wallSplats.shift();
}

function updateWallSplats(dt) {
  for (let i = wallSplats.length - 1; i >= 0; i--) {
    const s = wallSplats[i];
    s.t += dt;
    if (s.t >= s.life) {
      wallSplats.splice(i, 1);
      continue;
    }
    for (const d of s.drips) {
      if (d.len < d.maxLen) d.len = Math.min(d.maxLen, d.len + d.speed * dt);
    }
  }
}

function drawWallSplats() {
  for (const s of wallSplats) {
    const remainRatio = 1 - s.t / s.life;
    const alpha = Math.min(0.52, remainRatio * 0.52);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = s.color;

    // 核心泼溅斑块（多点融合柔化果汁浆液）
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r * 0.75, 0, Math.PI * 2);
    ctx.arc(s.x + s.r * 0.2, s.y - s.r * 0.15, s.r * 0.55, 0, Math.PI * 2);
    ctx.arc(s.x - s.r * 0.18, s.y + s.r * 0.2, s.r * 0.5, 0, Math.PI * 2);
    ctx.fill();

    // 周围散溅水珠
    for (const sp of s.spots) {
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 沿墙面向下滴淌的液滴
    ctx.strokeStyle = s.color;
    ctx.lineCap = 'round';
    for (const d of s.drips) {
      if (d.len > 0.5) {
        ctx.lineWidth = d.r * 1.5;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x, d.y + d.len);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(d.x, d.y + d.len, d.r * 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}

/* ---------------- 刀光火花星芒系统 ---------------- */
function spawnSparks(x, y, count, color = '#ffe14d', speedScale = 1) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = W * (0.06 + 0.18 * Math.random()) * speedScale;
    sparks.push({
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - H * (0.02 + 0.08 * Math.random()),
      color,
      r: 1.6 + Math.random() * 2.4,
      t: 0,
      life: 0.25 + Math.random() * 0.22,
    });
  }
  while (sparks.length > 70) sparks.shift();
}

function updateSparks(dt) {
  for (let i = sparks.length - 1; i >= 0; i--) {
    const sp = sparks[i];
    sp.t += dt;
    if (sp.t >= sp.life) {
      sparks.splice(i, 1);
      continue;
    }
    sp.x += sp.vx * dt;
    sp.y += sp.vy * dt;
    sp.vy += G_FACTOR * H * 0.3 * dt;
    sp.vx *= 0.93;
  }
}

function drawSparks() {
  for (const sp of sparks) {
    const k = sp.t / sp.life;
    ctx.save();
    ctx.globalAlpha = 1 - k;
    ctx.fillStyle = sp.color;
    ctx.shadowColor = sp.color;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, sp.r * (1 - k * 0.6), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/* ---------------- 打击感屏幕微震 ---------------- */
function triggerScreenShake(intensity = 4, duration = 0.12) {
  screenShake.intensity = Math.max(screenShake.intensity, intensity);
  screenShake.duration = duration;
  screenShake.t = 0;
}

function updateScreenShake(dt) {
  if (screenShake.t < screenShake.duration) {
    screenShake.t += dt;
    const progress = screenShake.t / screenShake.duration;
    const cur = screenShake.intensity * (1 - progress);
    const a = Math.random() * Math.PI * 2;
    screenShake.x = Math.cos(a) * cur;
    screenShake.y = Math.sin(a) * cur;
  } else {
    screenShake.x = 0;
    screenShake.y = 0;
    screenShake.intensity = 0;
  }
}

/* ---------------- 连击荣耀爆破大横幅 ---------------- */
function spawnComboBanner(count, x, y) {
  let title = `💥 ${count} 连击!`;
  let sub = `+${count * 10} 分`;
  let col = '#fbbf24';
  if (count >= 5) {
    title = `⚡ 超神 ${count} 连击!`;
    sub = `UNBELIEVABLE COMBO!`;
    col = '#f43f5e';
  } else if (count >= 4) {
    title = `🔥 ${count} 连击狂暴!`;
    sub = `GREAT COMBO!`;
    col = '#f97316';
  }
  comboBanners.push({
    text: title,
    subText: sub,
    x: Math.max(W * 0.25, Math.min(W * 0.75, x)),
    y: Math.max(H * 0.25, Math.min(H * 0.6, y)),
    color: col,
    t: 0,
    life: 1.1,
  });
  while (comboBanners.length > 4) comboBanners.shift();
}

function updateComboBanners(dt) {
  for (let i = comboBanners.length - 1; i >= 0; i--) {
    const cb = comboBanners[i];
    cb.t += dt;
    if (cb.t >= cb.life) {
      comboBanners.splice(i, 1);
      continue;
    }
    cb.y -= 28 * dt;
  }
}

function drawComboBanners(now) {
  for (const cb of comboBanners) {
    const k = cb.t / cb.life;
    const alpha = Math.max(0, 1 - Math.pow(k, 2));
    const scale = k < 0.2 ? (k / 0.2) * 1.25 : 1.25 - 0.25 * ((k - 0.2) / 0.8);
    ctx.save();
    ctx.translate(cb.x, cb.y);
    ctx.scale(scale, scale);
    ctx.globalAlpha = alpha;

    // 旋转星芒光晕
    ctx.save();
    ctx.rotate((now / 1000) * 1.5);
    ctx.strokeStyle = cb.color;
    ctx.lineWidth = 2;
    for (let r = 0; r < 8; r++) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      const ra = (r / 8) * Math.PI * 2;
      ctx.lineTo(Math.cos(ra) * 55, Math.sin(ra) * 55);
      ctx.stroke();
    }
    ctx.restore();

    // 徽章背景
    ctx.shadowColor = cb.color;
    ctx.shadowBlur = 18;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.strokeStyle = cb.color;
    ctx.lineWidth = 2.5;
    const bw = 180, bh = 54;
    ctx.beginPath();
    ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 27);
    ctx.fill();
    ctx.stroke();

    // 文字
    ctx.font = '800 20px Inter, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.shadowBlur = 4;
    ctx.fillText(cb.text, 0, -4);

    ctx.font = '700 13px Inter, -apple-system, sans-serif';
    ctx.fillStyle = cb.color;
    ctx.fillText(cb.subText, 0, 15);

    ctx.restore();
  }
}

/* ---------------- 几何 / 生成 / 碰撞 ---------------- */
function fruitRadius() { return Math.max(52, Math.min(128, H * 0.11)); }

function spawnFruit(customX = null, customVx = null, customVy = null) {
  const fi = (Math.random() * FRUITS.length) | 0;
  const r = fruitRadius();
  const x = customX !== null ? customX : W * (0.15 + 0.7 * Math.random());
  const vx = customVx !== null ? customVx : W * (Math.random() - 0.5) * 0.32;
  // 基础向上初速度提升约 30.4%（对应滞空上升高度增加 70%）
  const vy = customVy !== null ? customVy : -H * (1.38 + 0.68 * Math.random());
  fruits.push({
    isBomb: false,
    fi,
    x,
    y: H + r * 1.4,
    vx,
    vy,
    r,
    rot: Math.random() * Math.PI * 2,
    vr: (Math.random() - 0.5) * 7,
  });
  if (state === 'playing') playFruitToss();
}

function spawnBomb(customX = null, customVx = null, customVy = null) {
  const r = fruitRadius() * 0.95;
  const x = customX !== null ? customX : W * (0.2 + 0.6 * Math.random());
  const vx = customVx !== null ? customVx : W * (Math.random() - 0.5) * 0.28;
  const vy = customVy !== null ? customVy : -H * (1.35 + 0.65 * Math.random());
  fruits.push({
    isBomb: true,
    fi: -1,
    x,
    y: H + r * 1.4,
    vx,
    vy,
    r,
    rot: Math.random() * Math.PI * 2,
    vr: (Math.random() - 0.5) * 5,
  });
  if (state === 'playing') playBombToss();
}

function drawBomb(f, s, now) {
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.rotate(f.rot);
  ctx.drawImage(bombSprite, -s, -s, s * 2, s * 2);

  // 导火索引信燃烧火花 (Sizzling Fuse Sparks)
  const scale = s / (SPRITE_R * 0.88);
  const fuseTipX = 0.25 * (SPRITE_R * 0.88) * scale;
  const fuseTipY = (-1.62 * (SPRITE_R * 0.88) + 10) * scale;

  ctx.translate(fuseTipX, fuseTipY);
  const sparkCount = 3 + ((Math.random() * 3) | 0);
  for (let i = 0; i < sparkCount; i++) {
    const sa = Math.random() * Math.PI * 2;
    const sDist = (Math.random() * 7 + 3) * (s / 70);
    const sr = (Math.random() * 2.2 + 1.2) * (s / 70);
    ctx.fillStyle = i % 2 === 0 ? '#fef08a' : '#f97316';
    ctx.shadowColor = '#ef4444';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(Math.cos(sa) * sDist, Math.sin(sa) * sDist, sr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function spawnFruitWave(progress = 0) {
  // 随游戏进程推进（0.0 开局 -> 1.0 终局），同屏上限与波次密度动态攀升
  const maxAllowed = Math.floor(6 + progress * 8); // 从 6 个提升至 14 个
  if (fruits.length >= maxAllowed) return;

  let waveCount = 1;
  const roll = Math.random();
  if (progress < 0.25) {
    // 0~22 秒：以单果为主（75%），偶尔双果齐出（25%）
    waveCount = roll < 0.25 ? 2 : 1;
  } else if (progress < 0.55) {
    // 23~50 秒：1~3 个水果组合抛出
    waveCount = roll < 0.35 ? 1 : (roll < 0.82 ? 2 : 3);
  } else if (progress < 0.80) {
    // 50~72 秒：2~4 个密集并发抛射
    waveCount = roll < 0.35 ? 2 : (roll < 0.82 ? 3 : 4);
  } else {
    // 冲刺阶段（最后 18 秒狂潮）：2~5 个成波次爆发密集齐发！
    waveCount = roll < 0.20 ? 2 : (roll < 0.65 ? 3 : (roll < 0.90 ? 4 : 5));
  }

  waveCount = Math.min(waveCount, maxAllowed - fruits.length);
  if (waveCount <= 0) return;

  // 炸弹生成判定：热身期过后（progress > 0.16 即约 15 秒后），同屏最多 1 颗炸弹，受概率控制随波次混入
  let bombSlot = -1;
  const activeBombs = fruits.filter(f => f.isBomb).length;
  if (progress > 0.16 && activeBombs === 0) {
    const bombChance = progress < 0.4 ? 0.22 : (progress < 0.7 ? 0.32 : 0.40);
    if (Math.random() < bombChance) {
      bombSlot = (Math.random() * waveCount) | 0;
    }
  }

  // 抛出位置在水平宽度上错开，带向中轴微聚拢的自然抛物线
  const slotWidth = 0.75 / Math.max(1, waveCount);
  const offsetBase = 0.12 + Math.random() * 0.08;
  for (let i = 0; i < waveCount; i++) {
    const slotX = W * (offsetBase + (i + 0.2 + Math.random() * 0.6) * slotWidth);
    const clampedX = Math.max(W * 0.12, Math.min(W * 0.88, slotX));
    const centerBias = (W * 0.5 - clampedX) / W;
    const vx = centerBias * W * (0.16 + Math.random() * 0.22) + W * (Math.random() - 0.5) * 0.12;
    // 水果抛射高度增加 70%，进入中上空绝佳挥砍区域
    const vy = -H * (1.35 + 0.68 * Math.random());
    if (i === bombSlot) {
      spawnBomb(clampedX, vx, vy);
    } else {
      spawnFruit(clampedX, vx, vy);
    }
  }
}

// 线段（刀光上一帧→当前帧）与水果圆的相交检测，保证重复命中不重复计分
function segCircle(x0, y0, x1, y1, cx, cy, r) {
  const dx = x1 - x0, dy = y1 - y0;
  const l2 = dx * dx + dy * dy;
  if (l2 < 1e-6) return Math.hypot(cx - x0, cy - y0) <= r;
  let t = ((cx - x0) * dx + (cy - y0) * dy) / l2;
  t = Math.max(0, Math.min(1, t));
  const px = x0 + t * dx, py = y0 + t * dy;
  return Math.hypot(cx - px, cy - py) <= r;
}

function applyCut(x0, y0, x1, y1, cutter) {
  const reach = (cutter && cutter.reachScale) ? cutter.reachScale : 1.0;
  for (let i = fruits.length - 1; i >= 0; i--) {
    if (segCircle(x0, y0, x1, y1, fruits[i].x, fruits[i].y, fruits[i].r * reach)) {
      if (fruits[i].isBomb) {
        detonateBomb(i, cutter);
      } else {
        sliceFruit(i, cutter);
      }
    }
  }
}

function detonateBomb(i, cutter) {
  const f = fruits[i];
  fruits.splice(i, 1);

  // 1. 触发次声级震耳爆破音
  playBombExplosion();

  // 2. 强震屏与全屏红白闪光
  triggerScreenShake(26, 0.65);
  bombFlashTimer = 0.45;

  // 3. 墙面浓厚黑焦炭焦灼痕迹
  addWallSplat(f.x, f.y, -1);

  // 4. 强力烈焰冲击波圆环
  splats.push({
    x: f.x, y: f.y,
    r: f.r * 0.35,
    maxR: f.r * 4.4,
    color: '#ef4444',
    life: 0.52,
    t: 0,
  });

  // 5. 烈火浓烟粒子喷涌
  for (let p = 0; p < 45; p++) {
    const a = Math.random() * Math.PI * 2;
    const sp = W * (0.07 + 0.35 * Math.random());
    const isFire = Math.random() < 0.62;
    particles.push({
      x: f.x, y: f.y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - H * (0.05 + 0.16 * Math.random()),
      t: 0,
      life: 0.45 + 0.42 * Math.random(),
      r: (isFire ? 3.5 : 5.8) + 4.2 * Math.random(),
      color: isFire ? (Math.random() < 0.5 ? '#f97316' : '#ef4444') : '#334155',
    });
  }

  // 6. 铁壳碎屑与高能金黄星芒
  spawnSparks(f.x, f.y, 35, '#fbbf24', 2.2);

  // 7. 惩罚扣分与连击打断
  score = Math.max(0, score - 10);
  combo = 0;
  comboTimer = 0;

  // 8. 红色警告飘字
  pops.push({
    x: f.x,
    y: f.y,
    text: '-10 💣',
    color: '#ef4444',
    t: 0,
  });

  // 9. 炸弹震波向外推开同屏附近的水果
  for (const other of fruits) {
    const ddx = other.x - f.x, ddy = other.y - f.y;
    const dist = Math.hypot(ddx, ddy) || 1;
    if (dist < W * 0.48) {
      const force = (1 - dist / (W * 0.48)) * W * 0.32;
      other.vx += (ddx / dist) * force;
      other.vy += (ddy / dist) * force - H * 0.08;
    }
  }

  toast('💥 警告！误切炸弹，连击清零 -10分！', 2200);
}

// 借鉴 open-source-hands：双手合十全屏气刃爆破 (Clap Shockwave)
function triggerClapBlast() {
  playClapSonicBlast();
  triggerScreenShake(8.5, 0.35);
  sonicBlasts.push({
    x: W / 2, y: H / 2,
    r: 20, maxR: Math.hypot(W, H) * 0.72,
    t: 0, life: 0.65,
  });
  let cutCount = 0;
  let defusedBombs = 0;
  for (let i = fruits.length - 1; i >= 0; i--) {
    if (fruits[i].isBomb) {
      // 气刃可安全消解炸弹引信，消除同屏炸弹隐患！
      const bomb = fruits[i];
      fruits.splice(i, 1);
      spawnSparks(bomb.x, bomb.y, 22, '#38bdf8', 1.6);
      pops.push({ x: bomb.x, y: bomb.y, text: '💣 气刃化解', color: '#38bdf8', t: 0 });
      defusedBombs++;
    } else {
      sliceFruit(i, { ...blades[0], hasPrev: true, px: fruits[i].x - 10, py: fruits[i].y, x: fruits[i].x + 10, y: fruits[i].y });
      cutCount++;
    }
  }
  if (cutCount > 0 || defusedBombs > 0) {
    if (cutCount > 0) spawnComboBanner(Math.max(cutCount, 3), W / 2, H * 0.35);
    const bombMsg = defusedBombs > 0 ? ` + 化解 ${defusedBombs} 枚炸弹` : '';
    toast(`👏 双手合十 · 气刃爆发！狂斩 ${cutCount} 颗水果${bombMsg}！`, 3000);
  } else {
    toast(`👏 双手合十 · 气刃爆发！`, 2000);
  }
}

function sliceFruit(i, cutter) {
  const f = fruits[i];
  fruits.splice(i, 1);
  const fruitMeta = FRUITS[f.fi] || FRUITS[0];

  const c = cutter || blades[0];
  const cdx = (c && c.hasPrev) ? (c.x - c.px) : (f.vx || 1);
  const cdy = (c && c.hasPrev) ? (c.y - c.py) : (f.vy || 0);
  const clen = Math.hypot(cdx, cdy) || 1;
  const cutAngle = Math.atan2(cdy, cdx);
  // 法向矢量（垂直于切割刀线分离）
  const nx = -cdy / clen;
  const ny = cdx / clen;
  const pushSpeed = W * (0.09 + Math.random() * 0.05);

  // 严格沿切割刀线法向垂直蹦出，带真实剖切角度
  for (const side of [-1, 1]) {
    halves.push({
      x: f.x, y: f.y,
      vx: f.vx * 0.35 + side * nx * pushSpeed,
      vy: f.vy * 0.35 + side * ny * pushSpeed - H * 0.03,
      r: f.r, rot: cutAngle,
      vr: side * (Math.random() * 4 + 3.5),
      fi: f.fi,
      side,
    });
  }

  // 1. 多汁高频果汁粒子（带重力与速度拉伸水滴）
  spawnParticles(f.x, f.y, f.fi);

  // 2. 背景木墙果汁流淌印迹（经典街机水渍）
  addWallSplat(f.x, f.y, f.fi);

  // 3. 刀光切割碰撞星芒火花
  spawnSparks(f.x, f.y, 14, fruitMeta.color, 1.2);

  // 4. 果肉破裂冲击波涟漪
  splats.push({
    x: f.x, y: f.y,
    r: f.r * 0.25,
    maxR: f.r * 2.3,
    color: fruitMeta.flesh,
    life: 0.32,
    t: 0,
  });

  // 5. 刀芒切割受击瞬间闪光
  if (c && c.hasPrev) {
    flashes.push({
      x0: c.px, y0: c.py,
      x1: c.x, y1: c.y,
      glow: fruitMeta.color,
      life: 0.14,
      t: 0,
    });
  }

  pops.push({ x: f.x, y: f.y, t: 0 });
  if (pops.length > 24) pops.shift();
  score += SCORE_PER_FRUIT;
  combo++;
  comboTimer = COMBO_WINDOW;

  // 真实爆浆切割复合音
  playJuicySlice(f.fi, combo);

  // 连击达成：太鼓重击 + 庆贺横幅 + 强震屏
  if (combo >= 3) {
    playComboFanfare(combo);
    spawnComboBanner(combo, f.x, f.y);
    triggerScreenShake(combo >= 5 ? 8 : 4.8, 0.22);
  } else {
    triggerScreenShake(2.2, 0.08);
  }
}

function spawnParticles(x, y, fi) {
  const f = FRUITS[fi] || FRUITS[0];
  const count = 28;
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = W * (0.04 + 0.18 * Math.random());
    const col = f.juice[i % f.juice.length];
    particles.push({
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - H * (0.06 + 0.16 * Math.random()),
      t: 0,
      life: 0.42 + 0.38 * Math.random(),
      r: 2.2 + 3.8 * Math.random(),
      color: col,
    });
  }
}

/* ---------------- 更新 ---------------- */
function updateFruits(dt) {
  const g = G_FACTOR * H;
  for (let i = fruits.length - 1; i >= 0; i--) {
    const f = fruits[i];
    f.vy += g * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.rot += f.vr * dt;

    // 导火索引信沿途微弱掉落火星
    if (f.isBomb && Math.random() < 0.35) {
      const s = f.r * SPRITE_SCALE;
      const scale = s / (SPRITE_R * 0.88);
      const fuseRelX = 0.25 * (SPRITE_R * 0.88) * scale;
      const fuseRelY = (-1.62 * (SPRITE_R * 0.88) + 10) * scale;
      const fx = f.x + Math.cos(f.rot) * fuseRelX - Math.sin(f.rot) * fuseRelY;
      const fy = f.y + Math.sin(f.rot) * fuseRelX + Math.cos(f.rot) * fuseRelY;
      sparks.push({
        x: fx, y: fy,
        vx: (Math.random() - 0.5) * 35,
        vy: (Math.random() - 0.5) * 35 - 18,
        color: Math.random() < 0.5 ? '#f59e0b' : '#ef4444',
        r: 1.5 + Math.random() * 1.8,
        t: 0,
        life: 0.18 + Math.random() * 0.15,
      });
    }

    if (f.y - f.r > H + f.r * 2 && f.vy > 0) {
      const wasBomb = f.isBomb;
      fruits.splice(i, 1);
      // 漏掉水果，连击中断；若漏掉的是炸弹，属于避让成功，不中断连击！
      if (state === 'playing' && !wasBomb) combo = 0;
    }
  }
}

function updateHalves(dt) {
  const g = G_FACTOR * H;
  for (let i = halves.length - 1; i >= 0; i--) {
    const h = halves[i];
    h.vy += g * dt; h.x += h.vx * dt; h.y += h.vy * dt; h.rot += h.vr * dt;
    if (h.y - h.r > H + h.r * 2) halves.splice(i, 1);
  }
  while (halves.length > 40) halves.shift();
}

function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.t += dt;
    if (p.t >= p.life) { particles.splice(i, 1); continue; }
    p.vy += G_FACTOR * H * 0.65 * dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
  }
  while (particles.length > 120) particles.shift();
}

function updateSplats(dt) {
  for (let i = splats.length - 1; i >= 0; i--) {
    splats[i].t += dt;
    if (splats[i].t >= splats[i].life) splats.splice(i, 1);
  }
  while (splats.length > 20) splats.shift();
}

function updateFlashes(dt) {
  for (let i = flashes.length - 1; i >= 0; i--) {
    flashes[i].t += dt;
    if (flashes[i].t >= flashes[i].life) flashes.splice(i, 1);
  }
  while (flashes.length > 16) flashes.shift();
}

function updatePops(dt) {
  for (let i = pops.length - 1; i >= 0; i--) {
    pops[i].t += dt;
    if (pops[i].t > 0.9) pops.splice(i, 1);
  }
}

function updateBlade(b, now, dt) {
  if (!b.targetSet) {
    b.hasPrev = false;
    return;
  }
  let sx, sy, curSpeed = 0;
  if (b.filter2d) {
    const filtered = b.filter2d.filter(b.tx, b.ty, now);
    sx = filtered.x;
    sy = filtered.y;
    curSpeed = filtered.speed;
    b.speed = curSpeed;
  } else {
    sx = b.oex.filter(b.tx, now);
    sy = b.oey.filter(b.ty, now);
    b.speed = 0;
  }
  b.x = sx; b.y = sy;
  if (!b.active) { b.hasPrev = false; return; }
  if (!b.hasPrev) {
    b.px = sx; b.py = sy; b.hasPrev = true;
    return;
  }
  const d = Math.hypot(sx - b.px, sy - b.py);
  const maxJump = MAX_JUMP_FACTOR * H;
  if (d > maxJump) { // 跳点保护：断点不判定
    b.px = sx; b.py = sy;
    return;
  }
  if (d > 0.01) {
    applyCut(b.px, b.py, sx, sy, b);
    if (d > 1.5) b.trail.push({ x: sx, y: sy, t: now });

    // 水果忍者经典高速破空呼啸声与刀尖电火花（结合 2D 矢量滤波器瞬时速率）
    const speed = curSpeed > 0 ? curSpeed : (dt > 0 ? d / dt : 0);
    if (speed > W * 0.65) {
      if (!b.lastWhooshT || now - b.lastWhooshT > 120) {
        b.lastWhooshT = now;
        playWhoosh(speed);
      }
      if (Math.random() < 0.45) {
        spawnSparks(sx, sy, b.color === 'emerald' ? '#34d399' : '#fbbf24', 2);
      }
    }

    b.px = sx; b.py = sy;
  }
}

function updateGame(dt, now) {
  remaining -= dt * 1000;
  if (remaining <= 0) { remaining = 0; endGame(); return; }

  // 倒计时最后 10 秒紧张滴答声
  const sec = Math.ceil(remaining / 1000);
  if (sec <= 10 && sec > 0 && sec !== lastTickSec) {
    lastTickSec = sec;
    playTick(sec <= 5);
  }

  // 借鉴 open-source-hands：双手合十气刃冷却更新
  if (clapCooldown > 0) {
    clapCooldown -= dt;
    if (clapCooldown < 0) clapCooldown = 0;
  }

  // 全屏气刃冲击波生命期更新
  for (let i = sonicBlasts.length - 1; i >= 0; i--) {
    const sb = sonicBlasts[i];
    sb.t += dt;
    if (sb.t >= sb.life) sonicBlasts.splice(i, 1);
  }

  // 随着游戏进行（倒计时 90s 从开局到终盘），生成间隔加速缩短（更密集）
  const progress = Math.min(1, Math.max(0, 1 - remaining / ROUND_MS));
  const currentSpawnInterval = Math.max(340, 860 - progress * 520);
  spawnAcc += dt * 1000;
  if (spawnAcc >= currentSpawnInterval) {
    spawnAcc = 0;
    spawnFruitWave(progress);
  }
  if (comboTimer > 0) {
    comboTimer -= dt;
    if (comboTimer <= 0) combo = 0;
  }
  if (bombFlashTimer > 0) {
    bombFlashTimer = Math.max(0, bombFlashTimer - dt);
  }
  for (const b of blades) updateBlade(b, now, dt);
  updateFruits(dt);
  updateHalves(dt);
  updateParticles(dt);
  updateSplats(dt);
  updateWallSplats(dt);
  updateSparks(dt);
  updateComboBanners(dt);
  updateScreenShake(dt);
  updateFlashes(dt);
  updatePops(dt);
  updateHud();
}

function updateAmbient(dt) { // 菜单背景：水果缓缓飞出
  ambientAcc += dt * 1000;
  if (ambientAcc >= 550) { ambientAcc = 0; if (fruits.length < 7) spawnFruit(); }
  updateFruits(dt);
  updateHalves(dt);
  updateParticles(dt);
  updateSplats(dt);
  updateWallSplats(dt);
  updateSparks(dt);
  updateComboBanners(dt);
  updateFlashes(dt);
  updatePops(dt);
}

/* ---------------- 绘制 ---------------- */
function draw(now) {
  ctx.save();
  if (screenShake.x !== 0 || screenShake.y !== 0) {
    ctx.translate(screenShake.x, screenShake.y);
  }

  // 背景
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#101b33'); bg.addColorStop(0.55, '#0c1426'); bg.addColorStop(1, '#080d1a');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  const vg = ctx.createRadialGradient(W / 2, H * 0.45, H * 0.2, W / 2, H * 0.5, Math.max(W, H) * 0.75);
  vg.addColorStop(0, 'rgba(255,255,255,0.05)'); vg.addColorStop(1, 'rgba(0,0,0,0.35)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);

  // 木质背景墙果汁浸染印痕与流淌泪滴（水果忍者经典木墙污渍）
  drawWallSplats();

  // 1. 完整水果与炸弹
  for (const f of fruits) {
    const s = f.r * SPRITE_SCALE;
    if (f.isBomb) {
      drawBomb(f, s, now);
    } else {
      ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rot);
      ctx.drawImage(sprites[f.fi], -s, -s, s * 2, s * 2);
      ctx.restore();
    }
  }

  // 2. 切开的果瓣（含真实剖面果肉与籽细节）
  for (const h of halves) drawHalf(h);

  // 3. 果汁飞溅冲击圈
  for (const s of splats) {
    const k = s.t / s.life;
    const currentR = s.r + (s.maxR - s.r) * Math.sin((k * Math.PI) / 2);
    ctx.globalAlpha = (1 - k) * 0.8;
    ctx.strokeStyle = s.color;
    ctx.lineWidth = 3.2 * (1 - k);
    ctx.beginPath();
    ctx.arc(s.x, s.y, currentR, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 借鉴 open-source-hands：双手合十全屏气刃冲击波 (Sonic Blast Shockwaves)
  for (const sb of sonicBlasts) {
    const k = sb.t / sb.life;
    const curR = sb.r + (sb.maxR - sb.r) * Math.sin((k * Math.PI) / 2);
    ctx.save();
    ctx.globalAlpha = (1 - k) * 0.85;
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 10 * (1 - k);
    ctx.shadowColor = '#0284c7';
    ctx.shadowBlur = 24;
    ctx.beginPath();
    ctx.arc(sb.x, sb.y, curR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3.5 * (1 - k);
    ctx.beginPath();
    ctx.arc(sb.x, sb.y, curR * 0.94, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 4. 果汁粒子（动态拉伸水滴）
  for (const p of particles) {
    const lifeRatio = p.t / p.life;
    ctx.globalAlpha = Math.max(0, 1 - lifeRatio);
    ctx.fillStyle = p.color;
    const speed = Math.hypot(p.vx, p.vy);
    const angle = Math.atan2(p.vy, p.vx);
    const stretch = Math.min(3.2, 1 + speed / (H * 0.4));
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.ellipse(0, 0, p.r * stretch, p.r, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1;

  // 刀锋划痕与火花星芒
  drawSparks();

  // 5. 刀锋切割受击高光闪芒
  for (const fl of flashes) {
    const k = fl.t / fl.life;
    ctx.globalAlpha = (1 - k);
    ctx.strokeStyle = fl.glow;
    ctx.lineWidth = 14 * (1 - k);
    ctx.beginPath(); ctx.moveTo(fl.x0, fl.y0); ctx.lineTo(fl.x1, fl.y1); ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4 * (1 - k);
    ctx.beginPath(); ctx.moveTo(fl.x0, fl.y0); ctx.lineTo(fl.x1, fl.y1); ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // 6. 绚丽刀光轨迹（支持双手双刀独立轨迹）
  drawTrails(now);

  // 手势空闲指示（检测到手但握拳或未挥砍）
  if (mode === 'hand' && handPresent) {
    for (const b of blades) {
      if (b.targetSet && !b.active) {
        const pulse = 1 + 0.15 * Math.sin(now / 180);
        const col = b.color === 'emerald' ? 'rgba(52, 211, 153, 0.85)' : 'rgba(251, 191, 36, 0.85)';
        ctx.strokeStyle = col; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(b.x, b.y, 13 * pulse, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(b.x, b.y, 4, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  // 7. 得分飘字（带缩放弹性与柔光，支持炸弹扣分与气刃解构）
  for (const p of pops) {
    const k = p.t / 0.9;
    ctx.globalAlpha = Math.max(0, 1 - k);
    const scale = 1 + 0.28 * Math.sin(Math.min(1, k * 3) * Math.PI);
    ctx.font = `800 ${Math.round(19 * scale)}px Inter, -apple-system, sans-serif`;
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(0,0,0,0.65)'; ctx.lineWidth = 4;
    const label = p.text || `+${SCORE_PER_FRUIT}`;
    const col = p.color || '#ffe14d';
    ctx.strokeText(label, p.x, p.y - p.t * 50);
    ctx.fillStyle = col;
    ctx.fillText(label, p.x, p.y - p.t * 50);
  }
  ctx.globalAlpha = 1;
  // 连击暴击大横幅与星芒爆炸
  drawComboBanners(now);

  // 借鉴 open-source-hands：大拇指免触控开局蓄力提示光圈
  if (thumbsUpTimer > 0 && thumbsUpHandPos) {
    ctx.save();
    const progress = Math.min(1, thumbsUpTimer / 0.8);
    ctx.translate(thumbsUpHandPos.x, thumbsUpHandPos.y);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, 42, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, 42, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2);
    ctx.stroke();

    ctx.font = '700 16px Inter, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.shadowBlur = 6;
    ctx.fillText('👍 保持点赞开局', 0, -52);
    ctx.restore();
  }

  // 8. 炸弹爆炸全屏闪光震感
  if (bombFlashTimer > 0) {
    const k = Math.min(1, bombFlashTimer / 0.45);
    ctx.save();
    ctx.fillStyle = `rgba(239, 68, 68, ${k * 0.38})`;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = `rgba(255, 255, 255, ${k * 0.24})`;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  ctx.restore();
}

function drawHalf(h) {
  const f = FRUITS[h.fi] || FRUITS[0];
  const r = h.r, s = r * SPRITE_SCALE;
  ctx.save();
  ctx.translate(h.x, h.y);
  ctx.rotate(h.rot);

  // 接近底部时优雅淡出
  const alpha = Math.max(0, Math.min(1, (H + r * 1.5 - h.y) / (H * 0.4)));
  ctx.globalAlpha = alpha;

  // ① 裁剪绘制水果外表半边
  ctx.save();
  ctx.beginPath();
  if (h.side < 0) ctx.rect(-r * 1.3, -r * 1.3, r * 1.3, r * 2.6);
  else ctx.rect(0, -r * 1.3, r * 1.3, r * 2.6);
  ctx.clip();
  ctx.drawImage(sprites[h.fi], -s, -s, s * 2, s * 2);
  ctx.restore();

  // ② 真实果肉切面与果核细节
  ctx.save();
  const cutW = r * 0.40;
  const cutH = r * 0.92;

  // 果皮边缘轮廓
  ctx.fillStyle = f.rind;
  ctx.beginPath();
  ctx.ellipse(0, 0, cutW + 3, cutH + 2, 0, 0, Math.PI * 2);
  ctx.fill();

  // 内部果肉渐变
  const fleshGrad = ctx.createRadialGradient(-cutW * 0.2, -cutH * 0.2, cutW * 0.1, 0, 0, cutH);
  fleshGrad.addColorStop(0, shade(f.flesh, 0.25));
  fleshGrad.addColorStop(0.72, f.flesh);
  fleshGrad.addColorStop(1, shadeDark(f.flesh, 0.22));
  ctx.fillStyle = fleshGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, cutW, cutH, 0, 0, Math.PI * 2);
  ctx.fill();

  // 水果特色内部构造
  if (f.name === '西瓜') {
    // 西瓜黑籽
    ctx.fillStyle = '#1c1917';
    const seeds = [
      [-cutW * 0.35, -cutH * 0.45],
      [cutW * 0.28, -cutH * 0.18],
      [-cutW * 0.25, cutH * 0.22],
      [cutW * 0.3, cutH * 0.48]
    ];
    for (const [sx, sy] of seeds) {
      ctx.beginPath();
      ctx.ellipse(sx, sy, 2.4, 4.2, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (f.name === '猕猴桃') {
    // 奇异果淡黄芯 + 黑籽圈
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.ellipse(0, 0, cutW * 0.3, cutH * 0.35, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#18181b';
    for (let k = 0; k < 9; k++) {
      const ka = (k / 9) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(ka) * cutW * 0.52, Math.sin(ka) * cutH * 0.58, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (f.name === '橙子' || f.name === '柠檬') {
    // 柑橘瓣线
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = 1.3;
    for (let s = 0; s < 6; s++) {
      const sa = (s / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(sa) * cutW * 0.85, Math.sin(sa) * cutH * 0.85);
      ctx.stroke();
    }
  } else if (f.name === '火龙果') {
    // 火龙果黑芝麻点
    ctx.fillStyle = '#0f172a';
    for (let s = 0; s < 10; s++) {
      const ka = (s * 137.5 * Math.PI) / 180;
      const kr = Math.sqrt(s / 10) * cutW * 0.72;
      ctx.beginPath();
      ctx.arc(Math.cos(ka) * kr, Math.sin(ka) * kr * (cutH / cutW), 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (f.seeds) {
    // 苹果/桃子果核
    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.ellipse(0, 0, cutW * 0.22, cutH * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 果肉切面水润高光
  const shineGrad = ctx.createLinearGradient(-cutW, -cutH, cutW, cutH);
  shineGrad.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
  shineGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.06)');
  shineGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = shineGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, cutW * 0.9, cutH * 0.9, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
  ctx.restore();
}

function drawTrails(now) {
  for (const b of blades) {
    const tr = b.trail;
    const n = tr.length;
    if (n < 2) continue;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const isEmerald = b.color === 'emerald';
    const cOuter = isEmerald ? '52, 211, 153' : '251, 191, 36';
    const cMid = isEmerald ? '167, 243, 208' : '254, 240, 138';
    const widthScale = b.gesture === 'chop' ? 1.45 : (b.gesture === 'peace' ? 1.18 : 1.0);

    // 外层柔光
    for (let i = 1; i < n; i++) {
      const p0 = tr[i - 1], p1 = tr[i];
      const a = Math.max(0, 1 - (now - p1.t) / TRAIL_MS);
      if (a <= 0) continue;
      ctx.strokeStyle = `rgba(${cOuter}, ${(0.42 * a).toFixed(3)})`;
      ctx.lineWidth = 18 * a * widthScale;
      ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
    }
    // 中层电光
    for (let i = 1; i < n; i++) {
      const p0 = tr[i - 1], p1 = tr[i];
      const a = Math.max(0, 1 - (now - p1.t) / TRAIL_MS);
      if (a <= 0) continue;
      ctx.strokeStyle = `rgba(${cMid}, ${(0.82 * a).toFixed(3)})`;
      ctx.lineWidth = 7.5 * a * widthScale;
      ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
    }
    // 核心白刃刀芒
    for (let i = 1; i < n; i++) {
      const p0 = tr[i - 1], p1 = tr[i];
      const a = Math.max(0, 1 - (now - p1.t) / TRAIL_MS);
      if (a <= 0) continue;
      ctx.strokeStyle = `rgba(255, 255, 255, ${(0.96 * a).toFixed(3)})`;
      ctx.lineWidth = 3.2 * a * widthScale;
      ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
    }
    while (tr.length && now - tr[0].t > TRAIL_MS) tr.shift();
  }
}

/* ---------------- HUD / 面板 ---------------- */
let lastHudScore = -1, lastHudTime = -1, lastHudCombo = -1;
function updateHud() {
  const t = Math.ceil(remaining / 1000);
  if (t !== lastHudTime) {
    lastHudTime = t;
    hudTime.textContent = t;
    hudTime.classList.toggle('low', t <= 10);
  }
  if (score !== lastHudScore) {
    lastHudScore = score;
    hudScore.textContent = score;
  }
  if (combo !== lastHudCombo) {
    lastHudCombo = combo;
    hudCombo.textContent = combo;
    hudComboChip.hidden = combo < 2;
  }
  if (hudClapChip && hudClap) {
    if (mode === 'hand') {
      hudClapChip.hidden = false;
      if (clapCooldown <= 0) {
        hudClapChip.classList.add('ready');
        hudClap.textContent = '气刃就绪 (双手合十)';
      } else {
        hudClapChip.classList.remove('ready');
        hudClap.textContent = `气刃充能 ${Math.ceil(clapCooldown)}s`;
      }
    } else {
      hudClapChip.hidden = true;
    }
  }
}
function updateBest() {
  bestMenu.textContent = best;
  hudBest.textContent = best;
}

function showPanel(p) {
  for (const el of [panelMenu, panelLoading, panelPause, panelGameover, panelCamPermission]) {
    if (el) el.hidden = el !== p;
  }
  overlay.hidden = false;
  overlay.style.display = 'flex';
}
function hideOverlay() {
  overlay.hidden = true;
  overlay.style.display = 'none';
  for (const el of [panelMenu, panelLoading, panelPause, panelGameover, panelCamPermission]) {
    if (el) el.hidden = true;
  }
}

let toastTimer = 0, lastToastT = 0;
function toast(msg, ms = 3000) {
  lastToastT = performance.now();
  toastEl.textContent = msg;
  toastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toastEl.hidden = true; }, ms);
}

/* ---------------- 状态机 ---------------- */
function resetBlades() {
  for (const b of blades) {
    b.hasPrev = false;
    b.active = false;
    b.targetSet = false;
    b.trail.length = 0;
    if (b.filter2d) b.filter2d.reset();
    b.oex.reset();
    b.oey.reset();
    b.lastWhooshT = 0;
  }
}

function startGame() {
  score = 0; combo = 0; comboTimer = 0;
  remaining = ROUND_MS; spawnAcc = 0; ambientAcc = 0;
  fruits.length = 0; halves.length = 0; particles.length = 0; splats.length = 0; flashes.length = 0; pops.length = 0;
  wallSplats.length = 0; sparks.length = 0; comboBanners.length = 0; screenShake.timer = 0; lastTickSec = -1; bombFlashTimer = 0;
  resetBlades();
  pointerActive = false; lastHandT = 0;
  state = 'playing';
  btnPause.textContent = '⏸️';
  hideOverlay();
  hudEl.hidden = false;
  hudButtons.hidden = false;
  hudMode.textContent = mode === 'hand' ? '🎥 手势' : '🖱️ 鼠标';
  updateHud();
  updateBest();
}

function endGame() {
  state = 'gameover';
  if (score > best) {
    best = score;
    localStorage.setItem('fruitwave-best', String(best));
    goNewRecord.hidden = false;
  } else {
    goNewRecord.hidden = true;
  }
  goScore.textContent = score;
  goBest.textContent = best;
  updateBest();
  showPanel(panelGameover);
  playGameOverGong();
}

function togglePause() {
  if (state === 'playing') {
    state = 'paused';
    btnPause.textContent = '▶️';
    showPanel(panelPause);
  } else if (state === 'paused') {
    state = 'playing';
    btnPause.textContent = '⏸️';
    hideOverlay();
  }
}

function quitToMenu() {
  teardownCamera();
  state = 'menu';
  hudEl.hidden = true;
  hudButtons.hidden = true;
  showPanel(panelMenu);
  updateBest();
}

function restartRound() {
  hideOverlay();
  startGame();
  if (mode === 'hand') toast('伸出食指在空中挥砍，握拳停止');
  else toast('移动鼠标 / 触控板 / 手指来切水果');
}

/* ---------------- 摄像头 + 手势识别（MediaPipe） ---------------- */
function teardownCamera() {
  camEpoch++;
  cameraRequestSeq++;
  stopStream(camStream);
  camStream = null;
  for (const stream of candidateStreams) stopStream(stream);
  candidateStreams.clear();
  try { video.pause(); } catch (e) { /* 忽略 */ }
  video.srcObject = null;
  cameraStack.hidden = true;
  camPicker.hidden = true;
  camPicker.textContent = '';
  camDevices = [];
  handPresent = false;
  resetBlades();
  octx.clearRect(0, 0, camOverlay.width, camOverlay.height);
  if (handLandmarker) { try { handLandmarker.close(); } catch (e) { /* 忽略 */ } handLandmarker = null; }
}

async function loadLandmarker() {
  const epoch = camEpoch;

  const setStatus = (title, sub = '') => {
    if (loadingText) loadingText.textContent = title;
    const subEl = $('loading-subtext');
    if (subEl) {
      subEl.textContent = sub;
      subEl.hidden = !sub;
    }
  };

  let mod = null;
  let fileset = null;

  // 阶段 1：加载 JS 模块与 WASM 引擎（100% 离线本地加速）
  setStatus('正在初始化手势识别组件…', '正在加载计算核心 (WASM)');
  mod = await withTimeout(import(HAND_BUNDLE), MODEL_STEP_TIMEOUT_MS, 'local bundle timeout');
  if (epoch !== camEpoch) throw abortError();

  fileset = await withTimeout(
    mod.FilesetResolver.forVisionTasks(HAND_WASM),
    MODEL_STEP_TIMEOUT_MS,
    'local wasm timeout'
  );

  if (epoch !== camEpoch) throw abortError();

  // 阶段 2：加载手部姿态识别模型权重
  setStatus('正在载入手势识别模型（约 8MB）…', '首次载入耗时数秒，已启用本地持久缓存');
  const modelPath = HAND_MODEL;

  const baseOpts = {
    baseOptions: { modelAssetPath: modelPath, delegate: 'GPU' },
    runningMode: 'VIDEO',
    numHands: 2, // 允许同时追踪双手（支持左手/右手单手及双手双刀）
    // 儿童小手在画面中占比小、置信度通常只有 0.35~0.45：从 0.45 放宽到 0.35，避免小手被整帧漏检
    minHandDetectionConfidence: 0.35,
    minHandPresenceConfidence: 0.35,
    minTrackingConfidence: 0.35,
  };

  try {
    handLandmarker = await createLandmarker(mod, fileset, baseOpts, epoch, MODEL_STEP_TIMEOUT_MS);
  } catch (errGpu) {
    if (errGpu && errGpu.name === 'AbortError') throw errGpu;
    console.warn('[FruitWave] GPU 模式初始化失败，切换为 CPU 模式：', errGpu);
    baseOpts.baseOptions.delegate = 'CPU';
    handLandmarker = await createLandmarker(mod, fileset, baseOpts, epoch, MODEL_STEP_TIMEOUT_MS);
  }

  setStatus('手势识别已就绪！');
}

async function createLandmarker(mod, fileset, opts, epoch, timeoutMs = MODEL_STEP_TIMEOUT_MS) {
  let abandoned = false;
  const pending = mod.HandLandmarker.createFromOptions(fileset, opts);
  pending.then((instance) => {
    if (abandoned || epoch !== camEpoch) {
      try { instance.close(); } catch (e) { /* 忽略 */ }
    }
  }, () => {});
  try {
    const instance = await withTimeout(pending, timeoutMs, 'model init timeout');
    if (epoch !== camEpoch) {
      try { instance.close(); } catch (e) { /* 忽略 */ }
      throw abortError();
    }
    return instance;
  } catch (e) {
    abandoned = true;
    throw e;
  }
}

// 给 getUserMedia 加上超时：macOS 系统授权弹窗被忽略时，请求会永远挂起
function withTimeout(promise, ms, name) {
  let timer;
  const timeout = new Promise((_, rej) => {
    timer = setTimeout(() => {
      const e = new Error(name || 'timeout');
      e.name = 'TimeoutError';
      rej(e);
    }, ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

function abortError() {
  const e = new Error('camera operation superseded');
  e.name = 'AbortError';
  return e;
}

function stopStream(stream) {
  if (!stream) return;
  try { stream.getTracks().forEach((track) => track.stop()); } catch (e) { /* 忽略 */ }
}

// getUserMedia 本身不可取消。超时后仍监听原始 Promise，迟到的流会被立即关闭。
async function requestCameraStream(constraints, requestId, epoch, timeoutMs = CAMERA_TIMEOUT_MS) {
  let abandoned = false;
  const pending = navigator.mediaDevices.getUserMedia(constraints);
  pending.then((stream) => {
    if (abandoned || requestId !== cameraRequestSeq || epoch !== camEpoch) stopStream(stream);
  }, () => {});
  try {
    const stream = await withTimeout(pending, timeoutMs, 'camera timeout');
    if (requestId !== cameraRequestSeq || epoch !== camEpoch) {
      stopStream(stream);
      throw abortError();
    }
    candidateStreams.add(stream);
    return stream;
  } catch (e) {
    abandoned = true;
    throw e;
  }
}

async function validateCameraStream(stream, timeoutMs = CAMERA_TIMEOUT_MS) {
  const track = stream && stream.getVideoTracks()[0];
  if (!track || track.readyState !== 'live') {
    throw new Error('camera track not live');
  }
  const probe = document.createElement('video');
  probe.muted = true;
  probe.autoplay = true;
  probe.playsInline = true;
  probe.srcObject = stream;
  try {
    await withTimeout(
      new Promise((resolve, reject) => {
        function cleanup() {
          probe.removeEventListener('loadedmetadata', onReady);
          probe.removeEventListener('loadeddata', onReady);
          probe.removeEventListener('canplay', onReady);
          probe.removeEventListener('error', onError);
        }
        function onReady() { cleanup(); resolve(); }
        function onError(e) { cleanup(); reject(e); }
        probe.addEventListener('loadedmetadata', onReady, { once: true });
        probe.addEventListener('loadeddata', onReady, { once: true });
        probe.addEventListener('canplay', onReady, { once: true });
        probe.addEventListener('error', onError, { once: true });
        probe.play().catch((err) => {
          if (track && track.readyState === 'live') resolve();
          else reject(err);
        });
      }),
      timeoutMs,
      'video play timeout'
    );
  } catch (err) {
    if (track && track.readyState === 'live') {
      return;
    }
    throw err;
  } finally {
    try { probe.pause(); } catch (e) { /* 忽略 */ }
    probe.srcObject = null;
  }
}

// 授权成功后枚举摄像头，多于 1 个时显示切换器（带超时，绝不挂起主线程）
async function initCamPicker() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return;
  try {
    const list = await withTimeout(navigator.mediaDevices.enumerateDevices(), 1500, 'enum timeout');
    camDevices = (list || []).filter((d) => d.kind === 'videoinput' && d.deviceId);
  } catch (e) {
    camDevices = [];
  }
  if (!camPicker) return;
  camPicker.hidden = camDevices.length < 2;
  if (camPicker.hidden) return;
  camPicker.textContent = '';
  camDevices.forEach((d, i) => {
    const opt = document.createElement('option');
    opt.value = d.deviceId;
    opt.textContent = d.label || `摄像头 ${i + 1}`;
    camPicker.appendChild(opt);
  });
  const track = camStream && camStream.getVideoTracks ? camStream.getVideoTracks()[0] : null;
  const activeId = track && track.getSettings ? (track.getSettings().deviceId || '') : '';
  const selectedId = activeId || savedCamId;
  if (selectedId) {
    camPicker.value = selectedId;
    if (camPicker.value !== selectedId && selectedId === savedCamId) savedCamId = ''; // 已拔掉
  } else {
    camPicker.selectedIndex = 0;
  }
}

function usePointerFallback(message) {
  teardownCamera();
  mode = 'pointer';
  resetBlades();
  if (state === 'playing' || state === 'paused') hudMode.textContent = '🖱️ 鼠标';
  toast(message);
}

function watchActiveCamera(stream) {
  const track = stream && stream.getVideoTracks()[0];
  if (!track) return;
  track.addEventListener('ended', () => {
    if (camStream === stream && mode === 'hand') usePointerFallback('摄像头已断开，已切换为鼠标模式');
  }, { once: true });
}

async function handleDeviceChange() {
  if (!camStream || mode !== 'hand') return;
  await initCamPicker();
  const track = camStream.getVideoTracks()[0];
  const activeId = track && track.getSettings().deviceId;
  if (!track || track.readyState === 'ended' || (activeId && camDevices.length && !camDevices.some((d) => d.deviceId === activeId))) {
    usePointerFallback('当前摄像头已移除，已切换为鼠标模式');
  }
}

// 切换摄像头：先开新流，成功后再停旧流，避免切换失败导致画面黑屏
async function switchCamera(id) {
  const requestId = ++cameraRequestSeq;
  const epoch = camEpoch;
  const old = camStream;
  let stream = null;
  try {
    stream = await requestCameraStream(
      {
        audio: false,
        video: { deviceId: { exact: id }, ...CAMERA_VIDEO_CONSTRAINTS },
      },
      requestId,
      epoch,
    );
    const track = stream.getVideoTracks()[0];
    if (track && track.applyConstraints) {
      try { await track.applyConstraints(CAMERA_VIDEO_CONSTRAINTS); } catch (e) { /* 忽略 */ }
    }
    await validateCameraStream(stream);
    if (requestId !== cameraRequestSeq || epoch !== camEpoch) throw abortError();
    camStream = stream;
    candidateStreams.delete(stream);
    video.srcObject = stream;
    await withTimeout(video.play(), CAMERA_TIMEOUT_MS, 'camera switch play timeout');
    stopStream(old);
    watchActiveCamera(stream);
    lastVideoTime = -1;
    savedCamId = id;
    try { localStorage.setItem('fruitwave-cam', id); } catch (e) { /* 忽略 */ }
    toast('已切换摄像头');
  } catch (err) {
    if (stream && stream !== camStream) {
      candidateStreams.delete(stream);
      stopStream(stream);
    }
    if (camStream === stream) {
      stopStream(stream);
      camStream = old;
      video.srcObject = old;
      if (old) { try { await video.play(); } catch (e) { /* 忽略 */ } }
    }
    if (err && err.name === 'AbortError') return;
    console.warn('[FruitWave] 切换摄像头失败：', err);
    toast('切换摄像头失败，请重试');
  }
}

// 打开摄像头：默认设备 10s 内拿不到流就逐个尝试其他设备。
// 手机联动/虚拟摄像头（如 Continuity Camera）未就绪时 getUserMedia 会一直挂起，必须能换设备自救。
async function openCamera() {
  const requestId = ++cameraRequestSeq;
  const epoch = camEpoch;
  let sawDenied = false;   // 任一尝试被系统拒绝（TCC 曾点过「不允许」）
  let allTimedOut = true;  // 所有尝试都只是超时（授权弹窗没人点 / 设备不吐帧）

  const accept = async (constraints, ms, tag) => {
    const ep = camEpoch;
    let s = null;
    try {
      s = await requestCameraStream(constraints, requestId, ep, ms);
    } catch (e) {
      if (e && e.name === 'AbortError') throw e;
      if (e && (e.name === 'NotAllowedError' || e.name === 'SecurityError')) sawDenied = true;
      if (!e || e.name !== 'TimeoutError') allTimedOut = false;
      return null;
    }
    try {
      await validateCameraStream(s, ms);
    } catch (e) {
      console.warn('[FruitWave] 摄像头无画面，跳过设备：', tag);
      candidateStreams.delete(s);
      stopStream(s);
      return null;
    }
    if (requestId !== cameraRequestSeq || epoch !== camEpoch) {
      candidateStreams.delete(s);
      stopStream(s);
      throw abortError();
    }
    candidateStreams.delete(s);
    return s;
  };

  // 先枚举（此刻没有挂起的 getUserMedia，枚举不会排队阻塞）
  let ids = [];
  try {
    const list = await navigator.mediaDevices.enumerateDevices();
    ids = list.filter((d) => d.kind === 'videoinput' && d.deviceId).map((d) => d.deviceId);
  } catch (e) { /* 忽略 */ }

  // 尝试顺序：上次用过的设备 (快速验证 3s) → 默认设备（带 facingMode: user, 8s）→ 其余设备 → 约束降级
  const tries = [];
  if (savedCamId) {
    tries.push({ video: { deviceId: { ideal: savedCamId }, ...CAMERA_VIDEO_CONSTRAINTS }, timeoutMs: 3200, tag: 'saved' });
  }
  tries.push({ video: { facingMode: 'user', ...CAMERA_VIDEO_CONSTRAINTS }, timeoutMs: 8000, tag: 'default' });
  for (const id of ids.slice(0, 3)) {
    if (id !== savedCamId) {
      tries.push({ video: { deviceId: { ideal: id }, ...CAMERA_VIDEO_CONSTRAINTS }, timeoutMs: 4000, tag: id.slice(0, 8) });
    }
  }
  tries.push({ video: { ...CAMERA_VIDEO_CONSTRAINTS }, timeoutMs: 6000, tag: 'constrained' });
  tries.push({ video: true, timeoutMs: 6000, tag: 'simple' });

  for (const t of tries.slice(0, 5)) {
    if (sawDenied) break; // 若明确被系统/用户拒绝授权，无需轮询其他设备
    const s = await accept({ audio: false, video: t.video }, t.timeoutMs || 8000, t.tag);
    if (s) {
      const track = s.getVideoTracks()[0];
      if (track && track.applyConstraints) {
        try { await track.applyConstraints(CAMERA_VIDEO_CONSTRAINTS); } catch (e) { /* 忽略 */ }
      }
      const actualId = track && track.getSettings().deviceId;
      if (actualId) {
        savedCamId = actualId;
        try { localStorage.setItem('fruitwave-cam', savedCamId); } catch (e) { /* 忽略 */ }
      }
      return s;
    }
  }
  const err = new Error('no camera stream');
  err.name = sawDenied ? 'NotAllowedError' : allTimedOut ? 'TimeoutError' : 'NotFoundError';
  throw err;
}

async function startHandMode() {
  ensureAudio();
  showPanel(panelLoading);
  loadingText.textContent = '正在准备摄像头…';
  const subEl = $('loading-subtext');
  if (subEl) {
    subEl.textContent = '正在检测摄像头权限与设备状态…';
    subEl.hidden = false;
  }
  const camHint = $('cam-status-hint');
  if (camHint) camHint.hidden = true;

  let permHint1 = null;
  let permHint2 = null;

  try {
    // 1. 安全上下文校验（非 HTTPS 且非 localhost 无法调用摄像头）
    if (typeof window !== 'undefined' && window.isSecureContext === false) {
      console.warn('[FruitWave] 非安全上下文环境');
      const err = new Error('insecure_context');
      err.name = 'SecurityError';
      throw err;
    }

    // 2. 检查权限状态仅用于优化提示文案，绝不提前拦截抛错（iframe 内 query 常返回 denied，但调用 getUserMedia 仍可触发授权弹窗）
    let permState = 'prompt';
    if (navigator.permissions && navigator.permissions.query) {
      try {
        const status = await navigator.permissions.query({ name: 'camera' });
        permState = status.state;
      } catch (e) { /* 忽略 query 报错 */ }
    }

    if (permState === 'granted') {
      loadingText.textContent = '正在启动摄像头设备…';
      if (subEl) subEl.textContent = '权限已就绪，正在连接视频设备…';
    } else {
      loadingText.textContent = '请允许使用摄像头';
      if (subEl) subEl.textContent = '👉 请在浏览器地址栏 🔒 或上方弹窗中，点击「允许」';
    }

    // 权限请求可能因静默或被遮挡而挂起：分级动态提示
    permHint1 = setTimeout(() => {
      if (subEl && loadingText.textContent.includes('摄像头')) {
        subEl.textContent = '👉 若未看到弹窗，请查看浏览器地址栏最左侧 🔒 或最右侧的 🎥 图标';
      }
    }, 2500);

    permHint2 = setTimeout(() => {
      if (subEl && loadingText.textContent.includes('摄像头')) {
        subEl.textContent = '若设备被其他软件（微信/腾讯会议/OBS）占用，请先释放；或点击下方跳过';
      }
    }, 5500);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('no camera api');
    if (!camStream) camStream = await openCamera();
    clearTimeout(permHint1);
    clearTimeout(permHint2);
    if (subEl) subEl.textContent = '摄像头已连接，正在初始化手势识别引擎…';
    video.srcObject = camStream;
    await withTimeout(video.play(), CAMERA_TIMEOUT_MS, 'video play timeout');
    cameraStack.hidden = false;
    if (!handLandmarker) await loadLandmarker();
    mode = 'hand';
    resetAdaptiveRegion(); // 新手玩家：重新学习手的活动范围
    try { watchActiveCamera(camStream); } catch (e) {}
    resetBlades();
    startGame();
    toast('左手、右手或双手挥砍均可（食指或手刀），握拳停止');
    initCamPicker().catch(() => {});
  } catch (err) {
    clearTimeout(permHint1);
    clearTimeout(permHint2);
    console.warn('[FruitWave] 摄像头或手势模型启动失败：', err);
    teardownCamera();
    const inIframe = typeof window !== 'undefined' && window.self !== window.top;
    const curUrl = typeof window !== 'undefined' ? window.location.href : '/games/fruitwave/';
    if (btnPermStandalone) btnPermStandalone.href = curUrl;

    if (inIframe) {
      // 在 AI Studio 预览小窗中因浏览器权限受限，显示指引面板让用户自选，而不是静默强制进鼠标模式
      const permMsg = $('cam-permission-msg');
      if (permMsg) {
        permMsg.innerHTML = '在 <strong>AI Studio 预览小窗</strong> 中，受浏览器跨域安全限制无法直接调用摄像头设备。<br/><br/>👉 请点击下方按钮在独立新窗口打开，即可直接授权畅玩摄像头手势！';
      }
      showPanel(panelCamPermission);
      return;
    }

    if (err && (err.name === 'NotAllowedError' || err.message === 'permission_denied')) {
      const permMsg = $('cam-permission-msg');
      if (permMsg) {
        permMsg.innerHTML = '⚠️ <strong>摄像头权限未开启</strong>：请在浏览器地址栏 🔒 允许权限后重试，或使用鼠标模式体验。';
      }
      showPanel(panelCamPermission);
      return;
    }

    mode = 'pointer';
    resetBlades();
    startGame();
    toast('未能启动手势摄像头，已为您开启鼠标模式！', 4000);
  }
}

function analyzeHand(lm, now) {
  const p0 = lm[0]; // 手腕
  // 大拇指
  const p2 = lm[2], p3 = lm[3], p4 = lm[4];
  // 食指
  const p5 = lm[5], p6 = lm[6], p8 = lm[8];
  // 中指
  const p9 = lm[9], p10 = lm[10], p12 = lm[12];
  // 无名指与小指
  const p13 = lm[13], p14 = lm[14], p16 = lm[16];
  const p17 = lm[17], p18 = lm[18], p20 = lm[20];

  // 借鉴 open-source-hands：计算掌心坐标与手掌几何尺寸尺度
  const palm = {
    x: (p0.x + p5.x + p9.x + p17.x) / 4,
    y: (p0.y + p5.y + p9.y + p17.y) / 4,
  };
  const handScale = Math.hypot(p9.x - p0.x, p9.y - p0.y) || 0.15;

  // 儿童小手自适应映射区：用原始掌心坐标更新活动范围（成人大手自动保持默认映射区）
  updateAdaptiveRegion(palm.x, palm.y, handScale, now);

  // 儿童小手自适应系数：手部越小判定越宽松（成人手腕→中指根约 0.22 归一化距离，小手按比例放松阈值）
  // kidK = 1.0 时与成人参数完全一致，仅在小手（<0.22）时逐步放宽至 0.75
  const kidK = Math.max(0.75, Math.min(1.0, handScale / 0.22));
  const extRatio = 1 + 0.05 * kidK;      // 指尖/PIP 距离比：成人 1.05，小手放宽至 1.0375
  const scaleK = 0.92 + 0.08 * kidK;     // 相对手长阈值：成人 1.0，小手放宽至 0.98

  // 各手指末端与指节相对手腕的距离
  const dIndexTip = Math.hypot(p8.x - p0.x, p8.y - p0.y);
  const dIndexPip = Math.hypot(p6.x - p0.x, p6.y - p0.y);
  const dIndexMcp = Math.hypot(p5.x - p0.x, p5.y - p0.y);

  const dMidTip = Math.hypot(p12.x - p0.x, p12.y - p0.y);
  const dMidPip = Math.hypot(p10.x - p0.x, p10.y - p0.y);

  const dRingTip = Math.hypot(p16.x - p0.x, p16.y - p0.y);
  const dRingPip = Math.hypot(p14.x - p0.x, p14.y - p0.y);

  const dPinkyTip = Math.hypot(p20.x - p0.x, p20.y - p0.y);
  const dPinkyPip = Math.hypot(p18.x - p0.x, p18.y - p0.y);

  // 指尖伸直判定（小手 landmark 噪声占比更大，阈值随 kidK 放宽）
  const indexExtended = dIndexTip > dIndexPip * extRatio && dIndexTip > handScale * (0.88 * scaleK);
  const midExtended = dMidTip > dMidPip * extRatio && dMidTip > handScale * (0.88 * scaleK);
  const ringExtended = dRingTip > dRingPip * extRatio && dRingTip > handScale * (0.82 * scaleK);
  const pinkyExtended = dPinkyTip > dPinkyPip * extRatio && dPinkyTip > handScale * (0.78 * scaleK);

  // 借鉴 open-source-hands：5 种核心手势识别（fist | thumbs-up | chop | peace | point）
  const fourCurled = !indexExtended && !midExtended && !ringExtended && !pinkyExtended;
  // 大拇指朝上且其余四指收拢 -> 点赞姿势
  // 原固定 0.03 / 0.045 像素偏移对小手太苛刻，改为「取固定阈值与手长比例阈值中更小者」：成人不变，小手自动放宽
  const isThumbsUp = fourCurled &&
    (p4.y < p3.y - Math.min(0.03, handScale * 0.18) || p4.y < p2.y - Math.min(0.045, handScale * 0.27)) &&
    (p4.y < p0.y - handScale * 0.35);
  const isFist = fourCurled && !isThumbsUp;
  const isChop = indexExtended && midExtended && ringExtended && pinkyExtended;
  const isPeace = indexExtended && midExtended && !ringExtended && !pinkyExtended;

  let gesture = 'point';
  let reachScale = 1.0;
  let active = false;

  if (isThumbsUp) {
    gesture = 'thumbs-up';
    reachScale = 1.0;
    active = false;
  } else if (isFist) {
    gesture = 'fist';
    reachScale = 1.0;
    active = false;
  } else if (isChop) {
    gesture = 'chop';
    reachScale = 1.35; // 借鉴 open-source-hands：宽刃手刀判定范围扩展 35%！
    active = true;
  } else if (isPeace) {
    gesture = 'peace';
    reachScale = 1.15;
    active = true;
  } else if (indexExtended || midExtended || (dIndexTip > dIndexMcp * 1.12)) {
    gesture = 'point';
    reachScale = 1.0;
    active = true;
  }

  // 刀锋命中基准点
  let tip = p8;
  if (gesture === 'chop') {
    tip = { x: (p8.x + p12.x) / 2, y: (p8.y + p12.y) / 2 };
  } else if (gesture === 'peace') {
    tip = { x: (p8.x + p12.x) / 2, y: (p8.y + p12.y) / 2 };
  } else if (!indexExtended && midExtended) {
    tip = p12;
  }

  // 借鉴 open-source-hands：DEFAULT_REGION 取景框边缘补偿（镜像横向坐标）
  const screenPos = toGameScreen(1 - tip.x, tip.y);
  const palmScreen = toGameScreen(1 - palm.x, palm.y);

  return {
    active,
    tx: screenPos.x,
    ty: screenPos.y,
    tip,
    palm,
    palmScreen,
    gesture,
    reachScale,
    isFist,
    handScale,
    lm,
  };
}

// 节流到约 30fps 的本地手势推理（支持单手/双手同屏识别 + 击掌 + 点赞开局）
function detectHand(now, dt = 0.033) {
  if (mode !== 'hand' || !handLandmarker || video.readyState < 2) return;

  // 1. 节流检测：手势推理保持在 30fps（约 30ms 间隔），保障主游戏渲染 60fps 丝滑
  if (now - lastDetect < 30) return;

  // 2. 检查摄像头帧是否有更新（必须在节流检查之后判断，否则外置摄像头时钟抖动会连续误吞新帧导致降频至 15fps）
  if (video.currentTime === lastVideoTime && now - lastDetect < 90) return;
  lastVideoTime = video.currentTime;
  lastDetect = now;

  let res;
  try {
    const src = getDetectSource();
    res = handLandmarker.detectForVideo(src, now);
    detectErrors = 0;
  } catch (e) {
    if (++detectErrors > 10) {
      usePointerFallback('手势识别异常，已切换为鼠标模式');
    }
    return;
  }

  const landmarks = res.landmarks || [];
  if (landmarks.length > 0) {
    handPresent = true;
    lastHandT = now;

    // 分析所有检测到的手部（支持左手、右手、双手）
    const analyzedHands = landmarks.map((lm) => analyzeHand(lm, now));

    // 借鉴 open-source-hands：双手击掌合十检测（Clap Motion -> 全屏气刃爆破）
    if (analyzedHands.length >= 2) {
      const h0 = analyzedHands[0], h1 = analyzedHands[1];
      const palmDist = Math.hypot(h0.palm.x - h1.palm.x, h0.palm.y - h1.palm.y);
      // 儿童小手自适应：手越小合掌速度越慢、掌心贴得更近，按平均手长同步放宽速度与贴近阈值
      const scaleAvg = (h0.handScale + h1.handScale) / 2;
      const scaleF = Math.max(0.55, Math.min(1.0, scaleAvg / 0.22));
      const speedTh = 0.65 * scaleF;
      const closeTh = 0.12 + 0.03 * scaleF;
      let closingSpeed = 0;
      if (lastHandsDist > 0 && dt > 0) {
        closingSpeed = (lastHandsDist - palmDist) / dt;
      }
      if (state === 'playing' && clapCooldown <= 0) {
        if (palmDist < 0.18 && (closingSpeed > speedTh || (lastHandsDist < 0.24 && palmDist < closeTh))) {
          triggerClapBlast();
          clapCooldown = 6.0;
        }
      }
      lastHandsDist = palmDist;
    } else {
      lastHandsDist = -1;
    }

    // 借鉴 open-source-hands：点赞免触控开局 / 重新开始 (Thumbs-up hands-free start)
    const tuHand = analyzedHands.find((h) => h.gesture === 'thumbs-up');
    if (tuHand) {
      thumbsUpHandPos = tuHand.palmScreen;
      thumbsUpTimer += dt;
      if (thumbsUpTimer >= 0.8) {
        thumbsUpTimer = 0;
        playThumbsUpChime();
        if (state === 'menu' || state === 'gameover') {
          restartRound();
          toast('👍 点赞确认！免触控自动开局！', 3000);
        } else if (state === 'paused') {
          togglePause();
          toast('👍 点赞确认！继续游戏！', 2500);
        }
      }
    } else {
      thumbsUpTimer = 0;
      thumbsUpHandPos = null;
    }

    // 刀光分配
    if (analyzedHands.length === 1) {
      // 只有一只手（无论是左手还是右手），都稳定分配给第 1 把刀
      const h0 = analyzedHands[0];
      blades[0].active = h0.active;
      blades[0].tx = h0.tx;
      blades[0].ty = h0.ty;
      blades[0].gesture = h0.gesture;
      blades[0].reachScale = h0.reachScale;
      blades[0].targetSet = true;

      // 第 2 把刀收起
      blades[1].active = false;
      blades[1].targetSet = false;
      blades[1].hasPrev = false;
    } else {
      // 双手同屏：按屏幕横向位置排序，左侧给 blade 0，右侧给 blade 1，稳定不跳手
      analyzedHands.sort((a, b) => a.tx - b.tx);
      for (let i = 0; i < 2; i++) {
        const h = analyzedHands[i];
        blades[i].active = h.active;
        blades[i].tx = h.tx;
        blades[i].ty = h.ty;
        blades[i].gesture = h.gesture;
        blades[i].reachScale = h.reachScale;
        blades[i].targetSet = true;
      }
    }

    drawSkeletons(analyzedHands);
  } else {
    handPresent = false;
    lastHandsDist = -1;
    // 手离开画面超过 1.5 秒：重置自适应映射区，下次换人/换手重新学习
    if (lastObsT > 0 && now - lastObsT > 1500) resetAdaptiveRegion();
    thumbsUpTimer = 0;
    thumbsUpHandPos = null;
    for (const b of blades) {
      b.active = false;
      b.hasPrev = false;
      b.targetSet = false;
    }
    octx.clearRect(0, 0, camOverlay.width, camOverlay.height);
    if (state === 'playing' && lastHandT > 0 && now - lastHandT > 2500 && now - lastToastT > 4000) {
      toast('未检测到手部，请把手伸到摄像头前');
    }
  }
}

const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
];

// 借鉴 open-source-hands：赛博霓虹双色手部骨架 + 手势指示胶囊徽标
function drawSkeletons(analyzedHands) {
  const rawW = video.videoWidth || 320, rawH = video.videoHeight || 240;
  // 预览小窗固定渲染上限在 480x360 以内，避免第三方 1080p/4K 摄像头导致画布过大引发绘制与阴影卡顿
  const scale = Math.min(1, 480 / Math.max(rawW, rawH));
  const vw = Math.round(rawW * scale);
  const vh = Math.round(rawH * scale);
  if (camOverlay.width !== vw || camOverlay.height !== vh) {
    camOverlay.width = vw;
    camOverlay.height = vh;
  }
  octx.clearRect(0, 0, vw, vh);

  const gestureBadges = {
    'chop': '✋ 手刀斩 +35%',
    'peace': '✌️ 剑诀',
    'point': '🗡️ 剑指',
    'fist': '✊ 握拳收刃',
    'thumbs-up': '👍 点赞开局',
  };

  analyzedHands.forEach((h, idx) => {
    const lm = h.lm;
    const isEmerald = idx === 0;
    const strokeCol = isEmerald ? 'rgba(52, 211, 153, 0.95)' : 'rgba(251, 191, 36, 0.95)';
    const glowCol = isEmerald ? 'rgba(16, 185, 129, 0.45)' : 'rgba(245, 158, 11, 0.45)';

    // ① 赛博外发光骨骼
    octx.save();
    octx.shadowColor = glowCol;
    octx.shadowBlur = 8;
    octx.strokeStyle = strokeCol;
    octx.lineWidth = vw * 0.012;
    octx.lineCap = 'round';
    octx.lineJoin = 'round';
    for (const [a, b] of HAND_CONNECTIONS) {
      const A = lm[a], B = lm[b];
      octx.beginPath();
      octx.moveTo(A.x * vw, A.y * vh);
      octx.lineTo(B.x * vw, B.y * vh);
      octx.stroke();
    }
    octx.restore();

    // ② 关节高光球点
    octx.fillStyle = 'rgba(255, 255, 255, 0.95)';
    for (const p of lm) {
      octx.beginPath(); octx.arc(p.x * vw, p.y * vh, vw * 0.011, 0, Math.PI * 2); octx.fill();
    }

    // ③ 掌心瞄准环 (Palm Reticle)
    const px = h.palm.x * vw, py = h.palm.y * vh;
    octx.save();
    octx.strokeStyle = strokeCol;
    octx.lineWidth = 1.8;
    octx.beginPath();
    octx.arc(px, py, vw * 0.035, 0, Math.PI * 2);
    octx.stroke();
    octx.beginPath();
    octx.arc(px, py, 2.5, 0, Math.PI * 2);
    octx.fillStyle = strokeCol;
    octx.fill();
    octx.restore();

    // ④ 刀尖核心聚光点
    const t = h.tip;
    octx.fillStyle = h.active ? (isEmerald ? '#34d399' : '#fbbf24') : '#94a3b8';
    octx.beginPath(); octx.arc(t.x * vw, t.y * vh, vw * 0.024, 0, Math.PI * 2); octx.fill();

    // ⑤ 手势识别浮动角标徽章
    const badgeText = gestureBadges[h.gesture] || '🗡️ 挥砍';
    octx.save();
    const bx = Math.max(40, Math.min(vw - 40, px));
    const by = Math.max(22, py - vw * 0.08);
    octx.font = '700 12px Inter, -apple-system, sans-serif';
    const textW = octx.measureText(badgeText).width;
    octx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    octx.beginPath();
    octx.roundRect(bx - textW / 2 - 8, by - 12, textW + 16, 20, 10);
    octx.fill();
    octx.strokeStyle = strokeCol;
    octx.lineWidth = 1;
    octx.stroke();
    octx.textAlign = 'center';
    octx.fillStyle = '#ffffff';
    octx.fillText(badgeText, bx, by + 2);
    octx.restore();
  });
}

/* ---------------- 主循环 ---------------- */
let lastT = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min((now - lastT) / 1000, 0.05);
  lastT = now;
  detectHand(now, dt);
  if (state === 'playing') updateGame(dt, now);
  else if (state === 'menu') updateAmbient(dt);
  draw(now);
}

/* ---------------- 画布尺寸 ---------------- */
function resize() {
  const rect = canvas.getBoundingClientRect();
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = rect.width; H = rect.height;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

/* ---------------- 全屏切换（游戏无法全屏修复：⛶ 按钮 + F 键 + iframe allow 支持） ---------------- */
function isFullscreen() {
  return !!(document.fullscreenElement || document.webkitFullscreenElement);
}

function toggleFullscreen() {
  const shell = document.querySelector('.game-shell') || document.documentElement;
  try {
    if (isFullscreen()) {
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      if (exit) exit.call(document);
    } else {
      const req = shell.requestFullscreen || shell.webkitRequestFullscreen;
      if (!req) {
        toast('当前浏览器不支持全屏，请点右上角「独立新窗口打开」');
        return;
      }
      const p = req.call(shell);
      if (p && p.catch) {
        p.catch(() => toast('浏览器阻止了全屏（嵌入窗口限制），请用「独立新窗口打开」'));
      }
    }
  } catch (err) {
    toast('当前环境不支持全屏');
  }
}

function syncFullscreenUI() {
  const on = isFullscreen();
  if (btnFullscreen) {
    btnFullscreen.textContent = on ? '🗗' : '⛶';
    btnFullscreen.title = on ? '退出全屏 (F)' : '全屏 (F)';
    btnFullscreen.classList.toggle('fs-active', on);
  }
  if (btnFullscreenMenu) {
    btnFullscreenMenu.textContent = on ? '🗗 退出全屏' : '⛶ 全屏模式';
    btnFullscreenMenu.classList.toggle('fs-active', on);
  }
}

function onFsChange() {
  syncFullscreenUI();
  // 全屏切换后画布尺寸变化，下一帧重算画布分辨率
  requestAnimationFrame(resize);
}

/* ---------------- 事件绑定 ---------------- */
function canvasPos(e) {
  const rect = canvas.getBoundingClientRect();
  return { x: e.clientX - rect.left, y: e.clientY - rect.top };
}
function setPointerTarget(e) {
  if (mode !== 'pointer') return;
  pointerActive = true;
  blades[0].active = true;
  const p = canvasPos(e);
  blades[0].tx = p.x; blades[0].ty = p.y;
  blades[0].targetSet = true;
}

function bindEvents() {
  window.addEventListener('resize', resize);

  canvas.addEventListener('pointerdown', setPointerTarget);
  canvas.addEventListener('pointermove', setPointerTarget);
  canvas.addEventListener('pointerup', () => { pointerActive = false; blades[0].active = false; blades[0].hasPrev = false; });
  canvas.addEventListener('pointercancel', () => { pointerActive = false; blades[0].active = false; blades[0].hasPrev = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyF') {
      if (FS_SUPPORTED) toggleFullscreen();
    } else if (e.code === 'KeyP') {
      if (state === 'playing' || state === 'paused') togglePause();
    } else if (e.code === 'Escape') {
      // 全屏时 Esc 由浏览器原生退出全屏，不再触发游戏暂停
      if (isFullscreen()) return;
      if (state === 'playing' || state === 'paused') togglePause();
    } else if (e.code === 'KeyM') {
      toggleSound();
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state === 'playing') togglePause();
  });

  $('btn-camera-mode').addEventListener('click', startHandMode);
  const btnCancel = $('btn-cancel-loading');
  if (btnCancel) {
    btnCancel.addEventListener('click', () => {
      teardownCamera();
      showPanel(panelMenu);
    });
  }
  const btnSkip = $('btn-skip-loading');
  if (btnSkip) {
    btnSkip.addEventListener('click', () => {
      teardownCamera();
      ensureAudio();
      mode = 'pointer';
      resetBlades();
      startGame();
      toast('已切换为鼠标 / 触控板划屏模式，尽情切水果！');
    });
  }
  camPicker.addEventListener('change', () => { if (camPicker.value) switchCamera(camPicker.value); });
  if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) {
    navigator.mediaDevices.addEventListener('devicechange', handleDeviceChange);
  }

  const btnCamPos = $('btn-cam-pos');
  if (btnCamPos) {
    btnCamPos.addEventListener('click', (e) => {
      e.stopPropagation();
      const isTop = cameraStack.classList.contains('pos-top-right');
      if (isTop) {
        cameraStack.classList.remove('pos-top-right');
        cameraStack.classList.add('pos-bottom-right');
        toast('摄像头小窗已移至右下角');
      } else {
        cameraStack.classList.remove('pos-bottom-right');
        cameraStack.classList.add('pos-top-right');
        toast('摄像头小窗已移至右上角');
      }
    });
  }

  const btnCamToggle = $('btn-cam-toggle');
  if (btnCamToggle) {
    btnCamToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      const isCollapsed = cameraStack.classList.toggle('is-collapsed');
      btnCamToggle.textContent = isCollapsed ? '👁️ 展开' : '👁️ 收起';
      const badge = $('cam-badge');
      if (badge) badge.textContent = isCollapsed ? '🎥 运行中' : '🎥 摄像头识别中';
      toast(isCollapsed ? '摄像头小窗已折叠收起' : '摄像头小窗已展开');
    });
  }

  $('btn-pointer-mode').addEventListener('click', () => {
    ensureAudio();
    mode = 'pointer';
    resetBlades();
    startGame();
    toast('移动鼠标 / 触控板 / 手指来切水果');
  });
  btnPause.addEventListener('click', togglePause);
  $('btn-quit').addEventListener('click', quitToMenu);
  $('pause-resume').addEventListener('click', togglePause);
  $('pause-restart').addEventListener('click', restartRound);
  $('pause-quit').addEventListener('click', quitToMenu);
  $('go-restart').addEventListener('click', restartRound);
  $('go-menu').addEventListener('click', quitToMenu);
  btnSound.addEventListener('click', toggleSound);
  if (btnFullscreen) btnFullscreen.addEventListener('click', toggleFullscreen);
  if (btnFullscreenMenu) btnFullscreenMenu.addEventListener('click', toggleFullscreen);
  document.addEventListener('fullscreenchange', onFsChange);
  document.addEventListener('webkitfullscreenchange', onFsChange);
  // 无全屏能力的环境（如 iPhone Safari）隐藏全屏入口，避免孩子点击无效按钮
  if (!FS_SUPPORTED) {
    if (btnFullscreen) btnFullscreen.hidden = true;
    if (btnFullscreenMenu) btnFullscreenMenu.hidden = true;
  }
  syncFullscreenUI();

  if (btnPermMouse) {
    btnPermMouse.addEventListener('click', () => {
      ensureAudio();
      mode = 'pointer';
      resetBlades();
      startGame();
      toast('已切换为鼠标 / 触控板划屏模式，尽情切水果！');
    });
  }
  if (btnPermBack) {
    btnPermBack.addEventListener('click', () => {
      showPanel(panelMenu);
    });
  }
}

function toggleSound() {
  soundOn = !soundOn;
  localStorage.setItem('fruitwave-sound', soundOn ? 'on' : 'off');
  btnSound.textContent = soundOn ? '🔊' : '🔇';
  if (soundOn) ensureAudio();
}

/* ---------------- 资源静默预热 ---------------- */
function preloadVisionAssets() {
  if (handLandmarker) return;
  try {
    import(HAND_BUNDLE).then((mod) => {
      if (mod && mod.FilesetResolver) {
        mod.FilesetResolver.forVisionTasks(HAND_WASM).catch(() => {});
      }
    }).catch(() => {});
    fetch(HAND_MODEL, { mode: 'cors', cache: 'force-cache' }).catch(() => {});
  } catch (e) { /* 忽略 */ }
}

/* ---------------- 初始化 ---------------- */
function init() {
  resize();
  bindEvents();
  best = parseInt(localStorage.getItem('fruitwave-best') || '0', 10) || 0;
  soundOn = localStorage.getItem('fruitwave-sound') !== 'off';
  btnSound.textContent = soundOn ? '🔊' : '🔇';
  updateBest();
  requestAnimationFrame(loop);

  if (typeof window !== 'undefined' && window.self !== window.top) {
    if (iframeTip) iframeTip.hidden = false;
    const curUrl = window.location.href;
    if (btnMenuStandalone) btnMenuStandalone.href = curUrl;
    if (btnPermStandalone) btnPermStandalone.href = curUrl;
  }

  // 页面空闲时静默预加载手势模型，点击按钮时秒开
  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(preloadVisionAssets, { timeout: 3500 });
  } else {
    setTimeout(preloadVisionAssets, 1500);
  }
}
init();

})();
