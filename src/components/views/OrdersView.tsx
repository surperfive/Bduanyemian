import { useState } from 'react';
import { Check, CheckCheck, FileText } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { EASE_OUT_EXPO, SLIDE_SPRING } from '../motionConfig';
import type { MerchantOrder, OrderStatus } from '../../types/merchant';
import {
  filterOrders,
  formatCurrency,
  getOrderStatusLabel,
  paginateItems,
} from '../../utils/analytics';
import { RollingNumber } from '../RollingNumber';
import { TablePagination } from '../TablePagination';

interface OrdersViewProps {
  orders: MerchantOrder[];
  searchQuery: string;
  onClearSearch: () => void;
  onSelectOrder: (order: MerchantOrder) => void;
  onBatchSettle: (orderIds: string[]) => void;
}

const ORDER_TABS: { id: OrderStatus | 'all'; label: string }[] = [
  { id: 'all', label: '全部订单' },
  { id: 'pending_shipment', label: '待发货' },
  { id: 'in_transit', label: '履约中' },
  { id: 'pending_settlement', label: '待结算' },
  { id: 'settled', label: '已结算' },
  { id: 'refunded', label: '已退款' },
];

const STATUS_STYLE: Record<OrderStatus, string> = {
  pending_shipment: 'text-slate-600',
  in_transit: 'text-[#1D4ED8] font-medium',
  pending_settlement: 'text-amber-700 font-medium',
  settled: 'text-emerald-700 font-medium',
  refunded: 'text-rose-700',
};

