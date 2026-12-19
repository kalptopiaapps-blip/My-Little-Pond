export type GamePhase = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

export type PowerUpType = 'shake' | 'net' | 'boost';

export type PondThemeId = 'morning' | 'sunset' | 'moonlit';

export interface FrogStageDef {
  id: number;
  name: string;
  shortLabel: string;
  subtitle: string;
  radius: number;
  score: number;
  dragonflies: number;
  primaryColor: string;
  secondaryColor: string;
  cheekColor: string;
  eyeColor: string;
  outlineColor: string;
  mass: number;
  dropWeight: number;
}

export interface PondBody {
  id: number;
  stage: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  angularVel: number;
  radius: number;
  mass: number;
  scale: number; // squash/stretch pop animation
  scaleVel: number;
  age: number;
  blinkTimer: number;
  isBlinking: boolean;
  wigglePhase: number;
  aboveLineTime: number;
  merging: boolean;
}

export interface RippleEffect {
  id: number;
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
  lineWidth: number;
}

export interface SplashParticle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
  kind: 'droplet' | 'petal' | 'spark';
}

export interface FloatingCallout {
  id: number;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  withDragonfly?: boolean;
  scale?: number;
}

export interface FlyingDragonfly {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  wingPhase: number;
  bobPhase: number;
  golden: boolean;
  value: number;
  size: number;
  caught: boolean;
  catchAnim: number;
  direction: 1 | -1;
}

export interface LilyPadProp {
  id: number;
  x: number;
  y: number;
  radius: number;
  rotation: number;
  swayPhase: number;
  swayAmount: number;
  notchAngle: number;
  hasLotus: boolean;
  lotusColor: string;
  lotusSize: number;
  tint: string;
  layer: 'back' | 'rim';
}

export interface PondThemeDef {
  id: PondThemeId;
  name: string;
  cost: number;
  backdropUrl: string;
  fallbackGradient: string;
  waterTop: string;
  waterBottom: string;
  rimOuter: string;
  rimInner: string;
  stoneHighlight: string;
  rippleColor: string;
  lineColor: string;
  surfaceBg: string;
  textPrimary: string;
  textMuted: string;
  borderColor: string;
  accentBg: string;
  accentText: string;
  isDark: boolean;
}

export interface PowerUpDef {
  id: PowerUpType;
  label: string;
  description: string;
  cost: number;
  targetRequired: boolean;
}

export interface SaveData {
  bestScore: number;
  dragonflies: number;
  totalDragonfliesEarned: number;
  totalMerges: number;
  discoveredStages: number[];
  unlockedThemes: PondThemeId[];
  activeTheme: PondThemeId;
  muted: boolean;
}

export interface GameSnapshot {
  score: number;
  bestScore: number;
  runDragonflies: number;
  totalDragonflies: number;
  currentStage: number;
  nextStage: number;
  highestStage: number;
  comboCount: number;
  activeTool: PowerUpType | null;
  overflowWarning: number; // 0 to 1
  dropReady: boolean;
  activeDragonflyCount: number;
  mergesThisRun: number;
  lotusBullfrogsMerged: number;
}
