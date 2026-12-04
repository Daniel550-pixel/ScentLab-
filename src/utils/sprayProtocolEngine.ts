import { CONCENTRATION_STANDARDS } from '../data/excelDatabase';
import { ConcentrationStandard, Fragrance } from '../types/fragrance';

export type PulsePointId = 'neck' | 'behind_ears' | 'wrist' | 'chest';
export type WearSetting = 'kantoor' | 'dagelijks' | 'avond';

export interface PulsePointDefinition {
  id: PulsePointId;
  label: string;
  englishLabel: string;
  anatomyHint: string;
  heatFactor: number; // >1 = warmer / stronger projection
  longevityBonusHours: number;
  sprayCapacity: number; // max comfortable sprays on this zone
  idealForLayer: 'base' | 'top' | 'both';
}

export const PULSE_POINTS: PulsePointDefinition[] = [
  {
    id: 'neck',
    label: 'Hals',
    englishLabel: 'Neck',
    anatomyHint: 'Zijkanten van de hals & halsslagader — hoge luchtstroom voor directe projectie.',
    heatFactor: 1.22,
    longevityBonusHours: 0.4,
    sprayCapacity: 2,
    idealForLayer: 'top',
  },
  {
    id: 'behind_ears',
    label: 'Achter de oren',
    englishLabel: 'Behind Ears',
    anatomyHint: 'Warm mastoïd-pulspunt achter beide oorlellen — intieme sillage en schone lift.',
    heatFactor: 1.15,
    longevityBonusHours: 0.9,
    sprayCapacity: 2,
    idealForLayer: 'top',
  },
  {
    id: 'wrist',
    label: 'Polsen',
    englishLabel: 'Wrist',
    anatomyHint: 'Binnenzijde polsen — gecontroleerd vernevelen en nooit droogwrijven.',
    heatFactor: 1.0,
    longevityBonusHours: 0.2,
    sprayCapacity: 2,
    idealForLayer: 'both',
  },
  {
    id: 'chest',
    label: 'Borstbeen',
    englishLabel: 'Chest',
    anatomyHint: 'Warme kern onder kleding — vertraagt verdamping voor maximale draagduur.',
    heatFactor: 1.08,
    longevityBonusHours: 1.6,
    sprayCapacity: 2,
    idealForLayer: 'base',
  },
];

export interface PulsePointAllocation {
  point: PulsePointDefinition;
  sprays: number;
  assignedFragranceName: string;
  assignedRole: 'Enkel' | 'Laag 1 (Basis)' | 'Laag 2 (Toplaag)';
}

export interface SprayProtocolCalculation {
  standard: ConcentrationStandard;
  baselineLongevityHours: number;
  effectiveLongevityHours: number;
  longevitySourceLabel: string;
  recommendedTotalSprays: number;
  baseSprays: number;
  partnerSprays: number;
  allocations: PulsePointAllocation[];
  projectionLevel: 'Subtiel' | 'Gebalanceerd' | 'Sterk' | 'Intens';
  cautionNote: string | null;
}

const CONCENTRATION_BASE_HOURS: Record<string, number> = {
  EDC: 2.0,
  EDT: 4.5,
  EDP: 8.0,
  PARFUM: 11.0,
  EXTRAIT: 14.5,
  ELIXIR: 15.0,
};

const CONCENTRATION_BASE_SPRAYS: Record<string, number> = {
  EDC: 6,
  EDT: 5,
  EDP: 4,
  PARFUM: 3,
  EXTRAIT: 2,
  ELIXIR: 2,
};

