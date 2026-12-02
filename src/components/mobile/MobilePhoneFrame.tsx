import { useState, type FormEvent } from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  Briefcase,
  Building2,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Download,
  FolderKanban,
  LayoutGrid,
  Mail,
  Monitor,
  Moon,
  Plus,
  ReceiptText,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sun,
  Truck,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  FULFILLMENT_METRICS,
  REVENUE_SERIES_BY_RANGE,
  UPCOMING_MILESTONES,
} from '../../data/seedData';
import type {
  ActiveView,
  MerchantOrder,
  MerchantProject,
  MerchantSettings,
  SettlementRecord,
  TodoItem,
} from '../../types/merchant';
import {
  computeMobileWorkbenchStats,
  formatCompactCurrency,
  formatCurrency,
  getStageLabel,
} from '../../utils/analytics';
import { EASE_OUT_EXPO, SLIDE_SPRING } from '../motionConfig';

export type MobileTab = 'workbench' | 'data' | 'approvals' | 'profile';

interface MobilePhoneFrameProps {
  instanceId: string;
  theme: 'light' | 'dark';
  activeTab: MobileTab;
  onTabChange: (tab: MobileTab) => void;
  onToggleTheme: () => void;
  projects: MerchantProject[];
  orders: MerchantOrder[];
  todos: TodoItem[];
  settlements: SettlementRecord[];
  settings: MerchantSettings;
  onToggleTodo: (id: string) => void;
  onAddTodo: (title: string) => void;
  onExecuteSettlement: (settlementId: string) => void;
  onAdvanceProjectStage: (projectId: string) => void;
  onSelectProject: (project: MerchantProject) => void;
  onOpenCreateProject: () => void;
  onNavigateDesktop: (view: ActiveView) => void;
  onExportCsv: () => void;
}

interface ScheduleDay {
  dayNum: number;
  weekday: string;
  events: { time: string; title: string; location: string }[];
}

const WEEK_SCHEDULE: ScheduleDay[] = [
  {
    dayNum: 29,
    weekday: '日',
    events: [
      { time: '10:30', title: '华东大仓双十二备货复核', location: '线上会议室 · 供应链组' },
    ],
  },
  {
    dayNum: 30,
    weekday: '一',
    events: [
      { time: '09:30', title: 'B端重点商家周度经营例会', location: '总部 8F · 蓝鲸会议厅' },
      { time: '15:00', title: '11月半月结对账单核对', location: '财务清分中心' },
    ],
  },
  {
    dayNum: 1,
    weekday: '二',
    events: [
      { time: '11:00', title: '冬季大促阶梯返利签约评审', location: '星耀智造项目群' },
      { time: '16:00', title: '区域仓运力异常预警演练', location: '华东 / 华南联合调度' },
    ],
  },
  {
    dayNum: 2,
    weekday: '三',
    events: [
      { time: '11:00', title: '双十二华东大仓预售备货终审', location: 'PRJ-2026-081 · 关键节点' },
      { time: '14:30', title: 'ERP 自动补货接口联调验收', location: '云起商业数字化渠道' },
    ],
  },
  {
    dayNum: 3,
    weekday: '四',
    events: [
      { time: '10:00', title: '北方区域联营门店规范宣贯', location: '博远恒通供应链' },
    ],
  },
  {
    dayNum: 4,
    weekday: '五',
    events: [
      { time: '14:00', title: '政企集采首批终端出库抽检', location: '华北中心仓 · 2号库区' },
    ],
  },
  {
    dayNum: 5,
    weekday: '六',
    events: [
      { time: '11:00', title: '政企集采首批 240 套终端履约交付', location: 'PRJ-2026-079 · 验收交付' },
    ],
  },
];

