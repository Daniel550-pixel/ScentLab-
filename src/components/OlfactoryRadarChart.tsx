import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import { Fragrance, OlfactoryRadarAxis } from '../types/fragrance';
import { computeOlfactoryRadarProfile } from '../utils/layeringEngine';

interface OlfactoryRadarChartProps {
  bottle: Fragrance;
  partner: Fragrance | null;
}

const GRID_LEVELS = [2, 4, 6, 8, 10];
const CHART_WIDTH = 320;
const CHART_HEIGHT = 290;
const CENTER_X = CHART_WIDTH / 2;
const CENTER_Y = CHART_HEIGHT / 2;
const RADIUS = 92;

export const OlfactoryRadarChart: React.FC<OlfactoryRadarChartProps> = ({
  bottle,
  partner,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [hoveredAxisKey, setHoveredAxisKey] = useState<OlfactoryRadarAxis['key'] | null>(null);

  const baseProfile = useMemo(() => computeOlfactoryRadarProfile(bottle), [bottle]);
  const partnerProfile = useMemo(
    () => (partner ? computeOlfactoryRadarProfile(partner) : null),
    [partner]
  );

  useEffect(() => {
    setHoveredAxisKey(null);
  }, [bottle.id, partner?.id]);

  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl || !baseProfile.known || baseProfile.axes.length === 0) {
      return;
    }

    const svg = d3.select(svgEl);
    svg.selectAll('*').remove();

    const axes = baseProfile.axes;
    const totalAxes = axes.length;
    const angleSlice = (Math.PI * 2) / totalAxes;

    const rScale = d3.scaleLinear<number, number>().domain([0, 10]).range([0, RADIUS]);

    const defs = svg.append('defs');

    const steelGradient = defs
      .append('radialGradient')
      .attr('id', 'scentlab-radar-steel')
      .attr('cx', '50%')
      .attr('cy', '50%')
      .attr('r', '55%');
    steelGradient
      .append('stop')
      .attr('offset', '0%')
      .attr('stop-color', '#D7E2EA')
      .attr('stop-opacity', 0.36);
    steelGradient
      .append('stop')
      .attr('offset', '100%')
      .attr('stop-color', '#646973')
      .attr('stop-opacity', 0.14);

    const glowFilter = defs
      .append('filter')
      .attr('id', 'scentlab-radar-glow')
      .attr('x', '-25%')
      .attr('y', '-25%')
      .attr('width', '150%')
      .attr('height', '150%');
    glowFilter
      .append('feGaussianBlur')
      .attr('stdDeviation', '2.5')
      .attr('result', 'blur');
    const feMerge = glowFilter.append('feMerge');
    feMerge.append('feMergeNode').attr('in', 'blur');
    feMerge.append('feMergeNode').attr('in', 'SourceGraphic');

    const root = svg
      .append('g')
      .attr('transform', `translate(${CENTER_X}, ${CENTER_Y})`);

    const radialLine = d3
      .lineRadial<{ angle: number; value: number }>()
      .angle((d) => d.angle)
      .radius((d) => rScale(d.value))
      .curve(d3.curveLinearClosed);

    // Concentric hexagonal grid rings
    const gridGroup = root.append('g').attr('class', 'radar-grid');
    GRID_LEVELS.forEach((level, idx) => {
      const ringData = axes.map((_, i) => ({
        angle: i * angleSlice,
        value: level,
      }));
      gridGroup
        .append('path')
        .datum(ringData)
        .attr('d', radialLine)
        .attr(
          'fill',
          idx === GRID_LEVELS.length - 1 ? 'rgba(215, 226, 234, 0.03)' : 'none'
        )
        .attr(
          'stroke',
          idx === GRID_LEVELS.length - 1
            ? 'rgba(215, 226, 234, 0.28)'
            : 'rgba(215, 226, 234, 0.12)'
        )
        .attr('stroke-width', idx === GRID_LEVELS.length - 1 ? 1.1 : 0.85)
        .attr('stroke-dasharray', idx < GRID_LEVELS.length - 1 ? '2,3' : null);

      if (level % 2 === 0) {
        gridGroup
          .append('text')
          .attr('x', 4)
          .attr('y', -rScale(level) + 3)
          .attr('fill', 'rgba(187, 204, 215, 0.48)')
          .attr('font-size', '8.5px')
          .attr('font-family', 'JetBrains Mono, ui-monospace, monospace')
          .text(String(level));
      }
    });

    // Radial spokes & outer labels
    const axisGroup = root.append('g').attr('class', 'radar-axes');
    axes.forEach((axis, i) => {
      const angle = i * angleSlice;
      const sinA = Math.sin(angle);
      const cosA = -Math.cos(angle);
      const outerX = rScale(10) * sinA;
      const outerY = rScale(10) * cosA;
      const isHovered = hoveredAxisKey === axis.key;

      axisGroup
        .append('line')
        .attr('x1', 0)
        .attr('y1', 0)
        .attr('x2', outerX)
        .attr('y2', outerY)
        .attr(
          'stroke',
          isHovered ? 'rgba(215, 226, 234, 0.8)' : 'rgba(215, 226, 234, 0.16)'
        )
        .attr('stroke-width', isHovered ? 1.4 : 0.9);

      const labelRadius = RADIUS + 20;
      const labelX = labelRadius * sinA;
      const labelY = labelRadius * cosA;

      const textAnchor =
        Math.abs(sinA) < 0.15 ? 'middle' : sinA > 0 ? 'start' : 'end';

      const labelEl = axisGroup
        .append('text')
        .attr('x', labelX)
        .attr('y', labelY + (cosA > 0.7 ? 7 : cosA < -0.7 ? -2 : 3))
        .attr('text-anchor', textAnchor)
        .attr('fill', isHovered ? '#ffffff' : 'rgba(215, 226, 234, 0.78)')
        .attr('font-size', '10.5px')
        .attr('font-weight', isHovered ? '700' : '500')
        .attr('font-family', 'JetBrains Mono, ui-monospace, monospace')
        .style('cursor', 'pointer')
        .text(axis.shortLabel);

      labelEl
        .on('mouseenter', () => setHoveredAxisKey(axis.key))
        .on('mouseleave', () => setHoveredAxisKey(null));
    });

    // Partner overlay polygon
    if (partnerProfile?.known && partnerProfile.axes.length === totalAxes) {
      const partnerPoints = partnerProfile.axes.map((ax, i) => ({
        angle: i * angleSlice,
        value: ax.score,
        axis: ax,
      }));

      const partnerGroup = root.append('g').attr('class', 'radar-partner');
      partnerGroup
        .append('path')
        .datum(partnerPoints)
        .attr('d', radialLine)
        .attr('fill', 'rgba(192, 132, 252, 0.14)')
        .attr('stroke', '#C084FC')
        .attr('stroke-width', 1.7)
        .attr('stroke-dasharray', '4,3');

      partnerGroup
        .selectAll('circle.partner-node')
        .data(partnerPoints)
        .enter()
        .append('circle')
        .attr('class', 'partner-node')
        .attr('cx', (d) => rScale(d.value) * Math.sin(d.angle))
        .attr('cy', (d) => -rScale(d.value) * Math.cos(d.angle))
        .attr('r', (d) => (hoveredAxisKey === d.axis.key ? 4 : 2.6))
        .attr('fill', '#C084FC')
        .attr('stroke', '#0C0C0C')
        .attr('stroke-width', 1);
    }

    // Primary fragrance polygon
    const basePoints = axes.map((ax, i) => ({
      angle: i * angleSlice,
      value: ax.score,
      axis: ax,
    }));

    const baseGroup = root.append('g').attr('class', 'radar-base');
    baseGroup
      .append('path')
      .datum(basePoints)
      .attr('d', radialLine)
      .attr('fill', 'url(#scentlab-radar-steel)')
      .attr('stroke', '#BBCCD7')
      .attr('stroke-width', 2)
      .attr('filter', 'url(#scentlab-radar-glow)');

    // Interactive vertex nodes
    baseGroup
      .selectAll('circle.base-node')
      .data(basePoints)
      .enter()
      .append('circle')
      .attr('class', 'base-node')
      .attr('cx', (d) => rScale(d.value) * Math.sin(d.angle))
      .attr('cy', (d) => -rScale(d.value) * Math.cos(d.angle))
      .attr('r', (d) => (hoveredAxisKey === d.axis.key ? 5.5 : 3.6))
      .attr('fill', (d) => (d.value > 0 ? '#D7E2EA' : '#3f444d'))
      .attr('stroke', '#0C0C0C')
      .attr('stroke-width', 1.4)
      .style('cursor', 'pointer')
      .on('mouseenter', (_, d) => setHoveredAxisKey(d.axis.key))
      .on('mouseleave', () => setHoveredAxisKey(null));
  }, [baseProfile, partnerProfile, hoveredAxisKey]);

  const hoveredBaseAxis = useMemo(
    () => baseProfile.axes.find((a) => a.key === hoveredAxisKey) ?? null,
    [baseProfile, hoveredAxisKey]
  );
  const hoveredPartnerAxis = useMemo(
    () => partnerProfile?.axes.find((a) => a.key === hoveredAxisKey) ?? null,
    [partnerProfile, hoveredAxisKey]
  );

  return (
    <div className="rounded-2xl border border-[#D7E2EA]/16 bg-[#0C0C0C] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#D7E2EA]/15">
        <div>
          <div className="text-[10px] font-mono uppercase tracking-wider text-[#BBCCD7]/70">
            Olfactorisch Radarprofiel (D3.js)
          </div>
          <div className="text-xs font-semibold text-[#D7E2EA]">
            Geurfamilies van {bottle.house} {bottle.name}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono">
          <span className="inline-flex items-center gap-1.5 text-[#D7E2EA]">
            <span className="w-2.5 h-2.5 rounded-full bg-[#BBCCD7] border border-white/40" />
            <span className="truncate max-w-[140px]">{bottle.name}</span>
          </span>

          {partner && (
            <span className="inline-flex items-center gap-1.5 text-purple-300">
              <span className="w-3 h-0 border-t-2 border-dashed border-purple-400" />
              <span className="truncate max-w-[140px]">
                {partner.name}
                {partnerProfile && !partnerProfile.known ? ' (noten onbekend)' : ''}
              </span>
            </span>
          )}
        </div>
      </div>

      {!baseProfile.known ? (
        <div className="py-5 px-3 text-center text-xs text-[#BBCCD7]/65">
          Geurnoten onbekend in Excel-bron voor {bottle.house} {bottle.name} — geen
          olfactorisch radarprofiel berekend.
        </div>
      ) : (
        <div className="mt-3 grid grid-cols-1 md:grid-cols-[270px_1fr] gap-4 items-center">
          {/* D3 SVG Radar */}
          <div className="flex flex-col items-center">
            <svg
              ref={svgRef}
              viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
              role="img"
              aria-label={`Olfactorisch radarprofiel voor ${bottle.house} ${bottle.name}`}
              className="w-full max-w-[270px] h-auto select-none"
            />
            {hoveredBaseAxis ? (
              <div className="w-full mt-1 px-3 py-2 rounded-xl bg-[#161616] border border-[#D7E2EA]/25 text-[11px]">
                <div className="flex items-center justify-between font-mono text-[#D7E2EA]">
                  <span>{hoveredBaseAxis.label}</span>
                  <span>
                    {hoveredBaseAxis.score}/10
                    {hoveredPartnerAxis ? ` · Partner ${hoveredPartnerAxis.score}/10` : ''}
                  </span>
                </div>
                <div className="text-[#BBCCD7]/75 mt-0.5 truncate">
                  {hoveredBaseAxis.matchedNotes.length > 0
                    ? `Basisnoten: ${hoveredBaseAxis.matchedNotes.join(', ')}`
                    : 'Geen matchende noten in geselecteerde fles'}
                </div>
              </div>
            ) : (
              <div className="text-[10px] font-mono text-[#BBCCD7]/55 mt-1 text-center">
                Beweeg over een as of hoekpunt voor matchende geurnoten
              </div>
            )}
          </div>

          {/* 6-Axis Breakdown List */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 gap-2">
            {baseProfile.axes.map((axis) => {
              const partnerAxis = partnerProfile?.known
                ? partnerProfile.axes.find((p) => p.key === axis.key)
                : null;
              const isHovered = hoveredAxisKey === axis.key;

              return (
                <button
                  key={axis.key}
                  type="button"
                  onMouseEnter={() => setHoveredAxisKey(axis.key)}
                  onMouseLeave={() => setHoveredAxisKey(null)}
                  onFocus={() => setHoveredAxisKey(axis.key)}
                  onBlur={() => setHoveredAxisKey(null)}
                  className={`text-left px-3 py-2 rounded-xl border transition cursor-pointer ${
                    isHovered
                      ? 'bg-[#1a1a1a] border-[#D7E2EA]/45'
                      : 'bg-[#111111] border-[#D7E2EA]/12 hover:border-[#D7E2EA]/30'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-medium text-[#D7E2EA]">{axis.label}</span>
                    <span className="font-mono text-[#BBCCD7] shrink-0 tabular-nums">
                      {axis.score}/10
                      {partnerAxis ? (
                        <span className="text-purple-300"> · {partnerAxis.score}/10</span>
                      ) : null}
                    </span>
                  </div>

                  {/* Dual horizontal comparison bar */}
                  <div className="mt-1.5 space-y-1">
                    <div className="h-1.5 w-full rounded-full bg-[#1d2024] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#646973] to-[#BBCCD7] transition-all"
                        style={{ width: `${Math.min(100, axis.score * 10)}%` }}
                      />
                    </div>
                    {partnerAxis && (
                      <div className="h-1 w-full rounded-full bg-purple-950/50 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-purple-400/90 transition-all"
                          style={{ width: `${Math.min(100, partnerAxis.score * 10)}%` }}
                        />
                      </div>
                    )}
                  </div>

                  <div className="mt-1 text-[10px] text-[#BBCCD7]/60 truncate">
                    {axis.matchedNotes.length > 0
                      ? axis.matchedNotes.join(' · ')
                      : 'Geen noot in deze familie'}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
