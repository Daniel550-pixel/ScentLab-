import * as THREE from 'three';
import { Fragrance } from '../types/fragrance';
import { BottleVisualSpec, LabelTheme } from './bottleArchetypes';

const LABEL_PALETTES: Record<
  LabelTheme,
  { bg: string; border: string; house: string; title: string; badge: string }
> = {
  silver_dark: {
    bg: '#0C111C',
    border: '#CBD5E1',
    house: '#94A3B8',
    title: '#F8FAFC',
    badge: '#CBD5E1',
  },
  gold_dark: {
    bg: '#100E0C',
    border: '#D4AF37',
    house: '#D4AF37',
    title: '#FFFBEB',
    badge: '#F59E0B',
  },
  cream_gold: {
    bg: '#F4EFE4',
    border: '#B78B36',
    house: '#7C5A1E',
    title: '#1A1612',
    badge: '#9A6F22',
  },
  minimal_white: {
    bg: '#F8FAFC',
    border: '#CBD5E1',
    house: '#475569',
    title: '#0F172A',
    badge: '#334155',
  },
  minimal_obsidian: {
    bg: '#090B10',
    border: '#3F4756',
    house: '#94A3B8',
    title: '#F1F5F9',
    badge: '#E2E8F0',
  },
  crimson_gold: {
    bg: '#3B0814',
    border: '#D4AF37',
    house: '#FDE68A',
    title: '#FFF1F2',
    badge: '#FCA5A5',
  },
  cobalt_silver: {
    bg: '#0A193A',
    border: '#93C5FD',
    house: '#BFDBFE',
    title: '#FFFFFF',
    badge: '#60A5FA',
  },
  emerald_silver: {
    bg: '#0B2418',
    border: '#6EE7B7',
    house: '#A7F3D0',
    title: '#ECFDF5',
    badge: '#34D399',
  },
};

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (const w of words) {
    const candidate = current ? `${current} ${w}` : w;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = w;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length) {
    const last = lines[maxLines - 1];
    lines[maxLines - 1] = last.length > 3 ? `${last.slice(0, -1)}…` : last;
  }
  return lines;
}

export function createBottleLabelTexture(
  bottle: Fragrance,
  spec: BottleVisualSpec,
  maxAnisotropy: number,
  size = 512
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  ctx.save();
  ctx.scale(size / 512, size / 512);

  const pal = LABEL_PALETTES[spec.labelTheme];

  // Background plate
  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle brushed / paper grain
  for (let i = 0; i < 420; i++) {
    const y = (i * 17) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.018)' : 'rgba(0,0,0,0.03)';
    ctx.fillRect(0, y, 512, 1);
  }

  // Outer & inner luxury framing lines
  ctx.strokeStyle = pal.border;
  ctx.lineWidth = 6;
  ctx.strokeRect(22, 22, 468, 468);

  ctx.strokeStyle = `${pal.border}66`;
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, 440, 440);

  // House header
  ctx.fillStyle = pal.house;
  ctx.textAlign = 'center';
  ctx.font = '600 26px "Plus Jakarta Sans", "DM Sans", sans-serif';
  const houseText = bottle.house.toUpperCase();
  ctx.fillText(houseText.length > 24 ? `${houseText.slice(0, 22)}…` : houseText, 256, 112);

  // Divider line
  ctx.strokeStyle = pal.border;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(156, 142);
  ctx.lineTo(356, 142);
  ctx.stroke();

  // Fragrance name (centered, wrapped up to 3 lines)
  ctx.fillStyle = pal.title;
  ctx.font = '700 42px "Plus Jakarta Sans", "DM Sans", sans-serif';
  const nameLines = wrapLines(ctx, bottle.name, 396, 3);
  const startY = nameLines.length === 1 ? 255 : nameLines.length === 2 ? 232 : 206;
  nameLines.forEach((line, idx) => {
    ctx.fillText(line, 256, startY + idx * 52);
  });

  // Bottom concentration & volume badge
  ctx.strokeStyle = `${pal.border}88`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(116, 396);
  ctx.lineTo(396, 396);
  ctx.stroke();

  ctx.fillStyle = pal.badge;
  ctx.font = '600 24px "JetBrains Mono", monospace';
  ctx.fillText(bottle.concentration.toUpperCase(), 256, 434);

  ctx.fillStyle = pal.house;
  ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.fillText('100 ML · 3.4 FL.OZ.', 256, 464);

  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.max(1, maxAnisotropy);
  texture.needsUpdate = true;
  return texture;
}

