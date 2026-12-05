import * as THREE from 'three';
import { CustomLabelStyle, Fragrance } from '../types/fragrance';

export interface VintageLabelPreset {
  key: CustomLabelStyle;
  label: string;
  subtitle: string;
  imagePath: string;
  cropInset: number;
  fallbackBg: string;
  fallbackBorder: string;
  inkHouse: string;
  inkTitle: string;
  inkBadge: string;
  textShadow: string;
  metalness: number;
  roughness: number;
}

export const VINTAGE_LABEL_PRESETS: VintageLabelPreset[] = [
  {
    key: 'vintage_parchment',
    label: 'Perkament & Goud',
    subtitle: 'Victoriaans apothekersetiket',
    imagePath: '/src/assets/images/vintage_parchment_label_1795982822063.jpg',
    cropInset: 0.11,
    fallbackBg: '#EFE5CE',
    fallbackBorder: '#B48836',
    inkHouse: '#5A3E1B',
    inkTitle: '#23170A',
    inkBadge: '#7C5A22',
    textShadow: 'rgba(255, 248, 232, 0.55)',
    metalness: 0.08,
    roughness: 0.64,
  },
  {
    key: 'vintage_obsidian',
    label: 'Obsidiaan & Art Deco',
    subtitle: 'Mat katoenpapier met goudfolie',
    imagePath: '/src/assets/images/vintage_obsidian_label_1795982822034.jpg',
    cropInset: 0.085,
    fallbackBg: '#121316',
    fallbackBorder: '#D4A359',
    inkHouse: '#E5BD78',
    inkTitle: '#FFF6E3',
    inkBadge: '#D4A359',
    textShadow: 'rgba(0, 0, 0, 0.72)',
    metalness: 0.24,
    roughness: 0.52,
  },
  {
    key: 'vintage_crimson',
    label: 'Karmozijn & Barok',
    subtitle: 'Parijs damast met bronsreliëf',
    imagePath: '/src/assets/images/vintage_crimson_label_1795982823631.jpg',
    cropInset: 0.025,
    fallbackBg: '#6B1222',
    fallbackBorder: '#C79B4B',
    inkHouse: '#F5D594',
    inkTitle: '#FFF5EB',
    inkBadge: '#E5BD78',
    textShadow: 'rgba(22, 3, 7, 0.8)',
    metalness: 0.14,
    roughness: 0.58,
  },
  {
    key: 'vintage_emerald',
    label: 'Smaragd & Laurier',
    subtitle: 'Botanisch archiefpapier',
    imagePath: '/src/assets/images/vintage_emerald_label_1795982823710.jpg',
    cropInset: 0.075,
    fallbackBg: '#0E3325',
    fallbackBorder: '#C9A253',
    inkHouse: '#E9C982',
    inkTitle: '#F5FBF6',
    inkBadge: '#D4AF5A',
    textShadow: 'rgba(4, 18, 12, 0.78)',
    metalness: 0.12,
    roughness: 0.6,
  },
];

const imageCache = new Map<string, HTMLImageElement>();

export function resolveCustomLabelPreset(bottle: Fragrance): VintageLabelPreset {
  if (bottle.customLabelStyle) {
    const explicit = VINTAGE_LABEL_PRESETS.find((p) => p.key === bottle.customLabelStyle);
    if (explicit) return explicit;
  }
  if (bottle.temp === 'Donker') return VINTAGE_LABEL_PRESETS[1];
  if (bottle.temp === 'Fris') return VINTAGE_LABEL_PRESETS[3];
  if (bottle.segment.includes('Arabisch') || bottle.segment.includes('Niche')) {
    return VINTAGE_LABEL_PRESETS[2];
  }
  return VINTAGE_LABEL_PRESETS[0];
}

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

function drawTypographyOverlay(
  ctx: CanvasRenderingContext2D,
  bottle: Fragrance,
  preset: VintageLabelPreset
) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.shadowColor = preset.textShadow;
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 1;

  // House header inside cartouche upper region
  ctx.fillStyle = preset.inkHouse;
  const houseText = bottle.house.toUpperCase();
  let houseFont = 22;
  while (houseFont > 14) {
    ctx.font = `700 ${houseFont}px Georgia, "Times New Roman", serif`;
    if (ctx.measureText(houseText).width <= 238) break;
    houseFont -= 1;
  }
  ctx.fillText(houseText, 256, 204, 240);

  // Subtle decorative divider
  ctx.strokeStyle = preset.inkBadge;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(192, 224);
  ctx.lineTo(320, 224);
  ctx.stroke();

  // Fragrance title centered inside the ornate cartouche
  ctx.fillStyle = preset.inkTitle;
  let titleFont = 31;
  ctx.font = `700 ${titleFont}px Georgia, "Times New Roman", serif`;
  let nameLines = wrapLines(ctx, bottle.name, 228, 2);
  if (nameLines.length > 1) {
    titleFont = 26;
    ctx.font = `700 ${titleFont}px Georgia, "Times New Roman", serif`;
    nameLines = wrapLines(ctx, bottle.name, 228, 3);
  }

  const lineHeight = titleFont + 6;
  const blockHeight = nameLines.length * lineHeight;
  const startY = 264 - (blockHeight - lineHeight) / 2;
  nameLines.forEach((line, idx) => {
    ctx.fillText(line, 256, startY + idx * lineHeight, 232);
  });

  // Concentration & archival stamp at bottom of cartouche
  ctx.fillStyle = preset.inkBadge;
  ctx.font = '600 16px "JetBrains Mono", Georgia, serif';
  ctx.fillText(`${bottle.concentration.toUpperCase()} · ATELIER EDITION`, 256, 326, 224);

  ctx.restore();
}

