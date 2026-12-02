import type {
  MerchantProject,
  ProjectActivityNotification,
  ProjectAttachment,
  ProjectNote,
  ProjectStage,
  ProjectStageHistoryItem,
  ProjectTag,
  ProjectTagColor,
  ProjectTimelineEvent,
  ProjectTimelineEventType,
} from '../types/merchant';
import { computeStageMovePatch, getStageLabel } from './analytics';

export interface TagColorSwatch {
  id: ProjectTagColor;
  label: string;
  swatchHex: string;
  chipClass: string;
}

export const TAG_COLOR_PALETTE: TagColorSwatch[] = [
  {
    id: 'blue',
    label: '深海蓝',
    swatchHex: '#2563EB',
    chipClass: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]',
  },
  {
    id: 'indigo',
    label: '星靛蓝',
    swatchHex: '#4F46E5',
    chipClass: 'bg-[#EEF2FF] text-[#4338CA] border-[#C7D2FE]',
  },
  {
    id: 'cyan',
    label: '晴空青',
    swatchHex: '#0891B2',
    chipClass: 'bg-[#ECFEFF] text-[#0E7490] border-[#A5F3FC]',
  },
  {
    id: 'emerald',
    label: '森屿绿',
    swatchHex: '#10B981',
    chipClass: 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]',
  },
  {
    id: 'teal',
    label: '松石绿',
    swatchHex: '#0D9488',
    chipClass: 'bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]',
  },
  {
    id: 'amber',
    label: '暖阳琥珀',
    swatchHex: '#F59E0B',
    chipClass: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]',
  },
  {
    id: 'orange',
    label: '明橙',
    swatchHex: '#EA580C',
    chipClass: 'bg-[#FFF7ED] text-[#C2410C] border-[#FED7AA]',
  },
  {
    id: 'rose',
    label: '绯红',
    swatchHex: '#E11D48',
    chipClass: 'bg-[#FFF1F2] text-[#BE123C] border-[#FECDD3]',
  },
  {
    id: 'pink',
    label: '霞粉',
    swatchHex: '#DB2777',
    chipClass: 'bg-[#FDF2F8] text-[#BE185D] border-[#FBCFE8]',
  },
  {
    id: 'violet',
    label: '暮紫',
    swatchHex: '#7C3AED',
    chipClass: 'bg-[#F5F3FF] text-[#6D28D9] border-[#DDD6FE]',
  },
  {
    id: 'slate',
    label: '冷岩灰',
    swatchHex: '#475569',
    chipClass: 'bg-[#F1F5F9] text-[#334155] border-[#CBD5E1]',
  },
  {
    id: 'bronze',
    label: '古铜棕',
    swatchHex: '#92400E',
    chipClass: 'bg-[#FEF3C7]/70 text-[#78350F] border-[#FCD34D]/80',
  },
];

export const PROJECT_STAGE_STEPS: { id: ProjectStage; label: string; shortNote: string }[] = [
  { id: 'planning', label: '筹备中', shortNote: '需求对接与排期' },
  { id: 'active', label: '进行中', shortNote: '履约交付执行' },
  { id: 'review', label: '待验收', shortNote: '对账签收终审' },
  { id: 'completed', label: '已归档', shortNote: '尾款结清入库' },
];

export function getTagSwatch(color: ProjectTagColor): TagColorSwatch {
  return TAG_COLOR_PALETTE.find((item) => item.id === color) ?? TAG_COLOR_PALETTE[0];
}

export function getCurrentChineseTimeLabel(now: Date = new Date()): string {
  const hours = now.getHours();
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const period = hours < 12 ? '上午' : '下午';
  const displayHour = hours % 12 === 0 ? 12 : hours % 12;
  return `${String(displayHour).padStart(2, '0')}:${minutes} ${period}`;
}

export function getStageStepIndex(stage: ProjectStage): number {
  const idx = PROJECT_STAGE_STEPS.findIndex((s) => s.id === stage);
  return idx === -1 ? 0 : idx;
}