export function resolveConcentrationStandard(concentration: string): {
  codeKey: string;
  standard: ConcentrationStandard;
} {
  const upper = concentration.toUpperCase();
  if (upper.includes('ELIXIR')) {
    return {
      codeKey: 'ELIXIR',
      standard: CONCENTRATION_STANDARDS.find((c) => c.code === 'Extrait') ?? CONCENTRATION_STANDARDS[4],
    };
  }
  if (upper.includes('EXTRAIT')) {
    return {
      codeKey: 'EXTRAIT',
      standard: CONCENTRATION_STANDARDS.find((c) => c.code === 'Extrait') ?? CONCENTRATION_STANDARDS[4],
    };
  }
  if (upper.includes('PARFUM') && !upper.includes('EAU DE')) {
    return {
      codeKey: 'PARFUM',
      standard: CONCENTRATION_STANDARDS.find((c) => c.code === 'Parfum') ?? CONCENTRATION_STANDARDS[3],
    };
  }
  if (upper.includes('EDP') || upper.includes('EAU DE PARFUM')) {
    return {
      codeKey: 'EDP',
      standard: CONCENTRATION_STANDARDS.find((c) => c.code === 'EDP') ?? CONCENTRATION_STANDARDS[2],
    };
  }
  if (upper.includes('EDC') || upper.includes('COLOGNE')) {
    return {
      codeKey: 'EDC',
      standard: CONCENTRATION_STANDARDS.find((c) => c.code === 'EDC') ?? CONCENTRATION_STANDARDS[0],
    };
  }
  return {
    codeKey: 'EDT',
    standard: CONCENTRATION_STANDARDS.find((c) => c.code === 'EDT') ?? CONCENTRATION_STANDARDS[1],
  };
}

