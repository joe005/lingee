import '../../collab/repository-config.js';   /* 保留以维持模块求值顺序 */
import { buildTaskRepos, lockedDocumentHandoff } from '../../collab/repository-config.js';
import { toast } from '../../../core/toast.js';
import {
  isCodeArtifact, stageCardDelivery,
} from '../file-service-handoff.js';
import { wsPathNames } from '../../../core/workspace-tree.js';
import { DELETE_ICON } from '../../../core/delete-icon.js';
import { setNavActive, showView } from '../../../core/view.js';
import { setChannel } from '../../sidebar.js';
import { createDeliveryActivity } from '../../collab/delivery-activity.js';
import { EX, EXPERTS, xav } from '../../expert/data.js';
import { taskExecutorTeam } from '../../expert/task-team.js';
import { mountFreeFlow } from './free-flow.js';
import { tkUpdateTask, TK_PRIORITIES, TK_STATUSES, tkCanViewTask, tkCurrentUserId, tkGetPerson, tkGetStatusName, tkGetStatusObj, tkGetTaskArtifacts, tkGetTasks, tkPeopleInProject, tkProjectById, tkProjectsForCurrentUser } from '../data.js';
import { taskListKind } from '../list-kind.js';
import { taskTypeLabel } from '../list-template.js';
import { getDemoPreRun, getDemoStageRun } from '../run-feedback.js';
import { taskExecutionStages, taskStageAgentName } from '../task-execution.js';
import { tkGetMySessions, tkTaskSessionTitle } from '../task-sessions.js';
import { downloadTaskAttachment, taskAttachmentRows } from '../task-attachments.js';
import { closeDocPreview, openDocPreview, closeTaskLabelPicker, propPicker, renderDocPreviewPanel, renderTaskArtifact, renderTaskLabelTrigger, syncDrawerClickaway } from './detail-panel.js';
import { closeMentionPanel } from './mention.js';
import { pageState } from './page-state.js';
import { drawerCanView, els, renderTaskStartAction, state, subtaskSectionExpanded } from './state.js';
import { escapeHtml, statusSvg } from './utils.js';
/* 任务页 · 详情面板的子任务区与活动记录（拆分自 tasks-v2/index.js，逻辑未改） */
/* ---------- 子任务区域渲染（参考 Multica ProgressRing + ChevronDown） ---------- */
function renderSubtasksSection(t) {
  var children = tkGetTasks().filter(function (c) { return c.parentId === t.id && tkCanViewTask(c); });
  if (!children.length) {
    return '<div class="tk-subtasks tk-subtasks-empty"><button type="button" class="tk-subtask-empty-add" data-drawer-subtask="' + t.id + '"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg><span>添加子任务</span></button></div>';
  }
  var expanded = subtaskSectionExpanded.has(t.id) ? subtaskSectionExpanded.get(t.id) : true;
  var doneCount = children.filter(function (c) { return c.status === 'done'; }).length;
  var prog = children.length ? Math.round(doneCount / children.length * 100) : 0;
  var ringR = 7, ringC = 2 * Math.PI * ringR;
  var ringOffset = ringC * (1 - prog / 100);
  return '<div class="tk-subtasks' + (expanded ? '' : ' is-collapsed') + '">'
    + '<div class="tk-subtask-head">'
    + '<button type="button" class="tk-subtask-toggle" data-subtask-toggle="' + t.id + '" aria-expanded="' + expanded + '" aria-controls="tkSubtaskList"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg><span>子任务</span></button>'
    + '<svg class="tk-subtask-progress-ring" width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="' + ringR + '" fill="none" stroke="var(--fill-2)" stroke-width="2"/><circle cx="8" cy="8" r="' + ringR + '" fill="none" stroke="var(--brand)" stroke-width="2" stroke-dasharray="' + ringC.toFixed(1) + '" stroke-dashoffset="' + ringOffset.toFixed(1) + '" stroke-linecap="round" transform="rotate(-90 8 8)"/></svg><span class="tk-subtask-badge">' + doneCount + '/' + children.length + '</span>'
    + '<button type="button" class="tk-subtask-add-btn" data-drawer-subtask="' + t.id + '" data-tooltip="添加子任务" aria-label="添加子任务"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg></button>'
    + '</div>'
    + '<div class="tk-subtask-list" id="tkSubtaskList"' + (expanded ? '' : ' hidden') + '>'
    + children.map(function (c) {
        var st = tkGetStatusObj(c.status);
        return '<button type="button" class="tk-subtask-row" data-subtask-open="' + c.id + '"><span class="tk-subtask-status" data-tooltip="' + escapeHtml(st.name || '待处理') + '" role="img" aria-label="' + escapeHtml(st.name || '待处理') + '">' + statusSvg(c.status) + '</span><span class="tk-subtask-title">' + escapeHtml(c.title) + '</span><span class="tk-subtask-meta">' + escapeHtml(tkGetPerson(c.assignee).name) + '</span></button>';
      }).join('')
    + '</div></div>';
}

function renderDemoReviewReport(t, artifacts) {
  var report = t.reviewReport;
  if (!report) return '';
  return '<section class="tk-agent-report" aria-label="智能体执行结果报告">'
    + '<div class="tk-agent-report-head"><span class="tk-agent-report-mark" aria-hidden="true">✦</span><div class="tk-agent-report-heading"><strong>' + escapeHtml(report.teamName) + '</strong><span>智能体团队执行结果报告</span></div><span class="tk-agent-report-state">' + (t.status === 'in_review' ? '待人工审核' : '已提交') + '</span></div>'
    + '<div class="tk-agent-report-meta">' + escapeHtml(report.runId) + ' · ' + escapeHtml(report.completedAt) + '</div>'
    + '<p class="tk-agent-report-summary">' + escapeHtml(report.summary) + '</p>'
    + '<div class="tk-agent-report-label">交付与验证</div><ul class="tk-agent-report-evidence">' + report.evidence.map(function (item) { return '<li>' + escapeHtml(item) + '</li>'; }).join('') + '</ul>'
    + '<div class="tk-agent-report-review"><strong>请人工审核</strong><span>' + escapeHtml(report.review) + '</span></div>'
    + '<details class="tk-agent-report-members"><summary>查看 ' + report.members.length + ' 位智能体的执行记录</summary><div class="tk-agent-report-member-list">'
    + report.members.map(function (member) { return '<div class="tk-agent-report-member"><span class="tk-agent-report-avatar">' + escapeHtml(member.name.slice(0, 1)) + '</span><div><div class="tk-agent-report-member-name">' + escapeHtml(member.name) + (member.lead ? '<em>组长</em>' : '') + '</div><p>' + escapeHtml(member.result) + '</p></div></div>'; }).join('')
    + '</div></details></section>';
}

function renderDemoBlockedRun(t, artifacts) {
  var run = t.blockedRun;
  if (!run) return '';
  return '<section class="tk-blocked-run" aria-label="智能体失败运行记录">'
    + '<div class="tk-blocked-run-top"><span class="tk-blocked-run-avatar" aria-hidden="true">' + escapeHtml(run.agentName.slice(0, 1)) + '</span>'
    + '<div class="tk-blocked-run-main"><div class="tk-blocked-run-identity"><strong>' + escapeHtml(run.agentName) + '</strong><span>' + escapeHtml(run.teamName) + '</span></div>'
    + '<div class="tk-blocked-run-summary"><span class="tk-blocked-run-failed" role="status"><svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="8" cy="8" r="6"/><path d="M8 4.5v4M8 11.2h.01"/></svg>运行失败</span>'
    + '<span class="tk-blocked-run-duration">' + escapeHtml(run.duration) + '</span><span class="tk-blocked-run-date">' + escapeHtml(run.failedAt) + '</span></div>'
    + '<p class="tk-blocked-run-reason">' + escapeHtml(run.reason) + '</p>'
    + '<details class="tk-blocked-run-activity"><summary>查看动态 · ' + run.steps.length + ' 个步骤<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="m6 3 5 5-5 5"/></svg></summary>'
    + '<ol class="tk-blocked-run-steps">' + run.steps.map(function (step, index) { return '<li class="' + (index === run.steps.length - 1 ? 'is-failed' : '') + '"><span class="tk-blocked-run-step-icon" aria-hidden="true">' + (index === run.steps.length - 1 ? '!' : '✓') + '</span><div><strong>' + escapeHtml(step[0]) + '</strong><p>' + escapeHtml(step[1]) + '</p></div></li>'; }).join('') + '</ol></details>'
    + '<div class="tk-blocked-run-next"><strong>下一步</strong><span>' + escapeHtml(run.next) + '</span></div>'
    + (t.status === 'blocked' ? '<button type="button" class="tk-blocked-run-retry" data-action="blocked-retry"><svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M13 7a5 5 0 1 1-1.5-3.5M13 2v4H9"/></svg>重试任务</button>' : '')
    + '</div></div></section>';
}

function renderDemoCompletedRun(t, artifacts) {
  var run = t.completedRun;
  if (!run) return '';
  return '<section class="tk-blocked-run tk-completed-run" aria-label="智能体成功运行记录">'
    + '<div class="tk-blocked-run-top"><span class="tk-blocked-run-avatar" aria-hidden="true">' + escapeHtml(run.agentName.slice(0, 1)) + '</span>'
    + '<div class="tk-blocked-run-main"><div class="tk-blocked-run-identity"><strong>' + escapeHtml(run.agentName) + '</strong><span>' + escapeHtml(run.teamName) + '</span></div>'
    + '<div class="tk-blocked-run-summary"><span class="tk-blocked-run-failed" role="status"><svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="8" cy="8" r="6"/><path d="m5 8 2 2 4-4"/></svg>运行完成</span>'
    + '<span class="tk-blocked-run-duration">' + escapeHtml(run.duration) + '</span><span class="tk-blocked-run-date">' + escapeHtml(run.completedAt) + '</span></div>'
    + '<p class="tk-blocked-run-reason">' + escapeHtml(run.result) + '</p>'
    + '<details class="tk-blocked-run-activity"><summary>查看动态 · ' + run.steps.length + ' 个步骤<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="m6 3 5 5-5 5"/></svg></summary>'
    + '<ol class="tk-blocked-run-steps">' + run.steps.map(function (step) { return '<li><span class="tk-blocked-run-step-icon" aria-hidden="true">✓</span><div><strong>' + escapeHtml(step[0]) + '</strong><p>' + escapeHtml(step[1]) + '</p></div></li>'; }).join('') + '</ol></details>'
    + '</div></div></section>';
}

function renderTaskRunIndicator(status) {
  if (status === 'running' || status === 'dispatched') return '<svg class="tk-feed-run-spinner" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M8 1.5a6.5 6.5 0 1 1-6.5 6.5"/></svg>';
  if (status === 'queued') return '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="8" cy="8" r="6"/><path d="M8 4.5v4l2.5 1.5"/></svg>';
  if (status === 'waiting_local_directory') return '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="8" cy="8" r="6"/><path d="M6 5v6m4-6v6"/></svg>';
  return statusSvg(status === 'failed' ? 'blocked' : status === 'cancelled' ? 'cancelled' : 'done');
}