export function MobilePhoneFrame({
  instanceId,
  theme,
  activeTab,
  onTabChange,
  onToggleTheme,
  projects,
  orders,
  todos,
  settlements,
  settings,
  onToggleTodo,
  onAddTodo,
  onExecuteSettlement,
  onAdvanceProjectStage,
  onSelectProject,
  onOpenCreateProject,
  onNavigateDesktop,
  onExportCsv,
}: MobilePhoneFrameProps) {
  const [selectedDay, setSelectedDay] = useState<number>(2);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [mobileSearch, setMobileSearch] = useState('');
  const [addingTodo, setAddingTodo] = useState(false);
  const [todoText, setTodoText] = useState('');
  const [approvalFilter, setApprovalFilter] = useState<'pending' | 'done'>('pending');

  const isDark = theme === 'dark';
  const stats = computeMobileWorkbenchStats(projects, orders, todos, settlements);
  const monthlySeries = REVENUE_SERIES_BY_RANGE.month;
  const totalGmv = monthlySeries.reduce((acc, item) => acc + item.gmv, 0);
  const totalTarget = monthlySeries.reduce((acc, item) => acc + item.target, 0);
  const achievePct = totalTarget > 0 ? Math.round((totalGmv / totalTarget) * 100) : 100;
  const avgOnTime =
    FULFILLMENT_METRICS.reduce((acc, item) => acc + item.onTimeRate, 0) /
    FULFILLMENT_METRICS.length;

  const normalizedQuery = mobileSearch.trim().toLowerCase();
  const visibleTodos = normalizedQuery
    ? todos.filter((t) => t.title.toLowerCase().includes(normalizedQuery))
    : todos;

  const pendingSettlements = settlements.filter((s) => s.status !== 'paid');
  const paidSettlements = settlements.filter((s) => s.status === 'paid');
  const reviewProjects = projects.filter((p) => p.stage === 'review');

  const activeScheduleDay =
    WEEK_SCHEDULE.find((d) => d.dayNum === selectedDay) ?? WEEK_SCHEDULE[3];

  const handleCreateMobileTodo = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = todoText.trim();
    if (!trimmed) return;
    onAddTodo(trimmed);
    setTodoText('');
    setAddingTodo(false);
  };

  // Explicit dual-theme surface tokens (no brittle !important CSS overrides)
  const bezelCls = isDark
    ? 'bg-[#0B1220] border-[#1E293B] shadow-[0_26px_60px_-20px_rgba(2,6,23,0.72)]'
    : 'bg-white border-slate-200/90 shadow-[0_26px_60px_-20px_rgba(15,36,71,0.22)]';
  const screenBg = isDark ? 'bg-[#0D1526] text-slate-100' : 'bg-[#F4F6FB] text-[#0F1E3C]';
  const cardBg = isDark
    ? 'bg-[#152036] border border-slate-700/50'
    : 'bg-white border border-slate-200/60 shadow-[0_4px_18px_-10px_rgba(15,36,71,0.08)]';
  const dividerCls = isDark ? 'border-slate-700/55' : 'border-slate-200/70';
  const textPrimary = isDark ? 'text-slate-100' : 'text-[#0F1E3C]';
  const textSecondary = isDark ? 'text-slate-400' : 'text-slate-500';
  const textMuted = isDark ? 'text-slate-500' : 'text-slate-400';
  const barBg = isDark
    ? 'bg-[#111B2E]/95 border-slate-700/60'
    : 'bg-white/95 border-slate-200/75';

  const quickApps = [
    {
      id: 'projects',
      label: '项目管理',
      icon: FolderKanban,
      color: isDark ? 'bg-blue-500/20 text-blue-300' : 'bg-[#EEF4FF] text-[#1D4ED8]',
      action: () => onNavigateDesktop('projects'),
    },
    {
      id: 'orders',
      label: '商单核销',
      icon: ShoppingBag,
      color: isDark ? 'bg-sky-500/20 text-sky-300' : 'bg-[#ECFEFF] text-[#0284C7]',
      action: () => onNavigateDesktop('orders'),
    },
    {
      id: 'finance',
      label: '财务结算',
      icon: ReceiptText,
      color: isDark ? 'bg-emerald-500/20 text-emerald-300' : 'bg-[#ECFDF5] text-[#059669]',
      action: () => onNavigateDesktop('finance'),
    },
    {
      id: 'data',
      label: '数据大屏',
      icon: BarChart3,
      color: isDark ? 'bg-indigo-500/20 text-indigo-300' : 'bg-[#EEF2FF] text-[#4338CA]',
      action: () => onTabChange('data'),
    },
    {
      id: 'approvals',
      label: '移动审批',
      icon: ClipboardCheck,
      color: isDark ? 'bg-amber-500/20 text-amber-300' : 'bg-amber-50 text-amber-600',
      action: () => onTabChange('approvals'),
    },
    {
      id: 'create',
      label: '快速建项',
      icon: Plus,
      color: isDark ? 'bg-blue-600/30 text-blue-200' : 'bg-[#0F2447] text-white',
      action: onOpenCreateProject,
    },
    {
      id: 'export',
      label: '导出报表',
      icon: Download,
      color: isDark ? 'bg-cyan-500/20 text-cyan-300' : 'bg-cyan-50 text-cyan-700',
      action: onExportCsv,
    },
    {
      id: 'profile',
      label: '组织中心',
      icon: Settings,
      color: isDark ? 'bg-slate-700/70 text-slate-200' : 'bg-slate-100 text-slate-600',
      action: () => onTabChange('profile'),
    },
  ];

  const bottomTabs: { id: MobileTab; label: string; icon: typeof LayoutGrid; badge?: number }[] = [
    { id: 'workbench', label: '工作台', icon: LayoutGrid },
    { id: 'data', label: '数据', icon: BarChart3 },
    {
      id: 'approvals',
      label: '审批',
      icon: ClipboardCheck,
      badge: stats.pendingApprovals > 0 ? stats.pendingApprovals : undefined,
    },
    { id: 'profile', label: '我的', icon: User },
  ];

  return (
    <div
      className={`relative w-full max-w-[372px] shrink-0 rounded-[44px] border p-2.5 transition-colors duration-200 ${bezelCls}`}
    >
      {/* Inner Smartphone Screen */}
      <div
        className={`relative flex h-[716px] w-full flex-col overflow-hidden rounded-[35px] transition-colors duration-200 ${screenBg}`}
      >
        {/* iOS Status Bar */}
        <div
          className={`flex h-10 shrink-0 items-center justify-between px-6 pt-1 text-[11px] font-semibold ${textPrimary}`}
        >
          <span className="font-mono tabular-nums">9:41</span>
          <span
            aria-hidden="true"
            className={`h-4 w-20 rounded-full ${isDark ? 'bg-black/80' : 'bg-slate-900/90'}`}
          />
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <svg viewBox="0 0 16 12" className="h-3 w-3.5" fill="currentColor">
              <rect x="1" y="7" width="2.2" height="4" rx="0.6" />
              <rect x="4.8" y="5" width="2.2" height="6" rx="0.6" />
              <rect x="8.6" y="3" width="2.2" height="8" rx="0.6" />
              <rect x="12.4" y="1" width="2.2" height="10" rx="0.6" />
            </svg>
            <svg viewBox="0 0 22 12" className="h-3 w-5" fill="none">
              <rect
                x="0.8"
                y="1.2"
                width="17.5"
                height="9.6"
                rx="2.2"
                stroke="currentColor"
                strokeWidth="1.3"
              />
              <rect x="2.6" y="3" width="13.5" height="6" rx="1" fill="currentColor" />
              <rect x="19.5" y="4" width="1.6" height="4" rx="0.8" fill="currentColor" />
            </svg>
          </div>
        </div>

        {/* Scrollable Screen Body */}
        <div className="flex-1 overflow-y-auto px-3.5 pb-4 pt-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <AnimatePresence mode="wait" initial={false}>
            {/* TAB 1: WORKBENCH (Center Reference Screen) */}
            {activeTab === 'workbench' && (
              <motion.div
                key="mobile-workbench"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                className="space-y-3"
              >
                {/* Top User Greeting + Theme Switch + Search */}
                <div className="flex items-center justify-between gap-2 px-0.5 py-1">
                  <button
                    type="button"
                    onClick={() => onTabChange('profile')}
                    className="flex min-w-0 items-center gap-2 text-left"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#0F2447] to-[#2563EB] text-[11px] font-bold text-white">
                      {settings.operatorName.slice(0, 1)}
                    </span>
                    <div className="min-w-0 truncate text-[12.5px]">
                      <span className={`font-bold ${textPrimary}`}>{settings.operatorName}</span>
                      <span className={`ml-1 text-[11px] ${textSecondary}`}>
                        ({settings.operatorRole.slice(0, 4)})
                      </span>
                    </div>
                  </button>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={onToggleTheme}
                      className={`inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                        isDark
                          ? 'bg-[#1D2B45] text-sky-300 hover:bg-[#243656]'
                          : 'bg-white text-slate-600 shadow-2xs hover:text-[#1D4ED8]'
                      }`}
                    >
                      <span>{isDark ? '深色模式' : '浅色模式'}</span>
                      <ArrowLeftRight className="h-3 w-3" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setMobileSearchOpen((v) => !v)}
                      aria-label="在移动端搜索待办"
                      className={`inline-flex h-7 w-7 items-center justify-center rounded-full transition-colors ${
                        isDark
                          ? 'bg-[#1D2B45] text-slate-300 hover:text-white'
                          : 'bg-white text-slate-500 shadow-2xs hover:text-[#1D4ED8]'
                      }`}
                    >
                      {mobileSearchOpen ? (
                        <X className="h-3.5 w-3.5" />
                      ) : (
                        <Search className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Collapsible Mobile Search Input */}
                <AnimatePresence initial={false}>
                  {mobileSearchOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.16 }}
                      className="overflow-hidden"
                    >
                      <input
                        type="search"
                        value={mobileSearch}
                        onChange={(e) => setMobileSearch(e.target.value)}
                        placeholder="搜索我的待办事项..."
                        aria-label="移动端搜索待办"
                        className={`h-9 w-full rounded-xl border px-3 text-xs focus:outline-none ${
                          isDark
                            ? 'border-slate-700 bg-[#152036] text-slate-100 placeholder:text-slate-500 focus:border-blue-500'
                            : 'border-slate-200 bg-white text-slate-800 placeholder:text-slate-400 focus:border-[#1D4ED8]'
                        }`}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Tasks & Approvals 2-Col Counter Card */}
                <div className={`grid grid-cols-2 divide-x rounded-2xl p-3.5 ${cardBg} ${isDark ? 'divide-slate-700/50' : 'divide-slate-200/70'}`}>
                  <button
                    type="button"
                    onClick={() => setAddingTodo((v) => !v)}
                    className="pr-3 text-left"
                  >
                    <div className={`text-[11px] font-medium ${textSecondary}`}>任务</div>
                    <div className="mt-1.5 flex items-baseline gap-3">
                      <div>
                        <span className={`font-mono text-[17px] font-bold tabular-nums ${textPrimary}`}>
                          {stats.pendingTodos}
                        </span>
                        <span className={`ml-1 text-[10.5px] ${textMuted}`}>待处理</span>
                      </div>
                      <div>
                        <span className={`font-mono text-[17px] font-bold tabular-nums ${textPrimary}`}>
                          {stats.activeProjects}
                        </span>
                        <span className={`ml-1 text-[10.5px] ${textMuted}`}>推进中</span>
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onTabChange('approvals')}
                    className="pl-3.5 text-left"
                  >
                    <div className={`text-[11px] font-medium ${textSecondary}`}>审批</div>
                    <div className="mt-1.5 flex items-baseline gap-3">
                      <div>
                        <span className={`font-mono text-[17px] font-bold tabular-nums ${textPrimary}`}>
                          {stats.pendingApprovals}
                        </span>
                        <span className={`ml-1 text-[10.5px] ${textMuted}`}>待审批</span>
                      </div>
                      <div>
                        <span className={`font-mono text-[17px] font-bold tabular-nums ${textPrimary}`}>
                          {stats.processingApprovals}
                        </span>
                        <span className={`ml-1 text-[10.5px] ${textMuted}`}>划拨中</span>
                      </div>
                    </div>
                  </button>
                </div>

                {/* Common Apps 4x2 Grid */}
                <div className={`rounded-2xl p-3.5 ${cardBg}`}>
                  <div className="flex items-center justify-between">
                    <h3 className={`text-[13px] font-bold ${textPrimary}`}>常用应用</h3>
                    <button
                      type="button"
                      onClick={() => onNavigateDesktop('overview')}
                      className={`text-[11px] ${textMuted} hover:text-[#2563EB]`}
                    >
                      查看全部
                    </button>
                  </div>

                  <div className="mt-3 grid grid-cols-4 gap-y-3.5">
                    {quickApps.map((app) => {
                      const AppIcon = app.icon;
                      return (
                        <button
                          key={app.id}
                          type="button"
                          onClick={app.action}
                          className="group flex flex-col items-center gap-1.5 transition-transform active:scale-95"
                        >
                          <span
                            className={`flex h-9 w-9 items-center justify-center rounded-xl transition-transform group-hover:scale-105 ${app.color}`}
                          >
                            <AppIcon className="h-4.5 w-4.5" strokeWidth={1.9} />
                          </span>
                          <span className={`text-[10.5px] font-medium whitespace-nowrap ${textSecondary}`}>
                            {app.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* My Todos Live Section */}
                <div className={`rounded-2xl p-3.5 ${cardBg}`}>
                  <div className="flex items-center justify-between">
                    <h3 className={`text-[13px] font-bold ${textPrimary}`}>我的待办</h3>
                    <button
                      type="button"
                      onClick={() => setAddingTodo((v) => !v)}
                      className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[#2563EB]"
                    >
                      <Plus className="h-3 w-3" />
                      <span>快速添加</span>
                    </button>
                  </div>

                  <AnimatePresence initial={false}>
                    {addingTodo && (
                      <motion.form
                        initial={{ opacity: 0, height: 0, marginTop: 0 }}
                        animate={{ opacity: 1, height: 'auto', marginTop: 10 }}
                        exit={{ opacity: 0, height: 0, marginTop: 0 }}
                        onSubmit={handleCreateMobileTodo}
                        className="flex gap-1.5 overflow-hidden"
                      >
                        <input
                          type="text"
                          value={todoText}
                          onChange={(e) => setTodoText(e.target.value)}
                          placeholder="输入待办事项并同步至桌面端..."
                          className={`h-8 flex-1 rounded-lg border px-2.5 text-[11px] focus:outline-none ${
                            isDark
                              ? 'border-slate-700 bg-[#0D1526] text-slate-100 placeholder:text-slate-500'
                              : 'border-slate-200 bg-slate-50 text-slate-800 placeholder:text-slate-400'
                          }`}
                        />
                        <button
                          type="submit"
                          className="h-8 rounded-lg bg-[#1D4ED8] px-2.5 text-[11px] font-semibold text-white whitespace-nowrap"
                        >
                          确定
                        </button>
                      </motion.form>
                    )}
                  </AnimatePresence>

                  <ul className={`mt-2.5 divide-y ${isDark ? 'divide-slate-700/45' : 'divide-slate-100'}`}>
                    {visibleTodos.slice(0, 3).map((item) => (
                      <li key={item.id} className="py-2.5 first:pt-1 last:pb-0.5">
                        <button
                          type="button"
                          onClick={() => onToggleTodo(item.id)}
                          className="flex w-full items-start justify-between gap-2 text-left"
                        >
                          <div className="flex min-w-0 items-start gap-2">
                            <span
                              className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                                item.completed
                                  ? 'border-[#2563EB] bg-[#2563EB] text-white'
                                  : isDark
                                    ? 'border-slate-600 bg-transparent'
                                    : 'border-slate-300 bg-white'
                              }`}
                            >
                              {item.completed && <Check className="h-2.5 w-2.5" strokeWidth={2.8} />}
                            </span>
                            <div className="min-w-0">
                              <div
                                className={`truncate text-[12px] font-medium ${
                                  item.completed
                                    ? `${textMuted} line-through`
                                    : textPrimary
                                }`}
                              >
                                {item.title}
                              </div>
                              <div className="mt-1 flex items-center gap-1.5 text-[10.5px]">
                                <span
                                  className={
                                    item.completed
                                      ? 'text-emerald-500'
                                      : item.status === 'overdue'
                                        ? 'font-medium text-rose-500'
                                        : textMuted
                                  }
                                >
                                  {item.completed ? '已完成' : item.dueLabel}
                                </span>
                                {item.linkedProjectCode && (
                                  <>
                                    <span className={textMuted}>·</span>
                                    <span className="font-mono text-[#3B82F6]">
                                      {item.linkedProjectCode}
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                          {!item.completed && item.status === 'overdue' && (
                            <span className="shrink-0 text-[10.5px] font-semibold text-rose-500">
                              高优
                            </span>
                          )}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Pending Approvals Quick Preview */}
                <div className={`rounded-2xl p-3.5 ${cardBg}`}>
                  <div className="flex items-center justify-between">
                    <h3 className={`text-[13px] font-bold ${textPrimary}`}>待我审批</h3>
                    <button
                      type="button"
                      onClick={() => onTabChange('approvals')}
                      className={`text-[11px] ${textMuted} hover:text-[#2563EB]`}
                    >
                      查看全部
                    </button>
                  </div>

                  {pendingSettlements.length === 0 ? (
                    <p className={`mt-2.5 text-center text-[11px] py-2 ${textMuted}`}>
                      所有财务清分批次已审批完成
                    </p>
                  ) : (
                    <div className="mt-2.5 space-y-2.5">
                      {pendingSettlements.slice(0, 2).map((record) => (
                        <div
                          key={record.id}
                          className={`flex items-center justify-between gap-2 border-t pt-2.5 first:border-t-0 first:pt-0 ${dividerCls}`}
                        >
                          <div className="min-w-0">
                            <div className={`truncate text-[12px] font-semibold ${textPrimary}`}>
                              {record.merchantName}结算申请
                            </div>
                            <div className={`mt-0.5 flex items-center gap-1.5 text-[10.5px] ${textMuted}`}>
                              <span className="font-mono">{record.batchNo}</span>
                              <span>·</span>
                              <span className="font-mono font-semibold text-[#3B82F6]">
                                {formatCompactCurrency(record.netPayable)}
                              </span>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onExecuteSettlement(record.id)}
                            className="shrink-0 rounded-lg bg-[#1D4ED8] px-2.5 py-1 text-[10.5px] font-semibold text-white transition-colors hover:bg-[#1E40AF] whitespace-nowrap"
                          >
                            {record.status === 'ready' ? '同意打款' : '核销到账'}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* My Schedule Interactive Horizontal Calendar Strip */}
                <div className={`rounded-2xl p-3.5 ${cardBg}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-baseline gap-2">
                      <h3 className={`text-[13px] font-bold ${textPrimary}`}>我的日程</h3>
                      <span className={`font-mono text-[10.5px] ${textMuted}`}>2026年12月</span>
                    </div>
                    <span className={`text-[10.5px] ${textMuted}`}>
                      共 {activeScheduleDay.events.length} 项
                    </span>
                  </div>

                  {/* 7-day thumb-friendly row */}
                  <div className="mt-3 grid grid-cols-7 gap-1 text-center">
                    {WEEK_SCHEDULE.map((day) => {
                      const active = day.dayNum === selectedDay;
                      return (
                        <button
                          key={day.dayNum}
                          type="button"
                          onClick={() => setSelectedDay(day.dayNum)}
                          className="flex flex-col items-center gap-1 py-0.5"
                        >
                          <span className={`text-[10px] ${textMuted}`}>{day.weekday}</span>
                          <span
                            className={`flex h-7 w-7 items-center justify-center rounded-full font-mono text-[11.5px] font-semibold transition-colors ${
                              active
                                ? 'bg-[#2563EB] text-white shadow-xs'
                                : `${textPrimary} hover:bg-blue-500/10`
                            }`}
                          >
                            {day.dayNum}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Selected Day Events */}
                  <div className={`mt-3 space-y-2 border-t pt-2.5 ${dividerCls}`}>
                    {activeScheduleDay.events.map((ev, idx) => (
                      <div key={idx} className="flex items-start gap-2.5">
                        <span className="mt-0.5 font-mono text-[11px] font-semibold text-[#2563EB] tabular-nums">
                          {ev.time}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className={`truncate text-[12px] font-semibold ${textPrimary}`}>
                            {ev.title}
                          </div>
                          <div className={`mt-0.5 truncate text-[10.5px] ${textMuted}`}>
                            {ev.location}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            {/* TAB 2: DATA DASHBOARD (Left Reference Screen) */}
            {activeTab === 'data' && (
              <motion.div
                key="mobile-data"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                className="space-y-3"
              >
                <div className="flex items-center justify-between px-1 py-1">
                  <h2 className={`text-[14px] font-bold ${textPrimary}`}>蓝鲸商枢经营数据大屏</h2>
                  <button
                    type="button"
                    onClick={onToggleTheme}
                    aria-label="切换明暗主题"
                    className={`inline-flex h-7 w-7 items-center justify-center rounded-full ${
                      isDark ? 'bg-[#1D2B45] text-sky-300' : 'bg-white text-slate-600 shadow-2xs'
                    }`}
                  >
                    {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
                  </button>
                </div>

                {/* Executive Visual Hero Card */}
                <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0F2447] via-[#1D4ED8] to-[#3B82F6] p-4 text-white">
                  <svg
                    viewBox="0 0 260 72"
                    className="pointer-events-none absolute bottom-0 right-0 h-16 w-48 opacity-30"
                    fill="none"
                  >
                    <path
                      d="M4 58 C 42 48, 68 24, 110 34 C 152 44, 182 14, 256 10"
                      stroke="#93C5FD"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="text-[11px] font-medium text-blue-100/90">
                    全渠道周期成交总额 (GMV)
                  </div>
                  <div className="mt-1 font-mono text-[24px] font-bold tracking-tight tabular-nums">
                    {formatCompactCurrency(totalGmv)}
                  </div>
                  <div className="mt-2 flex items-center gap-3 text-[11px] text-blue-100">
                    <span>目标达成 {achievePct}%</span>
                    <span aria-hidden="true">·</span>
                    <span>均进度 {stats.avgProgress}%</span>
                  </div>
                </div>

                {/* 2x2 Compact Tinted Metric Grid (Matches Left Phone in Reference) */}
                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    {
                      label: '履约准时率',
                      value: `${avgOnTime.toFixed(1)}%`,
                      sub: '五大区域仓均值',
                      icon: Truck,
                      tint: isDark ? 'bg-sky-500/20 text-sky-300' : 'bg-[#ECFEFF] text-[#0284C7]',
                    },
                    {
                      label: '推进中项目',
                      value: `${stats.activeProjects} / ${projects.length}`,
                      sub: `${stats.reviewProjects} 项待验收`,
                      icon: Briefcase,
                      tint: isDark ? 'bg-blue-500/20 text-blue-300' : 'bg-[#EEF4FF] text-[#1D4ED8]',
                    },
                    {
                      label: '待结算商单',
                      value: formatCompactCurrency(stats.pendingSettlementAmount),
                      sub: 'T+3 自动对账',
                      icon: Wallet,
                      tint: isDark ? 'bg-indigo-500/20 text-indigo-300' : 'bg-[#EEF2FF] text-[#4338CA]',
                    },
                    {
                      label: '待处理待办',
                      value: `${stats.pendingTodos} 项`,
                      sub: stats.overdueTodos > 0 ? `${stats.overdueTodos} 项逾期预警` : '全部排期正常',
                      icon: ShieldCheck,
                      tint: isDark ? 'bg-emerald-500/20 text-emerald-300' : 'bg-[#ECFDF5] text-[#059669]',
                    },
                  ].map((m) => {
                    const MIcon = m.icon;
                    return (
                      <div key={m.label} className={`rounded-2xl p-3 ${cardBg}`}>
                        <div className="flex items-center gap-2">
                          <span
                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${m.tint}`}
                          >
                            <MIcon className="h-3.5 w-3.5" />
                          </span>
                          <span className={`text-[11px] font-medium ${textSecondary}`}>{m.label}</span>
                        </div>
                        <div className={`mt-2.5 font-mono text-[15px] font-bold tabular-nums ${textPrimary}`}>
                          {m.value}
                        </div>
                        <div className={`mt-0.5 text-[10px] ${textMuted}`}>{m.sub}</div>
                      </div>
                    );
                  })}
                </div>

                {/* Project Milestones & Live Progress */}
                <div className={`rounded-2xl p-3.5 ${cardBg}`}>
                  <div className="flex items-center justify-between">
                    <h3 className={`text-[13px] font-bold ${textPrimary}`}>项目里程碑与进度</h3>
                    <button
                      type="button"
                      onClick={() => onNavigateDesktop('projects')}
                      className="text-[11px] font-medium text-[#2563EB]"
                    >
                      打开看板
                    </button>
                  </div>

                  <div className="mt-3 space-y-3">
                    {projects.slice(0, 4).map((project) => (
                      <button
                        key={project.id}
                        type="button"
                        onClick={() => onSelectProject(project)}
                        className="block w-full text-left"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className={`truncate text-[12px] font-semibold ${textPrimary}`}>
                            {project.name}
                          </span>
                          <span className="shrink-0 font-mono text-[11px] font-semibold text-[#2563EB] tabular-nums">
                            {project.progress}%
                          </span>
                        </div>
                        <div
                          className={`mt-1.5 h-1.5 w-full overflow-hidden rounded-full ${
                            isDark ? 'bg-slate-800' : 'bg-[#EBF1F9]'
                          }`}
                        >
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#1D4ED8] to-[#47C5FB]"
                            style={{ width: `${project.progress}%` }}
                          />
                        </div>
                        <div className={`mt-1 flex items-center justify-between text-[10px] ${textMuted}`}>
                          <span>{project.merchantName}</span>
                          <span>{getStageLabel(project.stage)}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Upcoming Key Dates */}
                <div className={`rounded-2xl p-3.5 ${cardBg}`}>
                  <h3 className={`text-[13px] font-bold ${textPrimary}`}>近期关键交付节点</h3>
                  <div className="mt-2.5 space-y-2.5">
                    {UPCOMING_MILESTONES.map((ev) => (
                      <div key={ev.id} className="flex items-center gap-2.5">
                        <CalendarClock className="h-3.5 w-3.5 shrink-0 text-[#2563EB]" />
                        <div className="min-w-0 flex-1">
                          <div className={`truncate text-[11.5px] font-medium ${textPrimary}`}>
                            {ev.title}
                          </div>
                          <div className={`font-mono text-[10px] ${textMuted}`}>
                            {ev.date} · {ev.projectCode}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            {/* TAB 3: MOBILE APPROVALS */}
            {activeTab === 'approvals' && (
              <motion.div
                key="mobile-approvals"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                className="space-y-3"
              >
                <div className="flex items-center justify-between px-1 py-1">
                  <h2 className={`text-[14px] font-bold ${textPrimary}`}>移动审批中心</h2>
                  <div
                    className={`inline-flex rounded-lg p-0.5 text-[11px] ${
                      isDark ? 'bg-[#152036]' : 'bg-slate-200/70'
                    }`}
                  >
                    {(
                      [
                        { id: 'pending', label: `待处理 (${stats.pendingApprovals})` },
                        { id: 'done', label: `已结清 (${paidSettlements.length})` },
                      ] as const
                    ).map((tab) => {
                      const active = approvalFilter === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setApprovalFilter(tab.id)}
                          className={`rounded-md px-2.5 py-1 font-medium transition-colors whitespace-nowrap ${
                            active
                              ? isDark
                                ? 'bg-[#2563EB] text-white'
                                : 'bg-white text-[#0F1E3C] shadow-2xs'
                              : textSecondary
                          }`}
                        >
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {approvalFilter === 'pending' ? (
                  <div className="space-y-2.5">
                    {reviewProjects.map((project) => (
                      <div key={project.id} className={`rounded-2xl p-3.5 ${cardBg}`}>
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className={`truncate text-[12.5px] font-bold ${textPrimary}`}>
                              项目验收归档 · {project.name}
                            </div>
                            <div className={`mt-1 text-[11px] ${textSecondary}`}>
                              {project.merchantName} · 负责人 {project.owner}
                            </div>
                          </div>
                          <span className="shrink-0 font-mono text-[11px] font-semibold text-amber-500">
                            待验收
                          </span>
                        </div>
                        <div className={`mt-3 flex items-center justify-between border-t pt-2.5 ${dividerCls}`}>
                          <span className={`font-mono text-[12px] font-bold ${textPrimary}`}>
                            预算 {formatCompactCurrency(project.budget)}
                          </span>
                          <button
                            type="button"
                            onClick={() => onAdvanceProjectStage(project.id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#1D4ED8] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#1E40AF]"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>通过验收</span>
                          </button>
                        </div>
                      </div>
                    ))}

                    {pendingSettlements.map((record) => (
                      <div key={record.id} className={`rounded-2xl p-3.5 ${cardBg}`}>
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className={`truncate text-[12.5px] font-bold ${textPrimary}`}>
                              {record.merchantName}结算单
                            </div>
                            <div className={`mt-1 font-mono text-[10.5px] ${textMuted}`}>
                              {record.batchNo} · 账期 {record.period}
                            </div>
                          </div>
                          <span
                            className={`shrink-0 text-[11px] font-semibold ${
                              record.status === 'ready' ? 'text-amber-500' : 'text-[#3B82F6]'
                            }`}
                          >
                            {record.status === 'ready' ? '待打款' : '划拨中'}
                          </span>
                        </div>
                        <div className={`mt-3 flex items-center justify-between border-t pt-2.5 ${dividerCls}`}>
                          <div>
                            <div className={`text-[10px] ${textMuted}`}>应付净额</div>
                            <div className={`font-mono text-[13px] font-bold tabular-nums ${textPrimary}`}>
                              {formatCurrency(record.netPayable)}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onExecuteSettlement(record.id)}
                            className="rounded-lg bg-[#1D4ED8] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#1E40AF]"
                          >
                            {record.status === 'ready' ? '确认打款' : '核销到账'}
                          </button>
                        </div>
                      </div>
                    ))}

                    {reviewProjects.length === 0 && pendingSettlements.length === 0 && (
                      <div className={`rounded-2xl py-10 text-center ${cardBg}`}>
                        <CheckCircle2 className="mx-auto h-7 w-7 text-emerald-500" />
                        <p className={`mt-2 text-xs font-medium ${textSecondary}`}>
                          当前暂无待审批事项
                        </p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {paidSettlements.map((record) => (
                      <div key={record.id} className={`rounded-2xl p-3.5 ${cardBg}`}>
                        <div className="flex items-center justify-between">
                          <span className={`text-[12.5px] font-bold ${textPrimary}`}>
                            {record.merchantName}
                          </span>
                          <span className="text-[11px] font-semibold text-emerald-500">
                            已结清到账
                          </span>
                        </div>
                        <div className={`mt-1.5 flex items-center justify-between font-mono text-[11px] ${textMuted}`}>
                          <span>{record.batchNo}</span>
                          <span className={`font-semibold ${textPrimary}`}>
                            {formatCurrency(record.netPayable)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}

            {/* TAB 4: PROFILE (Right Reference Screen) */}
            {activeTab === 'profile' && (
              <motion.div
                key="mobile-profile"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                className="space-y-3"
              >
                {/* Centered Profile Header matching Right Phone in Reference */}
                <div className={`rounded-2xl px-4 py-6 text-center ${cardBg}`}>
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-[#0F2447] via-[#1D4ED8] to-[#47C5FB] text-xl font-bold text-white shadow-md">
                    {settings.operatorName.slice(0, 1)}
                  </div>
                  <div className={`mt-3 text-[16px] font-bold ${textPrimary}`}>
                    {settings.operatorName}
                  </div>
                  <div className={`mt-0.5 text-[11.5px] ${textSecondary}`}>
                    {settings.operatorRole}
                  </div>

                  <div
                    className={`mt-4 grid grid-cols-2 divide-x border-t pt-3.5 text-[11px] ${dividerCls} ${
                      isDark ? 'divide-slate-700/50' : 'divide-slate-200/70'
                    }`}
                  >
                    <div className={`flex items-center justify-center gap-1.5 truncate px-2 ${textSecondary}`}>
                      <Mail className="h-3.5 w-3.5 shrink-0 text-[#2563EB]" />
                      <span className="truncate font-mono">{settings.contactEmail}</span>
                    </div>
                    <div className={`flex items-center justify-center gap-1.5 truncate px-2 ${textSecondary}`}>
                      <Building2 className="h-3.5 w-3.5 shrink-0 text-[#2563EB]" />
                      <span className="truncate">{settings.organizationName.slice(0, 8)}</span>
                    </div>
                  </div>
                </div>

                {/* Grouped Action List */}
                <div className={`divide-y rounded-2xl px-3.5 ${cardBg} ${isDark ? 'divide-slate-700/50' : 'divide-slate-100'}`}>
                  {[
                    {
                      label: '明暗主题外观',
                      value: isDark ? '深色模式' : '浅色模式',
                      icon: isDark ? Moon : Sun,
                      onClick: onToggleTheme,
                    },
                    {
                      label: '结算周期规则',
                      value: settings.settlementCycle,
                      icon: ReceiptText,
                      onClick: () => onNavigateDesktop('settings'),
                    },
                    {
                      label: '新建 B端协同项目',
                      value: '快速发起',
                      icon: Plus,
                      onClick: onOpenCreateProject,
                    },
                    {
                      label: '导出商家订单 CSV',
                      value: `${orders.length} 笔商单`,
                      icon: Download,
                      onClick: onExportCsv,
                    },
                    {
                      label: '返回桌面端经营看板',
                      value: 'Web 端',
                      icon: Monitor,
                      onClick: () => onNavigateDesktop('overview'),
                    },
                  ].map((row) => {
                    const RowIcon = row.icon;
                    return (
                      <button
                        key={row.label}
                        type="button"
                        onClick={row.onClick}
                        className="flex h-12 w-full items-center justify-between gap-2 text-left transition-opacity hover:opacity-80"
                      >
                        <span className="flex items-center gap-2.5">
                          <RowIcon className="h-4 w-4 text-[#2563EB]" strokeWidth={1.85} />
                          <span className={`text-[12.5px] font-medium ${textPrimary}`}>
                            {row.label}
                          </span>
                        </span>
                        <span className={`flex items-center gap-1 text-[11px] ${textMuted}`}>
                          <span>{row.value}</span>
                          <ChevronRight className="h-3.5 w-3.5" />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Sticky Bottom 4-Tab Navigation Bar */}
        <nav
          aria-label="移动端底部导航"
          className={`grid h-[62px] shrink-0 grid-cols-4 border-t px-2 pb-1 backdrop-blur-md transition-colors ${barBg}`}
        >
          {bottomTabs.map((tab) => {
            const TabIcon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className="relative flex flex-col items-center justify-center gap-0.5"
              >
                {active && (
                  <motion.span
                    layoutId={`mobile-tab-indicator-${instanceId}`}
                    transition={SLIDE_SPRING}
                    aria-hidden="true"
                    className="absolute top-0 h-[2.5px] w-7 rounded-full bg-[#2563EB]"
                  />
                )}
                <span className="relative">
                  <TabIcon
                    className={`h-[19px] w-[19px] transition-colors ${
                      active
                        ? isDark
                          ? 'text-sky-400'
                          : 'text-[#1D4ED8]'
                        : textMuted
                    }`}
                    strokeWidth={active ? 2.2 : 1.75}
                  />
                  {tab.badge !== undefined && (
                    <span className="absolute -right-2 -top-1 flex h-3.5 min-w-[14px] items-center justify-center rounded-full bg-rose-500 px-1 font-mono text-[9px] font-bold text-white">
                      {tab.badge}
                    </span>
                  )}
                </span>
                <span
                  className={`text-[10px] font-medium ${
                    active
                      ? isDark
                        ? 'text-sky-400 font-semibold'
                        : 'text-[#1D4ED8] font-semibold'
                      : textMuted
                  }`}
                >
                  {tab.label}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Home Indicator Pill */}
        <div
          className={`flex h-4 shrink-0 items-center justify-center ${
            isDark ? 'bg-[#111B2E]' : 'bg-white'
          }`}
        >
          <span
            aria-hidden="true"
            className={`h-1 w-28 rounded-full ${isDark ? 'bg-slate-600' : 'bg-slate-300'}`}
          />
        </div>
      </div>
    </div>
  );
}
