import { SprayZoneAllocation } from '../types/fragrance';

export function buildAllocationFromCounts(
  anchorSprays: number,
  topLiftSprays: number
): SprayZoneAllocation {
  const safeBase = Number.isFinite(anchorSprays)
    ? Math.max(0, Math.min(4, Math.floor(anchorSprays)))
    : 0;
  const safeTop = Number.isFinite(topLiftSprays)
    ? Math.max(0, Math.min(6, Math.floor(topLiftSprays)))
    : 0;
  return {
    chest: { baseSprays: safeBase, topSprays: 0 },
    collarbone_l: { baseSprays: 0, topSprays: safeTop >= 1 ? 1 : 0 },
    collarbone_r: { baseSprays: 0, topSprays: safeTop >= 2 ? 1 : 0 },
    neck_l: { baseSprays: 0, topSprays: Math.min(4, Math.max(0, safeTop - 2)) },
    neck_r: { baseSprays: 0, topSprays: 0 },
    nape: { baseSprays: 0, topSprays: 0 },
    wrist_l: { baseSprays: 0, topSprays: 0 },
    wrist_r: { baseSprays: 0, topSprays: 0 },
  };
}

export function countAllocatedSprays(allocation: SprayZoneAllocation): {
  baseSprays: number;
  topSprays: number;
} {
  return Object.values(allocation).reduce(
    (total, zone) => ({
      baseSprays: total.baseSprays + zone.baseSprays,
      topSprays: total.topSprays + zone.topSprays,
    }),
    { baseSprays: 0, topSprays: 0 }
  );
}
