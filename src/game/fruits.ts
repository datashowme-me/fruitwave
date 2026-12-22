import { FruitDefinition, BladeSkin } from './types';

export const FRUIT_DEFINITIONS: FruitDefinition[] = [
  { id: 'watermelon', name: '西瓜', emoji: '🍉', color: '#22c55e', flesh: '#f43f5e', rind: '#14532d', seeds: true, juice: ['#f43f5e', '#fb7185', '#ffe4e6', '#22c55e'], points: 10 },
  { id: 'strawberry', name: '草莓', emoji: '🍓', color: '#e11d48', flesh: '#fb7185', rind: '#9f1239', seeds: true, juice: ['#e11d48', '#fb7185', '#fff1f2', '#fde047'], points: 10 },
  { id: 'pineapple', name: '菠萝', emoji: '🍍', color: '#eab308', flesh: '#fde047', rind: '#a16207', seeds: false, juice: ['#facc15', '#fef08a', '#fef9c3', '#ca8a04'], points: 10 },
  { id: 'apple', name: '苹果', emoji: '🍎', color: '#dc2626', flesh: '#fef9c3', rind: '#991b1b', seeds: true, juice: ['#ef4444', '#fef08a', '#fee2e2', '#ffffff'], points: 10 },
  { id: 'orange', name: '橙子', emoji: '🍊', color: '#f97316', flesh: '#fb923c', rind: '#c2410c', seeds: false, juice: ['#fb923c', '#ffedd5', '#fed7aa', '#f97316'], points: 10 },
  { id: 'banana', name: '香蕉', emoji: '🍌', color: '#facc15', flesh: '#fef9c3', rind: '#ca8a04', seeds: false, juice: ['#fef08a', '#fef9c3', '#ffffff', '#eab308'], points: 10 },
  { id: 'kiwi', name: '猕猴桃', emoji: '🥝', color: '#84cc16', flesh: '#84cc16', rind: '#713f12', seeds: true, juice: ['#84cc16', '#bef264', '#ecfccb', '#ffffff'], points: 10 },
  { id: 'peach', name: '桃子', emoji: '🍑', color: '#fb7185', flesh: '#fed7aa', rind: '#e11d48', seeds: true, juice: ['#fb7185', '#fda4af', '#ffedd5', '#f43f5e'], points: 10 },
  { id: 'mango', name: '芒果', emoji: '🥭', color: '#f59e0b', flesh: '#fbbf24', rind: '#b45309', seeds: false, juice: ['#fbbf24', '#fde68a', '#fffbeb', '#f59e0b'], points: 10 },
  { id: 'lemon', name: '柠檬', emoji: '🍋', color: '#fde047', flesh: '#fef08a', rind: '#ca8a04', seeds: false, juice: ['#fde047', '#fef08a', '#ffffff', '#eab308'], points: 10 },
  { id: 'grape', name: '葡萄', emoji: '🍇', color: '#9333ea', flesh: '#c084fc', rind: '#581c87', seeds: false, juice: ['#a855f7', '#d8b4fe', '#f3e8ff', '#7e22ce'], points: 10 },
  { id: 'pitaya', name: '火龙果', emoji: '🌸', color: '#ec4899', flesh: '#f8fafc', rind: '#be185d', seeds: true, juice: ['#ec4899', '#f472b6', '#ffffff', '#db2777'], points: 15 },
  // Special Fruits for Frenzy & Arcade mode
  { id: 'freeze_banana', name: '极寒冰蕉', emoji: '❄️', color: '#38bdf8', flesh: '#e0f2fe', rind: '#0369a1', seeds: false, juice: ['#38bdf8', '#7dd3fc', '#e0f2fe', '#ffffff'], points: 20, isSpecial: true, specialType: 'freeze' },
  { id: 'frenzy_dragon', name: '狂暴火龙果', emoji: '🔥', color: '#f97316', flesh: '#ffedd5', rind: '#9a3412', seeds: true, juice: ['#f97316', '#fb923c', '#fef08a', '#ea580c'], points: 25, isSpecial: true, specialType: 'frenzy' },
  { id: 'golden_watermelon', name: '黄金宝瓜', emoji: '👑', color: '#fbbf24', flesh: '#fef08a', rind: '#b45309', seeds: true, juice: ['#fbbf24', '#fde047', '#ffffff', '#f59e0b'], points: 50, isSpecial: true, specialType: 'golden' },
];

export const BLADE_SKINS: BladeSkin[] = [
  {
    id: 'emerald',
    name: '翡翠疾刃',
    nameEn: 'Emerald Katana',
    description: '原版经典道场刀芒，如疾风过林，凌厉轻快。',
    color: '#10b981',
    secondaryColor: '#34d399',
    glowColor: 'rgba(16, 185, 129, 0.75)',
    sparkColors: ['#34d399', '#6ee7b7', '#a7f3d0', '#ffffff'],
    particleType: 'sparks',
    icon: '🍃',
  },
  {
    id: 'flame',
    name: '红莲火刃',
    nameEn: 'Crimson Flame',
    description: '炙热烈焰附魔，挥砍伴随赤焰火花与高温爆裂。',
    color: '#f97316',
    secondaryColor: '#ef4444',
    glowColor: 'rgba(239, 68, 68, 0.85)',
    sparkColors: ['#ef4444', '#f97316', '#fbbf24', '#ffffff'],
    particleType: 'flames',
    icon: '🔥',
  },
  {
    id: 'cyber',
    name: '赛博雷光',
    nameEn: 'Cyber Arc',
    description: '未来脉冲粒子光刃，划过虚空留下闪电电弧。',
    color: '#06b6d4',
    secondaryColor: '#3b82f6',
    glowColor: 'rgba(6, 182, 212, 0.85)',
    sparkColors: ['#22d3ee', '#67e8f9', '#93c5fd', '#ffffff'],
    particleType: 'lightning',
    icon: '⚡',
  },
  {
    id: 'sakura',
    name: '落樱飞刃',
    nameEn: 'Sakura Petals',
    description: '和风落樱刀芒，剑气所至飞舞粉色花瓣与微光。',
    color: '#f43f5e',
    secondaryColor: '#f472b6',
    glowColor: 'rgba(244, 63, 94, 0.75)',
    sparkColors: ['#fb7185', '#fda4af', '#f472b6', '#fff1f2'],
    particleType: 'petals',
    icon: '🌸',
  },
  {
    id: 'solar',
    name: '日轮耀斑',
    nameEn: 'Solar Radiance',
    description: '天照圣光凝聚之刃，金辉闪耀，斩击附带星芒。',
    color: '#eab308',
    secondaryColor: '#f59e0b',
    glowColor: 'rgba(234, 179, 8, 0.85)',
    sparkColors: ['#facc15', '#fde047', '#fef08a', '#ffffff'],
    particleType: 'stars',
    icon: '☀️',
  },
];

