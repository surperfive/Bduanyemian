/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { EASE_OUT_EXPO } from './components/motionConfig';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { CreateProjectModal } from './components/modals/CreateProjectModal';
import { OrderDetailDrawer } from './components/modals/OrderDetailDrawer';
import { FinanceView } from './components/views/FinanceView';
import { MobileAppView } from './components/views/MobileAppView';
import { OrdersView } from './components/views/OrdersView';
import { OverviewView } from './components/views/OverviewView';
import { ProjectDetailView } from './components/views/ProjectDetailView';
import { ProjectsView } from './components/views/ProjectsView';
import { SettingsView } from './components/views/SettingsView';
import type {
  ActiveView,
  AppState,
  MerchantProject,
  MerchantSettings,
  NewProjectInput,
  OrderStatus,
  ProjectActivityNotification,
  ProjectAttachment,
  ProjectNote,
  ProjectStage,
  ProjectTagColor,
  TimeRange,
} from './types/merchant';
import {
  buildOrdersCsv,
  getStageLabel,
} from './utils/analytics';
import {
  buildAttachmentAdditionPatch,
  buildNoteAdditionPatch,
  buildStageTransitionPatch,
  buildTagAdditionPatch,
  getCurrentChineseTimeLabel,
  hydrateProjectWithDefaults,
} from './utils/projectDetail';
import { loadAppState, resetAppState, saveAppState } from './utils/storage';

const NEXT_STAGE: Record<ProjectStage, ProjectStage> = {
  planning: 'active',
  active: 'review',
  review: 'completed',
  completed: 'completed',
};