function renderTaskRunFeedback(run, hideActiveIndicator) {
  var active = ['queued','dispatched','waiting_local_directory','running'].includes(run.status);
  var summary = active ? run.summary : '查看执行过程 · ' + run.steps.length + ' 个步骤';
  return '<details class="tk-feed-run tk-feed-run--' + run.status + '"><summary aria-label="' + escapeHtml(run.label + '，' + summary) + '">'
    + (active && hideActiveIndicator ? '' : '<span class="tk-feed-run-indicator" aria-hidden="true">' + renderTaskRunIndicator(run.status) + '</span>')
    + (active ? '<span class="sr-only">' + escapeHtml(run.label) + '</span>' : '<span class="tk-feed-run-status">' + escapeHtml(run.label) + '</span>')
    + '<span class="tk-feed-run-summary"' + (active ? ' role="status"' : '') + ' title="' + escapeHtml(summary) + '">' + escapeHtml(summary) + '</span>'
    + (run.steps.length ? '<span class="tk-feed-run-duration">' + escapeHtml(run.duration) + '</span>' : '')
    + '<svg class="tk-feed-run-chevron" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="m6 3 5 5-5 5"/></svg></summary>'
    + '<div class="tk-feed-run-steps">' + (run.steps.length ? run.steps.map(function (step) {
      var kindLabel = ({thinking:'思考',tool:'执行',result:'结果',error:'错误'})[step.kind] || '步骤';
      return '<details class="tk-feed-run-step is-' + step.state + '"><summary><span class="tk-feed-step-icon" aria-hidden="true">' + (step.state === 'failed' ? '!' : step.state === 'running' ? '◌' : '✓') + '</span>'
        + '<span class="tk-feed-step-summary" title="' + escapeHtml(step.summary) + '">' + escapeHtml(step.summary) + '</span><small>' + kindLabel + '</small>'
        + '<svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="m6 3 5 5-5 5"/></svg></summary>'
        + '<p>' + escapeHtml(step.detail) + '</p></details>';
    }).join('') : '<p class="tk-feed-run-empty">暂无执行记录。</p>') + '</div></details>';
}

function renderTaskAgentFeedEntry(task, entry, artifacts) {
  var expert = EXPERTS.find(function (item) { return item.id === entry.expertId; });
  var stageArtifacts = artifacts.filter(function (artifact) { return artifact.stageId === entry.stageId; });
  var showRunFeedback = entry.state === 'running' || entry.state === 'blocked';
  return '<article class="tk-feed-card tk-feed-card--agent is-' + entry.state + '" aria-label="智能体执行：' + escapeHtml(entry.stage) + '">'
    + '<header class="tk-feed-card-head tk-feed-card-head--agent"><img class="tk-feed-avatar tk-feed-avatar--agent" src="' + escapeHtml(xav(expert?.k)) + '" alt="">'
    + '<strong>' + escapeHtml(entry.author) + '</strong><span class="tk-feed-run-stage">· ' + escapeHtml(entry.stage) + '</span><time>' + escapeHtml(activityDisplayTime(entry.time)) + '</time></header>'
    + '<div class="tk-feed-card-content">'
    + (showRunFeedback ? renderTaskRunFeedback(getDemoStageRun(task, entry), true) : '')
    + (entry.state === 'running' ? '' : '<p class="' + (entry.state === 'blocked' ? 'tk-feed-run-error' : '') + '">' + escapeHtml(entry.state === 'blocked' ? task.blockedRun?.reason || entry.text : entry.text) + '</p>')
    + (stageArtifacts.length ? '<div class="tk-delivery-artifacts"><div class="tk-artifacts-list">'
      + stageArtifacts.map(renderTaskArtifact).join('') + '</div></div>' : '')
    + '</div></article>';
}

