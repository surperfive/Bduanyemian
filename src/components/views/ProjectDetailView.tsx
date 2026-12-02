import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Bell,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
  Globe,
  Mail,
  MapPin,
  MessageSquareText,
  Package,
  Pencil,
  Phone,
  Pin,
  Plus,
  Send,
  Tag,
  Trash2,
  Upload,
  User,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { EASE_OUT_EXPO, SLIDE_SPRING } from '../motionConfig';
import { MonogramAvatar } from '../MonogramAvatar';
import type {
  MerchantOrder,
  MerchantProject,
  ProjectActivityNotification,
  ProjectAttachment,
  ProjectNote,
  ProjectStage,
  ProjectTagColor,
  ProjectTimelineEventType,
} from '../../types/merchant';
import {
  formatCompactCurrency,
  formatCurrency,
  getOrderStatusLabel,
  getStageLabel,
} from '../../utils/analytics';
import {
  PROJECT_STAGE_STEPS,
  TAG_COLOR_PALETTE,
  filterTimelineEvents,
  getStageStepIndex,
  getTagSwatch,
  groupTimelineByDay,
  hydrateProjectWithDefaults,
  type TimelineFilterType,
} from '../../utils/projectDetail';

type FunctionalTab = 'timeline' | 'notes' | 'notifications' | 'history' | 'files' | 'orders';

interface ProjectDetailViewProps {
  project: MerchantProject;
  linkedOrders: MerchantOrder[];
  operatorName: string;
  onBack: () => void;
  onChangeStage: (projectId: string, stage: ProjectStage) => void;
  onUpdateProject: (
    projectId: string,
    updates: Partial<
      Pick<
        MerchantProject,
        'name' | 'owner' | 'budget' | 'deadline' | 'summary' | 'progress' | 'completedTasks' | 'stage'
      >
    >,
  ) => void;
  onDeleteProject: (projectId: string) => void;
  onAddTag: (projectId: string, label: string, color: ProjectTagColor) => string | null;
  onRemoveTag: (projectId: string, tagId: string) => void;
  onAddNote: (
    projectId: string,
    content: string,
    category: ProjectNote['category'],
    pinned: boolean,
  ) => void;
  onTogglePinNote: (projectId: string, noteId: string) => void;
  onDeleteNote: (projectId: string, noteId: string) => void;
  onAddNotification: (
    projectId: string,
    title: string,
    channel: ProjectActivityNotification['channel'],
    detail: string,
    scheduledAt: string,
  ) => void;
  onToggleNotification: (projectId: string, notificationId: string) => void;
  onAddAttachment: (
    projectId: string,
    name: string,
    category: ProjectAttachment['category'],
    fileType: ProjectAttachment['fileType'],
  ) => void;
  onSelectOrder: (order: MerchantOrder) => void;
  onNotify: (message: string) => void;
}

const TIMELINE_EVENT_STYLE: Record<
  ProjectTimelineEventType,
  {
    icon: typeof Pencil;
    bgClass: string;
    iconClass: string;
    label: string;
  }
> = {
  field_update: {
    icon: Pencil,
    bgClass: 'bg-[#EFF6FF] border-[#BFDBFE]',
    iconClass: 'text-[#1D4ED8]',
    label: '字段更新',
  },
  tag_update: {
    icon: Tag,
    bgClass: 'bg-[#FFFBEB] border-[#FDE68A]',
    iconClass: 'text-[#D97706]',
    label: '标签变更',
  },
  stage_change: {
    icon: CheckCircle2,
    bgClass: 'bg-[#ECFDF5] border-[#A7F3D0]',
    iconClass: 'text-[#059669]',
    label: '阶段流转',
  },
  note_added: {
    icon: MessageSquareText,
    bgClass: 'bg-[#F5F3FF] border-[#DDD6FE]',
    iconClass: 'text-[#7C3AED]',
    label: '新增备注',
  },
  workflow_notice: {
    icon: Send,
    bgClass: 'bg-[#ECFEFF] border-[#A5F3FC]',
    iconClass: 'text-[#0891B2]',
    label: '工作流通知',
  },
  file_uploaded: {
    icon: FileText,
    bgClass: 'bg-[#EEF2FF] border-[#C7D2FE]',
    iconClass: 'text-[#4F46E5]',
    label: '文件归档',
  },
};

const NOTE_CATEGORIES: ProjectNote['category'][] = [
  '客户沟通',
  '履约风险',
  '财务确认',
  '内部协同',
];

const NOTIFICATION_CHANNELS: ProjectActivityNotification['channel'][] = [
  '日程会议',
  '工作流自动通知',
  '邮件协同',
  '系统预警',
];

const FILE_CATEGORIES: ProjectAttachment['category'][] = [
  '合同协议',
  '锁库清单',
  '验收单据',
  '对账凭证',
];

