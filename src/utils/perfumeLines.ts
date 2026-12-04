import { Fragrance } from '../types/fragrance';
import { getNoteMeta, NoteMeta } from './layeringEngine';

export interface PerfumeLineGroup {
  key: string;
  label: string;
  segment: string;
  bottles: Fragrance[];
  accentTint: string;
  knownNotesCount: number;
}

export interface BottleVisualPalette {
  primaryGlow: string;
  secondaryGlow: string;
  tertiaryGlow: string;
  inkAccent: string;
  ringStroke: string;
  noteDetails: Array<{
    note: string;
    meta: NoteMeta;
  }>;
}

function parseHexRgb(hex: string): [number, number, number] | null {
  const clean = hex.trim().replace('#', '');
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b) ? null : [r, g, b];
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b) ? null : [r, g, b];
  }
  return null;
}

function toHex(r: number, g: number, b: number): string {
  const clampByte = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clampByte(r), clampByte(g), clampByte(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

export function mixHexColors(hexA: string, hexB: string, t: number): string {
  const a = parseHexRgb(hexA);
  const b = parseHexRgb(hexB);
  if (!a || !b) return hexA;
  const k = Math.max(0, Math.min(1, t));
  return toHex(
    a[0] + (b[0] - a[0]) * k,
    a[1] + (b[1] - a[1]) * k,
    a[2] + (b[2] - a[2]) * k
  );
}

function getTempFallbackGlow(bottle: Fragrance): string {
  if (bottle.temp === 'Fris') return '#38BDF8';
  if (bottle.temp === 'Warm') return '#F59E0B';
  if (bottle.temp === 'Donker') return '#9333EA';
  if (bottle.temp === 'Gebalanceerd') return '#60A5FA';
  return '#BBCCD7';
}

export function resolveBottleVisualPalette(bottle: Fragrance): BottleVisualPalette {
  const noteDetails = (bottle.notes || []).slice(0, 6).map((note, idx) => ({
    note,
    meta: getNoteMeta(note, idx),
  }));

  const fallbackGlow = getTempFallbackGlow(bottle);
  const primaryGlow =
    bottle.sensoryMetadata?.colors[0] ||
    bottle.tint ||
    noteDetails[0]?.meta.color ||
    fallbackGlow;

  const secondaryGlow =
    bottle.sensoryMetadata?.colors[1] ||
    noteDetails[0]?.meta.color ||
    mixHexColors(primaryGlow, fallbackGlow, 0.45);

  const tertiaryGlow =
    bottle.sensoryMetadata?.colors[2] ||
    noteDetails[2]?.meta.color ||
    noteDetails[1]?.meta.color ||
    mixHexColors(primaryGlow, '#BBCCD7', 0.35);

  // Lift dark/saturated tints toward pale editorial pastel so fragrance titles always pass WCAG AA on #0C0C0C
  const inkAccent = mixHexColors(primaryGlow, '#E8EFF4', 0.48);
  const ringStroke = mixHexColors(primaryGlow, '#D7E2EA', 0.52);

  return {
    primaryGlow,
    secondaryGlow,
    tertiaryGlow,
    inkAccent,
    ringStroke,
    noteDetails,
  };
}

export function buildPerfumeLines(allBottles: Fragrance[]): PerfumeLineGroup[] {
  const catalog = allBottles.filter((b) => !b.isPartnerOnly);
  const byHouse = new Map<string, Fragrance[]>();

  for (const bottle of catalog) {
    const houseName = bottle.house.trim() || 'Eigen Atelier';
    const list = byHouse.get(houseName);
    if (list) {
      list.push(bottle);
    } else {
      byHouse.set(houseName, [bottle]);
    }
  }

  const houseGroups: PerfumeLineGroup[] = Array.from(byHouse.entries())
    .map(([house, bottles]) => {
      const sortedBottles = [...bottles].sort((a, b) => {
        if (a.concWeight !== b.concWeight) return a.concWeight - b.concWeight;
        return a.name.localeCompare(b.name, 'nl');
      });

      const knownNotesCount = sortedBottles.reduce(
        (acc, item) => acc + (item.notes.length > 0 ? 1 : 0),
        0
      );

      return {
        key: house,
        label: house,
        segment: sortedBottles[0]?.segment || 'Overig',
        bottles: sortedBottles,
        accentTint: sortedBottles[0]?.tint || '#BBCCD7',
        knownNotesCount,
      };
    })
    .sort((a, b) => {
      // Multi-bottle perfume lines first (richest carousel selection), then alphabetically
      const aMulti = a.bottles.length > 1 ? 1 : 0;
      const bMulti = b.bottles.length > 1 ? 1 : 0;
      if (aMulti !== bMulti) return bMulti - aMulti;
      if (a.bottles.length !== b.bottles.length) {
        return b.bottles.length - a.bottles.length;
      }
      return a.label.localeCompare(b.label, 'nl');
    });

  const allGroup: PerfumeLineGroup = {
    key: 'ALL',
    label: 'Alle Parfumlijnen',
    segment: 'Volledige Vitrine',
    bottles: catalog,
    accentTint: '#BBCCD7',
    knownNotesCount: catalog.filter((b) => b.notes.length > 0).length,
  };

  return [allGroup, ...houseGroups];
}
