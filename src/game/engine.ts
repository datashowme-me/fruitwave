import {
  GameMode,
  InputMode,
  CameraZoomMode,
  MasterGrade,
  BladeSkin,
  FruitDefinition,
  FruitEntity,
  HalfEntity,
  ParticleEntity,
  SlashFlashEntity,
  MissMarkerEntity,
  WallSplatEntity,
  PopTextEntity,
  ComboBannerEntity,
  BladePoint,
  GameStats,
} from './types';
import {
  FRUIT_DEFINITIONS,
  BLADE_SKINS,
  makeFruitSprite,
  makeFruitCrossSectionSprite,
  makeGiantBossSprite,
  makeBombSprite,
  makeBalloonSprite,
  makeDojoWoodBackdrop,
  hexToRgba,
} from './fruits';
import { OneEuroFilter2D, AdaptiveRegionManager } from './filters';
import { soundEngine } from './audio';
import { SupportedLang, TRANSLATIONS, detectBrowserLanguage } from './i18n';
import {
  EngineTuning,
  BASELINE_TUNING,
  DEFAULT_TUNING,
  DebugEvent,
  DebugCollisionRecord,
  DebugSnapshot,
} from './debugTypes';

// Constants
const ZEN_ROUND_MS = 90000;
const FRENZY_ROUND_MS = 60000;
const SCORE_PER_FRUIT = 10;
const MAX_FRUITS = 11;
const COMBO_WINDOW = 0.95;
const STROKE_BLITZ_WINDOW_MS = 260;
const TRAIL_MS = 210;
const G_FACTOR = 1.85;
const MAX_PARTICLES = 190;
const BLITZ_BONUS_TABLE = [0, 5, 10, 15, 20, 30];

const HAND_SKELETON_EDGES: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
];

interface DetectCropRect {
  cx: number;
  cy: number;
  cw: number;
  ch: number;
}

interface StrokeTracker {
  count: number;
  sumX: number;
  sumY: number;
  lastAt: number;
}

interface BladeController {
  id: number;
  x: number;
  y: number;
  px: number;
  py: number;
  vx: number;
  vy: number;
  active: boolean;
  hasPrev: boolean;
  lostFrames: number;
  lastTrailParticleAt: number;
  speed: number;
  gesture: 'point' | 'chop' | 'fist' | 'thumbs-up';
  reachScale: number;
  filter2d: OneEuroFilter2D;
  trail: BladePoint[];
  stroke: StrokeTracker;
}

interface PendingSpawn {
  delay: number;
  params: SpawnFruitParams;
}

interface SpawnFruitParams {
  forceFruit?: boolean;
  forceBomb?: boolean;
  forceSpecial?: 'freeze' | 'frenzy' | 'golden';
  xNorm?: number; // 0..1 across width
  vxBias?: number;
  peakYNorm?: number; // 0.14..0.44
  fromSide?: 'left' | 'right';
}

interface AmbientMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
  isPetal: boolean;
}

interface MenuRingItem {
  mode: GameMode;
  fruitId: string;
  accentColor: string;
  ringColor: string;
  x: number;
  y: number;
  r: number;
  fruitRot: number;
  ringRot: number;
  bobPhase: number;
  sliced: boolean;
}

export class FruitWaveEngine {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  videoEl: HTMLVideoElement | null = null;
  camOverlay: HTMLCanvasElement | null = null;
  camCtx: CanvasRenderingContext2D | null = null;

  // Game configuration & state
  mode: GameMode = 'classic';
  inputMode: InputMode = 'pointer';
  activeBladeSkin: BladeSkin = BLADE_SKINS[0];
  state: 'menu' | 'playing' | 'paused' | 'gameover' = 'menu';

  // Core stats
  score = 0;
  best = 0;
  combo = 0;
  maxCombo = 0;
  comboTimer = 0;
  remainingTime = ZEN_ROUND_MS;
  roundElapsedSec = 0;
  fruitsSlicedCount = 0;
  bombsHitCount = 0;
  specialSlicedCount = 0;
  clapsTriggeredCount = 0;

  // v3.0 AAA Arcade Systems
  lives = 3;
  maxLives = 3;
  private nextLifeScoreMilestone = 100;
  criticalHits = 0;
  blitzCount = 0;
  blitzLevel = 0;
  private blitzDecayTimer = 0;
  bestSingleSlash = 0;
  giantSlices = 0;
  private nextGiantAtSec = 22;
  private waveCooldown = 0.6;
  private waveIndex = 0;
  private pendingSpawns: PendingSpawn[] = [];
  private pendingGameOverTimer = 0;
  private pendingMenuStartTimer = 0;
  private pendingMenuStartMode: GameMode | null = null;

  // Dimension & DPR
  W = 800;
  H = 600;
  dpr = 1;

  // Fruit & VFX Pools
  fruits: FruitEntity[] = [];
  halves: HalfEntity[] = [];
  particles: ParticleEntity[] = [];
  slashFlashes: SlashFlashEntity[] = [];
  missMarkers: MissMarkerEntity[] = [];
  wallSplats: WallSplatEntity[] = [];
  pops: PopTextEntity[] = [];
  comboBanners: ComboBannerEntity[] = [];
  ambientMotes: AmbientMote[] = [];
  menuRings: MenuRingItem[] = [];

  screenShake = { intensity: 0, duration: 0, timer: 0, x: 0, y: 0 };
  bombFlashTimer = 0;
  freezeTimer = 0;
  frenzyTimer = 0;
  private frenzySideTimer = 0;

  // Game-Feel & Systems
  private hitstopFrames = 0;
  private hitstopTimer = 0;
  private cameraTrauma = 0;
  private cameraOffset = { x: 0, y: 0, rotation: 0 };
  private cameraDir = { x: 0, y: 0 };
  private missStreak = 0;

  // Deterministic PRNG, Simulation Clock, Tuning & Telemetry
  private seedValue: number | null = null;
  private prngState = 0;
  private nextEntityId = 1;
  private simTimeMs = 0;
  private frameCount = 0;
  private lastUpdateMs = 0;
  private lastRenderMs = 0;
  private tuning: EngineTuning = { ...DEFAULT_TUNING };
  public debugOverlayEnabled = false;
  public debugRecordingEnabled = false;
  private debugEvents: DebugEvent[] = [];
  private debugCollisions: DebugCollisionRecord[] = [];
  private rawPointer = { x: 0, y: 0, active: false, lastT: 0 };

  // Pre-rendered hand-painted sprite & backdrop caches
  fruitSprites: Map<string, HTMLCanvasElement> = new Map();
  fruitCrossSprites: Map<string, HTMLCanvasElement> = new Map();
  giantBossSprite: HTMLCanvasElement | null = null;
  bombSprite: HTMLCanvasElement | null = null;
  balloonSprite: HTMLCanvasElement | null = null;
  dojoBackdrop: HTMLCanvasElement | null = null;
  private backdropW = 0;
  private backdropH = 0;

  // Blades (support single/dual hands)
  blades: BladeController[] = [];
  adaptiveRegion = new AdaptiveRegionManager();
  private pointerDown = false;

  // Gestures & Camera MediaPipe
  camStream: MediaStream | null = null;
  handLandmarker: unknown = null;
  isModelLoading = false;
  cameraStatus: 'idle' | 'loading' | 'active' | 'error' | 'permission_denied' = 'idle';
  cameraErrorMsg = '';
  lastHandsDist = -1;
  clapCooldown = 0;
  clapReady = false;
  thumbsUpHoldTime = 0;
  thumbsUpPos: { x: number; y: number } | null = null;
  lastVideoTime = -1;
  detectAnimId: number | null = null;
  mainLoopId: number | null = null;
  lastFrameTime = performance.now();
  lastTickSec = -1;

  // Kids mode & camera compatibility
  kidsMode = false;
  isMirrored = true;
  cameraZoomMode: CameraZoomMode = 'auto';
  availableCameras: { deviceId: string; label: string }[] = [];
  activeCameraId = '';
  private detectCanvas: HTMLCanvasElement | null = null;
  private detectCtx: CanvasRenderingContext2D | null = null;
  private lastVisionTimestamp = 0;
  private lastDetectCrop: DetectCropRect = { cx: 0, cy: 0, cw: 1, ch: 1 };

  // React callbacks
  onStateChange?: (state: 'menu' | 'playing' | 'paused' | 'gameover') => void;
  onModeChange?: (mode: GameMode) => void;
  onStatsChange?: (stats: GameStats) => void;
  onTimeChange?: (seconds: number) => void;
  onComboChange?: (combo: number) => void;
  onClapChange?: (ready: boolean) => void;
  onCameraStatusChange?: (status: 'idle' | 'loading' | 'active' | 'error' | 'permission_denied', msg?: string) => void;
  onThumbsUpProgress?: (progress: number) => void;
  onCamerasChange?: (cameras: { deviceId: string; label: string }[], activeId: string) => void;
  onMirrorChange?: (isMirrored: boolean) => void;
  onCameraZoomChange?: (mode: CameraZoomMode, isLowActive: boolean) => void;

  public lang: SupportedLang = detectBrowserLanguage();

  private onDeviceChangeHandler = () => {
    this.enumerateCameras();
  };