function renderTaskTeamAvatarGroup(team) {
  var members = (team?.members || []).map(function (id) { return EX[id]; }).filter(Boolean);
  if (!members.length) return '<span class="tk-exec-card-mark tk-agent-report-mark" aria-hidden="true">团</span>';
  return '<span class="tk-exec-team-avatars" role="img" aria-label="' + escapeHtml(team.name + '，' + members.map(function (member) { return member.name; }).join('、')) + '">'
    + members.slice(0, 4).map(function (member) { return '<img src="' + xav(member.k) + '" alt="" title="' + escapeHtml(member.name) + '">'; }).join('')
    + (members.length > 4 ? '<span class="tk-exec-team-avatars-more" aria-hidden="true">+' + (members.length - 4) + '</span>' : '') + '</span>';
}
function renderTaskDeliveryOverview(task, activity, artifacts, stageHistoryHtml, stageCount, reportHtml) {
  var stages = activity.filter(function (entry) { return entry.expertId; });
  if (!stages.length && !activity.length && pageState.taskDetailVersion !== 'latest') return reportHtml || '';
  var plannedStages = taskExecutionStages(task);
  var lockedMode = lockedDocumentHandoff(task);
  var mySessions = pageState.taskDetailVersion === 'latest' ? tkGetMySessions(task) : [];
  var latest = stages.at(-1);
  var byId = new Map(stages.map(function (entry) { return [entry.stageId, entry]; }));
  var currentState = latest?.state || (task.status === 'cancelled' ? 'cancelled' : 'pending');
  var activeRun = currentState === 'running' ? getDemoStageRun(task, latest) : null;
  var currentIndex = task.status === 'done' || task.status === 'cancelled' || (task.status === 'in_progress' && task.pendingMerge?.final) ? -1 : Math.max(0,plannedStages.findIndex(function (stage) { return stage.id === task.executionStageId; }));
  var project = tkProjectById(task.project);
  var team = taskExecutorTeam(task, project);
  var currentDetail = latest ? latest.stage + ' · ' + latest.author : '尚未分派执行智能体';
  var latestLayout = pageState.taskDetailVersion === 'latest';
  var kindInfo = taskListKind(task);
  var feedback = activeRun ? renderTaskRunFeedback(activeRun)
    : latest ? '<div class="tk-exec-feedback-line is-' + currentState + '"><span class="tk-exec-feedback-icon" aria-hidden="true">' + renderTaskRunIndicator(currentState === 'blocked' ? 'failed' : 'completed') + '</span>'
      + '<p>' + escapeHtml(currentState === 'blocked' ? task.blockedRun?.reason || latest.text : currentState === 'review' ? task.reviewReport?.review || latest.text : task.completedRun?.result || latest.text) + '</p>'
      + '<time>' + escapeHtml(activityDisplayTime(latest.time)) + '</time></div>'
    : renderTaskPreRunFeedback(task);
  var nextAction = currentState === 'blocked' && task.blockedRun ? '<div class="tk-exec-next"><strong>下一步</strong><span>' + escapeHtml(task.blockedRun.next) + '</span>'
    + '<button type="button" class="tk-blocked-run-retry" data-action="blocked-retry">重试任务</button></div>' : '';
  var historyButton = stageCount > (latestLayout ? 1 : 0) ? '<div class="tk-exec-card-more"><button type="button" class="tk-feed-stage-history-toggle" data-stage-history-toggle aria-expanded="false" aria-controls="' + (latestLayout ? 'tkOlderStageHistory' : 'tkStageHistory') + '">' + (latestLayout ? '展开明细' : '查看过程明细') + '</button></div>' : '';
  return '<section class="tk-feed-stage-overview tk-exec-card is-' + currentState + '" aria-label="执行概览">'
    + '<div class="tk-exec-card-head tk-agent-report-head">' + (pageState.taskDetailVersion === 'latest' ? renderTaskTeamAvatarGroup(team) : '<span class="tk-exec-card-mark tk-agent-report-mark" aria-hidden="true">✦</span>') + '<div class="tk-exec-card-identity tk-agent-report-heading"><strong>' + escapeHtml(team?.name || '任务智能体团队') + '</strong>'
     + (pageState.taskDetailVersion === 'v1' ? '<span>当前阶段 · ' + escapeHtml(currentDetail) + '</span>' : '') + '</div></div>'
     + (pageState.taskDetailVersion === 'latest' ? '' : '<div class="tk-feed-stage-overview-head"><strong>执行计划</strong></div>')
    + (latestLayout && lockedMode === 'git' ? '<div class="tk-stage-artifact-bar">文档交接 · Git 仓库（存量任务）</div>' : '')
    + (latestLayout ? '<div class="tk-feed-stage-table-wrap"><table class="tk-feed-stage-table"><caption class="sr-only">执行计划</caption><colgroup><col class="tk-stage-col-mark"><col class="tk-stage-col-name"><col class="tk-stage-col-expert"><col class="tk-stage-col-assignee"><col class="tk-stage-col-state"><col class="tk-stage-col-actions"></colgroup><thead class="sr-only"><tr><th>标记</th><th>阶段</th><th>执行智能体</th><th>处理人</th><th>状态</th><th>操作</th></tr></thead>' : '<ol class="tk-feed-stage-list">') + plannedStages.map(function (stage, index) {
      var entry = byId.get(stage.id);
      var state = entry?.state || 'pending';
      var label = index === currentIndex && state === 'running' && kindInfo.kind === 'question' ? '待回答' : state === 'done' ? '已完成' : state === 'running' ? '执行中' : state === 'review' ? '待评审' : state === 'blocked' ? '已阻塞' : index === currentIndex && task.status === 'backlog' && task.executionStageId ? '待开始' : '未开始';
      var assignee = tkGetPerson(stage.assigneeId || task.assignee).name;
      var isCurrent = index === currentIndex;
      var agentName = taskStageAgentName(task, stage.id);
      var expert = (entry && EXPERTS.find(function (item) { return item.id === entry.expertId; }))
        || Object.values(EX).find(function (item) { return item.name === agentName; });
      var plan = task.executionPlan?.find(function (item) { return item.id === stage.id; });
      var savedRounds = latestLayout && Array.isArray(task.stageRounds?.[stage.id]) ? task.stageRounds[stage.id] : [];
      var currentRoundNum = savedRounds.length + 1;
      var roundKey = task.id + ':' + stage.id;
      var viewedRoundNum = savedRounds.length ? (Number(pageState.stageRoundView?.[roundKey]) || currentRoundNum) : currentRoundNum;
      var activeHistoryRound = savedRounds.find(function (item) { return item.round === viewedRoundNum; }) || null;
      var isHistoryRound = !!activeHistoryRound;
      var roundMenuOpen = savedRounds.length > 0 && pageState.stageRoundMenuKey === roundKey;
      var selectedDelivery = latestLayout && !isHistoryRound ? stageCardDelivery(task, stage.id) : null;
      var stageArtifacts = isHistoryRound
        ? (activeHistoryRound.artifacts || [])
        : (['done', 'review'].includes(state) || selectedDelivery?.status === 'failed'
          ? selectedDelivery?.artifacts || [] : []);
      var detailId = 'tkStageDetail' + index;
      var pullFail = latestLayout && !isHistoryRound && task.upstreamPullFailure && !task.upstreamPullFailure.resolved && task.upstreamPullFailure.stageId === stage.id;
      var upstreamNotice = latestLayout && !isHistoryRound && plan?.upstreamUpdated ? plan.upstreamUpdated : null;
      var handoff = '';
      if (task.demoRepoStep && stage.id === 'requirements' && !isHistoryRound) {
        var step = task.demoRepoStep;
        var summary = step === 'none' ? '未关联仓库 · 本机任务目录'
          : step === 'partial' ? '前端仓已就绪 · 后端仓无访问权限'
          : '前后端仓已就绪 · 同一任务目录已还原需求 V2（' + task.demoPrepared.count + ' 个文件）';
        handoff = '<div class="tk-stage-artifact-bar"><span>' + escapeHtml(summary) + '</span>'
          + (step === 'ready' ? '' : '<button type="button" class="tk-stage-bar-btn" data-prepare-repos>' + (step === 'none' ? '关联前后端仓库' : '重试后端仓') + '</button>') + '</div>';
      }
      var hasDetail = latestLayout && (handoff || stageArtifacts.length > 0 || pullFail || upstreamNotice);
      if (!latestLayout) return '<li class="tk-feed-stage is-' + state + (isCurrent ? ' is-current' : '') + '" aria-label="' + escapeHtml(stage.name + '，处理人' + assignee + '，' + label) + '"' + (isCurrent ? ' aria-current="step"' : '') + '><span class="tk-feed-stage-mark" aria-hidden="true"></span><span class="tk-feed-stage-name">' + escapeHtml(stage.name) + '</span><span class="tk-feed-stage-assignee" title="处理人：' + escapeHtml(assignee) + '">处理人 <b>' + escapeHtml(assignee) + '</b></span><span class="tk-feed-stage-state">' + label + '</span>' + (isCurrent ? '<span class="tk-feed-stage-current-tag">当前</span>' : '') + '</li>';
      var upstreamNoticeHtml = upstreamNotice
        ? '<div class="tk-stage-upstream-notice"><span>上游产物已更新（' + escapeHtml(upstreamNotice.fromVersion + ' → ' + upstreamNotice.toVersion) + '）</span>'
          + '<button type="button" class="tk-stage-notice-link" data-action="open-upstream-diff" data-stage-id="' + escapeHtml(upstreamNotice.stageId) + '">查看差异</button></div>'
        : '';
      var pullFailHtml = pullFail
        ? '<div class="tk-stage-pull-fail"><span>上游文档拉取失败：' + escapeHtml(task.upstreamPullFailure.fileName + '（' + task.upstreamPullFailure.reason + '）') + '</span>'
          + '<button type="button" class="tk-stage-repos-retry" data-action="upstream-pull-retry">重试拉取</button></div>'
        : '';
      var detailHtml = hasDetail
        ? '<div class="tk-feed-stage-detail" id="' + detailId + '">' + handoff + upstreamNoticeHtml + pullFailHtml
          + (stageArtifacts.length ? renderStageArtifactGroups(task, stageArtifacts, isHistoryRound ? activeHistoryRound.deliveryId : selectedDelivery?.deliveryId, isCurrent && !isHistoryRound) : '') + '</div>'
        : '';
      var currentStageSession = state !== 'pending'
        ? mySessions.find(function (session) { return session.stageId === stage.id; }) || null
        : null;
      var viewedSession = isHistoryRound
        ? (activeHistoryRound.sessionId != null ? mySessions.find(function (session) { return session.id === activeHistoryRound.sessionId; }) || null : null)
        : currentStageSession;
      var isSharedHistorySession = isHistoryRound && viewedSession && currentStageSession && viewedSession.id === currentStageSession.id;
      var stageSessionAttr = viewedSession
        ? ' data-stage-session-open="' + viewedSession.id + '"'
        : !isHistoryRound && state === 'blocked' && isCurrent
        ? ' data-stage-view-session'
        : '';
      var sessionLabel = isHistoryRound ? (isSharedHistorySession ? '查看会话（共用）' : '查看该轮会话') : '查看会话';
      var sessionTitle = isSharedHistorySession ? ' title="与当前轮共用同一会话"' : '';
      var chevronDownSvg = '<svg class="tk-stage-round-chevron" width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M4 6l4 4 4-4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      var chevronRightSvg = '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M6 4l4 4-4 4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      var checkSvg = '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m3.5 8 3 3 6-6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      var displayLabel = isHistoryRound ? (activeHistoryRound.label || '已退回') : label;
      var stateTooltipParts = isHistoryRound
        ? [activeHistoryRound.time ? formatTaskOverviewTime(activeHistoryRound.time) : '', activeHistoryRound.deviceName ? '设备：' + activeHistoryRound.deviceName : '', '历史只读']
        : [entry?.time ? formatTaskOverviewTime(entry.time) : '', savedRounds.length ? '第 ' + currentRoundNum + ' 轮' : ''];
      var stateTooltip = stateTooltipParts.filter(Boolean).join(' · ');
      var roundMenuHtml = '';
      if (roundMenuOpen) {
        var menuRounds = [{ round: currentRoundNum, current: true, sub: '当前 · ' + label }].concat(
          savedRounds.slice().sort(function (a, b) { return b.round - a.round; }).map(function (item) {
            var itemTime = item.time ? activityDisplayTime(formatTaskOverviewTime(item.time)).split(' ').pop() : '';
            return { round: item.round, current: false, sub: (item.label || '已退回') + (itemTime ? ' · ' + itemTime : '') };
          })
        );
        roundMenuHtml = '<div class="tk-stage-round-menu" role="menu" aria-label="切换阶段轮次">' + menuRounds.map(function (opt) {
          var selected = opt.round === viewedRoundNum;
          return '<button type="button" role="menuitem" class="tk-stage-round-option' + (selected ? ' is-selected' : '') + '" data-stage-round-select="' + escapeHtml(roundKey) + '" data-round="' + opt.round + '">'
            + '<span class="tk-stage-round-check">' + (selected ? checkSvg : '') + '</span>'
            + '<span class="tk-stage-round-opt-label">第 ' + opt.round + ' 轮</span>'
            + '<span class="tk-stage-round-opt-sub">' + escapeHtml(opt.sub) + '</span></button>';
        }).join('') + '</div>';
      }
      var stageLineHtml;
      if (savedRounds.length) {
        stageLineHtml = '<div class="tk-feed-stage-line tk-feed-stage-line--multi">'
          + '<div class="tk-feed-stage-line-left">'
          + '<span class="tk-feed-stage-name">' + escapeHtml(stage.name) + '</span>'
          + '<div class="tk-stage-round-wrap">'
          + '<button type="button" class="tk-stage-round-trigger' + (isHistoryRound ? ' is-history' : '') + '" data-stage-round-toggle="' + escapeHtml(roundKey) + '" aria-expanded="' + roundMenuOpen + '" aria-haspopup="menu">'
          + '<span>第 ' + viewedRoundNum + ' 轮</span>' + chevronDownSvg + '</button>'
          + roundMenuHtml + '</div>'
          + (isHistoryRound ? '<button type="button" class="tk-stage-round-back" data-stage-round-reset="' + escapeHtml(roundKey) + '">回到当前</button>' : '')
          + '</div>'
          + (stageSessionAttr ? '<button type="button" class="tk-feed-stage-session-btn"' + stageSessionAttr + sessionTitle + '><span>' + sessionLabel + '</span>' + chevronRightSvg + '</button>' : '')
          + '</div>';
      } else {
        stageLineHtml = stageSessionAttr
          ? '<button type="button" class="tk-feed-stage-line tk-feed-stage-line--clickable"' + stageSessionAttr + '>'
            + '<span class="tk-feed-stage-name">' + escapeHtml(stage.name) + '</span>'
            + '<span class="tk-feed-stage-session-link">查看会话' + chevronRightSvg + '</span></button>'
          : '<div class="tk-feed-stage-line"><span class="tk-feed-stage-name">' + escapeHtml(stage.name) + '</span></div>';
      }
      var reasonLineHtml = isHistoryRound && activeHistoryRound.reason
        ? '<p class="tk-feed-stage-reason">' + escapeHtml(activeHistoryRound.reason) + '</p>'
        : '';
      var rowClass = 'tk-feed-stage-row is-' + (isHistoryRound ? 'history' : state) + (isCurrent && !isHistoryRound ? ' is-current' : '');
      return '<tbody><tr class="' + rowClass + '"' + (isCurrent && !isHistoryRound ? ' aria-current="step"' : '') + '>'
        + '<td class="tk-stage-cell-mark"><span class="tk-feed-stage-mark" aria-hidden="true"></span></td>'
        + '<th scope="row" class="tk-feed-stage-main" colspan="5"><div class="tk-feed-stage-meta"><span class="tk-feed-stage-expert-content">'
          + (expert ? '<img src="' + escapeHtml(xav(expert.k)) + '" alt="">' : '<span class="tk-figma-person-avatar" aria-hidden="true">' + escapeHtml(agentName.slice(0, 1)) + '</span>')
          + '<strong>' + escapeHtml(expert?.name || agentName) + '</strong>'
          + '</span>'
          + '<span class="tk-feed-stage-state"' + (stateTooltip ? ' title="' + escapeHtml(stateTooltip) + '"' : '') + '>' + displayLabel + '</span>'
          + '<span class="tk-feed-stage-reviewer">' + (plan?.requiresConfirmation === false ? '自动流转' : '评审人：' + escapeHtml(assignee)) + '</span></div>'
        + stageLineHtml + reasonLineHtml + (isHistoryRound ? '' : renderStageRepoHandoff(task, stage, isCurrent)) + detailHtml + '</th>'
        + '</tr>'
        + '</tbody>';
    }).join('') + (latestLayout ? '</table></div>' : '</ol>')
    + (latestLayout ? '' : '<div class="tk-exec-card-feedback">' + feedback + nextAction + '</div>')
    + (latestLayout ? '' : historyButton + stageHistoryHtml) + '</section>';
}

function renderTaskPreRunFeedback(task) {
  var pending = getDemoPreRun(task);
  if (!pending) return '';
  return '<div class="tk-feed-pre-run" role="status"><span class="tk-feed-run-indicator" aria-hidden="true">' + renderTaskRunIndicator(task.status === 'cancelled' ? 'cancelled' : 'queued') + '</span>'
    + '<div><strong>' + escapeHtml(pending.label) + '</strong><p>' + escapeHtml(pending.summary) + '</p></div></div>';
}

function renderTaskHumanFeedEntry(event) {
  var entry = event.entry;
  var author = event.type === 'delivery' ? entry.author : entry.author || tkGetPerson(entry.authorId).name;
  var content = event.type === 'delivery' ? entry.text : entry.text || '';
  return '<article class="tk-feed-card tk-feed-card--human" aria-label="' + escapeHtml(author) + '的评论">'
    + '<header class="tk-feed-card-head"><span class="tk-feed-avatar tk-feed-avatar--human" aria-hidden="true">' + escapeHtml(author.slice(0, 1)) + '</span>'
    + '<strong>' + escapeHtml(author) + '</strong><time>' + escapeHtml(activityDisplayTime(event.time)) + '</time></header>'
    + '<div class="tk-feed-card-content">'
    + '<p>' + escapeHtml(content) + '</p></div></article>';
}

