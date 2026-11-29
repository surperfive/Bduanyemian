import { useState } from 'react';
import { Banknote, CheckCircle2, Clock3, ShieldCheck, Wallet } from 'lucide-react';
import { motion } from 'motion/react';
import { SLIDE_SPRING } from '../motionConfig';
import type { SettlementRecord } from '../../types/merchant';
import { computeFinanceSummary, formatCurrency } from '../../utils/analytics';
import { RollingNumber } from '../RollingNumber';

interface FinanceViewProps {
  settlements: SettlementRecord[];
  searchQuery: string;
  onExecuteSettlement: (settlementId: string) => void;
}

const STATUS_META: Record<SettlementRecord['status'], { label: string; className: string }> = {
  ready: { label: '待发起打款', className: 'text-amber-700 font-medium' },
  processing: { label: '银行划拨中', className: 'text-[#1D4ED8] font-medium' },
  paid: { label: '已结清到账', className: 'text-emerald-700 font-medium' },
};

export function FinanceView({
  settlements,
  searchQuery,
  onExecuteSettlement,
}: FinanceViewProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | SettlementRecord['status']>('all');
  const summary = computeFinanceSummary(settlements);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filtered = settlements.filter((item) => {
    if (statusFilter !== 'all' && item.status !== statusFilter) return false;
    if (!normalizedQuery) return true;
    return (
      item.batchNo.toLowerCase().includes(normalizedQuery) ||
      item.merchantName.toLowerCase().includes(normalizedQuery) ||
      item.period.toLowerCase().includes(normalizedQuery)
    );
  });

  const statItems = [
    {
      id: 'ready',
      label: '待发起结算净额',
      value: formatCurrency(summary.readyAmount),
      sub: `${summary.readyCount} 个批次待财务确认`,
      subClass: 'text-amber-600',
      icon: Wallet,
      iconBg: 'bg-[#EEF4FF]',
      iconText: 'text-[#1D4ED8]',
    },
    {
      id: 'processing',
      label: '划拨处理中金额',
      value: formatCurrency(summary.processingAmount),
      sub: '预计 2 小时内完成公户入账',
      subClass: 'text-slate-400',
      icon: Clock3,
      iconBg: 'bg-[#ECFEFF]',
      iconText: 'text-[#0284C7]',
    },
    {
      id: 'paid',
      label: '本月已结清总额',
      value: formatCurrency(summary.paidAmount),
      sub: '回执与电子凭证已全部归档',
      subClass: 'text-emerald-600',
      icon: ShieldCheck,
      iconBg: 'bg-[#ECFDF5]',
      iconText: 'text-[#059669]',
    },
    {
      id: 'fee',
      label: '平台履约技术服务费',
      value: formatCurrency(summary.totalPlatformFee),
      sub: '统一按合同约定的 2.0% 费率计提',
      subClass: 'text-slate-400',
      icon: Banknote,
      iconBg: 'bg-[#EEF2FF]',
      iconText: 'text-[#4338CA]',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Unified 4-metric financial summary card matching Overview Statistics hierarchy */}
      <section aria-label="财务结算汇总指标" className="glass-panel rounded-2xl p-6">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {statItems.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.id}
                className="flex flex-col items-center rounded-xl px-3 py-3 text-center transition-colors hover:bg-[#F5F9FF]/80"
              >
                <span
                  aria-hidden="true"
                  className={`flex h-12 w-12 items-center justify-center rounded-full ${item.iconBg} ${item.iconText}`}
                >
                  <Icon className="h-5 w-5" strokeWidth={1.85} />
                </span>
                <div className="mt-3.5 text-[19px] font-bold tracking-tight text-[#0F1E3C]">
                  <RollingNumber value={item.value} />
                </div>
                <div className="mt-1 text-xs font-medium text-slate-400">{item.label}</div>
                <div className={`mt-0.5 text-[11px] font-medium ${item.subClass}`}>{item.sub}</div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Settlement Ledger */}
      <section aria-label="商家对账结算批次" className="glass-panel rounded-2xl p-7">
        <div className="flex flex-col gap-4 pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-[15px] font-semibold tracking-tight text-slate-900">
              商家对账结算批次
            </h2>
            <p className="mt-1.5 text-xs text-slate-500">
              核对各商家周期成交总额、服务费扣减与应付净额，支持一键触发清分打款
            </p>
          </div>

          <div
            role="tablist"
            aria-label="结算状态筛选"
            className="inline-flex items-center gap-1 self-start rounded-xl bg-slate-200/55 p-1"
          >
            {(
              [
                { id: 'all', label: '全部' },
                { id: 'ready', label: '待打款' },
                { id: 'processing', label: '划拨中' },
                { id: 'paid', label: '已结清' },
              ] as const
            ).map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setStatusFilter(tab.id)}
                  className={`relative rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    active ? 'text-[#0F2447]' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="finance-status-slider"
                      transition={SLIDE_SPRING}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-lg bg-white shadow-xs"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left">
            <thead>
              <tr className="border-y border-slate-200/80 bg-[#F5F8FC] text-xs font-medium text-slate-500">
                <th className="w-14 py-3.5 pl-3 pr-2 font-medium whitespace-nowrap">序号</th>
                <th className="px-3 py-3.5 font-medium whitespace-nowrap">结算批次号 / 账期</th>
                <th className="px-3.5 py-3.5 font-medium whitespace-nowrap">合作商家</th>
                <th className="px-3.5 py-3.5 text-right font-medium whitespace-nowrap">关联商单数</th>
                <th className="px-3.5 py-3.5 text-right font-medium whitespace-nowrap">周期总成交</th>
                <th className="px-3.5 py-3.5 text-right font-medium whitespace-nowrap">技术服务费</th>
                <th className="px-3.5 py-3.5 text-right font-medium whitespace-nowrap">应付净额</th>
                <th className="py-3.5 pl-3.5 pr-3 text-right font-medium whitespace-nowrap">结算状态与操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/60 text-sm leading-[1.45]">
              {filtered.map((record, index) => (
                <tr key={record.id} className="transition-colors duration-150 hover:bg-[#EFF6FF]">
                  <td className="py-4 pl-3 pr-2 font-mono text-xs text-slate-400 tabular-nums">
                    {String(index + 1).padStart(2, '0')}
                  </td>
                  <td className="px-3 py-4">
                    <div className="font-mono text-[13px] font-semibold text-[#1D4ED8]">
                      {record.batchNo}
                    </div>
                    <div className="mt-1 font-mono text-[11px] text-slate-400">
                      {record.period}
                    </div>
                  </td>
                  <td className="px-3.5 py-4 text-[13px] font-medium text-slate-800">
                    {record.merchantName}
                  </td>
                  <td className="px-3.5 py-4 text-right font-mono text-xs text-slate-600 tabular-nums">
                    {record.orderCount} 笔
                  </td>
                  <td className="px-3.5 py-4 text-right font-mono text-[13px] text-slate-700 tabular-nums">
                    {formatCurrency(record.grossAmount)}
                  </td>
                  <td className="px-3.5 py-4 text-right font-mono text-xs text-slate-500 tabular-nums">
                    -{formatCurrency(record.platformFee)}
                  </td>
                  <td className="px-3.5 py-4 text-right font-mono text-[13px] font-semibold text-[#0F2447] tabular-nums">
                    {formatCurrency(record.netPayable)}
                  </td>
                  <td className="py-4 pl-3.5 pr-3 text-right">
                    <div className="flex items-center justify-end gap-3.5">
                      <span className={`text-xs whitespace-nowrap ${STATUS_META[record.status].className}`}>
                        {STATUS_META[record.status].label}
                      </span>
                      {record.status === 'ready' && (
                        <button
                          type="button"
                          onClick={() => onExecuteSettlement(record.id)}
                          className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#0F2447] px-3 text-xs font-medium text-white transition-colors hover:bg-[#163363] whitespace-nowrap"
                        >
                          <span>确认打款</span>
                        </button>
                      )}
                      {record.status === 'processing' && (
                        <button
                          type="button"
                          onClick={() => onExecuteSettlement(record.id)}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-blue-200 bg-blue-50/70 px-3 text-xs font-medium text-[#1D4ED8] transition-colors hover:bg-blue-100 whitespace-nowrap"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>核销到账</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
