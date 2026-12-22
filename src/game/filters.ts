/**
 * One Euro Filter 2D Vector Smoothing & Adaptive Interaction Region
 * CHI 2012 algorithm: strong noise suppression when still, low latency during fast slashes.
 */

function smoothingAlpha(cutoffHz: number, dt: number): number {
  const tau = 1 / (2 * Math.PI * cutoffHz);
  return 1 / (1 + tau / dt);
}

export class OneEuroFilter2D {
  minCutoff: number;
  beta: number;
  dCutoff: number;
  x = 0;
  y = 0;
  dx = 0;
  dy = 0;
  speed = 0;
  lastT = -1;
  initialised = false;

  constructor(params: { minCutoff?: number; beta?: number; dCutoff?: number } = {}) {
    this.minCutoff = params.minCutoff ?? 1.5;
    this.beta = params.beta ?? 6.5;
    this.dCutoff = params.dCutoff ?? 1.2;
  }

  reset() {
    this.initialised = false;
    this.dx = 0;
    this.dy = 0;
    this.speed = 0;
  }

  filter(vx: number, vy: number, tMs: number, screenWidth: number, screenHeight: number) {
    const t = tMs / 1000;
    if (!this.initialised) {
      this.x = vx;
      this.y = vy;
      this.dx = 0;
      this.dy = 0;
      this.speed = 0;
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

    const screenDim = Math.max(screenWidth, screenHeight, 600);
    const cutoff = this.minCutoff + this.beta * (this.speed / screenDim);
    const a = smoothingAlpha(cutoff, dt);
    this.x += a * (vx - this.x);
    this.y += a * (vy - this.y);

    return { x: this.x, y: this.y, speed: this.speed };
  }
}

export const DEFAULT_REGION = { x0: 0.08, x1: 0.92, y0: 0.10, y1: 0.88 };
export const DEFAULT_KIDS_REGION = { x0: 0.16, x1: 0.84, y0: 0.28, y1: 0.94 };
const ADAPT_MIN_SPAN = 0.34;
const ADAPT_KIDS_MIN_SPAN = 0.26;
const ADAPT_MARGIN = 0.04;
const ADAPT_KID_SCALE_LO = 0.12;
const ADAPT_KID_SCALE_HI = 0.26;
const FRAME_MIN = 0.02;
const FRAME_MAX = 0.98;

export class AdaptiveRegionManager {
  obsRegion = { ...DEFAULT_REGION };
  adaptRegion = { ...DEFAULT_REGION };
  hasObserved = false;

  reset(isKidsMode = false) {
    const base = isKidsMode ? DEFAULT_KIDS_REGION : DEFAULT_REGION;
    this.obsRegion = { ...base };
    this.adaptRegion = { ...base };
    this.hasObserved = false;
  }

  update(rawX: number, rawY: number, handScale: number, isKidsMode = false) {
    const clampedX = Math.max(FRAME_MIN, Math.min(FRAME_MAX, rawX));
    const clampedY = Math.max(FRAME_MIN, Math.min(FRAME_MAX, rawY));
    const def = isKidsMode ? DEFAULT_KIDS_REGION : DEFAULT_REGION;

    // Seed immediately around the first detected hand so short or off-center kids lock on without delay
    if (!this.hasObserved) {
      this.hasObserved = true;
      const halfSpan = isKidsMode ? 0.20 : 0.34;
      this.obsRegion.x0 = Math.max(FRAME_MIN, clampedX - halfSpan);
      this.obsRegion.x1 = Math.min(FRAME_MAX, clampedX + halfSpan);
      this.obsRegion.y0 = Math.max(FRAME_MIN, clampedY - halfSpan);
      this.obsRegion.y1 = Math.min(FRAME_MAX, clampedY + halfSpan);
    } else {
      const EX = isKidsMode ? 0.50 : 0.32;
      const SH = isKidsMode ? 0.055 : 0.012;
      this.obsRegion.x0 += (clampedX - this.obsRegion.x0) * (clampedX < this.obsRegion.x0 ? EX : SH);
      this.obsRegion.x1 += (clampedX - this.obsRegion.x1) * (clampedX > this.obsRegion.x1 ? EX : SH);
      this.obsRegion.y0 += (clampedY - this.obsRegion.y0) * (clampedY < this.obsRegion.y0 ? EX : SH);
      this.obsRegion.y1 += (clampedY - this.obsRegion.y1) * (clampedY > this.obsRegion.y1 ? EX : SH);
    }

    // In Kids Mode, force full adaptive tracking (k = 1.0); in normal mode, blend automatically for small/distant hands
    const k = isKidsMode
      ? 1.0
      : (1 - Math.max(0, Math.min(1, (handScale - ADAPT_KID_SCALE_LO) / (ADAPT_KID_SCALE_HI - ADAPT_KID_SCALE_LO))));

    const margin = isKidsMode ? 0.015 : ADAPT_MARGIN;
    let x0 = Math.max(FRAME_MIN, this.obsRegion.x0 + margin);
    let x1 = Math.min(FRAME_MAX, this.obsRegion.x1 - margin);
    let y0 = Math.max(FRAME_MIN, this.obsRegion.y0 + margin);
    let y1 = Math.min(FRAME_MAX, this.obsRegion.y1 - margin);

    if (x1 <= x0) {
      const mid = (x0 + x1) / 2;
      x0 = mid;
      x1 = mid;
    }
    if (y1 <= y0) {
      const mid = (y0 + y1) / 2;
      y0 = mid;
      y1 = mid;
    }

    const minSpan = isKidsMode ? ADAPT_KIDS_MIN_SPAN : ADAPT_MIN_SPAN;
    if (x1 - x0 < minSpan) {
      const c = (x0 + x1) / 2;
      x0 = c - minSpan / 2;
      x1 = c + minSpan / 2;
    }
    if (y1 - y0 < minSpan) {
      const c = (y0 + y1) / 2;
      y0 = c - minSpan / 2;
      y1 = c + minSpan / 2;
    }

    // Keep floating window inside [FRAME_MIN, FRAME_MAX] without collapsing span
    if (x0 < FRAME_MIN) {
      x1 = Math.min(FRAME_MAX, x1 + (FRAME_MIN - x0));
      x0 = FRAME_MIN;
    }
    if (x1 > FRAME_MAX) {
      x0 = Math.max(FRAME_MIN, x0 - (x1 - FRAME_MAX));
      x1 = FRAME_MAX;
    }
    if (y0 < FRAME_MIN) {
      y1 = Math.min(FRAME_MAX, y1 + (FRAME_MIN - y0));
      y0 = FRAME_MIN;
    }
    if (y1 > FRAME_MAX) {
      y0 = Math.max(FRAME_MIN, y0 - (y1 - FRAME_MAX));
      y1 = FRAME_MAX;
    }

    this.adaptRegion.x0 = def.x0 + (x0 - def.x0) * k;
    this.adaptRegion.x1 = def.x1 + (x1 - def.x1) * k;
    this.adaptRegion.y0 = def.y0 + (y0 - def.y0) * k;
    this.adaptRegion.y1 = def.y1 + (y1 - def.y1) * k;
  }

  toGameScreen(normX: number, normY: number, width: number, height: number): { x: number; y: number } {
    const r = this.adaptRegion;
    const spanX = r.x1 - r.x0;
    const spanY = r.y1 - r.y0;
    const cx = Math.max(0, Math.min(1, spanX > 0 ? (normX - r.x0) / spanX : 0.5));
    const cy = Math.max(0, Math.min(1, spanY > 0 ? (normY - r.y0) / spanY : 0.5));
    return { x: cx * width, y: cy * height };
  }
}
