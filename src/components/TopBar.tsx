import { Download, Menu, Plus, Search, X } from 'lucide-react';
import type { ActiveView } from '../types/merchant';

interface TopBarProps {
  activeView: ActiveView;
  isProjectDetail?: boolean;
  operatorName: string;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onOpenMobileMenu: () => void;
  onPrimaryAction: () => void;
  onExportCsv: () => void;
  onOpenSettings: () => void;
}

const VIEW_META: Record<ActiveView, { eyebrow: string; title: string; ctaLabel: string }> = {
  overview: { eyebrow: '商家后台 · 欢迎回来', title: '经营数据看板', ctaLabel: '新建项目' },
  projects: { eyebrow: '商家后台 · 项目台账', title: 'B端项目整理', ctaLabel: '新建项目' },
  orders: { eyebrow: '商家后台 · 履约核销', title: '商家与订单核销', ctaLabel: '导出订单 CSV' },
  finance: { eyebrow: '商家后台 · 清分中心', title: '财务对账与结算', ctaLabel: '导出对账明细' },
  mobile: { eyebrow: '商家后台 · 多端协同', title: '移动端 APP 体验', ctaLabel: '新建项目' },
  settings: { eyebrow: '商家后台 · 权限与参数', title: '组织与系统设置', ctaLabel: '新建项目' },
};

export function TopBar({
  activeView,
  isProjectDetail = false,
  operatorName,
  searchQuery,
  onSearchChange,
  onOpenMobileMenu,
  onPrimaryAction,
  onExportCsv,
  onOpenSettings,
}: TopBarProps) {
  const meta = isProjectDetail
    ? { eyebrow: '商家后台 · 项目详情', title: 'B端项目详情页', ctaLabel: '新建项目' }
    : VIEW_META[activeView];
  const isExportPrimary = !isProjectDetail && (activeView === 'orders' || activeView === 'finance');

  return (
    <header className="sticky top-0 z-30 px-5 pt-4 sm:px-8 lg:px-9">
      <div className="glass-panel mx-auto flex h-[68px] max-w-[1440px] items-center justify-between gap-4 rounded-2xl px-5 sm:px-6">
        {/* Zone 1: Mobile menu button + 2-line stacked greeting & view title */}
        <div className="flex items-center gap-3.5 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="打开导航菜单"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <div className="truncate text-[11px] font-medium text-slate-400">
              {meta.eyebrow}，{operatorName}
            </div>
            <h1 className="mt-0.5 truncate text-[16px] font-bold tracking-tight text-[#0F1E3C]">
              {meta.title}
            </h1>
          </div>
        </div>

        {/* Zone 2: Clean live global search */}
        <div className="relative hidden max-w-[340px] flex-1 md:block">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="搜索项目编号、商家名称或订单号..."
            aria-label="搜索项目、商家或订单"
            className="h-9 w-full rounded-xl border border-slate-200/80 bg-[#F6F8FC] pl-10 pr-8 text-[13px] text-slate-800 placeholder:text-slate-400 transition-colors focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="清空搜索"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Zone 3: Primary CTA + Operator Avatar */}
        <div className="flex items-center gap-3 shrink-0">
          {isExportPrimary ? (
            <button
              type="button"
              onClick={onExportCsv}
              className="inline-flex h-9 items-center gap-2 rounded-xl bg-[#1D4ED8] px-4 text-xs font-semibold text-white transition-colors duration-150 hover:bg-[#1E40AF] whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{meta.ctaLabel}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onPrimaryAction}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#1D4ED8] px-4 text-xs font-semibold text-white transition-colors duration-150 hover:bg-[#1E40AF] whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{meta.ctaLabel}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label={`进入 ${operatorName} 的账号与系统设置`}
            className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full border border-blue-200/80 bg-[#EEF4FF] text-xs font-bold text-[#1D4ED8] transition-colors hover:bg-[#DCE9FF] sm:inline-flex"
          >
            {operatorName.slice(0, 1)}
          </button>
        </div>
      </div>
    </header>
  );
}
