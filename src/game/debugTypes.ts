import { GameMode, GameStats } from './types';

export interface EngineTuning {
  gravityFactor: number;
  launchVelocityScale: number;
  fruitScale: number;
  angularVelocityScale: number;
  spawnRateScale: number;
  collisionTolerance: number;
  /** 1.0 = legacy OneEuroFilter2D on pointer, 0.0 = raw direct pointer, 0.25 = subtle micro-smoothing */
  pointerSmoothing: number;
  particleIntensity: number;
  hitstopScale: number;
  timeScaleOverride: number;
  cameraZoom: number;
  cameraOffsetY: number;
  /** Reversible experiment flags for controlled A/B verification */
  useVerletIntegration: boolean;
  useTimeBasedHitstop: boolean;
  useVelocityGate: boolean;
  useSimClockTimers: boolean;
  strictParticleCap: boolean;
}

export const BASELINE_TUNING: EngineTuning = {
  gravityFactor: 1.85,
  launchVelocityScale: 1.0,
  fruitScale: 1.0,
  angularVelocityScale: 1.0,
  spawnRateScale: 1.0,
  collisionTolerance: 1.06,
  pointerSmoothing: 1.0,
  particleIntensity: 1.0,
  hitstopScale: 1.0,
  timeScaleOverride: 1.0,
  cameraZoom: 1.0,
  cameraOffsetY: 0,
  useVerletIntegration: false,
  useTimeBasedHitstop: false,
  useVelocityGate: false,
  useSimClockTimers: false,
  strictParticleCap: false,
};

export const OPTIMIZED_TUNING: EngineTuning = {
  ...BASELINE_TUNING,
  pointerSmoothing: 0.0,
  useVerletIntegration: true,
  useTimeBasedHitstop: true,
  useVelocityGate: true,
  useSimClockTimers: true,
  strictParticleCap: true,
};

export const DEFAULT_TUNING: EngineTuning = OPTIMIZED_TUNING;

export interface DebugEvent {
  t: number;
  frame: number;
  type:
    | 'spawn'
    | 'slice'
    | 'crit'
    | 'blitz'
    | 'bomb'
    | 'miss'
    | 'giant_hit'
    | 'giant_explode'
    | 'life_restore'
    | 'state_change'
    | 'duplicate_guard';
  detail: Record<string, unknown>;
}

export interface DebugCollisionRecord {
  t: number;
  frame: number;
  fruitId: number;
  isBomb: boolean;
  isGiant: boolean;
  hitDist: number;
  effectiveRadius: number;
  bladeSpeed: number;
  bladeDist: number;
  seg: [number, number, number, number];
  fruitPos: [number, number];
}

export interface DebugSnapshot {
  timestamp: number;
  frame: number;
  seed: number | null;
  gameState: 'menu' | 'playing' | 'paused' | 'gameover';
  mode: GameMode;
  playerState: {
    lives: number;
    maxLives: number;
    combo: number;
    blitzLevel: number;
    freezeTimer: number;
    frenzyTimer: number;
    pendingGameOverTimer: number;
    pendingMenuStartMode: GameMode | null;
    roundElapsedSec: number;
    remainingTimeMs: number;
    missStreak: number;
  };
  camera: {
    width: number;
    height: number;
    dpr: number;
    zoom: number;
    offsetX: number;
    offsetY: number;
    rotation: number;
    trauma: number;
    playableBounds: {
      left: number;
      right: number;
      top: number;
      bottom: number;
    };
  };
  objects: Array<{
    id: number;
    defId: string;
    isBomb: boolean;
    isSpecial: boolean;
    isGiant: boolean;
    sliced: boolean;
    x: number;
    y: number;
    vx: number;
    vy: number;
    r: number;
    scale: number;
    rot: number;
    vRot: number;
    giantHits: number;
    giantTimer: number;
  }>;
  inputs: Array<{
    id: number;
    active: boolean;
    x: number;
    y: number;
    px: number;
    py: number;
    speed: number;
    rawX: number;
    rawY: number;
    lagPx: number;
  }>;
  collisions: DebugCollisionRecord[];
  score: number;
  stats: GameStats;
  events: DebugEvent[];
  performance: {
    lastUpdateMs: number;
    lastRenderMs: number;
    entityCounts: {
      fruits: number;
      halves: number;
      particles: number;
      wallSplats: number;
      pops: number;
      slashFlashes: number;
      pendingSpawns: number;
    };
  };
  tuning: EngineTuning;
}
