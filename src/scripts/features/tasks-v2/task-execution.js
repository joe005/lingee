import { capabilityTaskError, capabilityTaskSnapshot, capabilityLocalInstallError } from '../collab/capability-config.js';
import { taskDocumentHandoff, buildTaskRepoSelectionError, buildTaskNeedsRepo, buildTaskRepoSnapshot, buildTaskReposSnapshot, buildTaskRepos } from '../collab/repository-config.js';
import { ldPreflight, ldTaskEnvironmentId, ldRememberTaskDirectory, ldTaskReposCheck } from '../collab/local-dev/core.js';
import { completionMerge, taskCodeDeliveryApprovalError, taskCodeDeliveryContext, taskCodeTestArtifacts } from './code-delivery-context.js';
import { prepareUpstreamArtifactsForStage, taskFileServiceApprovalError } from './file-service-handoff.js';
import { builtinDeliveryStages, deliveryStagesFor } from '../expert/delivery-stages.js';
import { EX, STAGES } from '../expert/data.js';
import { toast } from '../../core/toast.js';
import { escapeHtml } from './ui-utils.js';
import { tkCurrentStageHandlerId, tkCurrentUserId, tkGetPerson, tkGetTasks, tkGetTaskArtifacts, tkUpdateTask, tkCanViewTask, tkProjectById } from './data.js';

import { tbTeamStages } from '../collab/tb-core.js';
import { taskExecutorTeam } from '../expert/task-team.js';

const pendingStageReviews = new Map();

export function taskStageAgentName(task, stageId) {
  const entry = task.executionPlan?.find(row => row.id === stageId);
  const stage = taskExecutionStages(task).find(row => row.id === stageId);
  const team = taskExecutorTeam(task, tkProjectById(task.project));
  const matched = tbTeamStages(team, task).find(row => row.name === stage?.name || row.name === entry?.workType);
  const ids = task.expertId ? [task.expertId] : entry?.expertIds?.length ? entry.expertIds : matched?.expertIds || [];
  const executorId = entry?.executionExpertId || ids.find(id => team?.expertDefinitions?.[id] || EX[id]);
  return task.executorSnapshot?.experts?.find(e => e.id === executorId)?.data.name || EX[executorId]?.name || '执行智能体';
}


export function taskExecutionStages(task) {
  return Array.isArray(task?.executionPlan) && task.executionPlan.length
    ? task.executionPlan.map(function (stage) { return {id:stage.id, name:stage.title || stage.workType, desc:stage.description || '', assigneeId:stage.assigneeId}; })
    : deliveryStagesFor(task?.teamId, task) || STAGES;
}

function stagePlan(task, stageId, status) {
  if (!Array.isArray(task.executionPlan)) return undefined;
  return task.executionPlan.map(function (stage) { return stage.id === stageId ? {...stage, status:status} : stage; });
}

export function taskStageHandoffPatch(task, assigneeId) {
  var waiting = !!task.executionStageId && task.status === 'in_progress';
  /* 流转覆盖当前处理人前记录历史处理人，「已办」视图据此识别本人处理过的任务。 */
  var previousAssignee = task.assignee;
  return {
    assignee:assigneeId, flowAssignee:'',
    ...(previousAssignee && previousAssignee !== assigneeId
      ? {assigneeHistory:(task.assigneeHistory || []).concat(previousAssignee)}
      : {}),
    ...(waiting ? {status:'backlog'} : {}),
    ...(Array.isArray(task.executionPlan) ? {executionPlan:task.executionPlan.map(function (stage) {
      return stage.id === task.executionStageId
        ? {...stage, assigneeId:assigneeId, ...(waiting ? {status:'pending'} : {})}
        : stage;
    })} : {}),
  };
}

