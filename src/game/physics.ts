import {
  BASIN_BOTTOM,
  BASIN_CORNER_RADIUS,
  BASIN_LEFT,
  BASIN_RIGHT,
  DANGER_LINE_Y,
  FROG_STAGES,
  MAX_STAGE,
} from './stages';
import { PondBody } from './types';

export interface MergeEvent {
  x: number;
  y: number;
  newStage: number; // 1..MAX_STAGE, or MAX_STAGE+1 for twin bullfrog pond celebration!
  scoreGained: number;
  dragonfliesGained: number;
  combo: number;
  isBullfrogCelebration: boolean;
}

const GRAVITY = 880;
const LINEAR_DAMPING = 0.992;
const ANGULAR_DAMPING = 0.965;
const RESTITUTION = 0.22;
const SUBSTEPS = 6;
const OVERFLOW_LIMIT_SECONDS = 2.4;

export function createBody(id: number, stage: number, x: number, y: number, initialScale = 1): PondBody {
  const def = FROG_STAGES[stage];
  return {
    id,
    stage,
    x,
    y,
    vx: (Math.random() - 0.5) * 14,
    vy: 0,
    angle: (Math.random() - 0.5) * 0.12,
    angularVel: 0,
    radius: def.radius,
    mass: def.mass,
    scale: initialScale,
    scaleVel: 0,
    age: 0,
    blinkTimer: 1.8 + Math.random() * 3.8,
    isBlinking: false,
    wigglePhase: Math.random() * Math.PI * 2,
    aboveLineTime: 0,
    merging: false,
  };
}

function constrainToBasin(body: PondBody) {
  const r = body.radius;

  // Bottom flat floor
  if (body.y + r > BASIN_BOTTOM) {
    body.y = BASIN_BOTTOM - r;
    if (body.vy > 0) {
      body.vy = -body.vy * RESTITUTION * 0.72;
      if (Math.abs(body.vy) < 18) body.vy = 0;
    }
    body.vx *= 0.92;
    body.angularVel = body.vx / Math.max(16, r);
  }

  // Left vertical wall
  if (body.x - r < BASIN_LEFT) {
    body.x = BASIN_LEFT + r;
    if (body.vx < 0) body.vx = -body.vx * RESTITUTION;
  }

  // Right vertical wall
  if (body.x + r > BASIN_RIGHT) {
    body.x = BASIN_RIGHT - r;
    if (body.vx > 0) body.vx = -body.vx * RESTITUTION;
  }

  // Rounded cozy river-stone bottom corners
  const cornerR = BASIN_CORNER_RADIUS;
  const leftCx = BASIN_LEFT + cornerR;
  const rightCx = BASIN_RIGHT - cornerR;
  const bottomCy = BASIN_BOTTOM - cornerR;

  if (body.y > bottomCy) {
    if (body.x < leftCx) {
      const dx = body.x - leftCx;
      const dy = body.y - bottomCy;
      const dist = Math.hypot(dx, dy);
      const maxDist = cornerR - r;
      if (dist > maxDist && dist > 0.0001) {
        const nx = dx / dist;
        const ny = dy / dist;
        body.x = leftCx + nx * maxDist;
        body.y = bottomCy + ny * maxDist;
        const vn = body.vx * nx + body.vy * ny;
        if (vn > 0) {
          body.vx -= (1 + RESTITUTION) * vn * nx;
          body.vy -= (1 + RESTITUTION) * vn * ny;
        }
      }
    } else if (body.x > rightCx) {
      const dx = body.x - rightCx;
      const dy = body.y - bottomCy;
      const dist = Math.hypot(dx, dy);
      const maxDist = cornerR - r;
      if (dist > maxDist && dist > 0.0001) {
        const nx = dx / dist;
        const ny = dy / dist;
        body.x = rightCx + nx * maxDist;
        body.y = bottomCy + ny * maxDist;
        const vn = body.vx * nx + body.vy * ny;
        if (vn > 0) {
          body.vx -= (1 + RESTITUTION) * vn * nx;
          body.vy -= (1 + RESTITUTION) * vn * ny;
        }
      }
    }
  }
}

