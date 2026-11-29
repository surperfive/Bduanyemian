import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { DRAWER_TRANSITION, SLIDE_SPRING } from '../motionConfig';
import type { MerchantProject, ProjectStage } from '../../types/merchant';
import { formatCurrency, getStageLabel } from '../../utils/analytics';
import { MonogramAvatar } from '../MonogramAvatar';

interface ProjectDetailDrawerProps {
  project: MerchantProject | null;
  onClose: () => void;
  onUpdateProject: (
    projectId: string,
    updates: Partial<Pick<MerchantProject, 'stage' | 'progress' | 'completedTasks'>>,
  ) => void;
  onAddLog: (projectId: string, content: string) => void;
}

const STAGES: ProjectStage[] = ['planning', 'active', 'review', 'completed'];

export function ProjectDetailDrawer({
  project,
  onClose,
  onUpdateProject,
  onAddLog,
}: ProjectDetailDrawerProps) {
  const [logInput, setLogInput] = useState('');

  const handleProgressChange = (nextProgress: number) => {
    if (!project) return;
    const completedTasks = Math.round((nextProgress / 100) * project.totalTasks);
    const nextStage: ProjectStage =
      nextProgress === 100 ? 'completed' : project.stage === 'completed' ? 'review' : project.stage;
    onUpdateProject(project.id, {
      progress: nextProgress,
      completedTasks,
      stage: nextStage,
    });
  };

  const handleStageChange = (stage: ProjectStage) => {
    if (!project) return;
    const updates: Partial<Pick<MerchantProject, 'stage' | 'progress' | 'completedTasks'>> = {
      stage,
    };
    if (stage === 'completed') {
      updates.progress = 100;
      updates.completedTasks = project.totalTasks;
    }
    onUpdateProject(project.id, updates);
  };

  const handleSubmitLog = (e: FormEvent) => {
    e.preventDefault();
    if (!project) return;
    const trimmed = logInput.trim();
    if (!trimmed) return;
    onAddLog(project.id, trimmed);
    setLogInput('');
  };

  const budgetUsagePct =
    project && project.budget > 0
      ? Math.min(100, Math.round((project.spent / project.budget) * 100))
      : 0;

  return (
    <AnimatePresence>
      {project && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="drawer-project-title"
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
            className="relative z-10 flex h-full w-full max-w-lg flex-col border-l border-white/80 bg-white/95 shadow-2xl backdrop-blur-2xl"
          >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200/80 px-7 py-6">
          <div className="min-w-0">
            <div className="font-mono text-xs text-slate-400">
              {project.code} · {project.category}
            </div>
            <h2
              id="drawer-project-title"
              className="mt-1.5 text-lg font-semibold leading-snug text-slate-900"
            >
              {project.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭项目详情抽屉"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-7 overflow-y-auto px-7 py-7">
          {/* Key summary metadata */}
          <div className="grid grid-cols-2 gap-5 border-b border-slate-200/70 pb-6 text-xs">
            <div>
              <div className="text-slate-400">合作商家</div>
              <div className="mt-1.5 font-medium text-slate-900">{project.merchantName}</div>
            </div>
            <div>
              <div className="text-slate-400">项目负责人</div>
              <div className="mt-1.5 flex items-center gap-2.5 font-medium text-slate-900">
                <MonogramAvatar label={project.ownerInitials} tone={project.ownerTone} size="sm" />
                <span>{project.owner}</span>
              </div>
            </div>
            <div>
              <div className="text-slate-400">目标交付日</div>
              <div className="mt-1.5 font-mono font-medium text-slate-800 tabular-nums">
                {project.deadline}
              </div>
            </div>
            <div>
              <div className="text-slate-400">预算执行 ({budgetUsagePct}%)</div>
              <div className="mt-1.5 font-mono font-medium text-slate-800 tabular-nums">
                {formatCurrency(project.spent)} / {formatCurrency(project.budget)}
              </div>
            </div>
          </div>

          {/* Stage Switcher */}
          <div>
            <div className="text-xs font-medium text-slate-700">当前项目阶段</div>
            <div
              role="group"
              aria-label="切换项目阶段"
              className="mt-2.5 grid grid-cols-4 gap-1.5 rounded-xl bg-slate-100 p-1"
            >
              {STAGES.map((stage) => {
                const active = project.stage === stage;
                return (
                  <button
                    key={stage}
                    type="button"
                    onClick={() => handleStageChange(stage)}
                    aria-pressed={active}
                    className={`relative rounded-lg py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                      active ? 'text-white' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="drawer-stage-slider"
                        transition={SLIDE_SPRING}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-lg bg-[#0F2447] shadow-xs"
                      />
                    )}
                    <span className="relative z-10">{getStageLabel(stage)}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Progress Slider */}
          <div>
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="drawer-progress-slider" className="font-medium text-slate-700">
                项目完成进度
              </label>
              <span className="font-mono font-semibold text-[#1D4ED8] tabular-nums">
                {project.progress}% ({project.completedTasks}/{project.totalTasks} 项子任务)
              </span>
            </div>
            <input
              id="drawer-progress-slider"
              type="range"
              min={0}
              max={100}
              step={2}
              value={project.progress}
              onChange={(e) => handleProgressChange(Number(e.target.value))}
              className="mt-2.5 w-full accent-[#1D4ED8]"
            />
          </div>

          {/* Project Summary */}
          <div>
            <div className="text-xs font-medium text-slate-700">整理范围与交付要点</div>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              {project.summary || '暂未补充交付说明。'}
            </p>
          </div>

          {/* Progress Logs */}
          <div className="border-t border-slate-200/70 pt-6">
            <div className="text-xs font-medium text-slate-700">项目跟进记录</div>
            <form onSubmit={handleSubmitLog} className="mt-3.5 flex gap-2.5">
              <input
                type="text"
                value={logInput}
                onChange={(e) => setLogInput(e.target.value)}
                placeholder="记录最新履约进展或商家反馈..."
                aria-label="添加项目跟进记录"
                className="h-9 flex-1 rounded-xl border border-slate-200 bg-white px-3.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none"
              />
              <button
                type="submit"
                className="h-9 rounded-xl bg-[#1D4ED8] px-4 text-xs font-medium text-white hover:bg-[#1E40AF] whitespace-nowrap"
              >
                记录进展
              </button>
            </form>

            <ul className="mt-5 divide-y divide-slate-200/60">
              {project.logs.map((log) => (
                <li key={log.id} className="py-4 first:pt-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">{log.author}</span>
                    <span className="font-mono text-[11px] text-slate-400">{log.timestamp}</span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{log.content}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