export function startTaskStage(task, options) {
  if (!task) return {ok:false};
  var currentHandlerId = tkCurrentStageHandlerId(task);
  if (!options?.skipHandlerCheck && (!currentHandlerId || currentHandlerId !== tkCurrentUserId() || !tkCanViewTask(task))) {
    return {ok:false, message:'仅当前阶段处理人可开始执行'};
  }
  if (task.status === 'in_progress') {
    var current = taskExecutionStages(task).find(function (stage) { return stage.id === task.executionStageId; });
    if (!current && task.executionPlan?.length) {
      current = taskExecutionStages(task).find(function (stage) { return task.executionPlan.find(function (row) { return row.id === stage.id; })?.status !== 'done'; });
      if (current) tkUpdateTask(task.id,{executionStageId:current.id,executionPlan:stagePlan(task,current.id,'running')});
    }
    return {ok:!!current, stage:current};
  }
  if (!['planned','backlog'].includes(task.status)) return {ok:false};
  var capabilityError = capabilityTaskError(task,tkProjectById(task.project));
  if (capabilityError) return {ok:false,message:capabilityError};
  var executorSnapshot = capabilityTaskSnapshot(task,tkProjectById(task.project));
  var installError = capabilityLocalInstallError(executorSnapshot,currentHandlerId || tkCurrentUserId());
  if (installError) return {ok:false,message:installError};
  if (task.executionPlan?.length && task.executionPlan.some(function (stage) { return !stage.assigneeId; })) return {ok:false, message:'请先为执行计划的每个阶段指定负责人'};
  var stages = taskExecutionStages(task);
  var stage = stages.find(function (row) { return row.id === task.executionStageId; })
    || stages.find(function (row) { return task.executionPlan?.find(function (item) { return item.id === row.id; })?.status !== 'done'; })
    || stages[0];
  if (!stage) return {ok:false};
  var repoSnapshot = buildTaskRepoSnapshot(task, tkProjectById(task.project));
  var reposSnapshot = buildTaskReposSnapshot(task, tkProjectById(task.project));
  if (buildTaskNeedsRepo(task, tkProjectById(task.project))) {
    var selectionError = buildTaskRepoSelectionError(task, tkProjectById(task.project));
    if (selectionError) return {ok:false,message:selectionError};
    if (reposSnapshot) {
      var reposCheck = ldTaskReposCheck(task, currentHandlerId || tkCurrentUserId());
      if (!reposCheck.ready) return {ok:false, message:reposCheck.reason};
    }
    var env = ldPreflight(ldTaskEnvironmentId(task,currentHandlerId || tkCurrentUserId()), currentHandlerId || tkCurrentUserId());
    if (!env.initialized) return {ok:false, message:env.status.reason || '请先准备本机环境'};
    if (!ldRememberTaskDirectory(task, repoSnapshot, currentHandlerId || tkCurrentUserId())) return {ok:false, message:'任务目录记录保存失败，请重试'};
  }
  const documentHandoff = taskDocumentHandoff(task, tkProjectById(task.project), tkGetTasks());
  var upstreamPrep = documentHandoff === 'git' ? { ok: true } : prepareUpstreamArtifactsForStage(task, stage.id);
  if (!upstreamPrep.ok) return {ok:false, message:upstreamPrep.message, upstreamPullBlocked:true};
  var assigneeId = currentHandlerId || tkCurrentUserId() || task.assignee;
  tkUpdateTask(task.id, { documentHandoff, executorSnapshot:executorSnapshot, ...(repoSnapshot ? {repoSnapshot:repoSnapshot} : {}), ...(reposSnapshot ? {reposSnapshot:reposSnapshot} : {}), status:'in_progress', assignee:assigneeId, executionStageId:stage.id, executionPlan:stagePlan(task,stage.id,'running'),
    ...(options?.fromSave ? {createdAndStarted:true} : {}),
    planStatus:task.executionPlan?.length ? 'confirmed' : task.planStatus,
    statusHistory:(task.statusHistory || []).concat({from:task.status,to:'in_progress',authorId:tkCurrentUserId(),stageId:stage.id,time:flowTimestamp(),creationStart:!!options?.fromSave,message:'开始执行「' + stage.name + '」'})});
  return {ok:true, stage:stage};
}

