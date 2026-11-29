import { useState, type DragEvent } from 'react';
import {
  ArrowDownUp,
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCheck,
  Columns3,
  FileText,
  Flame,
  GripVertical,
  LayoutList,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { EASE_OUT_EXPO, SLIDE_SPRING } from '../motionConfig';
import type { MerchantProject, ProjectStage } from '../../types/merchant';
import {
  computeStageSummaries,
  filterProjects,
  formatCompactCurrency,
  formatCurrency,
  getStageLabel,
  paginateItems,
} from '../../utils/analytics';
import { CustomSelect } from '../CustomSelect';
import { MonogramAvatar } from '../MonogramAvatar';
import { RollingNumber } from '../RollingNumber';
import { TablePagination } from '../TablePagination';

interface ProjectsViewProps {
  projects: MerchantProject[];
  searchQuery: string;
  onClearSearch: () => void;
  onSelectProject: (project: MerchantProject) => void;
  onOpenCreateProject: () => void;
  onAdvanceStage: (projectId: string) => void;
  onMoveStage: (projectId: string, targetStage: ProjectStage) => void;
  onElevatePriority: (projectId: string) => void;
  onBatchAdvance: (projectIds: string[]) => void;
}

const STAGE_TABS: { id: ProjectStage | 'all'; label: string }[] = [
  { id: 'all', label: '全部项目' },
  { id: 'planning', label: '筹备中' },
  { id: 'active', label: '进行中' },
  { id: 'review', label: '待验收' },
  { id: 'completed', label: '已归档' },
];

const BOARD_STAGES: ProjectStage[] = ['planning', 'active', 'review', 'completed'];

const STAGE_DOT_COLOR: Record<ProjectStage, string> = {
  planning: 'bg-slate-400',
  active: 'bg-[#2563EB]',
  review: 'bg-amber-500',
  completed: 'bg-emerald-500',
};

const PRIORITY_TEXT: Record<MerchantProject['priority'], { label: string; className: string }> = {
  high: { label: '高优督办', className: 'text-rose-600 font-medium' },
  medium: { label: '常规推进', className: 'text-[#1D4ED8] font-medium' },
  normal: { label: '标准排期', className: 'text-slate-500' },
};

const STAGE_TEXT_STYLE: Record<ProjectStage, string> = {
  planning: 'text-slate-600',
  active: 'text-[#1D4ED8] font-medium',
  review: 'text-amber-700 font-medium',
  completed: 'text-emerald-700 font-medium',
};

type QuickDockZone = 'planning' | 'completed' | 'high_priority';

function formatShortDate(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${Number(parts[1])}月${Number(parts[2])}日`;
}

export function ProjectsView({
  projects,
  searchQuery,
  onClearSearch,
  onSelectProject,
  onOpenCreateProject,
  onAdvanceStage,
  onMoveStage,
  onElevatePriority,
  onBatchAdvance,
}: ProjectsViewProps) {
  const [stageFilter, setStageFilter] = useState<ProjectStage | 'all'>('all');
  const [sortBy, setSortBy] = useState<'updated' | 'progress' | 'budget'>('updated');
  const [viewMode, setViewMode] = useState<'table' | 'board'>('board');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Interactive Kanban drag-and-drop state
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<ProjectStage | null>(null);
  const [dragOverDock, setDragOverDock] = useState<QuickDockZone | null>(null);

  const filtered = filterProjects(projects, {
    query: searchQuery,
    stage: stageFilter,
    sortBy,
  });

  const pagination = paginateItems(filtered, page, pageSize);
  const stageSummaries = computeStageSummaries(filtered);

  const stageCounts: Record<ProjectStage | 'all', number> = {
    all: projects.length,
    planning: projects.filter((p) => p.stage === 'planning').length,
    active: projects.filter((p) => p.stage === 'active').length,
    review: projects.filter((p) => p.stage === 'review').length,
    completed: projects.filter((p) => p.stage === 'completed').length,
  };

  const pageIds = pagination.items.map((p) => p.id);
  const allPageSelected =
    pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));

  const toggleAllPage = () => {
    if (allPageSelected) {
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

  const handleConfirmBatchAdvance = () => {
    if (selectedIds.length === 0) return;
    onBatchAdvance(selectedIds);
    setSelectedIds([]);
  };

  const handleSortHeaderClick = (key: 'progress' | 'budget') => {
    setSortBy((current) => (current === key ? 'updated' : key));
    setPage(1);
  };

  // Drag handlers for Kanban cards & lanes
  const handleCardDragStart = (e: DragEvent<HTMLDivElement>, projectId: string) => {
    setDraggingId(projectId);
    e.dataTransfer.setData('text/plain', projectId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleCardDragEnd = () => {
    setDraggingId(null);
    setDragOverStage(null);
    setDragOverDock(null);
  };

  const handleLaneDragOver = (e: DragEvent<HTMLDivElement>, stage: ProjectStage) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverStage !== stage) {
      setDragOverStage(stage);
    }
  };

  const handleLaneDrop = (e: DragEvent<HTMLDivElement>, targetStage: ProjectStage) => {
    e.preventDefault();
    const projectId = e.dataTransfer.getData('text/plain') || draggingId;
    if (projectId) {
      onMoveStage(projectId, targetStage);
    }
    setDraggingId(null);
    setDragOverStage(null);
    setDragOverDock(null);
  };

  const handleDockDrop = (e: DragEvent<HTMLDivElement>, zone: QuickDockZone) => {
    e.preventDefault();
    const projectId = e.dataTransfer.getData('text/plain') || draggingId;
    if (projectId) {
      if (zone === 'planning') {
        onMoveStage(projectId, 'planning');
      } else if (zone === 'completed') {
        onMoveStage(projectId, 'completed');
      } else {
        onElevatePriority(projectId);
      }
    }
    setDraggingId(null);
    setDragOverStage(null);
    setDragOverDock(null);
  };

  const draggingProject = projects.find((p) => p.id === draggingId) ?? null;

  return (
    <div className="space-y-7">
      {/* Control bar */}
      <div className="glass-panel flex flex-col gap-4 rounded-2xl p-5 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="tablist"
          aria-label="项目阶段筛选"
          className="flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-200/55 p-1"
        >
          {STAGE_TABS.map((tab) => {
            const active = stageFilter === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => {
                  setStageFilter(tab.id);
                  setPage(1);
                  setSelectedIds([]);
                }}
                className={`relative inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active ? 'text-[#0F2447]' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="projects-stage-slider"
                    transition={SLIDE_SPRING}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-lg bg-white shadow-xs"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
                <span className="relative z-10 font-mono text-[11px] text-slate-400 tabular-nums">
                  {stageCounts[tab.id]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <AnimatePresence mode="wait" initial={false}>
            {selectedIds.length > 0 && viewMode === 'table' ? (
              <motion.div
                key="project-batch-bar"
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                className="flex items-center gap-3 text-xs"
              >
                <span className="font-medium text-slate-700">
                  已选 <span className="font-mono text-[#1D4ED8]">{selectedIds.length}</span> 项
                </span>
                <button
                  type="button"
                  onClick={handleConfirmBatchAdvance}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3 font-medium text-white transition-colors hover:bg-[#1E40AF] whitespace-nowrap"
                >
                  <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>批量推进阶段</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="text-slate-500 hover:text-slate-900"
                >
                  取消
                </button>
              </motion.div>
            ) : (
              <motion.div
                key="project-sort-select"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.14 }}
                className="flex items-center gap-2 text-xs text-slate-500"
              >
                <span className="whitespace-nowrap">排序方式</span>
                <CustomSelect
                  value={sortBy}
                  onChange={(nextSort) => {
                    setSortBy(nextSort);
                    setPage(1);
                  }}
                  ariaLabel="项目排序方式"
                  size="md"
                  align="right"
                  options={[
                    { value: 'updated', label: '默认列表' },
                    { value: 'progress', label: '按完成进度' },
                    { value: 'budget', label: '按预算规模' },
                  ]}
                />
              </motion.div>
            )}
          </AnimatePresence>

          <div
            role="group"
            aria-label="项目视图切换"
            className="inline-flex rounded-xl bg-slate-200/55 p-1"
          >
            <button
              type="button"
              onClick={() => setViewMode('table')}
              aria-pressed={viewMode === 'table'}
              className={`relative inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                viewMode === 'table'
                  ? 'text-[#0F2447]'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {viewMode === 'table' && (
                <motion.span
                  layoutId="projects-viewmode-slider"
                  transition={SLIDE_SPRING}
                  aria-hidden="true"
                  className="absolute inset-0 rounded-lg bg-white shadow-xs"
                />
              )}
              <LayoutList className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
              <span className="relative z-10">表格</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('board')}
              aria-pressed={viewMode === 'board'}
              className={`relative inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                viewMode === 'board'
                  ? 'text-[#0F2447]'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {viewMode === 'board' && (
                <motion.span
                  layoutId="projects-viewmode-slider"
                  transition={SLIDE_SPRING}
                  aria-hidden="true"
                  className="absolute inset-0 rounded-lg bg-white shadow-xs"
                />
              )}
              <Columns3 className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
              <span className="relative z-10">阶段视图</span>
            </button>
          </div>
        </div>
      </div>

      {/* Empty state / Table / Interactive Drag-and-Drop Board */}
      {filtered.length === 0 ? (
        <motion.section
          key="projects-empty"
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
          className="glass-panel rounded-2xl px-6 py-16 text-center"
        >
          <h2 className="text-base font-semibold text-slate-900">暂无符合条件的 B端项目</h2>
          <p className="mt-1.5 text-sm text-slate-500">
            可以调整当前筛选阶段、清空搜索关键词，或直接发起新的商家协同项目。
          </p>
          <div className="mt-5 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setStageFilter('all');
                onClearSearch();
              }}
              className="h-9 rounded-xl border border-slate-300 bg-white px-4 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              重置筛选条件
            </button>
            <button
              type="button"
              onClick={onOpenCreateProject}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#0F2447] px-4 text-xs font-medium text-white hover:bg-[#163363]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>新建项目</span>
            </button>
          </div>
        </motion.section>
      ) : viewMode === 'table' ? (
        /* Noise-Reduced 3-Zone Table View (Status/Select | Core Data | Clean Icon Actions) */
        <motion.section
          key="projects-table"
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
          aria-label="B端项目明细表"
          className="glass-panel rounded-2xl p-7"
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] border-collapse text-left">
              <thead>
                <tr className="border-y border-slate-200/80 bg-[#F5F8FC] text-xs font-medium text-slate-500">
                  <th className="w-10 py-3.5 pl-3 pr-2">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={allPageSelected}
                      aria-label="全选当前页项目"
                      onClick={toggleAllPage}
                      className={`flex h-4 w-4 items-center justify-center rounded border transition-colors ${
                        allPageSelected
                          ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                          : 'border-slate-300 bg-white hover:border-[#1D4ED8]'
                      }`}
                    >
                      {allPageSelected && <Check className="h-3 w-3" strokeWidth={2.5} />}
                    </button>
                  </th>
                  <th className="w-14 px-2 py-3.5 font-medium whitespace-nowrap">序号</th>
                  <th className="px-3.5 py-3.5 font-medium whitespace-nowrap">项目名称与编号</th>
                  <th className="px-3.5 py-3.5 font-medium whitespace-nowrap">合作商家</th>
                  <th className="px-3.5 py-3.5 font-medium whitespace-nowrap">负责人</th>
                  <th className="px-3.5 py-3.5 font-medium whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSortHeaderClick('progress')}
                      className={`inline-flex items-center gap-1 transition-colors hover:text-[#1D4ED8] ${
                        sortBy === 'progress' ? 'text-[#1D4ED8] font-semibold' : ''
                      }`}
                    >
                      <span>执行进度</span>
                      <ArrowDownUp className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="px-3.5 py-3.5 text-right font-medium whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSortHeaderClick('budget')}
                      className={`inline-flex items-center gap-1 transition-colors hover:text-[#1D4ED8] ${
                        sortBy === 'budget' ? 'text-[#1D4ED8] font-semibold' : ''
                      }`}
                    >
                      <span>预算规模</span>
                      <ArrowDownUp className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="px-3.5 py-3.5 font-medium whitespace-nowrap">当前阶段</th>
                  <th className="py-3.5 pl-3 pr-3 text-right font-medium whitespace-nowrap">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/60 text-sm leading-[1.45]">
                {pagination.items.map((project, index) => {
                  const checked = selectedIds.includes(project.id);
                  const seqNo = String(pagination.startIndex + index + 1).padStart(2, '0');
                  return (
                    <tr
                      key={project.id}
                      className={`group transition-colors duration-150 hover:bg-[#EFF6FF] ${
                        checked ? 'bg-[#E6F0FF]/75' : ''
                      }`}
                    >
                      <td className="py-4 pl-3 pr-2">
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={checked}
                          aria-label={`选择项目 ${project.name}`}
                          onClick={() => toggleOne(project.id)}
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
                      <td className="px-3.5 py-4">
                        <button
                          type="button"
                          onClick={() => onSelectProject(project)}
                          className="text-left focus-visible:outline-none"
                        >
                          <div className="font-semibold text-slate-900 group-hover:text-[#1D4ED8] transition-colors">
                            {project.name}
                          </div>
                          <div className="mt-1 flex items-center gap-2 text-xs text-slate-400">
                            <span className="font-mono">{project.code}</span>
                            <span aria-hidden="true">·</span>
                            <span>{project.category}</span>
                            <span aria-hidden="true">·</span>
                            <span className={PRIORITY_TEXT[project.priority].className}>
                              {PRIORITY_TEXT[project.priority].label}
                            </span>
                          </div>
                        </button>
                      </td>
                      <td className="px-3.5 py-4">
                        <button
                          type="button"
                          onClick={() => onSelectProject(project)}
                          className="text-left text-[13px] font-medium text-[#1D4ED8] hover:underline"
                        >
                          {project.merchantName}
                        </button>
                        <div className="mt-1 font-mono text-[11px] text-slate-400 tabular-nums">
                          截止 {project.deadline}
                        </div>
                      </td>
                      <td className="px-3.5 py-4">
                        <div className="flex items-center gap-2.5 whitespace-nowrap">
                          <MonogramAvatar
                            label={project.ownerInitials}
                            tone={project.ownerTone}
                            size="sm"
                          />
                          <span className="text-[13px] font-medium text-slate-800">
                            {project.owner}
                          </span>
                        </div>
                      </td>
                      <td className="px-3.5 py-4">
                        <div className="w-32">
                          <div className="flex items-center justify-between font-mono text-[11px] tabular-nums">
                            <span className="font-semibold text-slate-800">{project.progress}%</span>
                            <span className="text-slate-400">
                              {project.completedTasks}/{project.totalTasks}
                            </span>
                          </div>
                          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80">
                            <div
                              className={`h-full rounded-full transition-all duration-200 ${
                                project.progress >= 90 ? 'bg-emerald-600' : 'bg-[#1D4ED8]'
                              }`}
                              style={{ width: `${project.progress}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="px-3.5 py-4 text-right font-mono tabular-nums whitespace-nowrap">
                        <div className="text-[13px] font-semibold text-slate-900">
                          {formatCompactCurrency(project.budget)}
                        </div>
                        <div className="mt-1 text-[11px] text-slate-400">
                          已用 {formatCompactCurrency(project.spent)}
                        </div>
                      </td>
                      <td className="px-3.5 py-4 whitespace-nowrap">
                        <span className={`text-xs ${STAGE_TEXT_STYLE[project.stage]}`}>
                          {getStageLabel(project.stage)}
                        </span>
                      </td>
                      <td className="py-4 pl-3 pr-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => onSelectProject(project)}
                            aria-label={`查看项目详情：${project.name}`}
                            title="整理详情"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#1D4ED8] transition-colors hover:bg-white"
                          >
                            <FileText className="h-4 w-4" aria-hidden="true" />
                          </button>
                          {project.stage !== 'completed' && (
                            <>
                              <span className="h-3.5 w-px bg-slate-200" aria-hidden="true" />
                              <button
                                type="button"
                                onClick={() => onAdvanceStage(project.id)}
                                aria-label={`推进下一阶段：${project.name}`}
                                title="推进至下一阶段"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-white hover:text-[#1D4ED8]"
                              >
                                <ArrowRight className="h-4 w-4" aria-hidden="true" />
                              </button>
                            </>
                          )}
                        </div>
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
        </motion.section>
      ) : (
        /* Interactive Drag-and-Drop Stage Kanban Board (Video-inspired rolling stage counters & drop slots) */
        <motion.section
          key="projects-board"
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
          aria-label="项目阶段分栏视图"
          className="space-y-4"
        >
          <div className="flex items-center justify-between px-1 text-xs text-slate-500">
            <span>拖拽任意项目卡片跨列调整阶段，列头预算总额将实时滚动汇总</span>
            <span className="hidden font-mono text-slate-400 sm:inline">
              共 {filtered.length} 个项目 · 总预算 {formatCurrency(filtered.reduce((s, p) => s + p.budget, 0))}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
            {BOARD_STAGES.map((stage) => {
              const stageItems = filtered.filter((p) => p.stage === stage);
              const summary = stageSummaries[stage];
              const isDropTarget =
                dragOverStage === stage &&
                draggingProject !== null &&
                draggingProject.stage !== stage;

              return (
                <div
                  key={stage}
                  data-testid={`kanban-lane-${stage}`}
                  onDragOver={(e) => handleLaneDragOver(e, stage)}
                  onDragLeave={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                      setDragOverStage((current) => (current === stage ? null : current));
                    }
                  }}
                  onDrop={(e) => handleLaneDrop(e, stage)}
                  className={`kanban-lane flex min-h-[420px] flex-col rounded-2xl p-3.5 transition-colors duration-150 ${
                    isDropTarget ? 'bg-[#EBF3FF]/85 ring-2 ring-[#2563EB]/30' : ''
                  }`}
                >
                  {/* Elevated white column header pill with rolling stage total */}
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-white px-4 py-3 shadow-[0_2px_8px_rgba(15,36,71,0.04)]">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        aria-hidden="true"
                        className={`h-2 w-2 shrink-0 rounded-full ${STAGE_DOT_COLOR[stage]}`}
                      />
                      <h3 className="text-[13px] font-semibold text-slate-900 whitespace-nowrap">
                        {getStageLabel(stage)}
                      </h3>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <RollingNumber
                        value={formatCurrency(summary.totalBudget)}
                        className="text-xs font-semibold text-slate-700"
                      />
                      <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-[#EEF4FF] px-1.5 font-mono text-[11px] font-semibold text-[#1D4ED8] tabular-nums">
                        {summary.count}
                      </span>
                    </div>
                  </div>

                  {/* Draggable project cards */}
                  <div className="mt-3.5 flex flex-1 flex-col gap-3.5">
                    {stageItems.map((project) => {
                      const isDragging = draggingId === project.id;
                      return (
                        <div
                          key={project.id}
                          draggable
                          onDragStart={(e) => handleCardDragStart(e, project.id)}
                          onDragEnd={handleCardDragEnd}
                          data-testid={`kanban-card-${project.id}`}
                          className={`group rounded-xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_10px_rgba(15,36,71,0.04)] transition-all duration-150 cursor-grab active:cursor-grabbing hover:border-[#93C5FD] hover:shadow-[0_8px_24px_-10px_rgba(29,78,216,0.16)] ${
                            isDragging ? 'opacity-45 rotate-[-2deg] scale-[0.98]' : ''
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => onSelectProject(project)}
                              className="text-left text-[13px] font-semibold leading-snug text-slate-900 transition-colors hover:text-[#1D4ED8] focus-visible:outline-none"
                            >
                              {project.name}
                            </button>
                            <div className="flex items-center gap-0.5 shrink-0">
                              <GripVertical
                                className="h-3.5 w-3.5 text-slate-300 transition-colors group-hover:text-slate-400"
                                aria-hidden="true"
                              />
                              <button
                                type="button"
                                onClick={() => onSelectProject(project)}
                                aria-label={`打开项目详情：${project.name}`}
                                className="inline-flex h-6 w-6 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-[#EFF6FF] hover:text-[#1D4ED8]"
                              >
                                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </div>

                          {/* CRM-style crisp pipe-delimited summary line */}
                          <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                            <span className="truncate max-w-[125px] font-medium text-slate-700">
                              {project.merchantName}
                            </span>
                            <span className="text-slate-300" aria-hidden="true">
                              |
                            </span>
                            <span className="font-mono font-medium text-slate-700 tabular-nums">
                              {formatCurrency(project.budget)}
                            </span>
                            <span className="text-slate-300" aria-hidden="true">
                              |
                            </span>
                            <span className="font-mono tabular-nums">
                              {formatShortDate(project.deadline)}
                            </span>
                          </div>

                          {/* Quiet inline metadata & progress bar */}
                          <div className="mt-3">
                            <div className="flex items-center justify-between text-[11px]">
                              <div className="flex items-center gap-1.5 text-slate-500">
                                <span>{project.category}</span>
                                <span aria-hidden="true">·</span>
                                <span className={PRIORITY_TEXT[project.priority].className}>
                                  {PRIORITY_TEXT[project.priority].label}
                                </span>
                              </div>
                              <span className="font-mono font-semibold text-slate-700 tabular-nums">
                                {project.progress}%
                              </span>
                            </div>
                            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                              <div
                                className={`h-full rounded-full transition-all duration-200 ${
                                  project.progress >= 90 ? 'bg-emerald-500' : 'bg-[#2563EB]'
                                }`}
                                style={{ width: `${project.progress}%` }}
                              />
                            </div>
                          </div>

                          {/* Card hairline footer: owner + quick advance */}
                          <div className="mt-3.5 flex items-center justify-between border-t border-slate-100 pt-3">
                            <div className="flex items-center gap-2 min-w-0">
                              <MonogramAvatar
                                label={project.ownerInitials}
                                tone={project.ownerTone}
                                size="sm"
                              />
                              <span className="truncate text-xs font-medium text-slate-600">
                                {project.owner}
                              </span>
                            </div>
                            {project.stage !== 'completed' ? (
                              <button
                                type="button"
                                onClick={() => onAdvanceStage(project.id)}
                                className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] transition-colors hover:text-[#0F2447] whitespace-nowrap"
                              >
                                <span>推进</span>
                                <ArrowRight className="h-3 w-3" aria-hidden="true" />
                              </button>
                            ) : (
                              <span className="text-[11px] font-medium text-emerald-600">
                                已完成归档
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}

                    {/* Dashed drop placeholder matching CRM video feedback */}
                    {isDropTarget && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.97 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.14 }}
                        className="flex h-28 items-center justify-center rounded-xl border-2 border-dashed border-[#60A5FA] bg-white/75 px-4 text-xs font-medium text-[#1D4ED8]"
                      >
                        松开鼠标移入「{getStageLabel(stage)}」
                      </motion.div>
                    )}

                    {stageItems.length === 0 && !isDropTarget && (
                      <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-slate-200/90 py-12 text-xs text-slate-400">
                        拖拽项目卡片至此列
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </motion.section>
      )}

      {/* Slide-up bottom quick-action drop dock while dragging a Kanban card */}
      <AnimatePresence>
        {draggingId && viewMode === 'board' && (
          <motion.div
            key="kanban-quick-dock"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 36 }}
            transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
            className="fixed inset-x-0 bottom-5 z-40 mx-auto max-w-4xl px-5"
          >
            <div className="grid grid-cols-3 gap-4 rounded-2xl border border-white/90 bg-white/90 p-3 shadow-[0_18px_48px_-12px_rgba(15,36,71,0.22)] backdrop-blur-xl">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverDock('planning');
                }}
                onDragLeave={() => setDragOverDock((z) => (z === 'planning' ? null : z))}
                onDrop={(e) => handleDockDrop(e, 'planning')}
                className={`flex h-12 items-center justify-center gap-2 rounded-xl border border-dashed text-xs font-semibold transition-all ${
                  dragOverDock === 'planning'
                    ? 'scale-[1.02] border-slate-500 bg-slate-200/90 text-slate-900'
                    : 'border-slate-300 bg-slate-100/80 text-slate-600'
                }`}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>退回筹备</span>
              </div>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverDock('completed');
                }}
                onDragLeave={() => setDragOverDock((z) => (z === 'completed' ? null : z))}
                onDrop={(e) => handleDockDrop(e, 'completed')}
                className={`flex h-12 items-center justify-center gap-2 rounded-xl border border-dashed text-xs font-semibold transition-all ${
                  dragOverDock === 'completed'
                    ? 'scale-[1.02] border-emerald-500 bg-emerald-100 text-emerald-800'
                    : 'border-emerald-300/80 bg-emerald-50/90 text-emerald-700'
                }`}
              >
                <CheckCheck className="h-4 w-4" aria-hidden="true" />
                <span>验收归档</span>
              </div>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverDock('high_priority');
                }}
                onDragLeave={() => setDragOverDock((z) => (z === 'high_priority' ? null : z))}
                onDrop={(e) => handleDockDrop(e, 'high_priority')}
                className={`flex h-12 items-center justify-center gap-2 rounded-xl border border-dashed text-xs font-semibold transition-all ${
                  dragOverDock === 'high_priority'
                    ? 'scale-[1.02] border-rose-500 bg-rose-100 text-rose-800'
                    : 'border-rose-300/80 bg-rose-50/90 text-rose-700'
                }`}
              >
                <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                <span>标记高优督办</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