var ASSIGNEE_ICON = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" style="color:var(--text-soft);flex:none"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>';
function feedLeadIcon(event) {
  var entry = event.entry;
  if (event.type === 'transfer') return ASSIGNEE_ICON;
  if (entry.kind === 'agent-run') return '<span class="tk-feed-activity-avatar" aria-hidden="true">' + escapeHtml((entry.author || '智').slice(0, 1)) + '</span>';
  if (event.type === 'status') return statusSvg(entry.to);
  if (event.type === 'delivery') {
    var sid = entry.stageId || '';
    if (sid === 'status-flow' || /状态/.test(entry.stage)) return statusSvg('in_progress');
    if (sid === 'kickoff' || /创建/.test(entry.stage)) return statusSvg('planned');
    if (sid === 'assignee') return ASSIGNEE_ICON;
    return '<span class="tk-feed-activity-avatar" aria-hidden="true">' + escapeHtml((entry.author || '?').slice(0, 1)) + '</span>';
  }
  return statusSvg(entry.status || 'in_progress');
}

function activityDisplayTime(value) {
  var text = String(value || '').replace(/^(\d{4}-\d{2}-\d{2} \d{2}:\d{2}):\d{2}$/, '$1');
  return text.startsWith(new Date().getFullYear() + '-') ? text.slice(5) : text;
}

function taskStatusActivityEvents(task, activity) {
  var lastExpert = activity.filter(function (entry) { return entry.expertId; }).at(-1);
  var initialStatus = task.initialStatus || task.status;
  var assignee = tkGetPerson(task.assignee).name;
  var transitions = [];
  function add(from, to, time, author, message, sortTime) {
    transitions.push({ type:'status', time:time, sortTime:sortTime || time, entry:{ from:from, to:to, author:author, message:message } });
  }
  /* 预置任务自带状态历史时以历史为准，不再补同一目标状态的推断记录。 */
  var recorded = new Set((task.statusHistory || []).map(function (change) { return change.to; }));
  if (lastExpert && ['in_review','done'].includes(initialStatus) && !recorded.has('in_review')) {
    add('in_progress', 'in_review', task.reviewReport?.completedAt || task.createDate + ' 16:40', lastExpert.author);
  }
  if (initialStatus === 'done' && !recorded.has('done')) add('in_review', 'done', task.createDate + ' 17:00', assignee);
  var history = task.statusHistory || [];
  var previousSortTime = '';
  history.forEach(function (change, historyIndex) {
    // 兼容所有旧任务：同轮自动完成已含提交结果，不再重复展示提交评审。
    if (change.to === 'in_review' && change.stageId) {
      var recordedPlan = task.executionPlan?.find(row => row.id === change.stageId);
      if (recordedPlan?.requiresConfirmation === false && (change.demo || change.seedRecord)) return;
      var followingCompletion = history.slice(historyIndex + 1).find(row => row.stageId === change.stageId);
      if (followingCompletion?.from === 'in_review' && ['backlog','done'].includes(followingCompletion.to)
        && (followingCompletion.actorKind === 'agent' || (followingCompletion.actorKind === 'system' && followingCompletion.message?.includes('已自动通过')))) return;
    }
    if (change.creationStart || ![
      'planned:in_progress','backlog:in_progress',
      'in_progress:in_review',
      'in_review:backlog','in_review:done',
    ].includes(change.from + ':' + change.to)) return;
    var normalizedTime = String(change.time || '').length === 16 ? change.time + ':00' : String(change.time || '');
    previousSortTime = normalizedTime > previousSortTime ? normalizedTime : previousSortTime;
    var message = change.message?.replace('已自动通过', '执行完成');
    var namedStage = taskExecutionStages(task).find(row => row.id === change.stageId);
    var stagePlan = task.executionPlan?.find(row => row.id === change.stageId);
    var automaticSeedCompletion = stagePlan?.requiresConfirmation === false && (change.demo || change.seedRecord) && change.from === 'in_review' && ['backlog','done'].includes(change.to);
    if (automaticSeedCompletion && namedStage) {
      var stages = taskExecutionStages(task);
      var next = stages[stages.findIndex(row => row.id === change.stageId) + 1];
      message = '「' + namedStage.name + '」执行完成' + (change.to === 'done' ? '，任务已完成' : next ? '，流转至「' + next.name + '」' : '');
    }
    var stageLabel = namedStage ? '「' + namedStage.name + '」' : '';
    if (!message && change.to === 'in_review') message = stageLabel + '执行完成，提交评审';
    if (!message && change.to === 'done') message = stageLabel + '评审通过，任务已完成';
    if (!message && change.from === 'in_review' && change.to === 'backlog') message = stageLabel + '评审通过，流转至下一阶段';
    if (!message && change.to === 'in_progress' && ['backlog','planned'].includes(change.from)) {
      var following = history.slice(historyIndex + 1);
      var boundary = following.findIndex(row => row.to === 'in_progress');
      var submit = (boundary < 0 ? following : following.slice(0, boundary)).find(row => row.stageId && row.to === 'in_review');
      var stage = taskExecutionStages(task).find(row => row.id === (change.stageId || submit?.stageId));
      if (stage) message = '开始执行「' + stage.name + '」';
      else message = '开始执行任务';
    }
    add(change.from, change.to, change.time, automaticSeedCompletion ? taskStageAgentName(task, change.stageId) : (change.actorKind === 'system' && change.message?.includes('已自动通过')) || (change.actorKind === 'agent' && (change.author === '执行智能体' || change.author?.includes('、'))) ? taskStageAgentName(task, change.stageId) : change.author || tkGetPerson(change.authorId).name, message, previousSortTime);
  });
  /* 阶段转交：状态不变，单独记录转出人、接手人、时间和说明 */
  (task.stageTransfers || []).forEach(function (change) {
    var stageLabel = change.stageName ? '「' + change.stageName + '」' : '任务';
    transitions.push({ type:'transfer', time:change.createdAt, sortTime:change.createdAt, entry:{
      author:tkGetPerson(change.fromId).name,
      text:'将' + stageLabel + '转交给 ' + tkGetPerson(change.toId).name + (change.reason ? '：' + change.reason : ''),
    } });
  });
  /* 任务修改记录（US-2026-104059）：一次保存一条，展开看原值和新值 */
  (task.editRecords || []).forEach(function (record) {
    transitions.push({ type:'edit', time:record.createdAt, sortTime:record.createdAt, entry:{
      author:tkGetPerson(record.authorId).name, record:record,
    } });
  });
  return transitions;
}

