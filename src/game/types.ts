export type GameMode = 'classic' | 'zen' | 'frenzy' | 'practice';

export type InputMode = 'hand' | 'pointer';

export type CameraZoomMode = 'auto' | 'full' | 'low';

export type MasterGrade = 'S' | 'A' | 'B' | 'C';

export interface BladeSkin {
  id: string;
  name: string;
  nameEn: string;
  description: string;
  color: string;
  secondaryColor: string;
  glowColor: string;
  sparkColors: string[];
  particleType: 'sparks' | 'flames' | 'lightning' | 'petals' | 'stars';
  icon: string;
}

export interface FruitDefinition {
  id: string;
  name: string;
  emoji: string;
  color: string;
  flesh: string;
  rind: string;
  seeds: boolean;
  juice: string[];
  points: number;
  isSpecial?: boolean;
  specialType?: 'freeze' | 'frenzy' | 'golden';
}

export interface FruitEntity {
  id: number;
  def: FruitDefinition;
  isBomb: boolean;
  isSpecial: boolean;
  specialType?: 'freeze' | 'frenzy' | 'golden';
  isGiant?: boolean;
  giantHits?: number;
  giantTimer?: number;
  giantMaxTimer?: number;
  giantLastHitAt?: number;
  pulseScale?: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  r: number;
  scale: number;
  sliced: boolean;
  birth: number;
  fusing?: boolean;
}

export interface HalfEntity {
  def: FruitDefinition;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  r: number;
  sliceAngle: number;
  side: -1 | 1;
  life: number;
  maxLife: number;
  isGiant?: boolean;
}

export interface ParticleEntity {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  alpha: number;
  decay: number;
  type?: 'drop' | 'spark' | 'petal' | 'flame' | 'star' | 'seed';
  rot?: number;
  vRot?: number;
  gravityScale?: number;
  drag?: number;
}

export interface SlashFlashEntity {
  x: number;
  y: number;
  angle: number;
  length: number;
  color: string;
  isCrit: boolean;
  life: number;
  maxLife: number;
}

export interface MissMarkerEntity {
  x: number;
  life: number;
  maxLife: number;
}

export interface WallSplatEntity {
  x: number;
  y: number;
  r: number;
  color: string;
  alpha: number;
  decay: number;
  angle: number;
  stretch: number;
  dripY: number;
  splatters: { ox: number; oy: number; r: number }[];
}

export interface PopTextEntity {
  x: number;
  y: number;
  vy: number;
  text: string;
  subText?: string;
  color: string;
  alpha: number;
  scale: number;
  size?: number;
  isStamp?: boolean;
}

export interface ComboBannerEntity {
  text: string;
  subText: string;
  combo: number;
  color: string;
  alpha: number;
  scale: number;
  t: number;
}

export interface BladePoint {
  x: number;
  y: number;
  t: number;
  speed: number;
}

export interface GameStats {
  score: number;
  best: number;
  combo: number;
  maxCombo: number;
  fruitsSliced: number;
  bombsHit: number;
  specialSliced: number;
  clapsTriggered: number;
  kidsMode?: boolean;
  lives: number;
  maxLives: number;
  criticalHits: number;
  blitzCount: number;
  blitzLevel: number;
  bestSingleSlash: number;
  giantSlices: number;
  grade: MasterGrade;
  mode: GameMode;
}

export interface CameraDeviceOption {
  deviceId: string;
  label: string;
}