export default function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [activeView, setActiveView] = useState<ActiveView>('overview');
  const [timeRange, setTimeRange] = useState<TimeRange>('month');
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    saveAppState(state);
  }, [state]);

  const showFeedback = (message: string) => {
    setToastMessage(message);
    window.setTimeout(() => {
      setToastMessage((current) => (current === message ? null : current));
    }, 2800);
  };

  const selectedProject =
    state.projects.find((p) => p.id === selectedProjectId) ?? null;
  const selectedOrder =
    state.orders.find((o) => o.id === selectedOrderId) ?? null;

  const activeProjectCount = state.projects.filter((p) => p.stage !== 'completed').length;
  const pendingOrderCount = state.orders.filter(
    (o) => o.status === 'pending_settlement' || o.status === 'pending_shipment',
  ).length;
  const readySettlementCount = state.settlements.filter((s) => s.status === 'ready').length;

  const handleCreateProject = (input: NewProjectInput) => {
    const nextNumber = 84 + state.projects.length;
    const tones: MerchantProject['ownerTone'][] = ['navy', 'cobalt', 'steel', 'slate'];
    const newProject = hydrateProjectWithDefaults({
      id: `prj-${Date.now()}`,
      code: `PRJ-2026-0${nextNumber}`,
      name: input.name,
      merchantName: input.merchantName,
      category: input.category,
      owner: input.owner,
      ownerInitials: input.owner.slice(0, 1),
      ownerTone: tones[state.projects.length % tones.length],
      stage: 'planning',
      priority: input.priority,
      progress: 12,
      completedTasks: 3,
      totalTasks: 25,
      budget: Number(input.budget),
      spent: 0,
      deadline: input.deadline,
      updatedAt: '刚刚',
      summary: input.summary || '新建 B端协同项目，等待完成首批任务拆解与商家确认。',
      logs: [
        {
          id: `log-${Date.now()}`,
          author: state.settings.operatorName,
          content: `发起项目并指派负责人：${input.owner}。`,
          timestamp: '刚刚',
        },
      ],
    });

    setState((prev) => ({
      ...prev,
      projects: [newProject, ...prev.projects],
      activities: [
        {
          id: `act-${Date.now()}`,
          actor: prev.settings.operatorName,
          action: '新建了 B端协同项目',
          target: newProject.name,
          timeAgo: '刚刚',
        },
        ...prev.activities,
      ],
    }));
    showFeedback(`已创建项目「${newProject.name}」`);
  };

  const handleUpdateProject = (
    projectId: string,
    updates: Partial<
      Pick<
        MerchantProject,
        'name' | 'owner' | 'budget' | 'deadline' | 'summary' | 'stage' | 'progress' | 'completedTasks'
      >
    >,
  ) => {
    const timeLabel = getCurrentChineseTimeLabel();
    const changedKeys = Object.keys(updates).filter(
      (k) => k !== 'completedTasks' && k !== 'stage',
    );
    const shouldLogTimeline =
      updates.name !== undefined ||
      updates.budget !== undefined ||
      updates.deadline !== undefined ||
      updates.summary !== undefined ||
      updates.owner !== undefined;

    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => {
        if (p.id !== projectId) return p;
        const hydrated = hydrateProjectWithDefaults(p);
        const ownerInitials = updates.owner ? updates.owner.slice(0, 1) : hydrated.ownerInitials;
        const nextTimeline = shouldLogTimeline
          ? [
              {
                id: `tl-upd-${Date.now()}`,
                dayGroup: '今天' as const,
                time: timeLabel,
                type: 'field_update' as const,
                actor: prev.settings.operatorName,
                action: `${Math.max(1, changedKeys.length)} 字段被 ${prev.settings.operatorName} 更新`,
                detail: updates.name ? `项目档案已更新：${updates.name}` : '已更新项目交付参数与预算信息',
                keywords: ['#基础档案', '#预算交付'],
              },
              ...(hydrated.timeline ?? []),
            ]
          : hydrated.timeline;

        return {
          ...hydrated,
          ...updates,
          ownerInitials,
          updatedAt: '刚刚',
          timeline: nextTimeline,
        };
      }),
    }));
  };

  const handleAdvanceProjectStage = (projectId: string) => {
    const target = state.projects.find((p) => p.id === projectId);
    if (!target) return;
    const nextStage = NEXT_STAGE[target.stage];
    if (nextStage === target.stage) return;
    handleMoveProjectStage(projectId, nextStage);
  };

  const handleMoveProjectStage = (projectId: string, targetStage: ProjectStage) => {
    const target = state.projects.find((p) => p.id === projectId);
    if (!target || target.stage === targetStage) return;

    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => {
        if (p.id !== projectId) return p;
        const hydrated = hydrateProjectWithDefaults(p);
        const patch = buildStageTransitionPatch(
          hydrated,
          targetStage,
          prev.settings.operatorName,
        );
        return { ...hydrated, ...patch };
      }),
      activities: [
        {
          id: `act-${Date.now()}`,
          actor: prev.settings.operatorName,
          action: `调整项目阶段至「${getStageLabel(targetStage)}」`,
          target: target.name,
          timeAgo: '刚刚',
        },
        ...prev.activities,
      ],
    }));
    showFeedback(`已将「${target.name}」切换至${getStageLabel(targetStage)}`);
  };

  const handleElevateProjectPriority = (projectId: string) => {
    const target = state.projects.find((p) => p.id === projectId);
    if (!target) return;

    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === projectId ? { ...p, priority: 'high', updatedAt: '刚刚' } : p,
      ),
      activities: [
        {
          id: `act-${Date.now()}`,
          actor: prev.settings.operatorName,
          action: '标记项目为高优督办',
          target: target.name,
          timeAgo: '刚刚',
        },
        ...prev.activities,
      ],
    }));
    showFeedback(`已将「${target.name}」设为高优督办`);
  };

  const handleBatchAdvanceProjects = (projectIds: string[]) => {
    const idSet = new Set(projectIds);
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => {
        if (!idSet.has(p.id) || p.stage === 'completed') return p;
        const hydrated = hydrateProjectWithDefaults(p);
        const nextStage = NEXT_STAGE[hydrated.stage];
        const patch = buildStageTransitionPatch(
          hydrated,
          nextStage,
          prev.settings.operatorName,
        );
        return { ...hydrated, ...patch };
      }),
      activities: [
        {
          id: `act-${Date.now()}`,
          actor: prev.settings.operatorName,
          action: `批量推进了 ${projectIds.length} 个 B端项目阶段`,
          target: 'B端项目整理工作台',
          timeAgo: '刚刚',
        },
        ...prev.activities,
      ],
    }));
    showFeedback(`已批量推进 ${projectIds.length} 个项目至下一阶段`);
  };

  const handleDeleteProject = (projectId: string) => {
    const target = state.projects.find((p) => p.id === projectId);
    if (!target) return;
    setState((prev) => ({
      ...prev,
      projects: prev.projects.filter((p) => p.id !== projectId),
      activities: [
        {
          id: `act-${Date.now()}`,
          actor: prev.settings.operatorName,
          action: '删除了 B端项目档案',
          target: target.name,
          timeAgo: '刚刚',
        },
        ...prev.activities,
      ],
    }));
    setSelectedProjectId(null);
    showFeedback(`已删除项目「${target.name}」`);
  };

  const handleAddProjectTag = (
    projectId: string,
    label: string,
    color: ProjectTagColor,
  ): string | null => {
    const target = state.projects.find((p) => p.id === projectId);
    if (!target) return '项目不存在';
    const hydrated = hydrateProjectWithDefaults(target);
    const res = buildTagAdditionPatch(hydrated, label, color, state.settings.operatorName);
    if (res.error || !res.tag) {
      return res.error ?? '添加标签失败';
    }
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === projectId
          ? {
              ...hydrateProjectWithDefaults(p),
              tags: res.tags,
              timeline: res.timeline,
              updatedAt: '刚刚',
            }
          : p,
      ),
    }));
    showFeedback(`已添加标签「${res.tag.label}」`);
    return null;
  };

  const handleRemoveProjectTag = (projectId: string, tagId: string) => {
    const timeLabel = getCurrentChineseTimeLabel();
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => {
        if (p.id !== projectId) return p;
        const hydrated = hydrateProjectWithDefaults(p);
        const removed = (hydrated.tags ?? []).find((t) => t.id === tagId);
        return {
          ...hydrated,
          tags: (hydrated.tags ?? []).filter((t) => t.id !== tagId),
          timeline: removed
            ? [
                {
                  id: `tl-rmtag-${Date.now()}`,
                  dayGroup: '今天' as const,
                  time: timeLabel,
                  type: 'tag_update' as const,
                  actor: prev.settings.operatorName,
                  action: `标签被 ${prev.settings.operatorName} 移除`,
                  detail: removed.label,
                  keywords: ['#标签清理'],
                },
                ...(hydrated.timeline ?? []),
              ]
            : hydrated.timeline,
          updatedAt: '刚刚',
        };
      }),
    }));
    showFeedback('已移除项目标签');
  };

  const handleAddProjectNote = (
    projectId: string,
    content: string,
    category: ProjectNote['category'],
    pinned: boolean,
  ) => {
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => {
        if (p.id !== projectId) return p;
        const hydrated = hydrateProjectWithDefaults(p);
        const res = buildNoteAdditionPatch(
          hydrated,
          content,
          category,
          prev.settings.operatorName,
          pinned,
        );
        if (!res.note) return p;
        return {
          ...hydrated,
          notes: res.notes,
          timeline: res.timeline,
          logs: [
            {
              id: `log-${Date.now()}`,
              author: prev.settings.operatorName,
              content: content.trim(),
              timestamp: '刚刚',
            },
            ...hydrated.logs,
          ],
          updatedAt: '刚刚',
        };
      }),
    }));
    showFeedback('已发布项目备注并同步时间轴');
  };

  const handleTogglePinNote = (projectId: string, noteId: string) => {
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => {
        if (p.id !== projectId) return p;
        const hydrated = hydrateProjectWithDefaults(p);
        return {
          ...hydrated,
          notes: (hydrated.notes ?? []).map((n) =>
            n.id === noteId ? { ...n, pinned: !n.pinned } : n,
          ),
        };
      }),
    }));
  };

  const handleDeleteNote = (projectId: string, noteId: string) => {
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => {
        if (p.id !== projectId) return p;
        const hydrated = hydrateProjectWithDefaults(p);
        return {
          ...hydrated,
          notes: (hydrated.notes ?? []).filter((n) => n.id !== noteId),
        };
      }),
    }));
    showFeedback('已删除项目备注');
  };

  const handleAddProjectNotification = (
    projectId: string,
    title: string,
    channel: ProjectActivityNotification['channel'],
    detail: string,
    scheduledAt: string,
  ) => {
    const timeLabel = getCurrentChineseTimeLabel();
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => {
        if (p.id !== projectId) return p;
        const hydrated = hydrateProjectWithDefaults(p);
        const newItem: ProjectActivityNotification = {
          id: `noti-${Date.now()}`,
          title,
          channel,
          detail,
          scheduledAt,
          status: 'pending',
        };
        return {
          ...hydrated,
          notifications: [newItem, ...(hydrated.notifications ?? [])],
          timeline: [
            {
              id: `tl-noti-${Date.now()}`,
              dayGroup: '今天' as const,
              time: timeLabel,
              type: 'workflow_notice' as const,
              actor: prev.settings.operatorName,
              action: `新增了${channel}`,
              detail: `${title}（${scheduledAt}）`,
              keywords: ['#通知及活动'],
            },
            ...(hydrated.timeline ?? []),
          ],
          updatedAt: '刚刚',
        };
      }),
    }));
    showFeedback('已创建项目协同活动');
  };

  const handleToggleProjectNotification = (projectId: string, notificationId: string) => {
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => {
        if (p.id !== projectId) return p;
        const hydrated = hydrateProjectWithDefaults(p);
        return {
          ...hydrated,
          notifications: (hydrated.notifications ?? []).map((item) =>
            item.id === notificationId
              ? { ...item, status: item.status === 'done' ? 'pending' : 'done' }
              : item,
          ),
        };
      }),
    }));
  };

  const handleAddProjectAttachment = (
    projectId: string,
    name: string,
    category: ProjectAttachment['category'],
    fileType: ProjectAttachment['fileType'],
  ) => {
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => {
        if (p.id !== projectId) return p;
        const hydrated = hydrateProjectWithDefaults(p);
        const res = buildAttachmentAdditionPatch(
          hydrated,
          name,
          category,
          fileType,
          prev.settings.operatorName,
        );
        if (!res.file) return p;
        return {
          ...hydrated,
          files: res.files,
          timeline: res.timeline,
          updatedAt: '刚刚',
        };
      }),
    }));
    showFeedback('已上传并归档项目文件');
  };

  const handleToggleTodo = (todoId: string) => {
    setState((prev) => ({
      ...prev,
      todos: prev.todos.map((item) =>
        item.id === todoId
          ? {
              ...item,
              completed: !item.completed,
              status: !item.completed ? 'done' : 'scheduled',
            }
          : item,
      ),
    }));
  };

  const handleAddTodo = (title: string) => {
    setState((prev) => ({
      ...prev,
      todos: [
        {
          id: `td-${Date.now()}`,
          title,
          dueLabel: '今日新增待办',
          status: 'due_soon',
          completed: false,
        },
        ...prev.todos,
      ],
    }));
    showFeedback('已添加运营待办');
  };

  const handleDeleteTodo = (todoId: string) => {
    setState((prev) => ({
      ...prev,
      todos: prev.todos.filter((item) => item.id !== todoId),
    }));
  };

  const handleBatchSettleOrders = (orderIds: string[]) => {
    const idSet = new Set(orderIds);
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((order) =>
        idSet.has(order.id) ? { ...order, status: 'settled' } : order,
      ),
      activities: [
        {
          id: `act-${Date.now()}`,
          actor: prev.settings.operatorName,
          action: `批量确认结算 ${orderIds.length} 笔商单`,
          target: '商家与订单核销中心',
          timeAgo: '刚刚',
        },
        ...prev.activities,
      ],
    }));
    showFeedback(`已完成 ${orderIds.length} 笔商家订单核销结算`);
  };

  const handleUpdateOrderStatus = (orderId: string, nextStatus: OrderStatus) => {
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((order) =>
        order.id === orderId ? { ...order, status: nextStatus } : order,
      ),
    }));
    showFeedback('订单履约状态已更新');
  };

  const handleExecuteSettlement = (settlementId: string) => {
    const target = state.settlements.find((s) => s.id === settlementId);
    if (!target) return;
    const nextStatus = target.status === 'ready' ? 'processing' : 'paid';

    setState((prev) => ({
      ...prev,
      settlements: prev.settlements.map((s) =>
        s.id === settlementId ? { ...s, status: nextStatus, updatedAt: '刚刚' } : s,
      ),
      activities: [
        {
          id: `act-${Date.now()}`,
          actor: prev.settings.operatorName,
          action: nextStatus === 'processing' ? '发起了公户清分打款' : '核销确认结算到账',
          target: `${target.batchNo} · ${target.merchantName}`,
          timeAgo: '刚刚',
        },
        ...prev.activities,
      ],
    }));
    showFeedback(
      nextStatus === 'processing'
        ? `批次 ${target.batchNo} 已发起银行划拨`
        : `批次 ${target.batchNo} 已完成核销到账`,
    );
  };

  const handleExportCsv = () => {
    const csvContent = `\uFEFF${buildOrdersCsv(state.orders)}`;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `蓝鲸商枢-商家订单明细-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showFeedback('已导出商家订单明细 CSV 文件');
  };

  const handleSaveSettings = (nextSettings: MerchantSettings) => {
    setState((prev) => ({
      ...prev,
      settings: nextSettings,
    }));
    showFeedback('组织与系统配置已更新');
  };

  const handleResetDemoData = () => {
    const fresh = resetAppState();
    setState(fresh);
    setSelectedProjectId(null);
    setSelectedOrderId(null);
    setSearchQuery('');
    showFeedback('已恢复初始演示数据');
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-screen w-full text-slate-900">
        <Sidebar
          activeView={selectedProject ? 'projects' : activeView}
          onSelectView={(nextView) => {
            setSelectedProjectId(null);
            setActiveView(nextView);
          }}
          activeProjectCount={activeProjectCount}
          pendingOrderCount={pendingOrderCount}
          readySettlementCount={readySettlementCount}
          operatorName={state.settings.operatorName}
          operatorRole={state.settings.operatorRole}
          organizationName={state.settings.organizationName}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
          onOpenCreateProject={() => setCreateModalOpen(true)}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <TopBar
            activeView={activeView}
            isProjectDetail={Boolean(selectedProject)}
            operatorName={state.settings.operatorName}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
            onPrimaryAction={() => setCreateModalOpen(true)}
            onExportCsv={handleExportCsv}
            onOpenSettings={() => {
              setSelectedProjectId(null);
              setActiveView('settings');
            }}
          />

          <main className="mx-auto w-full max-w-[1440px] flex-1 px-5 py-6 sm:px-8 lg:px-9">
            <motion.div
              key={selectedProject ? `detail-${selectedProject.id}` : activeView}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
            >
              {selectedProject ? (
                <ProjectDetailView
                  project={selectedProject}
                  linkedOrders={state.orders.filter((o) => o.projectCode === selectedProject.code)}
                  operatorName={state.settings.operatorName}
                  onBack={() => setSelectedProjectId(null)}
                  onChangeStage={handleMoveProjectStage}
                  onUpdateProject={handleUpdateProject}
                  onDeleteProject={handleDeleteProject}
                  onAddTag={handleAddProjectTag}
                  onRemoveTag={handleRemoveProjectTag}
                  onAddNote={handleAddProjectNote}
                  onTogglePinNote={handleTogglePinNote}
                  onDeleteNote={handleDeleteNote}
                  onAddNotification={handleAddProjectNotification}
                  onToggleNotification={handleToggleProjectNotification}
                  onAddAttachment={handleAddProjectAttachment}
                  onSelectOrder={(order) => setSelectedOrderId(order.id)}
                  onNotify={showFeedback}
                />
              ) : (
                <>
                  {activeView === 'overview' && (
                    <OverviewView
                      projects={state.projects}
                      orders={state.orders}
                      todos={state.todos}
                      activities={state.activities}
                      timeRange={timeRange}
                      onTimeRangeChange={setTimeRange}
                      searchQuery={searchQuery}
                      onSelectProject={(project) => setSelectedProjectId(project.id)}
                      onOpenCreateProject={() => setCreateModalOpen(true)}
                      onNavigateView={setActiveView}
                      onToggleTodo={handleToggleTodo}
                      onAddTodo={handleAddTodo}
                      onDeleteTodo={handleDeleteTodo}
                    />
                  )}

                  {activeView === 'projects' && (
                    <ProjectsView
                      projects={state.projects}
                      searchQuery={searchQuery}
                      onClearSearch={() => setSearchQuery('')}
                      onSelectProject={(project) => setSelectedProjectId(project.id)}
                      onOpenCreateProject={() => setCreateModalOpen(true)}
                      onAdvanceStage={handleAdvanceProjectStage}
                      onMoveStage={handleMoveProjectStage}
                      onElevatePriority={handleElevateProjectPriority}
                      onBatchAdvance={handleBatchAdvanceProjects}
                    />
                  )}

                  {activeView === 'orders' && (
                    <OrdersView
                      orders={state.orders}
                      searchQuery={searchQuery}
                      onClearSearch={() => setSearchQuery('')}
                      onSelectOrder={(order) => setSelectedOrderId(order.id)}
                      onBatchSettle={handleBatchSettleOrders}
                    />
                  )}

                  {activeView === 'finance' && (
                    <FinanceView
                      settlements={state.settlements}
                      searchQuery={searchQuery}
                      onExecuteSettlement={handleExecuteSettlement}
                    />
                  )}

                  {activeView === 'mobile' && (
                    <MobileAppView
                      projects={state.projects}
                      orders={state.orders}
                      todos={state.todos}
                      settlements={state.settlements}
                      settings={state.settings}
                      onToggleTodo={handleToggleTodo}
                      onAddTodo={handleAddTodo}
                      onExecuteSettlement={handleExecuteSettlement}
                      onAdvanceProjectStage={handleAdvanceProjectStage}
                      onSelectProject={(project) => setSelectedProjectId(project.id)}
                      onOpenCreateProject={() => setCreateModalOpen(true)}
                      onNavigateDesktop={setActiveView}
                      onExportCsv={handleExportCsv}
                    />
                  )}

                  {activeView === 'settings' && (
                    <SettingsView
                      settings={state.settings}
                      onSaveSettings={handleSaveSettings}
                      onResetDemoData={handleResetDemoData}
                    />
                  )}
                </>
              )}
            </motion.div>
          </main>
        </div>

        {/* Modals & Drawers */}
        <CreateProjectModal
          open={createModalOpen}
          onClose={() => setCreateModalOpen(false)}
          onCreate={handleCreateProject}
        />

        <OrderDetailDrawer
          order={selectedOrder}
          onClose={() => setSelectedOrderId(null)}
          onUpdateOrderStatus={handleUpdateOrderStatus}
        />

        {/* Crisp gliding feedback toast */}
        <AnimatePresence>
          {toastMessage && (
            <motion.div
              key={toastMessage}
              role="status"
              aria-live="polite"
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
              className="fixed bottom-6 right-6 z-50 rounded-xl bg-[#0F2447] px-4 py-2.5 text-xs font-medium text-white shadow-lg"
            >
              {toastMessage}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
