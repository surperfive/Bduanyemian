import { useState } from 'react';
import {
  BarChart3,
  BatteryCharging,
  ClipboardCheck,
  Columns2,
  Eye,
  Focus,
  LayoutGrid,
  Moon,
  Plus,
  Smartphone,
  Sun,
  SunMedium,
  User,
} from 'lucide-react';
import { motion } from 'motion/react';
import type {
  ActiveView,
  MerchantOrder,
  MerchantProject,
  MerchantSettings,
  SettlementRecord,
  TodoItem,
} from '../../types/merchant';
import { computeMobileWorkbenchStats } from '../../utils/analytics';
import { MobilePhoneFrame, type MobileTab } from '../mobile/MobilePhoneFrame';
import { SLIDE_SPRING } from '../motionConfig';

interface MobileAppViewProps {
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

const DARK_MODE_SCENARIOS = [
  {
    title: '提升场景适配性',
    desc: '仓库巡检、户外拜访或夜间办公等复杂光线下，深浅双主题自动匹配更佳阅读体验。',
    icon: SunMedium,
  },
  {
    title: '聚焦核心操作',
    desc: '深色模式下弱化次级边框，高优先级待办、待审批清分单与日程节点一目了然。',
    icon: Focus,
  },
  {
    title: '舒缓阅读视觉',
    desc: '降低高亮白屏对眼睛的刺眼感，高频查单与长时间移动审批更舒适护眼。',
    icon: Eye,
  },
  {
    title: '延长移动续航',
    desc: '外出差旅或仓库现场充电不便时，OLED 屏幕深色界面有效降低显示功耗。',
    icon: BatteryCharging,
  },
];

export function MobileAppView({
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
}: MobileAppViewProps) {
  const [displayMode, setDisplayMode] = useState<'single' | 'compare'>('single');
  const [mobileTheme, setMobileTheme] = useState<'light' | 'dark'>('light');
  const [activeTab, setActiveTab] = useState<MobileTab>('workbench');

  const stats = computeMobileWorkbenchStats(projects, orders, todos, settlements);

  const screenCards: {
    id: MobileTab;
    title: string;
    subtitle: string;
    metric: string;
    icon: typeof LayoutGrid;
    iconBg: string;
    iconText: string;
  }[] = [
    {
      id: 'workbench',
      title: '移动端工作台',
      subtitle: '任务汇总 · 8项快捷应用 · 待办与日程',
      metric: `${stats.pendingTodos} 项待办`,
      icon: LayoutGrid,
      iconBg: 'bg-[#EEF4FF]',
      iconText: 'text-[#1D4ED8]',
    },
    {
      id: 'data',
      title: '经营数据大屏',
      subtitle: '周期 GMV · 区域仓履约 · 里程碑进度',
      metric: `均进度 ${stats.avgProgress}%`,
      icon: BarChart3,
      iconBg: 'bg-[#ECFEFF]',
      iconText: 'text-[#0284C7]',
    },
    {
      id: 'approvals',
      title: '移动审批中心',
      subtitle: '项目验收归档 · 公户清分一键打款',
      metric: `${stats.pendingApprovals} 笔待审`,
      icon: ClipboardCheck,
      iconBg: 'bg-[#EEF2FF]',
      iconText: 'text-[#4338CA]',
    },
    {
      id: 'profile',
      title: '个人与组织',
      subtitle: '账号信息 · 主题外观 · 数据导出入口',
      metric: settings.settlementCycle,
      icon: User,
      iconBg: 'bg-[#ECFDF5]',
      iconText: 'text-[#059669]',
    },
  ];

  const handlePushSampleTodo = () => {
    onAddTodo('移动端同步核查华东仓今日大额商单出库回执');
    setActiveTab('workbench');
  };

  const sharedPhoneProps = {
    activeTab,
    onTabChange: setActiveTab,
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
  };

  return (
    <div className="space-y-6">
      {/* Top Studio Control Bar */}
      <section
        aria-label="移动端体验控制栏"
        className="glass-panel flex flex-col gap-4 rounded-2xl p-5 lg:flex-row lg:items-center lg:justify-between"
      >
        <div>
          <h2 className="text-[16px] font-bold tracking-tight text-[#0F1E3C]">
            蓝鲸商枢 · 移动端 APP 实时体验
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            与桌面端后台共享同一套项目、待办与结算数据，手机内任意点击操作均会实时同步生效
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Single vs Dual Light/Dark Comparison Mode */}
          <div
            role="group"
            aria-label="展示模式切换"
            className="inline-flex items-center gap-1 rounded-xl bg-slate-100/90 p-1"
          >
            {(
              [
                { id: 'single', label: '单机交互', icon: Smartphone },
                { id: 'compare', label: '深浅双机对照', icon: Columns2 },
              ] as const
            ).map((opt) => {
              const Icon = opt.icon;
              const active = displayMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDisplayMode(opt.id)}
                  aria-pressed={active}
                  className={`relative inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    active ? 'text-[#1D4ED8]' : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="mobile-display-mode-pill"
                      transition={SLIDE_SPRING}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-lg bg-white shadow-2xs"
                    />
                  )}
                  <Icon className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
                  <span className="relative z-10">{opt.label}</span>
                </button>
              );
            })}
          </div>

          {displayMode === 'single' && (
            <div
              role="group"
              aria-label="移动端明暗模式"
              className="inline-flex items-center gap-1 rounded-xl bg-slate-100/90 p-1"
            >
              {(
                [
                  { id: 'light', label: '浅色模式', icon: Sun },
                  { id: 'dark', label: '深色模式', icon: Moon },
                ] as const
              ).map((opt) => {
                const Icon = opt.icon;
                const active = mobileTheme === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setMobileTheme(opt.id)}
                    aria-pressed={active}
                    className={`relative inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      active ? 'text-[#1D4ED8]' : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="mobile-theme-pill"
                        transition={SLIDE_SPRING}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-lg bg-white shadow-2xs"
                      />
                    )}
                    <Icon className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
                    <span className="relative z-10">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {displayMode === 'single' ? (
        /* SINGLE LIVE INTERACTIVE PHONE + RIGHT CONTROL & SCENARIO SUITE */
        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
          {/* Left 5 cols: Live Smartphone Frame */}
          <div className="flex justify-center xl:col-span-5">
            <MobilePhoneFrame
              instanceId="single-preview"
              theme={mobileTheme}
              onToggleTheme={() =>
                setMobileTheme((prev) => (prev === 'light' ? 'dark' : 'light'))
              }
              {...sharedPhoneProps}
            />
          </div>

          {/* Right 7 cols: Screen Directory + Dark/Light Scenario Adaptation + Live Sync Actions */}
          <div className="space-y-6 xl:col-span-7">
            {/* 4-Screen Quick Switcher */}
            <section aria-label="移动端核心页面导航" className="glass-panel rounded-2xl p-6">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-[15px] font-semibold text-[#0F1E3C]">
                    核心移动页面快速切换
                  </h3>
                  <p className="mt-1 text-xs text-slate-400">
                    点击下方任意模块即可直接切换左侧手机画面，或直接在手机内操作底部导航栏
                  </p>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                {screenCards.map((card) => {
                  const Icon = card.icon;
                  const active = activeTab === card.id;
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => setActiveTab(card.id)}
                      className={`flex items-start gap-3.5 rounded-2xl border p-4 text-left transition-all ${
                        active
                          ? 'border-[#2563EB] bg-[#F4F8FF] shadow-[0_8px_22px_-12px_rgba(37,99,235,0.28)]'
                          : 'border-slate-200/75 bg-white/80 hover:border-blue-200 hover:bg-[#F8FAFF]'
                      }`}
                    >
                      <span
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${card.iconBg} ${card.iconText}`}
                      >
                        <Icon className="h-4.5 w-4.5" strokeWidth={1.9} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13.5px] font-semibold text-[#0F1E3C]">
                            {card.title}
                          </span>
                          <span className="font-mono text-[11px] font-semibold text-[#1D4ED8] whitespace-nowrap">
                            {card.metric}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-slate-400">
                          {card.subtitle}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Multi-Environment Light / Dark Adaptation Panel (Inspired by Reference Bottom Half) */}
            <section
              aria-label="暗色与浅色多场景适配"
              className="glass-panel rounded-2xl p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-[15px] font-semibold text-[#0F1E3C]">
                    多终端适配，打破办公场景局限性
                  </h3>
                  <p className="mt-1 text-xs text-slate-400">
                    支持一键暗色 / 浅色模式切换，兼顾仓库巡检、差旅外出与夜间审批等全天候场景
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDisplayMode('compare')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#EEF4FF] px-3.5 py-2 text-xs font-semibold text-[#1D4ED8] transition-colors hover:bg-[#DCE9FF] whitespace-nowrap"
                >
                  <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>查看深浅双机对照</span>
                </button>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                {DARK_MODE_SCENARIOS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.title}
                      className="rounded-xl bg-[#F6F9FE] p-4 transition-colors hover:bg-[#EFF5FF]"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EEF4FF] text-[#1D4ED8]">
                          <Icon className="h-4 w-4" strokeWidth={1.9} />
                        </span>
                        <h4 className="text-[13px] font-semibold text-[#0F1E3C]">
                          {item.title}
                        </h4>
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-slate-500">
                        {item.desc}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Real-Time Two-Way Sync Quick Actions */}
            <section
              aria-label="双端实时数据联动"
              className="rounded-2xl bg-gradient-to-br from-[#0F2447] via-[#1D4ED8] to-[#3B82F6] p-6 text-white shadow-[0_18px_36px_-18px_rgba(29,78,216,0.45)]"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-[15px] font-semibold text-white">
                    Web 后台 ↔ 移动端实时数据联动
                  </h3>
                  <p className="mt-1 text-xs text-blue-100/85">
                    当前同步 {projects.length} 个项目 · {stats.pendingTodos} 项待办 ·{' '}
                    {stats.pendingApprovals} 笔待审批事项
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handlePushSampleTodo}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-[#0F2447] transition-colors hover:bg-blue-50 whitespace-nowrap"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>推送待办至手机端</span>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenCreateProject}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-xs transition-colors hover:bg-white/25 whitespace-nowrap"
                  >
                    <span>新建同步项目</span>
                  </button>
                </div>
              </div>
            </section>
          </div>
        </div>
      ) : (
        /* SIDE-BY-SIDE LIGHT + DARK LIVE INTERACTIVE COMPARISON (Reference Bottom Showcase) */
        <section aria-label="深浅色双机对照视图" className="space-y-5">
          {/* Shared Screen Selector Bar */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            {screenCards.map((card) => {
              const Icon = card.icon;
              const active = activeTab === card.id;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => setActiveTab(card.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-all whitespace-nowrap ${
                    active
                      ? 'bg-[#1D4ED8] text-white shadow-sm'
                      : 'glass-panel text-slate-600 hover:text-[#1D4ED8]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{card.title}</span>
                </button>
              );
            })}
          </div>

          <div className="glass-panel rounded-3xl p-6 sm:p-8">
            <div className="grid grid-cols-1 place-items-center gap-8 lg:grid-cols-2">
              <div className="flex flex-col items-center gap-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#0F1E3C]">
                  <Sun className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
                  <span>浅色日间模式 · 明亮通透</span>
                </div>
                <MobilePhoneFrame
                  instanceId="compare-light"
                  theme="light"
                  onToggleTheme={() => setDisplayMode('single')}
                  {...sharedPhoneProps}
                />
              </div>

              <div className="flex flex-col items-center gap-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#0F1E3C]">
                  <Moon className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
                  <span>深色暗光模式 · 护眼聚焦</span>
                </div>
                <MobilePhoneFrame
                  instanceId="compare-dark"
                  theme="dark"
                  onToggleTheme={() => setDisplayMode('single')}
                  {...sharedPhoneProps}
                />
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
