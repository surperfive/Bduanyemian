import { useState } from 'react';
import { motion } from 'motion/react';
import type { ChannelBreakdownItem } from '../../types/merchant';
import { computeDonutSegments, formatCompactCurrency } from '../../utils/analytics';
import { RollingNumber } from '../RollingNumber';
import { EASE_OUT_EXPO } from '../motionConfig';

interface ChannelDonutChartProps {
  items: ChannelBreakdownItem[];
}

export function ChannelDonutChart({ items }: ChannelDonutChartProps) {
  const [activeId, setActiveId] = useState<string | null>(null);

  const size = 108;
  const radius = 40;
  const strokeWidth = 13;
  const center = size / 2;

  const totalAmount = items.reduce((acc, item) => acc + item.amount, 0);
  const segments = computeDonutSegments(items, radius);
  const activeItem = items.find((i) => i.id === activeId) ?? null;
  const topItem = items[0] ?? null;

  const headlineAmount = activeItem
    ? formatCompactCurrency(activeItem.amount)
    : formatCompactCurrency(totalAmount);

  const centerReadout = activeItem
    ? `${activeItem.share.toFixed(1)}%`
    : topItem
      ? `${topItem.share.toFixed(0)}%`
      : '100%';

  const centerSubLabel = activeItem
    ? activeItem.name.slice(0, 4)
    : topItem
      ? topItem.name.slice(0, 4)
      : '全部';

  return (
    <section
      aria-label="渠道营收占比"
      className="glass-panel flex flex-1 items-center justify-between gap-4 rounded-2xl px-6 py-5"
    >
      {/* Left: Title, big bold value, muted comparison copy, compact channel switcher */}
      <div className="min-w-0 flex-1">
        <h2 className="text-[14px] font-semibold tracking-tight text-[#0F1E3C]">
          渠道成交占比
        </h2>

        <div className="mt-2.5">
          <RollingNumber
            value={headlineAmount}
            className="text-[22px] font-bold tracking-tight text-[#0F1E3C]"
          />
        </div>

        <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
          {activeItem
            ? `${activeItem.name} 占比 ${activeItem.share.toFixed(1)}%，同比 +${activeItem.growth.toFixed(1)}%`
            : topItem
              ? `${topItem.name} 领跑占比 ${topItem.share.toFixed(1)}%，同比 +${topItem.growth.toFixed(1)}%`
              : '各渠道实时成交结构'}
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
          {items.map((item) => {
            const isSelected = activeId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onMouseEnter={() => setActiveId(item.id)}
                onMouseLeave={() => setActiveId(null)}
                onClick={() => setActiveId(isSelected ? null : item.id)}
                className={`inline-flex items-center gap-1 text-[11px] transition-colors whitespace-nowrap ${
                  isSelected ? 'font-semibold text-[#0F1E3C]' : 'text-slate-400 hover:text-slate-700'
                }`}
              >
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: item.color }}
                  aria-hidden="true"
                />
                <span>{item.name.replace(/通道|专线|分销|代理/, '')}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Sleek compact Donut ring with centered bold figure */}
      <div className="relative flex h-[108px] w-[108px] shrink-0 items-center justify-center">
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
          role="img"
          aria-label="各渠道成交额占比环形图"
        >
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="#EBF1F9"
            strokeWidth={strokeWidth}
          />
          {segments.map((seg) => {
            const isSelected = activeId === seg.id;
            const isDimmed = activeId !== null && !isSelected;
            return (
              <motion.circle
                key={seg.id}
                cx={center}
                cy={center}
                r={radius}
                fill="none"
                stroke={seg.color}
                initial={false}
                animate={{
                  strokeWidth: isSelected ? strokeWidth + 3 : strokeWidth,
                  opacity: isDimmed ? 0.35 : 1,
                  strokeDasharray: `${Math.max(seg.strokeLength - 1.5, 0)} ${seg.circumference}`,
                  strokeDashoffset: seg.dashOffset,
                }}
                transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
                className="cursor-pointer"
                onMouseEnter={() => setActiveId(seg.id)}
                onMouseLeave={() => setActiveId(null)}
                onClick={() => setActiveId(isSelected ? null : seg.id)}
              />
            );
          })}
        </svg>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-mono text-[13px] font-bold text-[#0F1E3C] tabular-nums">
            {centerReadout}
          </span>
          <span className="mt-0.5 text-[10px] font-medium text-slate-400">
            {centerSubLabel}
          </span>
        </div>
      </div>
    </section>
  );
}
