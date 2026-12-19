import { FROG_STAGES } from './stages';
import { FlyingDragonfly, LilyPadProp } from './types';

function drawGlossHighlight(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  rotation = -0.5,
  alpha = 0.55
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.fillStyle = `rgba(255, 255, 252, ${alpha})`;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawEyes(
  ctx: CanvasRenderingContext2D,
  leftX: number,
  rightX: number,
  y: number,
  eyeR: number,
  blinking: boolean,
  outlineColor: string,
  eyeColor: string,
  goldenRing = false
) {
  const drawOne = (cx: number) => {
    if (blinking) {
      ctx.strokeStyle = outlineColor;
      ctx.lineWidth = Math.max(1.6, eyeR * 0.42);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, y + eyeR * 0.15, eyeR * 0.85, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      return;
    }
    if (goldenRing) {
      ctx.fillStyle = '#E8BE5E';
      ctx.beginPath();
      ctx.arc(cx, y, eyeR * 1.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = outlineColor;
      ctx.lineWidth = Math.max(1.3, eyeR * 0.25);
      ctx.stroke();
    }
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.arc(cx, y, eyeR, 0, Math.PI * 2);
    ctx.fill();

    // Specular glint
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(cx - eyeR * 0.3, y - eyeR * 0.3, eyeR * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + eyeR * 0.3, y + eyeR * 0.25, eyeR * 0.15, 0, Math.PI * 2);
    ctx.fill();
  };
  drawOne(leftX);
  drawOne(rightX);
}

function drawCheeks(
  ctx: CanvasRenderingContext2D,
  leftX: number,
  rightX: number,
  y: number,
  rx: number,
  ry: number,
  color: string
) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.68;
  ctx.beginPath();
  ctx.ellipse(leftX, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.ellipse(rightX, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSmile(
  ctx: CanvasRenderingContext2D,
  cx: number,
  y: number,
  width: number,
  curve: number,
  strokeColor: string,
  lineWidth: number
) {
  ctx.save();
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - width, y);
  ctx.quadraticCurveTo(cx, y + curve, cx + width, y);
  ctx.stroke();
  ctx.restore();
}

function drawWigglingTail(
  ctx: CanvasRenderingContext2D,
  r: number,
  wigglePhase: number,
  bodyColor: string,
  finColor: string,
  outlineColor: string,
  scaleLen: number,
  strokeW: number
) {
  const sway = Math.sin(wigglePhase) * r * 0.13;
  ctx.save();
  // Translucent fin skirt around the curved tail wrapping softly around the rim
  ctx.translate(r * 0.42, r * 0.44);
  ctx.rotate(0.55 + sway * 0.016);
  ctx.fillStyle = finColor;
  ctx.globalAlpha = 0.72;
  ctx.beginPath();
  ctx.moveTo(-r * 0.12, -r * 0.16);
  ctx.quadraticCurveTo(r * 0.34 * scaleLen, -r * 0.34 + sway * 0.4, r * 0.52 * scaleLen, sway * 0.5);
  ctx.quadraticCurveTo(r * 0.32 * scaleLen, r * 0.28 + sway * 0.4, -r * 0.12, r * 0.18);
  ctx.closePath();
  ctx.fill();

  ctx.globalAlpha = 1;
  ctx.fillStyle = bodyColor;
  ctx.strokeStyle = outlineColor;
  ctx.lineWidth = strokeW;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-r * 0.1, -r * 0.11);
  ctx.quadraticCurveTo(r * 0.26 * scaleLen, -r * 0.12 + sway * 0.35, r * 0.46 * scaleLen, sway * 0.48);
  ctx.quadraticCurveTo(r * 0.26 * scaleLen, r * 0.12 + sway * 0.35, -r * 0.1, r * 0.11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawFrogStage(
  ctx: CanvasRenderingContext2D,
  stageIndex: number,
  radius: number,
  options?: {
    blinking?: boolean;
    wigglePhase?: number;
    showShadow?: boolean;
    alpha?: number;
  }
) {
  const def = FROG_STAGES[Math.max(0, Math.min(FROG_STAGES.length - 1, stageIndex))];
  const r = radius;
  const blinking = options?.blinking ?? false;
  const wiggle = options?.wigglePhase ?? 0;
  const strokeW = Math.max(1.7, r * 0.068);

  ctx.save();
  if (options?.alpha !== undefined) {
    ctx.globalAlpha *= options.alpha;
  }

  // Soft grounded water shadow
  if (options?.showShadow) {
    ctx.fillStyle = 'rgba(18, 42, 34, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.14, r * 0.99, r * 0.96, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // ---- STAGE 0: SPECKLED EGG ----
  if (stageIndex === 0) {
    const grad = ctx.createRadialGradient(-r * 0.28, -r * 0.32, r * 0.08, 0, 0, r * 1.05);
    grad.addColorStop(0, '#FAFFFC');
    grad.addColorStop(0.55, '#DDF4EA');
    grad.addColorStop(1, '#98CEB9');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.97, 0, Math.PI * 2);
    ctx.fill();

    // Inner jelly yolk embryo dot
    ctx.fillStyle = '#324B3B';
    ctx.beginPath();
    ctx.ellipse(r * 0.04, r * 0.06, r * 0.44, r * 0.38, -0.35, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#53735E';
    ctx.beginPath();
    ctx.arc(-r * 0.08, -r * 0.04, r * 0.18, 0, Math.PI * 2);
    ctx.fill();

    // Subtle tiny speckles
    ctx.fillStyle = 'rgba(65, 114, 88, 0.36)';
    ctx.beginPath();
    ctx.arc(-r * 0.48, r * 0.22, r * 0.08, 0, Math.PI * 2);
    ctx.arc(r * 0.5, -r * 0.2, r * 0.07, 0, Math.PI * 2);
    ctx.arc(r * 0.26, r * 0.54, r * 0.06, 0, Math.PI * 2);
    ctx.fill();

    drawGlossHighlight(ctx, -r * 0.32, -r * 0.34, r * 0.26, r * 0.13, -0.65, 0.85);
    drawGlossHighlight(ctx, r * 0.28, r * 0.32, r * 0.1, r * 0.06, -0.4, 0.45);

    ctx.strokeStyle = def.outlineColor;
    ctx.lineWidth = strokeW;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.97, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // ---- STAGE 1: TWIN SPAWN ----
  if (stageIndex === 1) {
    const outerGrad = ctx.createRadialGradient(-r * 0.25, -r * 0.3, r * 0.12, 0, 0, r * 1.05);
    outerGrad.addColorStop(0, '#F7FFFB');
    outerGrad.addColorStop(0.6, '#CFEEDF');
    outerGrad.addColorStop(1, '#8EC5AC');
    ctx.fillStyle = outerGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.97, 0, Math.PI * 2);
    ctx.fill();

    // Inner twin jelly dividing glow
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = Math.max(1.5, r * 0.06);
    ctx.beginPath();
    ctx.arc(-r * 0.27, r * 0.04, r * 0.47, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(r * 0.27, -r * 0.05, r * 0.47, 0, Math.PI * 2);
    ctx.stroke();

    // Left embryo
    ctx.fillStyle = '#334E3D';
    ctx.beginPath();
    ctx.arc(-r * 0.27, r * 0.04, r * 0.29, 0, Math.PI * 2);
    ctx.fill();
    drawEyes(ctx, -r * 0.34, -r * 0.2, r * 0.03, r * 0.055, blinking, '#1C2B22', '#F5FAF2');

    // Right embryo
    ctx.fillStyle = '#2B4435';
    ctx.beginPath();
    ctx.arc(r * 0.27, -r * 0.05, r * 0.29, 0, Math.PI * 2);
    ctx.fill();
    drawEyes(ctx, r * 0.2, r * 0.34, -r * 0.06, r * 0.055, blinking, '#1C2B22', '#F5FAF2');

    // Rosy warmth speckles
    ctx.fillStyle = 'rgba(244, 184, 180, 0.55)';
    ctx.beginPath();
    ctx.arc(-r * 0.42, r * 0.24, r * 0.075, 0, Math.PI * 2);
    ctx.arc(r * 0.42, r * 0.14, r * 0.075, 0, Math.PI * 2);
    ctx.fill();

    drawGlossHighlight(ctx, -r * 0.32, -r * 0.44, r * 0.28, r * 0.12, -0.5, 0.85);
    drawGlossHighlight(ctx, r * 0.36, -r * 0.38, r * 0.14, r * 0.08, 0.4, 0.6);

    ctx.strokeStyle = def.outlineColor;
    ctx.lineWidth = strokeW;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.97, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // ---- STAGE 2: HATCHLING ----
  if (stageIndex === 2) {
    // Soft baby gill tufts peeking out sides
    ctx.fillStyle = '#D9B6B3';
    ctx.strokeStyle = def.outlineColor;
    ctx.lineWidth = strokeW * 0.8;
    const gillSway = Math.sin(wiggle * 1.1) * r * 0.06;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * r * 0.72, -r * 0.08);
      ctx.quadraticCurveTo(dir * r * 1.05, -r * 0.26 + gillSway, dir * r * 0.94, r * 0.06 + gillSway);
      ctx.quadraticCurveTo(dir * r * 0.86, r * 0.14, dir * r * 0.7, r * 0.12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Main baby body
    const grad = ctx.createRadialGradient(-r * 0.26, -r * 0.3, r * 0.08, 0, 0, r * 1.02);
    grad.addColorStop(0, '#DDF4D9');
    grad.addColorStop(0.65, def.primaryColor);
    grad.addColorStop(1, def.secondaryColor);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.94, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = def.outlineColor;
    ctx.lineWidth = strokeW;
    ctx.stroke();

    // Cream tummy curve
    ctx.fillStyle = 'rgba(246, 250, 232, 0.78)';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.42, r * 0.56, r * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tiny curled baby tail inside silhouette bottom-right
    drawGlossHighlight(ctx, -r * 0.28, -r * 0.38, r * 0.24, r * 0.12, -0.55, 0.55);
    drawCheeks(ctx, -r * 0.42, r * 0.42, r * 0.13, r * 0.14, r * 0.085, def.cheekColor);
    drawEyes(ctx, -r * 0.27, r * 0.27, -r * 0.04, r * 0.115, blinking, def.outlineColor, def.eyeColor);
    drawSmile(ctx, 0, r * 0.12, r * 0.13, r * 0.09, def.outlineColor, strokeW * 0.8);

    // Cute tiny eggshell curl mark on top
    ctx.strokeStyle = 'rgba(255, 255, 250, 0.75)';
    ctx.lineWidth = strokeW * 0.85;
    ctx.beginPath();
    ctx.arc(0, -r * 0.38, r * 0.34, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // ---- STAGE 3: BABY TADPOLE ----
  if (stageIndex === 3) {
    drawWigglingTail(ctx, r, wiggle, def.secondaryColor, 'rgba(182, 228, 211, 0.85)', def.outlineColor, 0.96, strokeW * 0.85);

    const grad = ctx.createRadialGradient(-r * 0.24, -r * 0.3, r * 0.08, 0, 0, r * 1.04);
    grad.addColorStop(0, '#B8DFCF');
    grad.addColorStop(0.58, def.primaryColor);
    grad.addColorStop(1, def.secondaryColor);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.94, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = def.outlineColor;
    ctx.lineWidth = strokeW;
    ctx.stroke();

    // Soft pale underside
    ctx.fillStyle = 'rgba(235, 249, 238, 0.76)';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.44, r * 0.58, r * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();

    // Little curled side fin nubs
    ctx.fillStyle = def.secondaryColor;
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    ctx.ellipse(-r * 0.76, r * 0.22, r * 0.14, r * 0.08, 0.6, 0, Math.PI * 2);
    ctx.ellipse(r * 0.76, r * 0.22, r * 0.14, r * 0.08, -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    drawGlossHighlight(ctx, -r * 0.28, -r * 0.38, r * 0.26, r * 0.12, -0.5, 0.5);
    drawCheeks(ctx, -r * 0.44, r * 0.44, r * 0.12, r * 0.15, r * 0.085, def.cheekColor);
    drawEyes(ctx, -r * 0.28, r * 0.28, -r * 0.06, r * 0.12, blinking, def.outlineColor, def.eyeColor);
    drawSmile(ctx, 0, r * 0.12, r * 0.15, r * 0.11, def.outlineColor, strokeW * 0.85);
    ctx.restore();
    return;
  }

  // ---- STAGE 4: SPOTTED TADPOLE ----
  if (stageIndex === 4) {
    drawWigglingTail(ctx, r, wiggle * 1.1, def.secondaryColor, 'rgba(170, 224, 186, 0.85)', def.outlineColor, 1.0, strokeW * 0.82);

    const grad = ctx.createRadialGradient(-r * 0.25, -r * 0.32, r * 0.08, 0, 0, r * 1.02);
    grad.addColorStop(0, '#A5DAB7');
    grad.addColorStop(0.55, def.primaryColor);
    grad.addColorStop(1, def.secondaryColor);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.94, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = def.outlineColor;
    ctx.lineWidth = strokeW;
    ctx.stroke();

    // Cream tummy
    ctx.fillStyle = 'rgba(241, 249, 224, 0.8)';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.44, r * 0.6, r * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();

    // Golden-olive dorsal spots
    ctx.fillStyle = '#D9CF7E';
    const spots = [
      [-0.36, -0.42, 0.1],
      [0.02, -0.56, 0.12],
      [0.36, -0.4, 0.095],
      [-0.58, -0.18, 0.07],
      [0.58, -0.16, 0.07],
    ];
    for (const [sx, sy, sr] of spots) {
      ctx.beginPath();
      ctx.arc(sx * r, sy * r, sr * r, 0, Math.PI * 2);
      ctx.fill();
    }

    drawGlossHighlight(ctx, -r * 0.3, -r * 0.42, r * 0.22, r * 0.1, -0.5, 0.45);
    drawCheeks(ctx, -r * 0.46, r * 0.46, r * 0.14, r * 0.15, r * 0.085, def.cheekColor);
    drawEyes(ctx, -r * 0.3, r * 0.3, -r * 0.08, r * 0.125, blinking, def.outlineColor, def.eyeColor);
    drawSmile(ctx, 0, r * 0.12, r * 0.16, r * 0.12, def.outlineColor, strokeW * 0.85);
    ctx.restore();
    return;
  }

  // ---- STAGE 5: LEGGED TADPOLE ----
  if (stageIndex === 5) {
    drawWigglingTail(ctx, r, wiggle * 1.15, def.secondaryColor, 'rgba(176, 224, 168, 0.85)', def.outlineColor, 0.88, strokeW * 0.82);

    // Cute sprouting hind kicking legs flanking lower sides
    const kick = Math.sin(wiggle * 1.4) * 0.06;
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.translate(dir * r * 0.68, r * 0.44);
      ctx.rotate(dir * (0.35 + kick));
      ctx.fillStyle = def.secondaryColor;
      ctx.strokeStyle = def.outlineColor;
      ctx.lineWidth = strokeW * 0.85;
      ctx.beginPath();
      ctx.ellipse(dir * r * 0.12, r * 0.04, r * 0.24, r * 0.16, dir * -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Tiny webbed toes
      ctx.fillStyle = '#97D491';
      for (const toe of [-0.09, 0.01, 0.1]) {
        ctx.beginPath();
        ctx.arc(dir * r * 0.3, r * (0.04 + toe * 1.3), r * 0.065, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    const grad = ctx.createRadialGradient(-r * 0.24, -r * 0.3, r * 0.08, 0, 0, r * 1.02);
    grad.addColorStop(0, '#B2E4AA');
    grad.addColorStop(0.55, def.primaryColor);
    grad.addColorStop(1, def.secondaryColor);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.94, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = def.outlineColor;
    ctx.lineWidth = strokeW;
    ctx.stroke();

    // Soft belly patch
    ctx.fillStyle = 'rgba(242, 248, 218, 0.86)';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.42, r * 0.58, r * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();

    // Back spots
    ctx.fillStyle = '#4B8E52';
    ctx.globalAlpha = 0.48;
    ctx.beginPath();
    ctx.ellipse(-r * 0.28, -r * 0.46, r * 0.14, r * 0.08, -0.35, 0, Math.PI * 2);
    ctx.ellipse(r * 0.28, -r * 0.44, r * 0.13, r * 0.075, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    drawGlossHighlight(ctx, -r * 0.26, -r * 0.4, r * 0.22, r * 0.1, -0.45, 0.42);
    drawCheeks(ctx, -r * 0.46, r * 0.46, r * 0.12, r * 0.145, r * 0.085, def.cheekColor);
    drawEyes(ctx, -r * 0.31, r * 0.31, -r * 0.14, r * 0.13, blinking, def.outlineColor, def.eyeColor);
    drawSmile(ctx, 0, r * 0.08, r * 0.2, r * 0.12, def.outlineColor, strokeW * 0.85);
    ctx.restore();
    return;
  }

  // ---- STAGE 6: FROGLET ----
  if (stageIndex === 6) {
    // Tiny stub tail tucked neatly
    ctx.save();
    ctx.fillStyle = def.secondaryColor;
    ctx.strokeStyle = def.outlineColor;
    ctx.lineWidth = strokeW * 0.82;
    ctx.beginPath();
    ctx.ellipse(r * 0.72, r * 0.52, r * 0.2, r * 0.1, 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Raised adorable eye bumps
    for (const dir of [-1, 1]) {
      ctx.fillStyle = def.primaryColor;
      ctx.strokeStyle = def.outlineColor;
      ctx.lineWidth = strokeW;
      ctx.beginPath();
      ctx.arc(dir * r * 0.44, -r * 0.58, r * 0.26, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Main plump body
    const grad = ctx.createRadialGradient(-r * 0.2, -r * 0.24, r * 0.1, 0, 0, r * 1.02);
    grad.addColorStop(0, '#B9EA9C');
    grad.addColorStop(0.55, def.primaryColor);
    grad.addColorStop(1, def.secondaryColor);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.94, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = def.outlineColor;
    ctx.lineWidth = strokeW;
    ctx.stroke();

    // Blend top eye bump seams cleanly
    ctx.fillStyle = def.primaryColor;
    ctx.beginPath();
    ctx.ellipse(-r * 0.44, -r * 0.46, r * 0.2, r * 0.16, 0, 0, Math.PI * 2);
    ctx.ellipse(r * 0.44, -r * 0.46, r * 0.2, r * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cream belly
    ctx.fillStyle = '#F2F6D8';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.42, r * 0.62, r * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cute tucked little front paws
    ctx.fillStyle = def.primaryColor;
    ctx.strokeStyle = def.outlineColor;
    ctx.lineWidth = strokeW * 0.78;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(dir * r * 0.36, r * 0.66, r * 0.14, r * 0.11, dir * -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    drawEyes(ctx, -r * 0.44, r * 0.44, -r * 0.56, r * 0.12, blinking, def.outlineColor, def.eyeColor);
    drawCheeks(ctx, -r * 0.5, r * 0.5, -r * 0.04, r * 0.16, r * 0.09, def.cheekColor);
    drawSmile(ctx, 0, -r * 0.02, r * 0.28, r * 0.14, def.outlineColor, strokeW * 0.85);
    // Tiny nostril dots
    ctx.fillStyle = def.outlineColor;
    ctx.beginPath();
    ctx.arc(-r * 0.1, -r * 0.18, r * 0.032, 0, Math.PI * 2);
    ctx.arc(r * 0.1, -r * 0.18, r * 0.032, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // ---- STAGE 7: TREE FROG ----
  if (stageIndex === 7) {
    // Raised bulbous frog eyes
    for (const dir of [-1, 1]) {
      ctx.fillStyle = def.primaryColor;
      ctx.strokeStyle = def.outlineColor;
      ctx.lineWidth = strokeW;
      ctx.beginPath();
      ctx.arc(dir * r * 0.48, -r * 0.6, r * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Main bright leaf-green frog body
    const grad = ctx.createRadialGradient(-r * 0.22, -r * 0.25, r * 0.12, 0, 0, r * 1.04);
    grad.addColorStop(0, '#9FE08C');
    grad.addColorStop(0.55, def.primaryColor);
    grad.addColorStop(1, def.secondaryColor);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.94, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = def.outlineColor;
    ctx.lineWidth = strokeW;
    ctx.stroke();

    // Seam cover on eye bumps
    ctx.fillStyle = def.primaryColor;
    ctx.beginPath();
    ctx.ellipse(-r * 0.48, -r * 0.45, r * 0.22, r * 0.17, 0, 0, Math.PI * 2);
    ctx.ellipse(r * 0.48, -r * 0.45, r * 0.22, r * 0.17, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle olive leaf-stripe markings on side flanks
    ctx.strokeStyle = 'rgba(40, 88, 45, 0.35)';
    ctx.lineWidth = strokeW * 1.25;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-r * 0.1, -r * 0.05, r * 0.72, Math.PI * 0.95, Math.PI * 1.18);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(r * 0.1, -r * 0.05, r * 0.72, -Math.PI * 0.18, Math.PI * 0.05);
    ctx.stroke();

    // Cream chest & soft puffing throat pouch
    ctx.fillStyle = '#F7F5D8';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.42, r * 0.64, r * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 240, 214, 0.8)';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.22, r * 0.32 + Math.sin(wiggle * 0.8) * r * 0.03, r * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cute sticky peach toe-pad front hands tucked neatly on chest
    for (const dir of [-1, 1]) {
      ctx.fillStyle = '#F4B88A';
      ctx.strokeStyle = def.outlineColor;
      ctx.lineWidth = strokeW * 0.7;
      for (const tx of [-0.09, 0, 0.09]) {
        ctx.beginPath();
        ctx.arc(dir * r * 0.42 + tx * r, r * 0.65, r * 0.055, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = def.primaryColor;
      ctx.beginPath();
      ctx.ellipse(dir * r * 0.42, r * 0.56, r * 0.14, r * 0.11, dir * -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    drawEyes(ctx, -r * 0.48, r * 0.48, -r * 0.58, r * 0.135, blinking, def.outlineColor, def.eyeColor, true);
    drawCheeks(ctx, -r * 0.52, r * 0.52, -r * 0.05, r * 0.165, r * 0.095, def.cheekColor);
    drawSmile(ctx, 0, -r * 0.06, r * 0.34, r * 0.16, def.outlineColor, strokeW * 0.88);
    // Nostrils
    ctx.fillStyle = def.outlineColor;
    ctx.beginPath();
    ctx.arc(-r * 0.11, -r * 0.22, r * 0.03, 0, Math.PI * 2);
    ctx.arc(r * 0.11, -r * 0.22, r * 0.03, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // ---- STAGE 8: LOTUS BULLFROG ----
  // Regal emerald eye bumps
  for (const dir of [-1, 1]) {
    ctx.fillStyle = def.primaryColor;
    ctx.strokeStyle = def.outlineColor;
    ctx.lineWidth = strokeW;
    ctx.beginPath();
    ctx.arc(dir * r * 0.5, -r * 0.56, r * 0.29, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Main majestic plump emerald body
  const grad = ctx.createRadialGradient(-r * 0.2, -r * 0.22, r * 0.12, 0, 0, r * 1.04);
  grad.addColorStop(0, '#78C78D');
  grad.addColorStop(0.55, def.primaryColor);
  grad.addColorStop(1, def.secondaryColor);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.94, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = def.outlineColor;
  ctx.lineWidth = strokeW;
  ctx.stroke();

  // Seam cover
  ctx.fillStyle = def.primaryColor;
  ctx.beginPath();
  ctx.ellipse(-r * 0.5, -r * 0.42, r * 0.24, r * 0.18, 0, 0, Math.PI * 2);
  ctx.ellipse(r * 0.5, -r * 0.42, r * 0.24, r * 0.18, 0, 0, Math.PI * 2);
  ctx.fill();

  // Soft golden-olive flank spots
  ctx.fillStyle = 'rgba(220, 214, 130, 0.45)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.62, r * 0.16, r * 0.12, r * 0.08, 0.4, 0, Math.PI * 2);
  ctx.ellipse(r * 0.62, r * 0.16, r * 0.12, r * 0.08, -0.4, 0, Math.PI * 2);
  ctx.fill();

  // Generous warm cream belly & puffing bullfrog vocal sac
  ctx.fillStyle = '#FAF4DE';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.42, r * 0.68, r * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(246, 224, 180, 0.62)';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.24, r * 0.36 + Math.sin(wiggle * 0.7) * r * 0.035, r * 0.18, 0, 0, Math.PI * 2);
  ctx.fill();

  // Plump golden-tipped front paws
  for (const dir of [-1, 1]) {
    ctx.fillStyle = def.primaryColor;
    ctx.strokeStyle = def.outlineColor;
    ctx.lineWidth = strokeW * 0.8;
    ctx.beginPath();
    ctx.ellipse(dir * r * 0.46, r * 0.6, r * 0.16, r * 0.12, dir * -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#E8BE5E';
    ctx.beginPath();
    ctx.arc(dir * r * 0.56, r * 0.68, r * 0.055, 0, Math.PI * 2);
    ctx.arc(dir * r * 0.46, r * 0.71, r * 0.055, 0, Math.PI * 2);
    ctx.fill();
  }

  drawEyes(ctx, -r * 0.5, r * 0.5, -r * 0.55, r * 0.135, blinking, def.outlineColor, def.eyeColor, true);
  drawCheeks(ctx, -r * 0.54, r * 0.54, -r * 0.02, r * 0.175, r * 0.1, def.cheekColor);
  drawSmile(ctx, 0, -r * 0.04, r * 0.36, r * 0.18, def.outlineColor, strokeW * 0.9);
  ctx.fillStyle = def.outlineColor;
  ctx.beginPath();
  ctx.arc(-r * 0.12, -r * 0.22, r * 0.032, 0, Math.PI * 2);
  ctx.arc(r * 0.12, -r * 0.22, r * 0.032, 0, Math.PI * 2);
  ctx.fill();

  // Blooming pink lotus crown perched atop the Bullfrog's head!
  drawLotusBlossom(ctx, 0, -r * 0.66, r * 0.33, '#F4A6BA', '#FCE2E8', '#EFC24F');

  ctx.restore();
}

export function drawLotusBlossom(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  outerColor: string,
  innerColor: string,
  centerColor = '#F2C75C'
) {
  ctx.save();
  ctx.translate(x, y);

  // Outer petals
  const petalCount = 7;
  ctx.fillStyle = outerColor;
  ctx.strokeStyle = 'rgba(72, 46, 54, 0.5)';
  ctx.lineWidth = Math.max(0.9, size * 0.06);
  for (let i = 0; i < petalCount; i++) {
    const a = (i / petalCount) * Math.PI * 2 - Math.PI / 2;
    ctx.save();
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-size * 0.38, -size * 0.48, 0, -size);
    ctx.quadraticCurveTo(size * 0.38, -size * 0.48, 0, 0);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Inner petals
  ctx.fillStyle = innerColor;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2 + 0.31;
    ctx.save();
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-size * 0.28, -size * 0.38, 0, -size * 0.72);
    ctx.quadraticCurveTo(size * 0.28, -size * 0.38, 0, 0);
    ctx.fill();
    ctx.restore();
  }

  // Golden stamen center
  ctx.fillStyle = centerColor;
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.26, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawLilyPad(
  ctx: CanvasRenderingContext2D,
  pad: LilyPadProp,
  time: number,
  opacity = 1
) {
  const swayX = Math.sin(time * 0.7 + pad.swayPhase) * pad.swayAmount;
  const swayY = Math.cos(time * 0.55 + pad.swayPhase * 1.2) * pad.swayAmount * 0.65;
  const rot = pad.rotation + Math.sin(time * 0.4 + pad.swayPhase) * 0.05;

  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.translate(pad.x + swayX, pad.y + swayY);
  ctx.rotate(rot);

  // Soft water drop shadow under pad
  ctx.fillStyle = 'rgba(14, 38, 32, 0.22)';
  ctx.beginPath();
  ctx.arc(2, 4, pad.radius, 0, Math.PI * 2);
  ctx.fill();

  // Notched organic lily pad leaf
  ctx.fillStyle = pad.tint;
  ctx.strokeStyle = 'rgba(28, 52, 32, 0.52)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, pad.radius, pad.notchAngle + 0.24, pad.notchAngle + Math.PI * 2 - 0.24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Delicate sunlit leaf highlight rim
  ctx.strokeStyle = 'rgba(218, 240, 196, 0.28)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, 0, pad.radius * 0.86, pad.notchAngle + 0.4, pad.notchAngle + Math.PI * 2 - 0.4);
  ctx.stroke();

  // Radiating leaf veins
  ctx.strokeStyle = 'rgba(222, 244, 198, 0.26)';
  ctx.lineWidth = 1;
  for (let i = 1; i <= 7; i++) {
    const a = pad.notchAngle + 0.3 + (i / 8) * (Math.PI * 2 - 0.6);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * pad.radius * 0.78, Math.sin(a) * pad.radius * 0.78);
    ctx.stroke();
  }

  // Dewdrop beads
  ctx.fillStyle = 'rgba(240, 255, 252, 0.58)';
  ctx.beginPath();
  ctx.arc(-pad.radius * 0.38, -pad.radius * 0.22, Math.max(1.5, pad.radius * 0.065), 0, Math.PI * 2);
  ctx.arc(pad.radius * 0.26, pad.radius * 0.32, Math.max(1.2, pad.radius * 0.045), 0, Math.PI * 2);
  ctx.fill();

  if (pad.hasLotus) {
    drawLotusBlossom(
      ctx,
      -pad.radius * 0.14,
      -pad.radius * 0.12,
      pad.lotusSize,
      pad.lotusColor,
      '#FFF5F4',
      '#F2CB57'
    );
  }

  ctx.restore();
}

export function drawFlyingDragonfly(
  ctx: CanvasRenderingContext2D,
  df: FlyingDragonfly,
  _time: number
) {
  ctx.save();
  ctx.translate(df.x, df.y);
  if (df.caught) {
    const s = 1 + df.catchAnim * 0.6;
    ctx.scale(s, s);
    ctx.globalAlpha = Math.max(0, 1 - df.catchAnim);
  }
  if (df.direction === -1) {
    ctx.scale(-1, 1);
  }

  const s = df.size;
  const flutter = Math.sin(df.wingPhase) * 0.55;

  // Soft warm glow aura so catchable dragonflies stand out charmingly
  const aura = ctx.createRadialGradient(0, 0, s * 0.2, 0, 0, s * 1.9);
  if (df.golden) {
    aura.addColorStop(0, 'rgba(255, 224, 128, 0.55)');
    aura.addColorStop(1, 'rgba(255, 224, 128, 0)');
  } else {
    aura.addColorStop(0, 'rgba(130, 238, 224, 0.42)');
    aura.addColorStop(1, 'rgba(130, 238, 224, 0)');
  }
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, s * 1.9, 0, Math.PI * 2);
  ctx.fill();

  // Translucent fluttering wings
  const wingColor = df.golden ? 'rgba(255, 246, 204, 0.85)' : 'rgba(220, 250, 248, 0.82)';
  const wingStroke = df.golden ? 'rgba(166, 124, 34, 0.55)' : 'rgba(42, 98, 94, 0.52)';

  const drawWing = (rot: number, len: number, width: number) => {
    ctx.save();
    ctx.translate(s * 0.12, -s * 0.05);
    ctx.rotate(rot);
    ctx.fillStyle = wingColor;
    ctx.strokeStyle = wingStroke;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(-len * 0.42, -width * 0.25, len * 0.56, width * 0.34, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  drawWing(0.45 + flutter, s * 1.32, s * 0.65);
  drawWing(-0.2 + flutter * 0.85, s * 1.15, s * 0.56);
  drawWing(2.45 - flutter * 0.9, s * 1.18, s * 0.52);
  drawWing(2.9 - flutter, s * 0.98, s * 0.46);

  // Segmented slender abdomen tail
  ctx.strokeStyle = '#1E352E';
  ctx.lineWidth = s * 0.28;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-s * 1.05, s * 0.08);
  ctx.quadraticCurveTo(-s * 0.35, -s * 0.05, s * 0.35, 0);
  ctx.stroke();

  ctx.strokeStyle = df.golden ? '#F2BE42' : '#40BFB0';
  ctx.lineWidth = s * 0.17;
  ctx.beginPath();
  ctx.moveTo(-s * 1.02, s * 0.08);
  ctx.quadraticCurveTo(-s * 0.35, -s * 0.05, s * 0.3, 0);
  ctx.stroke();

  // Tiny iridescent tail stripes
  ctx.fillStyle = df.golden ? '#9E6E14' : '#1E615B';
  for (const seg of [-0.78, -0.52, -0.26]) {
    ctx.beginPath();
    ctx.arc(seg * s, s * 0.02, s * 0.06, 0, Math.PI * 2);
    ctx.fill();
  }

  // Thorax & head
  ctx.fillStyle = df.golden ? '#F5CC5C' : '#5CD3C4';
  ctx.strokeStyle = '#1E352E';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(s * 0.26, 0, s * 0.24, s * 0.18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(s * 0.54, -s * 0.02, s * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Tiny dark compound eye
  ctx.fillStyle = '#182420';
  ctx.beginPath();
  ctx.arc(s * 0.6, -s * 0.05, s * 0.07, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
