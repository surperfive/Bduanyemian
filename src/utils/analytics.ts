import {
  CHANNEL_BREAKDOWN_BY_RANGE,
  FULFILLMENT_METRICS,
  REVENUE_SERIES_BY_RANGE,
} from '../data/seedData';
import type {
  MerchantOrder,
  MerchantProject,
  NewProjectInput,
  OrderStatus,
  OverviewSubTab,
  ProjectStage,
  ProjectValidationResult,
  SettlementRecord,
  TimeRange,
} from '../types/merchant';

export interface OverviewKpiItem {
  id: string;
  label: string;
  value: string;
  delta: string;
  deltaPositive: boolean;
  footnote: string;
}

export function formatCurrency(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `¥${Math.round(safe).toLocaleString('zh-CN')}`;
}

export function formatCompactCurrency(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  if (Math.abs(safe) >= 100000000) {
    return `¥${(safe / 100000000).toFixed(2)}亿`;
  }
  if (Math.abs(safe) >= 10000) {
    return `¥${(safe / 10000).toFixed(1)}万`;
  }
  return `¥${Math.round(safe).toLocaleString('zh-CN')}`;
}

export function getStageLabel(stage: ProjectStage): string {
  switch (stage) {
    case 'planning':
      return '筹备中';
    case 'active':
      return '进行中';
    case 'review':
      return '待验收';
    case 'completed':
      return '已归档';
  }
}

export function getOrderStatusLabel(status: OrderStatus): string {
  switch (status) {
    case 'pending_shipment':
      return '待发货';
    case 'in_transit':
      return '履约中';
    case 'pending_settlement':
      return '待结算';
    case 'settled':
      return '已结算';
    case 'refunded':
      return '已退款';
  }
}