export function calculateSprayProtocol(params: {
  bottle: Fragrance;
  partner: Fragrance | null;
  selectedPoints: PulsePointId[];
  setting: WearSetting;
  journalAvgLongevity: number | null;
}): SprayProtocolCalculation {
  const { bottle, partner, selectedPoints, setting, journalAvgLongevity } = params;
  const { codeKey, standard } = resolveConcentrationStandard(bottle.concentration);

  // Baseline longevity from ConcentrationStandard (+ heaviness adjustment if known, or journal average)
  let stdHours = CONCENTRATION_BASE_HOURS[codeKey] ?? 6;
  if (bottle.heaviness !== null) {
    stdHours += (bottle.heaviness - 5.5) * 0.45;
  }
  stdHours = Math.max(1.5, Math.round(stdHours * 10) / 10);

  const baselineLongevityHours =
    journalAvgLongevity !== null
      ? Math.round((journalAvgLongevity * 0.65 + stdHours * 0.35) * 10) / 10
      : stdHours;

  const longevitySourceLabel =
    journalAvgLongevity !== null
      ? `Logboek (${journalAvgLongevity}u) + ${standard.code} (${standard.longevityNote.split('(')[0].trim()})`
      : bottle.heaviness !== null
      ? `${standard.code} (${standard.oilRange}) + zwaarte ${bottle.heaviness}/10`
      : `${standard.code} standaard (${standard.oilRange}; zwaarte onbekend)`;

  // Target spray budget based on concentration, heaviness & setting
  let targetSprays = CONCENTRATION_BASE_SPRAYS[codeKey] ?? 4;
  if (bottle.heaviness !== null) {
    if (bottle.heaviness >= 9) targetSprays = Math.min(targetSprays, 2);
    else if (bottle.heaviness >= 7) targetSprays = Math.min(targetSprays, 3);
    else if (bottle.heaviness <= 4) targetSprays = Math.max(targetSprays, 5);
  }

  if (setting === 'kantoor') targetSprays = Math.max(1, targetSprays - 1);
  if (setting === 'avond') targetSprays = Math.min(8, targetSprays + 1);

  const activeDefs = PULSE_POINTS.filter((p) => selectedPoints.includes(p.id));
  if (activeDefs.length === 0) {
    return {
      standard,
      baselineLongevityHours,
      effectiveLongevityHours: 0,
      longevitySourceLabel,
      recommendedTotalSprays: 0,
      baseSprays: 0,
      partnerSprays: 0,
      allocations: [],
      projectionLevel: 'Subtiel',
      cautionNote: 'Selecteer minimaal één pulspunt op de 3D-mannequin om sprays te berekenen.',
    };
  }

  const maxCapacity = activeDefs.reduce((acc, p) => acc + p.sprayCapacity, 0);
  const finalTotalSprays = Math.max(
    activeDefs.length === 1 ? 1 : Math.min(activeDefs.length, targetSprays),
    Math.min(targetSprays, maxCapacity)
  );

  // Determine Layer 1 (heavier) vs Layer 2 (lighter) if partner is present
  let layerFirst = bottle;
  let layerSecond: Fragrance | null = partner;
  if (partner) {
    const scoreA = bottle.concWeight * 2 + (bottle.heaviness ?? 5);
    const scoreB = partner.concWeight * 2 + (partner.heaviness ?? 5);
    if (scoreB > scoreA) {
      layerFirst = partner;
      layerSecond = bottle;
    }
  }

  // Distribute finalTotalSprays across active pulse points
  const counts: Record<PulsePointId, number> = {
    neck: 0,
    behind_ears: 0,
    wrist: 0,
    chest: 0,
  };

  let remaining = finalTotalSprays;
  // Pass 1: allocate 1 spray to each chosen point (up to remaining)
  for (const def of activeDefs) {
    if (remaining <= 0) break;
    counts[def.id] = 1;
    remaining -= 1;
  }
  // Pass 2: distribute extra sprays prioritizing neck -> behind_ears -> wrist -> chest
  const priorityOrder: PulsePointId[] = ['neck', 'behind_ears', 'wrist', 'chest'];
  while (remaining > 0) {
    let added = false;
    for (const id of priorityOrder) {
      const def = activeDefs.find((p) => p.id === id);
      if (def && counts[id] < def.sprayCapacity && remaining > 0) {
        counts[id] += 1;
        remaining -= 1;
        added = true;
      }
    }
    if (!added) break;
  }

  let baseSprays = 0;
  let partnerSprays = 0;

  const allocations: PulsePointAllocation[] = activeDefs
    .filter((def) => counts[def.id] > 0)
    .map((def) => {
      const sprayCount = counts[def.id];
      if (!partner || !layerSecond) {
        baseSprays += sprayCount;
        return {
          point: def,
          sprays: sprayCount,
          assignedFragranceName: `${bottle.house} ${bottle.name}`,
          assignedRole: 'Enkel',
        };
      }

      // Layering assignment: chest & behind_ears favor heavier base layer; neck & wrist favor lighter top layer
      const useFirstLayer =
        def.id === 'chest' ||
        (def.id === 'behind_ears' && !activeDefs.some((d) => d.id === 'chest'));
      const assignedFrag = useFirstLayer ? layerFirst : layerSecond;
      const role: PulsePointAllocation['assignedRole'] = useFirstLayer
        ? 'Laag 1 (Basis)'
        : 'Laag 2 (Toplaag)';

      if (assignedFrag.id === bottle.id) baseSprays += sprayCount;
      else partnerSprays += sprayCount;

      return {
        point: def,
        sprays: sprayCount,
        assignedFragranceName: `${assignedFrag.house} ${assignedFrag.name}`,
        assignedRole: role,
      };
    });

  // Effective longevity rises slightly with chest/behind_ears anchoring
  const longevityBonus = activeDefs.reduce((acc, p) => acc + p.longevityBonusHours * 0.55, 0);
  const effectiveLongevityHours = Math.round(
    Math.min(24, baselineLongevityHours + longevityBonus) * 10
  ) / 10;

  const avgHeat =
    activeDefs.reduce((acc, p) => acc + p.heatFactor, 0) / activeDefs.length;
  const projectionScore =
    finalTotalSprays * avgHeat * (0.75 + bottle.concWeight * 0.14);

  const projectionLevel: SprayProtocolCalculation['projectionLevel'] =
    projectionScore >= 7.5
      ? 'Intens'
      : projectionScore >= 5.2
      ? 'Sterk'
      : projectionScore >= 3.2
      ? 'Gebalanceerd'
      : 'Subtiel';

  let cautionNote: string | null = null;
  if ((bottle.heaviness ?? 0) >= 8 && finalTotalSprays >= 4 && setting === 'kantoor') {
    cautionNote =
      'Let op: zware concentratie op meerdere warme punten kan binnenshuis dominant overkomen.';
  } else if (selectedPoints.includes('wrist')) {
    cautionNote =
      'Tip: laat de polsen aan de lucht drogen zonder tegen elkaar te wrijven om topnoten intact te houden.';
  }

  return {
    standard,
    baselineLongevityHours,
    effectiveLongevityHours,
    longevitySourceLabel,
    recommendedTotalSprays: finalTotalSprays,
    baseSprays,
    partnerSprays,
    allocations,
    projectionLevel,
    cautionNote,
  };
}
