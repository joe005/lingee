import { buildTaskRepoConfig, buildTaskRepos, buildSpaceMergePolicy } from '../collab/repository-config.js';
import { tkCanViewTask, tkCurrentUserId, tkGetTaskArtifacts, tkIsProjectOwner, tkPeopleInProject, tkProjectById } from './data.js';

/* 现有任务的代码交付上下文：读取已存在的项目、多仓快照与阶段人员，不另设负责人配置。 */
export function taskCodeDeliveryContext(task) {
  if (!task) return null;
  const source = tkProjectById(task.project);
  const project = Object.assign({}, source, buildTaskRepoConfig(task, source));
  const rawRepos = buildTaskRepos(task, source);
  const branch = task.gitBranch || 'feature/' + String(task.code || ('t' + task.id)).toLowerCase();
  const repos = rawRepos.length
    ? rawRepos.map((item, idx) => ({
      key: item.repoKey || item.key || item.repo,
      name: item.name || item.repo?.split('/').pop()?.replace(/\.git$/, '') || ('仓库 ' + (idx + 1)),
      repo: item.repo || '',
      target: item.baseBranch || project.baseBranch || '',
      branch,
      changed: task.repoHandoffs?.[task.executionStageId]?.[item.repoKey || item.key]?.status !== 'unchanged',
    }))
    : (project?.repo ? [{
      key: project.repo,
      name: project.repo.split('/').pop()?.replace(/\.git$/, '') || '主仓库',
      repo: project.repo,
      target: project.baseBranch || '',
      branch,
      changed: true,
    }] : []);
  if (!repos.length) return null;
  const plan = task.executionPlan || [];
  const dev = plan.find(stage => /编码|开发|实现/.test(stage.title || stage.workType || '') && !/需求|规划|设计/.test(stage.title || stage.workType || '')) || plan.find(stage => stage.id === task.executionStageId) || plan[0] || { id: task.executionStageId || 'stage', assigneeId: task.assignee };
  const devIndex = plan.indexOf(dev);
  const test = devIndex >= 0 ? plan.slice(devIndex + 1).find(stage => /测试|验证/.test(stage.title || stage.workType || '')) : null;
  const records = task.codeDeliveries || [];
  const last = records.at(-1);
  return {
    project, dev, test,
    target: repos[0]?.target || project.baseBranch || '',
    branch,
    repos: task.pendingMerge?.final && !task.pendingMerge.archive ? repos.map(repo => ({...repo, changed:task.pendingMerge.repos.some(row => row.key === repo.key || row.key === repo.repo)})) : repos,
    isMultiRepo: repos.length > 1,
    isDevelopment: !!dev && task.executionStageId === dev.id,
    isTesting: !!test && task.executionStageId === test.id,
    records, last,
    mergePolicy: buildSpaceMergePolicy(source, task.workspaceId || ''),
    reports: task.testDeliveryReports || [],
  };
}

export function taskHasPendingMerge(task) {
  return !!(task?.pendingMerge?.repos?.length);
}

export function taskIsMergeAdmin(task) {
  if (!task) return false;
  return tkIsProjectOwner(task.project, '') || (!!task.workspaceId && tkIsProjectOwner(task.project, task.workspaceId));
}

export function taskMergeFallbackRequired(task) {
  const pending = task?.pendingMerge;
  if (!pending?.repos?.length) return false;
  if (pending.missingHistory || pending.noWritePermission || !pending.handlerId) return true;
  if (task.branchMergeDemoKey && ['no-permission', 'owner-left'].includes(task.mergeScenario)) return true;
  const members = tkPeopleInProject(task.project);
  return members.length > 0 && !members.some(person => person.id === pending.handlerId);
}

export function canHandleTaskMerge(task) {
  if (task?.status !== 'done' || !task.pendingMerge?.repos?.length || !tkCanViewTask(task)) return false;
  if (task.pendingMerge.handlerId === tkCurrentUserId()) return true;
  return taskMergeFallbackRequired(task) && taskIsMergeAdmin(task);
}

export function canReassignMergeHandler(task) {
  return task?.status === 'done' && !!task.pendingMerge?.repos?.length && tkCanViewTask(task)
    && taskMergeFallbackRequired(task) && taskIsMergeAdmin(task);
}

export function mergeReassignTargets(task) {
  if (!canReassignMergeHandler(task)) return [];
  const currentHandler = task.pendingMerge?.handlerId || '';
  return tkPeopleInProject(task.project).filter(person => person.id && person.id !== currentHandler);
}

// 模拟交接记录。按提交顺序保留当时的处理人，后续文档交接不覆盖代码归属。
export function mergeHandoff(task, stage) {
  const paths = task.stageChangedPaths?.[stage.id];
  const code = Array.isArray(paths)
    ? paths.some(path => !path.startsWith('docs/wi-' + task.code + '/'))
    : tkGetTaskArtifacts(task).some(item => item.stageId === stage.id && (item.id === 'implementation' || ['代码改动','代码'].includes(item.type)));
  return {stageId:stage.id, handlerId:stage.assigneeId || task.assignee, code};
}

export function completionMerge(task, stage, next, info, time) {
  const previous = task.mergeHandoffs || (task.executionPlan || [])
    .filter(row => row.status === 'done' && row.id !== stage.id)
    .map(row => mergeHandoff(task,row));
  const mergeHandoffs = [...previous,mergeHandoff(task,stage)];
  const patch = {mergeHandoffs,pendingMerge:null};
  if (next || !info || task.mergeScenario === 'external-merged') return patch;
  const last = mergeHandoffs.filter(item => item.code).at(-1);
  const repos = info.repos.filter(repo => !task.verifiedRepoKeys?.includes(repo.key));
  if (task.branchMergeDemoKey && task.mergeScenario === 'multirepo' && repos.length === 1) {
    repos.push({...repos[0],key:'demo-cloud',name:'lingee-cloud',repo:'https://example.invalid/lingee-cloud.git'});
  }
  if (repos.length) patch.pendingMerge = {
    repos, handlerId:task.mergeScenario === 'owner-left' ? '' : (last ? last.handlerId : task.createdBy),
    stageId:last?.stageId || stage.id, deferredAt:time, notifiedFinal:true,
    docsOnly:!last || task.mergeScenario === 'report',
    missingHistory:task.mergeScenario === 'owner-left',
    noWritePermission:task.mergeScenario === 'no-permission',
  };
  return patch;
}

export function taskCodeDeliveryApprovalError(task) {
  const context = taskCodeDeliveryContext(task);
  if (!context) return '';
  if (context.isTesting && context.last && !taskCodeTestArtifacts(task).length) return '当前阶段缺少关联本轮提测的测试报告，请先生成本轮阶段产物再审核。';
  return '';
}

export function taskCodeTestArtifacts(task) {
  const context = taskCodeDeliveryContext(task);
  if (!context?.last) return [];
  return (task.executionArtifacts || []).filter(artifact => artifact.stageId === context.test.id && artifact.deliveryId === context.last.id && /测试报告/.test([artifact.type, artifact.fileName, artifact.docTitle].join(' ')));
}