export function stepPondPhysics(
  bodies: PondBody[],
  dt: number,
  nextIdRef: { current: number },
  comboState: { count: number; timer: number }
): {
  merges: MergeEvent[];
  overflowRatio: number;
  triggeredGameOver: boolean;
} {
  const clampedDt = Math.min(dt, 0.035);
  const subDt = clampedDt / SUBSTEPS;
  const merges: MergeEvent[] = [];

  // Decay combo chain timer
  if (comboState.timer > 0) {
    comboState.timer = Math.max(0, comboState.timer - clampedDt);
    if (comboState.timer === 0) {
      comboState.count = 0;
    }
  }

  for (let step = 0; step < SUBSTEPS; step++) {
    // Integrate positions & velocities
    for (const body of bodies) {
      if (body.merging) continue;
      body.vy += GRAVITY * subDt;
      body.x += body.vx * subDt;
      body.y += body.vy * subDt;
      body.angle += body.angularVel * subDt;
      body.vx *= Math.pow(LINEAR_DAMPING, subDt * 60);
      body.vy *= Math.pow(LINEAR_DAMPING, subDt * 60);
      body.angularVel *= Math.pow(ANGULAR_DAMPING, subDt * 60);
      constrainToBasin(body);
    }

    // Resolve pairwise collisions and collect merges
    const n = bodies.length;
    for (let i = 0; i < n; i++) {
      const a = bodies[i];
      if (a.merging) continue;
      for (let j = i + 1; j < n; j++) {
        const b = bodies[j];
        if (b.merging) continue;

        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const distSq = dx * dx + dy * dy;
        const minDist = a.radius + b.radius;

        if (distSq < minDist * minDist) {
          const dist = Math.sqrt(distSq) || 0.0001;
          const nx = dx / dist;
          const ny = dy / dist;

          // Identical stages merge instantly on touch!
          if (a.stage === b.stage) {
            a.merging = true;
            b.merging = true;
            const mx = (a.x + b.x) * 0.5;
            const my = (a.y + b.y) * 0.5;

            comboState.count += 1;
            comboState.timer = 1.9;
            const comboMult = 1 + Math.min(comboState.count - 1, 5) * 0.2;

            if (a.stage === MAX_STAGE) {
              // Twin Lotus Bullfrogs merge into a glorious golden splash celebration!
              const scoreGained = Math.round(FROG_STAGES[MAX_STAGE].score * 2 * comboMult);
              const dragonfliesGained = Math.round(80 * comboMult);
              merges.push({
                x: mx,
                y: my,
                newStage: MAX_STAGE + 1,
                scoreGained,
                dragonfliesGained,
                combo: comboState.count,
                isBullfrogCelebration: true,
              });
            } else {
              const nextStage = a.stage + 1;
              const def = FROG_STAGES[nextStage];
              const merged = createBody(nextIdRef.current++, nextStage, mx, my, 0.52);
              merged.vx = (a.vx + b.vx) * 0.35;
              merged.vy = Math.min(-75, (a.vy + b.vy) * 0.25);
              merged.scaleVel = 6.2;
              bodies.push(merged);

              // Gentle outward nudge to surrounding critters for juicy feel
              for (const other of bodies) {
                if (other === merged || other.merging) continue;
                const ox = other.x - mx;
                const oy = other.y - my;
                const od = Math.hypot(ox, oy);
                if (od > 0.1 && od < def.radius * 2.5) {
                  const push = (1 - od / (def.radius * 2.5)) * 110;
                  other.vx += (ox / od) * push;
                  other.vy += (oy / od) * push - 20;
                }
              }

              const scoreGained = Math.round(def.score * comboMult);
              const dragonfliesGained = Math.max(
                1,
                Math.round(def.dragonflies * (comboState.count >= 2 ? 1.25 : 1))
              );
              merges.push({
                x: mx,
                y: my,
                newStage: nextStage,
                scoreGained,
                dragonfliesGained,
                combo: comboState.count,
                isBullfrogCelebration: false,
              });
            }
            continue;
          }

          // Standard elastic-damped circle separation
          const overlap = minDist - dist;
          const totalMass = a.mass + b.mass;
          const aRatio = b.mass / totalMass;
          const bRatio = a.mass / totalMass;

          const correction = Math.max(0, overlap - 0.15) * 0.85;
          a.x -= nx * correction * aRatio;
          a.y -= ny * correction * aRatio;
          b.x += nx * correction * bRatio;
          b.y += ny * correction * bRatio;

          const rvx = b.vx - a.vx;
          const rvy = b.vy - a.vy;
          const velAlongNormal = rvx * nx + rvy * ny;
          if (velAlongNormal < 0) {
            const jImp = (-(1 + RESTITUTION) * velAlongNormal) / (1 / a.mass + 1 / b.mass);
            const impX = jImp * nx;
            const impY = jImp * ny;
            a.vx -= impX / a.mass;
            a.vy -= impY / a.mass;
            b.vx += impX / b.mass;
            b.vy += impY / b.mass;

            // Gentle rolling friction along tangent
            const tx = -ny;
            const ty = nx;
            const vt = rvx * tx + rvy * ty;
            const friction = -vt * 0.08;
            a.vx -= tx * friction * aRatio;
            a.vy -= ty * friction * aRatio;
            b.vx += tx * friction * bRatio;
            b.vy += ty * friction * bRatio;
            a.angularVel -= (vt * 0.008) / a.mass;
            b.angularVel += (vt * 0.008) / b.mass;
          }
        }
      }
    }
  }

  // Strip merged bodies cleanly
  for (let i = bodies.length - 1; i >= 0; i--) {
    if (bodies[i].merging) {
      bodies.splice(i, 1);
    }
  }

  // Animate spring scale, blinking eyes, wiggle tails, and check overflow line
  let maxOverflow = 0;
  let triggeredGameOver = false;

  for (const body of bodies) {
    body.age += clampedDt;
    body.wigglePhase += clampedDt * (body.stage >= 3 && body.stage <= 5 ? 6.2 : 3.2);

    // Squash & stretch spring settling back to 1.0
    const springForce = (1 - body.scale) * 145;
    body.scaleVel = (body.scaleVel + springForce * clampedDt) * Math.pow(0.76, clampedDt * 60);
    body.scale = Math.max(0.4, body.scale + body.scaleVel * clampedDt);

    // Cute periodic blinking
    body.blinkTimer -= clampedDt;
    if (body.blinkTimer <= 0) {
      if (body.isBlinking) {
        body.isBlinking = false;
        body.blinkTimer = 2.4 + Math.random() * 4.2;
      } else {
        body.isBlinking = true;
        body.blinkTimer = 0.14;
      }
    }

    // Clamp angle gently so frogs stay upright-friendly & readable while rolling naturally
    body.angle *= Math.pow(0.985, clampedDt * 60);

    // Check overflow above waterline (give freshly dropped bodies 1.1s grace)
    if (body.age > 1.1 && body.y - body.radius < DANGER_LINE_Y) {
      body.aboveLineTime += clampedDt;
      const ratio = body.aboveLineTime / OVERFLOW_LIMIT_SECONDS;
      if (ratio > maxOverflow) maxOverflow = ratio;
      if (body.aboveLineTime >= OVERFLOW_LIMIT_SECONDS) {
        triggeredGameOver = true;
      }
    } else {
      body.aboveLineTime = Math.max(0, body.aboveLineTime - clampedDt * 2.2);
    }
  }

  return {
    merges,
    overflowRatio: Math.min(1, maxOverflow),
    triggeredGameOver,
  };
}

export function applyPondShake(bodies: PondBody[]) {
  for (const body of bodies) {
    body.vx += (Math.random() - 0.5) * 280;
    body.vy -= 140 + Math.random() * 110;
    body.angularVel += (Math.random() - 0.5) * 4;
    body.scaleVel += 2.2;
  }
}
