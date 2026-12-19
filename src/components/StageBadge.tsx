import { useEffect, useRef } from 'react';
import { drawFrogStage } from '../game/frogArt';

interface StageBadgeProps {
  stage: number;
  size?: number;
  locked?: boolean;
  className?: string;
}

export function StageBadge({ stage, size = 40, locked = false, className = '' }: StageBadgeProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);

    ctx.save();
    ctx.translate(size * 0.5, size * 0.53);
    // Keep slightly extra room for lotus crown & tadpole tail
    const drawRadius = stage === 8 ? size * 0.34 : stage >= 6 ? size * 0.36 : size * 0.38;
    if (locked) {
      ctx.globalAlpha = 0.24;
      ctx.filter = 'grayscale(100%) brightness(0.45)';
    }
    drawFrogStage(ctx, stage, drawRadius, {
      blinking: false,
      wigglePhase: 0.4,
      showShadow: false,
    });
    ctx.restore();
  }, [stage, size, locked]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      className={`block shrink-0 ${className}`}
      aria-hidden="true"
    />
  );
}
