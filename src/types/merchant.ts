export type ActiveView = 'overview' | 'projects' | 'orders' | 'finance' | 'mobile' | 'settings';

export type OverviewSubTab = 'comprehensive' | 'channels' | 'fulfillment';

export type TimeRange = 'week' | 'month' | 'quarter' | 'year';

export type ProjectStage = 'planning' | 'active' | 'review' | 'completed';

export type ProjectPriority = 'high' | 'medium' | 'normal';

export interface ProjectLog {
  id: string;
  author: string;
  content: string;
  timestamp: string;
}

export type ProjectTagColor =
  | 'blue'
  | 'indigo'
  | 'cyan'
  | 'emerald'
  | 'teal'
  | 'amber'
  | 'orange'
  | 'rose'
  | 'pink'
  | 'violet'
  | 'slate'
  | 'bronze';

export interface ProjectTag {
  id: string;
  label: string;
  color: ProjectTagColor;
}

export interface ProjectContact {
  name: string;
  role: string;
  email: string;
  phone: string;
}

export interface ProjectCompanyInfo {
  name: string;
  website: string;
  hotline: string;
  address: string;
}

export type ProjectTimelineEventType =
  | 'field_update'
  | 'tag_update'
  | 'stage_change'
  | 'note_added'
  | 'workflow_notice'
  | 'file_uploaded';

export interface ProjectTimelineEvent {
  id: string;
  dayGroup: '今天' | '昨天' | '更早';
  time: string;
  type: ProjectTimelineEventType;
  actor: string;
  action: string;
  detail: string;
  keywords?: string[];
}

export interface ProjectNote {
  id: string;
  author: string;
  category: '客户沟通' | '履约风险' | '财务确认' | '内部协同';
  content: string;
  createdAt: string;
  pinned?: boolean;
}

export interface ProjectActivityNotification {
  id: string;
  title: string;
  channel: '工作流自动通知' | '邮件协同' | '日程会议' | '系统预警';
  detail: string;
  scheduledAt: string;
  status: 'pending' | 'done';
}

export interface ProjectStageHistoryItem {
  id: string;
  stage: ProjectStage;
  fromStage?: ProjectStage;
  durationLabel: string;
  budgetSnapshot: number;
  deadlineSnapshot: string;
  operator: string;
  changedAt: string;
}

export interface ProjectAttachment {
  id: string;
  name: string;
  fileType: 'PDF' | 'XLSX' | 'DOCX' | 'PNG';
  sizeLabel: string;
  category: '合同协议' | '锁库清单' | '验收单据' | '对账凭证';
  uploader: string;
  uploadedAt: string;
}

export interface MerchantProject {
  id: string;
  code: string;
  name: string;
  merchantName: string;
  category: string;
  owner: string;
  ownerInitials: string;
  ownerTone: 'navy' | 'cobalt' | 'slate' | 'steel';
  stage: ProjectStage;
  priority: ProjectPriority;
  progress: number;
  completedTasks: number;
  totalTasks: number;
  budget: number;
  spent: number;
  deadline: string;
  updatedAt: string;
  summary: string;
  logs: ProjectLog[];
  contact?: ProjectContact;
  company?: ProjectCompanyInfo;
  tags?: ProjectTag[];
  timeline?: ProjectTimelineEvent[];
  notes?: ProjectNote[];
  notifications?: ProjectActivityNotification[];
  stageHistory?: ProjectStageHistoryItem[];
  files?: ProjectAttachment[];
}

export type OrderStatus = 'pending_shipment' | 'in_transit' | 'pending_settlement' | 'settled' | 'refunded';

export interface MerchantOrder {
  id: string;
  orderNo: string;
  merchantName: string;
  storeRegion: string;
  projectCode: string;
  channel: '直营旗舰' | 'B2B分销' | '政企集采' | '区域代理';
  skuCount: number;
  amount: number;
  marginRate: number;
  status: OrderStatus;
  createdAt: string;
  settlementDate: string;
  contactName: string;
}

export interface TodoItem {
  id: string;
  title: string;
  dueLabel: string;
  status: 'due_soon' | 'done' | 'overdue' | 'scheduled';
  completed: boolean;
  linkedProjectCode?: string;
}

export interface RevenueSeriesPoint {
  label: string;
  gmv: number;
  netProfit: number;
  target: number;
  orders: number;
}

export interface ChannelBreakdownItem {
  id: string;
  name: string;
  amount: number;
  share: number;
  growth: number;
  color: string;
}

export interface FulfillmentMetricPoint {
  label: string;
  onTimeRate: number;
  avgHours: number;
  volume: number;
}

export interface StoreRankingItem {
  id: string;
  name: string;
  region: string;
  initials: string;
  tone: 'navy' | 'cobalt' | 'slate' | 'steel';
  gmv: number;
  orderCount: number;
  growth: number;
}

export interface MilestoneEvent {
  id: string;
  title: string;
  date: string;
  projectCode: string;
  type: 'delivery' | 'audit' | 'settlement';
}

export interface ActivityFeedItem {
  id: string;
  actor: string;
  action: string;
  target: string;
  timeAgo: string;
}

export interface SettlementRecord {
  id: string;
  batchNo: string;
  merchantName: string;
  period: string;
  orderCount: number;
  grossAmount: number;
  platformFee: number;
  netPayable: number;
  status: 'ready' | 'processing' | 'paid';
  updatedAt: string;
}

export interface MerchantSettings {
  organizationName: string;
  operatorName: string;
  operatorRole: string;
  contactEmail: string;
  settlementCycle: 'T+1' | 'T+3' | 'T+7' | '月结';
  autoExportCsv: boolean;
  riskAlertThreshold: number;
  compactTableMode: boolean;
}

export interface AppState {
  projects: MerchantProject[];
  orders: MerchantOrder[];
  todos: TodoItem[];
  settlements: SettlementRecord[];
  activities: ActivityFeedItem[];
  settings: MerchantSettings;
}

export interface NewProjectInput {
  name: string;
  merchantName: string;
  category: string;
  owner: string;
  budget: string;
  deadline: string;
  priority: ProjectPriority;
  summary: string;
}

export interface ProjectValidationResult {
  valid: boolean;
  errors: Partial<Record<keyof NewProjectInput, string>>;
}
