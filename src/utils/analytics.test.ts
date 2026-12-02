import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_APP_STATE, CHANNEL_BREAKDOWN_BY_RANGE } from '../data/seedData';
import {
  buildOrdersCsv,
  computeDonutSegments,
  computeFinanceSummary,
  computeMobileWorkbenchStats,
  computeOverviewKpis,
  computeStageMovePatch,
  computeStageSummaries,
  filterOrders,
  filterProjects,
  formatCompactCurrency,
  formatCurrency,
  paginateItems,
  validateProjectInput,
} from './analytics';

test('currency formatting handles standard and compact Chinese units', () => {
  assert.equal(formatCurrency(2846520), '¥2,846,520');
  assert.equal(formatCompactCurrency(2846520), '¥284.7万');
  assert.equal(formatCompactCurrency(150000000), '¥1.50亿');
  assert.equal(formatCompactCurrency(8500), '¥8,500');
});

test('computeOverviewKpis adapts cleanly across sub-tabs and live order state', () => {
  const compKpis = computeOverviewKpis(
    INITIAL_APP_STATE.projects,
    INITIAL_APP_STATE.orders,
    'month',
    'comprehensive',
  );
  assert.equal(compKpis.length, 4);
  assert.equal(compKpis[2].value, '4 / 5');
  assert.equal(compKpis[3].value, '¥51.0万');

  const channelKpis = computeOverviewKpis(
    INITIAL_APP_STATE.projects,
    INITIAL_APP_STATE.orders,
    'quarter',
    'channels',
  );
  assert.equal(channelKpis[0].id, 'channel-top');
  assert.ok(channelKpis[0].value.startsWith('¥'));

  const slaKpis = computeOverviewKpis(
    INITIAL_APP_STATE.projects,
    INITIAL_APP_STATE.orders,
    'week',
    'fulfillment',
  );
  assert.equal(slaKpis[0].id, 'sla-rate');
  assert.ok(slaKpis[0].value.endsWith('%'));
});

test('filterProjects filters by stage, search query, and sorts by progress or budget', () => {
  const activeOnly = filterProjects(INITIAL_APP_STATE.projects, {
    query: '',
    stage: 'active',
    sortBy: 'progress',
  });
  assert.equal(activeOnly.length, 2);
  assert.ok(activeOnly[0].progress >= activeOnly[1].progress);

  const byKeyword = filterProjects(INITIAL_APP_STATE.projects, {
    query: '海川',
    stage: 'all',
    sortBy: 'budget',
  });
  assert.equal(byKeyword.length, 1);
  assert.equal(byKeyword[0].code, 'PRJ-2026-079');
});

test('validateProjectInput rejects empty or invalid inputs and accepts valid data', () => {
  const invalid = validateProjectInput({
    name: ' ',
    merchantName: '',
    category: '供应链履约',
    owner: '',
    budget: '-500',
    deadline: 'invalid-date',
    priority: 'high',
    summary: '',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.name);
  assert.ok(invalid.errors.merchantName);
  assert.ok(invalid.errors.owner);
  assert.ok(invalid.errors.budget);
  assert.ok(invalid.errors.deadline);

  const valid = validateProjectInput({
    name: '华南春季旗舰补货计划',
    merchantName: '星耀智造商贸集团',
    category: '供应链履约',
    owner: '林致远',
    budget: '450000',
    deadline: '2026-12-20',
    priority: 'high',
    summary: '华南仓春季备货项目',
  });
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.errors, {});
});

test('filterOrders and computeFinanceSummary accurately reflect order and settlement states', () => {
  const pendingOrders = filterOrders(INITIAL_APP_STATE.orders, {
    query: '',
    status: 'pending_settlement',
  });
  assert.equal(pendingOrders.length, 2);

  const finance = computeFinanceSummary(INITIAL_APP_STATE.settlements);
  assert.equal(finance.readyCount, 2);
  assert.equal(finance.readyAmount, 629944 + 508032);
  assert.equal(finance.paidAmount, 306642);
});

test('buildOrdersCsv outputs proper header and escaped rows', () => {
  const csv = buildOrdersCsv(INITIAL_APP_STATE.orders.slice(0, 2));
  const lines = csv.split('\n');
  assert.equal(lines.length, 3);
  assert.ok(lines[0].startsWith('订单编号,商家名称'));
  assert.ok(lines[1].includes('SO-20261129-0184'));
});

test('computeDonutSegments sums stroke lengths to full circumference', () => {
  const radius = 64;
  const segments = computeDonutSegments(CHANNEL_BREAKDOWN_BY_RANGE.month, radius);
  const totalStroke = segments.reduce((acc, seg) => acc + seg.strokeLength, 0);
  const expectedCircumference = 2 * Math.PI * radius;
  assert.ok(Math.abs(totalStroke - expectedCircumference) < 0.01);
});

test('computeStageSummaries aggregates counts and budgets per Kanban stage', () => {
  const summary = computeStageSummaries(INITIAL_APP_STATE.projects);
  assert.equal(summary.planning.count, 1);
  assert.equal(summary.planning.totalBudget, 310000);
  assert.equal(summary.active.count, 2);
  assert.equal(summary.active.totalBudget, 680000 + 420000);
  assert.equal(summary.review.count, 1);
  assert.equal(summary.completed.count, 1);
});

test('computeStageMovePatch updates stage progress and task counts consistently', () => {
  const planningProject = INITIAL_APP_STATE.projects.find((p) => p.stage === 'planning')!;
  const toCompleted = computeStageMovePatch(planningProject, 'completed');
  assert.equal(toCompleted.stage, 'completed');
  assert.equal(toCompleted.progress, 100);
  assert.equal(toCompleted.completedTasks, planningProject.totalTasks);

  const toActive = computeStageMovePatch(planningProject, 'active');
  assert.equal(toActive.stage, 'active');
  assert.ok(toActive.progress >= 45);
});

test('paginateItems slices rows accurately and clamps out-of-range pages', () => {
  const page1 = paginateItems(INITIAL_APP_STATE.orders, 1, 5);
  assert.equal(page1.items.length, 5);
  assert.equal(page1.totalPages, 2);
  assert.equal(page1.startIndex, 0);

  const page2 = paginateItems(INITIAL_APP_STATE.orders, 2, 5);
  assert.equal(page2.items.length, 2);
  assert.equal(page2.startIndex, 5);

  const clamped = paginateItems(INITIAL_APP_STATE.orders, 99, 5);
  assert.equal(clamped.page, 2);
  assert.equal(clamped.items.length, 2);
});

test('computeMobileWorkbenchStats derives live mobile counts from shared app state', () => {
  const stats = computeMobileWorkbenchStats(
    INITIAL_APP_STATE.projects,
    INITIAL_APP_STATE.orders,
    INITIAL_APP_STATE.todos,
    INITIAL_APP_STATE.settlements,
  );
  assert.equal(stats.pendingTodos, 3);
  assert.equal(stats.overdueTodos, 1);
  assert.equal(stats.activeProjects, 4);
  assert.equal(stats.reviewProjects, 1);
  assert.equal(stats.pendingApprovals, 3);
  assert.equal(stats.processingApprovals, 1);
  assert.equal(stats.avgProgress, 72);
  assert.equal(stats.pendingSettlementAmount, 510400);
});


