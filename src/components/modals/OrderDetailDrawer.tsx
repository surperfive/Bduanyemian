import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { MerchantOrder, OrderStatus } from '../../types/merchant';
import { DRAWER_TRANSITION } from '../motionConfig';
import { formatCurrency, getOrderStatusLabel } from '../../utils/analytics';

interface OrderDetailDrawerProps {
  order: MerchantOrder | null;
  onClose: () => void;
  onUpdateOrderStatus: (orderId: string, nextStatus: OrderStatus) => void;
}

export function OrderDetailDrawer({
  order,
  onClose,
  onUpdateOrderStatus,
}: OrderDetailDrawerProps) {
  const estimatedProfit = order ? Math.round(order.amount * (order.marginRate / 100)) : 0;

  return (
    <AnimatePresence>
      {order && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="drawer-order-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 bg-slate-950/30 backdrop-blur-xs"
            onClick={onClose}
            aria-hidden="true"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={DRAWER_TRANSITION}
            className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-white/80 bg-white/95 shadow-2xl backdrop-blur-2xl"
          >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200/80 px-7 py-6">
          <div>
            <div className="text-xs text-slate-400">商家订单核销详情</div>
            <h2
              id="drawer-order-title"
              className="mt-1.5 font-mono text-base font-semibold text-slate-900"
            >
              {order.orderNo}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭订单详情抽屉"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-7 overflow-y-auto px-7 py-7 text-sm">
          <div className="border-b border-slate-200/70 pb-6">
            <div className="text-xs text-slate-400">订单成交总额</div>
            <div className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {formatCurrency(order.amount)}
            </div>
            <div className="mt-2 text-xs text-slate-500">
              当前状态：<span className="font-semibold text-[#0F2447]">{getOrderStatusLabel(order.status)}</span>
              {' · '}预估毛利 {formatCurrency(estimatedProfit)} ({order.marginRate}%)
            </div>
          </div>

          <dl className="divide-y divide-slate-200/60 text-xs">
            <div className="flex items-center justify-between py-3.5">
              <dt className="text-slate-400">合作商家</dt>
              <dd className="font-medium text-slate-900">{order.merchantName}</dd>
            </div>
            <div className="flex items-center justify-between py-3.5">
              <dt className="text-slate-400">对接联系人</dt>
              <dd className="font-medium text-slate-800">{order.contactName}</dd>
            </div>
            <div className="flex items-center justify-between py-3.5">
              <dt className="text-slate-400">发货区域仓</dt>
              <dd className="font-medium text-slate-800">{order.storeRegion}</dd>
            </div>
            <div className="flex items-center justify-between py-3.5">
              <dt className="text-slate-400">关联 B端项目</dt>
              <dd className="font-mono font-medium text-[#1D4ED8]">{order.projectCode}</dd>
            </div>
            <div className="flex items-center justify-between py-3.5">
              <dt className="text-slate-400">销售渠道 / SKU 数</dt>
              <dd className="font-medium text-slate-800">
                {order.channel} · {order.skuCount} SKUs
              </dd>
            </div>
            <div className="flex items-center justify-between py-3.5">
              <dt className="text-slate-400">下单时间</dt>
              <dd className="font-mono text-slate-600 tabular-nums">{order.createdAt}</dd>
            </div>
            <div className="flex items-center justify-between py-3.5">
              <dt className="text-slate-400">预计结算日</dt>
              <dd className="font-mono text-slate-600 tabular-nums">{order.settlementDate}</dd>
            </div>
          </dl>

          <div className="space-y-3 border-t border-slate-200/70 pt-6">
            <div className="text-xs font-medium text-slate-700">快捷状态流转</div>
            <div className="flex flex-wrap gap-2">
              {order.status === 'pending_shipment' && (
                <button
                  type="button"
                  onClick={() => onUpdateOrderStatus(order.id, 'in_transit')}
                  className="h-9 rounded-xl bg-[#0F2447] px-4 text-xs font-medium text-white hover:bg-[#163363]"
                >
                  确认出库发货
                </button>
              )}
              {order.status === 'in_transit' && (
                <button
                  type="button"
                  onClick={() => onUpdateOrderStatus(order.id, 'pending_settlement')}
                  className="h-9 rounded-xl bg-[#0F2447] px-4 text-xs font-medium text-white hover:bg-[#163363]"
                >
                  确认签收转待结算
                </button>
              )}
              {order.status === 'pending_settlement' && (
                <button
                  type="button"
                  onClick={() => onUpdateOrderStatus(order.id, 'settled')}
                  className="h-9 rounded-xl bg-[#1D4ED8] px-4 text-xs font-medium text-white hover:bg-[#1E40AF]"
                >
                  立即核销结算
                </button>
              )}
              {order.status === 'settled' && (
                <p className="text-xs text-emerald-700">
                  该商单已完成财务核销与凭证归档。
                </p>
              )}
            </div>
          </div>
        </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
