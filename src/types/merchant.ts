export type ActiveView = 'overview' | 'projects' | 'orders' | 'finance' | 'settings';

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