export function submitTaskStage(task) {
  if (task?.status !== 'in_progress') return {ok:false};
  var stage = taskExecutionStages(task).find(function (row) { return row.id === task.executionStageId; });
  if (!stage && task.executionPlan?.length) stage = taskExecutionStages(task).find(function (row) { return task.executionPlan.find(function (item) { return item.id === row.id; })?.status !== 'done'; });
  if (!stage) return {ok:false};
  if (task.documentHandoff === 'git' && !buildTaskRepos(task, tkProjectById(task.project)).length) {
    toast('请先关联仓库并完成初始化，再通过 Git 交接文档', 'warning');
    return {ok:false};
  }
  var artifacts = task.executionArtifacts || [];
  if (!tkGetTaskArtifacts(task).some(function (artifact) { return artifact.stageId === stage.id; })) {
    var now = new Date();
    var date = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0')
      + ' ' + String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    var templateId = /需求/.test(stage.name) ? 'requirements'
      : /设计|规划/.test(stage.name) ? 'technical'
      : /编码|实现|开发/.test(stage.name) ? 'implementation'
      : /测试|验证|验收/.test(stage.name) ? 'test'
      : /部署|交付|发布/.test(stage.name) ? 'delivery' : 'technical';
    var template = tkGetTaskArtifacts(task).find(function (artifact) { return artifact.id === templateId; });
    artifacts = artifacts.concat(template ? {
      ...template, id:'stage-' + stage.id, stageId:stage.id,
      status:'待评审', date:date,
    } : {
      id:'stage-' + stage.id, stageId:stage.id, type:'技术文档',
      docTitle:'《' + task.title + '》阶段执行记录', summary:stage.desc || task.title,
      status:'待评审', date:date, author:'执行 Agent',
      sections:[{heading:'执行目标',blocks:[{p:stage.desc || task.desc || task.title}]},
        {heading:'提交说明',blocks:[{p:'本阶段产物已生成，等待项目负责人确认；确认后提交并流转。'}]}],
    });
  }
  const deliveryContext = taskCodeDeliveryContext(task);
  if (deliveryContext?.isTesting && deliveryContext.last && !taskCodeTestArtifacts(task).length) {
    const template = tkGetTaskArtifacts(task).find(artifact => artifact.stageId === stage.id && /测试报告/.test([artifact.type,artifact.docTitle,artifact.fileName].join(' ')));
    if (template) artifacts = artifacts.concat({...template,id:'test-'+deliveryContext.last.id,stageId:stage.id,deliveryId:deliveryContext.last.id,mergeCommit:deliveryContext.last.mergeCommit,status:'待评审',date:flowTimestamp()});
  }
  artifacts = taskRepoStageArtifacts(task, stage, artifacts);
  const agentName = taskStageAgentName(task, stage.id);
  const time = flowTimestamp();
  tkUpdateTask(task.id, {status:'in_review', executionStageId:stage.id, executionPlan:stagePlan(task,stage.id,'review'), executionArtifacts:artifacts,
    statusHistory:(task.statusHistory || []).concat({from:'in_progress',to:'in_review',author:agentName,actorKind:'agent',stageId:stage.id,time,message:'「' + stage.name + '」执行完成，提交评审'}),
    comments:task.comments || []});
  if (task.executionPlan?.find(function (row) { return row.id === stage.id; })?.requiresConfirmation === false) {
    const approved = reviewTaskStage(task, true, {automatic:true});
    if (approved.ok && approved.next) {
      // 等当前会话保存完成后再发起下一阶段，避免新会话覆盖本阶段结果。
      setTimeout(async function () {
        const current = tkGetTasks().find(function (row) { return row.id === task.id; });
        if (!current || current.status !== 'backlog' || current.executionStageId !== approved.next.id) return;
        if (tkCurrentStageHandlerId(current) !== tkCurrentUserId()) {
          toast(escapeHtml(stage.name) + '已完成，已流转给「' + escapeHtml(tkGetPerson(tkCurrentStageHandlerId(current)).name) + '」', 'success', 3000);
          return;
        }
        const nextStageActions = await import('./page/utils.js');
        const latest = tkGetTasks().find(function (row) { return row.id === task.id; });
        if (latest?.status === 'backlog' && latest.executionStageId === approved.next.id) {
          nextStageActions.startTaskExecution(task.id, {automatic:true, previousStageName:stage.name});
        }
      }, 0);
    }
    return approved.ok ? {ok:true, stage:stage, autoReviewed:true, next:approved.next, done:approved.done} : approved;
  }
  return {ok:true, stage:stage};
}

export function scheduleTaskStageStartedNotice(taskId, stageId) {
  if (!stageId || pendingStageReviews.has(taskId)) return;
  const timer = setTimeout(function () {
    pendingStageReviews.delete(taskId);
    const task = tkGetTasks().find(function (row) { return row.id === taskId; });
    if (!task || !['in_progress', 'in_review'].includes(task.status) || task.executionStageId !== stageId) return;
    document.dispatchEvent(new CustomEvent('lingee:task-stage-started-notice', {detail:{taskId:taskId, stageId:stageId}}));
  }, 5000);
  pendingStageReviews.set(taskId, timer);
}

