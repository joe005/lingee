import { wsHost } from '../../features/collab/data.js';
import { buildRepoList, buildSpaceMergePolicy } from '../../features/collab/repository-config.js';
import { tkProjectsForCurrentUser, tkVisibleWorkspaces } from '../../features/tasks-v2/data.js';

function repoShortName(repo) {
  if (!repo) return '';
  return repo.name || String(repo.repo || '').split('/').pop()?.replace(/\.git$/, '') || '主仓库';
}

/* 读取当前登录用户真实可见的协作空间及其仓库/合并策略（与「协作开发 › 设置 › 仓库」实时一致）。 */
export function myWorkSpaces() {
  const spaces = [];
  const host = wsHost();
  if (host) {
    for (const row of tkVisibleWorkspaces(host)) {
      const ws = row.ws;
      const list = buildRepoList(host, ws.id);
      const repos = list.repositories || [];
      if (!repos.length) continue;
      const policy = buildSpaceMergePolicy(host, ws.id);
      const primary = repos.find((r) => r.key === list.defaultRepo) || repos[0];
      spaces.push({
        key: 'ws:' + ws.id,
        projectId: host.id,
        workspaceId: ws.id,
        name: ws.name,
        repo: repoShortName(primary),
        repoUrl: primary.repo || '',
        target: primary.baseBranch || 'main',
        mergeMode: policy.mergeMode,
        autoDeleteBranch: policy.autoDeleteBranch,
      });
    }
  }
  for (const project of tkProjectsForCurrentUser()) {
    const list = buildRepoList(project, '');
    const repos = list.repositories || [];
    const primary = repos.find((r) => r.key === list.defaultRepo) || repos[0];
    if (!primary && !project.repo) continue;
    const policy = buildSpaceMergePolicy(project, '');
    spaces.push({
      key: 'pj:' + project.id,
      projectId: project.id,
      workspaceId: '',
      name: project.name,
      repo: primary ? repoShortName(primary) : String(project.repo).split('/').pop()?.replace(/\.git$/, '') || project.name,
      repoUrl: primary?.repo || project.repo || '',
      target: primary?.baseBranch || project.baseBranch || 'develop',
      mergeMode: policy.mergeMode,
      autoDeleteBranch: policy.autoDeleteBranch,
    });
  }
  return spaces;
}

/* 实时解析任务绑定的空间与合并策略（修改空间设置后立即同步生效）。 */
export function resolveTaskSpace(task) {
  if (!task?.spaceKey) return null;
  const live = myWorkSpaces().find((s) => s.key === task.spaceKey) || myWorkSpaces()[0];
  if (!live) return null;
  const code = task.code || 'MW-' + String(task.id || 101);
  return {
    ...live,
    branch: task.branch || 'kteam/' + live.repo + '/' + code,
    merged: !!task.branchMerged,
  };
}

export function defaultSpaceKey() {
  return myWorkSpaces()[0]?.key || '';
}

export function workItemBranch(task, work) {
  const space = resolveTaskSpace(task);
  if (!space) return '';
  const stageOf = (x) => x.stage ?? 0;
  const peers = (task.items || []).filter((x) => stageOf(x) === stageOf(work));
  if (peers.length <= 1) return space.branch;
  return work.subBranch || space.branch + '/sub-' + (peers.indexOf(work) + 1);
}

export function buildWorkMrUrl(task, space) {
  const base = String(space.repoUrl || 'https://git.kingdee.com/lingee/' + encodeURIComponent(space.repo)).replace(/\.git$/, '');
  const src = encodeURIComponent(space.branch);
  const dst = encodeURIComponent(space.target);
  const title = encodeURIComponent((task.code ? task.code + ' ' : '') + task.title);
  if (/github\.com/i.test(base)) return `${base}/compare/${dst}...${src}?expand=1&title=${title}`;
  if (/gitee\.com/i.test(base)) return `${base}/pull/new/${src}...${dst}?title=${title}`;
  return `${base}/-/merge_requests/new?merge_request[source_branch]=${src}&merge_request[target_branch]=${dst}&merge_request[title]=${title}`;
}