export const SPRITE_S = 320;
export const SPRITE_R = 114;

export function hexToRgba(hex: string, alpha = 1): string {
  const n = parseInt(hex.replace('#', ''), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r},${g},${b},${alpha})`;
}

export function shade(hex: string, k: number): string {
  const n = parseInt(hex.replace('#', ''), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const f = (v: number) => Math.round(Math.max(0, Math.min(255, v + (255 - v) * k)));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}

// Deterministic pseudo-random helper for stable hand-crafted textures across frames
function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function drawSpecularSheen(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, intensity = 0.5) {
  ctx.save();
  const gleam = ctx.createRadialGradient(
    cx - r * 0.32,
    cy - r * 0.34,
    2,
    cx - r * 0.28,
    cy - r * 0.30,
    r * 0.44
  );
  gleam.addColorStop(0, `rgba(255,255,255,${intensity})`);
  gleam.addColorStop(0.55, `rgba(255,255,255,${intensity * 0.25})`);
  gleam.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gleam;
  ctx.beginPath();
  ctx.ellipse(cx - r * 0.28, cy - r * 0.32, r * 0.34, r * 0.22, -0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawLeaf(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, len: number, col1 = '#4ade80', col2 = '#15803d') {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const grad = ctx.createLinearGradient(0, 0, len, 0);
  grad.addColorStop(0, col2);
  grad.addColorStop(0.6, col1);
  grad.addColorStop(1, '#86efac');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.45, -len * 0.44, len, 0);
  ctx.quadraticCurveTo(len * 0.45, len * 0.44, 0, 0);
  ctx.closePath();
  ctx.fill();
  // Midrib vein
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(len * 0.1, 0);
  ctx.lineTo(len * 0.82, 0);
  ctx.stroke();
  ctx.restore();
}

/**
 * Hand-crafted procedural offscreen WHOLE fruit sprite (Zero system emojis!)
 */
export function makeFruitSprite(f: FruitDefinition): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = SPRITE_S;
  c.height = SPRITE_S;
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  const cx = SPRITE_S / 2;
  const cy = SPRITE_S / 2 + 4;
  const r = SPRITE_R * 0.88;

  // Soft warm ambient halo + contact drop shadow
  ctx.save();
  const halo = ctx.createRadialGradient(cx, cy, r * 0.3, cx, cy, r * 1.25);
  halo.addColorStop(0, hexToRgba(f.color, f.isSpecial ? 0.38 : 0.22));
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 10;

  switch (f.id) {
    case 'watermelon':
    case 'golden_watermelon': {
      const isGold = f.id === 'golden_watermelon';
      // Oval melon body
      const rx = r * 1.04;
      const ry = r * 0.94;
      const baseGrad = ctx.createRadialGradient(cx - rx * 0.28, cy - ry * 0.3, r * 0.1, cx, cy, rx);
      if (isGold) {
        baseGrad.addColorStop(0, '#fef08a');
        baseGrad.addColorStop(0.5, '#f59e0b');
        baseGrad.addColorStop(1, '#78350f');
      } else {
        baseGrad.addColorStop(0, '#4ade80');
        baseGrad.addColorStop(0.55, '#16a34a');
        baseGrad.addColorStop(1, '#052e16');
      }
      ctx.fillStyle = baseGrad;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowColor = 'transparent';

      // Clip inside melon to draw authentic jagged dark-green/gold stripes
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.clip();
      ctx.strokeStyle = isGold ? 'rgba(120, 53, 15, 0.55)' : 'rgba(5, 46, 22, 0.72)';
      ctx.lineWidth = 15;
      ctx.lineCap = 'round';
      for (let s = -2; s <= 2; s++) {
        ctx.beginPath();
        const xOff = s * rx * 0.34;
        for (let step = -10; step <= 10; step++) {
          const t = step / 10;
          const y = cy + t * ry * 1.15;
          const curve = Math.cos(t * Math.PI * 0.5) * xOff;
          const zig = (step % 2 === 0 ? 1 : -1) * 5.5;
          const x = cx + curve + zig;
          if (step === -10) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.restore();

      // Curly stem
      ctx.strokeStyle = isGold ? '#b45309' : '#3f6212';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, cy - ry + 6);
      ctx.quadraticCurveTo(cx + 8, cy - ry - 20, cx + 22, cy - ry - 14);
      ctx.stroke();

      drawSpecularSheen(ctx, cx, cy, r, isGold ? 0.75 : 0.45);
      break;
    }

    case 'strawberry': {
      // Heart-tapered berry silhouette
      const grad = ctx.createRadialGradient(cx - r * 0.25, cy - r * 0.25, r * 0.08, cx, cy, r * 1.05);
      grad.addColorStop(0, '#fb7185');
      grad.addColorStop(0.45, '#e11d48');
      grad.addColorStop(1, '#881337');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(cx, cy + r * 0.96);
      ctx.bezierCurveTo(cx + r * 0.95, cy + r * 0.45, cx + r * 1.02, cy - r * 0.65, cx, cy - r * 0.72);
      ctx.bezierCurveTo(cx - r * 1.02, cy - r * 0.65, cx - r * 0.95, cy + r * 0.45, cx, cy + r * 0.96);
      ctx.closePath();
      ctx.fill();
      ctx.shadowColor = 'transparent';

      // Golden recessed achenes (seeds)
      const rows = [
        { y: -0.32, count: 5, spread: 0.58 },
        { y: -0.02, count: 6, spread: 0.66 },
        { y: 0.28, count: 5, spread: 0.50 },
        { y: 0.56, count: 3, spread: 0.28 },
      ];
      for (const row of rows) {
        for (let i = 0; i < row.count; i++) {
          const frac = row.count === 1 ? 0 : (i / (row.count - 1)) * 2 - 1;
          const sx = cx + frac * r * row.spread;
          const sy = cy + row.y * r;
          ctx.fillStyle = 'rgba(120, 10, 35, 0.55)';
          ctx.beginPath();
          ctx.ellipse(sx, sy + 2, 4.5, 6.5, frac * 0.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.ellipse(sx, sy, 3.2, 5.0, frac * 0.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Leafy green calyx crown
      for (let k = -2; k <= 2; k++) {
        drawLeaf(ctx, cx + k * 8, cy - r * 0.66, -Math.PI / 2 + k * 0.55, 44, '#4ade80', '#15803d');
      }
      drawSpecularSheen(ctx, cx, cy, r * 0.9, 0.42);
      break;
    }

    case 'pineapple': {
      // Spiky leafy crown first (behind body top)
      ctx.shadowColor = 'transparent';
      for (let k = -3; k <= 3; k++) {
        const ang = -Math.PI / 2 + k * 0.26;
        const len = 72 - Math.abs(k) * 8;
        drawLeaf(ctx, cx + k * 6, cy - r * 0.62, ang, len, '#4ade80', '#166534');
      }

      // Oval golden body
      const rx = r * 0.78;
      const ry = r * 0.92;
      const pGrad = ctx.createRadialGradient(cx - rx * 0.25, cy - ry * 0.2, 8, cx, cy + 12, ry * 1.1);
      pGrad.addColorStop(0, '#fef08a');
      pGrad.addColorStop(0.55, '#eab308');
      pGrad.addColorStop(1, '#854d0e');
      ctx.fillStyle = pGrad;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 16, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      // Criss-cross diamond scale lattice
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(cx, cy + 16, rx, ry, 0, 0, Math.PI * 2);
      ctx.clip();
      ctx.strokeStyle = 'rgba(133, 77, 14, 0.58)';
      ctx.lineWidth = 4;
      for (let d = -8; d <= 8; d++) {
        ctx.beginPath();
        ctx.moveTo(cx + d * 24 - 90, cy - 90);
        ctx.lineTo(cx + d * 24 + 90, cy + 130);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx + d * 24 + 90, cy - 90);
        ctx.lineTo(cx + d * 24 - 90, cy + 130);
        ctx.stroke();
      }
      ctx.restore();
      drawSpecularSheen(ctx, cx, cy + 12, r * 0.85, 0.42);
      break;
    }

    case 'apple': {
      // Classic lobed apple silhouette
      const aGrad = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.28, 8, cx, cy, r * 1.05);
      aGrad.addColorStop(0, '#f87171');
      aGrad.addColorStop(0.45, '#dc2626');
      aGrad.addColorStop(0.9, '#991b1b');
      aGrad.addColorStop(1, '#450a0a');
      ctx.fillStyle = aGrad;
      ctx.beginPath();
      ctx.moveTo(cx, cy - r * 0.72);
      ctx.bezierCurveTo(cx + r * 0.55, cy - r * 1.06, cx + r * 1.15, cy - r * 0.35, cx + r * 0.86, cy + r * 0.45);
      ctx.bezierCurveTo(cx + r * 0.65, cy + r * 0.98, cx + r * 0.2, cy + r * 0.96, cx, cy + r * 0.82);
      ctx.bezierCurveTo(cx - r * 0.2, cy + r * 0.96, cx - r * 0.65, cy + r * 0.98, cx - r * 0.86, cy + r * 0.45);
      ctx.bezierCurveTo(cx - r * 1.15, cy - r * 0.35, cx - r * 0.55, cy - r * 1.06, cx, cy - r * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.shadowColor = 'transparent';

      // Stem dimple + wooden stem + crisp green leaf
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, cy - r * 0.70);
      ctx.quadraticCurveTo(cx + 4, cy - r * 0.95, cx + 12, cy - r * 1.05);
      ctx.stroke();
      drawLeaf(ctx, cx + 6, cy - r * 0.88, -0.45, 52, '#4ade80', '#15803d');
      drawSpecularSheen(ctx, cx, cy, r, 0.55);
      break;
    }

    case 'orange': {
      const oGrad = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, 8, cx, cy, r);
      oGrad.addColorStop(0, '#fdba74');
      oGrad.addColorStop(0.45, '#f97316');
      oGrad.addColorStop(0.88, '#c2410c');
      oGrad.addColorStop(1, '#7c2d12');
      ctx.fillStyle = oGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.92, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowColor = 'transparent';

      // Subtle dimpled citrus peel pores
      const rand = seededRandom(42);
      ctx.fillStyle = 'rgba(124, 45, 18, 0.28)';
      for (let i = 0; i < 42; i++) {
        const ang = rand() * Math.PI * 2;
        const dist = Math.sqrt(rand()) * r * 0.82;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(ang) * dist, cy + Math.sin(ang) * dist, 1.8 + rand() * 1.4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Stem button + leaf
      ctx.fillStyle = '#365314';
      ctx.beginPath();
      ctx.arc(cx, cy - r * 0.86, 7, 0, Math.PI * 2);
      ctx.fill();
      drawLeaf(ctx, cx + 4, cy - r * 0.86, -0.35, 50, '#4ade80', '#166534');
      drawSpecularSheen(ctx, cx, cy, r * 0.92, 0.45);
      break;
    }

    case 'banana':
    case 'freeze_banana': {
      const isIce = f.id === 'freeze_banana';
      const bGrad = ctx.createLinearGradient(cx - r, cy - r * 0.5, cx + r, cy + r * 0.7);
      if (isIce) {
        bGrad.addColorStop(0, '#e0f2fe');
        bGrad.addColorStop(0.45, '#38bdf8');
        bGrad.addColorStop(1, '#0369a1');
      } else {
        bGrad.addColorStop(0, '#fef9c3');
        bGrad.addColorStop(0.45, '#facc15');
        bGrad.addColorStop(1, '#a16207');
      }
      ctx.fillStyle = bGrad;
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.78, cy - r * 0.48);
      ctx.quadraticCurveTo(cx - r * 0.22, cy + r * 0.45, cx + r * 0.88, cy + r * 0.14);
      ctx.quadraticCurveTo(cx + r * 0.15, cy + r * 0.98, cx - r * 0.86, cy + r * 0.12);
      ctx.quadraticCurveTo(cx - r * 1.02, cy - r * 0.25, cx - r * 0.78, cy - r * 0.48);
      ctx.closePath();
      ctx.fill();
      ctx.shadowColor = 'transparent';

      // Ridged facet highlight
      ctx.strokeStyle = isIce ? 'rgba(255,255,255,0.75)' : 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.70, cy - r * 0.22);
      ctx.quadraticCurveTo(cx - r * 0.1, cy + r * 0.52, cx + r * 0.72, cy + r * 0.22);
      ctx.stroke();

      // Dark tips
      ctx.fillStyle = isIce ? '#0c4a6e' : '#713f12';
      ctx.beginPath();
      ctx.arc(cx - r * 0.80, cy - r * 0.46, 6, 0, Math.PI * 2);
      ctx.arc(cx + r * 0.86, cy + r * 0.14, 5, 0, Math.PI * 2);
      ctx.fill();

      if (isIce) {
        // Crystalline frost glints
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        const pts = [[cx - 10, cy + 16], [cx + 28, cy + 28]];
        for (const [px, py] of pts) {
          for (let k = 0; k < 3; k++) {
            const a = (k * Math.PI) / 3;
            ctx.beginPath();
            ctx.moveTo(px - Math.cos(a) * 11, py - Math.sin(a) * 11);
            ctx.lineTo(px + Math.cos(a) * 11, py + Math.sin(a) * 11);
            ctx.stroke();
          }
        }
      }
      break;
    }

    case 'kiwi': {
      // Fuzzy brown oval exterior
      const kGrad = ctx.createRadialGradient(cx - r * 0.25, cy - r * 0.25, 8, cx, cy, r * 0.95);
      kGrad.addColorStop(0, '#b48a5a');
      kGrad.addColorStop(0.55, '#85582d');
      kGrad.addColorStop(1, '#452811');
      ctx.fillStyle = kGrad;
      ctx.beginPath();
      ctx.ellipse(cx, cy, r * 0.94, r * 0.78, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowColor = 'transparent';

      // Fine fuzzy hair strokes
      const rand = seededRandom(77);
      ctx.strokeStyle = 'rgba(217, 179, 130, 0.35)';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 65; i++) {
        const a = rand() * Math.PI * 2;
        const d = Math.sqrt(rand()) * r * 0.74;
        const x = cx + Math.cos(a) * d;
        const y = cy + Math.sin(a) * d * 0.85;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (rand() - 0.5) * 9, y + (rand() - 0.5) * 9);
        ctx.stroke();
      }
      // Subtle emerald crown ring hint at stem
      ctx.fillStyle = '#3f6212';
      ctx.beginPath();
      ctx.arc(cx - r * 0.84, cy + r * 0.16, 7, 0, Math.PI * 2);
      ctx.fill();
      drawSpecularSheen(ctx, cx, cy, r * 0.82, 0.25);
      break;
    }

    case 'peach': {
      const pGrad = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.25, 10, cx, cy, r * 1.05);
      pGrad.addColorStop(0, '#fef08a');
      pGrad.addColorStop(0.4, '#fda4af');
      pGrad.addColorStop(0.75, '#f43f5e');
      pGrad.addColorStop(1, '#9f1239');
      ctx.fillStyle = pGrad;
      ctx.beginPath();
      ctx.moveTo(cx, cy + r * 0.96);
      ctx.bezierCurveTo(cx + r * 1.05, cy + r * 0.55, cx + r * 1.08, cy - r * 0.75, cx, cy - r * 0.68);
      ctx.bezierCurveTo(cx - r * 1.08, cy - r * 0.75, cx - r * 1.05, cy + r * 0.55, cx, cy + r * 0.96);
      ctx.closePath();
      ctx.fill();
      ctx.shadowColor = 'transparent';

      // Soft peach cleft crease
      ctx.strokeStyle = 'rgba(159, 18, 57, 0.35)';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, cy - r * 0.64);
      ctx.quadraticCurveTo(cx + r * 0.22, cy + r * 0.05, cx, cy + r * 0.88);
      ctx.stroke();

      drawLeaf(ctx, cx + 6, cy - r * 0.68, -0.5, 56, '#4ade80', '#15803d');
      drawSpecularSheen(ctx, cx - 10, cy, r * 0.9, 0.42);
      break;
    }

    case 'mango': {
      const mGrad = ctx.createLinearGradient(cx - r * 0.8, cy - r * 0.8, cx + r * 0.8, cy + r * 0.8);
      mGrad.addColorStop(0, '#ef4444');
      mGrad.addColorStop(0.35, '#f97316');
      mGrad.addColorStop(0.7, '#facc15');
      mGrad.addColorStop(1, '#65a30d');
      ctx.fillStyle = mGrad;
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.2, cy - r * 0.9);
      ctx.bezierCurveTo(cx + r * 0.9, cy - r * 0.85, cx + r * 1.02, cy + r * 0.35, cx + r * 0.28, cy + r * 0.92);
      ctx.bezierCurveTo(cx - r * 0.42, cy + r * 1.05, cx - r * 0.98, cy + r * 0.38, cx - r * 0.72, cy - r * 0.32);
      ctx.bezierCurveTo(cx - r * 0.58, cy - r * 0.72, cx - r * 0.45, cy - r * 0.9, cx - r * 0.2, cy - r * 0.9);
      ctx.closePath();
      ctx.fill();
      ctx.shadowColor = 'transparent';
      drawLeaf(ctx, cx - r * 0.16, cy - r * 0.88, -0.25, 54, '#4ade80', '#166534');
      drawSpecularSheen(ctx, cx, cy, r * 0.9, 0.5);
      break;
    }

    case 'lemon': {
      const lGrad = ctx.createRadialGradient(cx - r * 0.28, cy - r * 0.28, 6, cx, cy, r * 1.05);
      lGrad.addColorStop(0, '#fefce8');
      lGrad.addColorStop(0.45, '#fde047');
      lGrad.addColorStop(0.88, '#eab308');
      lGrad.addColorStop(1, '#854d0e');
      ctx.fillStyle = lGrad;
      ctx.beginPath();
      ctx.moveTo(cx - r * 1.04, cy);
      ctx.bezierCurveTo(cx - r * 0.78, cy - r * 0.86, cx + r * 0.78, cy - r * 0.86, cx + r * 1.04, cy);
      ctx.bezierCurveTo(cx + r * 0.78, cy + r * 0.86, cx - r * 0.78, cy + r * 0.86, cx - r * 1.04, cy);
      ctx.closePath();
      ctx.fill();
      ctx.shadowColor = 'transparent';
      drawLeaf(ctx, cx - r * 0.78, cy - r * 0.25, -2.1, 46, '#4ade80', '#15803d');
      drawSpecularSheen(ctx, cx, cy, r * 0.85, 0.55);
      break;
    }

    case 'grape': {
      // Cluster of glossy purple berries
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = '#65a30d';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, cy - r * 0.96);
      ctx.lineTo(cx, cy - r * 0.55);
      ctx.stroke();
      drawLeaf(ctx, cx + 4, cy - r * 0.84, -0.35, 52, '#4ade80', '#166534');

      const berries = [
        [-42, -32], [0, -36], [42, -32],
        [-54, 4], [-18, 6], [18, 6], [54, 4],
        [-36, 40], [0, 44], [36, 40],
        [-18, 74], [18, 74],
        [0, 96],
      ];
      for (const [bx, by] of berries) {
        const px = cx + bx * 0.82;
        const py = cy + by * 0.82;
        const br = 25;
        const gGrad = ctx.createRadialGradient(px - 8, py - 8, 2, px, py, br);
        gGrad.addColorStop(0, '#e9d5ff');
        gGrad.addColorStop(0.35, '#a855f7');
        gGrad.addColorStop(0.85, '#6b21a8');
        gGrad.addColorStop(1, '#3b0764');
        ctx.fillStyle = gGrad;
        ctx.beginPath();
        ctx.arc(px, py, br, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'pitaya':
    case 'frenzy_dragon': {
      const isFrenzy = f.id === 'frenzy_dragon';
      // Flame-tipped scales around oval pitaya
      ctx.shadowColor = 'transparent';
      const scaleCount = 9;
      for (let i = 0; i < scaleCount; i++) {
        const ang = (i / scaleCount) * Math.PI * 2;
        const sx = cx + Math.cos(ang) * r * 0.72;
        const sy = cy + Math.sin(ang) * r * 0.80;
        drawLeaf(
          ctx,
          sx,
          sy,
          ang,
          44,
          isFrenzy ? '#facc15' : '#a3e635',
          isFrenzy ? '#ea580c' : '#db2777'
        );
      }
      const dGrad = ctx.createRadialGradient(cx - r * 0.25, cy - r * 0.28, 10, cx, cy, r * 0.92);
      if (isFrenzy) {
        dGrad.addColorStop(0, '#fde047');
        dGrad.addColorStop(0.45, '#f97316');
        dGrad.addColorStop(1, '#9a3412');
      } else {
        dGrad.addColorStop(0, '#f9a8d4');
        dGrad.addColorStop(0.48, '#ec4899');
        dGrad.addColorStop(1, '#831843');
      }
      ctx.fillStyle = dGrad;
      ctx.beginPath();
      ctx.ellipse(cx, cy, r * 0.80, r * 0.90, 0, 0, Math.PI * 2);
      ctx.fill();
      drawSpecularSheen(ctx, cx, cy, r * 0.85, 0.48);
      break;
    }

    default: {
      const grad = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, 6, cx, cy, r);
      grad.addColorStop(0, shade(f.color, 0.35));
      grad.addColorStop(1, f.rind);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.9, 0, Math.PI * 2);
      ctx.fill();
      drawSpecularSheen(ctx, cx, cy, r * 0.9, 0.45);
    }
  }

  ctx.restore();

  // Special radiant aura ring for special fruits
  if (f.isSpecial) {
    ctx.save();
    const auraColor = f.specialType === 'freeze' ? '#38bdf8' : f.specialType === 'frenzy' ? '#fb923c' : '#fbbf24';
    ctx.strokeStyle = auraColor;
    ctx.lineWidth = 4;
    ctx.shadowColor = auraColor;
    ctx.shadowBlur = 18;
    ctx.setLineDash([14, 8]);
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.06, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  return c;
}

/**
 * Hand-crafted procedural ANATOMICAL CROSS-SECTION sprite (used when fruits split into halves!)
 * Shows layered outer rind, pale pith, radial pulp fibers, and natural seed/core placement.
 */
export function makeFruitCrossSectionSprite(f: FruitDefinition): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = SPRITE_S;
  c.height = SPRITE_S;
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  const cx = SPRITE_S / 2;
  const cy = SPRITE_S / 2;
  const r = SPRITE_R * 0.88;

  // 1. Outer Rind Layer
  ctx.fillStyle = f.rind;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  // 2. Inner Pith / Albedo Layer
  const hasWhitePith = ['watermelon', 'golden_watermelon', 'orange', 'lemon', 'pitaya', 'frenzy_dragon', 'apple'].includes(f.id);
  const pithR = r * (hasWhitePith ? 0.91 : 0.94);
  ctx.fillStyle = hasWhitePith ? '#fefce8' : shade(f.flesh, 0.35);
  ctx.beginPath();
  ctx.arc(cx, cy, pithR, 0, Math.PI * 2);
  ctx.fill();

  // 3. Juicy Flesh Core
  const fleshR = r * (hasWhitePith ? 0.83 : 0.89);
  const fleshGrad = ctx.createRadialGradient(cx, cy, fleshR * 0.08, cx, cy, fleshR);
  if (f.id === 'kiwi') {
    fleshGrad.addColorStop(0, '#fef9c3');
    fleshGrad.addColorStop(0.28, '#d9f99d');
    fleshGrad.addColorStop(0.65, '#84cc16');
    fleshGrad.addColorStop(1, '#4d7c0f');
  } else if (f.id === 'watermelon') {
    fleshGrad.addColorStop(0, '#ff4d6d');
    fleshGrad.addColorStop(0.75, '#f43f5e');
    fleshGrad.addColorStop(1, '#e11d48');
  } else if (f.id === 'pitaya') {
    fleshGrad.addColorStop(0, '#ffffff');
    fleshGrad.addColorStop(0.85, '#f1f5f9');
    fleshGrad.addColorStop(1, '#fbcfe8');
  } else {
    fleshGrad.addColorStop(0, shade(f.flesh, 0.38));
    fleshGrad.addColorStop(0.75, f.flesh);
    fleshGrad.addColorStop(1, shade(f.color, -0.1));
  }
  ctx.fillStyle = fleshGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, fleshR, 0, Math.PI * 2);
  ctx.fill();

  // 4. Anatomical Fruit-Specific Internal Details
  if (f.id === 'orange' || f.id === 'lemon') {
    // Radial citrus segments with translucent juicy membranes
    const segments = 9;
    ctx.strokeStyle = 'rgba(255, 255, 240, 0.85)';
    ctx.lineWidth = 4;
    for (let i = 0; i < segments; i++) {
      const a = (i / segments) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * fleshR, cy + Math.sin(a) * fleshR);
      ctx.stroke();
    }
    ctx.fillStyle = '#fefce8';
    ctx.beginPath();
    ctx.arc(cx, cy, fleshR * 0.14, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.id === 'watermelon' || f.id === 'golden_watermelon') {
    // Double ring of teardrop watermelon seeds
    const seedColor = f.id === 'golden_watermelon' ? '#78350f' : '#1c1917';
    ctx.fillStyle = seedColor;
    for (let ring = 0; ring < 2; ring++) {
      const count = ring === 0 ? 6 : 12;
      const dist = fleshR * (ring === 0 ? 0.36 : 0.65);
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + ring * 0.25;
        ctx.save();
        ctx.translate(cx + Math.cos(a) * dist, cy + Math.sin(a) * dist);
        ctx.rotate(a + Math.PI / 2);
        ctx.beginPath();
        ctx.ellipse(0, 0, 3.8, 7.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  } else if (f.id === 'kiwi') {
    // Radial white fibrous rays + tight ring of tiny black seeds
    ctx.strokeStyle = 'rgba(254, 249, 195, 0.72)';
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * fleshR * 0.18, cy + Math.sin(a) * fleshR * 0.18);
      ctx.lineTo(cx + Math.cos(a) * fleshR * 0.78, cy + Math.sin(a) * fleshR * 0.78);
      ctx.stroke();
    }
    ctx.fillStyle = '#1c1917';
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      const dist = fleshR * (0.40 + (i % 2) * 0.08);
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * dist, cy + Math.sin(a) * dist, 2.2, 4.2, a, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (f.id === 'pitaya' || f.id === 'frenzy_dragon') {
    // Scattered crisp black pitaya seeds across flesh
    const rand = seededRandom(f.id === 'pitaya' ? 101 : 202);
    ctx.fillStyle = '#0f172a';
    for (let i = 0; i < 48; i++) {
      const a = rand() * Math.PI * 2;
      const d = Math.sqrt(rand()) * fleshR * 0.84;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (f.id === 'apple') {
    // Pale core star + two brown apple pips
    ctx.strokeStyle = 'rgba(217, 119, 6, 0.28)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, fleshR * 0.34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#451a03';
    ctx.beginPath();
    ctx.ellipse(cx - 11, cy, 4.5, 8, -0.25, 0, Math.PI * 2);
    ctx.ellipse(cx + 11, cy, 4.5, 8, 0.25, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.id === 'peach' || f.id === 'mango') {
    // Woody central pit
    const pitGrad = ctx.createRadialGradient(cx - 6, cy - 6, 2, cx, cy, fleshR * 0.36);
    pitGrad.addColorStop(0, '#d97706');
    pitGrad.addColorStop(1, '#78350f');
    ctx.fillStyle = pitGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy, fleshR * 0.26, fleshR * 0.34, 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.id === 'strawberry') {
    // Pale inner strawberry core
    ctx.fillStyle = '#ffe4e6';
    ctx.beginPath();
    ctx.arc(cx, cy, fleshR * 0.35, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.id === 'pineapple') {
    // Fibrous central pineapple ring
    ctx.strokeStyle = 'rgba(202, 138, 4, 0.45)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, fleshR * 0.30, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 5. Wet freshly-cut specular sheen across the exposed pulp
  drawSpecularSheen(ctx, cx, cy, fleshR, 0.38);

  return c;
}

/**
 * Giant Multi-Slice Boss Fruit sprite (Radiant Royal Watermelon / Pomegranate)
 */
export function makeGiantBossSprite(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = SPRITE_S;
  c.height = SPRITE_S;
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  const cx = SPRITE_S / 2;
  const cy = SPRITE_S / 2;
  const r = SPRITE_R * 0.96;

  // Golden radiant aura
  const aura = ctx.createRadialGradient(cx, cy, r * 0.4, cx, cy, r * 1.28);
  aura.addColorStop(0, 'rgba(251, 191, 36, 0.55)');
  aura.addColorStop(0.65, 'rgba(244, 63, 94, 0.22)');
  aura.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.28, 0, Math.PI * 2);
  ctx.fill();

  // Deep crimson-ruby royal pomegranate / mega-melon shell
  const grad = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, 10, cx, cy, r);
  grad.addColorStop(0, '#fda4af');
  grad.addColorStop(0.35, '#e11d48');
  grad.addColorStop(0.8, '#881337');
  grad.addColorStop(1, '#4c0519');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.92, 0, Math.PI * 2);
  ctx.fill();

  // Gold ornamental dojo bands
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.92, 0, Math.PI * 2);
  ctx.clip();
  ctx.strokeStyle = 'rgba(253, 224, 71, 0.55)';
  ctx.lineWidth = 9;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.ellipse(cx + i * 32, cy, r * 0.34, r * 1.05, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Crown calyx at top
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.moveTo(cx - 26, cy - r * 0.85);
  ctx.lineTo(cx - 18, cy - r * 1.12);
  ctx.lineTo(cx - 4, cy - r * 0.94);
  ctx.lineTo(cx + 4, cy - r * 1.16);
  ctx.lineTo(cx + 16, cy - r * 0.94);
  ctx.lineTo(cx + 26, cy - r * 1.08);
  ctx.lineTo(cx + 22, cy - r * 0.84);
  ctx.closePath();
  ctx.fill();

  // Subtle target ring
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 4;
  ctx.shadowColor = '#f59e0b';
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.95, 0, Math.PI * 2);
  ctx.stroke();

  drawSpecularSheen(ctx, cx, cy, r * 0.9, 0.62);
  return c;
}

/**
 * Hand-crafted Cast-Iron Riveted Bomb sprite (Zero emoji)
 */
export function makeBombSprite(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = SPRITE_S;
  c.height = SPRITE_S;
  const g = c.getContext('2d');
  if (!g) return c;
  const cx = SPRITE_S / 2;
  const cy = SPRITE_S / 2 + 12;
  const r = SPRITE_R * 0.84;

  // Danger crimson pulse aura
  const aura = g.createRadialGradient(cx, cy, r * 0.45, cx, cy, r * 1.38);
  aura.addColorStop(0, 'rgba(239, 68, 68, 0.42)');
  aura.addColorStop(0.68, 'rgba(220, 38, 38, 0.14)');
  aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
  g.fillStyle = aura;
  g.beginPath();
  g.arc(cx, cy, r * 1.38, 0, Math.PI * 2);
  g.fill();

  // Metallic cast-iron sphere
  g.save();
  g.shadowColor = 'rgba(0,0,0,0.55)';
  g.shadowBlur = 18;
  g.shadowOffsetY = 10;
  const grad = g.createRadialGradient(cx - r * 0.34, cy - r * 0.34, r * 0.05, cx, cy, r);
  grad.addColorStop(0, '#71717a');
  grad.addColorStop(0.38, '#3f3f46');
  grad.addColorStop(0.78, '#18181b');
  grad.addColorStop(1, '#09090b');
  g.fillStyle = grad;
  g.beginPath();
  g.arc(cx, cy, r, 0, Math.PI * 2);
  g.fill();
  g.restore();

  // Red danger band & crisp white painted X warning mark (instead of emoji)
  g.save();
  g.strokeStyle = '#ef4444';
  g.lineWidth = 11;
  g.lineCap = 'round';
  g.shadowColor = 'rgba(239, 68, 68, 0.8)';
  g.shadowBlur = 12;
  const cr = r * 0.34;
  g.beginPath();
  g.moveTo(cx - cr, cy - cr);
  g.lineTo(cx + cr, cy + cr);
  g.moveTo(cx + cr, cy - cr);
  g.lineTo(cx - cr, cy + cr);
  g.stroke();
  g.restore();

  // Metallic specular sheen
  drawSpecularSheen(g, cx, cy, r, 0.58);

  // Riveted iron fuse collar (Chrome 96+ compatible rounded rect)
  g.fillStyle = '#52525b';
  g.strokeStyle = '#27272a';
  g.lineWidth = 3;
  const colX = cx - 18;
  const colY = cy - r - 12;
  const colW = 36;
  const colH = 18;
  const colR = 5;
  g.beginPath();
  g.moveTo(colX + colR, colY);
  g.lineTo(colX + colW - colR, colY);
  g.quadraticCurveTo(colX + colW, colY, colX + colW, colY + colR);
  g.lineTo(colX + colW, colY + colH - colR);
  g.quadraticCurveTo(colX + colW, colY + colH, colX + colW - colR, colY + colH);
  g.lineTo(colX + colR, colY + colH);
  g.quadraticCurveTo(colX, colY + colH, colX, colY + colH - colR);
  g.lineTo(colX, colY + colR);
  g.quadraticCurveTo(colX, colY, colX + colR, colY);
  g.closePath();
  g.fill();
  g.stroke();

  // Braided rope fuse
  g.save();
  g.strokeStyle = '#d97706';
  g.lineWidth = 7;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(cx, cy - r - 10);
  g.bezierCurveTo(cx + 8, cy - r - 30, cx + 38, cy - r - 24, cx + 32, cy - r - 44);
  g.stroke();

  // Glowing fuse tip spark
  const fx = cx + 32;
  const fy = cy - r - 44;
  const sparkGrad = g.createRadialGradient(fx, fy, 2, fx, fy, 20);
  sparkGrad.addColorStop(0, '#ffffff');
  sparkGrad.addColorStop(0.32, '#fef08a');
  sparkGrad.addColorStop(0.68, '#f97316');
  sparkGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
  g.fillStyle = sparkGrad;
  g.beginPath();
  g.arc(fx, fy, 20, 0, Math.PI * 2);
  g.fill();
  g.restore();

  return c;
}

/**
 * Kids Mode Playful Glossy Balloon sprite (Zero punishment replacement for bombs)
 */
export function makeBalloonSprite(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = SPRITE_S;
  c.height = SPRITE_S;
  const g = c.getContext('2d');
  if (!g) return c;

  const cx = SPRITE_S / 2;
  const cy = SPRITE_S / 2 - 6;
  const r = SPRITE_R * 0.82;

  // Wavy ribbon string
  g.strokeStyle = '#e2e8f0';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(cx, cy + r * 1.05);
  g.quadraticCurveTo(cx + 12, cy + r * 1.28, cx - 6, cy + r * 1.48);
  g.stroke();

  // Balloon body
  const grad = g.createRadialGradient(cx - r * 0.3, cy - r * 0.3, 6, cx, cy, r * 1.1);
  grad.addColorStop(0, '#bae6fd');
  grad.addColorStop(0.45, '#38bdf8');
  grad.addColorStop(1, '#0284c7');
  g.fillStyle = grad;
  g.beginPath();
  g.ellipse(cx, cy, r * 0.88, r * 1.02, 0, 0, Math.PI * 2);
  g.fill();

  // Knot
  g.fillStyle = '#0369a1';
  g.beginPath();
  g.moveTo(cx - 8, cy + r * 1.08);
  g.lineTo(cx + 8, cy + r * 1.08);
  g.lineTo(cx, cy + r * 0.96);
  g.closePath();
  g.fill();

  drawSpecularSheen(g, cx, cy, r, 0.7);
  return c;
}

/**
 * Pre-baked Warm Japanese Cedar & Mahogany Dojo Wood Wall Backdrop (60-30-10 compliant)
 * Rendered once on resize for buttery 60 FPS gameplay with rich timber grain & warm lantern spotlight.
 */
export function makeDojoWoodBackdrop(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.floor(w));
  c.height = Math.max(1, Math.floor(h));
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  // 1. Base deep mahogany/cedar timber fill
  ctx.fillStyle = '#1f140f';
  ctx.fillRect(0, 0, w, h);

  // 2. Horizontal wooden planks with subtle tonal variation & organic grain lines
  const plankCount = Math.max(7, Math.round(h / 78));
  const plankH = h / plankCount;
  const rand = seededRandom(2026);
  const plankTones = ['#2c1c14', '#261710', '#312017', '#23150e', '#2d1d15'];

  for (let i = 0; i < plankCount; i++) {
    const y0 = i * plankH;
    const baseCol = plankTones[i % plankTones.length];
    const pGrad = ctx.createLinearGradient(0, y0, 0, y0 + plankH);
    pGrad.addColorStop(0, shade(baseCol, 0.04));
    pGrad.addColorStop(0.5, baseCol);
    pGrad.addColorStop(1, '#160d09');
    ctx.fillStyle = pGrad;
    ctx.fillRect(0, y0, w, plankH);

    // Subtle organic wood grain fibers across plank
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, y0, w, plankH);
    ctx.clip();
    for (let g = 0; g < 16; g++) {
      const gy = y0 + rand() * plankH;
      const amp = 2 + rand() * 5;
      const freq = 0.004 + rand() * 0.006;
      const phase = rand() * Math.PI * 2;
      ctx.strokeStyle = g % 3 === 0 ? 'rgba(255, 220, 185, 0.025)' : 'rgba(0, 0, 0, 0.14)';
      ctx.lineWidth = 1 + rand() * 1.4;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 28) {
        const yy = gy + Math.sin(x * freq + phase) * amp;
        if (x === 0) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }

    // Subtle vertical plank join & wooden pegs
    const joinX = ((i * 293 + 170) % Math.max(300, Math.floor(w * 0.72))) + w * 0.14;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(joinX, y0);
    ctx.lineTo(joinX, y0 + plankH);
    ctx.stroke();

    // Brass/wood dowel pins beside plank seam
    ctx.fillStyle = 'rgba(18, 10, 6, 0.72)';
    ctx.beginPath();
    ctx.arc(joinX - 10, y0 + plankH * 0.28, 3.2, 0, Math.PI * 2);
    ctx.arc(joinX - 10, y0 + plankH * 0.72, 3.2, 0, Math.PI * 2);
    ctx.arc(joinX + 10, y0 + plankH * 0.28, 3.2, 0, Math.PI * 2);
    ctx.arc(joinX + 10, y0 + plankH * 0.72, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Horizontal beveled seam shadow & catch-light
    ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
    ctx.fillRect(0, y0, w, 2);
    ctx.fillStyle = 'rgba(255, 214, 170, 0.05)';
    ctx.fillRect(0, y0 + 2, w, 1.5);
  }

  // 3. Subtle painted dojo crest emblem in deep low-contrast ink at center
  ctx.save();
  ctx.translate(w / 2, h * 0.52);
  ctx.strokeStyle = 'rgba(255, 224, 180, 0.035)';
  ctx.lineWidth = Math.max(8, Math.min(w, h) * 0.022);
  ctx.beginPath();
  ctx.arc(0, 0, Math.min(w, h) * 0.27, 0.25, Math.PI * 2 - 0.18);
  ctx.stroke();
  ctx.restore();

  // 4. Warm Overhead Lantern Spotlight + Dramatic Edge Vignette
  const spot = ctx.createRadialGradient(
    w * 0.5,
    h * 0.42,
    Math.min(w, h) * 0.08,
    w * 0.5,
    h * 0.5,
    Math.max(w, h) * 0.74
  );
  spot.addColorStop(0, 'rgba(251, 191, 36, 0.13)');
  spot.addColorStop(0.45, 'rgba(217, 119, 6, 0.04)');
  spot.addColorStop(0.82, 'rgba(10, 6, 4, 0.45)');
  spot.addColorStop(1, 'rgba(5, 3, 2, 0.82)');
  ctx.fillStyle = spot;
  ctx.fillRect(0, 0, w, h);

  return c;
}
