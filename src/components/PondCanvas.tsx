import { useEffect, useRef } from 'react';
import { pondAudio } from '../game/audio';
import { drawFlyingDragonfly, drawFrogStage, drawLilyPad } from '../game/frogArt';
import { applyPondShake, createBody, stepPondPhysics } from '../game/physics';
import {
  BASIN_BOTTOM,
  BASIN_CORNER_RADIUS,
  BASIN_LEFT,
  BASIN_RIGHT,
  BASIN_TOP,
  createLilyPads,
  DANGER_LINE_Y,
  DROP_Y,
  FROG_STAGES,
  MAX_STAGE,
  pickRandomDropStage,
  POND_HEIGHT,
  POND_WIDTH,
} from '../game/stages';
import {
  FloatingCallout,
  FlyingDragonfly,
  GamePhase,
  GameSnapshot,
  LilyPadProp,
  PondBody,
  PondThemeDef,
  PowerUpType,
  RippleEffect,
  SplashParticle,
} from '../game/types';

export interface PondGameHandle {
  triggerShake: () => void;
  resetGame: () => void;
}

interface PondCanvasProps {
  phase: GamePhase;
  theme: PondThemeDef;
  activeTool: PowerUpType | null;
  onConsumeTool: (tool: PowerUpType) => void;
  onCancelTool: () => void;
  onSnapshot: (snapshot: GameSnapshot) => void;
  onEarnDragonflies: (amount: number, fromMerge?: boolean) => void;
  onDiscoverStage: (stage: number) => void;
  onGameOver: (finalScore: number, highestStage: number, runDragonflies: number, merges: number) => void;
  resetCounter: number;
  shakeCounter: number;
}

function traceBasinPath(ctx: CanvasRenderingContext2D) {
  const l = BASIN_LEFT;
  const r = BASIN_RIGHT;
  const t = BASIN_TOP;
  const b = BASIN_BOTTOM;
  const cr = BASIN_CORNER_RADIUS;

  ctx.beginPath();
  ctx.moveTo(l, t);
  ctx.lineTo(l, b - cr);
  ctx.quadraticCurveTo(l, b, l + cr, b);
  ctx.lineTo(r - cr, b);
  ctx.quadraticCurveTo(r, b, r, b - cr);
  ctx.lineTo(r, t);
}

