import {
  FolderKanban,
  LayoutDashboard,
  Plus,
  ReceiptText,
  Settings,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { ActiveView } from '../types/merchant';
import { DRAWER_TRANSITION, SLIDE_SPRING } from './motionConfig';

interface SidebarProps {
  activeView: ActiveView;
  onSelectView: (view: ActiveView) => void;
  activeProjectCount: number;
  pendingOrderCount: number;
  readySettlementCount: number;
  operatorName: string;
  operatorRole: string;
  organizationName: string;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onOpenCreateProject: () => void;
}

interface NavItemConfig {
  id: ActiveView;
  label: string;
  icon: typeof LayoutDashboard;
  count?: number;
}

export function Sidebar({
  activeView,
  onSelectView,
  activeProjectCount,
  pendingOrderCount,
  readySettlementCount,
  operatorName,
  operatorRole,
  organizationName,
  mobileOpen,
  onCloseMobile,
  onOpenCreateProject,
}: SidebarProps) {
  const coreItems: NavItemConfig[] = [
    { id: 'overview', label: '经营看板', icon: LayoutDashboard },
    { id: 'projects', label: '项目管理', icon: FolderKanban, count: activeProjectCount },
    { id: 'orders', label: '商家与订单', icon: ShoppingBag, count: pendingOrderCount },
  ];

  const opsItems: NavItemConfig[] = [
    { id: 'finance', label: '财务结算', icon: ReceiptText, count: readySettlementCount },
    { id: 'settings', label: '系统设置', icon: Settings },
  ];

  const handleNavigate = (view: ActiveView) => {
    onSelectView(view);
    onCloseMobile();
  };

  const renderGroup = (title: string, items: NavItemConfig[], layoutPrefix: string) => (
    <div className="space-y-1">
      <div className="px-3.5 pb-2 pt-1 text-[11px] font-semibold tracking-wider text-slate-400">
        {title}
      </div>
      {items.map((item) => {
        const Icon = item.icon;
        const isActive = activeView === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => handleNavigate(item.id)}
            aria-current={isActive ? 'page' : undefined}
            className={`group relative flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-[13.5px] transition-colors duration-150 whitespace-nowrap ${
              isActive
                ? 'font-semibold text-[#1D4ED8]'
                : 'font-medium text-slate-500 hover:bg-slate-100/75 hover:text-slate-900'
            }`}
          >
            {isActive && (
              <motion.span
                layoutId={`${layoutPrefix}-active-bg`}
                transition={SLIDE_SPRING}
                aria-hidden="true"
                className="absolute inset-0 rounded-xl bg-[#EEF4FF]"
              />
            )}
            <span className="relative z-10 flex items-center gap-3 min-w-0">
              <Icon
                className={`h-[17px] w-[17px] shrink-0 transition-colors duration-150 ${
                  isActive ? 'text-[#1D4ED8]' : 'text-slate-400 group-hover:text-slate-700'
                }`}
                strokeWidth={isActive ? 2.1 : 1.75}
              />
              <span className="truncate">{item.label}</span>
            </span>
            {typeof item.count === 'number' && item.count > 0 && (
              <span
                className={`relative z-10 font-mono text-[11px] font-semibold tabular-nums transition-colors duration-150 ${
                  isActive ? 'text-[#1D4ED8]' : 'text-slate-400'
                }`}
              >
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );

  const renderSidebarContent = (layoutPrefix: string, showClose: boolean) => (
    <div className="flex h-full flex-col justify-between px-4 py-6">
      <div>
        {/* Brand Identity */}
        <div className="flex items-center justify-between px-2.5 pb-7">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              aria-hidden="true"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#0F2447] to-[#2563EB] text-white shadow-xs"
            >
              <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="none">
                <path
                  d="M4 15.5C4 11.5 7.5 8 12.5 8C16.2 8 19 9.8 20.5 12.5C18.8 11.9 17.2 12 15.6 13C14 14 12.6 15.8 9.2 15.8C7.1 15.8 5.2 15.7 4 15.5Z"
                  fill="currentColor"
                />
                <path
                  d="M5.5 18.2H18.5"
                  stroke="#93C5FD"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            <span className="text-[17px] font-bold tracking-tight text-[#0F1E3C] whitespace-nowrap">
              蓝鲸商枢
            </span>
          </div>
          {showClose && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="关闭导航菜单"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200/60 hover:text-slate-900 lg:hidden"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        <nav aria-label="主导航" className="space-y-6">
          {renderGroup('核心业务', coreItems, layoutPrefix)}
          {renderGroup('财务与配置', opsItems, layoutPrefix)}
        </nav>
      </div>

      {/* Bottom Executive Quick-Create Spotlight Card + Operator Link */}
      <div className="space-y-3.5 pt-4">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0F2447] via-[#1D4ED8] to-[#3B82F6] p-4 text-white shadow-[0_14px_28px_-12px_rgba(29,78,216,0.45)]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full bg-white/12 blur-md"
          />
          <div className="relative z-10">
            <div className="flex items-center gap-1.5 text-[13px] font-semibold tracking-tight text-white">
              <Sparkles className="h-3.5 w-3.5 text-sky-200" aria-hidden="true" />
              <span>B端项目速建</span>
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-blue-100/85">
              当前 {activeProjectCount} 个项目推进中，快速发起商家协同排期。
            </p>
            <button
              type="button"
              onClick={() => {
                onCloseMobile();
                onOpenCreateProject();
              }}
              className="mt-3.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-white py-2 text-xs font-semibold text-[#0F2447] transition-colors hover:bg-blue-50"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden="true" />
              <span>新建 B端项目</span>
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => handleNavigate('settings')}
          className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-slate-100/80"
        >
          <span
            aria-hidden="true"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EEF4FF] text-xs font-bold text-[#1D4ED8]"
          >
            {operatorName.slice(0, 1)}
          </span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] font-semibold text-[#0F1E3C]">{operatorName}</div>
            <div className="truncate text-[11px] text-slate-400">
              {operatorRole} · {organizationName}
            </div>
          </div>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="glass-sidebar hidden w-[240px] shrink-0 lg:sticky lg:top-0 lg:block lg:h-screen">
        {renderSidebarContent('desktop-sidebar', false)}
      </aside>

      <AnimatePresence>
        {mobileOpen && (
          <div
            className="fixed inset-0 z-50 flex lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="移动端导航菜单"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="fixed inset-0 bg-slate-900/35 backdrop-blur-xs"
              onClick={onCloseMobile}
              aria-hidden="true"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={DRAWER_TRANSITION}
              className="relative z-10 flex h-full w-[256px] max-w-[82vw] flex-col bg-white/95 backdrop-blur-xl shadow-2xl"
            >
              {renderSidebarContent('mobile-sidebar', true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