export function OrdersView({
  orders,
  searchQuery,
  onClearSearch,
  onSelectOrder,
  onBatchSettle,
}: OrdersViewProps) {
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'all'>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  const filtered = filterOrders(orders, {
    query: searchQuery,
    status: statusFilter,
  });

  const pagination = paginateItems(filtered, page, pageSize);
  const pageIds = pagination.items.map((o) => o.id);
  const allSelected =
    pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));

  const toggleAll = () => {
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const toggleOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleConfirmBatchSettle = () => {
    if (selectedIds.length === 0) return;
    onBatchSettle(selectedIds);
    setSelectedIds([]);
  };

  const totalFilteredAmount = filtered.reduce((acc, o) => acc + o.amount, 0);

  return (
    <div className="space-y-7">
      {/* Status filter & contextual batch action bar */}
      <div className="glass-panel flex flex-col gap-4 rounded-2xl p-5 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="tablist"
          aria-label="订单状态筛选"
          className="flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-200/55 p-1"
        >
          {ORDER_TABS.map((tab) => {
            const active = statusFilter === tab.id;
            const count =
              tab.id === 'all'
                ? orders.length
                : orders.filter((o) => o.status === tab.id).length;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => {
                  setStatusFilter(tab.id);
                  setPage(1);
                  setSelectedIds([]);
                }}
                className={`relative inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active ? 'text-[#0F2447]' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="orders-status-slider"
                    transition={SLIDE_SPRING}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-lg bg-white shadow-xs"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
                <span className="relative z-10 font-mono text-[11px] text-slate-400 tabular-nums">
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <AnimatePresence mode="wait" initial={false}>
            {selectedIds.length > 0 ? (
              <motion.div
                key="batch-actions"
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                className="flex items-center gap-3"
              >
                <span className="font-medium text-slate-700">
                  已选中 <span className="font-mono text-[#1D4ED8]">{selectedIds.length}</span> 笔商单
                </span>
                <button
                  type="button"
                  onClick={handleConfirmBatchSettle}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3 font-medium text-white transition-colors hover:bg-[#1E40AF] whitespace-nowrap"
                >
                  <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>批量确认结算</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="text-slate-500 hover:text-slate-900"
                >
                  取消选择
                </button>
              </motion.div>
            ) : (
              <motion.div
                key="summary-count"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="flex items-center gap-1.5 text-slate-500"
              >
                <span>汇总 {filtered.length} 笔 ·</span>
                <RollingNumber
                  value={formatCurrency(totalFilteredAmount)}
                  className="font-semibold text-[#0F1E3C]"
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Noise-Reduced 3-Zone Orders Table with Numbered Pagination */}
      <section aria-label="商家订单明细列表" className="glass-panel rounded-2xl p-7">
        {filtered.length === 0 ? (
          <div className="py-16 text-center">
            <h2 className="text-base font-semibold text-slate-900">暂无匹配的商家订单</h2>
            <p className="mt-1.5 text-sm text-slate-500">请尝试切换订单状态标签或清空搜索条件。</p>
            <button
              type="button"
              onClick={() => {
                setStatusFilter('all');
                setPage(1);
                onClearSearch();
              }}
              className="mt-5 h-9 rounded-xl border border-slate-300 bg-white px-4 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              显示全部订单
            </button>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] border-collapse text-left">
                <thead>
                  <tr className="border-y border-slate-200/80 bg-[#F5F8FC] text-xs font-medium text-slate-500">
                    <th className="w-10 py-3.5 pl-3 pr-2">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={allSelected}
                        aria-label="全选当前页订单"
                        onClick={toggleAll}
                        className={`flex h-4 w-4 items-center justify-center rounded border transition-colors ${
                          allSelected
                            ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                            : 'border-slate-300 bg-white hover:border-[#1D4ED8]'
                        }`}
                      >
                        {allSelected && <Check className="h-3 w-3" strokeWidth={2.5} />}
                      </button>
                    </th>
                    <th className="w-14 px-2 py-3.5 font-medium whitespace-nowrap">序号</th>
                    <th className="px-3 py-3.5 font-medium whitespace-nowrap">订单编号 / 关联项目</th>
                    <th className="px-3.5 py-3.5 font-medium whitespace-nowrap">商家与区域仓</th>
                    <th className="px-3.5 py-3.5 font-medium whitespace-nowrap">渠道 / SKU</th>
                    <th className="px-3.5 py-3.5 text-right font-medium whitespace-nowrap">成交金额</th>
                    <th className="px-3.5 py-3.5 text-right font-medium whitespace-nowrap">毛利率</th>
                    <th className="px-3.5 py-3.5 font-medium whitespace-nowrap">状态</th>
                    <th className="py-3.5 pl-3 pr-3 text-right font-medium whitespace-nowrap">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/60 text-sm leading-[1.45]">
                  {pagination.items.map((order, index) => {
                    const checked = selectedIds.includes(order.id);
                    const seqNo = String(pagination.startIndex + index + 1).padStart(2, '0');
                    return (
                      <tr
                        key={order.id}
                        className={`group transition-colors duration-150 hover:bg-[#EFF6FF] ${
                          checked ? 'bg-[#E6F0FF]/75' : ''
                        }`}
                      >
                        <td className="py-4 pl-3 pr-2">
                          <button
                            type="button"
                            role="checkbox"
                            aria-checked={checked}
                            aria-label={`选择订单 ${order.orderNo}`}
                            onClick={() => toggleOne(order.id)}
                            className={`flex h-4 w-4 items-center justify-center rounded border transition-colors ${
                              checked
                                ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                                : 'border-slate-300 bg-white hover:border-[#1D4ED8]'
                            }`}
                          >
                            {checked && <Check className="h-3 w-3" strokeWidth={2.5} />}
                          </button>
                        </td>
                        <td className="px-2 py-4 font-mono text-xs text-slate-400 tabular-nums">
                          {seqNo}
                        </td>
                        <td className="px-3 py-4">
                          <button
                            type="button"
                            onClick={() => onSelectOrder(order)}
                            className="text-left focus-visible:outline-none"
                          >
                            <div className="font-mono text-[13px] font-semibold text-[#1D4ED8] group-hover:underline">
                              {order.orderNo}
                            </div>
                            <div className="mt-1 font-mono text-[11px] text-slate-400">
                              {order.projectCode} · 结算日 {order.settlementDate}
                            </div>
                          </button>
                        </td>
                        <td className="px-3.5 py-4">
                          <div className="text-[13px] font-medium text-slate-800">
                            {order.merchantName}
                          </div>
                          <div className="mt-1 text-xs text-slate-400">
                            {order.storeRegion} · {order.contactName}
                          </div>
                        </td>
                        <td className="px-3.5 py-4 text-xs text-slate-600">
                          <div>{order.channel}</div>
                          <div className="mt-1 font-mono text-slate-400 tabular-nums">
                            {order.skuCount} SKUs
                          </div>
                        </td>
                        <td className="px-3.5 py-4 text-right font-mono text-[13px] font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                          {formatCurrency(order.amount)}
                        </td>
                        <td className="px-3.5 py-4 text-right font-mono text-xs text-slate-700 tabular-nums">
                          {order.marginRate.toFixed(1)}%
                        </td>
                        <td className="px-3.5 py-4 whitespace-nowrap">
                          <span className={`text-xs ${STATUS_STYLE[order.status]}`}>
                            {getOrderStatusLabel(order.status)}
                          </span>
                        </td>
                        <td className="py-4 pl-3 pr-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onSelectOrder(order)}
                            aria-label={`查看订单详情：${order.orderNo}`}
                            title="查看订单明细"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#1D4ED8] transition-colors hover:bg-white"
                          >
                            <FileText className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <TablePagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              pageSize={pagination.pageSize}
              totalItems={pagination.totalItems}
              onPageChange={setPage}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setPage(1);
              }}
              pageSizeOptions={[5, 10, 20]}
            />
          </>
        )}
      </section>
    </div>
  );
}