export function hydrateProjectWithDefaults(
  project: MerchantProject,
  fallback?: MerchantProject,
): MerchantProject {
  const defaultContact = fallback?.contact ?? {
    name: `${project.owner}（对接人）`,
    role: '商家项目负责人',
    email: `contact@${project.code.toLowerCase()}.b2b.cn`,
    phone: '138-0021-8890',
  };

  const defaultCompany = fallback?.company ?? {
    name: project.merchantName,
    website: 'portal.lanjing-b2b.cn',
    hotline: '400-880-6628',
    address: '上海市静安区供应链数字产业园 A 座',
  };

  const defaultTags: ProjectTag[] = fallback?.tags ?? [
    { id: `tag-${project.id}-1`, label: '可靠资源', color: 'blue' },
    {
      id: `tag-${project.id}-2`,
      label: project.priority === 'high' ? '高优督办' : '标准协同',
      color: project.priority === 'high' ? 'amber' : 'emerald',
    },
  ];

  const defaultTimeline: ProjectTimelineEvent[] =
    fallback?.timeline ??
    project.logs.map((log, idx) => ({
      id: `tl-${log.id}`,
      dayGroup: idx === 0 ? '今天' : '昨天',
      time: log.timestamp.includes(' ') ? log.timestamp.split(' ')[1] : '10:30 上午',
      type: 'field_update' as ProjectTimelineEventType,
      actor: log.author,
      action: `更新了项目进展`,
      detail: log.content,
      keywords: ['#阶段', `#${project.category}`],
    }));

  const defaultNotes: ProjectNote[] =
    fallback?.notes ??
    project.logs.map((log) => ({
      id: `note-${log.id}`,
      author: log.author,
      category: '客户沟通',
      content: log.content,
      createdAt: log.timestamp,
      pinned: false,
    }));

  const defaultNotifications: ProjectActivityNotification[] = fallback?.notifications ?? [
    {
      id: `noti-${project.id}-1`,
      title: '项目周报已通过工作流自动同步至合作商家',
      channel: '工作流自动通知',
      detail: `已向 ${project.merchantName} 推送最新进度 (${project.progress}%) 与交付节点清单。`,
      scheduledAt: '今天 09:30',
      status: 'done',
    },
  ];

  const defaultStageHistory: ProjectStageHistoryItem[] = fallback?.stageHistory ?? [
    {
      id: `sh-${project.id}-1`,
      stage: project.stage,
      durationLabel: '当前阶段 · 3 天',
      budgetSnapshot: project.budget,
      deadlineSnapshot: project.deadline,
      operator: project.owner,
      changedAt: project.updatedAt,
    },
  ];

  const defaultFiles: ProjectAttachment[] = fallback?.files ?? [
    {
      id: `file-${project.id}-1`,
      name: `${project.code}_商家协同交付清单.xlsx`,
      fileType: 'XLSX',
      sizeLabel: '1.2 MB',
      category: '锁库清单',
      uploader: project.owner,
      uploadedAt: '昨天 16:40',
    },
  ];

  return {
    ...project,
    contact: project.contact ?? defaultContact,
    company: project.company ?? defaultCompany,
    tags: Array.isArray(project.tags) ? project.tags : defaultTags,
    timeline: Array.isArray(project.timeline) ? project.timeline : defaultTimeline,
    notes: Array.isArray(project.notes) ? project.notes : defaultNotes,
    notifications: Array.isArray(project.notifications)
      ? project.notifications
      : defaultNotifications,
    stageHistory: Array.isArray(project.stageHistory)
      ? project.stageHistory
      : defaultStageHistory,
    files: Array.isArray(project.files) ? project.files : defaultFiles,
  };
}

export function buildTagAdditionPatch(
  project: MerchantProject,
  label: string,
  color: ProjectTagColor,
  actor: string,
  now: Date = new Date(),
): {
  tag: ProjectTag | null;
  tags: ProjectTag[];
  timeline: ProjectTimelineEvent[];
  error?: string;
} {
  const cleaned = label.trim();
  const currentTags = project.tags ?? [];
  const currentTimeline = project.timeline ?? [];

  if (!cleaned) {
    return { tag: null, tags: currentTags, timeline: currentTimeline, error: '请输入标签名称' };
  }
  if (cleaned.length > 12) {
    return {
      tag: null,
      tags: currentTags,
      timeline: currentTimeline,
      error: '标签名称不超过 12 个字符',
    };
  }
  if (currentTags.some((t) => t.label.toLowerCase() === cleaned.toLowerCase())) {
    return { tag: null, tags: currentTags, timeline: currentTimeline, error: '该标签已存在' };
  }

  const tag: ProjectTag = {
    id: `tag-${now.getTime()}`,
    label: cleaned,
    color,
  };

  const event: ProjectTimelineEvent = {
    id: `tl-tag-${now.getTime()}`,
    dayGroup: '今天',
    time: getCurrentChineseTimeLabel(now),
    type: 'tag_update',
    actor,
    action: `标签被 ${actor} 添加`,
    detail: cleaned,
    keywords: ['#标签分类', `#${getTagSwatch(color).label}`],
  };

  return {
    tag,
    tags: [...currentTags, tag],
    timeline: [event, ...currentTimeline],
  };
}

export function buildStageTransitionPatch(
  project: MerchantProject,
  targetStage: ProjectStage,
  actor: string,
  now: Date = new Date(),
): Pick<
  MerchantProject,
  'stage' | 'progress' | 'completedTasks' | 'stageHistory' | 'timeline' | 'updatedAt'