/* 交付智能体的任务：测试验证通过后直接提交上架，后续由管理员审核，「提交上架」阶段随之完成。 */
export function isAgentSubmitStep(task) {
  if (!task?.deliversAgent || task.status !== 'in_review') return false;
  var stages = taskExecutionStages(task);
  var index = stages.findIndex(function (stage) { return stage.id === task.executionStageId; });
  var builtin = builtinDeliveryStages(task.teamId);
  return index >= 0 && index === stages.length - (builtin ? 1 : 2);
}
export function approveAndSubmitAgent(task) {
  if (!isAgentSubmitStep(task)) return {ok:false};
  var reviewed = reviewTaskStage(task, true);
  if (!reviewed.ok) return reviewed;
  var current = tkGetTasks().find(function (row) { return row.id === task.id; });
  var last = taskExecutionStages(current).slice(-1)[0];
  tkUpdateTask(task.id, {status:'done', executionStageId:last.id, executionPlan:stagePlan(current, last.id, 'done'), assigneeHistory:current.assigneeHistory});
  return {ok:true, stage:reviewed.stage, done:true};
}

function flowTimestamp() {
  var now = new Date();
  function pad(value) { return String(value).padStart(2, '0'); }
  return now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate()) + ' '
    + pad(now.getHours()) + ':' + pad(now.getMinutes()) + ':' + pad(now.getSeconds());
}


/* ---------- 多仓任务：分仓提交与交接 ----------
   文档类阶段在 Git 模式只提交默认仓，在文件服务模式各仓沿用输入提交；
   代码类阶段可以改多个仓库，改过的仓库各自提交并推送任务分支，没改的沿用输入提交。
   审核通过时按仓库提交，各仓都成功才流转；某仓失败时保留已成功的结果，只重试失败项。
   原型演示：三个及以上仓库的代码阶段，第二个仓库未改动，最后一个仓库首次推送失败。 */