  private onVisibilityChangeHandler = () => {
    if (typeof document !== 'undefined' && document.hidden) {
      if (this.state === 'playing') {
        this.pause();
      }
    }
  };

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) throw new Error('Cannot get 2d context');
    this.ctx = context;

    this.initSprites();
    this.initBlades();
    this.initAmbientMotes();
    this.initMenuRings();
    this.loadSavedBest();

    if (typeof navigator !== 'undefined' && navigator.mediaDevices?.addEventListener) {
      navigator.mediaDevices.addEventListener('devicechange', this.onDeviceChangeHandler);
    }
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.onVisibilityChangeHandler);
    }
  }

  private initSprites() {
    for (const def of FRUIT_DEFINITIONS) {
      this.fruitSprites.set(def.id, makeFruitSprite(def));
      this.fruitCrossSprites.set(def.id, makeFruitCrossSectionSprite(def));
    }
    this.giantBossSprite = makeGiantBossSprite();
    this.bombSprite = makeBombSprite();
    this.balloonSprite = makeBalloonSprite();
  }

  private initAmbientMotes() {
    this.ambientMotes = Array.from({ length: 18 }, (_, i) => ({
      x: Math.random() * 1200,
      y: Math.random() * 800,
      vx: -8 + Math.random() * 16,
      vy: 6 + Math.random() * 14,
      size: i % 5 === 0 ? 4.5 + Math.random() * 2.5 : 1.5 + Math.random() * 2.2,
      alpha: i % 5 === 0 ? 0.32 : 0.22 + Math.random() * 0.2,
      phase: Math.random() * Math.PI * 2,
      isPetal: i % 5 === 0,
    }));
  }

  private initMenuRings() {
    this.menuRings = [
      {
        mode: 'classic',
        fruitId: 'watermelon',
        accentColor: '#ef4444',
        ringColor: '#f59e0b',
        x: this.W * 0.27,
        y: this.H * 0.54,
        r: 58,
        fruitRot: -0.2,
        ringRot: 0,
        bobPhase: 0,
        sliced: false,
      },
      {
        mode: 'zen',
        fruitId: 'kiwi',
        accentColor: '#34d399',
        ringColor: '#34d399',
        x: this.W * 0.5,
        y: this.H * 0.52,
        r: 62,
        fruitRot: 0.15,
        ringRot: 1.2,
        bobPhase: 2.1,
        sliced: false,
      },
      {
        mode: 'frenzy',
        fruitId: 'frenzy_dragon',
        accentColor: '#f97316',
        ringColor: '#fbbf24',
        x: this.W * 0.73,
        y: this.H * 0.54,
        r: 58,
        fruitRot: 0.3,
        ringRot: 2.4,
        bobPhase: 4.2,
        sliced: false,
      },
    ];
    this.layoutMenuRings();
  }

  private layoutMenuRings() {
    if (this.menuRings.length < 3) return;
    const compact = this.W < 640;
    const spread = compact ? Math.min(130, this.W * 0.3) : Math.min(240, this.W * 0.26);
    const ringR = compact ? Math.max(40, Math.min(50, this.W * 0.11)) : Math.min(62, Math.max(48, this.W * 0.056));
    const baseY = this.H * 0.53;

    this.menuRings[0].x = this.W * 0.5 - spread;
    this.menuRings[0].y = baseY + 10;
    this.menuRings[0].r = ringR;

    this.menuRings[1].x = this.W * 0.5;
    this.menuRings[1].y = baseY - 12;
    this.menuRings[1].r = ringR * 1.06;

    this.menuRings[2].x = this.W * 0.5 + spread;
    this.menuRings[2].y = baseY + 10;
    this.menuRings[2].r = ringR;
  }

  private initBlades() {
    const createBlade = (id: number): BladeController => ({
      id,
      x: 0,
      y: 0,
      px: 0,
      py: 0,
      vx: 0,
      vy: 0,
      active: false,
      hasPrev: false,
      lostFrames: 0,
      lastTrailParticleAt: 0,
      speed: 0,
      gesture: 'point',
      reachScale: 1.0,
      filter2d: new OneEuroFilter2D({ minCutoff: 1.5, beta: 6.5, dCutoff: 1.2 }),
      trail: [],
      stroke: { count: 0, sumX: 0, sumY: 0, lastAt: 0 },
    });
    this.blades = [createBlade(0), createBlade(1)];
  }

  loadSavedBest() {
    try {
      this.best = parseInt(localStorage.getItem('fruitwave-best') || '0', 10) || 0;
    } catch {
      this.best = 0;
    }
    try {
      const winWithChrome = typeof window !== 'undefined'
        ? (window as unknown as { chrome?: { storage?: { local?: { get?: (keys: string[], cb: (res: Record<string, unknown>) => void) => void } } } })
        : null;
      winWithChrome?.chrome?.storage?.local?.get?.(['fruitwave-best'], (res) => {
        if (res && typeof res['fruitwave-best'] === 'number') {
          if (res['fruitwave-best'] > this.best) {
            this.best = res['fruitwave-best'];
            this.broadcastStats();
          }
        }
      });
    } catch {
      // ignore
    }
  }

  saveBest() {
    if (this.score > this.best) {
      this.best = this.score;
      try {
        localStorage.setItem('fruitwave-best', this.best.toString());
      } catch {
        // ignore
      }
      try {
        const winWithChrome = typeof window !== 'undefined'
          ? (window as unknown as { chrome?: { storage?: { local?: { set?: (items: Record<string, unknown>) => void } } } })
          : null;
        winWithChrome?.chrome?.storage?.local?.set?.({ 'fruitwave-best': this.best });
      } catch {
        // ignore
      }
    }
  }

  setCameraElements(video: HTMLVideoElement, overlay: HTMLCanvasElement) {
    this.videoEl = video;
    this.camOverlay = overlay;
    this.camCtx = overlay.getContext('2d');
  }

  setGameMode(m: GameMode) {
    this.mode = m;
    this.broadcastStats();
  }

  setBladeSkin(skin: BladeSkin) {
    this.activeBladeSkin = skin;
  }

  isLowZoomActive(): boolean {
    return this.cameraZoomMode === 'low' || (this.cameraZoomMode === 'auto' && this.kidsMode);
  }

  setCameraZoomMode(mode: CameraZoomMode) {
    this.cameraZoomMode = mode;
    this.adaptiveRegion.reset(this.kidsMode);
    this.onCameraZoomChange?.(this.cameraZoomMode, this.isLowZoomActive());
  }

  setKidsMode(enabled: boolean) {
    this.kidsMode = enabled;
    this.adaptiveRegion.reset(enabled);
    this.applyLandmarkerSensitivity();
    this.onCameraZoomChange?.(this.cameraZoomMode, this.isLowZoomActive());
    this.broadcastStats();
  }

  setLanguage(l: SupportedLang) {
    this.lang = l;
  }

  toggleMirror() {
    this.isMirrored = !this.isMirrored;
    this.onMirrorChange?.(this.isMirrored);
  }

  async switchCamera(deviceId: string) {
    this.activeCameraId = deviceId;
    if (this.detectAnimId !== null) {
      cancelAnimationFrame(this.detectAnimId);
      this.detectAnimId = null;
    }
    this.lastVideoTime = -1;
    this.adaptiveRegion.reset(this.kidsMode);
    this.blades.forEach((b) => {
      b.active = false;
      b.hasPrev = false;
      b.lostFrames = 0;
      b.filter2d.reset();
    });
    if (this.camStream) {
      this.camStream.getTracks().forEach((track) => track.stop());
      this.camStream = null;
    }
    await this.initCameraMode(deviceId);
  }

  async enumerateCameras() {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoDevs = devices
        .filter((d) => d.kind === 'videoinput')
        .map((d, i) => ({
          deviceId: d.deviceId,
          label: d.label || `Camera ${i + 1}`,
        }));
      this.availableCameras = videoDevs;
      if (!this.activeCameraId && videoDevs.length > 0) {
        this.activeCameraId = videoDevs[0].deviceId;
      }
      this.onCamerasChange?.(videoDevs, this.activeCameraId);
    } catch {
      // Ignore enumeration failure
    }
  }

  resize(w: number, h: number) {
    this.W = Math.max(320, w);
    this.H = Math.max(320, h);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(this.W * this.dpr);
    this.canvas.height = Math.floor(this.H * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    const bw = Math.round(this.W);
    const bh = Math.round(this.H);
    if (!this.dojoBackdrop || Math.abs(bw - this.backdropW) > 8 || Math.abs(bh - this.backdropH) > 8) {
      this.dojoBackdrop = makeDojoWoodBackdrop(bw, bh);
      this.backdropW = bw;
      this.backdropH = bh;
    }

    this.layoutMenuRings();

    if (this.camOverlay) {
      this.camOverlay.width = 160 * this.dpr;
      this.camOverlay.height = 120 * this.dpr;
      if (this.camCtx) {
        this.camCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      }
    }
  }

  start(explicitMode?: GameMode) {
    if (explicitMode) {
      this.mode = explicitMode;
      this.onModeChange?.(explicitMode);
    }

    soundEngine.ensureContext();
    soundEngine.startDojoAmbient();
    soundEngine.setMusicIntensity(1);

    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.comboTimer = 0;
    this.roundElapsedSec = 0;
    this.fruitsSlicedCount = 0;
    this.bombsHitCount = 0;
    this.specialSlicedCount = 0;
    this.clapsTriggeredCount = 0;

    this.lives = 3;
    this.maxLives = 3;
    this.nextLifeScoreMilestone = 100;
    this.criticalHits = 0;
    this.blitzCount = 0;
    this.blitzLevel = 0;
    this.blitzDecayTimer = 0;
    this.bestSingleSlash = 0;
    this.giantSlices = 0;
    this.nextGiantAtSec = this.mode === 'frenzy' ? 18 : 24;
    this.waveCooldown = 0.25;
    this.waveIndex = 0;
    this.pendingSpawns = [];
    this.pendingGameOverTimer = 0;
    this.pendingMenuStartTimer = 0;
    this.pendingMenuStartMode = null;

    this.freezeTimer = 0;
    this.frenzyTimer = 0;
    this.frenzySideTimer = 0;
    this.bombFlashTimer = 0;
    this.hitstopFrames = 0;
    this.hitstopTimer = 0;
    this.missStreak = 0;
    this.lastTickSec = -1;
    if (this.seedValue !== null) {
      this.prngState = this.seedValue >>> 0;
    }

    if (this.mode === 'frenzy') {
      this.remainingTime = FRENZY_ROUND_MS;
      this.onTimeChange?.(60);
    } else if (this.mode === 'zen') {
      this.remainingTime = ZEN_ROUND_MS;
      this.onTimeChange?.(90);
    } else {
      // Classic (3-Strike Survival) & Practice have no countdown timer
      this.remainingTime = 999999;
      this.onTimeChange?.(0);
    }

    this.fruits = [];
    this.halves = [];
    this.particles = [];
    this.slashFlashes = [];
    this.missMarkers = [];
    this.wallSplats = [];
    this.pops = [];
    this.comboBanners = [];
    this.blades.forEach((b) => {
      b.stroke = { count: 0, sumX: 0, sumY: 0, lastAt: 0 };
    });

    this.state = 'playing';
    this.onStateChange?.(this.state);
    this.broadcastStats();

    // Launch an inviting opening wave immediately
    this.scheduleNextWave(true);
  }

  pause() {
    if (this.state === 'playing') {
      this.state = 'paused';
      soundEngine.setMusicIntensity(0);
      this.onStateChange?.(this.state);
    }
  }

  resume() {
    if (this.state === 'paused') {
      this.state = 'playing';
      soundEngine.setMusicIntensity(1);
      this.lastFrameTime = performance.now();
      this.onStateChange?.(this.state);
    }
  }

  quitToMenu() {
    this.state = 'menu';
    this.pointerDown = false;
    this.pendingGameOverTimer = 0;
    this.pendingMenuStartTimer = 0;
    this.pendingMenuStartMode = null;
    this.pendingSpawns = [];
    this.freezeTimer = 0;
    this.frenzyTimer = 0;
    this.bombFlashTimer = 0;
    this.blitzLevel = 0;
    this.combo = 0;
    this.fruits = [];
    this.missMarkers = [];
    this.comboBanners = [];
    this.menuRings.forEach((r) => {
      r.sliced = false;
    });
    this.layoutMenuRings();
    soundEngine.setMusicIntensity(0);
    this.saveBest();
    this.onStateChange?.(this.state);
    this.broadcastStats();
  }

  triggerGameOver() {
    if (this.state === 'gameover') return;
    // Flush any active stroke before ending so final single-slash & Blitz points are never lost
    for (const blade of this.blades) {
      if (blade.stroke.count > 0) {
        this.flushBladeStroke(blade);
      }
    }
    this.state = 'gameover';
    this.pointerDown = false;
    this.rawPointer.active = false;
    this.pendingGameOverTimer = 0;
    this.pendingSpawns = [];
    this.freezeTimer = 0;
    this.frenzyTimer = 0;
    this.blitzLevel = 0;
    soundEngine.setMusicIntensity(0);
    this.saveBest();
    this.onStateChange?.(this.state);
    this.broadcastStats();
  }

  private computeMasterGrade(): MasterGrade {
    if (this.score >= 480 || this.bestSingleSlash >= 5 || (this.score >= 340 && this.criticalHits >= 3)) {
      return 'S';
    }
    if (this.score >= 260 || this.bestSingleSlash >= 4) {
      return 'A';
    }
    if (this.score >= 120) {
      return 'B';
    }
    return 'C';
  }

  private broadcastStats() {
    this.onStatsChange?.({
      score: this.score,
      best: Math.max(this.best, this.score),
      combo: this.combo,
      maxCombo: Math.max(this.maxCombo, this.combo),
      fruitsSliced: this.fruitsSlicedCount,
      bombsHit: this.bombsHitCount,
      specialSliced: this.specialSlicedCount,
      clapsTriggered: this.clapsTriggeredCount,
      kidsMode: this.kidsMode,
      lives: this.lives,
      maxLives: this.maxLives,
      criticalHits: this.criticalHits,
      blitzCount: this.blitzCount,
      blitzLevel: this.blitzLevel,
      bestSingleSlash: this.bestSingleSlash,
      giantSlices: this.giantSlices,
      grade: this.computeMasterGrade(),
      mode: this.mode,
    });
  }

  // Deterministic PRNG & Simulation Clock helpers
  public setSeed(seed: number | null) {
    this.seedValue = seed;
    this.prngState = seed !== null ? (seed >>> 0) : 0;
  }

  private rand(): number {
    if (this.seedValue === null) return Math.random();
    let t = (this.prngState += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  private clockMs(): number {
    return this.tuning.useSimClockTimers ? this.simTimeMs : performance.now();
  }

  private recordEvent(type: DebugEvent['type'], detail: Record<string, unknown>) {
    if (!this.debugRecordingEnabled) return;
    this.debugEvents.push({ t: this.simTimeMs, frame: this.frameCount, type, detail });
    if (this.debugEvents.length > 400) {
      this.debugEvents.splice(0, this.debugEvents.length - 400);
    }
  }

  public getTuning(): EngineTuning {
    return { ...this.tuning };
  }

  public setTuning(partial: Partial<EngineTuning>): EngineTuning {
    this.tuning = { ...this.tuning, ...partial };
    return { ...this.tuning };
  }

  public resetTuning(): EngineTuning {
    this.tuning = { ...DEFAULT_TUNING };
    return { ...this.tuning };
  }

  public applyBaselineTuning(): EngineTuning {
    this.tuning = { ...BASELINE_TUNING };
    return { ...this.tuning };
  }

  public clearDebugLogs() {
    this.debugEvents = [];
    this.debugCollisions = [];
  }

  public stopMainLoop() {
    if (this.mainLoopId !== null) {
      cancelAnimationFrame(this.mainLoopId);
      this.mainLoopId = null;
    }
  }

  public stepFixed(dtSec: number, shouldRender = false) {
    const dt = Math.min(0.1, Math.max(0.0001, dtSec));
    if (this.state === 'paused') {
      if (shouldRender) this.render();
      return;
    }

    if (this.tuning.useTimeBasedHitstop) {
      if (this.hitstopTimer > 0) {
        this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
        this.updateCameraTrauma(dt);
        if (shouldRender) this.render();
        return;
      }
    } else if (this.hitstopFrames > 0) {
      this.hitstopFrames--;
      this.updateCameraTrauma(dt);
      if (shouldRender) this.render();
      return;
    }

    const scaledRealDt = dt * this.tuning.timeScaleOverride;
    let timeScale = 1.0;
    if (this.freezeTimer > 0) {
      this.freezeTimer = Math.max(0, this.freezeTimer - scaledRealDt);
      timeScale = 0.42;
    }
    if (this.frenzyTimer > 0) {
      this.frenzyTimer = Math.max(0, this.frenzyTimer - scaledRealDt);
    }

    this.frameCount++;
    this.simTimeMs += scaledRealDt * 1000;

    const u0 = performance.now();
    this.update(scaledRealDt * timeScale, scaledRealDt);
    this.lastUpdateMs = performance.now() - u0;

    if (shouldRender) {
      const r0 = performance.now();
      this.render();
      this.lastRenderMs = performance.now() - r0;
    }
  }

  public stepSingleFrameWhilePaused(dtSec = 1 / 60) {
    const wasPaused = this.state === 'paused';
    if (wasPaused) this.state = 'playing';
    this.stepFixed(dtSec, true);
    if (wasPaused && this.state === 'playing') {
      this.state = 'paused';
      this.render();
    }
  }

  public spawnDebugFruit(params: SpawnFruitParams = {}) {
    this.spawnFruit(params);
  }

  public getDebugSnapshot(): DebugSnapshot {
    const marginX = Math.round(this.W * 0.08);
    const marginTop = 88;
    const marginBottom = Math.max(40, Math.round(this.H * 0.06));
    return {
      timestamp: this.simTimeMs,
      frame: this.frameCount,
      seed: this.seedValue,
      gameState: this.state,
      mode: this.mode,
      playerState: {
        lives: this.lives,
        maxLives: this.maxLives,
        combo: this.combo,
        blitzLevel: this.blitzLevel,
        freezeTimer: this.freezeTimer,
        frenzyTimer: this.frenzyTimer,
        pendingGameOverTimer: this.pendingGameOverTimer,
        pendingMenuStartMode: this.pendingMenuStartMode,
        roundElapsedSec: this.roundElapsedSec,
        remainingTimeMs: this.remainingTime,
        missStreak: this.missStreak,
      },
      camera: {
        width: this.W,
        height: this.H,
        dpr: this.dpr,
        zoom: this.tuning.cameraZoom,
        offsetX: this.screenShake.x + this.cameraOffset.x,
        offsetY: this.screenShake.y + this.cameraOffset.y + this.tuning.cameraOffsetY,
        rotation: this.cameraOffset.rotation,
        trauma: this.cameraTrauma,
        playableBounds: {
          left: marginX,
          right: this.W - marginX,
          top: marginTop,
          bottom: this.H - marginBottom,
        },
      },
      objects: this.fruits.map((f) => ({
        id: f.id,
        defId: f.def.id,
        isBomb: f.isBomb,
        isSpecial: f.isSpecial,
        isGiant: Boolean(f.isGiant),
        sliced: f.sliced,
        x: f.x,
        y: f.y,
        vx: f.vx,
        vy: f.vy,
        r: f.r,
        scale: f.scale,
        rot: f.rot,
        vRot: f.vRot,
        giantHits: f.giantHits || 0,
        giantTimer: f.giantTimer || 0,
      })),
      inputs: this.blades.map((b, idx) => ({
        id: b.id,
        active: b.active,
        x: b.x,
        y: b.y,
        px: b.px,
        py: b.py,
        speed: b.speed,
        rawX: idx === 0 ? this.rawPointer.x : b.x,
        rawY: idx === 0 ? this.rawPointer.y : b.y,
        lagPx: idx === 0 && this.rawPointer.active ? Math.hypot(this.rawPointer.x - b.x, this.rawPointer.y - b.y) : 0,
      })),
      collisions: this.debugCollisions.slice(-80),
      score: this.score,
      stats: {
        score: this.score,
        best: Math.max(this.best, this.score),
        combo: this.combo,
        maxCombo: Math.max(this.maxCombo, this.combo),
        fruitsSliced: this.fruitsSlicedCount,
        bombsHit: this.bombsHitCount,
        specialSliced: this.specialSlicedCount,
        clapsTriggered: this.clapsTriggeredCount,
        kidsMode: this.kidsMode,
        lives: this.lives,
        maxLives: this.maxLives,
        criticalHits: this.criticalHits,
        blitzCount: this.blitzCount,
        blitzLevel: this.blitzLevel,
        bestSingleSlash: this.bestSingleSlash,
        giantSlices: this.giantSlices,
        grade: this.computeMasterGrade(),
        mode: this.mode,
      },
      events: this.debugEvents.slice(-120),
      performance: {
        lastUpdateMs: this.lastUpdateMs,
        lastRenderMs: this.lastRenderMs,
        entityCounts: {
          fruits: this.fruits.length,
          halves: this.halves.length,
          particles: this.particles.length,
          wallSplats: this.wallSplats.length,
          pops: this.pops.length,
          slashFlashes: this.slashFlashes.length,
          pendingSpawns: this.pendingSpawns.length,
        },
      },
      tuning: { ...this.tuning },
    };
  }

  // Pointer input handling (Mouse drag & Touch)
  handlePointerDown(x: number, y: number) {
    soundEngine.ensureContext();
    this.inputMode = 'pointer';
    this.pointerDown = true;
    const now = this.clockMs();
    this.rawPointer = { x, y, active: true, lastT: now };
    const blade = this.blades[0];
    blade.active = true;
    blade.x = x;
    blade.y = y;
    blade.px = x;
    blade.py = y;
    blade.vx = 0;
    blade.vy = 0;
    blade.speed = 0;
    blade.lostFrames = 0;
    blade.hasPrev = true;
    blade.trail = [{ x, y, t: now, speed: 0 }];
    blade.filter2d.reset();

    // Allow direct click/tap on a Dojo Ring in Menu for instant accessibility
    if (this.state === 'menu' && !this.pendingMenuStartMode) {
      for (const ring of this.menuRings) {
        if (ring.sliced) continue;
        const bobY = ring.y + Math.sin(performance.now() * 0.0024 + ring.bobPhase) * 7;
        if (Math.hypot(x - ring.x, y - bobY) <= ring.r * 1.18) {
          this.triggerMenuRingSlice(ring, -Math.PI / 5);
          break;
        }
      }
    }
  }

  handlePointerMove(x: number, y: number, dtOverrideSec?: number) {
    if (!this.pointerDown) return;
    if (this.inputMode !== 'pointer') this.inputMode = 'pointer';
    const blade = this.blades[0];
    const now = this.clockMs();
    const dtSec = dtOverrideSec !== undefined
      ? Math.max(0.001, dtOverrideSec)
      : Math.max(0.001, Math.min(0.1, (now - this.rawPointer.lastT) / 1000));

    this.rawPointer.x = x;
    this.rawPointer.y = y;
    this.rawPointer.active = true;
    this.rawPointer.lastT = now;

    let nextX = x;
    let nextY = y;
    let nextSpeed = Math.hypot(x - blade.x, y - blade.y) / dtSec;

    if (this.tuning.pointerSmoothing >= 0.99) {
      const filtered = blade.filter2d.filter(x, y, now, this.W, this.H);
      nextX = filtered.x;
      nextY = filtered.y;
      nextSpeed = filtered.speed;
    } else if (this.tuning.pointerSmoothing > 0.01) {
      const alpha = 1 - this.tuning.pointerSmoothing * 0.6;
      nextX = blade.x + (x - blade.x) * alpha;
      nextY = blade.y + (y - blade.y) * alpha;
      nextSpeed = Math.hypot(nextX - blade.x, nextY - blade.y) / dtSec;
    }

    blade.px = blade.x;
    blade.py = blade.y;
    blade.x = nextX;
    blade.y = nextY;
    blade.vx = blade.x - blade.px;
    blade.vy = blade.y - blade.py;
    blade.speed = nextSpeed;
    blade.active = true;
    blade.hasPrev = true;
    blade.lostFrames = 0;

    blade.trail.push({ x: blade.x, y: blade.y, t: now, speed: blade.speed });
    this.spawnBladeTrailParticles(blade, now);

    if (blade.speed > 700) {
      soundEngine.playWhoosh(blade.speed);
    }

    if (this.state === 'menu') {
      this.checkMenuRingSlice(blade);
    } else if (this.state === 'playing') {
      this.checkSliceCollisions(blade);
    }
  }

  handlePointerUp() {
    this.pointerDown = false;
    this.rawPointer.active = false;
    const blade = this.blades[0];
    this.flushBladeStroke(blade);
    blade.active = false;
    blade.hasPrev = false;
    blade.lostFrames = 0;
  }

  private checkMenuRingSlice(blade: BladeController) {
    if (this.state !== 'menu' || this.pendingMenuStartMode || !blade.active || !blade.hasPrev) return;
    const distMoved = Math.hypot(blade.x - blade.px, blade.y - blade.py);
    if (distMoved < 6) return;

    const now = performance.now();
    for (const ring of this.menuRings) {
      if (ring.sliced) continue;
      const bobY = ring.y + Math.sin(now * 0.0024 + ring.bobPhase) * 7;
      const d = distToSegment(ring.x, bobY, blade.px, blade.py, blade.x, blade.y);
      if (d <= ring.r * 1.05) {
        const angle = Math.atan2(blade.y - blade.py, blade.x - blade.px);
        this.triggerMenuRingSlice(ring, angle);
        break;
      }
    }
  }

  private triggerMenuRingSlice(ring: MenuRingItem, sliceAngle: number) {
    ring.sliced = true;
    this.pendingMenuStartMode = ring.mode;
    this.pendingMenuStartTimer = 0.36;
    this.mode = ring.mode;
    this.onModeChange?.(ring.mode);

    const def = FRUIT_DEFINITIONS.find((f) => f.id === ring.fruitId) || FRUIT_DEFINITIONS[0];
    const now = performance.now();
    const bobY = ring.y + Math.sin(now * 0.0024 + ring.bobPhase) * 7;

    const fakeFruit: FruitEntity = {
      id: Date.now(),
      def,
      isBomb: false,
      isSpecial: false,
      x: ring.x,
      y: bobY,
      vx: 0,
      vy: -40,
      rot: ring.fruitRot,
      vRot: 0,
      r: ring.r * 0.78,
      scale: 1,
      sliced: true,
      birth: now,
    };

    soundEngine.playMenuSlice();
    this.addCameraTrauma(0.32, sliceAngle + Math.PI / 2);
    this.triggerHitstop(2);
    this.createHalves(fakeFruit, sliceAngle);
    this.createJuiceSplats(fakeFruit, sliceAngle);
    this.spawnSlashFlash(ring.x, bobY, sliceAngle, ring.r * 3.4, ring.ringColor, false);
  }

  // Camera & MediaPipe Initialization (100% preserved 3rd-party USB/OBS + Kids Mode logic)
  async initCameraMode(deviceId?: string) {
    this.inputMode = 'hand';
    this.cameraStatus = 'loading';
    this.cameraErrorMsg = '';
    this.onCameraStatusChange?.(this.cameraStatus);

    try {
      const videoConstraints: MediaTrackConstraints = {
        width: { ideal: 640, max: 960 },
        height: { ideal: 480, max: 540 },
        frameRate: { ideal: 30, max: 30 },
      };

      if (deviceId) {
        videoConstraints.deviceId = { exact: deviceId };
      } else {
        videoConstraints.facingMode = 'user';
      }

      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: videoConstraints,
          audio: false,
        });
      } catch (firstErr: unknown) {
        const fErr = firstErr as { name?: string };
        if (fErr?.name === 'NotAllowedError' || fErr?.name === 'PermissionDeniedError') {
          throw firstErr;
        }
        try {
          const fallbackConstraints: MediaTrackConstraints = deviceId
            ? { deviceId: { ideal: deviceId } }
            : { facingMode: 'user' };
          stream = await navigator.mediaDevices.getUserMedia({
            video: fallbackConstraints,
            audio: false,
          });
        } catch {
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        }
      }
      this.camStream = stream;

      if (this.videoEl) {
        this.videoEl.srcObject = stream;
        await this.videoEl.play();
      }

      await this.loadMediaPipe();

      this.cameraStatus = 'active';
      this.onCameraStatusChange?.(this.cameraStatus);

      await this.enumerateCameras();
      this.startVisionLoop();
    } catch (err: unknown) {
      const error = err as { name?: string; message?: string };
      console.warn('Camera initialization error:', err);
      const dict = TRANSLATIONS[this.lang] || TRANSLATIONS.en;
      if (error?.name === 'NotAllowedError' || error?.name === 'PermissionDeniedError') {
        this.cameraStatus = 'permission_denied';
        this.cameraErrorMsg = dict.cameraPermissionDenied;
      } else {
        this.cameraStatus = 'error';
        this.cameraErrorMsg = error?.message || dict.cameraInitError;
      }
      this.onCameraStatusChange?.(this.cameraStatus, this.cameraErrorMsg);
    }
  }

  private getConfidenceThresholds() {
    if (this.kidsMode) {
      return {
        minHandDetectionConfidence: 0.25,
        minHandPresenceConfidence: 0.25,
        minTrackingConfidence: 0.25,
      };
    }
    return {
      minHandDetectionConfidence: 0.42,
      minHandPresenceConfidence: 0.42,
      minTrackingConfidence: 0.42,
    };
  }

  private applyLandmarkerSensitivity() {
    if (!this.handLandmarker) return;
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const landmarker = this.handLandmarker as any;
      if (typeof landmarker.setOptions === 'function') {
        landmarker.setOptions(this.getConfidenceThresholds());
      }
    } catch {
      // ignore
    }
  }

  private async loadMediaPipe() {
    if (this.handLandmarker) {
      this.applyLandmarkerSensitivity();
      return;
    }

    try {
      const winWithChrome = typeof window !== 'undefined'
        ? (window as unknown as { chrome?: { runtime?: { getURL?: (path: string) => string } } })
        : null;
      const extBase = winWithChrome?.chrome?.runtime?.getURL
        ? winWithChrome.chrome.runtime.getURL('')
        : window.location.origin;
      const bundleUrl = new URL('vendor/vision_bundle.mjs', extBase).href;
      const wasmPath = new URL('vendor/wasm', extBase).href;
      const modelPath = new URL('vendor/models/hand_landmarker.task', extBase).href;

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const vision = await (import(/* @vite-ignore */ bundleUrl) as Promise<any>);
      const fileset = await vision.FilesetResolver.forVisionTasks(wasmPath);
      const thresholds = this.getConfidenceThresholds();

      try {
        this.handLandmarker = await vision.HandLandmarker.createFromOptions(fileset, {
          baseOptions: {
            modelAssetPath: modelPath,
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          numHands: 2,
          ...thresholds,
        });
      } catch (gpuErr) {
        console.warn('MediaPipe GPU delegate init failed, falling back to CPU delegate:', gpuErr);
        this.handLandmarker = await vision.HandLandmarker.createFromOptions(fileset, {
          baseOptions: {
            modelAssetPath: modelPath,
            delegate: 'CPU',
          },
          runningMode: 'VIDEO',
          numHands: 2,
          ...thresholds,
        });
      }
    } catch (e) {
      console.error('Failed to load MediaPipe locally:', e);
      throw e;
    }
  }

  private getDetectCropRect(vw: number, vh: number): DetectCropRect {
    if (!this.isLowZoomActive()) {
      return { cx: 0, cy: 0, cw: 1, ch: 1 };
    }
    const aspect = vw / Math.max(1, vh);
    if (aspect > 1.45) {
      return { cx: 0.17, cy: 0.26, cw: 0.66, ch: 0.74 };
    }
    return { cx: 0.13, cy: 0.28, cw: 0.74, ch: 0.72 };
  }

  private getDetectSource(): CanvasImageSource {
    if (!this.videoEl) return this.canvas;
    const video = this.videoEl;
    const vw = video.videoWidth;
    const vh = video.videoHeight;
    if (!vw || !vh || video.readyState < 2) {
      this.lastDetectCrop = { cx: 0, cy: 0, cw: 1, ch: 1 };
      return video;
    }

    const crop = this.getDetectCropRect(vw, vh);
    this.lastDetectCrop = crop;

    const needsCrop = crop.cw < 0.99 || crop.ch < 0.99;
    const needsScale = vw > 640 || vh > 480;
    const needsEnhance = this.kidsMode;

    if (!needsCrop && !needsScale && !needsEnhance) {
      return video;
    }

    const sx = Math.round(crop.cx * vw);
    const sy = Math.round(crop.cy * vh);
    const sw = Math.max(1, Math.round(crop.cw * vw));
    const sh = Math.max(1, Math.round(crop.ch * vh));

    const targetW = Math.min(640, Math.max(480, sw));
    const targetH = Math.max(1, Math.round((sh / sw) * targetW));

    if (!this.detectCanvas) {
      this.detectCanvas = document.createElement('canvas');
      this.detectCtx = this.detectCanvas.getContext('2d', { willReadFrequently: false });
    }
    if (this.detectCanvas.width !== targetW || this.detectCanvas.height !== targetH) {
      this.detectCanvas.width = targetW;
      this.detectCanvas.height = targetH;
    }
    if (this.detectCtx) {
      this.detectCtx.filter = needsEnhance ? 'brightness(1.06) contrast(1.12)' : 'none';
      this.detectCtx.drawImage(video, sx, sy, sw, sh, 0, 0, targetW, targetH);
      this.detectCtx.filter = 'none';
    }
    return this.detectCanvas;
  }

  private startVisionLoop() {
    if (this.detectAnimId !== null) {
      cancelAnimationFrame(this.detectAnimId);
      this.detectAnimId = null;
    }

    const detect = () => {
      if (this.cameraStatus !== 'active' || !this.videoEl || !this.handLandmarker) {
        this.detectAnimId = null;
        return;
      }

      const video = this.videoEl;
      if (video.readyState >= 2 && video.currentTime !== this.lastVideoTime) {
        this.lastVideoTime = video.currentTime;
        const rawNowMs = performance.now();
        const nowMs = Math.max(rawNowMs, this.lastVisionTimestamp + 1);
        this.lastVisionTimestamp = nowMs;

        try {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const landmarker = this.handLandmarker as any;
          const source = this.getDetectSource();
          const result = landmarker.detectForVideo(source, nowMs);
          this.processHandLandmarks(result, nowMs);
        } catch {
          // Frame drop or busy
        }
      }

      this.detectAnimId = requestAnimationFrame(detect);
    };

    detect();
  }

  private handleBladeTrackingMiss(blade: BladeController, nowMs: number) {
    if (blade.active && blade.hasPrev && blade.lostFrames < 3) {
      blade.lostFrames++;
      const damping = 0.52;
      blade.vx *= damping;
      blade.vy *= damping;
      blade.px = blade.x;
      blade.py = blade.y;
      blade.x = Math.max(0, Math.min(this.W, blade.x + blade.vx));
      blade.y = Math.max(0, Math.min(this.H, blade.y + blade.vy));
      blade.speed *= damping;
      blade.trail.push({ x: blade.x, y: blade.y, t: nowMs, speed: blade.speed });
      if (this.state === 'menu') {
        this.checkMenuRingSlice(blade);
      } else {
        this.checkSliceCollisions(blade);
      }
    } else {
      this.flushBladeStroke(blade);
      blade.active = false;
      blade.hasPrev = false;
      blade.lostFrames = 0;
      blade.vx = 0;
      blade.vy = 0;
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private processHandLandmarks(result: any, nowMs: number) {
    if (!result || !result.landmarks || result.landmarks.length === 0) {
      this.handleBladeTrackingMiss(this.blades[0], nowMs);
      this.handleBladeTrackingMiss(this.blades[1], nowMs);
      this.clapReady = false;
      this.onClapChange?.(false);
      this.thumbsUpHoldTime = Math.max(0, this.thumbsUpHoldTime - 24);
      this.onThumbsUpProgress?.(this.thumbsUpHoldTime / 700);
      this.drawCamOverlay([]);
      return;
    }

    const hands = result.landmarks;
    this.drawCamOverlay(hands);

    const seenIndices = new Set<number>();

    hands.forEach((landmarks: { x: number; y: number; z: number }[], idx: number) => {
      if (idx >= 2) return;
      seenIndices.add(idx);
      const blade = this.blades[idx];

      const palm = landmarks[9] || landmarks[0];
      const indexTip = landmarks[8];
      const thumbTip = landmarks[4];
      const wrist = landmarks[0];

      const handScale = Math.hypot(palm.x - wrist.x, palm.y - wrist.y);
      const focalX = indexTip.x * 0.7 + palm.x * 0.3;
      const rawX = this.isMirrored ? (1 - focalX) : focalX;
      const rawY = indexTip.y * 0.7 + palm.y * 0.3;

      if (this.kidsMode || handScale < 0.28) {
        blade.reachScale = 1.45;
      } else {
        blade.reachScale = 1.0;
      }

      this.adaptiveRegion.update(rawX, rawY, handScale, this.kidsMode);
      const screenPos = this.adaptiveRegion.toGameScreen(rawX, rawY, this.W, this.H);

      const filtered = blade.filter2d.filter(screenPos.x, screenPos.y, nowMs, this.W, this.H);
      blade.px = blade.hasPrev ? blade.x : filtered.x;
      blade.py = blade.hasPrev ? blade.y : filtered.y;
      blade.x = filtered.x;
      blade.y = filtered.y;
      blade.vx = blade.x - blade.px;
      blade.vy = blade.y - blade.py;
      blade.speed = filtered.speed;
      blade.active = true;
      blade.hasPrev = true;
      blade.lostFrames = 0;

      blade.trail.push({ x: blade.x, y: blade.y, t: nowMs, speed: blade.speed });
      this.spawnBladeTrailParticles(blade, nowMs);

      const isThumbsUp = thumbTip.y < palm.y - 0.08 && indexTip.y > palm.y - 0.04;
      if (isThumbsUp && idx === 0) {
        this.thumbsUpHoldTime += 16;
        this.thumbsUpPos = { x: blade.x, y: blade.y };
        const progress = Math.min(1, this.thumbsUpHoldTime / 700);
        this.onThumbsUpProgress?.(progress);

        if (this.thumbsUpHoldTime >= 700) {
          this.thumbsUpHoldTime = 0;
          this.onThumbsUpProgress?.(0);
          if (this.state === 'menu' || this.state === 'gameover') {
            this.start();
          } else if (this.state === 'paused') {
            this.resume();
          }
        }
      } else if (idx === 0) {
        this.thumbsUpHoldTime = Math.max(0, this.thumbsUpHoldTime - 30);
        this.onThumbsUpProgress?.(this.thumbsUpHoldTime / 700);
      }

      if (blade.speed > 600) {
        soundEngine.playWhoosh(blade.speed);
      }

      if (this.state === 'menu') {
        this.checkMenuRingSlice(blade);
      } else {
        this.checkSliceCollisions(blade);
      }
    });

    for (let i = 0; i < this.blades.length; i++) {
      if (!seenIndices.has(i)) {
        this.handleBladeTrackingMiss(this.blades[i], nowMs);
      }
    }

    // Dual-hand clap gesture
    if (hands.length >= 2 && this.state === 'playing') {
      const h0 = hands[0][9];
      const h1 = hands[1][9];
      const dist = Math.hypot(h0.x - h1.x, h0.y - h1.y);

      if (this.lastHandsDist > 0.22 && dist < 0.12 && this.clapCooldown <= 0) {
        this.triggerClapSonicBlast();
      }

      this.lastHandsDist = dist;
      this.clapReady = dist > 0.2 && this.clapCooldown <= 0;
      this.onClapChange?.(this.clapReady);
    } else {
      this.lastHandsDist = -1;
      this.clapReady = false;
      this.onClapChange?.(false);
    }
  }

  private mapVideoNormToOverlay(vx: number, vy: number, w: number, h: number): { x: number; y: number } {
    const mx = this.isMirrored ? (1 - vx) : vx;
    const vw = this.videoEl?.videoWidth || w;
    const vh = this.videoEl?.videoHeight || h;
    const videoAspect = vw / Math.max(1, vh);
    const boxAspect = w / Math.max(1, h);

    if (videoAspect > boxAspect) {
      const renderedW = h * videoAspect;
      const offsetX = (w - renderedW) / 2;
      return { x: offsetX + mx * renderedW, y: vy * h };
    }
    const renderedH = w / Math.max(0.01, videoAspect);
    const offsetY = (h - renderedH) / 2;
    return { x: mx * w, y: offsetY + vy * renderedH };
  }

  private drawCamOverlay(hands: { x: number; y: number }[][]) {
    if (!this.camCtx || !this.camOverlay) return;
    const ctx = this.camCtx;
    const w = 160;
    const h = 120;
    ctx.clearRect(0, 0, w, h);

    const crop = this.lastDetectCrop;

    if (this.isLowZoomActive()) {
      const p1 = this.mapVideoNormToOverlay(crop.cx, crop.cy, w, h);
      const p2 = this.mapVideoNormToOverlay(crop.cx + crop.cw, crop.cy + crop.ch, w, h);
      const rx = Math.min(p1.x, p2.x);
      const ry = Math.min(p1.y, p2.y);
      const rw = Math.abs(p2.x - p1.x);
      const rh = Math.abs(p2.y - p1.y);

      ctx.save();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(rx, ry, rw, rh);
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(251, 191, 36, 0.08)';
      ctx.fillRect(rx, ry, rw, rh);
      ctx.restore();
    }

    const ar = this.adaptiveRegion.adaptRegion;
    const unmirror = (x: number) => (this.isMirrored ? 1 - x : x);
    const ax0 = crop.cx + unmirror(ar.x0) * crop.cw;
    const ax1 = crop.cx + unmirror(ar.x1) * crop.cw;
    const ay0 = crop.cy + ar.y0 * crop.ch;
    const ay1 = crop.cy + ar.y1 * crop.ch;
    const ap1 = this.mapVideoNormToOverlay(ax0, ay0, w, h);
    const ap2 = this.mapVideoNormToOverlay(ax1, ay1, w, h);
    ctx.save();
    ctx.strokeStyle = hands.length > 0 ? 'rgba(52, 211, 153, 0.72)' : 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(
      Math.min(ap1.x, ap2.x),
      Math.min(ap1.y, ap2.y),
      Math.abs(ap2.x - ap1.x),
      Math.abs(ap2.y - ap1.y)
    );
    ctx.restore();

    hands.forEach((landmarks) => {
      const pts = landmarks.map((p) => {
        const vx = crop.cx + p.x * crop.cw;
        const vy = crop.cy + p.y * crop.ch;
        return this.mapVideoNormToOverlay(vx, vy, w, h);
      });

      ctx.save();
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.75)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (const [a, b] of HAND_SKELETON_EDGES) {
        if (pts[a] && pts[b]) {
          ctx.moveTo(pts[a].x, pts[a].y);
          ctx.lineTo(pts[b].x, pts[b].y);
        }
      }
      ctx.stroke();

      ctx.fillStyle = '#34d399';
      for (let i = 0; i < pts.length; i++) {
        ctx.beginPath();
        ctx.arc(pts[i].x, pts[i].y, i === 8 ? 2.8 : 1.7, 0, Math.PI * 2);
        ctx.fill();
      }

      if (pts[8] && pts[9]) {
        const fx = pts[8].x * 0.7 + pts[9].x * 0.3;
        const fy = pts[8].y * 0.7 + pts[9].y * 0.3;
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = this.activeBladeSkin.color;
        ctx.shadowBlur = 6;
        ctx.beginPath();
        ctx.arc(fx, fy, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });
  }

  private triggerClapSonicBlast() {
    this.clapCooldown = 4.0;
    this.clapsTriggeredCount++;
    soundEngine.playClapSonicBlast();
    this.triggerHitstop(5);
    this.addCameraTrauma(0.75, 0);
    this.triggerHaptics([40, 20, 60]);

    this.screenShake = { intensity: 16, duration: 360, timer: 360, x: 0, y: 0 };

    let slicedInClap = 0;
    this.fruits.forEach((f) => {
      if (!f.sliced && !f.isBomb && !f.isGiant) {
        f.sliced = true;
        this.createHalves(f, Math.PI / 4);
        this.createJuiceSplats(f, Math.PI / 4);
        this.spawnSlashFlash(f.x, f.y, Math.PI / 4, f.r * 3, '#34d399', false);
        slicedInClap++;
      }
    });

    if (slicedInClap > 0) {
      const bonus = slicedInClap * SCORE_PER_FRUIT * 2;
      this.addScore(bonus);
      const dict = TRANSLATIONS[this.lang] || TRANSLATIONS.en;
      this.pops.push({
        x: this.W / 2,
        y: this.H / 2,
        vy: -2,
        text: `${dict.bannerClapBlast} +${bonus}`,
        color: '#34d399',
        alpha: 1,
        scale: 1.45,
        isStamp: true,
      });
      this.comboBanners.push({
        text: dict.bannerClapBlast,
        subText: `${dict.bannerClapBlastSub} (${slicedInClap})`,
        combo: slicedInClap,
        color: '#34d399',
        alpha: 1,
        scale: 1.25,
        t: 0,
      });
      this.broadcastStats();
    }
  }

  private addScore(points: number) {
    this.score += points;

    // Classic Mode: every 100 pts restores +1 life (up to 3)
    if (this.mode === 'classic' && !this.kidsMode) {
      while (this.score >= this.nextLifeScoreMilestone) {
        this.nextLifeScoreMilestone += 100;
        if (this.lives < this.maxLives) {
          this.lives++;
          soundEngine.playLifeRestore();
          const dict = TRANSLATIONS[this.lang] || TRANSLATIONS.en;
          this.pops.push({
            x: this.W * 0.5,
            y: this.H * 0.25,
            vy: -1.6,
            text: dict.lifeRestored,
            color: '#4ade80',
            alpha: 1,
            scale: 1.35,
            isStamp: true,
          });
        }
      }
    }
  }

  private checkSliceCollisions(blade: BladeController) {
    if (this.state !== 'playing' || this.pendingGameOverTimer > 0 || !blade.active || !blade.hasPrev) return;

    const x1 = blade.px;
    const y1 = blade.py;
    const x2 = blade.x;
    const y2 = blade.y;

    const bladeDist = Math.hypot(x2 - x1, y2 - y1);
    if (this.tuning.useVelocityGate) {
      const minDist = this.kidsMode ? 1.5 : 2.0;
      const minVel = this.kidsMode ? 110 : 170;
      if (bladeDist < minDist && blade.speed < minVel) return;
      if (bladeDist < 0.5) return;
    } else {
      const minSpeed = this.kidsMode ? 4 : 6.5;
      if (bladeDist < minSpeed) return;
    }

    const sliceAngle = Math.atan2(y2 - y1, x2 - x1);
    const now = this.clockMs();

    for (const fruit of this.fruits) {
      if (fruit.sliced) continue;

      let hitDist = distToSegment(fruit.x, fruit.y, x1, y1, x2, y2);
      const tol = this.kidsMode ? Math.max(1.45, this.tuning.collisionTolerance) : this.tuning.collisionTolerance;
      const effectiveRadius = fruit.r * fruit.scale * blade.reachScale * tol;

      if (hitDist > effectiveRadius && blade.trail.length >= 2) {
        const prevPt = blade.trail[blade.trail.length - 2];
        const coyoteDist = distToSegment(fruit.x, fruit.y, prevPt.x, prevPt.y, x1, y1);
        if (coyoteDist <= effectiveRadius * 1.1) {
          hitDist = coyoteDist;
        }
      }

      if (hitDist <= effectiveRadius) {
        if (this.debugRecordingEnabled) {
          this.debugCollisions.push({
            t: this.simTimeMs,
            frame: this.frameCount,
            fruitId: fruit.id,
            isBomb: fruit.isBomb,
            isGiant: Boolean(fruit.isGiant),
            hitDist,
            effectiveRadius,
            bladeSpeed: blade.speed,
            bladeDist,
            seg: [x1, y1, x2, y2],
            fruitPos: [fruit.x, fruit.y],
          });
          if (this.debugCollisions.length > 300) {
            this.debugCollisions.splice(0, this.debugCollisions.length - 300);
          }
        }
        if (fruit.isGiant) {
          this.handleGiantBossHit(fruit, sliceAngle, now);
        } else if (fruit.isBomb) {
          fruit.sliced = true;
          this.recordEvent('bomb', { id: fruit.id, x: fruit.x, y: fruit.y });
          this.handleBombHit(fruit);
        } else {
          fruit.sliced = true;
          this.recordEvent('slice', { id: fruit.id, defId: fruit.def.id, hitDist, effectiveRadius });
          this.handleFruitSlice(fruit, blade, sliceAngle, hitDist, effectiveRadius);
        }
      }
    }
  }

  private handleGiantBossHit(fruit: FruitEntity, sliceAngle: number, now: number) {
    // 60ms cooldown per hit so player genuinely whips back and forth rapidly
    if (now - (fruit.giantLastHitAt || 0) < 60) return;

    fruit.giantLastHitAt = now;
    fruit.giantHits = (fruit.giantHits || 0) + 1;
    fruit.pulseScale = 1.2;
    this.giantSlices++;
    this.addScore(5);

    soundEngine.playGiantHit(fruit.giantHits);
    this.triggerHitstop(1);
    this.addCameraTrauma(0.22, sliceAngle + Math.PI / 2);
    this.triggerHaptics([12]);

    this.spawnSlashFlash(
      fruit.x + (Math.random() - 0.5) * 32,
      fruit.y + (Math.random() - 0.5) * 32,
      sliceAngle,
      fruit.r * 3.1,
      '#fbbf24',
      fruit.giantHits % 5 === 0
    );

    // Burst golden sparks & ruby juice
    const pCount = Math.round(10 * this.tuning.particleIntensity);
    for (let i = 0; i < pCount; i++) {
      const ang = sliceAngle + (this.rand() - 0.5) * 2.2;
      const spd = 160 + this.rand() * 280;
      this.particles.push({
        x: fruit.x,
        y: fruit.y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        color: i % 3 === 0 ? '#fde047' : i % 2 === 0 ? '#ef4444' : '#f97316',
        size: i % 3 === 0 ? 5.5 : 4 + this.rand() * 4,
        alpha: 1,
        decay: 1.1 + this.rand() * 0.6,
        type: i % 3 === 0 ? 'star' : 'drop',
        rot: this.rand() * Math.PI,
        vRot: (this.rand() - 0.5) * 9,
        gravityScale: i % 3 === 0 ? 0.08 : 0.4,
      });
    }
    if (this.tuning.strictParticleCap && this.particles.length > MAX_PARTICLES) {
      this.particles.splice(0, this.particles.length - MAX_PARTICLES);
    }

    this.pops.push({
      x: fruit.x + (this.rand() - 0.5) * 70,
      y: fruit.y - 45 + (this.rand() - 0.5) * 30,
      vy: -2.4,
      text: `×${fruit.giantHits}`,
      color: '#fde047',
      alpha: 1,
      scale: 1.2 + Math.min(0.6, fruit.giantHits * 0.03),
    });

    this.recordEvent('giant_hit', { id: fruit.id, hits: fruit.giantHits });
    this.broadcastStats();
  }

  private detonateGiantBoss(fruit: FruitEntity) {
    fruit.sliced = true;
    const hits = fruit.giantHits || 0;
    if (hits === 0) {
      // Untouched Giant Boss: calmly splits & exits without fake super-burst celebration
      soundEngine.setMusicIntensity(this.blitzLevel >= 2 ? 2 : 1);
      this.createHalves(fruit, 0);
      return;
    }
    const burstBonus = hits * 10 + (hits >= 10 ? 50 : 0);
    if (burstBonus > 0) {
      this.addScore(burstBonus);
    }

    soundEngine.playGiantExplode();
    soundEngine.setMusicIntensity(this.blitzLevel >= 2 ? 2 : 1);
    this.triggerHitstop(7);
    this.addCameraTrauma(0.88, Math.random() * Math.PI * 2);
    this.triggerHaptics([50, 25, 80]);

    // 4 Giant royal quarters flying out
    [0, Math.PI / 2].forEach((ang) => {
      [-1, 1].forEach((side) => {
        const normal = ang + Math.PI / 2;
        this.halves.push({
          def: fruit.def,
          x: fruit.x,
          y: fruit.y,
          vx: Math.cos(normal) * (240 + Math.random() * 110) * side,
          vy: Math.sin(normal) * (200 + Math.random() * 90) * side - 120,
          rot: fruit.rot,
          vRot: (Math.random() * 7 - 3.5) * side,
          r: fruit.r * 0.76,
          sliceAngle: ang,
          side: side as -1 | 1,
          life: 0,
          maxLife: 2.5,
          isGiant: true,
        });
      });
    });

    // Huge celebratory radial burst
    const burstCount = Math.round(36 * this.tuning.particleIntensity);
    for (let i = 0; i < burstCount; i++) {
      const a = (i / Math.max(1, burstCount)) * Math.PI * 2 + this.rand() * 0.15;
      const spd = 180 + this.rand() * 420;
      this.particles.push({
        x: fruit.x,
        y: fruit.y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        color: i % 3 === 0 ? '#fde047' : i % 3 === 1 ? '#ef4444' : '#fb923c',
        size: i % 3 === 0 ? 7 : 5 + this.rand() * 5,
        alpha: 1,
        decay: 0.75 + this.rand() * 0.55,
        type: i % 3 === 0 ? 'star' : 'drop',
        rot: this.rand() * Math.PI,
        vRot: (this.rand() - 0.5) * 10,
        gravityScale: i % 3 === 0 ? 0.06 : 0.38,
      });
    }
    if (this.tuning.strictParticleCap && this.particles.length > MAX_PARTICLES) {
      this.particles.splice(0, this.particles.length - MAX_PARTICLES);
    }

    this.spawnSlashFlash(fruit.x, fruit.y, 0.3, fruit.r * 4.5, '#fde047', true);
    this.spawnSlashFlash(fruit.x, fruit.y, -0.5, fruit.r * 4.5, '#ef4444', true);

    const dict = TRANSLATIONS[this.lang] || TRANSLATIONS.en;
    this.comboBanners.push({
      text: `${dict.giantExplodeBanner} ×${hits}`,
      subText: `+${burstBonus} ${dict.score}`,
      combo: Math.max(hits, 5),
      color: '#fde047',
      alpha: 1,
      scale: 1.38,
      t: 0,
    });

    this.broadcastStats();
  }

  private handleBombHit(fruit: FruitEntity) {
    this.bombsHitCount++;
    const dict = TRANSLATIONS[this.lang] || TRANSLATIONS.en;

    // Kids Mode: harmless playful balloon pop!
    if (this.kidsMode) {
      this.pops.push({
        x: fruit.x,
        y: fruit.y,
        vy: -2,
        text: dict.bannerBalloonPop,
        color: '#38bdf8',
        alpha: 1,
        scale: 1.35,
      });
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        const spd = 110 + Math.random() * 140;
        this.particles.push({
          x: fruit.x,
          y: fruit.y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          color: i % 2 === 0 ? '#38bdf8' : '#bae6fd',
          size: 4.5,
          alpha: 1,
          decay: 1.3,
          type: 'star',
          gravityScale: -0.1,
        });
      }
      this.addCameraTrauma(0.2, Math.random() * Math.PI * 2);
      this.triggerHaptics([25, 20]);
      soundEngine.playBalloonPop();
      this.broadcastStats();
      return;
    }

    soundEngine.playBombExplosion();
    this.triggerHitstop(7);
    this.addCameraTrauma(0.95, Math.random() * Math.PI * 2);
    this.triggerHaptics([80, 40, 100]);
    this.bombFlashTimer = 460;
    this.combo = 0;
    this.blitzLevel = 0;

    // Explosion ember & smoke burst
    const emberCount = Math.round(28 * this.tuning.particleIntensity);
    for (let i = 0; i < emberCount; i++) {
      const a = this.rand() * Math.PI * 2;
      const spd = 160 + this.rand() * 380;
      this.particles.push({
        x: fruit.x,
        y: fruit.y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        color: i % 3 === 0 ? '#ffffff' : i % 2 === 0 ? '#ef4444' : '#f97316',
        size: 5 + this.rand() * 7,
        alpha: 1,
        decay: 1.1 + this.rand() * 0.7,
        type: 'flame',
        gravityScale: -0.15,
      });
    }
    if (this.tuning.strictParticleCap && this.particles.length > MAX_PARTICLES) {
      this.particles.splice(0, this.particles.length - MAX_PARTICLES);
    }

    if (this.mode === 'classic') {
      // Classic Arcade rule: slicing a bomb ends the round after dramatic flash!
      this.pops.push({
        x: fruit.x,
        y: fruit.y,
        vy: -1.8,
        text: dict.bombGameOver,
        color: '#ef4444',
        alpha: 1,
        scale: 1.5,
        isStamp: true,
      });
      this.pendingGameOverTimer = 0.5;
    } else if (this.mode === 'frenzy') {
      // Frenzy Arcade rule: -10 pts + shockwave, keep slicing!
      this.score = Math.max(0, this.score - 10);
      this.pops.push({
        x: fruit.x,
        y: fruit.y,
        vy: -2.4,
        text: dict.bombPenalty,
        color: '#ef4444',
        alpha: 1,
        scale: 1.4,
        isStamp: true,
      });
    }

    this.broadcastStats();
  }

  private handleFruitSlice(
    fruit: FruitEntity,
    blade: BladeController,
    sliceAngle: number,
    hitDist: number,
    effectiveRadius: number
  ) {
    this.fruitsSlicedCount++;
    this.missStreak = 0;
    const now = this.clockMs();

    // Update single-stroke Blitz window
    if (blade.stroke.count > 0 && now - blade.stroke.lastAt <= STROKE_BLITZ_WINDOW_MS) {
      blade.stroke.count++;
      blade.stroke.sumX += fruit.x;
      blade.stroke.sumY += fruit.y;
      blade.stroke.lastAt = now;
    } else {
      this.flushBladeStroke(blade);
      blade.stroke = { count: 1, sumX: fruit.x, sumY: fruit.y, lastAt: now };
    }
    if (blade.stroke.count > this.bestSingleSlash) {
      this.bestSingleSlash = blade.stroke.count;
    }

    // Continuous combo streak
    const comboWindowMs = (this.kidsMode ? 1.65 : COMBO_WINDOW) * 1000;
    if (this.combo > 0 && now - this.comboTimer < comboWindowMs) {
      this.combo++;
    } else {
      this.combo = 1;
    }
    this.comboTimer = now;
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;

    // Random Critical Hit check (11% base, 17% on fast centered cuts)
    const isCenteredFast = blade.speed > 1050 && hitDist < effectiveRadius * 0.42;
    const critChance = isCenteredFast ? 0.17 : 0.11;
    const isCrit = !fruit.isSpecial && this.rand() < critChance;

    const hitstopFrames = fruit.isSpecial ? 5 : isCrit ? 4 : this.combo >= 4 ? 2 : 1;
    this.triggerHitstop(hitstopFrames);

    const normalAngle = sliceAngle + Math.PI / 2;
    const trauma = Math.min(0.55, (isCrit ? 0.34 : 0.15) + this.combo * 0.03);
    this.addCameraTrauma(trauma, normalAngle);
    this.triggerHaptics(isCrit ? [25, 15, 35] : this.combo >= 3 ? [18, 12, 24] : [12]);

    const dict = TRANSLATIONS[this.lang] || TRANSLATIONS.en;

    // Special fruit mechanics
    if (fruit.isSpecial) {
      this.specialSlicedCount++;
      if (fruit.specialType === 'freeze') {
        this.freezeTimer = 5.0;
        soundEngine.playFreeze();
        this.pops.push({
          x: fruit.x,
          y: fruit.y,
          vy: -2,
          text: dict.bannerTimeFreeze,
          color: '#38bdf8',
          alpha: 1,
          scale: 1.45,
          isStamp: true,
        });
      } else if (fruit.specialType === 'frenzy') {
        this.frenzyTimer = 5.5;
        soundEngine.playFrenzyBell();
        soundEngine.setMusicIntensity(2);
        this.pops.push({
          x: fruit.x,
          y: fruit.y,
          vy: -2,
          text: dict.bannerFruitFrenzy,
          color: '#f97316',
          alpha: 1,
          scale: 1.45,
          isStamp: true,
        });
      } else if (fruit.specialType === 'golden') {
        this.addScore(50);
        soundEngine.playCriticalHit();
        this.pops.push({
          x: fruit.x,
          y: fruit.y,
          vy: -2,
          text: dict.bannerDragonBonus,
          color: '#fbbf24',
          alpha: 1,
          scale: 1.55,
          isStamp: true,
        });
      }
    }

    const basePoints = fruit.def.points || SCORE_PER_FRUIT;
    const critBonus = isCrit ? 10 : 0;
    const points = basePoints + critBonus;
    this.addScore(points);

    if (isCrit) {
      this.criticalHits++;
      soundEngine.playCriticalHit();
      this.pops.push({
        x: fruit.x,
        y: fruit.y - 26,
        vy: -2.2,
        text: dict.criticalHit,
        color: '#38bdf8',
        alpha: 1,
        scale: 1.5,
        isStamp: true,
      });
    } else {
      soundEngine.playJuicySlice(FRUIT_DEFINITIONS.indexOf(fruit.def), this.combo);
      this.pops.push({
        x: fruit.x,
        y: fruit.y,
        vy: -1.9,
        text: `+${points}`,
        color: this.combo > 2 ? '#fbbf24' : '#fef3c7',
        alpha: 1,
        scale: 1.0 + Math.min(this.combo * 0.08, 0.45),
      });
    }

    // Razor slash light flash along cut angle
    this.spawnSlashFlash(
      fruit.x,
      fruit.y,
      sliceAngle,
      fruit.r * (isCrit ? 4.4 : 3.2),
      isCrit ? '#38bdf8' : this.activeBladeSkin.color,
      isCrit
    );

    // Anatomical halves + directional wall splatter + seeds & juice
    this.createHalves(fruit, sliceAngle);
    this.createJuiceSplats(fruit, sliceAngle);

    this.broadcastStats();
  }

  private flushBladeStroke(blade: BladeController) {
    const { count, sumX, sumY } = blade.stroke;
    blade.stroke = { count: 0, sumX: 0, sumY: 0, lastAt: 0 };

    if (count > this.bestSingleSlash) {
      this.bestSingleSlash = count;
    }

    if (count < 3 || this.state !== 'playing') return;

    this.blitzCount++;
    this.blitzLevel = Math.min(5, this.blitzLevel + 1);
    this.blitzDecayTimer = 6.5;

    const blitzBonus = count * 5 + BLITZ_BONUS_TABLE[this.blitzLevel];
    this.addScore(blitzBonus);

    soundEngine.playBlitzFanfare(this.blitzLevel);
    soundEngine.setMusicIntensity(Math.max(2, this.hasActiveGiant() ? 3 : 2));
    this.triggerHitstop(3);
    this.addCameraTrauma(0.38);

    const cx = Math.max(120, Math.min(this.W - 120, sumX / count));
    const cy = Math.max(110, Math.min(this.H - 120, sumY / count));
    const dict = TRANSLATIONS[this.lang] || TRANSLATIONS.en;

    this.pops.push({
      x: cx,
      y: cy,
      vy: -1.35,
      text: `${count} ${dict.blitzComboLabel}!`,
      subText: `BLITZ Lv.${this.blitzLevel}  +${blitzBonus}`,
      color: '#fde047',
      alpha: 1.25,
      scale: 1.45,
      isStamp: true,
    });

    if (count >= 4 || this.blitzLevel >= 3) {
      this.comboBanners.push({
        text: `${count}× ${dict.blitzComboLabel}!`,
        subText: `BLITZ Lv.${this.blitzLevel}  +${blitzBonus}`,
        combo: count,
        color: this.blitzLevel >= 4 ? '#f97316' : '#fbbf24',
        alpha: 1,
        scale: 1.28,
        t: 0,
      });
    }

    this.broadcastStats();
  }

  private spawnSlashFlash(x: number, y: number, angle: number, length: number, color: string, isCrit: boolean) {
    this.slashFlashes.push({
      x,
      y,
      angle,
      length,
      color,
      isCrit,
      life: 0,
      maxLife: isCrit ? 0.22 : 0.12,
    });
  }

  private createHalves(fruit: FruitEntity, sliceAngle: number) {
    const normalAngle = sliceAngle + Math.PI / 2;
    const spreadSpeed = 165 + Math.random() * 85;

    [-1, 1].forEach((side) => {
      this.halves.push({
        def: fruit.def,
        x: fruit.x,
        y: fruit.y,
        vx: fruit.vx * 0.42 + Math.cos(normalAngle) * spreadSpeed * side,
        vy: fruit.vy * 0.5 + Math.sin(normalAngle) * spreadSpeed * side - 65,
        rot: fruit.rot,
        vRot: (Math.random() * 5.5 - 2.75) * side + side * 2.2,
        r: fruit.r,
        sliceAngle,
        side: side as -1 | 1,
        life: 0,
        maxLife: 2.3,
      });
    });
  }

  private createJuiceSplats(fruit: FruitEntity, sliceAngle: number) {
    // 1. Directional elongated wall juice stain with slow gravity drip
    const droplets = Array.from({ length: 8 }, (_, idx) => {
      const along = (idx - 3.5) * (fruit.r * 0.42) + (Math.random() - 0.5) * 16;
      const across = (Math.random() - 0.5) * fruit.r * 0.9;
      return {
        ox: along,
        oy: across,
        r: 3 + Math.random() * 9.5,
      };
    });

    this.wallSplats.push({
      x: fruit.x,
      y: fruit.y,
      r: fruit.r * 1.15,
      color: fruit.def.juice[0] || fruit.def.color,
      alpha: 0.58,
      decay: 0.065,
      angle: sliceAngle,
      stretch: 1.55 + Math.random() * 0.55,
      dripY: 0,
      splatters: droplets,
    });

    if (this.wallSplats.length > 26) this.wallSplats.shift();

    // 2. Flying directional juice droplets
    const count = Math.round(18 * this.tuning.particleIntensity);
    for (let i = 0; i < count; i++) {
      const pAngle = sliceAngle + (this.rand() - 0.5) * 1.65;
      const speed = 140 + this.rand() * 340;
      this.particles.push({
        x: fruit.x,
        y: fruit.y,
        vx: Math.cos(pAngle) * speed + fruit.vx * 0.2,
        vy: Math.sin(pAngle) * speed + fruit.vy * 0.2,
        color: fruit.def.juice[i % fruit.def.juice.length],
        size: 3 + this.rand() * 6,
        alpha: 1,
        decay: 0.8 + this.rand() * 0.75,
        type: 'drop',
      });
    }

    // 2b. Authentic flying seeds for seeded fruits (watermelon, kiwi, pitaya, strawberry)
    if (fruit.def.seeds) {
      const seedCount = Math.round(5 * this.tuning.particleIntensity);
      for (let s = 0; s < seedCount; s++) {
        const sAngle = sliceAngle + (this.rand() - 0.5) * 2.4;
        const spd = 160 + this.rand() * 200;
        this.particles.push({
          x: fruit.x,
          y: fruit.y,
          vx: Math.cos(sAngle) * spd,
          vy: Math.sin(sAngle) * spd - 60,
          color: '#1c1917',
          size: 3.5,
          alpha: 1,
          decay: 0.9,
          type: 'seed',
          rot: this.rand() * Math.PI * 2,
          vRot: (this.rand() - 0.5) * 12,
          gravityScale: 0.55,
        });
      }
    }

    // 3. Blade skin particles
    const sparkCount = Math.round(10 * this.tuning.particleIntensity);
    const skinParticleMap: Record<BladeSkin['particleType'], ParticleEntity['type']> = {
      sparks: 'spark',
      flames: 'flame',
      lightning: 'spark',
      petals: 'petal',
      stars: 'star',
    };
    const pType = skinParticleMap[this.activeBladeSkin.particleType] || 'spark';
    for (let i = 0; i < sparkCount; i++) {
      const sAngle = Math.random() * Math.PI * 2;
      const sSpeed = 100 + Math.random() * 250;
      this.particles.push({
        x: fruit.x,
        y: fruit.y,
        vx: Math.cos(sAngle) * sSpeed,
        vy: Math.sin(sAngle) * sSpeed,
        color: this.activeBladeSkin.sparkColors[i % this.activeBladeSkin.sparkColors.length],
        size: pType === 'petal' ? 4 + Math.random() * 4 : 2.5 + Math.random() * 4,
        alpha: 1,
        decay: pType === 'petal' ? 0.75 + Math.random() * 0.5 : 1.15 + Math.random() * 0.9,
        type: pType,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 8,
        gravityScale: pType === 'flame' ? -0.35 : pType === 'petal' ? 0.16 : pType === 'star' ? 0.08 : 0.35,
        drag: pType === 'petal' ? 0.96 : 0.985,
      });
    }

    if (this.particles.length > MAX_PARTICLES) {
      this.particles.splice(0, this.particles.length - MAX_PARTICLES);
    }
  }

  private spawnBladeTrailParticles(blade: BladeController, nowMs: number) {
    if (blade.speed < 340) return;
    const minInterval = blade.speed > 1100 ? 18 : 30;
    if (nowMs - blade.lastTrailParticleAt < minInterval) return;
    blade.lastTrailParticleAt = nowMs;

    const skin = this.activeBladeSkin;
    const dx = blade.x - blade.px;
    const dy = blade.y - blade.py;
    if (Math.hypot(dx, dy) < 4) return;
    const angle = Math.atan2(dy, dx);
    const backAngle = angle + Math.PI;
    const count = blade.speed > 1200 ? 2 : 1;

    for (let i = 0; i < count; i++) {
      const color = skin.sparkColors[Math.floor(Math.random() * skin.sparkColors.length)];
      const jitter = (Math.random() - 0.5) * 10;
      const px = blade.x + Math.cos(angle + Math.PI / 2) * jitter;
      const py = blade.y + Math.sin(angle + Math.PI / 2) * jitter;

      if (skin.particleType === 'petals') {
        const driftAngle = backAngle + (Math.random() - 0.5) * 1.1;
        const spd = 45 + Math.random() * 90;
        this.particles.push({
          x: px,
          y: py,
          vx: Math.cos(driftAngle) * spd,
          vy: Math.sin(driftAngle) * spd - 20,
          color,
          size: 4.5 + Math.random() * 3.5,
          alpha: 0.95,
          decay: 0.85 + Math.random() * 0.45,
          type: 'petal',
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 9,
          gravityScale: 0.12,
          drag: 0.95,
        });
      } else if (skin.particleType === 'flames') {
        const spd = 35 + Math.random() * 85;
        this.particles.push({
          x: px,
          y: py,
          vx: Math.cos(backAngle + (Math.random() - 0.5) * 0.8) * spd,
          vy: Math.sin(backAngle) * spd - 65 - Math.random() * 55,
          color,
          size: 3 + Math.random() * 4.5,
          alpha: 0.95,
          decay: 1.5 + Math.random() * 0.8,
          type: 'flame',
          gravityScale: -0.38,
          drag: 0.96,
        });
      } else if (skin.particleType === 'stars') {
        const spd = 30 + Math.random() * 80;
        const spread = backAngle + (Math.random() - 0.5) * 1.4;
        this.particles.push({
          x: px,
          y: py,
          vx: Math.cos(spread) * spd,
          vy: Math.sin(spread) * spd,
          color,
          size: 4 + Math.random() * 3.5,
          alpha: 1,
          decay: 1.25 + Math.random() * 0.65,
          type: 'star',
          rot: Math.random() * Math.PI,
          vRot: (Math.random() - 0.5) * 6,
          gravityScale: 0.04,
          drag: 0.96,
        });
      } else if (skin.particleType === 'lightning') {
        const perp = angle + (Math.random() < 0.5 ? Math.PI / 2 : -Math.PI / 2) + (Math.random() - 0.5) * 0.6;
        const spd = 90 + Math.random() * 140;
        this.particles.push({
          x: px,
          y: py,
          vx: Math.cos(perp) * spd,
          vy: Math.sin(perp) * spd,
          color,
          size: 2.2 + Math.random() * 2.4,
          alpha: 1,
          decay: 2.2 + Math.random() * 0.9,
          type: 'spark',
          gravityScale: 0.02,
          drag: 0.92,
        });
      } else {
        const spd = 65 + Math.random() * 120;
        const spread = backAngle + (Math.random() - 0.5) * 0.65;
        this.particles.push({
          x: px,
          y: py,
          vx: Math.cos(spread) * spd,
          vy: Math.sin(spread) * spd,
          color,
          size: 2 + Math.random() * 2.5,
          alpha: 0.9,
          decay: 1.7 + Math.random() * 0.8,
          type: 'spark',
          gravityScale: 0.12,
          drag: 0.96,
        });
      }
    }

    if (this.particles.length > MAX_PARTICLES) {
      this.particles.splice(0, this.particles.length - MAX_PARTICLES);
    }
  }

  private hasActiveGiant(): boolean {
    return this.fruits.some((f) => f.isGiant && !f.sliced);
  }

  // Wave Director: Choreographed Arcade Formations
  private scheduleNextWave(isOpening = false) {
    this.waveIndex++;
    const intensity = Math.min(1, this.roundElapsedSec / 55);
    const allowBombs = this.mode !== 'zen' && this.mode !== 'practice' && this.missStreak < 2;

    if (isOpening) {
      // Friendly crisp 2-fruit scissor opening
      this.pendingSpawns.push({ delay: 0, params: { forceFruit: true, xNorm: 0.34, peakYNorm: 0.28 } });
      this.pendingSpawns.push({ delay: 0.22, params: { forceFruit: true, xNorm: 0.66, peakYNorm: 0.26 } });
      this.waveCooldown = 1.65;
      return;
    }

    // DDA Mercy wave: bomb-free synchronized fan salvo for satisfying comeback
    if (this.missStreak >= 2) {
      for (let i = 0; i < 4; i++) {
        this.pendingSpawns.push({
          delay: i * 0.04,
          params: { forceFruit: true, xNorm: 0.24 + i * 0.17, peakYNorm: 0.24 + Math.abs(i - 1.5) * 0.04 },
        });
      }
      this.waveCooldown = 1.85;
      return;
    }

    const roll = this.rand();
    const rateScale = Math.max(0.25, this.tuning.spawnRateScale);
    if (roll < 0.24) {
      // Pattern 1: Fan Salvo (4-6 synchronized arc fruits -> primed for Single-Stroke Blitz!)
      const count = 4 + (intensity > 0.45 ? 1 : 0) + (this.mode === 'frenzy' && this.rand() < 0.45 ? 1 : 0);
      for (let i = 0; i < count; i++) {
        const frac = count > 1 ? i / (count - 1) : 0.5;
        this.pendingSpawns.push({
          delay: i * 0.035,
          params: {
            forceFruit: true,
            xNorm: 0.2 + frac * 0.6,
            peakYNorm: 0.22 + Math.abs(frac - 0.5) * 0.14,
          },
        });
      }
      this.waveCooldown = (2.0 - intensity * 0.4) / rateScale;
    } else if (roll < 0.46) {
      // Pattern 2: Scissor Cross-Toss (width-scaled opposing trajectories intersecting in center)
      const pairs = intensity > 0.5 ? 2 : 1;
      const crossVx = Math.round(this.W * 0.145);
      for (let p = 0; p < pairs; p++) {
        this.pendingSpawns.push({
          delay: p * 0.35,
          params: { forceFruit: true, xNorm: 0.2, vxBias: crossVx, peakYNorm: 0.24 },
        });
        this.pendingSpawns.push({
          delay: p * 0.35 + 0.05,
          params: { forceFruit: true, xNorm: 0.8, vxBias: -crossVx, peakYNorm: 0.24 },
        });
      }
      if (allowBombs && this.rand() < 0.45) {
        this.pendingSpawns.push({
          delay: 0.25,
          params: { forceBomb: true, xNorm: 0.5, peakYNorm: 0.32 },
        });
      }
      this.waveCooldown = (1.75 - intensity * 0.35) / rateScale;
    } else if (roll < 0.68) {
      // Pattern 3: Diagonal Ladder Cascade
      const dir = this.rand() < 0.5 ? 1 : -1;
      const count = 4 + (intensity > 0.6 ? 1 : 0);
      for (let i = 0; i < count; i++) {
        const xNorm = dir === 1 ? 0.2 + i * 0.15 : 0.8 - i * 0.15;
        this.pendingSpawns.push({
          delay: i * 0.14,
          params: { forceFruit: true, xNorm: Math.max(0.16, Math.min(0.84, xNorm)), peakYNorm: 0.24 + (i % 2) * 0.06 },
        });
      }
      this.waveCooldown = (1.9 - intensity * 0.35) / rateScale;
    } else if (roll < 0.86 && allowBombs) {
      // Pattern 4: Bomb Escort (high-reward fruits flanked by 1-2 bombs)
      const bombCount = intensity > 0.55 && this.rand() < 0.4 ? 2 : 1;
      this.pendingSpawns.push({ delay: 0, params: { forceFruit: true, xNorm: 0.28, peakYNorm: 0.22 } });
      this.pendingSpawns.push({ delay: 0.06, params: { forceFruit: true, xNorm: 0.72, peakYNorm: 0.22 } });
      this.pendingSpawns.push({
        delay: 0.12,
        params: {
          forceFruit: true,
          xNorm: 0.5,
          peakYNorm: 0.18,
          forceSpecial: this.mode === 'frenzy' || this.rand() < 0.32 ? 'golden' : undefined,
        },
      });
      for (let b = 0; b < bombCount; b++) {
        this.pendingSpawns.push({
          delay: 0.18 + b * 0.15,
          params: { forceBomb: true, xNorm: b === 0 ? 0.42 : 0.6, peakYNorm: 0.3 },
        });
      }
      this.waveCooldown = (2.0 - intensity * 0.35) / rateScale;
    } else {
      // Pattern 5: Twin Side Fountain Burst
      const count = 3 + (this.mode === 'frenzy' ? 2 : 1);
      for (let i = 0; i < count; i++) {
        this.pendingSpawns.push({
          delay: i * 0.16,
          params: { forceFruit: true, fromSide: i % 2 === 0 ? 'left' : 'right' },
        });
      }
      this.waveCooldown = (1.85 - intensity * 0.35) / rateScale;
    }
  }

  private spawnGiantBossFruit() {
    if (this.hasActiveGiant()) return;
    const def = FRUIT_DEFINITIONS.find((f) => f.id === 'golden_watermelon') || FRUIT_DEFINITIONS[0];
    const x = this.W * 0.5;
    const y = this.H + 90;
    const targetPeakY = this.H * 0.42;
    const hDist = Math.max(80, y - targetPeakY);
    const gravity = this.H * this.tuning.gravityFactor;
    const vy = -Math.sqrt(2 * gravity * (hDist / this.H)) * Math.sqrt(this.H) * this.tuning.launchVelocityScale;

    this.fruits.push({
      id: this.nextEntityId++,
      def,
      isBomb: false,
      isSpecial: true,
      isGiant: true,
      giantHits: 0,
      giantTimer: 2.9,
      giantMaxTimer: 2.9,
      giantLastHitAt: 0,
      pulseScale: 1.0,
      x,
      y,
      vx: 0,
      vy,
      rot: 0,
      vRot: 0.85 * this.tuning.angularVelocityScale,
      r: 82 * this.tuning.fruitScale,
      scale: 1,
      sliced: false,
      birth: this.clockMs(),
    });

    soundEngine.playFrenzyBell();
    soundEngine.setMusicIntensity(3);
    const dict = TRANSLATIONS[this.lang] || TRANSLATIONS.en;
    this.comboBanners.push({
      text: dict.giantFruitAlert,
      subText: 'MULTI-SLICE BOSS',
      combo: 5,
      color: '#fde047',
      alpha: 1,
      scale: 1.22,
      t: 0,
    });
  }

  private spawnFruit(params: SpawnFruitParams = {}) {
    if (this.fruits.length >= MAX_FRUITS * Math.max(1, Math.ceil(this.tuning.spawnRateScale))) return;

    const isMercy = this.missStreak >= 2;
    const isBomb =
      params.forceBomb === true
        ? !isMercy && this.mode !== 'zen' && this.mode !== 'practice'
        : !params.forceFruit && !isMercy && this.mode !== 'zen' && this.mode !== 'practice' && this.rand() < 0.18;

    let def: FruitDefinition = FRUIT_DEFINITIONS[Math.floor(this.rand() * 12)];
    let isSpecial = false;
    let specialType: 'freeze' | 'frenzy' | 'golden' | undefined = params.forceSpecial;

    if (!isBomb && !specialType && (this.mode === 'frenzy' ? this.rand() < 0.2 : this.rand() < 0.1)) {
      const roll = this.rand();
      if (roll < 0.35) specialType = 'freeze';
      else if (roll < 0.7) specialType = 'frenzy';
      else specialType = 'golden';
    }

    if (!isBomb && specialType) {
      isSpecial = true;
      if (specialType === 'freeze') def = FRUIT_DEFINITIONS.find((f) => f.id === 'freeze_banana') || def;
      else if (specialType === 'frenzy') def = FRUIT_DEFINITIONS.find((f) => f.id === 'frenzy_dragon') || def;
      else def = FRUIT_DEFINITIONS.find((f) => f.id === 'golden_watermelon') || def;
    }

    const gravity = this.H * this.tuning.gravityFactor;
    let x: number;
    let y: number;
    let vx: number;
    let vy: number;

    if (params.fromSide) {
      const isLeft = params.fromSide === 'left';
      x = isLeft ? -18 : this.W + 18;
      y = this.H * (0.58 + this.rand() * 0.22);
      vx = (isLeft ? 1 : -1) * (this.W * (0.44 + this.rand() * 0.18));
      vy = -(this.H * (0.78 + this.rand() * 0.22)) * this.tuning.launchVelocityScale;
    } else {
      const margin = this.W * 0.14;
      x =
        params.xNorm !== undefined
          ? Math.max(margin, Math.min(this.W - margin, params.xNorm * this.W))
          : margin + this.rand() * (this.W - margin * 2);
      y = this.H + 44;

      const peakY = this.H * (params.peakYNorm ?? 0.18 + this.rand() * 0.26);
      const hDist = Math.max(10, y - peakY);
      vy = -Math.sqrt(2 * gravity * (hDist / this.H)) * Math.sqrt(this.H) * this.tuning.launchVelocityScale;
      vx =
        params.vxBias !== undefined
          ? params.vxBias + (this.rand() - 0.5) * 40
          : ((this.W / 2 - x) * (0.55 + this.rand() * 0.65)) / 1.15;
    }

    const id = this.nextEntityId++;
    this.fruits.push({
      id,
      def,
      isBomb,
      isSpecial,
      specialType,
      x,
      y,
      vx,
      vy,
      rot: this.rand() * Math.PI * 2,
      vRot: (this.rand() - 0.5) * 4.2 * this.tuning.angularVelocityScale,
      r: (isSpecial ? 48 : 45) * this.tuning.fruitScale,
      scale: 1,
      sliced: false,
      birth: this.clockMs(),
    });

    this.recordEvent('spawn', { id, defId: def.id, isBomb, x, y, vx, vy });
    soundEngine.playFruitToss();
  }

  // Main Render & Physics Game Loop
  loop = () => {
    const now = performance.now();
    let dt = (now - this.lastFrameTime) / 1000;
    this.lastFrameTime = now;
    if (dt > 0.1) dt = 0.1;

    this.stepFixed(dt, true);

    this.mainLoopId = requestAnimationFrame(this.loop);
  };

  private update(simDt: number, realDt: number) {
    const now = this.clockMs();

    if (this.clapCooldown > 0) {
      this.clapCooldown = Math.max(0, this.clapCooldown - realDt);
    }

    // Menu Slice-to-Start animation delay
    if (this.state === 'menu') {
      for (const ring of this.menuRings) {
        ring.ringRot += 0.42 * realDt;
        ring.fruitRot -= 0.68 * realDt;
      }
      if (this.pendingMenuStartMode) {
        this.pendingMenuStartTimer -= realDt;
        if (this.pendingMenuStartTimer <= 0) {
          const targetMode = this.pendingMenuStartMode;
          this.pendingMenuStartMode = null;
          this.start(targetMode);
          return;
        }
      }
    }

    // Ambient lantern motes & drifting petals
    for (const m of this.ambientMotes) {
      m.phase += realDt * 1.4;
      m.x += (m.vx + Math.sin(m.phase) * 10) * realDt;
      m.y += m.vy * realDt;
      if (m.y > this.H + 20) {
        m.y = -15;
        m.x = Math.random() * this.W;
      }
      if (m.x < -20) m.x = this.W + 15;
      if (m.x > this.W + 20) m.x = -15;
    }

    // Flush expired single-stroke Blitz windows
    for (const blade of this.blades) {
      if (blade.stroke.count > 0 && now - blade.stroke.lastAt > STROKE_BLITZ_WINDOW_MS) {
        this.flushBladeStroke(blade);
      }
    }

    // Blitz level gentle decay
    if (this.blitzLevel > 0) {
      this.blitzDecayTimer -= realDt;
      if (this.blitzDecayTimer <= 0) {
        this.blitzLevel = Math.max(0, this.blitzLevel - 1);
        this.blitzDecayTimer = 4.0;
        if (this.blitzLevel === 0 && !this.hasActiveGiant() && this.state === 'playing') {
          soundEngine.setMusicIntensity(1);
        }
        this.broadcastStats();
      }
    }

    // Delayed Game Over (after bomb blast flash)
    if (this.pendingGameOverTimer > 0) {
      this.pendingGameOverTimer -= realDt;
      if (this.pendingGameOverTimer <= 0) {
        this.triggerGameOver();
      }
    }

    // Gameplay Timers, Wave Director & Giant Boss Spawning
    if (this.state === 'playing' && this.pendingGameOverTimer <= 0) {
      this.roundElapsedSec += realDt;

      if (this.mode === 'zen' || this.mode === 'frenzy') {
        this.remainingTime -= realDt * 1000;
        const curSec = Math.ceil(this.remainingTime / 1000);
        this.onTimeChange?.(Math.max(0, curSec));

        if (curSec <= 10 && curSec > 0 && curSec !== this.lastTickSec) {
          this.lastTickSec = curSec;
          soundEngine.playTick(curSec);
        }

        if (this.remainingTime <= 0) {
          this.remainingTime = 0;
          this.triggerGameOver();
        }
      }

      // Giant Multi-Slice Boss trigger
      if (this.roundElapsedSec >= this.nextGiantAtSec && !this.hasActiveGiant()) {
        this.nextGiantAtSec = this.roundElapsedSec + (this.mode === 'frenzy' ? 24 : 32);
        this.spawnGiantBossFruit();
      }

      // Frenzy Fountain rapid side tosses
      if (this.frenzyTimer > 0) {
        this.frenzySideTimer -= realDt;
        if (this.frenzySideTimer <= 0) {
          this.frenzySideTimer = 0.24;
          this.spawnFruit({
            forceFruit: true,
            fromSide: Math.random() < 0.5 ? 'left' : 'right',
          });
        }
      }

      // Process pending staggered spawns from Wave Director
      for (let i = this.pendingSpawns.length - 1; i >= 0; i--) {
        this.pendingSpawns[i].delay -= realDt;
        if (this.pendingSpawns[i].delay <= 0) {
          const item = this.pendingSpawns.splice(i, 1)[0];
          this.spawnFruit(item.params);
        }
      }

      // Schedule next choreographed wave when ready
      if (!this.hasActiveGiant()) {
        this.waveCooldown -= realDt;
        if (this.waveCooldown <= 0 && this.pendingSpawns.length === 0) {
          this.scheduleNextWave(false);
        }
      }
    }

    // Fruit physics
    const gravity = this.H * this.tuning.gravityFactor;
    for (let i = this.fruits.length - 1; i >= 0; i--) {
      const f = this.fruits[i];

      if (f.isGiant) {
        // Giant Boss rises smoothly to upper-center, then hovers in dramatic slow-mo!
        const hovering = f.y <= this.H * 0.46 && f.vy > -120;
        if (hovering) {
          f.vy *= Math.pow(0.86, realDt * 60);
          f.y += Math.sin(now * 0.008) * 14 * realDt;
          f.rot += f.vRot * realDt;
          f.giantTimer = (f.giantTimer ?? 2.8) - realDt;
          if (f.giantTimer <= 0) {
            this.detonateGiantBoss(f);
            this.fruits.splice(i, 1);
            continue;
          }
        } else {
          f.x += f.vx * realDt;
          if (this.tuning.useVerletIntegration) {
            f.y += f.vy * realDt + 0.5 * gravity * 0.85 * realDt * realDt;
          } else {
            f.y += f.vy * realDt;
          }
          f.vy += gravity * 0.85 * realDt;
          f.rot += f.vRot * realDt;
        }
        if (f.pulseScale && f.pulseScale > 1.0) {
          f.pulseScale = Math.max(1.0, f.pulseScale - 2.4 * realDt);
        }
        continue;
      }

      f.x += f.vx * simDt;
      if (this.tuning.useVerletIntegration) {
        f.y += f.vy * simDt + 0.5 * gravity * simDt * simDt;
      } else {
        f.y += f.vy * simDt;
      }
      f.vy += gravity * simDt;
      f.rot += f.vRot * simDt;

      // Despawn when fallen past bottom
      if (f.y > this.H + 115 && f.vy > 0) {
        if (!f.sliced && !f.isBomb && this.state === 'playing' && this.pendingGameOverTimer <= 0) {
          this.missStreak++;

          // Classic 3-Strike Miss System (Kids Mode protected!)
          if (this.mode === 'classic' && !this.kidsMode) {
            this.lives = Math.max(0, this.lives - 1);
            this.combo = 0;
            this.missMarkers.push({
              x: Math.max(46, Math.min(this.W - 46, f.x)),
              life: 0,
              maxLife: 1.4,
            });
            soundEngine.playMissLife();
            this.addCameraTrauma(0.32, Math.PI / 2);
            this.broadcastStats();

            if (this.lives <= 0) {
              const dict = TRANSLATIONS[this.lang] || TRANSLATIONS.en;
              this.pops.push({
                x: this.W * 0.5,
                y: this.H * 0.45,
                vy: -1.4,
                text: dict.livesMissed,
                color: '#ef4444',
                alpha: 1,
                scale: 1.5,
                isStamp: true,
              });
              this.pendingGameOverTimer = 0.45;
            }
          }
        }
        this.fruits.splice(i, 1);
      }
    }

    // Sliced halves physics
    for (let i = this.halves.length - 1; i >= 0; i--) {
      const h = this.halves[i];
      h.x += h.vx * simDt;
      if (this.tuning.useVerletIntegration) {
        h.y += h.vy * simDt + 0.5 * gravity * 1.08 * simDt * simDt;
      } else {
        h.y += h.vy * simDt;
      }
      h.vy += gravity * 1.08 * simDt;
      h.rot += h.vRot * simDt;
      h.life += realDt;

      if (h.life >= h.maxLife || h.y > this.H + 160) {
        this.halves.splice(i, 1);
      }
    }

    // Particles physics
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      if (p.drag) {
        const dragStep = Math.pow(p.drag, realDt * 60);
        p.vx *= dragStep;
        p.vy *= dragStep;
      }
      p.x += p.vx * simDt;
      p.y += p.vy * simDt;
      const gScale = p.gravityScale !== undefined ? p.gravityScale : 0.4;
      p.vy += gravity * gScale * simDt;
      if (p.vRot) {
        p.rot = (p.rot || 0) + p.vRot * realDt;
      }
      p.alpha -= p.decay * realDt;

      if (p.alpha <= 0) {
        this.particles.splice(i, 1);
      }
    }

    // Slash flashes decay
    for (let i = this.slashFlashes.length - 1; i >= 0; i--) {
      const sf = this.slashFlashes[i];
      sf.life += realDt;
      if (sf.life >= sf.maxLife) {
        this.slashFlashes.splice(i, 1);
      }
    }

    // Miss markers decay
    for (let i = this.missMarkers.length - 1; i >= 0; i--) {
      const mm = this.missMarkers[i];
      mm.life += realDt;
      if (mm.life >= mm.maxLife) {
        this.missMarkers.splice(i, 1);
      }
    }

    // Wall splats slow drip & decay
    for (let i = this.wallSplats.length - 1; i >= 0; i--) {
      const s = this.wallSplats[i];
      s.dripY += 9 * realDt;
      s.alpha -= s.decay * realDt;
      if (s.alpha <= 0) {
        this.wallSplats.splice(i, 1);
      }
    }

    // Pops physics
    for (let i = this.pops.length - 1; i >= 0; i--) {
      const pop = this.pops[i];
      pop.y += pop.vy * 42 * realDt;
      pop.alpha -= (pop.isStamp ? 0.65 : 0.85) * realDt;
      pop.scale = Math.max(0.85, pop.scale - 0.18 * realDt);
      if (pop.alpha <= 0) {
        this.pops.splice(i, 1);
      }
    }

    // Combo banners physics
    for (let i = this.comboBanners.length - 1; i >= 0; i--) {
      const b = this.comboBanners[i];
      b.t += realDt;
      if (b.t > 1.35) {
        b.alpha -= 1.8 * realDt;
        if (b.alpha <= 0) {
          this.comboBanners.splice(i, 1);
        }
      }
    }

    // Blade trails decay
    this.blades.forEach((blade) => {
      blade.trail = blade.trail.filter((pt) => now - pt.t < TRAIL_MS);
    });

    this.updateCameraTrauma(realDt);

    if (this.screenShake.timer > 0) {
      this.screenShake.timer -= realDt * 1000;
      const progress = Math.max(0, this.screenShake.timer / this.screenShake.duration);
      const currentAmp = this.screenShake.intensity * progress;
      this.screenShake.x = (Math.random() - 0.5) * currentAmp * 2;
      this.screenShake.y = (Math.random() - 0.5) * currentAmp * 2;
    } else {
      this.screenShake.x = 0;
      this.screenShake.y = 0;
    }

    if (this.bombFlashTimer > 0) {
      this.bombFlashTimer = Math.max(0, this.bombFlashTimer - realDt * 1000);
    }
  }

  public triggerHitstop(frames: number) {
    const scaled = frames * this.tuning.hitstopScale;
    if (this.tuning.useTimeBasedHitstop) {
      this.hitstopTimer = Math.max(this.hitstopTimer, scaled / 60);
    } else {
      this.hitstopFrames = Math.max(this.hitstopFrames, Math.round(scaled));
    }
  }

  public addCameraTrauma(amount: number, angle?: number) {
    this.cameraTrauma = Math.min(1.0, this.cameraTrauma + amount);
    if (angle !== undefined) {
      this.cameraDir.x += Math.cos(angle) * amount;
      this.cameraDir.y += Math.sin(angle) * amount;
    }
  }

  private updateCameraTrauma(dt: number) {
    if (this.cameraTrauma <= 0.001) {
      this.cameraTrauma = 0;
      this.cameraOffset.x = 0;
      this.cameraOffset.y = 0;
      this.cameraOffset.rotation = 0;
      this.cameraDir.x = 0;
      this.cameraDir.y = 0;
      return;
    }

    const power = Math.pow(this.cameraTrauma, 2.2);
    const maxOffset = 20;
    const maxAngle = 0.04;
    const t = performance.now() * 0.035;

    const noiseX = Math.sin(t * 1.6) + (Math.random() - 0.5) * 0.5;
    const noiseY = Math.cos(t * 1.8) + (Math.random() - 0.5) * 0.5;

    this.cameraOffset.x = (noiseX * 0.65 + this.cameraDir.x * 0.35) * maxOffset * power;
    this.cameraOffset.y = (noiseY * 0.65 + this.cameraDir.y * 0.35) * maxOffset * power;
    this.cameraOffset.rotation = Math.sin(t * 1.1) * maxAngle * power;

    this.cameraTrauma = Math.max(0, this.cameraTrauma - dt * 2.8);
    this.cameraDir.x *= Math.max(0, 1 - dt * 4.5);
    this.cameraDir.y *= Math.max(0, 1 - dt * 4.5);
  }

  private triggerHaptics(pattern: number | number[]) {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(pattern);
      } catch {
        // ignore
      }
    }
  }

  private render() {
    const ctx = this.ctx;
    ctx.save();

    const totalShakeX = this.screenShake.x + this.cameraOffset.x;
    const totalShakeY = this.screenShake.y + this.cameraOffset.y + this.tuning.cameraOffsetY;
    ctx.translate(this.W / 2 + totalShakeX, this.H / 2 + totalShakeY);
    if (this.tuning.cameraZoom !== 1) {
      ctx.scale(this.tuning.cameraZoom, this.tuning.cameraZoom);
    }
    ctx.rotate(this.cameraOffset.rotation);
    ctx.translate(-this.W / 2, -this.H / 2);

    // 1. Pre-baked Warm Hand-Crafted Japanese Wooden Dojo Wall
    this.drawBackground(ctx);

    // 1b. Subtle ambient dust motes & occasional floating dojo sakura petals
    this.drawAmbientMotes(ctx);

    // 2. Directional wall juice stains
    this.drawWallSplats(ctx);

    // 3. Stage atmospheric overlays (Fever / Freeze / Frenzy)
    this.drawStageAtmosphere(ctx);

    // 4. Slice-to-Start Rotating Dojo Fruit Rings (in Menu)
    if (this.state === 'menu') {
      this.drawMenuRings(ctx);
    }

    // 5. Anatomical sliced fruit halves
    this.drawHalves(ctx);

    // 6. Whole fruits, Giant Boss & bombs/balloons
    this.drawFruits(ctx);

    // 7. Flying juice droplets, seeds, petals & sparks
    this.drawParticles(ctx);

    // 8. Instantaneous Slash Light Flashes & Crit Starbursts
    this.drawSlashFlashes(ctx);

    // 9. Catmull-Rom Streamlined Blade Ribbons
    this.drawBladeTrails(ctx);

    // 10. Classic Mode bottom red X Miss Markers
    this.drawMissMarkers(ctx);

    // 11. Dojo Ink Stamp Popups & Combo Banners
    this.drawPopsAndBanners(ctx);

    // 12. Bomb explosion flash
    if (this.bombFlashTimer > 0) {
      const flashRatio = Math.min(1, this.bombFlashTimer / 460);
      ctx.fillStyle = `rgba(255, 245, 235, ${flashRatio * 0.42})`;
      ctx.fillRect(0, 0, this.W, this.H);
      ctx.fillStyle = `rgba(220, 38, 38, ${flashRatio * 0.36})`;
      ctx.fillRect(0, 0, this.W, this.H);
    }

    if (import.meta.env.DEV && this.debugOverlayEnabled) {
      this.drawDebugOverlay(ctx);
    }

    ctx.restore();
  }

  private drawDebugOverlay(ctx: CanvasRenderingContext2D) {
    if (!import.meta.env.DEV) return;
    ctx.save();
    const gravity = this.H * this.tuning.gravityFactor;
    const marginX = Math.round(this.W * 0.08);
    const marginTop = 88;
    const marginBottom = Math.max(40, Math.round(this.H * 0.06));

    // Safe playable area & camera frustum guide
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.7)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(marginX, marginTop, this.W - marginX * 2, this.H - marginTop - marginBottom);
    ctx.setLineDash([]);

    // Fruit projected bounds, collision geometry & estimated parabolic trajectory
    const tol = this.kidsMode ? Math.max(1.45, this.tuning.collisionTolerance) : this.tuning.collisionTolerance;
    for (const f of this.fruits) {
      if (f.sliced) continue;
      const r = f.r * f.scale;
      const effR = r * tol;

      // Projected screen-space bounding box
      ctx.strokeStyle = f.isBomb ? 'rgba(239, 68, 68, 0.85)' : 'rgba(74, 222, 128, 0.85)';
      ctx.lineWidth = 1;
      ctx.strokeRect(f.x - r, f.y - r, r * 2, r * 2);

      // Collision circle
      ctx.strokeStyle = f.isBomb ? 'rgba(248, 113, 113, 0.9)' : 'rgba(250, 204, 21, 0.9)';
      ctx.beginPath();
      ctx.arc(f.x, f.y, effR, 0, Math.PI * 2);
      ctx.stroke();

      // Estimated remaining parabolic trajectory
      if (!f.isGiant) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(f.x, f.y);
        for (let step = 1; step <= 18; step++) {
          const t = step * 0.06;
          const px = f.x + f.vx * t;
          const py = f.y + f.vy * t + 0.5 * gravity * t * t;
          ctx.lineTo(px, py);
          if (py > this.H + 80) break;
        }
        ctx.stroke();
      }
    }

    // Screen-space input cursor (raw vs filtered blade)
    if (this.rawPointer.active) {
      const b = this.blades[0];
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(this.rawPointer.x, this.rawPointer.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(this.rawPointer.x, this.rawPointer.y, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(b.x, b.y, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Telemetry strip
    ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
    ctx.fillRect(10, this.H - 28, 490, 20);
    ctx.fillStyle = '#67e8f9';
    ctx.font = '11px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const lag = this.rawPointer.active
      ? Math.hypot(this.rawPointer.x - this.blades[0].x, this.rawPointer.y - this.blades[0].y).toFixed(1)
      : '0.0';
    ctx.fillText(
      `DBG F:${this.fruits.length} H:${this.halves.length} P:${this.particles.length} | upd:${this.lastUpdateMs.toFixed(2)}ms rnd:${this.lastRenderMs.toFixed(2)}ms | ptrLag:${lag}px`,
      16,
      this.H - 18
    );
    ctx.restore();
  }

  private drawBackground(ctx: CanvasRenderingContext2D) {
    if (this.dojoBackdrop) {
      ctx.drawImage(this.dojoBackdrop, 0, 0, this.W, this.H);
    } else {
      ctx.fillStyle = '#26170f';
      ctx.fillRect(0, 0, this.W, this.H);
    }
  }

  private drawAmbientMotes(ctx: CanvasRenderingContext2D) {
    for (const m of this.ambientMotes) {
      ctx.save();
      ctx.globalAlpha = m.alpha;
      if (m.isPetal) {
        ctx.translate(m.x, m.y);
        ctx.rotate(m.phase * 0.9);
        ctx.fillStyle = '#fbcfe8';
        ctx.beginPath();
        ctx.ellipse(0, 0, m.size, m.size * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#fde68a';
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawStageAtmosphere(ctx: CanvasRenderingContext2D) {
    const now = performance.now();

    // Warm golden Fever rim glow on high combo or Blitz
    if (this.combo >= 4 || this.blitzLevel >= 2) {
      const pulse = 0.5 + 0.5 * Math.sin(now * 0.008);
      const glowGrad = ctx.createRadialGradient(
        this.W / 2, this.H / 2, Math.min(this.W, this.H) * 0.36,
        this.W / 2, this.H / 2, Math.max(this.W, this.H) * 0.72
      );
      glowGrad.addColorStop(0, 'rgba(0,0,0,0)');
      glowGrad.addColorStop(0.82, 'rgba(251, 191, 36, 0.04)');
      glowGrad.addColorStop(1, `rgba(245, 158, 11, ${0.15 + pulse * 0.14})`);
      ctx.fillStyle = glowGrad;
      ctx.fillRect(0, 0, this.W, this.H);
    }

    // Crisp translucent frost-crystal vignette during Blizzard Slow-Mo
    if (this.freezeTimer > 0) {
      const fAlpha = Math.min(1, this.freezeTimer * 0.7);
      const frost = ctx.createRadialGradient(
        this.W / 2, this.H / 2, Math.min(this.W, this.H) * 0.32,
        this.W / 2, this.H / 2, Math.max(this.W, this.H) * 0.72
      );
      frost.addColorStop(0, 'rgba(56, 189, 248, 0.03)');
      frost.addColorStop(0.75, `rgba(56, 189, 248, ${0.12 * fAlpha})`);
      frost.addColorStop(1, `rgba(186, 230, 253, ${0.32 * fAlpha})`);
      ctx.fillStyle = frost;
      ctx.fillRect(0, 0, this.W, this.H);
    }

    // Warm speedlines on left/right edges during Frenzy Storm
    if (this.frenzyTimer > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.28)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        const y = ((now * 0.25 + i * 130) % (this.H + 80)) - 40;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(28 + (i % 3) * 14, y - 10);
        ctx.moveTo(this.W, y);
        ctx.lineTo(this.W - (28 + (i % 3) * 14), y - 10);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private drawMenuRings(ctx: CanvasRenderingContext2D) {
    const now = performance.now();
    const dict = TRANSLATIONS[this.lang] || TRANSLATIONS.en;

    const labels: Record<GameMode, string> = {
      classic: dict.modeClassicShort,
      zen: dict.modeZenShort,
      frenzy: dict.modeFrenzyShort,
      practice: dict.modePractice,
    };

    for (const ring of this.menuRings) {
      if (ring.sliced) continue;
      const bobY = ring.y + Math.sin(now * 0.0024 + ring.bobPhase) * 7;

      ctx.save();
      ctx.translate(ring.x, bobY);

      // Soft warm dojo halo behind ring
      const halo = ctx.createRadialGradient(0, 0, ring.r * 0.55, 0, 0, ring.r * 1.55);
      halo.addColorStop(0, hexToRgba(ring.ringColor, 0.24));
      halo.addColorStop(0.7, hexToRgba(ring.ringColor, 0.07));
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, ring.r * 1.55, 0, Math.PI * 2);
      ctx.fill();

      // Rotating outer calligraphy dojo ring
      ctx.save();
      ctx.rotate(ring.ringRot);
      ctx.strokeStyle = hexToRgba(ring.ringColor, 0.85);
      ctx.lineWidth = 4.5;
      ctx.setLineDash([ring.r * 0.9, ring.r * 0.25, ring.r * 0.55, ring.r * 0.22]);
      ctx.beginPath();
      ctx.arc(0, 0, ring.r * 1.18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Inner crisp hairline ring
      ctx.strokeStyle = 'rgba(255, 245, 225, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, ring.r * 1.04, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Hand-painted rotating fruit in center (use jewel-like kiwi cross-section for Zen ring contrast)
      const sprite =
        ring.fruitId === 'kiwi'
          ? this.fruitCrossSprites.get('kiwi') || this.fruitSprites.get(ring.fruitId)
          : this.fruitSprites.get(ring.fruitId);
      if (sprite) {
        ctx.save();
        ctx.rotate(ring.fruitRot);
        const size = ring.r * 1.78;
        ctx.shadowColor = 'rgba(0,0,0,0.45)';
        ctx.shadowBlur = 16;
        ctx.shadowOffsetY = 8;
        ctx.drawImage(sprite, -size / 2, -size / 2, size, size);
        ctx.restore();
      }

      // Clean carved-wood label plate below ring
      const label = labels[ring.mode] || ring.mode.toUpperCase();
      ctx.font = '800 13px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      const textW = ctx.measureText(label).width;
      const plateW = Math.max(96, textW + 24);
      const plateH = 26;
      const py = ring.r * 1.38;

      ctx.fillStyle = 'rgba(22, 13, 8, 0.86)';
      ctx.strokeStyle = hexToRgba(ring.ringColor, 0.65);
      ctx.lineWidth = 1.4;
      drawRoundedRectPath(ctx, -plateW / 2, py - plateH / 2, plateW, plateH, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fef3c7';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, py + 0.5);

      ctx.restore();
    }
  }

  private drawWallSplats(ctx: CanvasRenderingContext2D) {
    for (const splat of this.wallSplats) {
      ctx.save();
      ctx.translate(splat.x, splat.y + splat.dripY);
      ctx.rotate(splat.angle);
      ctx.globalAlpha = Math.max(0, splat.alpha * 0.55);
      ctx.fillStyle = splat.color;

      // Elongated main splatter body
      ctx.save();
      ctx.scale(splat.stretch, 0.72);
      ctx.beginPath();
      ctx.arc(0, 0, splat.r * 0.52, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Secondary spray droplets along slash line
      for (const droplet of splat.splatters) {
        ctx.beginPath();
        ctx.arc(droplet.ox, droplet.oy, droplet.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawFruits(ctx: CanvasRenderingContext2D) {
    const now = performance.now();

    for (const fruit of this.fruits) {
      if (fruit.sliced) continue;

      ctx.save();
      ctx.translate(fruit.x, fruit.y);

      if (fruit.isGiant && this.giantBossSprite) {
        const pulse = (fruit.pulseScale || 1.0) * (1 + Math.sin(now * 0.014) * 0.04);
        const timer = fruit.giantTimer ?? 2.8;
        const maxTimer = fruit.giantMaxTimer ?? 2.8;
        const progress = Math.max(0, Math.min(1, timer / maxTimer));

        // Radiant royal halo
        const aura = ctx.createRadialGradient(0, 0, fruit.r * 0.4, 0, 0, fruit.r * 1.65);
        aura.addColorStop(0, 'rgba(253, 224, 71, 0.42)');
        aura.addColorStop(0.6, 'rgba(239, 68, 68, 0.18)');
        aura.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(0, 0, fruit.r * 1.65, 0, Math.PI * 2);
        ctx.fill();

        // Circular countdown ring
        ctx.strokeStyle = 'rgba(255,255,255,0.2)';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(0, 0, fruit.r * 1.24, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = progress > 0.3 ? '#fde047' : '#ef4444';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, fruit.r * 1.24, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
        ctx.stroke();

        ctx.save();
        ctx.rotate(fruit.rot);
        ctx.scale(pulse, pulse);
        const size = fruit.r * 2.25;
        ctx.drawImage(this.giantBossSprite, -size / 2, -size / 2, size, size);
        ctx.restore();

        // Bold hit counter above Giant Boss
        if ((fruit.giantHits || 0) > 0) {
          ctx.font = '900 28px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.strokeStyle = 'rgba(0,0,0,0.85)';
          ctx.lineWidth = 5;
          const hitText = `×${fruit.giantHits} HITS!`;
          ctx.strokeText(hitText, 0, -fruit.r * 1.48);
          ctx.fillStyle = '#fde047';
          ctx.fillText(hitText, 0, -fruit.r * 1.48);
        }

        ctx.restore();
        continue;
      }

      // Squash & stretch deformation
      const speed = Math.hypot(fruit.vx, fruit.vy);
      const isApex = Math.abs(fruit.vy) < 65;
      let sx = 1.0;
      let sy = 1.0;
      if (isApex) {
        sx = 1.06;
        sy = 0.95;
      } else {
        const factor = Math.min(0.18, (speed / 780) * 0.18);
        sy = 1.0 + factor;
        sx = 1.0 - factor * 0.45;
      }

      // Special fruit subtle aura
      if (fruit.isSpecial && !fruit.isBomb) {
        const auraColor =
          fruit.specialType === 'freeze'
            ? 'rgba(56, 189, 248, 0.35)'
            : fruit.specialType === 'frenzy'
              ? 'rgba(249, 115, 22, 0.35)'
              : 'rgba(250, 204, 21, 0.4)';
        const aura = ctx.createRadialGradient(0, 0, fruit.r * 0.4, 0, 0, fruit.r * 1.4);
        aura.addColorStop(0, auraColor);
        aura.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(0, 0, fruit.r * 1.4, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.rotate(fruit.rot);
      ctx.scale(sx, sy);

      const sprite = fruit.isBomb
        ? this.kidsMode
          ? this.balloonSprite
          : this.bombSprite
        : this.fruitSprites.get(fruit.def.id);

      if (sprite) {
        const size = fruit.r * 2.25 * fruit.scale;
        ctx.drawImage(sprite, -size / 2, -size / 2, size, size);
      }

      ctx.restore();
    }
  }

  private drawHalves(ctx: CanvasRenderingContext2D) {
    for (const half of this.halves) {
      ctx.save();
      ctx.translate(half.x, half.y);
      ctx.rotate(half.rot);

      // Clip exact half along sliceAngle
      ctx.beginPath();
      ctx.rotate(half.sliceAngle);
      if (half.side === 1) {
        ctx.rect(-half.r * 1.6, 0, half.r * 3.2, half.r * 2.1);
      } else {
        ctx.rect(-half.r * 1.6, -half.r * 2.1, half.r * 3.2, half.r * 2.1);
      }
      ctx.clip();
      ctx.rotate(-half.sliceAngle);

      // Draw authentic hand-painted anatomical cross-section!
      const crossSprite = half.isGiant
        ? this.giantBossSprite
        : this.fruitCrossSprites.get(half.def.id) || this.fruitSprites.get(half.def.id);

      if (crossSprite) {
        const size = half.r * 2.22;
        ctx.drawImage(crossSprite, -size / 2, -size / 2, size, size);
      }

      // Crisp specular highlight rim flush inside the freshly cut flesh
      ctx.rotate(half.sliceAngle);
      const rimHalf = half.r * 0.76;
      const rimGrad = ctx.createLinearGradient(-rimHalf, 0, rimHalf, 0);
      rimGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
      rimGrad.addColorStop(0.2, 'rgba(255, 255, 255, 0.55)');
      rimGrad.addColorStop(0.8, 'rgba(255, 255, 255, 0.55)');
      rimGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.strokeStyle = rimGrad;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-rimHalf, half.side * 1.4);
      ctx.lineTo(rimHalf, half.side * 1.4);
      ctx.stroke();

      ctx.restore();
    }
  }

  private drawSlashFlashes(ctx: CanvasRenderingContext2D) {
    for (const sf of this.slashFlashes) {
      const k = Math.max(0, 1 - sf.life / sf.maxLife);
      ctx.save();
      ctx.translate(sf.x, sf.y);
      ctx.rotate(sf.angle);
      ctx.globalAlpha = k;

      // Primary razor flash blade
      const halfL = sf.length * (0.55 + (1 - k) * 0.25);
      const halfW = (sf.isCrit ? 11 : 6.5) * k;

      ctx.shadowColor = sf.color;
      ctx.shadowBlur = sf.isCrit ? 22 : 12;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(-halfL, 0);
      ctx.quadraticCurveTo(0, -halfW, halfL, 0);
      ctx.quadraticCurveTo(0, halfW, -halfL, 0);
      ctx.closePath();
      ctx.fill();

      // Critical Hit blue-gold cross starburst!
      if (sf.isCrit) {
        ctx.rotate(Math.PI / 2);
        const crossL = halfL * 0.65;
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.moveTo(-crossL, 0);
        ctx.quadraticCurveTo(0, -halfW * 0.75, crossL, 0);
        ctx.quadraticCurveTo(0, halfW * 0.75, -crossL, 0);
        ctx.closePath();
        ctx.fill();
      }

      ctx.restore();
    }
  }

  private drawMissMarkers(ctx: CanvasRenderingContext2D) {
    for (const mm of this.missMarkers) {
      const k = Math.max(0, 1 - mm.life / mm.maxLife);
      const bounce = Math.sin(Math.min(1, mm.life * 6) * Math.PI) * 14;
      ctx.save();
      ctx.translate(mm.x, this.H - 44 - bounce);
      ctx.globalAlpha = k;
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.shadowColor = 'rgba(239, 68, 68, 0.8)';
      ctx.shadowBlur = 12;
      const s = 14;
      ctx.beginPath();
      ctx.moveTo(-s, -s);
      ctx.lineTo(s, s);
      ctx.moveTo(s, -s);
      ctx.lineTo(-s, s);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawParticles(ctx: CanvasRenderingContext2D) {
    if (this.particles.length === 0) return;
    ctx.save();
    ctx.shadowBlur = 0;

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const alpha = p.alpha <= 0 ? 0 : p.alpha >= 1 ? 1 : p.alpha;
      if (alpha <= 0.01) continue;

      if (!p.type || p.type === 'drop') {
        // Fast path: juice droplets require zero matrix push/pop or blur
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.type === 'flame') {
        // Zero-blur luminous ember: soft outer halo + bright core
        const r = Math.max(1, p.size * (0.45 + alpha * 0.65));
        ctx.fillStyle = p.color;
        ctx.globalAlpha = alpha * 0.28;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r * 1.9, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.type === 'spark') {
        // Zero-blur high-velocity spark streak: glow under-stroke + crisp core
        const spd = Math.hypot(p.vx, p.vy);
        const len = Math.min(16, Math.max(4, spd * 0.045));
        const inv = spd > 0.001 ? 1 / spd : 0;
        const tx = p.x - p.vx * inv * len;
        const ty = p.y - p.vy * inv * len;
        const lw = Math.max(1.2, p.size * 0.7);
        ctx.strokeStyle = p.color;
        ctx.lineCap = 'round';

        ctx.globalAlpha = alpha * 0.3;
        ctx.lineWidth = lw * 2.4;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(tx, ty);
        ctx.stroke();

        ctx.globalAlpha = alpha;
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(tx, ty);
        ctx.stroke();
      } else if (p.type === 'star') {
        // Zero-blur glowing star: soft circular aura + crisp rotated 4-point star
        ctx.fillStyle = p.color;
        ctx.globalAlpha = alpha * 0.26;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 1.85, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot || 0);
        const rOuter = p.size * 1.45;
        const rInner = p.size * 0.32;
        ctx.beginPath();
        for (let k = 0; k < 8; k++) {
          const r = k % 2 === 0 ? rOuter : rInner;
          const a = (k * Math.PI) / 4;
          const sx = Math.cos(a) * r;
          const sy = Math.sin(a) * r;
          if (k === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else if (p.type === 'seed') {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot || 0);
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * 1.15, p.size * 0.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (p.type === 'petal') {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot || 0);
        const s = p.size;
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.quadraticCurveTo(s * 0.95, -s * 0.25, 0, s);
        ctx.quadraticCurveTo(-s * 0.95, -s * 0.25, 0, -s);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    ctx.restore();
  }

  private drawBladeTrails(ctx: CanvasRenderingContext2D) {
    const now = this.clockMs();
    const skin = this.activeBladeSkin;

    this.blades.forEach((blade) => {
      if (blade.trail.length < 2) return;

      const smoothPts = subdivideTrailCatmullRom(blade.trail);
      if (smoothPts.length < 2) return;

      const tail = smoothPts[0];
      const tip = smoothPts[smoothPts.length - 1];
      const prevTip = smoothPts[smoothPts.length - 2];
      const tipAngle = Math.atan2(tip.y - prevTip.y, tip.x - prevTip.x);
      const peakSpeed = smoothPts.reduce((acc, pt) => Math.max(acc, pt.speed), 0);

      ctx.save();

      if (peakSpeed > 420) {
        const wakeAlpha = Math.min(0.42, ((peakSpeed - 420) / 1200) * 0.42);
        const wakeGrad = ctx.createLinearGradient(tail.x, tail.y, tip.x, tip.y);
        wakeGrad.addColorStop(0, hexToRgba(skin.secondaryColor, 0));
        wakeGrad.addColorStop(0.55, hexToRgba(skin.secondaryColor, wakeAlpha));
        wakeGrad.addColorStop(1, hexToRgba(skin.color, wakeAlpha * 1.15));
        ctx.fillStyle = wakeGrad;
        fillTaperedRibbon(ctx, smoothPts, now, 3.2, 9.5);
        fillTaperedRibbon(ctx, smoothPts, now, 2.4, -8.5);
      }

      const outerGrad = ctx.createLinearGradient(tail.x, tail.y, tip.x, tip.y);
      outerGrad.addColorStop(0, hexToRgba(skin.secondaryColor, 0));
      outerGrad.addColorStop(0.32, hexToRgba(skin.secondaryColor, 0.55));
      outerGrad.addColorStop(0.75, hexToRgba(skin.color, 0.94));
      outerGrad.addColorStop(1, '#ffffff');

      ctx.shadowColor = skin.glowColor;
      ctx.shadowBlur = 18;
      ctx.fillStyle = outerGrad;
      fillTaperedRibbon(ctx, smoothPts, now, 11.5, 0);

      const coreGrad = ctx.createLinearGradient(tail.x, tail.y, tip.x, tip.y);
      coreGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
      coreGrad.addColorStop(0.4, 'rgba(255, 255, 255, 0.55)');
      coreGrad.addColorStop(0.85, 'rgba(255, 255, 255, 0.96)');
      coreGrad.addColorStop(1, '#ffffff');

      ctx.shadowColor = '#ffffff';
      ctx.shadowBlur = 6;
      ctx.fillStyle = coreGrad;
      fillTaperedRibbon(ctx, smoothPts, now, 4.4, 0);

      if (skin.particleType === 'lightning' && peakSpeed > 320 && smoothPts.length >= 4) {
        ctx.save();
        ctx.strokeStyle = skin.sparkColors[0] || '#22d3ee';
        ctx.lineWidth = 1.8;
        ctx.shadowColor = '#22d3ee';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        const startIdx = Math.floor(smoothPts.length * 0.25);
        for (let i = startIdx; i < smoothPts.length; i += 2) {
          const pt = smoothPts[i];
          const prev = smoothPts[Math.max(0, i - 1)];
          const segAng = Math.atan2(pt.y - prev.y, pt.x - prev.x) + Math.PI / 2;
          const jitter = (Math.random() - 0.5) * 14 * (i / smoothPts.length);
          const lx = pt.x + Math.cos(segAng) * jitter;
          const ly = pt.y + Math.sin(segAng) * jitter;
          if (i === startIdx) ctx.moveTo(lx, ly);
          else ctx.lineTo(lx, ly);
        }
        ctx.stroke();
        ctx.restore();
      }

      const tipAge = Math.max(0, 1 - (now - tip.t) / TRAIL_MS);
      if (tipAge > 0.15) {
        const flareScale = (0.7 + Math.min(1.0, peakSpeed / 1400) * 0.85) * tipAge;
        ctx.save();
        ctx.translate(tip.x, tip.y);
        ctx.rotate(tipAngle);
        ctx.shadowColor = skin.color;
        ctx.shadowBlur = 14;
        ctx.fillStyle = '#ffffff';

        const lenFwd = 14 * flareScale;
        const lenBack = 7 * flareScale;
        const halfCross = 5.5 * flareScale;
        const waist = 1.6 * flareScale;
        ctx.beginPath();
        ctx.moveTo(lenFwd, 0);
        ctx.lineTo(waist, halfCross * 0.35);
        ctx.lineTo(0, halfCross);
        ctx.lineTo(-waist, halfCross * 0.35);
        ctx.lineTo(-lenBack, 0);
        ctx.lineTo(-waist, -halfCross * 0.35);
        ctx.lineTo(0, -halfCross);
        ctx.lineTo(waist, -halfCross * 0.35);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
    });
  }

  private drawPopsAndBanners(ctx: CanvasRenderingContext2D) {
    for (const pop of this.pops) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, pop.alpha));
      ctx.translate(pop.x, pop.y);
      ctx.scale(pop.scale, pop.scale);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      if (pop.isStamp) {
        ctx.font = '900 22px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
        ctx.strokeStyle = 'rgba(18, 10, 6, 0.92)';
        ctx.lineWidth = 5;
        ctx.strokeText(pop.text, 0, pop.subText ? -10 : 0);
        ctx.fillStyle = pop.color;
        ctx.shadowColor = pop.color;
        ctx.shadowBlur = 12;
        ctx.fillText(pop.text, 0, pop.subText ? -10 : 0);

        if (pop.subText) {
          ctx.shadowBlur = 0;
          ctx.font = '800 13px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
          ctx.strokeStyle = 'rgba(18, 10, 6, 0.92)';
          ctx.lineWidth = 3.5;
          ctx.strokeText(pop.subText, 0, 12);
          ctx.fillStyle = '#fef3c7';
          ctx.fillText(pop.subText, 0, 12);
        }
      } else {
        ctx.font = '800 22px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
        ctx.strokeStyle = 'rgba(18, 10, 6, 0.8)';
        ctx.lineWidth = 4;
        ctx.strokeText(pop.text, 0, 0);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, 0, 0);
      }

      ctx.restore();
    }

    for (const banner of this.comboBanners) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, banner.alpha));
      ctx.translate(this.W / 2, this.H * 0.28);
      ctx.scale(banner.scale, banner.scale);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      ctx.font = '900 34px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      ctx.strokeStyle = 'rgba(15, 8, 4, 0.9)';
      ctx.lineWidth = 6;
      ctx.strokeText(banner.text, 0, -10);

      ctx.fillStyle = banner.color;
      ctx.shadowColor = banner.color;
      ctx.shadowBlur = 18;
      ctx.fillText(banner.text, 0, -10);

      ctx.font = '700 16px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      ctx.fillStyle = '#fef3c7';
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(15, 8, 4, 0.85)';
      ctx.lineWidth = 3.5;
      ctx.strokeText(banner.subText, 0, 22);
      ctx.fillText(banner.subText, 0, 22);

      ctx.restore();
    }
  }

  destroy() {
    if (this.mainLoopId) cancelAnimationFrame(this.mainLoopId);
    if (this.detectAnimId) cancelAnimationFrame(this.detectAnimId);

    if (this.camStream) {
      this.camStream.getTracks().forEach((track) => track.stop());
      this.camStream = null;
    }

    if (this.videoEl) {
      this.videoEl.srcObject = null;
    }

    if (this.handLandmarker) {
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (this.handLandmarker as any).close?.();
      } catch {
        // ignore
      }
      this.handLandmarker = null;
    }

    soundEngine.stopDojoAmbient();

    if (typeof navigator !== 'undefined' && navigator.mediaDevices?.removeEventListener) {
      navigator.mediaDevices.removeEventListener('devicechange', this.onDeviceChangeHandler);
    }
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.onVisibilityChangeHandler);
    }
  }
}

function distToSegment(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
  const l2 = (x2 - x1) ** 2 + (y2 - y1) ** 2;
  if (l2 === 0) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * (x2 - x1)), py - (y1 + t * (y2 - y1)));
}

function subdivideTrailCatmullRom(raw: BladePoint[]): BladePoint[] {
  const pts: BladePoint[] = [raw[0]];
  for (let i = 1; i < raw.length; i++) {
    const prev = pts[pts.length - 1];
    const cur = raw[i];
    if (i === raw.length - 1 || Math.hypot(cur.x - prev.x, cur.y - prev.y) >= 2.0) {
      pts.push(cur);
    }
  }
  if (pts.length < 2) return pts;
  if (pts.length === 2) {
    const a = pts[0];
    const b = pts[1];
    const mid: BladePoint = {
      x: (a.x + b.x) * 0.5,
      y: (a.y + b.y) * 0.5,
      t: (a.t + b.t) * 0.5,
      speed: (a.speed + b.speed) * 0.5,
    };
    return [a, mid, b];
  }

  const out: BladePoint[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];

    const segLen = Math.hypot(p2.x - p1.x, p2.y - p1.y);
    const steps = Math.min(6, Math.max(2, Math.ceil(segLen / 14)));

    for (let s = 0; s < steps; s++) {
      const u = s / steps;
      const u2 = u * u;
      const u3 = u2 * u;

      const x =
        0.5 *
        (2 * p1.x +
          (-p0.x + p2.x) * u +
          (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * u2 +
          (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * u3);
      const y =
        0.5 *
        (2 * p1.y +
          (-p0.y + p2.y) * u +
          (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * u2 +
          (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * u3);

      out.push({
        x,
        y,
        t: p1.t + (p2.t - p1.t) * u,
        speed: p1.speed + (p2.speed - p1.speed) * u,
      });
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

function fillTaperedRibbon(
  ctx: CanvasRenderingContext2D,
  pts: BladePoint[],
  now: number,
  maxHalfWidth: number,
  offsetNormal: number
) {
  const n = pts.length;
  if (n < 2) return;

  const leftX: number[] = new Array(n);
  const leftY: number[] = new Array(n);
  const rightX: number[] = new Array(n);
  const rightY: number[] = new Array(n);

  let lastNx = 0;
  let lastNy = 1;

  for (let i = 0; i < n; i++) {
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(n - 1, i + 1)];
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const len = Math.hypot(dx, dy);

    let nx = lastNx;
    let ny = lastNy;
    if (len > 0.001) {
      nx = -dy / len;
      ny = dx / len;
      lastNx = nx;
      lastNy = ny;
    }

    const pt = pts[i];
    const u = i / (n - 1);
    const age = Math.max(0, Math.min(1, 1 - (now - pt.t) / TRAIL_MS));

    const tipTaper = u > 0.84 ? Math.sin(((1 - u) / 0.16) * (Math.PI / 2)) : 1.0;
    const speedFactor = 0.62 + Math.min(1.0, pt.speed / 1500) * 0.78;
    const hw = maxHalfWidth * Math.pow(age, 1.2) * Math.pow(u, 0.7) * tipTaper * speedFactor;

    const cx = pt.x + nx * offsetNormal * u;
    const cy = pt.y + ny * offsetNormal * u;
    leftX[i] = cx + nx * hw;
    leftY[i] = cy + ny * hw;
    rightX[i] = cx - nx * hw;
    rightY[i] = cy - ny * hw;
  }

  ctx.beginPath();
  ctx.moveTo(leftX[0], leftY[0]);
  for (let i = 1; i < n; i++) {
    ctx.lineTo(leftX[i], leftY[i]);
  }
  for (let i = n - 1; i >= 0; i--) {
    ctx.lineTo(rightX[i], rightY[i]);
  }
  ctx.closePath();
  ctx.fill();
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