> {
  const basePatch = computeStageMovePatch(project, targetStage);
  const timeLabel = getCurrentChineseTimeLabel(now);
  const fromLabel = getStageLabel(project.stage);
  const toLabel = getStageLabel(targetStage);

  const historyItem: ProjectStageHistoryItem = {
    id: `sh-${now.getTime()}`,
    stage: targetStage,
    fromStage: project.stage,
    durationLabel: '刚刚切换',
    budgetSnapshot: project.budget,
    deadlineSnapshot: project.deadline,
    operator: actor,
    changedAt: `今天 ${timeLabel}`,
  };

  const event: ProjectTimelineEvent = {
    id: `tl-stage-${now.getTime()}`,
    dayGroup: '今天',
    time: timeLabel,
    type: 'stage_change',
    actor,
    action: `项目阶段被 ${actor} 更新`,
    detail: `由「${fromLabel}」流转至「${toLabel}」（进度同步至 ${basePatch.progress}%）`,
    keywords: ['#项目阶段', `#${toLabel}`],
  };

  return {
    ...basePatch,
    updatedAt: '刚刚',
    stageHistory: [historyItem, ...(project.stageHistory ?? [])],
    timeline: [event, ...(project.timeline ?? [])],
  };
}

export function buildNoteAdditionPatch(
  project: MerchantProject,
  content: string,
  category: ProjectNote['category'],
  actor: string,
  pinned = false,
  now: Date = new Date(),
): {
  note: ProjectNote | null;
  notes: ProjectNote[];
  timeline: ProjectTimelineEvent[];
} {
  const trimmed = content.trim();
  const currentNotes = project.notes ?? [];
  const currentTimeline = project.timeline ?? [];
  if (!trimmed) {
    return { note: null, notes: currentNotes, timeline: currentTimeline };
  }

  const timeLabel = getCurrentChineseTimeLabel(now);
  const note: ProjectNote = {
    id: `note-${now.getTime()}`,
    author: actor,
    category,
    content: trimmed,
    createdAt: `今天 ${timeLabel}`,
    pinned,
  };

  const event: ProjectTimelineEvent = {
    id: `tl-note-${now.getTime()}`,
    dayGroup: '今天',
    time: timeLabel,
    type: 'note_added',
    actor,
    action: `${actor} 添加了新备注`,
    detail: trimmed,
    keywords: ['#备注', `#${category}`],
  };

  return {
    note,
    notes: [note, ...currentNotes],
    timeline: [event, ...currentTimeline],
  };
}

export function buildAttachmentAdditionPatch(
  project: MerchantProject,
  name: string,
  category: ProjectAttachment['category'],
  fileType: ProjectAttachment['fileType'],
  actor: string,
  now: Date = new Date(),
): {
  file: ProjectAttachment | null;
  files: ProjectAttachment[];
  timeline: ProjectTimelineEvent[];
} {
  const trimmed = name.trim();
  const currentFiles = project.files ?? [];
  const currentTimeline = project.timeline ?? [];
  if (!trimmed) {
    return { file: null, files: currentFiles, timeline: currentTimeline };
  }

  const ext = `.${fileType.toLowerCase()}`;
  const normalizedName = trimmed.toLowerCase().endsWith(ext) ? trimmed : `${trimmed}${ext}`;
  const timeLabel = getCurrentChineseTimeLabel(now);

  const file: ProjectAttachment = {
    id: `file-${now.getTime()}`,
    name: normalizedName,
    fileType,
    sizeLabel: fileType === 'PDF' ? '2.4 MB' : fileType === 'XLSX' ? '860 KB' : '1.1 MB',
    category,
    uploader: actor,
    uploadedAt: `今天 ${timeLabel}`,
  };

  const event: ProjectTimelineEvent = {
    id: `tl-file-${now.getTime()}`,
    dayGroup: '今天',
    time: timeLabel,
    type: 'file_uploaded',
    actor,
    action: `${actor} 归档了新文件`,
    detail: normalizedName,
    keywords: ['#文件归档', `#${category}`],
  };

  return {
    file,
    files: [file, ...currentFiles],
    timeline: [event, ...currentTimeline],
  };
}

export type TimelineFilterType = 'all' | 'stage' | 'notes_tags' | 'workflow_files';

export function filterTimelineEvents(
  events: ProjectTimelineEvent[],
  filter: TimelineFilterType,
): ProjectTimelineEvent[] {
  if (filter === 'all') return events;
  if (filter === 'stage') {
    return events.filter((e) => e.type === 'stage_change' || e.type === 'field_update');
  }
  if (filter === 'notes_tags') {
    return events.filter((e) => e.type === 'note_added' || e.type === 'tag_update');
  }
  return events.filter((e) => e.type === 'workflow_notice' || e.type === 'file_uploaded');
}

export function groupTimelineByDay(
  events: ProjectTimelineEvent[],
): { dayGroup: '今天' | '昨天' | '更早'; items: ProjectTimelineEvent[] }[] {
  const order: ('今天' | '昨天' | '更早')[] = ['今天', '昨天', '更早'];
  return order
    .map((dayGroup) => ({
      dayGroup,
      items: events.filter((item) => item.dayGroup === dayGroup),
    }))
    .filter((group) => group.items.length > 0);
}
