import { freeBadge } from './page/free-flow.js';
import { tkIsMyStageDone, tkCanStartTask, tkCurrentStageHandlerId, tkCurrentUserId, tkGetPerson, tkGetStatusName } from './data.js';
import { taskExecutionStages } from './task-execution.js';
import { taskConversationNeedsReply, taskConversationQuestion } from '../composer.js';

/* 任务列表卡片与详情主操作共用的「轮到谁」判定。
   同一条任务对不同登录人展示不同：当前阶段处理人看到可操作的卡片，其他人只能查看进展。
   action 取值：start 开始执行 / review 评审产物 / reply 回答提问 / retry 重试 / detail 查看会话 / artifacts 查看产物。 */
function currentStageName(task) {
  var plan = Array.isArray(task.executionPlan) ? task.executionPlan : [];
  var stage = plan.find(function (row) { return row.id === task.executionStageId; })
    || plan.find(function (row) { return row.status !== 'done'; });
  if (stage) return stage.title || stage.workType || '';
  return taskExecutionStages(task).find(function (row) { return row.id === task.executionStageId; })?.name || '';
}

/* 方案 A：不改云端状态机、不新增独立「待合并」看板列，任务归列沿用原有规则，未合代码以「待合并」标签与详情「AI 合并」透出。 */
export function deliveryCard() {
  return null;
}

export function taskListKind(task) {
  if (task.freeFlow) {
    const flow = task.freeFlow;
    const done = flow.phase === 'done';
    const mine = !done && task.assignee === tkCurrentUserId();
    return {kind:done?'done':flow.phase==='running'?'running':'waiting', badge:freeBadge(flow), hint:flow.summary, action:'free', label:'查看任务', primary:mine, needsMe:mine && flow.phase !== 'running'};
  }
  if (deliveryCard(task)) return deliveryCard(task);
  var me = tkCurrentUserId();
  var handlerId = tkCurrentStageHandlerId(task);
  var mine = !!me && handlerId === me;
  var stage = currentStageName(task);
  var quoted = stage ? '「' + stage + '」' : '';
  var handler = handlerId ? tkGetPerson(handlerId).name : '';
  var waitingName = handler && handler !== '未分配' ? handler : '他人';
  var status = task.status;
  var reason = status === 'blocked' ? String(task.blockedRun?.reason || '').trim() : '';

  if (status === 'done') return { kind:'done', badge:'已完成', hint:'全部阶段已交付', action:'artifacts', label:'查看产物', needsMe:false };
  if (status === 'backlog' && mine && tkCanStartTask(task)) {
    return { kind:'start', badge:'待开始', hint:'轮到你开始执行' + quoted, action:'start', label:'交给AI执行', primary:true, needsMe:true };
  }
  if (status === 'in_review' && mine) {
    return { kind:'review', badge:'待评审', hint:'智能体团队已提交' + quoted + '产物，等待你确认', action:'review', label:'评审产物', primary:true, needsMe:true };
  }
  if (status === 'in_progress' && taskConversationNeedsReply(task, true)) {
    var question = taskConversationQuestion(task);
    var canReply = mine;
    return { kind:'question', badge:'待回答', hint:'AI 正在等你回答' + (question ? '：' + question : ''), action:canReply ? 'reply' : 'detail', label:canReply ? '回答问题' : '查看会话', primary:canReply, needsMe:canReply };
  }
  if (status === 'blocked') {
    var blockedHint = (quoted ? quoted + '执行受阻' : '执行受阻') + (reason ? '：' + reason : '');
    return mine
      ? { kind:'blocked', badge:'已阻塞', hint:blockedHint, action:'retry', label:task.blockedRun?.kind === 'local-env' ? '去配置' : '重试', primary:true, needsMe:true }
      : { kind:'blocked', badge:'已阻塞', hint:blockedHint, action:'detail', label:'查看会话', needsMe:false };
  }
  if (status === 'backlog' || status === 'in_review') {
    return { kind:status === 'in_review' ? 'review' : 'waiting', badge:status === 'in_review' ? '待评审' : '待开始', hint:'当前阶段' + quoted + '由' + waitingName + '处理', action:'detail', label:'查看会话', needsMe:false };
  }
  if (status === 'in_progress') {
    return { kind:'running', badge:'AI执行中', hint:'智能体团队正在执行' + quoted, action:'detail', label:'查看会话', needsMe:false };
  }
  return { kind:'waiting', badge:tkGetStatusName(status) || '待开始', hint:quoted ? '当前阶段' + quoted : '等待开始执行', action:'detail', label:'查看会话', needsMe:false };
}

/* 列表三个页签与协作开发菜单徽标共用同一口径。 */
export function taskNeedsMyAction(task) { return taskListKind(task).needsMe; }

/* 看板和列表共用的任务卡片操作。 */
export function taskCardAction(task) {
  if (deliveryCard(task)) return deliveryCard(task);
  if (task.status !== 'done' && tkIsMyStageDone(task)) return {action:'artifacts',label:'查看产物',primary:false};
  var info = taskListKind(task);
  var action = info.action;
  var labels = {start:'AI 执行',review:'评审产物',retry:task.blockedRun?.kind === 'local-env' ? '去配置' : '重试',reply:'回答问题',artifacts:'查看产物',detail:'查看会话'};
  return {action:action,label:['question', 'running'].includes(info.kind) ? info.label : labels[action] || info.label,primary:info.primary};
}

/* 阶段完成是个人视角的展示标签，不改变任务状态或操作权限。 */
export function taskCardStatus(task) {
  if (deliveryCard(task)) return deliveryCard(task);
  if (task.status !== "done" && tkIsMyStageDone(task)) return {kind:"stage_done",badge:"阶段完成"};
  return taskListKind(task);
}
