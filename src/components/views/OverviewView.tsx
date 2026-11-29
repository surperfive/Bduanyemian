import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Boxes,
  Briefcase,
  CalendarClock,
  Check,
  CheckCircle2,
  ClipboardCheck,
  FileCheck2,
  GitBranch,
  Layers,
  Percent,
  Plus,
  ShieldCheck,
  Trash2,
  Truck,
  Wallet,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { EASE_OUT_EXPO, SLIDE_SPRING } from '../motionConfig';
import {
  CHANNEL_BREAKDOWN_BY_RANGE,
  FULFILLMENT_METRICS,
  REVENUE_SERIES_BY_RANGE,
  TOP_STORES,
  UPCOMING_MILESTONES,
} from '../../data/seedData';
import type {
  ActiveView,
  ActivityFeedItem,
  MerchantOrder,
  MerchantProject,
  OverviewSubTab,
  TimeRange,
  TodoItem,
} from '../../types/merchant';
import {
  computeOverviewKpis,
  formatCompactCurrency,
  getStageLabel,
} from '../../utils/analytics';
import { MonogramAvatar } from '../MonogramAvatar';
import { RollingNumber } from '../RollingNumber';
import { ChannelDonutChart } from '../charts/ChannelDonutChart';
import { FulfillmentMiniChart } from '../charts/FulfillmentMiniChart';
import { RevenueBarChart } from '../charts/RevenueBarChart';

interface OverviewViewProps {
  projects: MerchantProject[];
  orders: MerchantOrder[];
  todos: TodoItem[];
  activities: ActivityFeedItem[];
  timeRange: TimeRange;
  onTimeRangeChange: (range: TimeRange) => void;
  searchQuery: string;
  onSelectProject: (project: MerchantProject) => void;
  onOpenCreateProject: () => void;
  onNavigateView: (view: ActiveView) => void;
  onToggleTodo: (id: string) => void;
  onAddTodo: (title: string) => void;
  onDeleteTodo: (id: string) => void;
}

const SUB_TABS: { id: OverviewSubTab; label: string }[] = [
  { id: 'comprehensive', label: '综合经营' },
  { id: 'channels', label: '渠道分析' },
  { id: 'fulfillment', label: '履约效率' },
];

const STAGE_TEXT_STYLE: Record<MerchantProject['stage'], string> = {
  planning: 'text-slate-500',
  active: 'text-[#1D4ED8]',
  review: 'text-amber-600',
  completed: 'text-emerald-600',
};

const MILESTONE_TYPE_LABEL: Record<'delivery' | 'audit' | 'settlement', string> = {
  delivery: '履约交付',
  audit: '复核终审',
  settlement: '财务对账',
};

const KPI_ICON_STYLES = [
  { Icon: Wallet, bg: 'bg-[#EEF4FF]', text: 'text-[#1D4ED8]' },
  { Icon: Percent, bg: 'bg-[#ECFEFF]', text: 'text-[#0284C7]' },
  { Icon: Briefcase, bg: 'bg-[#EEF2FF]', text: 'text-[#4338CA]' },
  { Icon: BarChart3, bg: 'bg-[#ECFDF5]', text: 'text-[#059669]' },
];

function getCategoryBadgeMeta(category: string) {
  if (category.includes('供应') || category.includes('仓储') || category.includes('履约')) {
    return { Icon: Truck, bg: 'bg-[#ECFEFF]', text: 'text-[#0284C7]' };
  }
  if (category.includes('财务') || category.includes('合规') || category.includes('结算')) {
    return { Icon: ShieldCheck, bg: 'bg-[#ECFDF5]', text: 'text-[#059669]' };
  }
  if (category.includes('渠道') || category.includes('数字') || category.includes('商品')) {
    return { Icon: Layers, bg: 'bg-[#EEF4FF]', text: 'text-[#1D4ED8]' };
  }
  return { Icon: Boxes, bg: 'bg-[#EEF2FF]', text: 'text-[#4338CA]' };
}

