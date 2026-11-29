import { useState } from 'react';
import { Plus } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { RevenueSeriesPoint, TimeRange } from '../../types/merchant';
import { formatCompactCurrency } from '../../utils/analytics';
import { CustomSelect, type SelectOption } from '../CustomSelect';
import { RollingNumber } from '../RollingNumber';
import { EASE_OUT_EXPO } from '../motionConfig';

interface RevenueBarChartProps {
  data: RevenueSeriesPoint[];
  timeRange: TimeRange;
  onTimeRangeChange: (range: TimeRange) => void;
  onOpenCreateProject?: () => void;
}

const RANGE_OPTIONS: SelectOption<TimeRange>[] = [
  { value: 'week', label: '本周' },
  { value: 'month', label: '按月' },
  { value: 'quarter', label: '季度' },
  { value: 'year', label: '年度' },
];

function buildSmoothSparklinePath(values: number[], width: number, height: number): string {
  if (values.length === 0) return '';
  if (values.length === 1) {
    const midY = height / 2;
    return `M 0 ${midY} L ${width} ${midY}`;
  }
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(max - min, 1);
  const padY = 8;
  const usableH = height - padY * 2;
  const stepX = width / (values.length - 1);

  const pts = values.map((v, i) => ({
    x: i * stepX,
    y: padY + usableH - ((v - min) / span) * usableH,
  }));

  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const curr = pts[i];
    const next = pts[i + 1];
    const cpX = (curr.x + next.x) / 2;
    d += ` C ${cpX.toFixed(1)} ${curr.y.toFixed(1)}, ${cpX.toFixed(1)} ${next.y.toFixed(1)}, ${next.x.toFixed(1)} ${next.y.toFixed(1)}`;
  }
  return d;
}