var EDIT_ICON = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" style="color:var(--text-muted);flex:none" aria-hidden="true"><path d="m16 3 5 5M4 20l4-1 13-13a2.8 2.8 0 0 0-4-4L4 15l-1 6Z"/></svg>';
function splitDiffLines(text) {
  return String(text || '').replace(/\r\n/g, '\n').split('\n');
}
export function computeLineDiff(fromText, toText) {
  var a = splitDiffLines(fromText), b = splitDiffLines(toText);
  if (!fromText && !toText) return [];
  if (!fromText) return b.map(function (line) { return { type: 'add', text: line }; });
  if (!toText) return a.map(function (line) { return { type: 'del', text: line }; });
  if (a.length > 1000 || b.length > 1000) return null;
  var m = a.length, n = b.length;
  var dp = Array.from({ length: m + 1 }, function () { return new Array(n + 1).fill(0); });
  for (var i = m - 1; i >= 0; i--) {
    for (var j = n - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  var ops = [];
  var x = 0, y = 0;
  while (x < m && y < n) {
    if (a[x] === b[y]) { ops.push({ type: 'same', text: a[x] }); x++; y++; }
    else if (dp[x + 1][y] >= dp[x][y + 1]) { ops.push({ type: 'del', text: a[x] }); x++; }
    else { ops.push({ type: 'add', text: b[y] }); y++; }
  }
  while (x < m) { ops.push({ type: 'del', text: a[x++] }); }
  while (y < n) { ops.push({ type: 'add', text: b[y++] }); }
  return ops;
}
function renderWordPairHtml(oldLine, newLine) {
  var i = 0, minLen = Math.min(oldLine.length, newLine.length);
  while (i < minLen && oldLine[i] === newLine[i]) i++;
  var j = 0;
  while (j < (minLen - i) && oldLine[oldLine.length - 1 - j] === newLine[newLine.length - 1 - j]) j++;
  var prefix = escapeHtml(oldLine.slice(0, i));
  var suffix = j ? escapeHtml(oldLine.slice(oldLine.length - j)) : '';
  var oldMid = oldLine.slice(i, oldLine.length - j);
  var newMid = newLine.slice(i, newLine.length - j);
  return {
    del: prefix + (oldMid ? '<mark class="tk-diff-word-del">' + escapeHtml(oldMid) + '</mark>' : '') + suffix,
    add: prefix + (newMid ? '<mark class="tk-diff-word-add">' + escapeHtml(newMid) + '</mark>' : '') + suffix,
  };
}
export function renderInlineDiffHtml(fromText, toText) {
  var ops = computeLineDiff(fromText, toText);
  if (ops === null) return null;
  var html = [];
  for (var i = 0; i < ops.length; i++) {
    var cur = ops[i], next = ops[i + 1];
    if (cur.type === 'del' && next && next.type === 'add') {
      var pair = renderWordPairHtml(cur.text, next.text);
      html.push('<div class="tk-diff-line is-del"><span class="tk-diff-gutter">-</span><span>' + (pair.del || '&nbsp;') + '</span></div>');
      html.push('<div class="tk-diff-line is-add"><span class="tk-diff-gutter">+</span><span>' + (pair.add || '&nbsp;') + '</span></div>');
      i++;
      continue;
    }
    var cls = cur.type === 'del' ? 'is-del' : cur.type === 'add' ? 'is-add' : 'is-same';
    var gutter = cur.type === 'del' ? '-' : cur.type === 'add' ? '+' : ' ';
    html.push('<div class="tk-diff-line ' + cls + '"><span class="tk-diff-gutter">' + gutter + '</span><span>' + (escapeHtml(cur.text) || '&nbsp;') + '</span></div>');
  }
  return html.join('');
}
export function openEditDescDiffModal(fromText, toText, meta) {
  var overlay = document.getElementById('tkEditDescDiffOverlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'tkEditDescDiffOverlay';
    overlay.className = 'tk-modal-overlay hidden';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', '任务描述变更对比');
    document.body.appendChild(overlay);
    overlay.addEventListener('click', function (ev) {
      if (ev.target === overlay || ev.target.closest('[data-diff-close]')) {
        overlay.classList.remove('show');
        overlay.classList.add('hidden');
        return;
      }
      var viewBtn = ev.target.closest('[data-diff-view]');
      if (viewBtn) {
        var view = viewBtn.getAttribute('data-diff-view');
        overlay.querySelectorAll('[data-diff-view]').forEach(function (btn) {
          btn.classList.toggle('is-active', btn === viewBtn);
        });
        overlay.querySelectorAll('[data-diff-pane]').forEach(function (pane) {
          pane.hidden = pane.getAttribute('data-diff-pane') !== view;
        });
      }
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && !overlay.classList.contains('hidden')) {
        ev.stopPropagation();
        overlay.classList.remove('show');
        overlay.classList.add('hidden');
      }
    });
  }
  var diffHtml = renderInlineDiffHtml(fromText, toText);
  var defaultSplit = diffHtml === null;
  overlay.innerHTML = '<div class="tk-modal tk-diff-modal">'
    + '<div class="tk-modal-head">'
    + '<h3>任务描述变更对比' + (meta ? '<span class="tk-diff-modal-meta">' + escapeHtml(meta) + '</span>' : '') + '</h3>'
    + '<button type="button" class="tk-modal-close" data-diff-close aria-label="关闭">✕</button>'
    + '</div>'
    + (defaultSplit ? '' : '<div class="tk-diff-toolbar">'
      + '<div class="tk-diff-seg" role="group" aria-label="对比视图">'
      + '<button type="button" class="is-active" data-diff-view="inline">差异</button>'
      + '<button type="button" data-diff-view="split">双栏</button>'
      + '</div>'
      + '</div>')
    + '<div class="tk-modal-body tk-diff-body">'
    + (defaultSplit ? '' : '<div class="tk-diff-inline" data-diff-pane="inline">' + (diffHtml || '<div class="tk-diff-empty">（空）</div>') + '</div>')
    + '<div class="tk-diff-split" data-diff-pane="split"' + (defaultSplit ? '' : ' hidden') + '>'
    + '<div class="tk-diff-col"><span class="tk-diff-col-title">修改前</span><p>' + escapeHtml(fromText || '（空）') + '</p></div>'
    + '<div class="tk-diff-col"><span class="tk-diff-col-title">修改后</span><p>' + escapeHtml(toText || '（空）') + '</p></div>'
    + '</div>'
    + '</div>'
    + '</div>';
  overlay.classList.remove('hidden');
  requestAnimationFrame(function () { overlay.classList.add('show'); });
}
function editValuePairHtml(fromVal, toVal) {
  var hasFrom = !!String(fromVal || '').trim(), hasTo = !!String(toVal || '').trim();
  if (!hasFrom && hasTo) return '<span class="tk-feed-edit-muted">未设置</span> <span class="tk-feed-edit-arrow" aria-hidden="true">→</span> <strong class="tk-feed-edit-new">' + escapeHtml(toVal) + '</strong>';
  if (hasFrom && !hasTo) return '<span class="tk-feed-edit-old">' + escapeHtml(fromVal) + '</span> <span class="tk-feed-edit-arrow" aria-hidden="true">→</span> <span class="tk-feed-edit-muted">已清空</span>';
  return '<span class="tk-feed-edit-old">' + escapeHtml(fromVal) + '</span> <span class="tk-feed-edit-arrow" aria-hidden="true">→</span> <strong class="tk-feed-edit-new">' + escapeHtml(toVal) + '</strong>';
}
function editDescButtonHtml(change, meta) {
  return '<button type="button" class="tk-feed-edit-link" data-edit-desc-open'
    + ' data-desc-from="' + escapeHtml(change.from || '') + '"'
    + ' data-desc-to="' + escapeHtml(change.to || '') + '"'
    + ' data-desc-meta="' + escapeHtml(meta || '') + '">查看对比</button>';
}
function flattenEditLines(changes, meta) {
  var lines = [];
  (changes || []).forEach(function (change) {
    if (change.field === 'attachments') {
      (change.added || []).forEach(function (name) {
        lines.push('新增附件 <strong class="tk-feed-edit-new">' + escapeHtml(name) + '</strong>');
      });
      (change.removed || []).forEach(function (name) {
        lines.push('删除附件 <span class="tk-feed-edit-old">' + escapeHtml(name) + '</span>');
      });
      return;
    }
    if (change.field === 'desc') {
      lines.push('修改了任务描述 · ' + editDescButtonHtml(change, meta));
      return;
    }
    lines.push('修改了 ' + escapeHtml(change.label) + '：' + editValuePairHtml(change.from, change.to));
  });
  return lines;
}
function renderEditActivityRow(event) {
  var record = event.entry.record;
  var author = escapeHtml(event.entry.author);
  var timeText = activityDisplayTime(event.time);
  var meta = event.entry.author + ' · ' + timeText;
  var source = record.source === 'chat'
    ? '<span class="tk-feed-edit-source">通过灵基会话' + (record.sessionTitle ? '「' + escapeHtml(record.sessionTitle) + '」' : '') + '</span>' : '';
  var lines = flattenEditLines(record.changes, meta);
  if (lines.length === 1) {
    return '<div class="tk-feed-activity-row tk-feed-activity-row--edit"><span class="tk-feed-activity-lead">' + EDIT_ICON + '</span>'
      + '<strong>' + author + '</strong>'
      + '<span class="tk-feed-activity-message tk-feed-edit-inline-msg">' + lines[0] + source + '</span>'
      + '<time>' + escapeHtml(timeText) + '</time></div>';
  }
  var visibleCount = 3;
  var hiddenCount = Math.max(0, lines.length - visibleCount);
  var itemsHtml = lines.map(function (line, idx) {
    return '<li class="tk-feed-edit-item"' + (idx >= visibleCount ? ' data-edit-extra hidden' : '') + '>' + line + '</li>';
  }).join('');
  var moreHtml = hiddenCount
    ? '<button type="button" class="tk-feed-edit-more" data-edit-more="' + hiddenCount + '">展开其余 ' + hiddenCount + ' 项</button>' : '';
  return '<div class="tk-feed-activity-row tk-feed-activity-row--edit"><span class="tk-feed-activity-lead">' + EDIT_ICON + '</span>'
    + '<strong>' + author + '</strong>'
    + '<span class="tk-feed-activity-message">修改了任务' + source + '</span>'
    + '<time>' + escapeHtml(timeText) + '</time></div>'
    + '<div class="tk-feed-edit-list-wrap"><ul class="tk-feed-edit-list">' + itemsHtml + '</ul>' + moreHtml + '</div>';
}

function taskActivityMessage(event) {
  var entry = event.entry;
  if (event.type === 'edit') {
    return '修改了任务：' + Array.from(new Set(entry.record.changes.map(function (change) { return change.label; }))).join('、');
  }
  if (event.type === 'status' && entry.message) return entry.message;
  if (event.type === 'status') return '状态从 ' + tkGetStatusName(entry.from) + ' 改为 ' + tkGetStatusName(entry.to);
  if (event.type === 'delivery') {
    if (entry.stageId === 'kickoff') return entry.creationStart ? '创建并启动了这个任务' : '创建了这个任务';
    if (entry.stageId === 'status-flow') return '状态从 ' + tkGetStatusName('backlog') + ' 改为 ' + tkGetStatusName('in_progress');
    if (entry.stageId === 'assignee') {
      var assigneeName = entry.text.match(/「([^」]+)」/)?.[1];
      return assigneeName ? '分配给 ' + assigneeName : '更改了负责人';
    }
    return entry.stage + ' · ' + entry.text;
  }
  if (entry.kind === 'flow' || (!entry.kind && entry.assignee)) {
    var flowMessage = '流转给 ' + tkGetPerson(entry.assignee).name;
    if (entry.fromStatus && entry.status && entry.fromStatus !== entry.status) {
      flowMessage = '状态从 ' + tkGetStatusName(entry.fromStatus) + ' 改为 ' + tkGetStatusName(entry.status) + '，' + flowMessage;
    }
    return flowMessage + (entry.text ? '：' + entry.text : '');
  }
  if (entry.kind === 'status' && entry.fromStatus) return '状态从 ' + tkGetStatusName(entry.fromStatus) + ' 改为 ' + tkGetStatusName(entry.status);
  return entry.text || '更新了任务';
}

export var _collapsedActivityIds = new Set();
export var _showOlderActivityIds = new Set();
var ACTIVITY_COLLAPSED_STORAGE_KEY = 'lingee_tasks_activity_collapsed';
var ACTIVITY_PREFERENCE_STORAGE_KEY = 'lingee_tasks_activity_collapsed_preference';
var activityCollapsedPreference = null;
/* 任务所属工作区（只读）：空间根下的任务属于与空间同名的工作区，显示空间名 */
/* 任务概览「代码仓库」（US-2026-114447，2026-12-28 方案 2 口径）：仅无关联仓库时隐藏；单仓与多仓均只读展示，默认工作仓排第一行，单仓与多仓均不显示「主仓 / 默认仓库」标签，附加仓按选择顺序排列；待合并态由 US-2026-027754 mergeRow 承接 */
var REPO_HANDOFF_LABELS = { committed:'已提交', unchanged:'未改动', failed:'待补齐' };
var REPO_BRANCH_ICON = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="5" r="2"/><circle cx="6" cy="19" r="2"/><circle cx="18" cy="8" r="2"/><path d="M6 7v10"/><path d="M18 10c0 4-6 3-12 7"/></svg>';
function formatTaskOverviewTime(value) {
  var text = String(value || '').trim();
  if (!text) return '—';
  var matched = text.match(/^(\d{4}-\d{2}-\d{2})[T\s](\d{2}:\d{2})/);
  return matched ? matched[1] + ' ' + matched[2] : text;
}
function repoDisplayName(repo) {
  var name = String(repo && repo.name || '').trim();
  if (name) return name;
  return String(repo && (repo.repo || repo.repoKey) || '').trim().replace(/\/+$/, '').split('/').pop().replace(/\.git$/, '');
}
function orderedTaskRepos(t, repos) {
  var selectedOrder = Array.isArray(t.repositoryKeys) && !t.reposSnapshot?.length ? t.repositoryKeys : [];
  return repos.slice().map(function (repo, index) {
    var key = repo.repoKey || repo.key;
    var order = selectedOrder.indexOf(key);
    return { repo: repo, rank: repo.primary ? 0 : repo.isDefault ? 1 : 2, order: order >= 0 ? order : selectedOrder.length + index };
  }).sort(function (a, b) { return a.rank - b.rank || a.order - b.order; }).map(function (item) { return item.repo; });
}
function safeRepoUrl(repo) {
  var raw = String(repo && repo.repo || '').trim();
  if (!/^https?:\/\//i.test(raw)) return '';
  try {
    var parsed = new URL(raw);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.href : '';
  } catch (e) {
    return '';
  }
}
function taskReposRow(t) {
  if (pageState.taskDetailVersion === 'latest' && t.status === 'done' && t.pendingMerge?.repos?.length) return '';
  var rawRepos = buildTaskRepos(t, tkProjectById(t.project));
  if (!rawRepos.length) return '';
  var repos = orderedTaskRepos(t, rawRepos);
  var started = !!(t.reposSnapshot?.length || t.repoSnapshot), branch = 'kteam/' + t.project + '/' + String(t.code || t.id);
  return '<div class="tk-prop-row tk-prop-row--repos"><span>代码仓库</span><ul class="tk-prop-val tk-task-repos">' + repos.map(function (repo) {
    var address = String(repo && repo.repo || '').trim();
    var label = address || repoDisplayName(repo);
    var href = safeRepoUrl(repo);
    var nameHtml = href
      ? '<a class="tk-task-repo-link" href="' + escapeHtml(href) + '" target="_blank" rel="noopener noreferrer" title="' + escapeHtml(address) + '">' + escapeHtml(label) + '</a>'
      : '<strong title="' + escapeHtml(address || label) + '">' + escapeHtml(label) + '</strong>';
    var baseBranch = (!t.reposSnapshot?.length && t.repoSnapshot?.repoKey === (repo.repoKey || repo.key) && t.repoSnapshot.baseBranch) || repo.baseBranch;
    var detail = started ? branch + ' → ' + baseBranch : baseBranch;
    var branchHtml = detail
      ? '<span class="tk-task-repo-branch" title="' + escapeHtml(detail) + '">' + REPO_BRANCH_ICON + '<span class="tk-task-repo-branch-text">' + escapeHtml(detail) + '</span></span>'
      : '';
    return '<li class="tk-task-repo">' + nameHtml
      + branchHtml + '</li>';
  }).join('') + '</ul></div>';
}
/* 阶段卡片里按仓库显示本阶段的交接结果；有待补齐的仓库时，当前待评审阶段提供「重试提交」，只重试失败项 */
function renderStageRepoHandoff(task, stage, isCurrent) {
  var repos = task.reposSnapshot || [], handoff = task.repoHandoffs?.[stage.id];
  if (repos.length < 2 || !handoff) return '';
  var failed = repos.some(function (repo) { return handoff.repos?.[repo.repoKey]?.state === 'failed'; });
  return '<div class="tk-stage-repos"><ul>' + repos.map(function (repo) {
    var row = handoff.repos?.[repo.repoKey] || {}, handoffState = row.state || 'unchanged';
    var text = REPO_HANDOFF_LABELS[handoffState] + (row.commit && handoffState !== 'failed' ? ' · ' + row.commit : '');
    return '<li class="is-' + handoffState + '" title="' + escapeHtml(row.reason || repo.repo) + '"><span>' + escapeHtml(repo.name) + '</span><em>' + escapeHtml(text) + '</em></li>';
  }).join('') + '</ul>' + (failed && isCurrent && task.status === 'in_review' ? '<button type="button" class="tk-stage-repos-retry" data-action="repo-handoff-retry">重试提交</button>' : '') + '</div>';
}
function renderStageArtifactGroups(task, stageArtifacts, deliveryId, isCurrentStage) {
  var opts = { deliveryId: deliveryId, canRetry: isCurrentStage !== false && task.status !== 'done' };
  var repos = task.reposSnapshot || [];
  if (repos.length < 2) {
    var docItems = stageArtifacts.filter(function (a) { return !isCodeArtifact(a); });
    var codeItems = stageArtifacts.filter(isCodeArtifact);
    if (docItems.length && codeItems.length) {
      return '<div class="tk-artifact-repo-group"><p class="tk-artifact-repo-name">文档产物</p><div class="tk-artifacts-list">' + docItems.map(function (a) { return renderTaskArtifact(a, opts); }).join('') + '</div></div>'
        + '<div class="tk-artifact-repo-group"><p class="tk-artifact-repo-name">代码产物</p><div class="tk-artifacts-list">' + codeItems.map(function (a) { return renderTaskArtifact(a, opts); }).join('') + '</div></div>';
    }
    return '<div class="tk-artifacts-list">' + stageArtifacts.map(function (a) { return renderTaskArtifact(a, opts); }).join('') + '</div>';
  }
  return repos.map(function (repo) {
    var rows = stageArtifacts.filter(function (artifact) { return (artifact.repoKey || (repos.find(function (r) { return r.isDefault; }) || repos[0]).repoKey) === repo.repoKey; });
    return rows.length ? '<div class="tk-artifact-repo-group"><p class="tk-artifact-repo-name">' + escapeHtml(repo.name) + '</p><div class="tk-artifacts-list">' + rows.map(function (a) { return renderTaskArtifact(a, opts); }).join('') + '</div></div>' : '';
  }).join('');
}
function workspacePathRow(t) {
  var project = tkProjectById(t.project);
  var names = !project ? [] : t.workspaceId ? wsPathNames(project, t.workspaceId) : project.wsHost ? [] : [project.name];
  return names.length ? '<div class="tk-prop-row"><span>所属空间</span><span class="tk-prop-val" title="' + escapeHtml(names.join(' › ')) + '">' + escapeHtml(names.join(' › ')) + '</span></div>' : '';
}


export function restoreCollapsedActivity() {
  try {
    var preference = localStorage.getItem(ACTIVITY_PREFERENCE_STORAGE_KEY);
    activityCollapsedPreference = preference === 'true' ? true : preference === 'false' ? false : null;
    var saved = JSON.parse(localStorage.getItem(ACTIVITY_COLLAPSED_STORAGE_KEY) || '[]');
    if (Array.isArray(saved)) _collapsedActivityIds = new Set(saved.filter(Number.isInteger));
  } catch (e) { /* 本地存储不可用时使用当前页面状态 */ }
}
export function toggleCollapsedActivity(taskId) {
  var collapsed = !(activityCollapsedPreference ?? _collapsedActivityIds.has(taskId));
  activityCollapsedPreference = collapsed;
  if (collapsed) _collapsedActivityIds.add(taskId);
  else _collapsedActivityIds.delete(taskId);
  try {
    localStorage.setItem(ACTIVITY_PREFERENCE_STORAGE_KEY, String(collapsed));
    localStorage.setItem(ACTIVITY_COLLAPSED_STORAGE_KEY, JSON.stringify(Array.from(_collapsedActivityIds)));
  } catch (e) { /* 本地存储不可用时仍保留当前会话选择 */ }
  return collapsed;
}
var ACTIVITY_VISIBLE_LIMIT = 8;

function renderTaskSystemFeedGroup(events, isLatest, taskId) {
  var id = String(taskId);
  var expanded = !(activityCollapsedPreference ?? _collapsedActivityIds.has(taskId));
  var count = events.length;
  var activityTitle = pageState.taskDetailVersion === 'latest' ? '操作记录' : count + ' 条操作记录';
  if (!expanded) {
    return '<div class="tk-feed-activity-block" data-activity-id="' + id + '">'
      + '<button type="button" class="tk-feed-activity-toggle" data-activity-toggle="' + id + '" aria-expanded="false"><svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.7"><path d="m6 3 5 5-5 5"/></svg>'
      + '<span>' + activityTitle + '</span></button></div>';
  }
  var hiddenOlder = isLatest && !_showOlderActivityIds.has(id) && count > ACTIVITY_VISIBLE_LIMIT
    ? count - ACTIVITY_VISIBLE_LIMIT : 0;
  var visible = hiddenOlder > 0 ? events.slice(-ACTIVITY_VISIBLE_LIMIT) : events;
  var showHeader = hiddenOlder === 0;
  return '<div class="tk-feed-activity-block" data-activity-id="' + id + '">'
    + (showHeader ? '<button type="button" class="tk-feed-activity-toggle" data-activity-toggle="' + id + '" aria-expanded="true"><svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.7"><path d="m3 6 5 5 5-5"/></svg><span>' + activityTitle + '</span></button>' : '')
    + (hiddenOlder > 0 ? '<button type="button" class="tk-feed-activity-toggle tk-feed-activity-more" data-activity-older="' + id + '"><svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.7"><path d="m6 3 5 5-5 5"/></svg><span>显示更多旧动态（' + hiddenOlder + ' 条）</span></button>' : '')
    + '<div class="tk-feed-activity-rows">'
    + visible.map(function (event) {
      if (event.type === 'edit') return renderEditActivityRow(event);
      var entry = event.entry;
      var author = event.type === 'delivery' || event.type === 'status' ? entry.author : entry.author || tkGetPerson(entry.authorId).name;
      var message = taskActivityMessage(event);
      return '<div class="tk-feed-activity-row"><span class="tk-feed-activity-lead">' + feedLeadIcon(event) + '</span>'
        + '<strong>' + escapeHtml(author) + '</strong><span class="tk-feed-activity-message" title="' + escapeHtml(message) + '">' + escapeHtml(message) + '</span>'
        + '<time>' + escapeHtml(activityDisplayTime(event.time)) + '</time></div>';
    }).join('') + '</div></div>';
}

function renderAgentStageComment(task, entry) {
  var expert = EXPERTS.find(function (item) { return item.id === entry.expertId; });
  var showRunFeedback = !!entry.run;
  return '<article class="tk-feed-card tk-feed-card--agent is-' + entry.state + '" aria-label="智能体执行：' + escapeHtml(entry.stage) + '">'
    + '<header class="tk-feed-card-head tk-feed-card-head--agent"><img class="tk-feed-avatar tk-feed-avatar--agent" src="' + escapeHtml(xav(expert?.k)) + '" alt="">'
    + '<strong>' + escapeHtml(entry.author) + '</strong><span class="tk-feed-run-stage">· ' + escapeHtml(entry.stage) + '</span><time>' + escapeHtml(activityDisplayTime(entry.createdAt)) + '</time></header>'
    + '<div class="tk-feed-card-content">'
    + (showRunFeedback ? renderTaskRunFeedback(entry.run) : '')
    + '<p>' + escapeHtml(entry.text) + '</p>'
    + (entry.artifacts && entry.artifacts.length ? '<div class="tk-delivery-artifacts"><div class="tk-artifacts-list">'
      + entry.artifacts.map(renderTaskArtifact).join('') + '</div></div>' : '')
    + '</div></article>';
}
function renderTaskComments(t) {
  var comments = (t.comments || []).filter(entry => entry.kind !== 'agent-run' && entry.kind !== 'flow' && entry.kind !== 'status' && !(!entry.kind && entry.assignee)
    && !(entry.kind === 'comment' && entry.text === '已提交重试，保留上次失败运行记录。')
    && !(entry.kind === 'flow' && entry.author && (t.statusHistory || []).some(change => (change.message?.includes('已自动通过') || (change.actorKind === 'agent' && change.message?.includes('执行完成'))) && change.time === entry.createdAt)));
  var project = tkProjectById(t.project);
  var activity = createDeliveryActivity(t, project, {
    creator:tkGetPerson(t.createdBy).name,
    blockedReason:t.blockedRun?.reason,
    assigneeName:tkGetPerson(t.assignee).name,
  });
  var latestLayout = pageState.taskDetailVersion === 'latest';
  var deliveredStages = new Map(activity.filter(function (entry) {
    return entry.expertId && (entry.state === 'done' || (latestLayout && entry.state === 'review'));
  }).map(function (entry) { return [entry.stageId, entry]; }));
  var artifacts = tkGetTaskArtifacts(t).filter(function (artifact) { return deliveredStages.has(artifact.stageId); }).map(function (artifact) {
    return latestLayout ? Object.assign({}, artifact, {author:deliveredStages.get(artifact.stageId).author}) : artifact;
  });
  var reportHtml = renderDemoReviewReport(t, artifacts) + renderDemoBlockedRun(t, artifacts) + renderDemoCompletedRun(t, artifacts);
  var events = activity.filter(function (entry) {
    return !['status-flow','assignee'].includes(entry.stageId) && entry.state !== 'blocked';
  }).map(function (entry, index) {
    if (entry.stageId === 'kickoff') entry = {...entry,time:t.createdAt || entry.time,creationStart:!!t.createdAndStarted};
    return { type:'delivery', time:entry.time, index:index, entry:entry };
  }).concat(taskStatusActivityEvents(t, activity).map(function (event, index) {
    return Object.assign({index:activity.length + index}, event);
  }), comments.map(function (entry, index) {
    if (entry.kind === 'agent-run') entry = {...entry, author:(entry.author === '执行智能体' || entry.author?.includes('、')) ? taskStageAgentName(t, entry.stageId) : entry.author, text:(entry.text || '').replace(/（第 \d+ 次）$/, '')};
    return { type:'comment', time:entry.createdAt || '', index:activity.length + 10 + index, entry:entry };
  })).sort(function (left, right) {
    return String(left.sortTime || left.time).localeCompare(String(right.sortTime || right.time)) || left.index - right.index;
  });
  if (!events.length) return latestLayout ? '<div class="tk-feed">' + renderTaskDeliveryOverview(t, activity, artifacts, '', 0, reportHtml) + '<div class="tk-drawer-comments-empty">暂无操作记录</div></div>' : reportHtml || '<div class="tk-drawer-comments-empty">暂无动态</div>';
  var sections = [];
  events.forEach(function (event) {
    var isAgent = event.type === 'delivery' && event.entry.expertId;
    var isAgentComment = event.type === 'comment' && event.entry.kind === 'agent-stage';
    var isComment = event.type === 'comment' && event.entry.kind === 'comment';
    if (!isAgent && !isAgentComment && !isComment) {
      var previous = sections[sections.length - 1];
      if (previous?.kind === 'system') previous.events.push(event);
      else sections.push({ kind:'system', events:[event] });
    } else if (isAgentComment) {
      sections.push({ kind:'agent-stage', event:event });
    } else sections.push({ kind:isAgent ? 'agent' : 'comment', event:event });
  });
  var stageSections = sections.filter(function (section) { return section.kind === 'agent'; });
  var stageHistoryHtml = stageSections.length && !latestLayout
    ? '<div id="tkStageHistory" class="tk-feed-stage-history" hidden><div class="tk-feed-stage-history-content">'
      + stageSections.map(function (section) { return renderTaskAgentFeedEntry(t, section.event.entry, artifacts); }).join('') + '</div></div>' : '';
  var systemEvents = sections.filter(function (section) { return section.kind === 'system'; }).flatMap(function (section) { return section.events; });
  var commentsHtml = sections.filter(function (section) { return section.kind === 'comment'; }).map(function (section) { return renderTaskHumanFeedEntry(section.event); }).join('');
  var agentStageHtml = sections.filter(function (section) { return section.kind === 'agent-stage'; }).map(function (section) { return renderAgentStageComment(t, section.event.entry); }).join('');
  return '<div class="tk-feed" aria-label="任务动态">' + renderTaskDeliveryOverview(t, activity, artifacts, stageHistoryHtml, stageSections.length, reportHtml)
    + agentStageHtml + commentsHtml + (systemEvents.length ? renderTaskSystemFeedGroup(systemEvents, false, t.id) : '') + '</div>';
}

/* 流转操作记录：kind 为 'flow'；历史数据没有 kind，用 assignee 字段识别。 */
function isFlowRecord(entry) {
  return entry && (entry.kind === 'flow' || (!entry.kind && entry.assignee));
}
function flowRecordAction(entry) {
  var action = '将任务流转给「' + tkGetPerson(entry.assignee).name + '」';
  if (entry.fromStatus && entry.status && entry.fromStatus !== entry.status) {
    action = '状态从「' + tkGetStatusName(entry.fromStatus) + '」变更为「' + tkGetStatusName(entry.status) + '」，并流转给「' + tkGetPerson(entry.assignee).name + '」';
  }
  return entry.text ? action + '：' + entry.text : action;
}
function renderTaskChangelog(t) {
  var entries = [{
    time: t.createdAt || (t.createDate + ' 09:30'),
    user: tkGetPerson(t.createdBy).name,
    action: '创建了任务',
  }];
  (t.statusHistory || []).forEach(function (change) {
    entries.push({
      time: change.time,
      user: change.author || tkGetPerson(change.authorId).name,
      action: change.message || '状态从「' + tkGetStatusName(change.from) + '」变更为「' + tkGetStatusName(change.to) + '」',
    });
  });
  (t.comments || []).forEach(function (entry) {
    if (!isFlowRecord(entry)) return;
    entries.push({ time: entry.createdAt, user: tkGetPerson(entry.authorId).name, action: flowRecordAction(entry) });
  });
  entries.sort(function (left, right) { return String(left.time).localeCompare(String(right.time)); });
  return entries.map(function (entry) {
    return '<div class="tk-drawer-changelog-item"><span class="tk-drawer-changelog-time">' + escapeHtml(activityDisplayTime(entry.time)) + '</span><span class="tk-drawer-changelog-user">' + escapeHtml(entry.user) + '</span>' + escapeHtml(entry.action) + '</div>';
  }).join('');
}

export function taskCommentTimestamp() {
  var now = new Date();
  function pad(value) { return String(value).padStart(2, '0'); }
  return now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate()) + ' '
    + pad(now.getHours()) + ':' + pad(now.getMinutes()) + ':' + pad(now.getSeconds());
}

export function openTaskDetail(taskId) { openDrawer(Number(taskId)); }
export function openTaskDetailFromSession(taskId) { openDrawer(Number(taskId)); }

/* 管理板块等其他页面：任务页不可见时，把详情抽屉临时挂到 body 上侧滑展开，关闭后放回任务页。 */
export function openTaskDetailFloating(taskId) {
  var drawer = els.tkDrawer, away = els.tkDrawerClickaway;
  if (!pageState.drawerHome && drawer.parentElement && drawer.parentElement.id !== 'chatDocViewerBody' && drawer.parentElement !== document.body) {
    pageState.drawerHome = { parent: drawer.parentElement, next: drawer.nextSibling, awayParent: away.parentElement, awayNext: away.nextSibling };
    document.body.appendChild(away);
    document.body.appendChild(drawer);
  }
  pageState.drawerFloating = true;
  openDrawer(Number(taskId));
}
/* 管理板块只读详情里的唯一按钮：放回任务页，切到开发页签并打开同一条任务，业务操作在那边做。 */
export function jumpFloatingDrawerToDev(taskId) {
  restoreDrawerHome();
  setChannel('dev');
  /* 与点侧栏「协作开发」同一路径：进入协作开发的「任务」页签（任务页嵌在协作开发里） */
  var collabNav = Array.from(document.querySelectorAll('.sb-scroll .nav-item')).find(function (item) {
    return !item.classList.contains('mgr-nav-item') && !item.classList.contains('work-nav-item') && item.textContent.trim().indexOf('协作开发') === 0;
  });
  if (collabNav) collabNav.click(); else { showView('tasks'); setNavActive('任务'); }
  openDrawer(taskId);
}
function restoreDrawerHome() {
  var home = pageState.drawerHome;
  pageState.drawerFloating = false;
  els.tkDrawer.classList.remove('tk-drawer--viewonly');
  if (!home) return;
  pageState.drawerHome = null;
  home.parent.insertBefore(els.tkDrawer, home.next && home.next.parentNode === home.parent ? home.next : null);
  home.awayParent.insertBefore(els.tkDrawerClickaway, home.awayNext && home.awayNext.parentNode === home.awayParent ? home.awayNext : null);
}

export function openDrawer(taskId) {
  closeTaskLabelPicker();
  var t = tkGetTasks().find(function (x) { return x.id === taskId; });
  if (!t) return;
  if (!drawerCanView(t)) { toast('未参与该任务，无法查看', 'warning'); return; }
  pageState.lastOpenedTaskId = taskId;
  if (pageState.flowAssigneeDraft.taskId !== taskId) {
    var savedAssignee = tkPeopleInProject(t.project).some(function (person) { return person.id === t.flowAssignee; }) ? t.flowAssignee : '';
    pageState.flowAssigneeDraft = { taskId: taskId, assigneeId: savedAssignee };
  }
  if (state.drawerTaskId !== taskId) closeDocPreview();
  state.drawerTaskId = taskId;
  els.tkDrawer.setAttribute('data-task-id', String(taskId));
  var person = tkGetPerson(t.assignee);
  var creator = tkGetPerson(t.createdBy);
  var statusOpts = TK_STATUSES.map(function (s) { return { value: s.id, label: s.name }; });
  var priOpts = TK_PRIORITIES.map(function (p) { return { value: p.id, label: p.name }; });
  var peopleOpts = tkPeopleInProject(t.project).map(function (p) { return { value: p.id, label: p.name }; });
  var projOpts = tkProjectsForCurrentUser().map(function (p) { return { value: p.id, label: p.name }; });
  els.tkDrawerTitle.textContent = t.title;
  els.tkDrawerCode.textContent = t.code;
  els.tkDrawer.classList.toggle('tk-drawer--latest', pageState.taskDetailVersion === 'latest');
  els.tkDrawer.setAttribute('data-detail-version', pageState.taskDetailVersion);
  els.tkDrawerTitle.title = '双击编辑标题';
  renderTaskStartAction();
  if (t.freeFlow) {
    els.tkDrawer.onpaste = null;
    closeDocPreview();
    mountFreeFlow(els.tkDrawerBody, t, flow => {
      const status = { ready:'backlog', waiting:'backlog', running:'in_progress', review:'in_review', done:'done' }[flow.phase];
      tkUpdateTask(t.id, { freeFlow: flow, status });
    }, pageState.drawerFloating || t.assignee !== tkCurrentUserId(), openDocPreview, closeDocPreview);
    return revealTaskDrawer(taskId);
  }
  var _savedDetailsOpen = Array.from(els.tkDrawerBody.querySelectorAll('details')).map(function (d) { return d.open; });
  els.tkDrawerBody.innerHTML =
    '<div class="tk-drawer-main"><div class="tk-drawer-main-inner">' +
      '<div class="tk-drawer-tabs">' +
        '<button type="button" class="tk-drawer-tab active" data-tab="info">基础信息</button>' +
        '<button type="button" class="tk-drawer-tab" data-tab="changelog">变更日志</button>' +
      '</div>' +
      '<div class="tk-drawer-tab-content active" data-tab-content="info">' +
        '<div class="tk-drawer-desc" contenteditable="true" data-field="desc">' + escapeHtml(t.desc || '点击添加描述…') + '</div>' +
        '<div class="tk-drawer-attachments">' +
          '<div class="tk-attach-dropzone" id="tkAttachDropzone" role="button" tabindex="0" data-tooltip="添加附件（支持粘贴、拖拽）" aria-label="添加附件（支持粘贴、拖拽）">' +
            '<input type="file" id="tkAttachInput" multiple style="display:none">' +
            '<svg class="tk-attach-btn-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>' +
          '</div>' +
          '<div class="tk-attach-list" id="tkAttachList">' + taskAttachmentRows(t.attachments || []) + '</div>' +
        '</div>' +
        '<div class="tk-drawer-comments"><div class="tk-drawer-comments-head"><div class="tk-drawer-comments-title">执行计划</div></div>' +
          renderTaskComments(t) +
        '</div>' +
      '</div>' +
      '<div class="tk-drawer-tab-content" data-tab-content="changelog" hidden>' +
        '<div class="tk-drawer-changelog-list">' + renderTaskChangelog(t) + '</div>' +
      '</div>' +
    '</div></div>' +
    '<div class="tk-drawer-sidebar" id="tkDrawerSidebar">' +
      '<div class="tk-drawer-prop-list" id="tkDrawerPropList">' +
        propPicker('状态', t.status, statusOpts) +
        propPicker('处理人', t.assignee, peopleOpts) +
        propPicker('项目', t.project, projOpts) +
        workspacePathRow(t) +
        taskReposRow(t) +
        (pageState.taskDetailVersion === 'latest' ? '<div class="tk-prop-row"><span>任务类型</span><span class="tk-prop-val">' + escapeHtml(taskTypeLabel(t.issueType || (t.labels?.includes('缺陷') ? '缺陷' : '需求'))) + '</span></div>' : '') +
        propPicker('优先级', t.priority, priOpts) +
        propPicker('截止日期', t.dueDate, null, true) +
        '<div class="tk-prop-row"><span>标签</span>' + renderTaskLabelTrigger(t) + '</div>' +
      '</div>' +
      '<div class="tk-prop-row"><span>创建者</span><span class="tk-prop-val">' + escapeHtml(creator.name) + '</span></div>' +
      '<div class="tk-prop-row"><span>创建时间</span><span class="tk-prop-val">' + escapeHtml(t.createdAt || t.createDate) + '</span></div>' +
      '<div class="tk-prop-row"><span>更新时间</span><span class="tk-prop-val">' + escapeHtml(t.updatedAt || t.createdAt || t.createDate) + '</span></div>' +
    '</div>';
  if (pageState.taskDetailVersion === 'latest') {
    var mainInner = els.tkDrawerBody.querySelector('.tk-drawer-main-inner');
    var sidebar = els.tkDrawerBody.querySelector('#tkDrawerSidebar');
    els.tkDrawerBody.querySelector('.tk-drawer-tabs')?.remove();
    els.tkDrawerBody.querySelector('[data-tab-content="changelog"]')?.remove();
    sidebar.querySelectorAll('.tk-prop-row').forEach(function (row) {
      if (['处理人', '创建者', '创建时间', '截止日期', '更新时间', '标签'].includes(row.querySelector('span')?.textContent?.trim())) row.remove();
    });
    els.tkDrawerBody.querySelectorAll('[data-action="blocked-retry"]').forEach(function (button) { button.remove(); });
    mainInner.prepend(sidebar);
    var overviewHeading = document.createElement('h4');
    overviewHeading.className = 'tk-figma-overview-heading';
    overviewHeading.textContent = '任务概览';
    /* 分区名称与客户端一致：任务概览 / 执行阶段 / 操作记录（2026-11-25） */
    mainInner.querySelector('.tk-drawer-comments-title').textContent = '执行阶段';
    var propList = sidebar.querySelector('#tkDrawerPropList');
    var rows = Array.from(propList.querySelectorAll('.tk-prop-row'));
    ['项目', '状态', '任务类型', '优先级'].forEach(function (label) {
      var row = rows.find(function (item) { return item.querySelector('span')?.textContent?.trim() === label; });
      if (row) {
        propList.append(row);
        if (label === '项目') { row.remove(); return; }
      }
    });
    var createdTimeText = formatTaskOverviewTime(t.createdAt || t.createDate);
    var creatorText = t.createdBy ? (String(creator?.name || '').trim() || '—') : (String(t.creatorName || '').trim() || '—');
    var createdAtRow = document.createElement('div');
    createdAtRow.className = 'tk-prop-row';
    createdAtRow.innerHTML = '<span>创建时间</span><span class="tk-prop-val tk-prop-val--tabular" title="' + escapeHtml(createdTimeText) + '">' + escapeHtml(createdTimeText) + '</span>';
    var creatorRow = document.createElement('div');
    creatorRow.className = 'tk-prop-row';
    creatorRow.innerHTML = '<span>创建人</span><span class="tk-prop-val" title="' + escapeHtml(creatorText) + '">' + escapeHtml(creatorText) + '</span>';
    propList.append(createdAtRow, creatorRow);
    sidebar.prepend(overviewHeading);
    var reposRow = propList.querySelector('.tk-prop-row--repos');
    if (reposRow) sidebar.append(reposRow);
    var description = mainInner.querySelector('.tk-drawer-desc');
    var descriptionRow = document.createElement('div');
    descriptionRow.className = 'tk-figma-description-row';
    descriptionRow.innerHTML = '<span>描述</span>';
    descriptionRow.append(description);
    sidebar.append(descriptionRow);
    if (t.status === 'done' && t.pendingMerge?.repos?.length) {
      const mergeRow = document.createElement('div');
      mergeRow.className = 'tk-figma-merge-row';
      const pending = t.pendingMerge;
      const completed = pending.completed || [];
      const repository = (repo,done) => {
        const name = escapeHtml(repo.name || repo.repo);
        const branch = escapeHtml(repo.branch + ' → ' + repo.target);
        return '<div class="tk-merge-repository">'
          + '<div class="tk-merge-path"><strong title="' + name + '">' + name + '</strong>'
          + '<span title="' + branch + '">' + branch + '</span></div>'
          + (done ? '<small>已合并</small>' : '') + '</div>';
      };
      mergeRow.innerHTML = '<span class="tk-merge-meta">代码仓库</span>'
        + '<div class="tk-figma-merge-value">'
        + pending.repos.map(repo => repository(repo,false)).join('')
        + completed.map(repo => repository(repo,true)).join('')
        + '</div><span class="tk-pending-merge-badge"' + (pending.docsOnly ? ' title="仅剩过程文档"' : '') + '>待合并</span>';
      sidebar.append(mergeRow);
    }
  }
  var _newDetails = els.tkDrawerBody.querySelectorAll('details');
  _savedDetailsOpen.forEach(function (open, i) { if (open && _newDetails[i]) _newDetails[i].open = true; });
  /* 抽屉重渲染会清掉预览面板 DOM，重挂面板恢复当前产物。 */
  if (pageState.docPreviewArtifact) renderDocPreviewPanel();
  /* 附件上传初始化 */
  (function(){
    var dz = els.tkDrawerBody.querySelector('#tkAttachDropzone');
    var fi = els.tkDrawerBody.querySelector('#tkAttachInput');
    var al = els.tkDrawerBody.querySelector('#tkAttachList');
    if (!dz || !fi || !al) return;
    al.addEventListener('click', function(event) {
      const button = event.target.closest('[data-task-attachment-download]');
      const attachment = (t.attachments || []).find(item => item.id === button?.dataset.taskAttachmentDownload);
      if (attachment) void downloadTaskAttachment(attachment);
    });
    function renderFiles(files) {
      Array.prototype.forEach.call(files, function(f) {
        var item = document.createElement('div');
        item.className = 'tk-attach-item';
        var sz = f.size < 1024 ? f.size + 'B' : f.size < 1048576 ? (f.size/1024).toFixed(1)+'KB' : (f.size/1048576).toFixed(1)+'MB';
        item.innerHTML = '<span class="tk-attach-item-icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg></span><span class="tk-attach-item-name">' + escapeHtml(f.name) + '</span>' + (sz ? '<span class="tk-attach-item-size">' + sz + '</span>' : '') + '<button class="tk-attach-item-btn" data-tooltip="预览" aria-label="预览"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg></button><button class="tk-attach-item-btn" data-tooltip="下载" aria-label="下载"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg></button><button class="tk-attach-item-btn tk-attach-item-remove" data-attach-remove data-tooltip="删除" aria-label="删除">' + DELETE_ICON + '</button>';
        item.querySelector('[aria-label="下载"]').addEventListener('click', () => downloadTaskAttachment({file:f, name:f.name}));
        al.appendChild(item);
      });
    }
    fi.onchange = function() { renderFiles(fi.files); fi.value=''; };
    dz.onkeydown = function(e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fi.click(); }
    };
    dz.ondragover = function(e) { e.preventDefault(); dz.classList.add('dragover'); };
    dz.ondragleave = function() { dz.classList.remove('dragover'); };
    dz.ondrop = function(e) { e.preventDefault(); dz.classList.remove('dragover'); renderFiles(e.dataTransfer.files); };
    els.tkDrawer.onpaste = function(e) {
      if (e.target.closest('input, textarea, [contenteditable="true"]')) return;
      var files = Array.from((e.clipboardData && e.clipboardData.items) || []).map(function(item) {
        return item.kind === 'file' ? item.getAsFile() : null;
      }).filter(Boolean);
      if (files.length) { e.preventDefault(); renderFiles(files); }
    };
  })();
  revealTaskDrawer(taskId);
}