export function PondCanvas({
  phase,
  theme,
  activeTool,
  onConsumeTool,
  onCancelTool,
  onSnapshot,
  onEarnDragonflies,
  onDiscoverStage,
  onGameOver,
  resetCounter,
  shakeCounter,
}: PondCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Mirror React props into refs so the animation loop stays crisp at 60fps
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const themeRef = useRef(theme);
  themeRef.current = theme;
  const activeToolRef = useRef(activeTool);
  activeToolRef.current = activeTool;

  const callbacksRef = useRef({
    onConsumeTool,
    onCancelTool,
    onSnapshot,
    onEarnDragonflies,
    onDiscoverStage,
    onGameOver,
  });
  callbacksRef.current = {
    onConsumeTool,
    onCancelTool,
    onSnapshot,
    onEarnDragonflies,
    onDiscoverStage,
    onGameOver,
  };

  // All mutable game state stored in a single ref
  const worldRef = useRef<{
    bodies: PondBody[];
    ripples: RippleEffect[];
    particles: SplashParticle[];
    callouts: FloatingCallout[];
    dragonflies: FlyingDragonfly[];
    lilyPads: LilyPadProp[];
    nextId: { current: number };
    aimX: number;
    hoverBodyId: number | null;
    currentStage: number;
    nextStage: number;
    dropCooldown: number;
    score: number;
    bestScore: number;
    runDragonflies: number;
    highestStage: number;
    mergesThisRun: number;
    lotusBullfrogsMerged: number;
    combo: { count: number; timer: number };
    overflowWarning: number;
    time: number;
    dragonflySpawnTimer: number;
    ambientRippleTimer: number;
    shakeTimer: number;
    lastSnapshotAt: number;
    keysHeld: { left: boolean; right: boolean };
  }>({
    bodies: [],
    ripples: [],
    particles: [],
    callouts: [],
    dragonflies: [],
    lilyPads: createLilyPads(theme.id),
    nextId: { current: 1 },
    aimX: POND_WIDTH / 2,
    hoverBodyId: null,
    currentStage: pickRandomDropStage(2),
    nextStage: pickRandomDropStage(2),
    dropCooldown: 0,
    score: 0,
    bestScore: 0,
    runDragonflies: 0,
    highestStage: 1,
    mergesThisRun: 0,
    lotusBullfrogsMerged: 0,
    combo: { count: 0, timer: 0 },
    overflowWarning: 0,
    time: 0,
    dragonflySpawnTimer: 4.5,
    ambientRippleTimer: 1.6,
    shakeTimer: 0,
    lastSnapshotAt: 0,
    keysHeld: { left: false, right: false },
  });

  // Update lily pad palettes cleanly when switching pond themes
  useEffect(() => {
    worldRef.current.lilyPads = createLilyPads(theme.id);
  }, [theme.id]);

  // Spawn helper functions inside effect-accessible scope via refs
  const spawnRipple = (x: number, y: number, maxRadius: number, color?: string, lineWidth = 2) => {
    const w = worldRef.current;
    w.ripples.push({
      id: w.nextId.current++,
      x,
      y,
      radius: 8,
      maxRadius,
      alpha: 0.72,
      color: color ?? themeRef.current.rippleColor,
      lineWidth,
    });
  };

  const spawnSplashBurst = (
    x: number,
    y: number,
    count: number,
    color: string,
    kind: 'droplet' | 'petal' | 'spark' = 'droplet',
    speedMult = 1
  ) => {
    const w = worldRef.current;
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = (55 + Math.random() * 115) * speedMult;
      const maxLife = 0.45 + Math.random() * 0.35;
      w.particles.push({
        id: w.nextId.current++,
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - (kind === 'droplet' ? 40 : 22),
        size: kind === 'petal' ? 4.5 + Math.random() * 3.5 : 2.6 + Math.random() * 2.8,
        alpha: 1,
        life: 0,
        maxLife,
        color,
        kind,
      });
    }
  };

  const spawnCallout = (
    x: number,
    y: number,
    text: string,
    color: string,
    withDragonfly = false,
    scale = 1
  ) => {
    const w = worldRef.current;
    w.callouts.push({
      id: w.nextId.current++,
      x,
      y,
      vy: -42,
      text,
      color,
      life: 0,
      maxLife: 0.95,
      withDragonfly,
      scale,
    });
  };

  const emitSnapshot = () => {
    const w = worldRef.current;
    callbacksRef.current.onSnapshot({
      score: w.score,
      bestScore: w.bestScore,
      runDragonflies: w.runDragonflies,
      totalDragonflies: 0,
      currentStage: w.currentStage,
      nextStage: w.nextStage,
      highestStage: w.highestStage,
      comboCount: w.combo.count,
      activeTool: activeToolRef.current,
      overflowWarning: w.overflowWarning,
      dropReady: w.dropCooldown <= 0,
      activeDragonflyCount: w.dragonflies.filter((d) => !d.caught).length,
      mergesThisRun: w.mergesThisRun,
      lotusBullfrogsMerged: w.lotusBullfrogsMerged,
    });
  };

  // Reset game cleanly whenever resetCounter increments
  const lastResetRef = useRef(resetCounter);
  useEffect(() => {
    if (resetCounter === lastResetRef.current) return;
    lastResetRef.current = resetCounter;
    const w = worldRef.current;
    w.bodies = [];
    w.ripples = [];
    w.particles = [];
    w.callouts = [];
    w.dragonflies = [];
    w.score = 0;
    w.runDragonflies = 0;
    w.highestStage = 1;
    w.mergesThisRun = 0;
    w.lotusBullfrogsMerged = 0;
    w.combo = { count: 0, timer: 0 };
    w.overflowWarning = 0;
    w.dropCooldown = 0.15;
    w.currentStage = pickRandomDropStage(2);
    w.nextStage = pickRandomDropStage(2);
    w.aimX = POND_WIDTH / 2;
    w.dragonflySpawnTimer = 3.5;
    w.shakeTimer = 0;
    w.hoverBodyId = null;

    // Seed two starter eggs softly in the pond so the surface immediately looks inviting
    spawnRipple(POND_WIDTH / 2, BASIN_BOTTOM - 50, 58);
    emitSnapshot();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetCounter]);

  // Apply Ripple Shake whenever shakeCounter increments
  const lastShakeRef = useRef(shakeCounter);
  useEffect(() => {
    if (shakeCounter === lastShakeRef.current) return;
    lastShakeRef.current = shakeCounter;
    const w = worldRef.current;
    applyPondShake(w.bodies);
    w.shakeTimer = 0.36;
    pondAudio.playSplashTool();
    spawnRipple(POND_WIDTH / 2, BASIN_BOTTOM - 120, 145, 'rgba(220, 255, 240, 0.68)', 3);
    spawnSplashBurst(POND_WIDTH / 2, BASIN_BOTTOM - 80, 14, '#DDF6EC', 'droplet', 1.15);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shakeCounter]);

  // Keyboard navigation for accessible cozy play
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (phaseRef.current !== 'PLAYING') return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        worldRef.current.keysHeld.left = true;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        worldRef.current.keysHeld.right = true;
      } else if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowDown') {
        e.preventDefault();
        if (activeToolRef.current) return;
        performDrop();
      } else if (e.key === 'Escape' && activeToolRef.current) {
        callbacksRef.current.onCancelTool();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        worldRef.current.keysHeld.left = false;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        worldRef.current.keysHeld.right = false;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const clampAimX = (x: number, stage: number) => {
    const r = FROG_STAGES[stage].radius;
    return Math.max(BASIN_LEFT + r + 4, Math.min(BASIN_RIGHT - r - 4, x));
  };

  const performDrop = () => {
    const w = worldRef.current;
    if (phaseRef.current !== 'PLAYING' || w.dropCooldown > 0 || activeToolRef.current) return;

    pondAudio.unlock();
    const stage = w.currentStage;
    const dropX = clampAimX(w.aimX, stage);
    const body = createBody(w.nextId.current++, stage, dropX, DROP_Y, 0.96);
    body.vy = 55;
    w.bodies.push(body);
    w.dropCooldown = 0.42;

    pondAudio.playDrop();
    spawnRipple(dropX, BASIN_TOP + 12, 34 + FROG_STAGES[stage].radius * 0.6);

    w.currentStage = w.nextStage;
    // Slightly widen random drop pool as the player unlocks higher stages
    const maxRandom = w.highestStage >= 6 ? 4 : w.highestStage >= 4 ? 3 : 2;
    w.nextStage = pickRandomDropStage(maxRandom);
    emitSnapshot();
  };

  const toLogicalCoords = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: POND_WIDTH / 2, y: POND_HEIGHT / 2 };
    const rect = canvas.getBoundingClientRect();
    const sx = POND_WIDTH / rect.width;
    const sy = POND_HEIGHT / rect.height;
    return {
      x: (clientX - rect.left) * sx,
      y: (clientY - rect.top) * sy,
    };
  };

  const tryCatchDragonfly = (lx: number, ly: number): boolean => {
    const w = worldRef.current;
    for (const df of w.dragonflies) {
      if (df.caught) continue;
      const dist = Math.hypot(df.x - lx, df.y - ly);
      if (dist <= df.size * 2.15 + 10) {
        df.caught = true;
        df.catchAnim = 0;
        w.runDragonflies += df.value;
        pondAudio.playDragonflyCatch(df.golden);
        callbacksRef.current.onEarnDragonflies(df.value, false);
        spawnSplashBurst(
          df.x,
          df.y,
          df.golden ? 14 : 9,
          df.golden ? '#F7D36A' : '#73E2D4',
          'spark',
          0.9
        );
        spawnCallout(
          df.x,
          df.y - 12,
          `+${df.value}`,
          df.golden ? '#FCE082' : '#9FF4E8',
          true,
          df.golden ? 1.18 : 1.0
        );
        emitSnapshot();
        return true;
      }
    }
    return false;
  };

  const findBodyAt = (lx: number, ly: number): PondBody | null => {
    const bodies = worldRef.current.bodies;
    for (let i = bodies.length - 1; i >= 0; i--) {
      const b = bodies[i];
      if (Math.hypot(b.x - lx, b.y - ly) <= b.radius + 6) {
        return b;
      }
    }
    return null;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { x, y } = toLogicalCoords(e.clientX, e.clientY);
    const w = worldRef.current;
    if (phaseRef.current === 'PLAYING') {
      w.aimX = clampAimX(x, w.currentStage);
      if (activeToolRef.current === 'net' || activeToolRef.current === 'boost') {
        const hit = findBodyAt(x, y);
        w.hoverBodyId = hit ? hit.id : null;
      } else {
        w.hoverBodyId = null;
      }
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    pondAudio.unlock();
    const { x, y } = toLogicalCoords(e.clientX, e.clientY);

    // Always allow catching a passing dragonfly even before dropping!
    if (phaseRef.current === 'PLAYING' && tryCatchDragonfly(x, y)) {
      return;
    }

    if (phaseRef.current !== 'PLAYING') return;

    const tool = activeToolRef.current;
    if (tool === 'net' || tool === 'boost') {
      const hit = findBodyAt(x, y);
      if (!hit) return;

      const w = worldRef.current;
      if (tool === 'net') {
        w.bodies = w.bodies.filter((b) => b.id !== hit.id);
        pondAudio.playSplashTool();
        spawnRipple(hit.x, hit.y, hit.radius * 2.2);
        spawnSplashBurst(hit.x, hit.y, 12, '#DCEFE8', 'droplet', 0.9);
        spawnCallout(hit.x, hit.y - 10, 'Scooped', '#E8F7F0', false, 0.95);
        w.hoverBodyId = null;
        callbacksRef.current.onConsumeTool('net');
        emitSnapshot();
        return;
      }

      if (tool === 'boost') {
        if (hit.stage >= MAX_STAGE) {
          // Boost a Lotus Bullfrog into a bonus Dragonfly shower!
          w.bodies = w.bodies.filter((b) => b.id !== hit.id);
          w.score += 420;
          w.runDragonflies += 65;
          w.lotusBullfrogsMerged += 1;
          callbacksRef.current.onEarnDragonflies(65, true);
          pondAudio.playMerge(8, 3);
          spawnRipple(hit.x, hit.y, 150, '#F7D2E0', 3.5);
          spawnSplashBurst(hit.x, hit.y, 22, '#F5B5C8', 'petal', 1.3);
          spawnCallout(hit.x, hit.y - 16, '+65', '#FFE58F', true, 1.3);
        } else {
          const next = hit.stage + 1;
          const def = FROG_STAGES[next];
          hit.stage = next;
          hit.radius = def.radius;
          hit.mass = def.mass;
          hit.scale = 0.65;
          hit.scaleVel = 6.5;
          hit.vy = -85;
          if (next > w.highestStage) {
            w.highestStage = next;
          }
          callbacksRef.current.onDiscoverStage(next);
          pondAudio.playMerge(next, 2);
          spawnRipple(hit.x, hit.y, def.radius * 2.1, 'rgba(248, 210, 224, 0.72)', 3);
          spawnSplashBurst(hit.x, hit.y, 14, '#F5B8C8', 'petal', 1.0);
          spawnCallout(hit.x, hit.y - 14, def.name, '#FFF5F8', false, 1.05);
        }
        w.hoverBodyId = null;
        callbacksRef.current.onConsumeTool('boost');
        emitSnapshot();
        return;
      }
    }

    worldRef.current.aimX = clampAimX(x, worldRef.current.currentStage);
    performDrop();
  };

  // Main 60fps simulation + rendering loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(POND_WIDTH * dpr);
    canvas.height = Math.round(POND_HEIGHT * dpr);

    let rafId = 0;
    let lastTime = performance.now();

    const spawnDragonfly = () => {
      const w = worldRef.current;
      const fromLeft = Math.random() > 0.5;
      const golden = Math.random() < 0.24;
      const startX = fromLeft ? -22 : POND_WIDTH + 22;
      const startY = 38 + Math.random() * 145;
      w.dragonflies.push({
        id: w.nextId.current++,
        x: startX,
        y: startY,
        vx: (fromLeft ? 1 : -1) * (golden ? 62 : 44 + Math.random() * 20),
        vy: 0,
        targetY: startY,
        wingPhase: Math.random() * Math.PI * 2,
        bobPhase: Math.random() * Math.PI * 2,
        golden,
        value: golden ? 8 : 3,
        size: golden ? 14 : 11.5,
        caught: false,
        catchAnim: 0,
        direction: fromLeft ? 1 : -1,
      });
    };

    // Spawn one lovely dragonfly right away on the title screen so the pond feels alive
    if (worldRef.current.dragonflies.length === 0) {
      spawnDragonfly();
    }

    const renderFrame = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const w = worldRef.current;
      const curTheme = themeRef.current;
      const curPhase = phaseRef.current;

      if (curPhase !== 'PAUSED') {
        w.time += dt;
      }

      // Keyboard aim glide
      if (curPhase === 'PLAYING' && !activeToolRef.current) {
        const aimSpeed = 270;
        if (w.keysHeld.left) w.aimX = clampAimX(w.aimX - aimSpeed * dt, w.currentStage);
        if (w.keysHeld.right) w.aimX = clampAimX(w.aimX + aimSpeed * dt, w.currentStage);
      }

      // Update drop cooldown
      if (curPhase === 'PLAYING' && w.dropCooldown > 0) {
        w.dropCooldown = Math.max(0, w.dropCooldown - dt);
      }

      // Ambient serene pond ripples
      w.ambientRippleTimer -= dt;
      if (w.ambientRippleTimer <= 0) {
        w.ambientRippleTimer = 2.2 + Math.random() * 2.6;
        spawnRipple(
          BASIN_LEFT + 40 + Math.random() * (BASIN_RIGHT - BASIN_LEFT - 80),
          BASIN_TOP + 50 + Math.random() * (BASIN_BOTTOM - BASIN_TOP - 90),
          28 + Math.random() * 26,
          curTheme.rippleColor,
          1.2
        );
      }

      // Spawn fluttering catchable dragonflies
      w.dragonflySpawnTimer -= dt;
      if (w.dragonflySpawnTimer <= 0 && w.dragonflies.filter((d) => !d.caught).length < 2) {
        spawnDragonfly();
        w.dragonflySpawnTimer = curPhase === 'PLAYING' ? 7.5 + Math.random() * 5.5 : 6.0;
      }

      // Advance physics when playing
      if (curPhase === 'PLAYING') {
        const result = stepPondPhysics(w.bodies, dt, w.nextId, w.combo);
        w.overflowWarning = result.overflowRatio;

        for (const m of result.merges) {
          w.score += m.scoreGained;
          w.runDragonflies += m.dragonfliesGained;
          w.mergesThisRun += 1;
          if (m.isBullfrogCelebration) {
            w.lotusBullfrogsMerged += 1;
          } else if (m.newStage > w.highestStage) {
            w.highestStage = m.newStage;
          }

          const stageForAudio = Math.min(MAX_STAGE, m.newStage);
          pondAudio.playMerge(stageForAudio, m.combo);
          callbacksRef.current.onEarnDragonflies(m.dragonfliesGained, true);
          if (!m.isBullfrogCelebration) {
            callbacksRef.current.onDiscoverStage(m.newStage);
          }

          const stageDef = FROG_STAGES[Math.min(MAX_STAGE, m.newStage)];
          spawnRipple(
            m.x,
            m.y,
            m.isBullfrogCelebration ? 180 : stageDef.radius * 2.15,
            m.isBullfrogCelebration ? '#FCE28D' : curTheme.rippleColor,
            m.isBullfrogCelebration ? 4 : 2.5
          );
          spawnSplashBurst(
            m.x,
            m.y,
            m.isBullfrogCelebration ? 26 : 10 + m.newStage * 2,
            m.isBullfrogCelebration ? '#F5B5C8' : stageDef.primaryColor,
            m.newStage >= 6 ? 'petal' : 'droplet',
            m.isBullfrogCelebration ? 1.4 : 1.0
          );

          const label = m.isBullfrogCelebration
            ? `Grand Lotus! +${m.dragonfliesGained}`
            : m.combo >= 2
              ? `+${m.scoreGained}  (${m.combo}x)`
              : `+${m.scoreGained}`;
          spawnCallout(
            m.x,
            m.y - stageDef.radius * 0.45,
            label,
            m.isBullfrogCelebration ? '#FFE78F' : '#F4FFF8',
            m.isBullfrogCelebration,
            m.isBullfrogCelebration ? 1.28 : m.combo >= 2 ? 1.12 : 1.0
          );
          if (!m.isBullfrogCelebration) {
            spawnCallout(
              m.x + 18,
              m.y - stageDef.radius * 0.45 - 20,
              `+${m.dragonfliesGained}`,
              '#8EF0E3',
              true,
              0.92
            );
          }
        }

        if (result.merges.length > 0 || now - w.lastSnapshotAt > 150) {
          w.lastSnapshotAt = now;
          emitSnapshot();
        }

        if (result.triggeredGameOver) {
          pondAudio.playGameOver();
          callbacksRef.current.onGameOver(
            w.score,
            w.highestStage,
            w.runDragonflies,
            w.mergesThisRun
          );
        }
      }

      // Advance effects (ripples, splash droplets, floating callouts, dragonflies)
      if (curPhase !== 'PAUSED') {
        for (let i = w.ripples.length - 1; i >= 0; i--) {
          const r = w.ripples[i];
          r.radius += (r.maxRadius - r.radius) * Math.min(1, dt * 4.5) + dt * 18;
          r.alpha = Math.max(0, 1 - r.radius / r.maxRadius) * 0.65;
          if (r.radius >= r.maxRadius) w.ripples.splice(i, 1);
        }

        for (let i = w.particles.length - 1; i >= 0; i--) {
          const p = w.particles[i];
          p.life += dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += (p.kind === 'droplet' ? 240 : 40) * dt;
          p.vx *= 0.96;
          p.alpha = Math.max(0, 1 - p.life / p.maxLife);
          if (p.life >= p.maxLife) w.particles.splice(i, 1);
        }

        for (let i = w.callouts.length - 1; i >= 0; i--) {
          const c = w.callouts[i];
          c.life += dt;
          c.y += c.vy * dt;
          c.vy *= 0.94;
          if (c.life >= c.maxLife) w.callouts.splice(i, 1);
        }

        for (let i = w.dragonflies.length - 1; i >= 0; i--) {
          const df = w.dragonflies[i];
          df.wingPhase += dt * 36;
          df.bobPhase += dt * 3.1;
          if (df.caught) {
            df.catchAnim += dt * 3.2;
            if (df.catchAnim >= 1) w.dragonflies.splice(i, 1);
            continue;
          }
          df.x += df.vx * dt;
          df.y = df.targetY + Math.sin(df.bobPhase) * 14;
          if (df.x < -60 || df.x > POND_WIDTH + 60) {
            w.dragonflies.splice(i, 1);
          }
        }

        if (w.shakeTimer > 0) {
          w.shakeTimer = Math.max(0, w.shakeTimer - dt);
        }
      }

      // ---- DRAW ----
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, POND_WIDTH, POND_HEIGHT);

      ctx.save();
      if (w.shakeTimer > 0) {
        const mag = w.shakeTimer * 14;
        ctx.translate(
          Math.sin(w.time * 58) * mag,
          Math.cos(w.time * 49) * mag * 0.55
        );
      }

      // Soft outer stone drop shadow beneath pond basin
      ctx.save();
      traceBasinPath(ctx);
      ctx.lineWidth = 22;
      ctx.strokeStyle = 'rgba(18, 32, 24, 0.24)';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.restore();

      // Clipped Pond Water Interior
      ctx.save();
      traceBasinPath(ctx);
      ctx.closePath();
      ctx.clip();

      const waterGrad = ctx.createLinearGradient(0, BASIN_TOP, 0, BASIN_BOTTOM);
      waterGrad.addColorStop(0, curTheme.waterTop);
      waterGrad.addColorStop(1, curTheme.waterBottom);
      ctx.fillStyle = waterGrad;
      ctx.fillRect(BASIN_LEFT, BASIN_TOP, BASIN_RIGHT - BASIN_LEFT, BASIN_BOTTOM - BASIN_TOP);

      // Gentle sunlit water caustics bands shimmering across the pond
      ctx.save();
      ctx.globalAlpha = curTheme.isDark ? 0.08 : 0.14;
      ctx.fillStyle = curTheme.isDark ? '#BEE8EE' : '#F4FFE8';
      for (let i = 0; i < 4; i++) {
        const cy = BASIN_TOP + 62 + i * 102 + Math.sin(w.time * 0.8 + i) * 9;
        const cx = POND_WIDTH * 0.5 + Math.cos(w.time * 0.5 + i * 1.9) * 44;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 118 - i * 10, 12 + i * 2, Math.sin(w.time * 0.4 + i) * 0.08, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Floating interior Lily Pads resting beneath the frog critters
      for (const pad of w.lilyPads) {
        if (pad.layer === 'back') {
          drawLilyPad(ctx, pad, w.time, curTheme.isDark ? 0.72 : 0.62);
        }
      }

      // Concentric water ripples
      for (const r of w.ripples) {
        ctx.save();
        ctx.strokeStyle = r.color;
        ctx.globalAlpha = r.alpha;
        ctx.lineWidth = r.lineWidth;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Soft waterline overflow guide line
      ctx.save();
      const warningPulse =
        w.overflowWarning > 0 ? 0.55 + Math.sin(w.time * 12) * 0.4 : 0;
      ctx.strokeStyle =
        w.overflowWarning > 0.15
          ? `rgba(239, 108, 87, ${0.65 + warningPulse * 0.3})`
          : curTheme.lineColor;
      ctx.lineWidth = w.overflowWarning > 0.15 ? 2.5 : 1.6;
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      ctx.moveTo(BASIN_LEFT + 8, DANGER_LINE_Y);
      ctx.lineTo(BASIN_RIGHT - 8, DANGER_LINE_Y);
      ctx.stroke();
      ctx.restore();

      // Dotted vertical drop aim guide line
      if (curPhase === 'PLAYING' && w.dropCooldown <= 0 && !activeToolRef.current) {
        const dropX = clampAimX(w.aimX, w.currentStage);
        ctx.save();
        ctx.strokeStyle = curTheme.isDark
          ? 'rgba(224, 248, 244, 0.38)'
          : 'rgba(250, 255, 244, 0.55)';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 7]);
        ctx.beginPath();
        ctx.moveTo(dropX, DROP_Y + FROG_STAGES[w.currentStage].radius);
        ctx.lineTo(dropX, BASIN_BOTTOM - 10);
        ctx.stroke();
        ctx.restore();
      }

      // All physics critters inside the basin
      for (const body of w.bodies) {
        ctx.save();
        ctx.translate(body.x, body.y);
        ctx.rotate(body.angle);
        ctx.scale(body.scale, body.scale);

        // Warning ring if lingering above waterline
        if (body.aboveLineTime > 0.25) {
          const p = 0.45 + Math.sin(w.time * 14) * 0.35;
          ctx.strokeStyle = `rgba(242, 105, 82, ${p})`;
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.arc(0, 0, body.radius + 5, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Interactive hover ring when Scoop Net or Lotus Boost tool is armed
        if (w.hoverBodyId === body.id && activeToolRef.current) {
          ctx.strokeStyle =
            activeToolRef.current === 'boost' ? '#F6BFD2' : '#B8F2E4';
          ctx.lineWidth = 3.8;
          ctx.beginPath();
          ctx.arc(0, 0, body.radius + 5.5, 0, Math.PI * 2);
          ctx.stroke();
        }

        drawFrogStage(ctx, body.stage, body.radius, {
          blinking: body.isBlinking,
          wigglePhase: body.wigglePhase,
          showShadow: true,
        });
        ctx.restore();
      }

      // Splash droplets, lotus petals & golden sparks
      for (const p of w.particles) {
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        if (p.kind === 'petal') {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.life * 6 + p.id);
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size, p.size * 0.52, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      ctx.restore(); // End basin interior clip

      // Cozy mossy stone & braided reed basin rim
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      traceBasinPath(ctx);
      ctx.lineWidth = 14;
      ctx.strokeStyle = curTheme.rimOuter;
      ctx.stroke();

      traceBasinPath(ctx);
      ctx.lineWidth = 8.5;
      ctx.strokeStyle = curTheme.rimInner;
      ctx.stroke();

      traceBasinPath(ctx);
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = curTheme.stoneHighlight;
      ctx.globalAlpha = 0.65;
      ctx.stroke();
      ctx.restore();

      // Corner rim lily pads clinging gently to the mossy edge
      for (const pad of w.lilyPads) {
        if (pad.layer === 'rim') {
          drawLilyPad(ctx, pad, w.time, 0.96);
        }
      }

      // Currently held frog egg / tadpole sitting cleanly along the top drop rail
      if (curPhase === 'PLAYING' && w.dropCooldown <= 0 && !activeToolRef.current) {
        const dropX = clampAimX(w.aimX, w.currentStage);
        const bobY = DROP_Y + Math.sin(w.time * 3.4) * 2.5;
        ctx.save();
        ctx.translate(dropX, bobY);
        drawFrogStage(ctx, w.currentStage, FROG_STAGES[w.currentStage].radius, {
          wigglePhase: w.time * 4.2,
          showShadow: true,
        });
        ctx.restore();
      }

      // Catchable fluttering dragonflies soaring across the pond!
      for (const df of w.dragonflies) {
        drawFlyingDragonfly(ctx, df, w.time);
      }

      // Floating "+score" / "+dragonflies" callouts
      for (const c of w.callouts) {
        const t = c.life / c.maxLife;
        const alpha = t < 0.7 ? 1 : Math.max(0, 1 - (t - 0.7) / 0.3);
        ctx.save();
        ctx.globalAlpha = alpha;
        const fontSize = Math.round(16 * (c.scale ?? 1));
        ctx.font = `700 ${fontSize}px "DM Sans", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(20, 36, 26, 0.76)';
        const textWidth = ctx.measureText(c.text).width;
        const offsetX = c.withDragonfly ? -7 : 0;
        ctx.strokeText(c.text, c.x + offsetX, c.y);
        ctx.fillStyle = c.color;
        ctx.fillText(c.text, c.x + offsetX, c.y);

        if (c.withDragonfly) {
          const ix = c.x + textWidth * 0.5 + 3;
          const iy = c.y;
          ctx.translate(ix, iy);
          ctx.fillStyle = 'rgba(220, 252, 248, 0.9)';
          ctx.beginPath();
          ctx.ellipse(-3.5, -2.5, 4.2, 1.8, 0.4, 0, Math.PI * 2);
          ctx.ellipse(3.5, -2.5, 4.2, 1.8, -0.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#1D4D46';
          ctx.lineWidth = 2.4;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(0, -3.5);
          ctx.lineTo(0, 5);
          ctx.stroke();
          ctx.strokeStyle = c.color;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(0, -3.5);
          ctx.lineTo(0, 5);
          ctx.stroke();
        }
        ctx.restore();
      }

      ctx.restore(); // End shake transform
      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const cursorClass =
    activeTool === 'net' || activeTool === 'boost'
      ? 'cursor-pointer'
      : phase === 'PLAYING'
        ? 'cursor-crosshair'
        : 'cursor-default';

  return (
    <canvas
      ref={canvasRef}
      onPointerMove={handlePointerMove}
      onPointerDown={handlePointerDown}
      aria-label="My Little Pond game board"
      className={`block w-full h-full touch-none select-none ${cursorClass}`}
      style={{ aspectRatio: `${POND_WIDTH} / ${POND_HEIGHT}` }}
    />
  );
}