export function computeOverviewKpis(
  projects: MerchantProject[],
  orders: MerchantOrder[],
  range: TimeRange,
  subTab: OverviewSubTab,
): OverviewKpiItem[] {
  const series = REVENUE_SERIES_BY_RANGE[range];
  const totalGmv = series.reduce((acc, item) => acc + item.gmv, 0);
  const totalProfit = series.reduce((acc, item) => acc + item.netProfit, 0);
  const totalOrders = series.reduce((acc, item) => acc + item.orders, 0);
  const marginPct = totalGmv > 0 ? (totalProfit / totalGmv) * 100 : 0;

  const activeProjectsCount = projects.filter((p) => p.stage !== 'completed').length;
  const avgProgress =
    projects.length > 0
      ? Math.round(projects.reduce((acc, p) => acc + p.progress, 0) / projects.length)
      : 0;

  const pendingSettlementAmount = orders
    .filter((o) => o.status === 'pending_settlement')
    .reduce((acc, o) => acc + o.amount, 0);

  if (subTab === 'channels') {
    const channels = CHANNEL_BREAKDOWN_BY_RANGE[range];
    const topChannel = channels[0];
    const fastestChannel = [...channels].sort((a, b) => b.growth - a.growth)[0];
    const avgOrderVal = totalOrders > 0 ? totalGmv / totalOrders : 0;

    return [
      {
        id: 'channel-top',
        label: '主力渠道成交额',
        value: formatCompactCurrency(topChannel.amount),
        delta: `+${topChannel.growth.toFixed(1)}%`,
        deltaPositive: topChannel.growth >= 0,
        footnote: `${topChannel.name} · 占比 ${topChannel.share}%`,
      },
      {
        id: 'channel-fastest',
        label: '高增速渠道表现',
        value: `+${fastestChannel.growth.toFixed(1)}%`,
        delta: `${fastestChannel.share}% 占比`,
        deltaPositive: true,
        footnote: fastestChannel.name,
      },
      {
        id: 'channel-aov',
        label: 'B端平均客单价',
        value: formatCurrency(avgOrderVal),
        delta: '+6.4%',
        deltaPositive: true,
        footnote: `累计 ${totalOrders.toLocaleString('zh-CN')} 笔订单`,
      },
      {
        id: 'channel-pending',
        label: '渠道待核销余额',
        value: formatCompactCurrency(pendingSettlementAmount),
        delta: `${orders.filter((o) => o.status === 'pending_settlement').length} 笔待办`,
        deltaPositive: pendingSettlementAmount < 600000,
        footnote: '按 T+3 自动对账规则',
      },
    ];
  }

  if (subTab === 'fulfillment') {
    const avgOnTime =
      FULFILLMENT_METRICS.reduce((acc, item) => acc + item.onTimeRate, 0) /
      FULFILLMENT_METRICS.length;
    const avgHours =
      FULFILLMENT_METRICS.reduce((acc, item) => acc + item.avgHours, 0) /
      FULFILLMENT_METRICS.length;
    const totalShipments = FULFILLMENT_METRICS.reduce((acc, item) => acc + item.volume, 0);

    return [
      {
        id: 'sla-rate',
        label: '全网履约准时率',
        value: `${avgOnTime.toFixed(1)}%`,
        delta: '+0.7%',
        deltaPositive: true,
        footnote: '5 大区域中心仓加权均值',
      },
      {
        id: 'sla-hours',
        label: '平均出库交付时效',
        value: `${avgHours.toFixed(1)} 小时`,
        delta: '-1.4h',
        deltaPositive: true,
        footnote: '较上周期提速 7.8%',
      },
      {
        id: 'sla-volume',
        label: '本周期交付批次数',
        value: totalShipments.toLocaleString('zh-CN'),
        delta: '+11.3%',
        deltaPositive: true,
        footnote: '华东与华南仓占比 51%',
      },
      {
        id: 'sla-projects',
        label: '项目综合推进进度',
        value: `${avgProgress}%`,
        delta: `${activeProjectsCount} 项进行中`,
        deltaPositive: true,
        footnote: `共管理 ${projects.length} 个 B端项目`,
      },
    ];
  }

  const rangeLabelMap: Record<TimeRange, string> = {
    week: '本周累计',
    month: '全年 12 月汇总',
    quarter: '四季度汇总',
    year: '近五年累计',
  };

  return [
    {
      id: 'gmv',
      label: '周期成交总额 (GMV)',
      value: formatCompactCurrency(totalGmv),
      delta: '+14.2%',
      deltaPositive: true,
      footnote: rangeLabelMap[range],
    },
    {
      id: 'margin',
      label: '综合毛利率',
      value: `${marginPct.toFixed(1)}%`,
      delta: '+1.8%',
      deltaPositive: true,
      footnote: `净毛利 ${formatCompactCurrency(totalProfit)}`,
    },
    {
      id: 'active-projects',
      label: '推进中 B端项目',
      value: `${activeProjectsCount} / ${projects.length}`,
      delta: `均进度 ${avgProgress}%`,
      deltaPositive: true,
      footnote: `${projects.filter((p) => p.stage === 'review').length} 项待验收归档`,
    },
    {
      id: 'pending-settlement',
      label: '待结算商单金额',
      value: formatCompactCurrency(pendingSettlementAmount),
      delta: `${orders.filter((o) => o.status === 'pending_settlement').length} 笔待核销`,
      deltaPositive: pendingSettlementAmount === 0,
      footnote: '实时联动订单中心状态',
    },
  ];
}

export function filterProjects(
  projects: MerchantProject[],
  options: {
    query: string;
    stage: ProjectStage | 'all';
    sortBy: 'updated' | 'progress' | 'budget';
  },
): MerchantProject[] {
  const normalizedQuery = options.query.trim().toLowerCase();

  const filtered = projects.filter((project) => {
    if (options.stage !== 'all' && project.stage !== options.stage) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }
    return (
      project.name.toLowerCase().includes(normalizedQuery) ||
      project.merchantName.toLowerCase().includes(normalizedQuery) ||
      project.code.toLowerCase().includes(normalizedQuery) ||
      project.owner.toLowerCase().includes(normalizedQuery) ||
      project.category.toLowerCase().includes(normalizedQuery)
    );
  });

  return [...filtered].sort((a, b) => {
    if (options.sortBy === 'progress') {
      return b.progress - a.progress;
    }
    if (options.sortBy === 'budget') {
      return b.budget - a.budget;
    }
    return a.id.localeCompare(b.id);
  });
}