export function OverviewView({
  projects,
  orders,
  todos,
  activities,
  timeRange,
  onTimeRangeChange,
  searchQuery,
  onSelectProject,
  onOpenCreateProject,
  onNavigateView,
  onToggleTodo,
  onAddTodo,
  onDeleteTodo,
}: OverviewViewProps) {
  const [subTab, setSubTab] = useState<OverviewSubTab>('comprehensive');
  const [showTodoInput, setShowTodoInput] = useState(false);
  const [todoDraft, setTodoDraft] = useState('');

  const kpis = computeOverviewKpis(projects, orders, timeRange, subTab);
  const revenueData = REVENUE_SERIES_BY_RANGE[timeRange];
  const channelData = CHANNEL_BREAKDOWN_BY_RANGE[timeRange];

  const totalGmv = revenueData.reduce((acc, p) => acc + p.gmv, 0);
  const totalTarget = revenueData.reduce((acc, p) => acc + p.target, 0);
  const achievePct = totalTarget > 0 ? Math.round((totalGmv / totalTarget) * 100) : 100;

  const activeProjectsCount = projects.filter((p) => p.stage !== 'completed').length;
  const avgProgress =
    projects.length > 0
      ? Math.round(projects.reduce((acc, p) => acc + p.progress, 0) / projects.length)
      : 0;
  const totalCompletedTasks = projects.reduce((acc, p) => acc + p.completedTasks, 0);
  const totalTasks = projects.reduce((acc, p) => acc + p.totalTasks, 0);
  const totalRemainingTasks = Math.max(0, totalTasks - totalCompletedTasks);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const visibleProjects = normalizedQuery
    ? projects.filter(
        (p) =>
          p.name.toLowerCase().includes(normalizedQuery) ||
          p.merchantName.toLowerCase().includes(normalizedQuery) ||
          p.code.toLowerCase().includes(normalizedQuery) ||
          p.owner.toLowerCase().includes(normalizedQuery) ||
          p.category.toLowerCase().includes(normalizedQuery),
      )
    : projects.slice(0, 5);

  const completedTodos = todos.filter((t) => t.completed).length;
  const maxStoreGmv = Math.max(...TOP_STORES.map((s) => s.gmv), 1);

  // 270-degree circular gauge math for Goal Overview card
  const gaugeSize = 148;
  const gaugeRadius = 54;
  const gaugeCircumference = 2 * Math.PI * gaugeRadius;
  const gaugeArcLength = gaugeCircumference * 0.75;
  const gaugeProgressLength = gaugeArcLength * (Math.min(100, Math.max(0, avgProgress)) / 100);

  const handleSubmitTodo = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = todoDraft.trim();
    if (!trimmed) return;
    onAddTodo(trimmed);
    setTodoDraft('');
    setShowTodoInput(false);
  };

  return (
    <div className="space-y-6">
      {/* ROW 1: 4-Col Deep-Blue GMV Hero Banner + 8-Col Centered Icon-Over-Value Statistics Card */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left 4 cols: Deep-Blue Executive Highlight Card */}
        <section
          aria-label="周期经营总览亮点"
          className="relative flex flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br from-[#0F2447] via-[#1D4ED8] to-[#3B82F6] p-6 text-white shadow-[0_18px_36px_-16px_rgba(29,78,216,0.48)] xl:col-span-4"
        >
          {/* Subtle architectural geometric rings */}
          <svg
            aria-hidden="true"
            viewBox="0 0 180 180"
            className="pointer-events-none absolute -right-8 -top-8 h-44 w-44 text-white/15"
            fill="none"
          >
            <circle cx="96" cy="84" r="68" stroke="currentColor" strokeWidth="1.5" />
            <circle cx="96" cy="84" r="46" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 6" />
            <circle cx="96" cy="84" r="24" fill="currentColor" fillOpacity="0.22" />
          </svg>

          <div className="relative z-10">
            <div className="text-[28px] font-bold leading-tight tracking-tight text-white">
              <RollingNumber value={formatCompactCurrency(totalGmv)} />
            </div>
            <div className="mt-2 text-[13px] font-semibold text-blue-50">
              周期成交总额 · 达成目标 {achievePct}%
            </div>
            <p className="mt-1 text-xs leading-relaxed text-blue-100/80">
              当前 {activeProjectsCount} 个 B端重点项目协同推进中，整体毛利稳健提升。
            </p>
          </div>

          <div className="relative z-10 mt-5 flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigateView('projects')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-[#0F2447] shadow-xs transition-colors hover:bg-blue-50 whitespace-nowrap"
            >
              <span>查看项目明细</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigateView('orders')}
              className="text-xs font-medium text-blue-100 hover:text-white transition-colors whitespace-nowrap"
            >
              商单核销
            </button>
          </div>
        </section>

        {/* Right 8 cols: Unified Statistics Card with Vertical Centered Icon -> Number -> Label */}
        <section
          aria-label="核心经营指标"
          className="glass-panel flex flex-col justify-between rounded-2xl p-6 xl:col-span-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[15px] font-semibold tracking-tight text-[#0F1E3C]">
              经营核心指标
            </h2>

            <div
              role="tablist"
              aria-label="看板视图维度"
              className="inline-flex items-center gap-1 rounded-xl bg-slate-100/90 p-1"
            >
              {SUB_TABS.map((tab) => {
                const active = subTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    onClick={() => setSubTab(tab.id)}
                    className={`relative rounded-lg px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      active ? 'text-[#1D4ED8]' : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="overview-subtab-pill"
                        transition={SLIDE_SPRING}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-lg bg-white shadow-2xs"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {kpis.map((kpi, idx) => {
              const { Icon, bg, text } = KPI_ICON_STYLES[idx % KPI_ICON_STYLES.length];
              return (
                <motion.div
                  key={`${subTab}-${kpi.id}`}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, delay: idx * 0.03, ease: EASE_OUT_EXPO }}
                  className="flex flex-col items-center rounded-xl px-2 py-2 text-center transition-colors hover:bg-[#F5F9FF]/80"
                >
                  <span
                    aria-hidden="true"
                    className={`flex h-12 w-12 items-center justify-center rounded-full ${bg} ${text}`}
                  >
                    <Icon className="h-5 w-5" strokeWidth={1.85} />
                  </span>
                  <div className="mt-3.5 text-[18px] font-bold tracking-tight text-[#0F1E3C] sm:text-[19px]">
                    <RollingNumber value={kpi.value} />
                  </div>
                  <div className="mt-1 text-xs font-medium text-slate-400">
                    {kpi.label}
                  </div>
                  <div
                    className={`mt-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                      kpi.deltaPositive ? 'text-emerald-600' : 'text-amber-600'
                    }`}
                  >
                    {kpi.delta}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </section>
      </div>

      {/* ROW 2: 8-Col Combined Revenue Report + 4-Col Stacked Compact Fulfillment & Channel Cards */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <RevenueBarChart
            data={revenueData}
            timeRange={timeRange}
            onTimeRangeChange={onTimeRangeChange}
            onOpenCreateProject={onOpenCreateProject}
          />
        </div>

        <div className="flex flex-col gap-6 xl:col-span-4">
          <FulfillmentMiniChart metrics={FULFILLMENT_METRICS} />
          <ChannelDonutChart items={channelData} />
        </div>
      </div>

      {/* ROW 3: 4-Col Reminders & Todo Spotlight + 8-Col Core B2B Projects Table */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left 4 cols: Upcoming Milestones & Interactive Todos */}
        <section
          aria-label="近期交付与运营待办"
          className="glass-panel flex flex-col justify-between rounded-2xl p-6 xl:col-span-4"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-[15px] font-semibold tracking-tight text-[#0F1E3C]">
                  近期交付与待办
                </h2>
                <p className="mt-0.5 font-mono text-[11px] text-slate-400 tabular-nums">
                  已完成 {completedTodos} / 共 {todos.length} 项待办
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowTodoInput((prev) => !prev)}
                aria-label="添加待办事项"
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#EEF4FF] text-[#1D4ED8] transition-colors hover:bg-[#DCE9FF]"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <AnimatePresence initial={false}>
              {showTodoInput && (
                <motion.form
                  key="todo-form"
                  initial={{ opacity: 0, height: 0, marginTop: 0 }}
                  animate={{ opacity: 1, height: 'auto', marginTop: 14 }}
                  exit={{ opacity: 0, height: 0, marginTop: 0 }}
                  transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                  onSubmit={handleSubmitTodo}
                  className="flex gap-2 overflow-hidden"
                >
                  <input
                    type="text"
                    value={todoDraft}
                    onChange={(e) => setTodoDraft(e.target.value)}
                    placeholder="输入新的运营跟进事项..."
                    aria-label="待办事项内容"
                    className="h-9 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none"
                    autoFocus
                  />
                  <button
                    type="submit"
                    className="h-9 rounded-xl bg-[#1D4ED8] px-3 text-xs font-semibold text-white hover:bg-[#1E40AF] whitespace-nowrap"
                  >
                    添加
                  </button>
                </motion.form>
              )}
            </AnimatePresence>

            {/* Featured Milestones: Left Square-Rounded Icon Tile + Right 2-Line Stack */}
            <div className="mt-5 space-y-3.5">
              {UPCOMING_MILESTONES.slice(0, 2).map((event, idx) => {
                const MilestoneIcon = idx === 0 ? CalendarClock : ClipboardCheck;
                return (
                  <div
                    key={event.id}
                    className="flex items-start gap-3.5 rounded-xl bg-[#F6F9FE] p-3"
                  >
                    <span
                      aria-hidden="true"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EEF4FF] text-[#1D4ED8]"
                    >
                      <MilestoneIcon className="h-4.5 w-4.5" strokeWidth={1.9} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[13px] font-semibold text-[#0F1E3C]">
                        {event.title}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-400">
                        <span className="font-mono tabular-nums">{event.date}</span>
                        <span aria-hidden="true">·</span>
                        <span>{MILESTONE_TYPE_LABEL[event.type]}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Interactive Operational Todo Checklist */}
            <ul className="mt-4 divide-y divide-slate-200/60 border-t border-slate-200/70 pt-2">
              <AnimatePresence initial={false}>
                {todos.slice(0, 4).map((item) => (
                  <motion.li
                    key={item.id}
                    layout
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: 12 }}
                    transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                    className="group flex items-start gap-3 py-3 first:pt-2 last:pb-0"
                  >
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={item.completed}
                      aria-label={`${item.completed ? '取消完成' : '标记完成'}：${item.title}`}
                      onClick={() => onToggleTodo(item.id)}
                      className={`mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                        item.completed
                          ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                          : 'border-slate-300 bg-white hover:border-[#1D4ED8]'
                      }`}
                    >
                      {item.completed && <Check className="h-3 w-3" strokeWidth={2.5} />}
                    </button>
                    <div className="min-w-0 flex-1">
                      <div
                        className={`truncate text-[13px] transition-colors ${
                          item.completed
                            ? 'text-slate-400 line-through'
                            : 'font-medium text-[#0F1E3C]'
                        }`}
                      >
                        {item.title}
                      </div>
                      <div className="mt-0.5 text-[11px]">
                        <span
                          className={
                            item.completed
                              ? 'text-emerald-600'
                              : item.status === 'overdue'
                                ? 'font-medium text-rose-600'
                                : item.status === 'due_soon'
                                  ? 'font-medium text-amber-600'
                                  : 'text-slate-400'
                          }
                        >
                          {item.completed ? '已完成' : item.dueLabel}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteTodo(item.id)}
                      aria-label={`删除待办：${item.title}`}
                      className="rounded-md p-1 text-slate-300 opacity-0 transition-all hover:bg-slate-100 hover:text-rose-600 group-hover:opacity-100 focus-visible:opacity-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          </div>

          <button
            type="button"
            onClick={() => onNavigateView('projects')}
            className="mt-5 w-full rounded-xl bg-[#EEF4FF] py-2.5 text-xs font-semibold text-[#1D4ED8] transition-colors hover:bg-[#E0ECFF]"
          >
            查看全部项目排期
          </button>
        </section>

        {/* Right 8 cols: Core B2B Projects Report Table (Eena Sales Report geometry) */}
        <section
          aria-label="核心 B端项目推进清单"
          className="glass-panel rounded-2xl p-6 xl:col-span-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
            <div>
              <h2 className="text-[15px] font-semibold tracking-tight text-[#0F1E3C]">
                核心 B端项目推进清单
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                共 {projects.length} 个重点整理项目 · 点击行即可展开里程碑与进度详情
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigateView('projects')}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-[#1D4ED8] transition-colors whitespace-nowrap"
              >
                <span>全部项目</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onOpenCreateProject}
                className="inline-flex h-8 items-center gap-1 rounded-xl bg-[#EEF4FF] px-3 text-xs font-semibold text-[#1D4ED8] transition-colors hover:bg-[#DCE9FF] whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>新增项目</span>
              </button>
            </div>
          </div>

          {visibleProjects.length === 0 ? (
            <div className="border-t border-slate-200/70 py-10 text-center">
              <p className="text-sm text-slate-500">未找到匹配 “{searchQuery}” 的项目记录</p>
              <button
                type="button"
                onClick={onOpenCreateProject}
                className="mt-3 text-xs font-semibold text-[#1D4ED8] hover:underline"
              >
                立即创建新项目
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] border-collapse text-left">
                <thead>
                  <tr className="border-y border-slate-200/70 text-xs font-medium text-slate-400">
                    <th className="py-3 pl-2 pr-3 font-medium whitespace-nowrap">项目与合作商家</th>
                    <th className="px-3 py-3 font-medium whitespace-nowrap">业务分类</th>
                    <th className="px-3 py-3 font-medium whitespace-nowrap">执行进度</th>
                    <th className="px-3 py-3 text-right font-medium whitespace-nowrap">预算规模</th>
                    <th className="py-3 pl-3 pr-2 text-right font-medium whitespace-nowrap">阶段状态</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/55 text-sm">
                  {visibleProjects.map((project) => {
                    const cat = getCategoryBadgeMeta(project.category);
                    const CatIcon = cat.Icon;
                    return (
                      <tr
                        key={project.id}
                        className="group transition-colors duration-150 hover:bg-[#F4F8FF]"
                      >
                        <td className="py-3.5 pl-2 pr-3">
                          <button
                            type="button"
                            onClick={() => onSelectProject(project)}
                            className="text-left focus-visible:outline-none"
                          >
                            <div className="max-w-[195px] truncate text-[13px] font-semibold text-[#0F1E3C] transition-colors group-hover:text-[#1D4ED8]">
                              {project.name}
                            </div>
                            <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-400 whitespace-nowrap">
                              <span className="max-w-[110px] truncate">{project.merchantName}</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono">{project.code}</span>
                            </div>
                          </button>
                        </td>
                        <td className="px-3 py-3.5 whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <span
                              aria-hidden="true"
                              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${cat.bg} ${cat.text}`}
                            >
                              <CatIcon className="h-3.5 w-3.5" strokeWidth={1.9} />
                            </span>
                            <span className="text-[13px] font-medium text-slate-600">
                              {project.category}
                            </span>
                          </div>
                        </td>
                        <td className="px-3 py-3.5">
                          <div className="w-24">
                            <div className="flex items-center justify-between font-mono text-[12px] tabular-nums">
                              <span className="font-semibold text-[#0F1E3C]">{project.progress}%</span>
                              <span className="text-[11px] text-slate-400">
                                {project.completedTasks}/{project.totalTasks}
                              </span>
                            </div>
                            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#EBF1F9]">
                              <div
                                className={`h-full rounded-full transition-all duration-200 ${
                                  project.progress >= 90
                                    ? 'bg-emerald-500'
                                    : project.progress >= 50
                                      ? 'bg-[#2563EB]'
                                      : 'bg-slate-400'
                                }`}
                                style={{ width: `${project.progress}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3.5 text-right font-mono text-[13px] font-semibold text-[#0F1E3C] tabular-nums whitespace-nowrap">
                          {formatCompactCurrency(project.budget)}
                        </td>
                        <td className="py-3.5 pl-3 pr-2 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <span
                              className={`text-xs font-semibold whitespace-nowrap ${STAGE_TEXT_STYLE[project.stage]}`}
                            >
                              {getStageLabel(project.stage)}
                            </span>
                            <button
                              type="button"
                              onClick={() => onSelectProject(project)}
                              aria-label={`查看项目详情：${project.name}`}
                              className="inline-flex h-6 w-6 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-white hover:text-[#1D4ED8]"
                            >
                              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* ROW 4: 3-Column Bottom Executive Trio (Goal Overview | Team Transactions | Top Merchants) */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {/* Col 1: Goal Overview 270-degree Circular Gauge */}
        <section
          aria-label="项目达成总览"
          className="glass-panel flex flex-col justify-between rounded-2xl p-6"
        >
          <h2 className="text-[15px] font-semibold tracking-tight text-[#0F1E3C]">
            项目达成总览
          </h2>

          <div className="relative my-3 flex items-center justify-center">
            <svg
              width={gaugeSize}
              height={gaugeSize}
              viewBox={`0 0 ${gaugeSize} ${gaugeSize}`}
              role="img"
              aria-label={`项目平均达成进度 ${avgProgress}%`}
            >
              <defs>
                <linearGradient id="goal-arc-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#1D4ED8" />
                  <stop offset="100%" stopColor="#47C5FB" />
                </linearGradient>
              </defs>
              {/* 270° background track rotated so opening sits cleanly at bottom */}
              <circle
                cx={gaugeSize / 2}
                cy={gaugeSize / 2}
                r={gaugeRadius}
                fill="none"
                stroke="#EBF1F9"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={`${gaugeArcLength} ${gaugeCircumference}`}
                transform={`rotate(135 ${gaugeSize / 2} ${gaugeSize / 2})`}
              />
              <motion.circle
                cx={gaugeSize / 2}
                cy={gaugeSize / 2}
                r={gaugeRadius}
                fill="none"
                stroke="url(#goal-arc-grad)"
                strokeWidth="10"
                strokeLinecap="round"
                initial={{ strokeDasharray: `0 ${gaugeCircumference}` }}
                animate={{ strokeDasharray: `${gaugeProgressLength} ${gaugeCircumference}` }}
                transition={{ duration: 0.65, ease: EASE_OUT_EXPO }}
                transform={`rotate(135 ${gaugeSize / 2} ${gaugeSize / 2})`}
              />
            </svg>

            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <RollingNumber
                value={`${avgProgress}%`}
                className="text-[28px] font-bold tracking-tight text-[#0F1E3C]"
              />
              <span className="mt-0.5 text-xs text-slate-400">综合交付进度</span>
            </div>
          </div>

          <div className="grid grid-cols-2 divide-x divide-slate-200/70 border-t border-slate-200/70 pt-4 text-center">
            <div className="px-2">
              <div className="font-mono text-[16px] font-bold text-[#0F1E3C] tabular-nums">
                {totalCompletedTasks}
              </div>
              <div className="mt-0.5 text-xs text-slate-400">已达成任务</div>
            </div>
            <div className="px-2">
              <div className="font-mono text-[16px] font-bold text-[#0F1E3C] tabular-nums">
                {totalRemainingTasks}
              </div>
              <div className="mt-0.5 text-xs text-slate-400">推进中任务</div>
            </div>
          </div>
        </section>

        {/* Col 2: Team Collaboration Feed (Eena Transactions row layout) */}
        <section
          aria-label="团队协同动态"
          className="glass-panel flex flex-col justify-between rounded-2xl p-6"
        >
          <div>
            <h2 className="text-[15px] font-semibold tracking-tight text-[#0F1E3C]">
              团队协同动态
            </h2>

            <ul className="mt-5 space-y-4">
              {activities.slice(0, 4).map((act, idx) => {
                const actStyles = [
                  { Icon: GitBranch, bg: 'bg-[#EEF4FF]', text: 'text-[#1D4ED8]' },
                  { Icon: FileCheck2, bg: 'bg-[#ECFEFF]', text: 'text-[#0284C7]' },
                  { Icon: CheckCircle2, bg: 'bg-[#ECFDF5]', text: 'text-[#059669]' },
                  { Icon: Briefcase, bg: 'bg-[#EEF2FF]', text: 'text-[#4338CA]' },
                ];
                const { Icon, bg, text } = actStyles[idx % actStyles.length];
                return (
                  <li key={act.id} className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        aria-hidden="true"
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${bg} ${text}`}
                      >
                        <Icon className="h-4 w-4" strokeWidth={1.9} />
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-[13px] font-semibold text-[#0F1E3C]">
                          {act.actor} · {act.action}
                        </div>
                        <div className="mt-0.5 truncate text-[11px] text-slate-400">
                          {act.target}
                        </div>
                      </div>
                    </div>
                    <span className="shrink-0 font-mono text-[11px] font-medium text-slate-400 whitespace-nowrap">
                      {act.timeAgo}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="mt-5 flex justify-end border-t border-slate-200/60 pt-3.5">
            <button
              type="button"
              onClick={() => onNavigateView('projects')}
              className="text-xs font-semibold text-[#1D4ED8] transition-colors hover:text-[#0F2447]"
            >
              进入项目台账
            </button>
          </div>
        </section>

        {/* Col 3: Top Merchants Leaderboard (Eena Browser Stats progress-bar layout) */}
        <section
          aria-label="标杆合作商家榜单"
          className="glass-panel flex flex-col justify-between rounded-2xl p-6"
        >
          <div>
            <h2 className="text-[15px] font-semibold tracking-tight text-[#0F1E3C]">
              标杆合作商家榜单
            </h2>

            <ul className="mt-5 space-y-4">
              {TOP_STORES.slice(0, 4).map((store) => {
                const barPct = Math.round((store.gmv / maxStoreGmv) * 100);
                return (
                  <li key={store.id} className="flex items-center gap-3">
                    <MonogramAvatar label={store.initials} tone={store.tone} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-[13px] font-semibold text-[#0F1E3C]">
                          {store.name}
                        </span>
                        <span className="shrink-0 font-mono text-[13px] font-semibold text-[#0F1E3C] tabular-nums">
                          {formatCompactCurrency(store.gmv)}
                        </span>
                      </div>
                      <div className="mt-2 flex items-center gap-2.5">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#EBF1F9]">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#1D4ED8] to-[#47C5FB]"
                            style={{ width: `${barPct}%` }}
                          />
                        </div>
                        <span className="shrink-0 font-mono text-[11px] font-medium text-emerald-600 tabular-nums">
                          +{store.growth}%
                        </span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="mt-5 flex justify-end border-t border-slate-200/60 pt-3.5">
            <button
              type="button"
              onClick={() => onNavigateView('orders')}
              className="text-xs font-semibold text-[#1D4ED8] transition-colors hover:text-[#0F2447]"
            >
              查看商家订单
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
