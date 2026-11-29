import { useState, type FormEvent } from 'react';
import { Check, RotateCcw } from 'lucide-react';
import type { MerchantSettings } from '../../types/merchant';
import { CustomSelect } from '../CustomSelect';

interface SettingsViewProps {
  settings: MerchantSettings;
  onSaveSettings: (next: MerchantSettings) => void;
  onResetDemoData: () => void;
}

export function SettingsView({
  settings,
  onSaveSettings,
  onResetDemoData,
}: SettingsViewProps) {
  const [draft, setDraft] = useState<MerchantSettings>(settings);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.organizationName.trim() || !draft.operatorName.trim()) {
      setError('组织名称与负责人姓名不能为空');
      return;
    }
    if (!draft.contactEmail.includes('@')) {
      setError('请输入有效的联系邮箱地址');
      return;
    }
    setError(null);
    onSaveSettings({
      ...draft,
      organizationName: draft.organizationName.trim(),
      operatorName: draft.operatorName.trim(),
      operatorRole: draft.operatorRole.trim() || '运营负责人',
      contactEmail: draft.contactEmail.trim(),
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2600);
  };

  return (
    <div className="grid grid-cols-1 gap-7 xl:grid-cols-12">
      <form
        onSubmit={handleSubmit}
        className="glass-panel rounded-2xl p-7 xl:col-span-8"
        noValidate
      >
        <div className="border-b border-slate-200/70 pb-5">
          <h2 className="text-[15px] font-semibold tracking-tight text-slate-900">
            商家组织与运营配置
          </h2>
          <p className="mt-1.5 text-xs text-slate-500">
            配置当前 B端工作台的组织抬头、默认结算周期及风控预警阈值，修改将实时同步至侧边栏与报表。
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-rose-200 bg-rose-50/90 px-4 py-3 text-xs font-medium text-rose-700"
          >
            {error}
          </div>
        )}

        <div className="mt-7 grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div>
            <label
              htmlFor="setting-org"
              className="block text-xs font-medium text-slate-700"
            >
              企业 / 供应链中心名称
            </label>
            <input
              id="setting-org"
              type="text"
              value={draft.organizationName}
              onChange={(e) => setDraft({ ...draft, organizationName: e.target.value })}
              className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white/90 px-3.5 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="setting-operator"
              className="block text-xs font-medium text-slate-700"
            >
              当前操作人姓名
            </label>
            <input
              id="setting-operator"
              type="text"
              value={draft.operatorName}
              onChange={(e) => setDraft({ ...draft, operatorName: e.target.value })}
              className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white/90 px-3.5 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="setting-role"
              className="block text-xs font-medium text-slate-700"
            >
              岗位角色
            </label>
            <input
              id="setting-role"
              type="text"
              value={draft.operatorRole}
              onChange={(e) => setDraft({ ...draft, operatorRole: e.target.value })}
              className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white/90 px-3.5 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="setting-email"
              className="block text-xs font-medium text-slate-700"
            >
              对账通知邮箱
            </label>
            <input
              id="setting-email"
              type="email"
              value={draft.contactEmail}
              onChange={(e) => setDraft({ ...draft, contactEmail: e.target.value })}
              className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white/90 px-3.5 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="setting-cycle"
              className="block text-xs font-medium text-slate-700"
            >
              默认商家结算周期
            </label>
            <CustomSelect
              id="setting-cycle"
              value={draft.settlementCycle}
              onChange={(nextCycle) =>
                setDraft({
                  ...draft,
                  settlementCycle: nextCycle,
                })
              }
              ariaLabel="默认商家结算周期"
              size="lg"
              fullWidth
              className="mt-1.5"
              options={[
                { value: 'T+1', label: 'T+1 极速清分' },
                { value: 'T+3', label: 'T+3 标准结算' },
                { value: 'T+7', label: 'T+7 周期对账' },
                { value: '月结', label: '月度统一结算' },
              ]}
            />
          </div>

          <div>
            <label
              htmlFor="setting-threshold"
              className="block text-xs font-medium text-slate-700"
            >
              预算消耗预警阈值 ({draft.riskAlertThreshold}%)
            </label>
            <input
              id="setting-threshold"
              type="range"
              min={60}
              max={95}
              step={5}
              value={draft.riskAlertThreshold}
              onChange={(e) =>
                setDraft({ ...draft, riskAlertThreshold: Number(e.target.value) })
              }
              className="mt-3 w-full accent-[#1D4ED8]"
            />
          </div>
        </div>

        <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200/70 pt-6">
          <div className="flex items-center gap-2 text-xs text-emerald-700">
            {savedNotice && (
              <>
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>配置已保存并即时生效</span>
              </>
            )}
          </div>
          <button
            type="submit"
            className="h-9 rounded-xl bg-[#0F2447] px-5 text-xs font-medium text-white transition-colors hover:bg-[#163363]"
          >
            保存配置
          </button>
        </div>
      </form>

      <aside className="glass-panel flex flex-col justify-between rounded-2xl p-7 xl:col-span-4">
        <div>
          <h2 className="text-[15px] font-semibold tracking-tight text-slate-900">
            本地工作台数据管理
          </h2>
          <p className="mt-2.5 text-xs leading-relaxed text-slate-500">
            当前所有新建项目、进度更新、待办状态与结算核销操作均自动持久化在浏览器本地存储中，刷新页面不会丢失。
          </p>
        </div>

        <div className="mt-7 border-t border-slate-200/70 pt-6">
          <button
            type="button"
            onClick={() => {
              onResetDemoData();
            }}
            className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-xs font-medium text-slate-700 transition-colors hover:border-slate-400 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>恢复初始演示数据</span>
          </button>
        </div>
      </aside>
    </div>
  );
}