export function validateProjectInput(input: NewProjectInput): ProjectValidationResult {
  const errors: Partial<Record<keyof NewProjectInput, string>> = {};

  if (!input.name.trim() || input.name.trim().length < 2) {
    errors.name = '请输入至少 2 个字符的项目名称';
  }
  if (!input.merchantName.trim()) {
    errors.merchantName = '请输入关联商家或客户名称';
  }
  if (!input.owner.trim()) {
    errors.owner = '请填写项目负责人';
  }

  const parsedBudget = Number(input.budget);
  if (!input.budget.trim() || !Number.isFinite(parsedBudget) || parsedBudget <= 0) {
    errors.budget = '请输入大于 0 的项目预算金额';
  }

  if (!input.deadline.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(input.deadline.trim())) {
    errors.deadline = '请选择有效的目标交付日期';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function filterOrders(
  orders: MerchantOrder[],
  options: {
    query: string;
    status: OrderStatus | 'all';
  },
): MerchantOrder[] {
  const normalizedQuery = options.query.trim().toLowerCase();

  return orders.filter((order) => {
    if (options.status !== 'all' && order.status !== options.status) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }
    return (
      order.orderNo.toLowerCase().includes(normalizedQuery) ||
      order.merchantName.toLowerCase().includes(normalizedQuery) ||
      order.projectCode.toLowerCase().includes(normalizedQuery) ||
      order.storeRegion.toLowerCase().includes(normalizedQuery) ||
      order.contactName.toLowerCase().includes(normalizedQuery)
    );
  });
}

export function computeFinanceSummary(settlements: SettlementRecord[]) {
  const readyAmount = settlements
    .filter((s) => s.status === 'ready')
    .reduce((acc, s) => acc + s.netPayable, 0);
  const processingAmount = settlements
    .filter((s) => s.status === 'processing')
    .reduce((acc, s) => acc + s.netPayable, 0);
  const paidAmount = settlements
    .filter((s) => s.status === 'paid')
    .reduce((acc, s) => acc + s.netPayable, 0);
  const totalPlatformFee = settlements.reduce((acc, s) => acc + s.platformFee, 0);

  return {
    readyAmount,
    processingAmount,
    paidAmount,
    totalPlatformFee,
    readyCount: settlements.filter((s) => s.status === 'ready').length,
  };
}

export function buildOrdersCsv(orders: MerchantOrder[]): string {
  const headers = ['订单编号', '商家名称', '所属区域仓', '关联项目', '渠道类型', 'SKU数', '成交金额(元)', '毛利率(%)', '订单状态', '预计结算日'];
  const escapeCell = (val: string | number) => {
    const str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = orders.map((order) =>
    [
      order.orderNo,
      order.merchantName,
      order.storeRegion,
      order.projectCode,
      order.channel,
      order.skuCount,
      order.amount,
      order.marginRate,
      getOrderStatusLabel(order.status),
      order.settlementDate,
    ]
      .map(escapeCell)
      .join(','),
  );

  return [headers.join(','), ...rows].join('\n');
}

export function computeDonutSegments(
  items: { id: string; amount: number; color: string; name: string; share: number }[],
  radius: number,
) {
  const circumference = 2 * Math.PI * radius;
  const total = items.reduce((acc, item) => acc + item.amount, 0);
  let cumulativeOffset = 0;

  return items.map((item) => {
    const fraction = total > 0 ? item.amount / total : 0;
    const strokeLength = fraction * circumference;
    const dashOffset = -cumulativeOffset;
    cumulativeOffset += strokeLength;

    return {
      ...item,
      circumference,
      strokeLength,
      dashOffset,
    };
  });
}

export interface StageBoardSummary {
  count: number;
  totalBudget: number;
}

export function computeStageSummaries(
  projects: MerchantProject[],
): Record<ProjectStage, StageBoardSummary> {
  const result: Record<ProjectStage, StageBoardSummary> = {
    planning: { count: 0, totalBudget: 0 },
    active: { count: 0, totalBudget: 0 },
    review: { count: 0, totalBudget: 0 },
    completed: { count: 0, totalBudget: 0 },
  };

  for (const project of projects) {
    result[project.stage].count += 1;
    result[project.stage].totalBudget += project.budget;
  }

  return result;
}

export function computeStageMovePatch(
  project: MerchantProject,
  targetStage: ProjectStage,
): Pick<MerchantProject, 'stage' | 'progress' | 'completedTasks'> {
  if (targetStage === 'completed') {
    return {
      stage: 'completed',
      progress: 100,
      completedTasks: project.totalTasks,
    };
  }
  if (targetStage === 'review') {
    const progress = Math.max(project.progress, 85);
    return {
      stage: 'review',
      progress: Math.min(98, progress),
      completedTasks: Math.round((Math.min(98, progress) / 100) * project.totalTasks),
    };
  }
  if (targetStage === 'active') {
    const progress = project.stage === 'planning' ? Math.max(project.progress, 45) : Math.min(project.progress, 80);
    return {
      stage: 'active',
      progress,
      completedTasks: Math.round((progress / 100) * project.totalTasks),
    };
  }
  const planningProgress = Math.min(project.progress, 30);
  return {
    stage: 'planning',
    progress: planningProgress,
    completedTasks: Math.round((planningProgress / 100) * project.totalTasks),
  };
}

export interface PaginationResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  startIndex: number;
}

export function paginateItems<T>(
  items: T[],
  requestedPage: number,
  pageSize: number,
): PaginationResult<T> {
  const safeSize = Math.max(1, Math.floor(pageSize));
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safeSize));
  const page = Math.min(Math.max(1, Math.floor(requestedPage)), totalPages);
  const startIndex = (page - 1) * safeSize;
  return {
    items: items.slice(startIndex, startIndex + safeSize),
    page,
    pageSize: safeSize,
    totalItems,
    totalPages,
    startIndex,
  };
}