export function createLeatherBumpTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 8) {
      for (let x = 0; x < 256; x += 8) {
        const jx = ((x * 37 + y * 17) % 5) - 2;
        const jy = ((x * 13 + y * 29) % 5) - 2;
        const v = 135 + ((x * 7 + y * 11) % 60);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.beginPath();
        ctx.arc(x + jx + 4, y + jy + 4, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.needsUpdate = true;
  return tex;
}

export function createStripedTorsoTexture(
  baseColor: string,
  stripeColor: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseColor;
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = stripeColor;
    for (let y = 16; y < 244; y += 22) {
      ctx.fillRect(0, y, 256, 7);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
    grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.28)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createWalnutGrainTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#332014';
    ctx.fillRect(0, 0, 512, 512);

    for (let y = 0; y < 512; y += 2) {
      const wave = Math.sin(y * 0.045) * 14 + Math.cos(y * 0.11) * 6;
      const shade = 28 + Math.round((Math.sin(y * 0.08 + wave * 0.05) + 1) * 12);
      ctx.fillStyle = `rgba(${shade + 22}, ${shade + 7}, ${Math.max(8, shade - 4)}, 0.45)`;
      ctx.fillRect(0, y, 512, 2);
    }

    // Fine vertical wood pores
    for (let i = 0; i < 360; i++) {
      const x = (i * 73) % 512;
      const y = (i * 139) % 512;
      const len = 24 + (i % 55);
      ctx.fillStyle = i % 3 === 0 ? 'rgba(18, 10, 5, 0.35)' : 'rgba(92, 60, 38, 0.22)';
      ctx.fillRect(x, y, 1.5, len);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = Math.max(1, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

export function createHerringboneParquetTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#bca78f';
    ctx.fillRect(0, 0, 512, 512);

    const tones = ['#c9b59d', '#bda78e', '#b09a82', '#d0bca5', '#b5a088'];
    const plankW = 64;
    const plankH = 22;

    for (let row = -4; row < 28; row++) {
      for (let col = -4; col < 14; col++) {
        const idx = Math.abs(row * 7 + col * 13);
        const cx = col * plankW;
        const cy = row * (plankH * 1.45);

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate((col + row) % 2 === 0 ? Math.PI / 4 : -Math.PI / 4);
        ctx.fillStyle = tones[idx % tones.length];
        ctx.fillRect(-plankW / 2, -plankH / 2, plankW - 1.5, plankH - 1.5);
        ctx.strokeStyle = 'rgba(72, 54, 38, 0.22)';
        ctx.lineWidth = 1;
        ctx.strokeRect(-plankW / 2, -plankH / 2, plankW - 1.5, plankH - 1.5);
        ctx.restore();
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 8);
  tex.anisotropy = Math.max(1, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

export function createHousePlaqueTexture(
  houseTitle: string,
  subtitle: string,
  maxAnisotropy: number,
  variant: 'cabinet' | 'vitrine' = 'cabinet'
): THREE.CanvasTexture {
  const width = 1024;
  const height = 192;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // Rich dark espresso/obsidian metal plate gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
    if (variant === 'vitrine') {
      bgGrad.addColorStop(0, '#18100b');
      bgGrad.addColorStop(0.5, '#120b07');
      bgGrad.addColorStop(1, '#0b0704');
    } else {
      bgGrad.addColorStop(0, '#1e140e');
      bgGrad.addColorStop(0.5, '#140d09');
      bgGrad.addColorStop(1, '#0d0805');
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Subtle horizontal brushed sheen
    for (let y = 0; y < height; y += 3) {
      ctx.fillStyle = y % 6 === 0 ? 'rgba(255, 224, 178, 0.025)' : 'rgba(0, 0, 0, 0.04)';
      ctx.fillRect(0, y, width, 1);
    }

    // Double brushed-brass border
    ctx.strokeStyle = '#d4a359';
    ctx.lineWidth = 5;
    ctx.strokeRect(10, 10, width - 20, height - 20);

    ctx.strokeStyle = 'rgba(212, 163, 89, 0.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 20, width - 40, height - 40);

    // Corner brass studs
    const studOffsets: Array<[number, number]> = [
      [34, 34],
      [width - 34, 34],
      [34, height - 34],
      [width - 34, height - 34],
    ];
    ctx.fillStyle = '#e5bd78';
    for (const [sx, sy] of studOffsets) {
      ctx.beginPath();
      ctx.arc(sx, sy, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fit uppercase house title cleanly without clipping
    const displayTitle = houseTitle.toUpperCase();
    const maxTextWidth = width - 110;
    let fontSize = 54;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    while (fontSize > 24) {
      ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", "DM Sans", Georgia, serif`;
      if (ctx.measureText(displayTitle).width <= maxTextWidth) {
        break;
      }
      fontSize -= 2;
    }

    ctx.fillStyle = '#fff3d6';
    const titleY = subtitle ? height * 0.44 : height * 0.5;
    ctx.fillText(displayTitle, width / 2, titleY, maxTextWidth);

    if (subtitle) {
      ctx.fillStyle = '#d4a359';
      ctx.font = '600 22px "JetBrains Mono", monospace';
      ctx.fillText(subtitle.toUpperCase(), width / 2, height * 0.76, maxTextWidth);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

