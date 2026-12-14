import { buildTaskRepoConfig, buildTaskRepos, buildSpaceMergePolicy } from '../collab/repository-config.js';
import { tkProjectById } from './data.js';

/* 现有任务的代码交付上下文：读取已存在的项目、多仓快照与阶段人员，不另设负责人配置。 */
export function taskCodeDeliveryContext(task) {
  if (!task) return null;
  const source = tkProjectById(task.project);
  const project = Object.assign({}, source, buildTaskRepoConfig(task, source));
  const rawRepos = buildTaskRepos(task, source);
  const branch = task.gitBranch || 'kteam/' + String(task.project || 'space') + '/' + String(task.code || task.id);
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
  const dev = plan.find(stage => /编码|开发|实现/.test(stage.title || stage.workType || '') && !/需求|规划|设计/.test(stage.title || stage.workType || ''));
  const devIndex = plan.indexOf(dev);
  const test = devIndex >= 0 ? plan.slice(devIndex + 1).find(stage => /测试|验证/.test(stage.title || stage.workType || '')) : null;
  if (!dev || !test) return null;
  const records = task.codeDeliveries || [];
  const last = records.at(-1);
  return {
    project, dev, test,
    target: repos[0]?.target || project.baseBranch || '',
    branch,
    repos,
    isMultiRepo: repos.length > 1,
    isDevelopment: task.executionStageId === dev.id,
    isTesting: task.executionStageId === test.id,
    records, last,
    mergePolicy: buildSpaceMergePolicy(source, task.workspaceId || ''),
    reports: task.testDeliveryReports || [],
  };
}

export function taskHasPendingMerge(task) {
  return !!(task?.pendingMerge?.repos?.length);
}

export function taskCodeDeliveryApprovalError(task) {
  const context = taskCodeDeliveryContext(task);
  if (!context) return '';
  if (context.isDevelopment && !taskHasPendingMerge(task) && (!context.last || context.last.developmentRound !== (task.stageReturns || []).length)) return '开发审核通过后需完成本轮分支合并或选择暂不合并，成功后才流转下一阶段。';
  if (context.isTesting && context.last && !taskCodeTestArtifacts(task).length) return '当前阶段缺少关联本轮提测的测试报告，请先生成本轮阶段产物再审核。';
  return '';
}

export function taskCodeTestArtifacts(task) {
  const context = taskCodeDeliveryContext(task);
  if (!context?.last) return [];
  return (task.executionArtifacts || []).filter(artifact => artifact.stageId === context.test.id && artifact.deliveryId === context.last.id && /测试报告/.test([artifact.type, artifact.fileName, artifact.docTitle].join(' ')));
}
