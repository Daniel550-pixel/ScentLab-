import React, { useMemo, useState } from 'react';
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { Fragrance, OlfactoryRadarAxis } from '../types/fragrance';
import { computeOlfactoryRadarProfile } from '../utils/layeringEngine';

interface ScentProfileChartProps {
  bottle: Fragrance;
  partner: Fragrance | null;
}

interface RadarChartDatum {
  axisKey: OlfactoryRadarAxis['key'];
  subject: string;
  fullLabel: string;
  base: number;
  partner?: number;
  blend?: number;
  baseNotes: string[];
  partnerNotes: string[];
}

const AXIS_ENGLISH_LABELS: Record<OlfactoryRadarAxis['key'], string> = {
  citrus: 'Citrus',
  woody: 'Woody',
  floral: 'Floral',
  spicy: 'Spicy',
  sweet: 'Sweet',
  smoky: 'Smoky',
};

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    payload?: RadarChartDatum;
  }>;
  bottleName: string;
  partnerName: string | null;
  hasPartnerData: boolean;
}

const ScentProfileTooltip: React.FC<CustomTooltipProps> = ({
  active,
  payload,
  bottleName,
  partnerName,
  hasPartnerData,
}) => {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  return (
    <div className="rounded-2xl bg-[#0C0C0C]/95 border border-[#D7E2EA]/30 px-3 py-2.5 shadow-xl text-[11px] max-w-[240px]">
      <div className="font-mono font-semibold text-[#D7E2EA] mb-1.5">
        {row.subject} · {row.fullLabel}
      </div>

      <div className="space-y-1 font-mono">
        <div className="flex items-center justify-between gap-3">
          <span className="text-[#BBCCD7] truncate">{bottleName}</span>
          <span className="text-[#D7E2EA] tabular-nums">{row.base}/10</span>
        </div>

        {hasPartnerData && partnerName && typeof row.partner === 'number' && (
          <div className="flex items-center justify-between gap-3">
            <span className="text-purple-300 truncate">{partnerName}</span>
            <span className="text-purple-100 tabular-nums">{row.partner}/10</span>
          </div>
        )}

        {hasPartnerData && typeof row.blend === 'number' && (
          <div className="flex items-center justify-between gap-3 pt-1 border-t border-[#D7E2EA]/16">
            <span className="text-emerald-300">Blend-balans</span>
            <span className="text-emerald-100 font-semibold tabular-nums">{row.blend}/10</span>
          </div>
        )}
      </div>

      {(row.baseNotes.length > 0 || row.partnerNotes.length > 0) && (
        <div className="mt-2 pt-1.5 border-t border-[#D7E2EA]/16 text-[10px] text-[#BBCCD7]/80 space-y-0.5">
          {row.baseNotes.length > 0 && (
            <div>
              <span className="text-[#D7E2EA]">Basis: </span>
              {row.baseNotes.join(', ')}
            </div>
          )}
          {row.partnerNotes.length > 0 && (
            <div>
              <span className="text-purple-300">Partner: </span>
              {row.partnerNotes.join(', ')}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export const ScentProfileChart: React.FC<ScentProfileChartProps> = ({
  bottle,
  partner,
}) => {
  const [showBlendOverlay, setShowBlendOverlay] = useState(true);

  const baseProfile = useMemo(() => computeOlfactoryRadarProfile(bottle), [bottle]);
  const partnerProfile = useMemo(
    () => (partner ? computeOlfactoryRadarProfile(partner) : null),
    [partner]
  );

  const hasPartnerData = Boolean(partner && partnerProfile?.known);

  const chartData: RadarChartDatum[] = useMemo(() => {
    if (!baseProfile.known) return [];

    const weightBase = Math.max(1, bottle.concWeight || 2);
    const weightPartner = Math.max(1, partner?.concWeight || 2);

    return baseProfile.axes.map((baseAxis) => {
      const partnerAxis = partnerProfile?.known
        ? partnerProfile.axes.find((p) => p.key === baseAxis.key)
        : undefined;

      let blendScore: number | undefined;
      if (partnerAxis) {
        const weightedAvg =
          (baseAxis.score * weightBase + partnerAxis.score * weightPartner) /
          (weightBase + weightPartner);
        const bridgeSynergy = baseAxis.score > 0 && partnerAxis.score > 0 ? 0.7 : 0;
        blendScore = Math.round(Math.min(10, weightedAvg + bridgeSynergy) * 10) / 10;
      }

      return {
        axisKey: baseAxis.key,
        subject: AXIS_ENGLISH_LABELS[baseAxis.key],
        fullLabel: baseAxis.label,
        base: baseAxis.score,
        partner: partnerAxis ? partnerAxis.score : undefined,
        blend: blendScore,
        baseNotes: baseAxis.matchedNotes,
        partnerNotes: partnerAxis?.matchedNotes ?? [],
      };
    });
  }, [baseProfile, partnerProfile, bottle.concWeight, partner?.concWeight]);

  const blendBalanceSummary = useMemo(() => {
    if (!hasPartnerData || chartData.length === 0) return null;

    const sortedBlend = [...chartData].sort((a, b) => (b.blend ?? 0) - (a.blend ?? 0));
    const topAxis = sortedBlend[0];
    const secondAxis = sortedBlend[1];
    const activeFamilies = sortedBlend.filter((d) => (d.blend ?? 0) >= 2.5).length;

    if (!topAxis || (topAxis.blend ?? 0) === 0) return null;

    const bridgeAxes = chartData.filter((d) => d.base > 0 && (d.partner ?? 0) > 0);

    return {
      dominantText:
        secondAxis && (secondAxis.blend ?? 0) >= 2.5
          ? `${topAxis.subject} (${topAxis.blend}) & ${secondAxis.subject} (${secondAxis.blend})`
          : `${topAxis.subject} (${topAxis.blend}/10)`,
      bridgeText:
        bridgeAxes.length > 0
          ? `Gedeelde balansassen: ${bridgeAxes.map((d) => d.subject).join(', ')}`
          : 'Contrastcombinatie zonder overlappende hoofdas',
      spreadText:
        activeFamilies >= 4
          ? 'Breed gelaagd profiel'
          : activeFamilies >= 2
          ? 'Gerichte tweeledige balans'
          : 'Monoliet / gefocust profiel',
    };
  }, [chartData, hasPartnerData]);

  return (
    <div className="rounded-2xl bg-[#0C0C0C] border border-[#D7E2EA]/16 p-4 flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#D7E2EA]/14">
        <div className="min-w-0">
          <div className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#BBCCD7]/75">
            ScentProfileChart · Blend-balans (Recharts)
          </div>
          <div className="text-xs font-medium text-[#D7E2EA] truncate">
            {hasPartnerData && partner
              ? `${bottle.name} × ${partner.name}`
              : `${bottle.house} ${bottle.name}`}
          </div>
        </div>

        {hasPartnerData && (
          <button
            type="button"
            onClick={() => setShowBlendOverlay((prev) => !prev)}
            className={`px-3 py-1 rounded-full text-[11px] font-mono border transition whitespace-nowrap shrink-0 ${
              showBlendOverlay
                ? 'bg-emerald-400/15 border-emerald-400/50 text-emerald-200'
                : 'bg-[#141414] border-[#D7E2EA]/25 text-[#BBCCD7] hover:text-[#D7E2EA]'
            }`}
          >
            {showBlendOverlay ? 'Blend-balans: Aan' : 'Blend-balans: Uit'}
          </button>
        )}
      </div>

      {/* Legend row */}
      <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono">
        <span className="inline-flex items-center gap-1.5 text-[#D7E2EA]">
          <span className="w-2.5 h-2.5 rounded-sm bg-[#BBCCD7]/70 border border-[#BBCCD7]" />
          <span className="truncate max-w-[145px]">{bottle.name}</span>
        </span>

        {partner && (
          <span className="inline-flex items-center gap-1.5 text-purple-300">
            <span className="w-2.5 h-2.5 rounded-sm bg-purple-400/60 border border-purple-300" />
            <span className="truncate max-w-[145px]">
              {partner.name}
              {!hasPartnerData ? ' (noten onbekend)' : ''}
            </span>
          </span>
        )}

        {hasPartnerData && showBlendOverlay && (
          <span className="inline-flex items-center gap-1.5 text-emerald-300">
            <span className="w-3 h-0 border-t-2 border-emerald-400" />
            <span>Blend-balans</span>
          </span>
        )}
      </div>

      {!baseProfile.known ? (
        <div className="py-5 px-3 text-center text-xs text-[#646973]">
          Geurnoten ontbreken in het bronbestand voor {bottle.house} {bottle.name}; geen
          radarprofiel gegenereerd.
        </div>
      ) : (
        <>
          <div className="w-full h-[240px] min-w-0">
            <ResponsiveContainer width="100%" height={240}>
              <RadarChart cx="50%" cy="50%" outerRadius="72%" data={chartData}>
                <PolarGrid stroke="rgba(215, 226, 234, 0.16)" strokeDasharray="3 3" />
                <PolarAngleAxis
                  dataKey="subject"
                  tick={{
                    fill: '#D7E2EA',
                    fontSize: 11,
                    fontFamily: 'JetBrains Mono, ui-monospace, monospace',
                  }}
                />
                <PolarRadiusAxis
                  angle={30}
                  domain={[0, 10]}
                  tickCount={4}
                  tick={{
                    fill: 'rgba(187, 204, 215, 0.5)',
                    fontSize: 9,
                    fontFamily: 'JetBrains Mono, ui-monospace, monospace',
                  }}
                  axisLine={false}
                />

                <Radar
                  name={bottle.name}
                  dataKey="base"
                  stroke="#BBCCD7"
                  strokeWidth={2}
                  fill="#BBCCD7"
                  fillOpacity={0.24}
                />

                {hasPartnerData && partner && (
                  <Radar
                    name={partner.name}
                    dataKey="partner"
                    stroke="#C084FC"
                    strokeWidth={1.8}
                    strokeDasharray="4 3"
                    fill="#C084FC"
                    fillOpacity={0.16}
                  />
                )}

                {hasPartnerData && showBlendOverlay && (
                  <Radar
                    name="Blend-balans"
                    dataKey="blend"
                    stroke="#34D399"
                    strokeWidth={2.2}
                    fill="#34D399"
                    fillOpacity={0.14}
                  />
                )}

                <Tooltip
                  content={
                    <ScentProfileTooltip
                      bottleName={bottle.name}
                      partnerName={partner?.name ?? null}
                      hasPartnerData={hasPartnerData}
                    />
                  }
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          {partner && !hasPartnerData && (
            <div className="text-[11px] font-mono text-[#646973]">
              Partnernoten ontbreken in bron voor {partner.house} {partner.name} — blend-balans
              vereist noten voor beide flessen.
            </div>
          )}

          {blendBalanceSummary && (
            <div className="pt-2 border-t border-[#D7E2EA]/14 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] font-mono text-[#BBCCD7]">
              <span>
                Zwaartepunt:{' '}
                <strong className="text-emerald-300 font-semibold">
                  {blendBalanceSummary.dominantText}
                </strong>
              </span>
              <span>{blendBalanceSummary.bridgeText}</span>
              <span className="text-[#D7E2EA]/80">{blendBalanceSummary.spreadText}</span>
            </div>
          )}
        </>
      )}
    </div>
  );
};