export interface MobileWorkbenchStats {
  pendingTodos: number;
  overdueTodos: number;
  activeProjects: number;
  reviewProjects: number;
  pendingApprovals: number;
  processingApprovals: number;
  avgProgress: number;
  pendingSettlementAmount: number;
}

export function computeMobileWorkbenchStats(
  projects: MerchantProject[],
  orders: MerchantOrder[],
  todos: { completed: boolean; status: string }[],
  settlements: SettlementRecord[],
): MobileWorkbenchStats {
  const pendingTodos = todos.filter((t) => !t.completed).length;
  const overdueTodos = todos.filter((t) => !t.completed && t.status === 'overdue').length;
  const activeProjects = projects.filter((p) => p.stage !== 'completed').length;
  const reviewProjects = projects.filter((p) => p.stage === 'review').length;
  const readySettlements = settlements.filter((s) => s.status === 'ready').length;
  const processingSettlements = settlements.filter((s) => s.status === 'processing').length;

  const avgProgress =
    projects.length > 0
      ? Math.round(projects.reduce((acc, p) => acc + p.progress, 0) / projects.length)
      : 0;

  const pendingSettlementAmount = orders
    .filter((o) => o.status === 'pending_settlement')
    .reduce((acc, o) => acc + o.amount, 0);

  return {
    pendingTodos,
    overdueTodos,
    activeProjects,
    reviewProjects,
    pendingApprovals: readySettlements + reviewProjects,
    processingApprovals: processingSettlements,
    avgProgress,
    pendingSettlementAmount,
  };
}