function buildCompositeCanvasTexture(
  bottle: Fragrance,
  preset: VintageLabelPreset,
  maxAnisotropy: number,
  size: number,
  img?: HTMLImageElement
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.save();
    ctx.scale(size / 512, size / 512);

    if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
      const iw = img.naturalWidth;
      const ih = img.naturalHeight;
      const sx = Math.round(iw * preset.cropInset);
      const sy = Math.round(ih * preset.cropInset);
      const sw = Math.max(1, Math.round(iw * (1 - preset.cropInset * 2)));
      const sh = Math.max(1, Math.round(ih * (1 - preset.cropInset * 2)));
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, 512, 512);
    } else {
      ctx.fillStyle = preset.fallbackBg;
      ctx.fillRect(0, 0, 512, 512);
      ctx.strokeStyle = preset.fallbackBorder;
      ctx.lineWidth = 6;
      ctx.strokeRect(20, 20, 472, 472);
      ctx.lineWidth = 2;
      ctx.strokeRect(34, 34, 444, 444);
    }

    drawTypographyOverlay(ctx, bottle, preset);
    ctx.restore();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.max(1, maxAnisotropy);
  texture.needsUpdate = true;
  return texture;
}

export function applyVintageCustomLabelTexture(
  bottle: Fragrance,
  targetMaterial: THREE.MeshStandardMaterial,
  maxAnisotropy: number,
  size: number,
  track: <T extends { dispose: () => void }>(item: T) => T
): void {
  const preset = resolveCustomLabelPreset(bottle);
  targetMaterial.roughness = preset.roughness;
  targetMaterial.metalness = preset.metalness;

  let isDisposed = false;
  track({
    dispose: () => {
      isDisposed = true;
    },
  });

  const cached = imageCache.get(preset.imagePath);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    const tex = track(
      buildCompositeCanvasTexture(bottle, preset, maxAnisotropy, size, cached)
    );
    targetMaterial.map = tex;
    targetMaterial.needsUpdate = true;
    return;
  }

  // Immediate fallback texture on frame 0 so nothing flickers while the high-res scan loads
  const fallbackTex = track(
    buildCompositeCanvasTexture(bottle, preset, maxAnisotropy, size)
  );
  targetMaterial.map = fallbackTex;
  targetMaterial.needsUpdate = true;

  const img = cached || new Image();
  img.crossOrigin = 'anonymous';
  img.referrerPolicy = 'no-referrer';
  if (!cached) {
    imageCache.set(preset.imagePath, img);
  }

  const handleReady = () => {
    if (isDisposed || img.naturalWidth === 0) return;
    const loadedTex = track(
      buildCompositeCanvasTexture(bottle, preset, maxAnisotropy, size, img)
    );
    targetMaterial.map = loadedTex;
    targetMaterial.needsUpdate = true;
  };

  img.addEventListener('load', handleReady, { once: true });
  if (!img.src) {
    img.src = preset.imagePath;
  }
}

export function createLaserEtchedGlassTexture(
  bottle: Fragrance,
  maxAnisotropy: number,
  size = 512,
  accentHex = '#E5D3B3'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.save();
    ctx.scale(size / 512, size / 512);
    ctx.clearRect(0, 0, 512, 512);

    const etchedHeadline = (bottle.customBottleConfig?.etchedText || bottle.name).trim();
    const upperHouse = bottle.house.toUpperCase();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Subtle crisp hairline glow behind laser-etched lettering
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = 5;
    ctx.shadowOffsetY = 1;

    // House watermark above
    ctx.fillStyle = 'rgba(235, 242, 248, 0.78)';
    ctx.font = '500 20px "Montserrat", "Kanit", sans-serif';
    ctx.fillText(upperHouse.slice(0, 22), 256, 174, 380);

    // Primary laser-etched title
    ctx.fillStyle = accentHex;
    let titleSize = 44;
    ctx.font = `600 ${titleSize}px "Kanit", "Montserrat", sans-serif`;
    const lines = wrapLines(ctx, etchedHeadline.toUpperCase(), 400, 2);
    if (lines.length > 1) {
      titleSize = 36;
      ctx.font = `600 ${titleSize}px "Kanit", "Montserrat", sans-serif`;
    }
    const lineHeight = titleSize + 8;
    const startY = 248 - ((lines.length - 1) * lineHeight) / 2;
    lines.forEach((line, idx) => {
      ctx.fillText(line, 256, startY + idx * lineHeight, 410);
    });

    // Subtle concentration stamp near lower glass
    ctx.fillStyle = 'rgba(235, 242, 248, 0.72)';
    ctx.font = '500 18px "JetBrains Mono", monospace';
    ctx.fillText(bottle.concentration.toUpperCase(), 256, 368, 340);

    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