export function RevenueBarChart({
  data,
  timeRange,
  onTimeRangeChange,
  onOpenCreateProject,
}: RevenueBarChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const totalGmv = data.reduce((acc, item) => acc + item.gmv, 0);
  const totalTarget = data.reduce((acc, item) => acc + item.target, 0);
  const totalProfit = data.reduce((acc, item) => acc + item.netProfit, 0);
  const growthPct =
    totalTarget > 0 ? (((totalGmv - totalTarget) / totalTarget) * 100).toFixed(1) : '0.0';

  const maxVal = Math.max(...data.map((d) => d.gmv), 1);
  const stepUnit = maxVal >= 5000000 ? 1000000 : maxVal >= 1000000 ? 500000 : 100000;
  const niceMax = Math.ceil((maxVal * 1.12) / stepUnit) * stepUnit;

  const chartWidth = 540;
  const chartHeight = 216;
  const padTop = 16;
  const padBottom = 28;
  const padLeft = 58;
  const padRight = 10;
  const plotWidth = chartWidth - padLeft - padRight;
  const plotHeight = chartHeight - padTop - padBottom;

  const yTicks = [0, 0.3333, 0.6666, 1];
  const stepX = plotWidth / Math.max(data.length, 1);
  const barWidth = Math.min(12, Math.max(8, stepX * 0.28));

  const activePoint = hoveredIndex !== null ? data[hoveredIndex] : null;
  const activeCx =
    hoveredIndex !== null ? padLeft + hoveredIndex * stepX + stepX / 2 : 0;
  const tooltipLeftPct =
    hoveredIndex !== null
      ? Math.min(82, Math.max(18, (activeCx / chartWidth) * 100))
      : 50;

  const sparkWidth = 196;
  const sparkHeight = 64;
  const sparkPath = buildSmoothSparklinePath(
    data.map((d) => d.netProfit),
    sparkWidth,
    sparkHeight,
  );
  const sparkAreaPath = sparkPath
    ? `${sparkPath} L ${sparkWidth} ${sparkHeight} L 0 ${sparkHeight} Z`
    : '';

  const formatAxisTick = (val: number) => {
    if (val === 0) return '0';
    if (val >= 100000000) return `${(val / 100000000).toFixed(1)}亿`;
    if (val >= 10000) return `${Math.round(val / 10000)}万`;
    return `${Math.round(val)}`;
  };

  return (
    <section
      aria-label="营收与毛利趋势看板"
      className="glass-panel rounded-2xl p-6"
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Zone (8/12): Title + dot legend + crisp pill stacked bar chart */}
        <div className="lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[15px] font-semibold tracking-tight text-[#0F1E3C]">
              营收与毛利趋势
            </h2>
            <div className="flex items-center gap-5 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span className="h-2 w-2 rounded-full bg-[#2563EB]" aria-hidden="true" />
                <span>基盘成交</span>
              </span>
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span className="h-2 w-2 rounded-full bg-[#47C5FB]" aria-hidden="true" />
                <span>净毛利</span>
              </span>
            </div>
          </div>

          <div className="relative mt-5 w-full">
            <AnimatePresence>
              {activePoint && (
                <motion.div
                  key="revenue-tooltip"
                  initial={{ opacity: 0, y: 6, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1, left: `${tooltipLeftPct}%` }}
                  exit={{ opacity: 0, y: 4, scale: 0.96 }}
                  transition={{ duration: 0.15, ease: EASE_OUT_EXPO }}
                  style={{ left: `${tooltipLeftPct}%` }}
                  className="pointer-events-none absolute -top-1 z-10 -translate-x-1/2 rounded-xl border border-slate-200/90 bg-white/95 px-3.5 py-2 shadow-lg backdrop-blur-md"
                >
                  <div className="flex items-center gap-2 text-[11px] font-semibold text-[#0F1E3C] whitespace-nowrap">
                    <span>{activePoint.label}</span>
                    <span className="text-slate-300">·</span>
                    <span className="font-mono text-slate-500">{activePoint.orders} 笔商单</span>
                  </div>
                  <div className="mt-1 flex items-center gap-3 font-mono text-[11px] tabular-nums whitespace-nowrap">
                    <span className="text-[#1D4ED8]">
                      基盘 {formatCompactCurrency(activePoint.gmv - activePoint.netProfit)}
                    </span>
                    <span className="text-[#0284C7]">
                      毛利 {formatCompactCurrency(activePoint.netProfit)}
                    </span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <svg
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              className="h-[216px] w-full select-none"
              role="img"
              aria-label={`营收与毛利堆叠柱状图，共 ${data.length} 个周期`}
            >
              {yTicks.map((ratio) => {
                const val = niceMax * ratio;
                const y = padTop + plotHeight - ratio * plotHeight;
                return (
                  <g key={ratio}>
                    <line
                      x1={padLeft}
                      y1={y}
                      x2={chartWidth - padRight}
                      y2={y}
                      stroke={ratio === 0 ? 'rgba(148,163,184,0.34)' : 'rgba(148,163,184,0.14)'}
                      strokeDasharray={ratio === 0 ? undefined : '3 3'}
                      strokeWidth="1"
                    />
                    <text
                      x={padLeft - 10}
                      y={y + 3.5}
                      textAnchor="end"
                      className="fill-slate-400 font-mono text-[10px]"
                    >
                      {formatAxisTick(val)}
                    </text>
                  </g>
                );
              })}

              {data.map((point, idx) => {
                const cx = padLeft + idx * stepX + stepX / 2;
                const x = cx - barWidth / 2;
                const totalHeight = Math.max(10, (point.gmv / niceMax) * plotHeight);
                const gapPx = 3;
                const topSegmentHeight = Math.max(5, (point.netProfit / niceMax) * plotHeight);
                const bottomSegmentHeight = Math.max(4, totalHeight - topSegmentHeight - gapPx);

                const baselineY = padTop + plotHeight;
                const bottomY = baselineY - bottomSegmentHeight;
                const topY = bottomY - gapPx - topSegmentHeight;
                const isHovered = hoveredIndex === idx;

                return (
                  <g
                    key={`${timeRange}-${point.label}`}
                    onMouseEnter={() => setHoveredIndex(idx)}
                    onMouseLeave={() => setHoveredIndex(null)}
                    onClick={() => setHoveredIndex(idx === hoveredIndex ? null : idx)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={padLeft + idx * stepX + 2}
                      y={padTop}
                      width={Math.max(stepX - 4, 12)}
                      height={plotHeight}
                      rx={6}
                      fill={isHovered ? 'rgba(37, 99, 235, 0.05)' : 'transparent'}
                    />

                    {/* Base GMV pill segment */}
                    <motion.rect
                      x={x}
                      width={barWidth}
                      rx={barWidth / 2}
                      fill="#2563EB"
                      initial={{ y: baselineY, height: 0 }}
                      animate={{
                        y: bottomY,
                        height: bottomSegmentHeight,
                        opacity: hoveredIndex === null || isHovered ? 1 : 0.42,
                      }}
                      transition={{
                        duration: 0.28,
                        delay: idx * 0.015,
                        ease: EASE_OUT_EXPO,
                      }}
                    />

                    {/* Net profit sky-blue pill cap */}
                    <motion.rect
                      x={x}
                      width={barWidth}
                      rx={barWidth / 2}
                      fill="#47C5FB"
                      initial={{ y: baselineY, height: 0 }}
                      animate={{
                        y: topY,
                        height: topSegmentHeight,
                        opacity: hoveredIndex === null || isHovered ? 1 : 0.42,
                      }}
                      transition={{
                        duration: 0.3,
                        delay: idx * 0.015 + 0.03,
                        ease: EASE_OUT_EXPO,
                      }}
                    />

                    <text
                      x={cx}
                      y={chartHeight - 7}
                      textAnchor="middle"
                      className={`text-[10.5px] transition-colors ${
                        isHovered ? 'fill-[#0F1E3C] font-semibold' : 'fill-slate-400'
                      }`}
                    >
                      {point.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Right Zone (4/12): Period selector, headline KPI, smooth wave sparkline, primary CTA */}
        <div className="flex flex-col justify-between border-t border-slate-200/70 pt-5 lg:col-span-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
          <div>
            <div className="flex items-center justify-between gap-2">
              <RollingNumber
                value={formatCompactCurrency(totalGmv)}
                className="text-[20px] font-bold tracking-tight text-[#0F1E3C] xl:text-[21px]"
              />
              <CustomSelect
                value={timeRange}
                options={RANGE_OPTIONS}
                onChange={(nextRange) => {
                  setHoveredIndex(null);
                  onTimeRangeChange(nextRange);
                }}
                ariaLabel="切换统计周期"
                size="sm"
                align="right"
              />
            </div>
            <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-400 whitespace-nowrap">
              <span>基准 {formatCompactCurrency(totalTarget)}</span>
              <span className="font-mono font-semibold text-emerald-600 tabular-nums">
                +{growthPct}%
              </span>
            </div>
          </div>

          {/* Smooth wave sparkline mirroring Eena Revenue Report right panel */}
          <div className="my-4">
            <div className="mb-1.5 flex items-center justify-between text-[11px] text-slate-400">
              <span>净毛利波动曲线</span>
              <span className="font-mono font-medium text-[#1D4ED8] tabular-nums">
                {formatCompactCurrency(totalProfit)}
              </span>
            </div>
            <svg
              viewBox={`0 0 ${sparkWidth} ${sparkHeight}`}
              className="h-[64px] w-full overflow-visible"
              role="img"
              aria-label="净毛利趋势迷你曲线"
            >
              <defs>
                <linearGradient id="revenue-spark-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2563EB" stopOpacity="0.16" />
                  <stop offset="100%" stopColor="#2563EB" stopOpacity="0.0" />
                </linearGradient>
              </defs>
              {sparkAreaPath && (
                <path d={sparkAreaPath} fill="url(#revenue-spark-fill)" />
              )}
              {sparkPath && (
                <motion.path
                  key={`spark-${timeRange}`}
                  d={sparkPath}
                  fill="none"
                  stroke="#2563EB"
                  strokeWidth="2"
                  strokeLinecap="round"
                  initial={{ pathLength: 0, opacity: 0.4 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 0.45, ease: EASE_OUT_EXPO }}
                />
              )}
            </svg>
          </div>

          <button
            type="button"
            onClick={onOpenCreateProject}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#1D4ED8] py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#1E40AF]"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden="true" />
            <span>新增预算项目</span>
          </button>
        </div>
      </div>
    </section>
  );
}
