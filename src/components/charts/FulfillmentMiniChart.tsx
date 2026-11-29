import { useState } from 'react';
import { motion } from 'motion/react';
import type { FulfillmentMetricPoint } from '../../types/merchant';
import { RollingNumber } from '../RollingNumber';
import { EASE_OUT_EXPO, SLIDE_SPRING } from '../motionConfig';

interface FulfillmentMiniChartProps {
  metrics: FulfillmentMetricPoint[];
}

export function FulfillmentMiniChart({ metrics }: FulfillmentMiniChartProps) {
  const [mode, setMode] = useState<'volume' | 'onTimeRate'>('volume');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const totalVolume = metrics.reduce((acc, item) => acc + item.volume, 0);
  const avgOnTime =
    metrics.length > 0
      ? metrics.reduce((acc, item) => acc + item.onTimeRate, 0) / metrics.length
      : 0;
  const activePoint = hoveredIdx !== null ? metrics[hoveredIdx] : null;

  const minVal = mode === 'volume' ? 0 : 94;
  const maxVal = mode === 'volume' ? 600 : 100;

  const headlineValue = activePoint
    ? mode === 'volume'
      ? `${activePoint.volume} 批`
      : `${activePoint.onTimeRate.toFixed(1)}%`
    : mode === 'volume'
      ? `${totalVolume.toLocaleString('zh-CN')} 批`
      : `${avgOnTime.toFixed(1)}%`;

  const captionText = activePoint
    ? `${activePoint.label} · 时效 ${activePoint.avgHours}h · 准时率 ${activePoint.onTimeRate}%`
    : mode === 'volume'
      ? `五大区域仓平均准时率 ${avgOnTime.toFixed(1)}%，较上期 +11.3%`
      : `全网累计交付 ${totalVolume.toLocaleString('zh-CN')} 批次，较上期 +0.7%`;

  return (
    <section
      aria-label="区域仓履约监控"
      className="glass-panel flex flex-1 items-center justify-between gap-4 rounded-2xl px-6 py-5"
    >
      {/* Left: Title, mode toggle, big bold value, quiet caption */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2.5">
          <h2 className="text-[14px] font-semibold tracking-tight text-[#0F1E3C] whitespace-nowrap">
            区域仓履约量
          </h2>
          <div className="inline-flex rounded-lg bg-slate-100/90 p-0.5 text-[10.5px]">
            {(
              [
                { id: 'volume', label: '交付量' },
                { id: 'onTimeRate', label: '准时率' },
              ] as const
            ).map((option) => {
              const active = mode === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setMode(option.id)}
                  className={`relative rounded-md px-1.5 py-0.5 font-medium transition-colors whitespace-nowrap ${
                    active ? 'text-[#1D4ED8]' : 'text-slate-400 hover:text-slate-700'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="fulfillment-mode-slider"
                      transition={SLIDE_SPRING}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-md bg-white shadow-2xs"
                    />
                  )}
                  <span className="relative z-10">{option.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-2.5">
          <RollingNumber
            value={headlineValue}
            className="text-[22px] font-bold tracking-tight text-[#0F1E3C]"
          />
        </div>

        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-400">
          {captionText}
        </p>
      </div>

      {/* Right: 5 slim rounded vertical bars on soft recessed cool-gray tracks */}
      <div
        className="flex h-[96px] shrink-0 items-end gap-2.5 pt-1"
        role="img"
        aria-label="五大区域中心仓履约柱状分布"
      >
        {metrics.map((item, idx) => {
          const rawVal = mode === 'volume' ? item.volume : item.onTimeRate;
          const pct = Math.max(16, Math.min(100, ((rawVal - minVal) / (maxVal - minVal)) * 100));
          const isHovered = hoveredIdx === idx;
          return (
            <button
              key={item.label}
              type="button"
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              onClick={() => setHoveredIdx(idx === hoveredIdx ? null : idx)}
              aria-label={`${item.label}，准时率 ${item.onTimeRate}%，交付 ${item.volume} 批次`}
              className="group flex flex-col items-center gap-1.5 focus-visible:outline-none"
            >
              <span className="relative flex h-[74px] w-[9px] items-end overflow-hidden rounded-full bg-[#EBF1F9]">
                <motion.span
                  initial={false}
                  animate={{
                    height: `${pct}%`,
                    opacity: hoveredIdx === null || isHovered ? 1 : 0.45,
                  }}
                  transition={{ duration: 0.28, ease: EASE_OUT_EXPO }}
                  className={`w-full rounded-full transition-colors ${
                    isHovered
                      ? 'bg-[#0F2447]'
                      : 'bg-gradient-to-t from-[#1D4ED8] to-[#47C5FB]'
                  }`}
                />
              </span>
              <span
                className={`text-[10px] leading-none transition-colors ${
                  isHovered ? 'font-semibold text-[#0F1E3C]' : 'text-slate-400'
                }`}
              >
                {item.label.replace('仓', '')}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