function taskShortHash(text) {
  return Array.from(String(text)).reduce(function (sum, ch) { return (sum * 33 + ch.charCodeAt(0)) >>> 0; }, 5381).toString(16).padStart(7, '0').slice(0, 7);
}
export function taskIsDocStage(stage) { return /需求|设计|规划|原型/.test(stage?.name || ''); }
export function taskStageChangedRepos(task, stage) {
  var repos = task.reposSnapshot || [];
  if (taskIsDocStage(stage) && task.documentHandoff === 'file-service') return [];
  if (taskIsDocStage(stage)) return repos.filter(function (repo) { return repo.isDefault; });
  return repos.filter(function (repo, index) { return !(repos.length >= 3 && index === 1); });
}
function taskRepoStageArtifacts(task, stage, artifacts) {
  var repos = task.reposSnapshot || [];
  if (repos.length < 2) return artifacts;
  var fallback = repos.find(function (repo) { return repo.isDefault; }) || repos[0];
  var tagged = artifacts.map(function (artifact) { return artifact.stageId === stage.id && !artifact.repoKey ? {...artifact, repoKey:fallback.repoKey} : artifact; });
  if (taskIsDocStage(stage) || /测试|验证|验收|评审/.test(stage.name)) return tagged;
  var branch = 'kteam/' + task.project + '/' + String(task.code || task.id);
  taskStageChangedRepos(task, stage).forEach(function (repo) {
    var id = 'code-' + stage.id + '-' + repo.repoKey;
    if (tagged.some(function (artifact) { return artifact.id === id; })) return;
    tagged.push({id:id, stageId:stage.id, repoKey:repo.repoKey, type:'代码改动', docTitle:repo.name + ' 代码改动', status:'待评审', date:flowTimestamp(), author:'执行 Agent',
      summary:'任务分支 ' + branch + ' 相对 ' + repo.baseBranch + ' 的本阶段改动',
      sections:[{heading:'仓库',blocks:[{p:repo.repo}]},{heading:'任务分支',blocks:[{p:branch + ' → ' + repo.baseBranch}]},
        {heading:'改动说明',blocks:[{p:'本阶段在该仓库的代码改动，审核通过后提交并推送任务分支。'}]}]});
  });
  return tagged;
}
function taskRepoHandoff(task, stage) {
  var repos = task.reposSnapshot || [];
  var previous = task.repoHandoffs?.[stage.id] || {};
  var changed = taskStageChangedRepos(task, stage).map(function (repo) { return repo.repoKey; });
  var result = {retried:!!previous.retried, repos:{}};
  repos.forEach(function (repo, index) {
    var before = previous.repos?.[repo.repoKey];
    if (before?.state === 'committed') { result.repos[repo.repoKey] = before; return; }
    if (!changed.includes(repo.repoKey)) { result.repos[repo.repoKey] = {state:'unchanged', commit:taskRepoLastCommit(task, repo, stage.id)}; return; }
    var demoFail = !taskIsDocStage(stage) && repos.length >= 3 && index === repos.length - 1 && !previous.retried;
    result.repos[repo.repoKey] = demoFail ? {state:'failed', reason:'推送任务分支失败：连接 ' + String(repo.repo || '').replace(/^https?:\/\//, '').split('/')[0] + ' 超时'}
      : {state:'committed', commit:taskShortHash(repo.repoKey + stage.id + (task.id || ''))};
  });
  return result;
}
/* 未改动的仓库沿用最近一次可接续的提交：此前阶段的交接提交，没有则为锁定的起始提交 */
function taskRepoLastCommit(task, repo, stageId) {
  var commit = repo.startCommit || '';
  taskExecutionStages(task).some(function (stage) {
    if (stage.id === stageId) return true;
    var row = task.repoHandoffs?.[stage.id]?.repos?.[repo.repoKey];
    if (row?.commit) commit = row.commit;
    return false;
  });
  return commit;
}
export function taskRetryRepoHandoff(task) {
  if (task?.status !== 'in_review' || !task.reposSnapshot) return {ok:false};
  var stageId = task.executionStageId, current = task.repoHandoffs?.[stageId];
  if (!current) return {ok:false};
  var handoffs = {...task.repoHandoffs, [stageId]:{...current, retried:true}};
  tkUpdateTask(task.id, {repoHandoffs:handoffs});
  return reviewTaskStage(tkGetTasks().find(function (row) { return row.id === task.id; }), true);
}

export function reviewTaskStage(task, approved, options) {
  if (task?.status !== 'in_review') return {ok:false};
  var stages = taskExecutionStages(task);
  var index = stages.findIndex(function (stage) { return stage.id === task.executionStageId; });
  if (index < 0 && task.executionPlan?.length) index = stages.findIndex(function (stage) { return task.executionPlan.find(function (row) { return row.id === stage.id; })?.status !== 'done'; });
  if (index < 0) return {ok:false};
  var stage = stages[index], next = stages[index + 1];
  if (approved) {
    const fileServiceError = taskFileServiceApprovalError(task);
    if (fileServiceError) return {ok:false, message:fileServiceError};
    const deliveryError = taskCodeDeliveryApprovalError(task);
    if (deliveryError) return {ok:false, message:deliveryError};
  }
  var repoHandoff = approved && task.reposSnapshot?.length > 1 ? taskRepoHandoff(task, stage) : null;
  if (repoHandoff) {
    var failed = task.reposSnapshot.filter(function (repo) { return repoHandoff.repos[repo.repoKey]?.state === 'failed'; });
    if (failed.length) {
      tkUpdateTask(task.id, {repoHandoffs:{...(task.repoHandoffs || {}), [stage.id]:repoHandoff}});
      return {ok:false, message:failed.map(function (repo) { return '「' + repo.name + '」'; }).join('、') + '提交失败，已提交的仓库保留；在任务详情点「重试提交」补齐后流转'};
    }
  }
  var plan = stagePlan(task, stage.id, approved ? 'done' : 'running');
  var nextAssignee = approved && next ? task.flowAssignee || next.assigneeId || (!task.executionPlan?.length ? task.assignee : '') : '';
  if (approved && next && !nextAssignee) return {ok:false, message:'请先指定下一阶段处理人'};
  if (approved && next && plan) plan = plan.map(function (row) { return row.id === next.id ? {...row,assigneeId:nextAssignee,status:'pending'} : row; });
  var patch = {status:approved ? next ? 'backlog' : 'done' : 'in_progress',
    executionStageId:approved && next ? next.id : stage.id, executionPlan:plan};
  if (repoHandoff) patch.repoHandoffs = {...(task.repoHandoffs || {}), [stage.id]:repoHandoff};
  if (approved) {
    /* 通过即流转：上一处理人与审核人记入历史处理人（「已办」据此识别），并追加与手动流转一致的动态记录。 */
    var reviewerId = tkCurrentUserId();
    var history = (task.assigneeHistory || []).slice();
    [task.assignee, reviewerId].forEach(function (id) {
      if (id && id !== nextAssignee && !history.includes(id)) history.push(id);
    });
    patch.assigneeHistory = history;
    if (next) {
      patch.assignee = nextAssignee;
      patch.flowAssignee = '';
      patch.comments = (task.comments || []).concat([{kind:'flow', authorId:reviewerId, createdAt:flowTimestamp(), fromStatus:'in_review', fromAssignee:task.assignee, status:'backlog', assignee:nextAssignee, text:''}]);
    }
    var artifacts = (task.executionArtifacts || []).map(function (artifact) {
      const context = taskCodeDeliveryContext(task);
      if (context?.isTesting && context.last && artifact.deliveryId && artifact.deliveryId !== context.last?.id) return artifact;
      return artifact.stageId === stage.id ? {...artifact, status:'已通过'} : artifact;
    });
    if (artifacts.length) patch.executionArtifacts = artifacts;
    const codeContext = taskCodeDeliveryContext(task);
    if (codeContext?.isTesting && codeContext.last) {
      const reports = task.testDeliveryReports || [];
      const currentReports = taskCodeTestArtifacts(task);
      patch.testDeliveryReports = reports.concat(currentReports.filter(artifact => !reports.some(report => report.artifactId === artifact.id && report.result === 'passed')).map(artifact => ({artifactId:artifact.id,fileName:artifact.fileName || artifact.docTitle,deliveryId:codeContext.last.id,mergeCommit:codeContext.last.mergeCommit,result:'passed',summary:artifact.summary || ''})));
    }

  }
  if (approved && !task.deliversAgent && !task.fileServiceDemoKey && task.handoffMode !== 'file' && task.handoffMode !== 'file-service') {
    const merge = completionMerge(task, stage, next, next ? null : taskCodeDeliveryContext(task), flowTimestamp());
    if (task.documentHandoff === 'file-service' && merge.pendingMerge?.docsOnly) merge.pendingMerge = null;
    Object.assign(patch, merge);
  }
  const notice = patch.pendingMerge?.handlerId
    ? '任务已完成，已向 ' + tkGetPerson(patch.pendingMerge.handlerId).name + ' 发送分支合并待办'
    : '';
  if (options?.automatic && approved) {
    var automaticHistory = (task.statusHistory || []).slice();
    var submitted = automaticHistory.at(-1);
    if (submitted?.stageId === stage.id && submitted.to === 'in_review' && submitted.actorKind === 'agent') automaticHistory.pop();
    patch.statusHistory = automaticHistory.concat({from:task.status,to:patch.status,author:taskStageAgentName(task, stage.id),actorKind:'agent',stageId:stage.id,time:flowTimestamp(),message:'「' + stage.name + '」执行完成' + (next ? '，流转至「' + next.name + '」' : '，任务已完成')});
    if (patch.comments) patch.comments = task.comments || [];
  } else {
    const branchCleanupSuffix = notice ? '（' + notice.split('，')[1] + '）' : '';
    patch.statusHistory = (task.statusHistory || []).concat({from:task.status,to:patch.status,authorId:tkCurrentUserId(),actorKind:'person',stageId:stage.id,time:flowTimestamp(),message:'「' + stage.name + '」' + (approved ? '评审通过' + (next ? '，流转至「' + next.name + '」' : '，任务已完成' + branchCleanupSuffix) : '评审未通过，继续执行')});
    // 阶段审核与流转合并为一条操作记录。
    if (patch.comments) patch.comments = task.comments || [];
  }
  tkUpdateTask(task.id, patch);
  /* 交付智能体的任务：「提交上架」阶段通过后，智能体开发里的对应智能体同步为已提交 */
  if (approved && !next && task.deliversAgent) document.dispatchEvent(new CustomEvent('lingee:agent-delivered', {detail:{name:task.deliversAgent}}));
  return {ok:true, stage:stage, next:approved ? next : null, done:approved && !next, pending:notice};
}