export function ProjectDetailView({
  project: rawProject,
  linkedOrders,
  operatorName,
  onBack,
  onChangeStage,
  onUpdateProject,
  onDeleteProject,
  onAddTag,
  onRemoveTag,
  onAddNote,
  onTogglePinNote,
  onDeleteNote,
  onAddNotification,
  onToggleNotification,
  onAddAttachment,
  onSelectOrder,
  onNotify,
}: ProjectDetailViewProps) {
  const project = hydrateProjectWithDefaults(rawProject);
  const tags = project.tags ?? [];
  const timeline = project.timeline ?? [];
  const notes = project.notes ?? [];
  const notifications = project.notifications ?? [];
  const stageHistory = project.stageHistory ?? [];
  const files = project.files ?? [];
  const contact = project.contact!;
  const company = project.company!;

  const [activeTab, setActiveTab] = useState<FunctionalTab>('timeline');
  const [timelineFilter, setTimelineFilter] = useState<TimelineFilterType>('all');

  // Inline project edit state
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(project.name);
  const [editOwner, setEditOwner] = useState(project.owner);
  const [editBudget, setEditBudget] = useState(String(project.budget));
  const [editDeadline, setEditDeadline] = useState(project.deadline);
  const [editSummary, setEditSummary] = useState(project.summary);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Custom color Tag Popover state
  const [tagPopoverOpen, setTagPopoverOpen] = useState(false);
  const [newTagName, setNewTagName] = useState('');
  const [newTagColor, setNewTagColor] = useState<ProjectTagColor>('blue');
  const [tagError, setTagError] = useState<string | null>(null);
  const tagPopoverRef = useRef<HTMLDivElement>(null);

  // Note composer state
  const [noteInput, setNoteInput] = useState('');
  const [noteCategory, setNoteCategory] = useState<ProjectNote['category']>('客户沟通');
  const [notePinned, setNotePinned] = useState(false);

  // Notification composer state
  const [showNotiForm, setShowNotiForm] = useState(false);
  const [notiTitle, setNotiTitle] = useState('');
  const [notiChannel, setNotiChannel] =
    useState<ProjectActivityNotification['channel']>('日程会议');
  const [notiDetail, setNotiDetail] = useState('');
  const [notiSchedule, setNotiSchedule] = useState('明日 14:00');

  // Attachment composer state
  const [showFileForm, setShowFileForm] = useState(false);
  const [fileName, setFileName] = useState('');
  const [fileCategory, setFileCategory] = useState<ProjectAttachment['category']>('合同协议');
  const [fileType, setFileType] = useState<ProjectAttachment['fileType']>('PDF');

  useEffect(() => {
    setEditName(project.name);
    setEditOwner(project.owner);
    setEditBudget(String(project.budget));
    setEditDeadline(project.deadline);
    setEditSummary(project.summary);
  }, [project.id, project.name, project.owner, project.budget, project.deadline, project.summary]);

  useEffect(() => {
    if (!tagPopoverOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (tagPopoverRef.current && !tagPopoverRef.current.contains(event.target as Node)) {
        setTagPopoverOpen(false);
        setTagError(null);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setTagPopoverOpen(false);
        setTagError(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [tagPopoverOpen]);

  const currentStepIdx = getStageStepIndex(project.stage);
  const filteredTimeline = filterTimelineEvents(timeline, timelineFilter);
  const groupedTimeline = groupTimelineByDay(filteredTimeline);

  const sortedNotes = [...notes].sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));

  const handleSaveEdit = (e: FormEvent) => {
    e.preventDefault();
    const parsedBudget = Number(editBudget);
    if (!editName.trim() || !Number.isFinite(parsedBudget) || parsedBudget <= 0) {
      onNotify('请填写有效的项目名称与预算金额');
      return;
    }
    onUpdateProject(project.id, {
      name: editName.trim(),
      owner: editOwner.trim() || project.owner,
      budget: parsedBudget,
      deadline: editDeadline.trim() || project.deadline,
      summary: editSummary.trim(),
    });
    setIsEditing(false);
    onNotify('项目基础信息已保存并同步时间轴');
  };

  const handleSubmitTag = (e: FormEvent) => {
    e.preventDefault();
    const err = onAddTag(project.id, newTagName, newTagColor);
    if (err) {
      setTagError(err);
      return;
    }
    setNewTagName('');
    setTagError(null);
    setTagPopoverOpen(false);
  };

  const handleSubmitNote = (e: FormEvent) => {
    e.preventDefault();
    if (!noteInput.trim()) return;
    onAddNote(project.id, noteInput, noteCategory, notePinned);
    setNoteInput('');
    setNotePinned(false);
  };

  const handleSubmitNotification = (e: FormEvent) => {
    e.preventDefault();
    if (!notiTitle.trim()) return;
    onAddNotification(
      project.id,
      notiTitle.trim(),
      notiChannel,
      notiDetail.trim() || `由 ${operatorName} 创建的项目协同提醒`,
      notiSchedule.trim() || '今天',
    );
    setNotiTitle('');
    setNotiDetail('');
    setShowNotiForm(false);
  };

  const handleSubmitFile = (e: FormEvent) => {
    e.preventDefault();
    if (!fileName.trim()) return;
    onAddAttachment(project.id, fileName.trim(), fileCategory, fileType);
    setFileName('');
    setShowFileForm(false);
  };

  const handleCopyText = (label: string, text: string) => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    onNotify(`已复制${label}：${text}`);
  };

  const handleProgressSlider = (nextProgress: number) => {
    const completedTasks = Math.round((nextProgress / 100) * project.totalTasks);
    const nextStage: ProjectStage =
      nextProgress === 100
        ? 'completed'
        : project.stage === 'completed'
          ? 'review'
          : project.stage;
    onUpdateProject(project.id, {
      progress: nextProgress,
      completedTasks,
      stage: nextStage,
    });
  };

  const functionalTabs: { id: FunctionalTab; label: string; count?: number }[] = [
    { id: 'timeline', label: '时间轴' },
    { id: 'notes', label: '备注', count: notes.length },
    { id: 'notifications', label: '通知及活动', count: notifications.length },
    { id: 'history', label: '历史阶段', count: stageHistory.length },
    { id: 'files', label: '文件', count: files.length },
    { id: 'orders', label: '关联商单', count: linkedOrders.length },
  ];

  const budgetUsagePct =
    project.budget > 0 ? Math.min(100, Math.round((project.spent / project.budget) * 100)) : 0;

  return (
    <div className="space-y-5">
      {/* Top Breadcrumb & Primary Utility Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-[13px]">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200/80 bg-white/90 px-3 text-xs font-medium text-slate-700 transition-colors hover:border-[#93C5FD] hover:text-[#1D4ED8] whitespace-nowrap"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>返回</span>
          </button>
          <button
            type="button"
            onClick={onBack}
            className="font-medium text-[#1D4ED8] hover:underline whitespace-nowrap"
          >
            全部项目
          </button>
          <span className="text-slate-300" aria-hidden="true">
            /
          </span>
          <span className="text-slate-500 whitespace-nowrap">项目详情页</span>
          <span className="hidden font-mono text-xs text-slate-400 sm:inline">
            · {project.code}
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setIsEditing((prev) => !prev);
              setConfirmDelete(false);
            }}
            aria-pressed={isEditing}
            className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-3.5 text-xs font-medium transition-colors whitespace-nowrap ${
              isEditing
                ? 'border-[#1D4ED8] bg-[#EEF4FF] text-[#1D4ED8]'
                : 'border-[#BFDBFE] bg-white/90 text-[#1D4ED8] hover:bg-[#EFF6FF]'
            }`}
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isEditing ? '收起修改' : '修改'}</span>
          </button>

          {confirmDelete ? (
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs">
              <span className="text-rose-700 font-medium whitespace-nowrap">确认删除？</span>
              <button
                type="button"
                onClick={() => onDeleteProject(project.id)}
                className="rounded-md bg-rose-600 px-2 py-0.5 font-medium text-white hover:bg-rose-700"
              >
                确认
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-1.5 py-0.5 text-slate-600 hover:text-slate-900"
              >
                取消
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              aria-label={`删除项目 ${project.name}`}
              title="删除项目"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200/80 bg-white/90 text-slate-500 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Optional Inline Edit Strip */}
      <AnimatePresence initial={false}>
        {isEditing && (
          <motion.form
            key="inline-edit-panel"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
            onSubmit={handleSaveEdit}
            className="glass-panel rounded-2xl p-6"
          >
            <div className="flex items-center justify-between border-b border-slate-200/70 pb-3.5">
              <h2 className="text-sm font-semibold text-[#0F1E3C]">编辑项目基础档案</h2>
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="text-xs text-slate-400 hover:text-slate-700"
              >
                取消
              </button>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
              <label className="block lg:col-span-2">
                <span className="text-xs font-medium text-slate-600">项目名称</span>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="mt-1.5 h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-600">项目预算 (元)</span>
                <input
                  type="number"
                  min={1}
                  value={editBudget}
                  onChange={(e) => setEditBudget(e.target.value)}
                  className="mt-1.5 h-9 w-full rounded-xl border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-600">预期交付日期</span>
                <input
                  type="date"
                  value={editDeadline}
                  onChange={(e) => setEditDeadline(e.target.value)}
                  className="mt-1.5 h-9 w-full rounded-xl border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-600">内部负责人</span>
                <input
                  type="text"
                  value={editOwner}
                  onChange={(e) => setEditOwner(e.target.value)}
                  className="mt-1.5 h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
                />
              </label>
              <label className="block lg:col-span-3">
                <span className="text-xs font-medium text-slate-600">整理范围与交付要点</span>
                <input
                  type="text"
                  value={editSummary}
                  onChange={(e) => setEditSummary(e.target.value)}
                  className="mt-1.5 h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
                />
              </label>
            </div>
            <div className="mt-4 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="h-8 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                取消
              </button>
              <button
                type="submit"
                className="h-8 rounded-lg bg-[#1D4ED8] px-4 text-xs font-medium text-white hover:bg-[#1E40AF]"
              >
                保存修改
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Main Executive Frosted Detail Surface (Single Elevation) */}
      <section className="glass-panel overflow-visible rounded-2xl">
        {/* Header Row: Project Identity Left + Visual Horizontal Stage Progress Bar Right */}
        <div className="flex flex-col gap-6 border-b border-slate-200/80 px-7 py-6 xl:flex-row xl:items-center xl:justify-between">
          {/* Project Summary Identity */}
          <div className="min-w-0">
            <h1 className="text-[19px] font-bold tracking-tight text-[#0F1E3C]">
              {project.name}
            </h1>
            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500">
              <span className="inline-flex items-center gap-2 font-medium text-slate-800">
                <MonogramAvatar
                  label={project.ownerInitials}
                  tone={project.ownerTone}
                  size="sm"
                />
                <span>{project.owner}</span>
              </span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {formatCurrency(project.budget)}
              </span>
              <span className="text-slate-300" aria-hidden="true">
                ·
              </span>
              <span className="font-mono tabular-nums">
                预期交付时间：{project.deadline}
              </span>
              <span className="text-slate-300" aria-hidden="true">
                ·
              </span>
              <span className="font-mono text-[#1D4ED8] font-medium tabular-nums">
                执行进度 {project.progress}%
              </span>
            </div>
          </div>

          {/* Interactive Horizontal Project Stage Progress Bar (Hummingbird CRM-inspired) */}
          <div
            role="group"
            aria-label="项目阶段进度条"
            className="w-full xl:max-w-[540px] shrink-0"
          >
            <div className="relative flex items-start justify-between">
              {/* Background Track aligned dead-center with the 32px node row (top-4 = 16px) */}
              <div
                aria-hidden="true"
                className="absolute left-5 right-5 top-4 h-[2px] -translate-y-1/2 bg-slate-200"
              />
              {/* Completed Fill Track */}
              <div
                aria-hidden="true"
                className="absolute left-5 top-4 h-[2px] -translate-y-1/2 bg-[#2563EB] transition-all duration-300"
                style={{
                  width: `calc(${(currentStepIdx / (PROJECT_STAGE_STEPS.length - 1)) * 100}% - ${
                    currentStepIdx === 0 ? 0 : 20
                  }px)`,
                }}
              />

              {PROJECT_STAGE_STEPS.map((step, idx) => {
                const isCompleted = idx < currentStepIdx;
                const isCurrent = idx === currentStepIdx;
                const isLast = idx === PROJECT_STAGE_STEPS.length - 1;

                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => onChangeStage(project.id, step.id)}
                    aria-pressed={isCurrent}
                    aria-label={`切换项目阶段至${step.label}`}
                    title={`${step.label} · ${step.shortNote}`}
                    className="group relative z-10 flex flex-col items-center focus-visible:outline-none"
                  >
                    <span className="flex h-8 items-center justify-center">
                      {isCurrent ? (
                        <motion.span
                          layoutId="project-stage-active-capsule"
                          transition={SLIDE_SPRING}
                          className="inline-flex h-8 items-center gap-1.5 rounded-full border-[1.5px] border-[#2563EB] bg-white px-4 text-xs font-semibold text-[#1D4ED8] shadow-[0_4px_14px_-4px_rgba(37,99,235,0.28)] whitespace-nowrap"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                          <span>{step.label}</span>
                        </motion.span>
                      ) : isCompleted ? (
                        <span className="flex h-6 w-6 items-center justify-center rounded-full border border-[#2563EB] bg-white text-[#2563EB] transition-transform duration-150 group-hover:scale-110">
                          <Check className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
                        </span>
                      ) : (
                        <span className="flex h-6 w-6 items-center justify-center rounded-full border border-slate-200 bg-white transition-all duration-150 group-hover:scale-110 group-hover:border-[#93C5FD]">
                          <span
                            className={`h-2 w-2 rounded-full ${
                              isLast ? 'bg-emerald-500' : 'bg-amber-500'
                            }`}
                          />
                        </span>
                      )}
                    </span>
                    <span
                      className={`mt-1.5 text-[11px] whitespace-nowrap transition-colors ${
                        isCurrent
                          ? 'font-semibold text-[#1D4ED8]'
                          : isCompleted
                            ? 'font-medium text-slate-600 group-hover:text-[#1D4ED8]'
                            : 'text-slate-400 group-hover:text-slate-700'
                      }`}
                    >
                      {isCurrent ? step.shortNote : step.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Two-Column Body: Left Profile & Tags Rail | Right 6-Tab Functional Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-[308px_minmax(0,1fr)]">
          {/* LEFT RAIL: Contact, Merchant Company, Color-Coded Tags (+ Popover), Summary */}
          <aside className="divide-y divide-slate-200/70 border-b border-slate-200/80 px-7 py-6 lg:border-b-0 lg:border-r">
            {/* Related Contact */}
            <div className="pb-6">
              <h2 className="text-[13px] font-semibold text-[#0F1E3C]">相关的联系人</h2>
              <div className="mt-3.5 space-y-2.5 text-xs">
                <div className="flex items-center gap-2.5 text-slate-800">
                  <User className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                  <span className="font-medium">{contact.name}</span>
                  <span className="text-slate-400">· {contact.role}</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyText('邮箱', contact.email)}
                  className="group flex w-full items-center justify-between gap-2 text-left text-slate-600 transition-colors hover:text-[#1D4ED8]"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                    <span className="truncate font-mono">{contact.email}</span>
                  </span>
                  <Copy
                    className="h-3 w-3 shrink-0 text-slate-300 opacity-0 transition-opacity group-hover:opacity-100"
                    aria-hidden="true"
                  />
                </button>
                <button
                  type="button"
                  onClick={() => handleCopyText('手机号', contact.phone)}
                  className="group flex w-full items-center justify-between gap-2 text-left text-slate-600 transition-colors hover:text-[#1D4ED8]"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                    <span className="font-mono tabular-nums">{contact.phone}</span>
                  </span>
                  <Copy
                    className="h-3 w-3 shrink-0 text-slate-300 opacity-0 transition-opacity group-hover:opacity-100"
                    aria-hidden="true"
                  />
                </button>
              </div>
            </div>

            {/* Related Merchant Company */}
            <div className="py-6">
              <h2 className="text-[13px] font-semibold text-[#0F1E3C]">相关的商家</h2>
              <div className="mt-3.5 space-y-2.5 text-xs">
                <div className="flex items-start gap-2.5 text-slate-800">
                  <Building2
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400"
                    aria-hidden="true"
                  />
                  <span className="font-medium leading-relaxed">{company.name}</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyText('官网地址', company.website)}
                  className="flex items-center gap-2.5 text-[#1D4ED8] hover:underline"
                >
                  <Globe className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                  <span className="truncate font-mono">{company.website}</span>
                </button>
                <div className="flex items-center gap-2.5 text-slate-600">
                  <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                  <span className="font-mono tabular-nums">{company.hotline}</span>
                </div>
                <div className="flex items-start gap-2.5 text-slate-600">
                  <MapPin
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400"
                    aria-hidden="true"
                  />
                  <span className="leading-relaxed">{company.address}</span>
                </div>
              </div>
            </div>

            {/* Color-Coded Tags + 新建标签 Color Picker Popover */}
            <div className="relative py-6" ref={tagPopoverRef}>
              <div className="flex items-center justify-between">
                <h2 className="text-[13px] font-semibold text-[#0F1E3C]">标签</h2>
                <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                  {tags.length} 项
                </span>
              </div>

              <div className="mt-3.5 flex flex-wrap items-center gap-2">
                <Tag className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                {tags.map((tag) => {
                  const swatch = getTagSwatch(tag.color);
                  return (
                    <span
                      key={tag.id}
                      className={`group inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${swatch.chipClass}`}
                    >
                      <span>{tag.label}</span>
                      <button
                        type="button"
                        onClick={() => onRemoveTag(project.id, tag.id)}
                        aria-label={`移除标签 ${tag.label}`}
                        className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-sm opacity-60 transition-opacity hover:opacity-100"
                      >
                        <X className="h-2.5 w-2.5" aria-hidden="true" />
                      </button>
                    </span>
                  );
                })}

                <button
                  type="button"
                  onClick={() => {
                    setTagPopoverOpen((open) => !open);
                    setTagError(null);
                  }}
                  aria-expanded={tagPopoverOpen}
                  aria-label="新建标签"
                  title="新建自定义颜色标签"
                  className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-dashed border-slate-300 bg-white text-slate-500 transition-colors hover:border-[#2563EB] hover:bg-[#EFF6FF] hover:text-[#1D4ED8]"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              {/* Floating 新建标签 Popover with 12-Color Palette (opens upward to stay fully visible above fold) */}
              <AnimatePresence>
                {tagPopoverOpen && (
                  <motion.form
                    key="new-tag-popover"
                    initial={{ opacity: 0, y: 8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.98 }}
                    transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                    onSubmit={handleSubmitTag}
                    role="dialog"
                    aria-label="新建标签"
                    className="absolute bottom-[calc(100%-10px)] left-0 z-30 w-[268px] rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_18px_42px_-12px_rgba(15,36,71,0.22)] lg:left-6"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-semibold text-[#0F1E3C]">新建标签</h3>
                      <button
                        type="button"
                        onClick={() => setTagPopoverOpen(false)}
                        aria-label="关闭新建标签弹窗"
                        className="text-slate-400 hover:text-slate-700"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="mt-3">
                      <input
                        type="text"
                        value={newTagName}
                        onChange={(e) => {
                          setNewTagName(e.target.value);
                          setTagError(null);
                        }}
                        placeholder="输入标签名称，如：核心大促"
                        aria-label="标签名称"
                        autoFocus
                        className="h-8 w-full rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#2563EB] focus:bg-white focus:outline-none"
                      />
                      {tagError && (
                        <p className="mt-1.5 text-[11px] text-rose-600">{tagError}</p>
                      )}
                    </div>

                    <div className="mt-3.5">
                      <div className="text-[11px] text-slate-500">请选择一个标签颜色</div>
                      <div
                        role="radiogroup"
                        aria-label="选择标签颜色"
                        className="mt-2.5 grid grid-cols-6 gap-2.5"
                      >
                        {TAG_COLOR_PALETTE.map((swatch) => {
                          const selected = newTagColor === swatch.id;
                          return (
                            <button
                              key={swatch.id}
                              type="button"
                              role="radio"
                              aria-checked={selected}
                              aria-label={`选择颜色 ${swatch.label}`}
                              title={swatch.label}
                              onClick={() => setNewTagColor(swatch.id)}
                              className={`flex h-6 w-6 items-center justify-center rounded-full transition-transform hover:scale-110 ${
                                selected ? 'ring-2 ring-offset-2 ring-[#1D4ED8] scale-105' : ''
                              }`}
                              style={{ backgroundColor: swatch.swatchHex }}
                            >
                              {selected && (
                                <Check className="h-3 w-3 text-white" strokeWidth={3} />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Live Tag Preview */}
                    <div className="mt-3.5 flex items-center justify-between border-t border-slate-100 pt-3">
                      <span
                        className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                          getTagSwatch(newTagColor).chipClass
                        }`}
                      >
                        {newTagName.trim() || '标签预览'}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setTagPopoverOpen(false)}
                          className="h-7 rounded-lg px-2.5 text-[11px] font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                        >
                          取消
                        </button>
                        <button
                          type="submit"
                          className="h-7 rounded-lg bg-[#1D4ED8] px-3 text-[11px] font-medium text-white hover:bg-[#1E40AF]"
                        >
                          保存
                        </button>
                      </div>
                    </div>
                  </motion.form>
                )}
              </AnimatePresence>
            </div>

            {/* Project Summary & Budget/Progress Control */}
            <div className="pt-6 space-y-5">
              <div>
                <h2 className="text-[13px] font-semibold text-[#0F1E3C]">描述</h2>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  {project.summary || '暂未补充项目交付说明。'}
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="detail-progress-range" className="font-medium text-slate-600">
                    履约进度调节
                  </label>
                  <span className="font-mono font-semibold text-[#1D4ED8] tabular-nums">
                    {project.progress}% ({project.completedTasks}/{project.totalTasks})
                  </span>
                </div>
                <input
                  id="detail-progress-range"
                  type="range"
                  min={0}
                  max={100}
                  step={2}
                  value={project.progress}
                  onChange={(e) => handleProgressSlider(Number(e.target.value))}
                  className="mt-2 w-full accent-[#1D4ED8]"
                />
                <div className="mt-2 flex items-center justify-between font-mono text-[11px] text-slate-400 tabular-nums">
                  <span>已执行预算 {formatCompactCurrency(project.spent)}</span>
                  <span>占比 {budgetUsagePct}%</span>
                </div>
              </div>
            </div>
          </aside>

          {/* RIGHT FUNCTIONAL BAR & WORKSPACE */}
          <div className="flex min-w-0 flex-col">
            {/* 6-Tab Functional Bar (功能栏) */}
            <div
              role="tablist"
              aria-label="项目详情功能栏"
              className="flex items-center gap-6 overflow-x-auto border-b border-slate-200/80 px-7 pt-3"
            >
              {functionalTabs.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative inline-flex items-center gap-1.5 pb-3.5 text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active ? 'text-[#1D4ED8]' : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    <span>{tab.label}</span>
                    {typeof tab.count === 'number' && (
                      <span
                        className={`font-mono text-[11px] tabular-nums ${
                          active ? 'text-[#1D4ED8]' : 'text-slate-400'
                        }`}
                      >
                        {tab.count}
                      </span>
                    )}
                    {active && (
                      <motion.span
                        layoutId="detail-functional-tab-line"
                        transition={SLIDE_SPRING}
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[#1D4ED8]"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Active Tab Panel */}
            <div className="flex-1 px-7 py-6">
              <AnimatePresence mode="wait" initial={false}>
                {/* TAB 1: 时间轴 (Color-coded Icon Timeline) */}
                {activeTab === 'timeline' && (
                  <motion.div
                    key="tab-timeline"
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                    className="space-y-6"
                  >
                    {/* Timeline Filter Bar */}
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div
                        role="group"
                        aria-label="时间轴事件类型筛选"
                        className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-slate-100/90 p-1"
                      >
                        {(
                          [
                            { id: 'all', label: '全部事件' },
                            { id: 'stage', label: '阶段与字段' },
                            { id: 'notes_tags', label: '备注与标签' },
                            { id: 'workflow_files', label: '通知与文件' },
                          ] as { id: TimelineFilterType; label: string }[]
                        ).map((item) => {
                          const active = timelineFilter === item.id;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => setTimelineFilter(item.id)}
                              aria-pressed={active}
                              className={`relative rounded-lg px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                                active
                                  ? 'text-[#0F2447]'
                                  : 'text-slate-500 hover:text-slate-900'
                              }`}
                            >
                              {active && (
                                <motion.span
                                  layoutId="timeline-filter-pill"
                                  transition={SLIDE_SPRING}
                                  aria-hidden="true"
                                  className="absolute inset-0 rounded-lg bg-white shadow-xs"
                                />
                              )}
                              <span className="relative z-10">{item.label}</span>
                            </button>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        onClick={() => setActiveTab('notes')}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D4ED8] hover:text-[#0F2447] whitespace-nowrap"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>快速记录备注</span>
                      </button>
                    </div>

                    {/* Grouped Chronological Timeline */}
                    {groupedTimeline.length === 0 ? (
                      <div className="py-12 text-center text-xs text-slate-400">
                        当前筛选分类下暂无时间轴动态。
                      </div>
                    ) : (
                      <div className="space-y-7">
                        {groupedTimeline.map((group) => (
                          <div key={group.dayGroup}>
                            <div className="flex items-center gap-2.5 text-xs font-semibold text-[#0F1E3C]">
                              <span
                                aria-hidden="true"
                                className="h-2 w-2 rounded-full bg-[#2563EB]"
                              />
                              <span>{group.dayGroup}</span>
                              <span className="font-mono text-[11px] font-normal text-slate-400">
                                ({group.items.length} 条记录)
                              </span>
                            </div>

                            <div className="relative mt-4 ml-1 border-l border-slate-200/80 pl-5 space-y-5">
                              {group.items.map((event) => {
                                const style = TIMELINE_EVENT_STYLE[event.type];
                                const EventIcon = style.icon;
                                return (
                                  <div
                                    key={event.id}
                                    className="grid grid-cols-1 gap-2 sm:grid-cols-[84px_minmax(0,1fr)] sm:items-start sm:gap-4"
                                  >
                                    <div className="pt-1 font-mono text-[11px] text-slate-400 tabular-nums whitespace-nowrap">
                                      {event.time}
                                    </div>

                                    <div className="flex items-start gap-3 min-w-0">
                                      <span
                                        title={style.label}
                                        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border ${style.bgClass}`}
                                      >
                                        <EventIcon
                                          className={`h-3.5 w-3.5 ${style.iconClass}`}
                                          aria-hidden="true"
                                        />
                                      </span>

                                      <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                                          <span className="text-[13px] font-semibold text-slate-900">
                                            {event.action}
                                          </span>
                                          {event.keywords && event.keywords.length > 0 && (
                                            <span className="text-[11px] text-slate-400">
                                              {event.keywords.join(' ')}
                                            </span>
                                          )}
                                        </div>
                                        <p className="mt-1 text-xs leading-relaxed text-slate-600">
                                          {event.detail}
                                        </p>
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </motion.div>
                )}

                {/* TAB 2: 备注 (Notes Composer & Pinned Notes) */}
                {activeTab === 'notes' && (
                  <motion.div
                    key="tab-notes"
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                    className="space-y-6"
                  >
                    <form
                      onSubmit={handleSubmitNote}
                      className="rounded-xl border border-slate-200/80 bg-[#F8FAFC]/80 p-4"
                    >
                      <textarea
                        rows={3}
                        value={noteInput}
                        onChange={(e) => setNoteInput(e.target.value)}
                        placeholder="记录客户沟通结论、履约风险提醒或财务对账要点..."
                        aria-label="新增项目备注"
                        className="w-full resize-none rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none"
                      />
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <div
                            role="group"
                            aria-label="选择备注分类"
                            className="inline-flex items-center gap-1 rounded-lg bg-slate-200/60 p-0.5"
                          >
                            {NOTE_CATEGORIES.map((cat) => (
                              <button
                                key={cat}
                                type="button"
                                onClick={() => setNoteCategory(cat)}
                                className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                                  noteCategory === cat
                                    ? 'bg-white text-[#0F2447] shadow-xs'
                                    : 'text-slate-600 hover:text-slate-900'
                                }`}
                              >
                                {cat}
                              </button>
                            ))}
                          </div>
                          <button
                            type="button"
                            onClick={() => setNotePinned((p) => !p)}
                            aria-pressed={notePinned}
                            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                              notePinned
                                ? 'border-[#93C5FD] bg-[#EFF6FF] text-[#1D4ED8]'
                                : 'border-slate-200 bg-white text-slate-500 hover:text-slate-800'
                            }`}
                          >
                            <Pin className="h-3 w-3" aria-hidden="true" />
                            <span>置顶</span>
                          </button>
                        </div>

                        <button
                          type="submit"
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 text-xs font-medium text-white hover:bg-[#1E40AF] whitespace-nowrap"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>发布备注</span>
                        </button>
                      </div>
                    </form>

                    {sortedNotes.length === 0 ? (
                      <div className="py-10 text-center text-xs text-slate-400">
                        暂无项目备注，填写上方表单记录首条跟进纪要。
                      </div>
                    ) : (
                      <ul className="divide-y divide-slate-200/70">
                        {sortedNotes.map((note) => (
                          <li key={note.id} className="py-4 first:pt-1">
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex flex-wrap items-center gap-2 text-xs">
                                <span className="font-semibold text-slate-900">{note.author}</span>
                                <span className="text-slate-300" aria-hidden="true">
                                  ·
                                </span>
                                <span className="font-medium text-[#1D4ED8]">{note.category}</span>
                                {note.pinned && (
                                  <>
                                    <span className="text-slate-300" aria-hidden="true">
                                      ·
                                    </span>
                                    <span className="text-amber-600 font-medium">已置顶</span>
                                  </>
                                )}
                                <span className="text-slate-300" aria-hidden="true">
                                  ·
                                </span>
                                <span className="font-mono text-[11px] text-slate-400">
                                  {note.createdAt}
                                </span>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => onTogglePinNote(project.id, note.id)}
                                  aria-label={note.pinned ? '取消置顶备注' : '置顶此备注'}
                                  className={`inline-flex h-7 w-7 items-center justify-center rounded-md transition-colors ${
                                    note.pinned
                                      ? 'bg-[#EFF6FF] text-[#1D4ED8]'
                                      : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
                                  }`}
                                >
                                  <Pin className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDeleteNote(project.id, note.id)}
                                  aria-label="删除备注"
                                  className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                            <p className="mt-2 text-[13px] leading-relaxed text-slate-700">
                              {note.content}
                            </p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </motion.div>
                )}

                {/* TAB 3: 通知及活动 (Workflow Notifications & Scheduled Activities) */}
                {activeTab === 'notifications' && (
                  <motion.div
                    key="tab-notifications"
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                    className="space-y-5"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-slate-500">
                        工作流自动触发通知与商家协同排期，支持一键标记完成状态
                      </p>
                      <button
                        type="button"
                        onClick={() => setShowNotiForm((v) => !v)}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3.5 text-xs font-medium text-white hover:bg-[#1E40AF] whitespace-nowrap"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>新增协同活动</span>
                      </button>
                    </div>

                    {showNotiForm && (
                      <form
                        onSubmit={handleSubmitNotification}
                        className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-4 sm:grid-cols-3"
                      >
                        <input
                          type="text"
                          value={notiTitle}
                          onChange={(e) => setNotiTitle(e.target.value)}
                          placeholder="活动或通知主题，如：验收终审沟通会"
                          aria-label="活动主题"
                          className="h-8 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 focus:border-[#1D4ED8] focus:outline-none sm:col-span-2"
                        />
                        <input
                          type="text"
                          value={notiSchedule}
                          onChange={(e) => setNotiSchedule(e.target.value)}
                          placeholder="时间，如：2026-12-03 15:00"
                          aria-label="计划时间"
                          className="h-8 rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
                        />
                        <input
                          type="text"
                          value={notiDetail}
                          onChange={(e) => setNotiDetail(e.target.value)}
                          placeholder="补充参与方或执行要点（选填）"
                          aria-label="活动详情"
                          className="h-8 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 focus:border-[#1D4ED8] focus:outline-none sm:col-span-2"
                        />
                        <div className="flex items-center justify-end gap-2">
                          <select
                            value={notiChannel}
                            onChange={(e) =>
                              setNotiChannel(
                                e.target.value as ProjectActivityNotification['channel'],
                              )
                            }
                            aria-label="通知渠道"
                            className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-700 focus:border-[#1D4ED8] focus:outline-none"
                          >
                            {NOTIFICATION_CHANNELS.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                          <button
                            type="submit"
                            className="h-8 rounded-lg bg-[#0F2447] px-3 text-xs font-medium text-white hover:bg-[#163363] whitespace-nowrap"
                          >
                            保存
                          </button>
                        </div>
                      </form>
                    )}

                    <ul className="divide-y divide-slate-200/70">
                      {notifications.map((item) => {
                        const isDone = item.status === 'done';
                        return (
                          <li
                            key={item.id}
                            className="flex flex-col gap-3 py-4 first:pt-1 sm:flex-row sm:items-start sm:justify-between"
                          >
                            <div className="flex items-start gap-3 min-w-0">
                              <span
                                className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${
                                  isDone
                                    ? 'border-emerald-200 bg-emerald-50 text-emerald-600'
                                    : 'border-blue-200 bg-[#EFF6FF] text-[#1D4ED8]'
                                }`}
                              >
                                {item.channel === '日程会议' ? (
                                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                                ) : (
                                  <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                                )}
                              </span>
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                  <span
                                    className={`font-semibold ${
                                      isDone ? 'text-slate-400 line-through' : 'text-slate-900'
                                    }`}
                                  >
                                    {item.title}
                                  </span>
                                  <span className="text-slate-300" aria-hidden="true">
                                    ·
                                  </span>
                                  <span className="text-slate-500">{item.channel}</span>
                                </div>
                                <p className="mt-1 text-xs leading-relaxed text-slate-500">
                                  {item.detail}
                                </p>
                                <div className="mt-1.5 flex items-center gap-1.5 font-mono text-[11px] text-slate-400 tabular-nums">
                                  <Clock className="h-3 w-3" aria-hidden="true" />
                                  <span>{item.scheduledAt}</span>
                                </div>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => onToggleNotification(project.id, item.id)}
                              className={`h-8 shrink-0 rounded-lg border px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                                isDone
                                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                  : 'border-slate-200 bg-white text-slate-700 hover:border-[#2563EB] hover:text-[#1D4ED8]'
                              }`}
                            >
                              {isDone ? '已完成' : '标记完成'}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </motion.div>
                )}

                {/* TAB 4: 历史阶段 (Stage Transition Audit Table) */}
                {activeTab === 'history' && (
                  <motion.div
                    key="tab-history"
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                    className="space-y-4"
                  >
                    <p className="text-xs text-slate-500">
                      点击上方「项目阶段进度条」切换任意阶段，系统将自动在此追加流转审计记录
                    </p>
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[600px] border-collapse text-left">
                        <thead>
                          <tr className="border-y border-slate-200/80 bg-[#F5F8FC] text-xs font-medium text-slate-500">
                            <th className="py-3 pl-3 pr-3 font-medium">阶段状态</th>
                            <th className="px-3 py-3 font-medium">停留时长</th>
                            <th className="px-3 py-3 text-right font-medium">预算快照</th>
                            <th className="px-3 py-3 font-medium">预期交付日</th>
                            <th className="px-3 py-3 font-medium">操作人</th>
                            <th className="py-3 pl-3 pr-3 text-right font-medium">变更时间</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200/60 text-xs">
                          {stageHistory.map((row) => (
                            <tr key={row.id} className="hover:bg-[#EFF6FF]/60 transition-colors">
                              <td className="py-3.5 pl-3 pr-3 font-semibold text-[#0F1E3C] whitespace-nowrap">
                                {row.fromStage
                                  ? `${getStageLabel(row.fromStage)} → ${getStageLabel(row.stage)}`
                                  : getStageLabel(row.stage)}
                              </td>
                              <td className="px-3 py-3.5 text-slate-600 whitespace-nowrap">
                                {row.durationLabel}
                              </td>
                              <td className="px-3 py-3.5 text-right font-mono font-medium text-slate-800 tabular-nums whitespace-nowrap">
                                {formatCurrency(row.budgetSnapshot)}
                              </td>
                              <td className="px-3 py-3.5 font-mono text-slate-600 tabular-nums whitespace-nowrap">
                                {row.deadlineSnapshot}
                              </td>
                              <td className="px-3 py-3.5 text-slate-700 whitespace-nowrap">
                                {row.operator}
                              </td>
                              <td className="py-3.5 pl-3 pr-3 text-right font-mono text-slate-400 tabular-nums whitespace-nowrap">
                                {row.changedAt}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </motion.div>
                )}

                {/* TAB 5: 文件 (Project Deliverables & Attachments) */}
                {activeTab === 'files' && (
                  <motion.div
                    key="tab-files"
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                    className="space-y-5"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-slate-500">
                        集中归档合同协议、仓库锁库表、签收验收单及对账凭证
                      </p>
                      <button
                        type="button"
                        onClick={() => setShowFileForm((v) => !v)}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3.5 text-xs font-medium text-white hover:bg-[#1E40AF] whitespace-nowrap"
                      >
                        <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>上传归档文件</span>
                      </button>
                    </div>

                    {showFileForm && (
                      <form
                        onSubmit={handleSubmitFile}
                        className="flex flex-wrap items-center gap-2.5 rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-4"
                      >
                        <input
                          type="text"
                          value={fileName}
                          onChange={(e) => setFileName(e.target.value)}
                          placeholder="输入文件名称，如：双十二冷链运力补充协议"
                          aria-label="归档文件名称"
                          className="h-8 min-w-[220px] flex-1 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
                        />
                        <select
                          value={fileCategory}
                          onChange={(e) =>
                            setFileCategory(e.target.value as ProjectAttachment['category'])
                          }
                          aria-label="文件分类"
                          className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700 focus:border-[#1D4ED8] focus:outline-none"
                        >
                          {FILE_CATEGORIES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                        <select
                          value={fileType}
                          onChange={(e) =>
                            setFileType(e.target.value as ProjectAttachment['fileType'])
                          }
                          aria-label="文件格式"
                          className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 font-mono text-xs text-slate-700 focus:border-[#1D4ED8] focus:outline-none"
                        >
                          <option value="PDF">PDF</option>
                          <option value="XLSX">XLSX</option>
                          <option value="DOCX">DOCX</option>
                        </select>
                        <button
                          type="submit"
                          className="h-8 rounded-lg bg-[#0F2447] px-3.5 text-xs font-medium text-white hover:bg-[#163363] whitespace-nowrap"
                        >
                          确认归档
                        </button>
                      </form>
                    )}

                    <ul className="divide-y divide-slate-200/70">
                      {files.map((file) => (
                        <li
                          key={file.id}
                          className="flex items-center justify-between gap-4 py-3.5 first:pt-1"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                                file.fileType === 'XLSX'
                                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                  : 'border-blue-200 bg-[#EFF6FF] text-[#1D4ED8]'
                              }`}
                            >
                              {file.fileType === 'XLSX' ? (
                                <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
                              ) : (
                                <FileText className="h-4 w-4" aria-hidden="true" />
                              )}
                            </span>
                            <div className="min-w-0">
                              <div className="truncate text-[13px] font-semibold text-slate-900">
                                {file.name}
                              </div>
                              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                                <span className="text-slate-600">{file.category}</span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono">{file.sizeLabel}</span>
                                <span aria-hidden="true">·</span>
                                <span>{file.uploader} 上传</span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono">{file.uploadedAt}</span>
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => onNotify(`正在下载归档文件「${file.name}」`)}
                            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:border-[#2563EB] hover:text-[#1D4ED8] whitespace-nowrap"
                          >
                            <Download className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>下载</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </motion.div>
                )}

                {/* TAB 6: 关联商单 (Linked Orders & Products) */}
                {activeTab === 'orders' && (
                  <motion.div
                    key="tab-orders"
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                    className="space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                      <span>与编号 {project.code} 关联的真实履约商单与 SKU 履约批次</span>
                      <span className="font-mono font-semibold text-[#0F1E3C] tabular-nums">
                        合计商单额{' '}
                        {formatCurrency(linkedOrders.reduce((sum, o) => sum + o.amount, 0))}
                      </span>
                    </div>

                    {linkedOrders.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-12 text-center">
                        <Package className="h-8 w-8 text-slate-300" aria-hidden="true" />
                        <p className="mt-2.5 text-xs text-slate-500">
                          当前项目暂未关联商家订单批次
                        </p>
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[600px] border-collapse text-left">
                          <thead>
                            <tr className="border-y border-slate-200/80 bg-[#F5F8FC] text-xs font-medium text-slate-500">
                              <th className="py-3 pl-3 pr-3 font-medium">订单编号</th>
                              <th className="px-3 py-3 font-medium">区域仓与渠道</th>
                              <th className="px-3 py-3 text-right font-medium">SKU 数量</th>
                              <th className="px-3 py-3 text-right font-medium">毛利率</th>
                              <th className="px-3 py-3 text-right font-medium">成交金额</th>
                              <th className="px-3 py-3 font-medium">核销状态</th>
                              <th className="py-3 pl-3 pr-3 text-right font-medium">详情</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200/60 text-xs">
                            {linkedOrders.map((order) => (
                              <tr
                                key={order.id}
                                className="hover:bg-[#EFF6FF]/60 transition-colors"
                              >
                                <td className="py-3.5 pl-3 pr-3 font-mono font-semibold text-[#1D4ED8] whitespace-nowrap">
                                  {order.orderNo}
                                </td>
                                <td className="px-3 py-3.5 whitespace-nowrap">
                                  <div className="font-medium text-slate-800">
                                    {order.storeRegion}
                                  </div>
                                  <div className="text-[11px] text-slate-400">{order.channel}</div>
                                </td>
                                <td className="px-3 py-3.5 text-right font-mono text-slate-700 tabular-nums whitespace-nowrap">
                                  {order.skuCount} SKU
                                </td>
                                <td className="px-3 py-3.5 text-right font-mono text-emerald-700 tabular-nums whitespace-nowrap">
                                  {order.marginRate.toFixed(1)}%
                                </td>
                                <td className="px-3 py-3.5 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                                  {formatCurrency(order.amount)}
                                </td>
                                <td className="px-3 py-3.5 font-medium text-slate-700 whitespace-nowrap">
                                  {getOrderStatusLabel(order.status)}
                                </td>
                                <td className="py-3.5 pl-3 pr-3 text-right whitespace-nowrap">
                                  <button
                                    type="button"
                                    onClick={() => onSelectOrder(order)}
                                    aria-label={`查看商单 ${order.orderNo}`}
                                    className="inline-flex items-center gap-1 font-medium text-[#1D4ED8] hover:underline"
                                  >
                                    <span>查看</span>
                                    <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