function revealTaskDrawer(taskId) {
  clearTimeout(pageState.drawerCloseTimer);
  cancelAnimationFrame(pageState.drawerOpenFrame);
  els.tkDrawer.classList.remove('hidden');
  if (state.viewMode === 'split') {
    els.tkDrawer.classList.add('show');
    syncDrawerClickaway();
    els.tkSplitEmpty.classList.add('hidden');
    els.tkListBody.querySelectorAll('tr[data-task-id]').forEach(function (row) {
      row.classList.toggle('detail-active', row.getAttribute('data-task-id') === String(taskId));
    });
    return;
  }
  pageState.drawerOpenFrame = requestAnimationFrame(function () {
    els.tkDrawer.classList.add('show');
    syncDrawerClickaway();
  });
}

/* 「查看产物」：打开详情并展开各阶段已产出的文档，直接定位到执行计划。 */
export function openDrawerArtifacts(taskId) {
  openDrawer(taskId);
  els.tkDrawerBody.querySelectorAll('[data-stage-detail-toggle][aria-expanded="false"]').forEach(function (button) { button.click(); });
  els.tkDrawerBody.querySelector('.tk-feed-stage-table')?.scrollIntoView({ block:'start' });
}
export function closeDrawer() {
  closeDocPreview();
  closeTaskLabelPicker();
  closeMentionPanel();
  document.querySelectorAll('.tk-drawer-more-menu').forEach(function (m) { m.remove(); });
  els.tkDrawerMore.setAttribute('aria-expanded', 'false');
  pageState.flowAssigneeDraft = { taskId: null, assigneeId: '' };
  pageState.flowAssigneeDraft = { taskId: null, assigneeId: '' };
  pageState.lastOpenedTaskId = null;
  cancelAnimationFrame(pageState.drawerOpenFrame);
  els.tkDrawer.classList.remove('show');
  syncDrawerClickaway();
  clearTimeout(pageState.drawerCloseTimer);
  if (state.viewMode === 'split') {
    els.tkDrawer.classList.add('hidden');
    els.tkSplitEmpty.classList.remove('hidden');
    els.tkListBody.querySelectorAll('tr.detail-active').forEach(function (row) { row.classList.remove('detail-active'); });
    state.drawerTaskId = null;
    restoreDrawerHome();
    return;
  }
  pageState.drawerCloseTimer = setTimeout(function () {
    els.tkDrawer.classList.add('hidden');
    restoreDrawerHome();
  }, 250);
  state.drawerTaskId = null;
}
