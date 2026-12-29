import type { OrbColor } from '../../domain/types';

export interface OrbPalette {
  readonly base: string;
  readonly light: string;
  readonly dark: string;
  readonly glow: string;
  readonly label: string;
}

export const ORB_PALETTES: Readonly<Record<OrbColor, OrbPalette>> = {
  fire: {
    base: '#ef4444',
    light: '#ff9b8f',
    dark: '#881313',
    glow: 'rgba(239, 68, 68, 0.55)',
    label: '불',
  },
  water: {
    base: '#2b9df4',
    light: '#9be0ff',
    dark: '#0f3c73',
    glow: 'rgba(43, 157, 244, 0.55)',
    label: '물',
  },
  wood: {
    base: '#22c55e',
    light: '#a3f7bf',
    dark: '#0d572a',
    glow: 'rgba(34, 197, 94, 0.55)',
    label: '목',
  },
  light: {
    base: '#facc15',
    light: '#fff3a8',
    dark: '#8c6200',
    glow: 'rgba(250, 204, 21, 0.6)',
    label: '빛',
  },
  dark: {
    base: '#9b5de5',
    light: '#ddc2ff',
    dark: '#3b1566',
    glow: 'rgba(155, 93, 229, 0.55)',
    label: '암',
  },
  heal: {
    base: '#f45d9b',
    light: '#ffb8d6',
    dark: '#7f1242',
    glow: 'rgba(244, 93, 155, 0.55)',
    label: '회복',
  },
};

function drawSilhouette(ctx: CanvasRenderingContext2D, color: OrbColor, r: number): void {
  ctx.beginPath();
  switch (color) {
    case 'fire': {
      // Classic wide flame with flickered tip
      ctx.moveTo(0, -r * 0.62);
      ctx.bezierCurveTo(r * 0.24, -r * 0.28, r * 0.56, -r * 0.08, r * 0.44, r * 0.3);
      ctx.bezierCurveTo(r * 0.34, r * 0.56, -r * 0.34, r * 0.56, -r * 0.44, r * 0.28);
      ctx.bezierCurveTo(-r * 0.56, -r * 0.02, -r * 0.34, -r * 0.28, -r * 0.16, -r * 0.1);
      ctx.quadraticCurveTo(-r * 0.06, -r * 0.36, 0, -r * 0.62);
      ctx.closePath();
      break;
    }
    case 'water': {
      // Plump rounded raindrop
      ctx.moveTo(0, -r * 0.6);
      ctx.bezierCurveTo(r * 0.18, -r * 0.26, r * 0.52, r * 0.02, r * 0.44, r * 0.28);
      ctx.arc(0, r * 0.22, r * 0.44, 0.12 * Math.PI, 0.88 * Math.PI, false);
      ctx.bezierCurveTo(-r * 0.52, r * 0.02, -r * 0.18, -r * 0.26, 0, -r * 0.6);
      ctx.closePath();
      break;
    }
    case 'wood': {
      // Diagonal sprout leaf (distinct angle from flame & droplet)
      ctx.moveTo(r * 0.44, -r * 0.46);
      ctx.bezierCurveTo(r * 0.52, r * 0.18, r * 0.06, r * 0.56, -r * 0.44, r * 0.44);
      ctx.bezierCurveTo(-r * 0.52, -r * 0.16, -r * 0.06, -r * 0.56, r * 0.44, -r * 0.46);
      ctx.closePath();
      break;
    }
    case 'light': {
      // 5-point star silhouette
      const outer = r * 0.56;
      const inner = r * 0.25;
      for (let i = 0; i < 10; i += 1) {
        const angle = -Math.PI / 2 + (i * Math.PI) / 5;
        const dist = i % 2 === 0 ? outer : inner;
        const px = Math.cos(angle) * dist;
        const py = Math.sin(angle) * dist;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      break;
    }
    case 'dark': {
      // Crescent moon silhouette
      ctx.arc(r * 0.04, 0, r * 0.46, 0.35 * Math.PI, 1.65 * Math.PI, false);
      ctx.quadraticCurveTo(
        -r * 0.12,
        0,
        r * 0.04 + Math.cos(0.35 * Math.PI) * r * 0.46,
        Math.sin(0.35 * Math.PI) * r * 0.46,
      );
      ctx.closePath();
      break;
    }
    case 'heal': {
      // Heart silhouette
      ctx.moveTo(0, r * 0.5);
      ctx.bezierCurveTo(-r * 0.58, r * 0.12, -r * 0.52, -r * 0.48, 0, -r * 0.14);
      ctx.bezierCurveTo(r * 0.52, -r * 0.48, r * 0.58, r * 0.12, 0, r * 0.5);
      break;
    }
  }
}

export function drawOrb(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: OrbColor,
  options?: {
    readonly lifted?: boolean;
    readonly alpha?: number;
    readonly flash?: number;
    readonly scale?: number;
  },
): void {
  const palette = ORB_PALETTES[color];
  const scale = options?.scale ?? 1;
  const alpha = options?.alpha ?? 1;
  const lifted = options?.lifted ?? false;
  const r = radius * scale;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);

  // Soft drop shadow
  ctx.beginPath();
  ctx.ellipse(
    0,
    lifted ? r * 0.65 : r * 0.14,
    r * (lifted ? 0.72 : 0.88),
    r * 0.48,
    0,
    0,
    Math.PI * 2,
  );
  ctx.fillStyle = lifted ? 'rgba(0, 0, 0, 0.45)' : 'rgba(5, 8, 18, 0.36)';
  ctx.fill();

  // Jewel body gradient
  const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.32, r * 0.08, 0, 0, r);
  grad.addColorStop(0, palette.light);
  grad.addColorStop(0.55, palette.base);
  grad.addColorStop(1, palette.dark);

  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  // Crisp ink border
  ctx.lineWidth = lifted ? 3 : 2;
  ctx.strokeStyle = lifted ? '#f8fafc' : '#111827';
  ctx.stroke();

  // Unique attribute silhouette inside orb
  drawSilhouette(ctx, color, r);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.84)';
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = palette.dark;
  ctx.stroke();

  // Specular highlight dot
  ctx.beginPath();
  ctx.ellipse(-r * 0.34, -r * 0.38, r * 0.22, r * 0.11, -0.55, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.fill();

  if (options?.flash && options.flash > 0) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(1, options.flash)})`;
    ctx.fill();
  }

  ctx.restore();
}
