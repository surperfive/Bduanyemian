import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { EASE_OUT_EXPO, SLIDE_SPRING } from '../motionConfig';
import type { NewProjectInput, ProjectPriority } from '../../types/merchant';
import { validateProjectInput } from '../../utils/analytics';
import { CustomSelect } from '../CustomSelect';

interface CreateProjectModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (input: NewProjectInput) => void;
}

const INITIAL_FORM: NewProjectInput = {
  name: '',
  merchantName: '',
  category: '供应链履约',
  owner: '',
  budget: '',
  deadline: '2026-12-20',
  priority: 'high',
  summary: '',
};

export function CreateProjectModal({
  open,
  onClose,
  onCreate,
}: CreateProjectModalProps) {
  const [form, setForm] = useState<NewProjectInput>(INITIAL_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof NewProjectInput, string>>>({});

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const validation = validateProjectInput(form);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }
    onCreate(form);
    setForm(INITIAL_FORM);
    setErrors({});
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-project-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 bg-slate-950/35 backdrop-blur-xs"
            onClick={onClose}
            aria-hidden="true"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
            className="relative z-10 w-full max-w-lg rounded-2xl border border-white/90 bg-white/95 p-7 shadow-2xl backdrop-blur-xl"
          >
        <div className="flex items-center justify-between border-b border-slate-200/70 pb-5">
          <div>
            <h2 id="create-project-title" className="text-base font-semibold text-slate-900">
              新建 B端协同项目
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              录入合作商家、预算规模与目标交付节点，项目将同步进入经营看板与整理清单
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭新建项目弹窗"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
          <div>
            <label htmlFor="prj-name" className="block text-xs font-medium text-slate-700">
              项目名称 <span className="text-rose-600">*</span>
            </label>
            <input
              id="prj-name"
              type="text"
              value={form.name}
              onChange={(e) => {
                setForm({ ...form, name: e.target.value });
                if (errors.name) setErrors({ ...errors, name: undefined });
              }}
              placeholder="例如：华南区春季旗舰门店供货协同"
              className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none"
            />
            {errors.name && (
              <p role="alert" className="mt-1 text-xs text-rose-600">
                {errors.name}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="prj-merchant" className="block text-xs font-medium text-slate-700">
                关联商家名称 <span className="text-rose-600">*</span>
              </label>
              <input
                id="prj-merchant"
                type="text"
                value={form.merchantName}
                onChange={(e) => {
                  setForm({ ...form, merchantName: e.target.value });
                  if (errors.merchantName) setErrors({ ...errors, merchantName: undefined });
                }}
                placeholder="例如：星耀智造商贸集团"
                className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none"
              />
              {errors.merchantName && (
                <p role="alert" className="mt-1 text-xs text-rose-600">
                  {errors.merchantName}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="prj-owner" className="block text-xs font-medium text-slate-700">
                项目负责人 <span className="text-rose-600">*</span>
              </label>
              <input
                id="prj-owner"
                type="text"
                value={form.owner}
                onChange={(e) => {
                  setForm({ ...form, owner: e.target.value });
                  if (errors.owner) setErrors({ ...errors, owner: undefined });
                }}
                placeholder="例如：林致远"
                className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none"
              />
              {errors.owner && (
                <p role="alert" className="mt-1 text-xs text-rose-600">
                  {errors.owner}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="prj-category" className="block text-xs font-medium text-slate-700">
                业务分类
              </label>
              <CustomSelect
                id="prj-category"
                value={form.category}
                onChange={(nextCategory) => setForm({ ...form, category: nextCategory })}
                ariaLabel="业务分类"
                size="lg"
                fullWidth
                className="mt-1.5"
                options={[
                  { value: '供应链履约', label: '供应链履约' },
                  { value: '政企集采', label: '政企集采' },
                  { value: '商家数字化', label: '商家数字化' },
                  { value: '渠道运营', label: '渠道运营' },
                  { value: '门店交付', label: '门店交付' },
                ]}
              />
            </div>

            <div>
              <label htmlFor="prj-budget" className="block text-xs font-medium text-slate-700">
                项目预算 (元) <span className="text-rose-600">*</span>
              </label>
              <input
                id="prj-budget"
                type="number"
                min={1}
                step={1000}
                value={form.budget}
                onChange={(e) => {
                  setForm({ ...form, budget: e.target.value });
                  if (errors.budget) setErrors({ ...errors, budget: undefined });
                }}
                placeholder="350000"
                className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none"
              />
              {errors.budget && (
                <p role="alert" className="mt-1 text-xs text-rose-600">
                  {errors.budget}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="prj-deadline" className="block text-xs font-medium text-slate-700">
                目标交付日 <span className="text-rose-600">*</span>
              </label>
              <input
                id="prj-deadline"
                type="date"
                value={form.deadline}
                onChange={(e) => {
                  setForm({ ...form, deadline: e.target.value });
                  if (errors.deadline) setErrors({ ...errors, deadline: undefined });
                }}
                className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
              />
              {errors.deadline && (
                <p role="alert" className="mt-1 text-xs text-rose-600">
                  {errors.deadline}
                </p>
              )}
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-700">优先级</span>
            <div className="mt-1.5 inline-flex items-center gap-1 rounded-xl bg-slate-100 p-1">
              {(
                [
                  { id: 'high', label: '高优先级' },
                  { id: 'medium', label: '常规推进' },
                  { id: 'normal', label: '标准排期' },
                ] as { id: ProjectPriority; label: string }[]
              ).map((opt) => {
                const active = form.priority === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setForm({ ...form, priority: opt.id })}
                    className={`relative h-8 rounded-lg px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                      active ? 'text-white' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="modal-priority-slider"
                        transition={SLIDE_SPRING}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-lg bg-[#0F2447] shadow-xs"
                      />
                    )}
                    <span className="relative z-10">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="prj-summary" className="block text-xs font-medium text-slate-700">
              项目整理说明
            </label>
            <textarea
              id="prj-summary"
              rows={3}
              value={form.summary}
              onChange={(e) => setForm({ ...form, summary: e.target.value })}
              placeholder="简要记录该 B端项目的核心交付范围、风控要点或结算口径..."
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200/70 pt-5">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-xl border border-slate-200 bg-white px-4 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              取消
            </button>
            <button
              type="submit"
              className="h-9 rounded-xl bg-[#0F2447] px-5 text-xs font-medium text-white transition-colors hover:bg-[#163363]"
            >
              确认创建项目
            </button>
          </div>
        </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
