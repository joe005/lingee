import '../../../styles/parts/tasks/code-delivery.css';
import { toast } from '../../core/toast.js';
import { tkCanViewTask, tkCurrentStageHandlerId, tkCurrentUserId, tkGetPerson, tkGetTasks, tkProjectById, tkUpdateTask } from './data.js';
import { taskCodeDeliveryContext } from './code-delivery-context.js';
import { reviewTaskStage } from './task-execution.js';

function cdEscape(value) { return String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]); }
function cdButton(label, action, primary, disabled, extraClass = '') {
  const cls = (primary ? 'tk-btn-primary' : 'tk-btn-ghost') + (extraClass ? ' ' + extraClass : '');
  return '<button type="button" class="' + cls + '" data-cd-action="' + action + '"' + (disabled ? ' disabled' : '') + '>' + label + '</button>';
}
// 仅演示链接可指定异常情形，不增加产品配置或独立提交入口。
const initialScenario = new URLSearchParams(location.search).get('mergeScenario');

function demoConflictGroups(info, multiRepo) {
  const firstRepo = info.repos[0] || { name: 'merge-demo', target: info.target || 'develop', branch: info.branch };
  const groups = [{
    repoName: firstRepo.name,
    target: firstRepo.target || 'develop',
    branch: firstRepo.branch,
    files: [
      {
        id: 'f1',
        path: 'src/pages/orders/list.tsx',
        summary: 'AI 保留了目标分支的默认分页参数，并合并了任务分支的状态筛选条件。',
        targetCode: 'const query = { pageSize: 20, sort: "updatedAt" };\nreturn fetchOrders(query);',
        taskCode: 'const query = { status: selectedStatus, keyword };\nreturn fetchOrders(query);',
        resolvedCode: 'const query = { pageSize: 20, sort: "updatedAt", status: selectedStatus, keyword };\nreturn fetchOrders(query);',
      },
      {
        id: 'f2',
        path: 'src/pages/orders/filter-bar.tsx',
        summary: 'AI 合并了双方的筛选重置逻辑，保留了清空状态与关键词两个字段。',
        targetCode: 'function resetFilters() {\n  setPage(1);\n}',
        taskCode: 'function resetFilters() {\n  setStatus("all");\n  setKeyword("");\n}',
        resolvedCode: 'function resetFilters() {\n  setPage(1);\n  setStatus("all");\n  setKeyword("");\n}',
      },
    ],
  }];
  if (multiRepo) {
    const secondRepo = info.repos[1] || { name: 'lingee-cloud', target: 'develop', branch: info.branch };
    groups.push({
      repoName: secondRepo.name,
      target: secondRepo.target || 'develop',
      branch: secondRepo.branch,
      files: [{
        id: 'f3',
        path: 'services/order/query.service.ts',
        summary: 'AI 合并了目标分支的权限过滤条件与任务分支的状态参数校验。',
        targetCode: 'if (!ctx.canRead) throw new ForbiddenError();\nreturn repo.list(params);',
        taskCode: 'const safeStatus = normalizeStatus(params.status);\nreturn repo.list({ ...params, status: safeStatus });',
        resolvedCode: 'if (!ctx.canRead) throw new ForbiddenError();\nconst safeStatus = normalizeStatus(params.status);\nreturn repo.list({ ...params, status: safeStatus });',
      }],
    });
  }
  return groups;
}

function platformMrUrl(repo, task) {
  const base = String(repo.repo || '').replace(/\.git$/, '').replace(/\/+$/, '');
  const title = encodeURIComponent((task?.code ? task.code + ' ' : '') + (task?.title || '任务合并'));
  const src = encodeURIComponent(repo.branch || '');
  const dst = encodeURIComponent(repo.target || 'develop');
  if (/github\.com/i.test(base)) return base + '/compare/' + dst + '...' + src + '?expand=1&title=' + title;
  if (/gitee\.com/i.test(base)) return base + '/pull/new?source_branch=' + src + '&target_branch=' + dst + '&title=' + title;
  return base + '/-/merge_requests/new?merge_request[source_branch]=' + src + '&merge_request[target_branch]=' + dst + '&merge_request[title]=' + title;
}

function repoDiffCount(repo, index) {
  return repo.changed ? (index === 0 ? 4 : 2) : 0;
}

function renderRepoSummary(repos, mergedKeys, options = {}) {
  const showMrLink = !!options.showMrLink;
  const task = options.task;
  return '<div class="tk-cd-repos">' + repos.map((repo, idx) => {
    const filesCount = repoDiffCount(repo, idx);
    const badge = !repo.changed
      ? '<span class="tk-cd-tag tk-cd-tag--muted">未改动 · 跳过</span>'
      : mergedKeys.has(repo.key)
        ? '<span class="tk-cd-tag tk-cd-tag--success">已合并</span>'
        : '<span class="tk-cd-tag tk-cd-tag--pending">待合并' + (filesCount ? ' · ' + filesCount + ' 个文件' : '') + '</span>';
    const mrBtn = showMrLink && repo.changed && !mergedKeys.has(repo.key)
      ? '<button type="button" class="tk-cd-inline-link" data-cd-open-mr="' + cdEscape(platformMrUrl(repo, task)) + '">去平台新建 MR/PR</button>'
      : '';
    return '<div class="tk-cd-repo-row"><div><strong>' + cdEscape(repo.name) + '</strong><code>' + cdEscape(repo.branch) + ' → ' + cdEscape(repo.target || '未配置') + '</code></div><div class="tk-cd-repo-right">' + mrBtn + badge + '</div></div>';
  }).join('') + '</div>';
}

export function initTaskCodeDelivery() {
  const dialog = document.getElementById('tkCodeDeliveryDialog');
  if (!dialog) return;
  document.body.appendChild(dialog);
  const body = dialog.querySelector('#tkCodeDeliveryBody');
  const foot = dialog.querySelector('#tkCodeDeliveryFoot');
  let taskId = null, snapshot = null, opener = null, busy = false;
  let mode = 'approve'; // 'approve' | 'supplement'
  let scenario = 'normal', resolved = false, directConfirmed = false;
  let mrAutoChecked = false, mrAutoMatched = false, mrManualChecked = false;
  let activeGroups = [], activeFileId = '', mergedKeys = new Set();

  function activeTask() { return tkGetTasks().find(task => task.id === taskId); }
  function allowed(task) {
    if (!task || !tkCanViewTask(task)) return false;
    const me = tkCurrentUserId();
    if (!me) return false;
    if (mode === 'supplement') {
      const pendingHandler = task.pendingMerge?.handlerId;
      const owner = tkProjectById(task.project)?.owner;
      return !pendingHandler || pendingHandler === me || tkCurrentStageHandlerId(task) === me || (!!owner && owner === tkGetPerson(me)?.name);
    }
    if (task.status !== 'in_review') return false;
    const planStage = task.executionPlan?.find(row => row.id === task.executionStageId);
    if ((planStage?.reviewerId || tkCurrentStageHandlerId(task)) === me) return true;
    const owner = tkProjectById(task.project)?.owner;
    return !!owner && owner === tkGetPerson(me)?.name;
  }
  function signature(task, info) { return [task.executionStageId, task.status, task.updatedAt, info.repos.map(r => r.key + ':' + r.target).join(','), info.dev.assigneeId, info.test.assigneeId, (task.stageReturns || []).length, info.records.length].join('|'); }
  function close() { if (busy) return; dialog.close(); if (opener?.isConnected) opener.focus({ preventScroll: true }); }
  function show(title, content, actions) {
    dialog.querySelector('#tkCodeDeliveryTitle').textContent = title;
    dialog.querySelector('#tkCodeDeliveryMeta').textContent = (activeTask()?.code || '') + ' · 原型模拟，不执行真实 Git 或流水线';
    body.innerHTML = content;
    foot.innerHTML = actions;
    dialog.querySelector('.tk-cd-close').disabled = busy;
    if (!dialog.open) { opener = document.activeElement; dialog.showModal(); }
  }

  function effectiveRepos(info) {
    if (scenario !== 'multirepo' || info.repos.length > 1) return info.repos;
    const base = info.repos[0];
    return [
      { ...base, name: 'lingee-client', changed: true },
      { key: 'demo/lingee-docs', name: 'lingee-docs', repo: 'https://example.invalid/lingee-docs.git', target: 'develop', branch: base.branch, changed: false },
      { key: 'demo/lingee-cloud', name: 'lingee-cloud', repo: 'https://example.invalid/lingee-cloud.git', target: 'develop', branch: base.branch, changed: true },
    ];
  }

  function renderDirectConfirm(task, info, repos) {
    const changed = repos.filter(r => r.changed);
    const totalFiles = changed.reduce((sum, r, i) => sum + repoDiffCount(r, i), 0);
    const title = mode === 'supplement' ? '确认补合任务代码' : '确认通过并合并代码';
    const content = (
      '<div class="tk-cd-callout">当前空间合并方式为「直接合并」。点击「确认合并」后将先在本地全仓预检，无冲突再统一双推任务分支与目标分支。</div>'
      + renderRepoSummary(repos, mergedKeys)
      + '<div class="tk-cd-diff-summary"><strong>本次业务代码改动摘要（共 ' + totalFiles + ' 个文件，已自动排除 docs/wi-' + cdEscape(task.code || task.id) + '/）</strong>'
      + '<ul><li><code>src/pages/orders/list.tsx</code>（状态筛选与分页联动）</li><li><code>src/pages/orders/filter-bar.tsx</code>（筛选栏重置逻辑）</li>'
      + (changed.length > 1 ? '<li><code>services/order/query.service.ts</code>（接口参数校验）</li>' : '')
      + '</ul></div>'
    );
    const leftAction = mode === 'approve' ? cdButton('暂不合并，仅通过本阶段', 'defer-merge', false, false, 'tk-cd-btn-defer') : cdButton('检测外部已合并', 'detect-external', false, false, 'tk-cd-btn-defer');
    show(title, content, leftAction + '<div class="tk-cd-foot-right">' + cdButton('取消', 'close') + cdButton('确认合并', 'confirm-direct', true) + '</div>');
  }

  function renderMrModal(task, info, repos, protectedFallback) {
    const changed = repos.filter(r => r.changed);
    const firstRepo = changed[0] || repos[0];
    const mrUrl = platformMrUrl(firstRepo, task);
    const heading = protectedFallback ? '目标分支受保护 · 请在代码平台发起 MR/PR' : (mode === 'supplement' ? '在代码平台发起 MR/PR 并核实' : '在代码平台发起 MR/PR 合并');
    const tip = protectedFallback
      ? '目标分支 <code>' + cdEscape(info.target) + '</code> 已开启保护或无推送权限，已推送任务分支。请前往代码平台创建并合并 MR/PR，完成后点击「重新检测」核实。'
      : '当前空间默认合并方式为「仅在代码平台发起 MR/PR」，已推送任务分支（不直推目标分支）。请前往代码平台提交并合并 MR/PR（中间阶段请勿勾选「删除源分支」），支持关闭窗口等待审批后再回来核实。';
    const checkNotice = mrAutoChecked && !mrAutoMatched
      ? '<div class="tk-cd-manual-box"><p class="tk-cd-manual-warn">未自动检测到目标分支包含全部提交（如在平台使用了 Squash / Rebase 合并或在网页修改了冲突，纯 Git 校验可能无法自动匹配）。</p>'
        + '<label class="tk-cd-checkbox"><input type="checkbox" id="tkCdManualMrCheck"' + (mrManualChecked ? ' checked' : '') + '><span>我已在代码平台完成合并（操作记录将留痕确认人）</span></label></div>'
      : (mrAutoChecked && mrAutoMatched
        ? '<div class="tk-cd-callout">已通过 Git 核实：远端目标分支已包含本次任务代码改动，可直接流转。</div>'
        : '');
    const canFinish = mrAutoMatched || mrManualChecked;
    const leftAction = mode === 'approve' ? cdButton('暂不合并，仅通过本阶段', 'defer-merge', false, false, 'tk-cd-btn-defer') : cdButton('检测外部已合并', 'detect-external', false, false, 'tk-cd-btn-defer');
    const primaryLabel = mode === 'supplement' ? '确认已合并' : '核实并流转';
    show(heading, '<div class="tk-cd-callout warning">' + tip + '</div>'
      + renderRepoSummary(repos, mergedKeys, { showMrLink: true, task })
      + checkNotice
      + '<p class="tk-cd-note">预填链接示例：<code>' + cdEscape(mrUrl) + '</code></p>',
      leftAction + '<div class="tk-cd-foot-right">' + cdButton('稍后再说', 'close') + cdButton('重新检测', 'recheck-mr') + cdButton(primaryLabel, 'finish-mr', true, !canFinish) + '</div>');
  }

  function renderConflictDiff(info) {
    const allFiles = activeGroups.flatMap(g => g.files.map(f => ({ ...f, repoName: g.repoName, target: g.target, branch: g.branch })));
    const current = allFiles.find(f => f.id === activeFileId) || allFiles[0];
    if (!current) return;
    activeFileId = current.id;
    const listHtml = activeGroups.map(group => (
      '<div class="tk-cd-diff-group">'
      + '<div class="tk-cd-diff-group-title"><span>' + cdEscape(group.repoName) + '</span><code>' + cdEscape(group.target) + '</code></div>'
      + group.files.map(file => (
        '<button type="button" class="tk-cd-diff-file' + (file.id === current.id ? ' is-active' : '') + '" data-cd-file="' + cdEscape(file.id) + '">'
        + '<span>' + cdEscape(file.path) + '</span></button>'
      )).join('')
      + '</div>'
    )).join('');

    const content = (
      '<div class="tk-cd-callout">已定位至当前阶段任务会话，由当前智能体结合上下文解决冲突。可在下方直接对话微调，满意后点击「确认合并」；点击「放弃」将恢复任务分支原样并保持待评审。</div>'
      + (info.isMultiRepo || scenario === 'multirepo' ? renderRepoSummary(effectiveRepos(info), mergedKeys) : '')
      + '<div class="tk-cd-diff-layout">'
      + '<div class="tk-cd-diff-nav" role="tablist" aria-label="冲突文件">' + listHtml + '</div>'
      + '<div class="tk-cd-diff-panel">'
      + '<div class="tk-cd-diff-path"><strong>' + cdEscape(current.path) + '</strong><span>' + cdEscape(current.repoName) + ' · ' + cdEscape(current.branch) + ' → ' + cdEscape(current.target) + '</span></div>'
      + '<p class="tk-cd-note">' + cdEscape(current.summary) + '</p>'
      + '<div class="tk-cd-diff-originals">'
      + '<div class="tk-cd-diff-box"><div class="tk-cd-diff-box-head">目标分支原内容（' + cdEscape(current.target) + '）</div><pre><code>' + cdEscape(current.targetCode) + '</code></pre></div>'
      + '<div class="tk-cd-diff-box"><div class="tk-cd-diff-box-head">任务分支原内容</div><pre><code>' + cdEscape(current.taskCode) + '</code></pre></div>'
      + '</div>'
      + '<div class="tk-cd-diff-box is-resolved"><div class="tk-cd-diff-box-head">AI 解决后的内容</div><pre><code>' + cdEscape(current.resolvedCode) + '</code></pre></div>'
      + '<div class="tk-cd-chat-bar"><input type="text" id="tkCdRefineInput" placeholder="在当前任务会话中让 AI 微调，例如：保留目标分支的默认排序"><button type="button" class="tk-btn-ghost" data-cd-action="refine-conflict">发送微调</button></div>'
      + '</div></div>'
    );
    show('任务会话 · AI 解决冲突', content, '<div class="tk-cd-foot-right">' + cdButton('放弃', 'abandon') + cdButton('确认合并', 'confirm-conflict', true) + '</div>');
  }

  function finishDelivery(options = {}) {
    const latest = activeTask(), context = taskCodeDeliveryContext(latest);
    if (!allowed(latest) || !context) { busy = false; close(); toast('任务或空间配置已变化，请重新操作', 'warning'); return; }
    const repos = effectiveRepos(context);
    const changedRepos = repos.filter(r => r.changed);
    const round = context.records.length + 1;
    const mergedList = changedRepos.map(r => r.name + ' → ' + r.target);
    const record = {
      id: latest.code + '-R' + round,
      round,
      target: context.target,
      branch: context.branch,
      repo: context.project.repo,
      repos: changedRepos.map(r => ({ name: r.name, target: r.target, branch: r.branch })),
      developer: tkGetPerson(context.dev.assigneeId).name,
      tester: tkGetPerson(context.test.assigneeId).name,
      mergeCommit: 'demo-' + latest.code.toLowerCase() + '-r' + round,
      timestamp: new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Kuala_Lumpur' }),
      developmentRound: (latest.stageReturns || []).length,
      verifiedFromPlatform: !!options.fromPlatform,
      manualConfirmed: !!options.manualConfirmed,
      externalDetected: !!options.externalDetected,
      simulated: true,
    };

    if (mode === 'supplement') {
      const autoDel = context.mergePolicy?.autoDeleteBranch !== false;
      const cleanupNote = latest.status === 'done'
        ? (autoDel ? '，并已按空间设置自动清理远端任务分支 ' + context.branch : '，已按空间设置保留远端任务分支')
        : '';
      const historyMsg = options.externalDetected
        ? '已检测到外部合并（' + (mergedList.join('、') || context.target) + '），自动消除「待合并」状态' + cleanupNote
        : options.manualConfirmed
          ? '已由处理人手动确认在代码平台完成合并（' + (mergedList.join('、') || context.target) + '）' + cleanupNote
          : '已补合任务代码到 ' + (mergedList.join('、') || context.target) + cleanupNote;
      tkUpdateTask(latest.id, {
        codeDeliveries: context.records.concat(record),
        pendingMerge: null,
        statusHistory: (latest.statusHistory || []).concat({
          from: latest.status,
          to: latest.status,
          authorId: tkCurrentUserId(),
          actorKind: 'person',
          stageId: latest.executionStageId,
          time: new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Kuala_Lumpur' }),
          message: historyMsg,
        }),
      });
      busy = false;
      close();
      document.dispatchEvent(new CustomEvent('lingee:task-stage-completed', { detail: { taskId } }));
      toast(historyMsg, 'success');
      return;
    }

    tkUpdateTask(latest.id, { codeDeliveries: context.records.concat(record), pendingMerge: null });
    const result = reviewTaskStage(activeTask(), true);
    busy = false;
    close();
    document.dispatchEvent(new CustomEvent('lingee:task-stage-completed', { detail: { taskId } }));
    const msg = options.manualConfirmed
      ? '已由处理人手动确认平台合并并留痕，开发审核通过并流转下一阶段'
      : options.fromPlatform
        ? '已核实目标分支包含本次任务改动，开发审核通过并流转下一阶段'
        : '开发审核通过，已合并到 ' + (mergedList.length > 1 ? mergedList.join('、') : context.target) + '，并流转下一阶段';
    toast(result.ok ? msg : '合并记录已保留，审核流转未完成：' + (result.message || '请检查执行计划'), result.ok ? 'success' : 'warning');
  }

  function deferMergeAndApprove() {
    const latest = activeTask(), context = taskCodeDeliveryContext(latest);
    if (!allowed(latest) || !context) { close(); toast('任务状态或权限已变化', 'warning'); return; }
    const repos = effectiveRepos(context).filter(r => r.changed);
    const stage = (latest.executionPlan || []).find(row => row.id === latest.executionStageId);
    tkUpdateTask(latest.id, {
      pendingMerge: {
        stageId: latest.executionStageId,
        stageName: stage?.title || stage?.workType || '开发',
        handlerId: tkCurrentUserId(),
        skippedAt: new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Kuala_Lumpur' }),
        repos: repos.map(r => ({ key: r.key, name: r.name, target: r.target, branch: r.branch })),
      },
    });
    const result = reviewTaskStage(activeTask(), true, { deferredMerge: true, deferredTarget: context.target });
    close();
    document.dispatchEvent(new CustomEvent('lingee:task-stage-completed', { detail: { taskId } }));
    toast(result.ok
      ? '已暂不合并并流转下一阶段；任务卡片已标「待合并」，随时可在任务详情点「去合并」补合'
      : (result.message || '流转未完成'), result.ok ? 'success' : 'warning');
  }

  function mergeAfterApproval() {
    const task = activeTask(), info = taskCodeDeliveryContext(task);
    if (!allowed(task) || !info || (mode === 'approve' && !info.isDevelopment)) { close(); toast('任务状态或审核权限已变化', 'warning'); return; }
    snapshot = signature(task, info);
    const repos = effectiveRepos(info);
    const changedRepos = repos.filter(r => r.changed);
    const missingTarget = changedRepos.find(r => !r.target);

    if (missingTarget) {
      show('暂未通过审核', '<div class="tk-cd-callout warning">仓库「' + cdEscape(missingTarget.name) + '」未配置目标分支，请先到空间「设置 › 仓库」配置。任务保留在当前阶段。</div>', '<div class="tk-cd-foot-right">' + cdButton('返回', 'close') + '</div>');
      return;
    }
    if (mode === 'approve' && !info.test.assigneeId) {
      show('暂未通过审核', '<div class="tk-cd-callout warning">请先在已有执行计划中指定测试处理人，任务保留在开发待评审阶段。</div>', '<div class="tk-cd-foot-right">' + cdButton('返回审核', 'close') + '</div>');
      return;
    }
    const mrOnly = info.mergePolicy?.mergeMode === 'mr' || scenario === 'mr';
    if (mrOnly || scenario === 'protected') {
      renderMrModal(task, info, repos, !mrOnly && scenario === 'protected');
      return;
    }
    if (!directConfirmed) {
      renderDirectConfirm(task, info, repos);
      return;
    }
    if (scenario === 'unresolvable') {
      show('AI 无法自动解决冲突', '<div class="tk-cd-callout warning">AI 解决后仍存在未解决的冲突文件，任务分支已恢复原样，阶段保持待评审。请在本地解决冲突并推送任务分支后，再次点击「通过并合并」。</div>'
        + '<div class="tk-cd-grid"><div><span>任务分支</span><code>' + cdEscape(info.branch) + '</code></div><div><span>冲突文件</span><code>src/pages/orders/list.tsx</code></div></div>',
        '<div class="tk-cd-foot-right">' + cdButton('返回审核', 'close') + '</div>');
      return;
    }
    if ((scenario === 'conflict' || scenario === 'multirepo') && !resolved) {
      if (scenario === 'multirepo' && repos[0]) mergedKeys.add(repos[0].key);
      busy = true;
      show('AI 正在解决冲突', '<p class="tk-cd-note">检测到目标分支有新提交并与任务分支冲突，AI 正在任务分支上尝试解决冲突，请稍候…</p>'
        + (repos.length > 1 ? renderRepoSummary(repos, mergedKeys) : ''),
        '<div class="tk-cd-foot-right">' + cdButton('处理中…', 'none', true, true) + '</div>');
      setTimeout(() => {
        busy = false;
        const latest = activeTask(), ctx = taskCodeDeliveryContext(latest);
        if (!allowed(latest) || !ctx || signature(latest, ctx) !== snapshot) { close(); toast('任务状态或权限已变化，请重新审核', 'warning'); return; }
        activeGroups = demoConflictGroups(ctx, repos.length > 1);
        activeFileId = activeGroups[0]?.files[0]?.id || '';
        renderConflictDiff(ctx);
      }, 450);
      return;
    }

    if (mode === 'approve') {
      const next = task.executionPlan[task.executionPlan.findIndex(stage => stage.id === info.dev.id) + 1];
      if (next && !next.assigneeId && !task.flowAssignee) {
        show('暂未通过审核', '<div class="tk-cd-callout warning">请先在现有执行计划中指定下一阶段处理人，任务仍保留在开发待评审阶段。</div>', '<div class="tk-cd-foot-right">' + cdButton('返回审核', 'close') + '</div>');
        return;
      }
    }

    busy = true;
    show('正在合并并推送', '<p class="tk-cd-note">正在同步目标分支、合入任务代码并双推任务分支与目标分支，成功后将由云端更新状态。</p>'
      + (repos.length > 1 ? renderRepoSummary(repos, mergedKeys) : ''),
      '<div class="tk-cd-foot-right">' + cdButton('正在合并…', 'none', true, true) + '</div>');
    setTimeout(() => finishDelivery({ fromPlatform: false }), 450);
  }

  function openFlow(id, nextMode) {
    if (busy || dialog.open) return;
    taskId = Number(id);
    mode = nextMode;
    resolved = false;
    directConfirmed = false;
    mrAutoChecked = false;
    mrAutoMatched = false;
    mrManualChecked = false;
    mergedKeys = new Set();
    const demoKey = activeTask()?.branchMergeDemoKey;
    scenario = demoKey && ['mr', 'conflict', 'protected', 'unresolvable', 'multirepo'].includes(initialScenario) ? initialScenario : 'normal';
    mergeAfterApproval();
  }

  document.addEventListener('lingee:code-delivery-approve', event => openFlow(event.detail.taskId, 'approve'));
  document.addEventListener('lingee:code-delivery-supplement', event => openFlow(event.detail.taskId, 'supplement'));

  dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
  dialog.addEventListener('change', event => {
    if (event.target.id === 'tkCdManualMrCheck') {
      mrManualChecked = !!event.target.checked;
      const finishBtn = foot.querySelector('[data-cd-action="finish-mr"]');
      if (finishBtn) finishBtn.disabled = !(mrAutoMatched || mrManualChecked);
    }
  });
  dialog.addEventListener('click', event => {
    const mrLinkBtn = event.target.closest('[data-cd-open-mr]');
    if (mrLinkBtn) {
      toast('原型模拟：已打开代码平台新建 MR/PR 页面（已预填源分支、目标分支与任务标题）', 'success');
      return;
    }
    const fileBtn = event.target.closest('[data-cd-file]');
    if (fileBtn) {
      activeFileId = fileBtn.dataset.cdFile;
      const ctx = taskCodeDeliveryContext(activeTask());
      if (ctx) renderConflictDiff(ctx);
      return;
    }
    const button = event.target.closest('[data-cd-action]');
    if (!button || button.disabled) return;
    const action = button.dataset.cdAction;
    if (action === 'close') close();
    if (action === 'defer-merge') deferMergeAndApprove();
    if (action === 'confirm-direct') {
      directConfirmed = true;
      mergeAfterApproval();
    }
    if (action === 'abandon') {
      close();
      toast('已放弃 AI 解决结果，当前未推送仓库已恢复原样，阶段保持待评审', 'warning');
    }
    if (action === 'refine-conflict') {
      const input = body.querySelector('#tkCdRefineInput');
      const prompt = input?.value?.trim();
      if (!prompt) { toast('请输入需要 AI 微调的要求', 'warning'); input?.focus(); return; }
      const file = activeGroups.flatMap(g => g.files).find(f => f.id === activeFileId);
      if (file) {
        file.summary = 'AI 已按会话指令微调：「' + prompt + '」。';
        file.resolvedCode = '// 已按指令微调：' + prompt + '\n' + file.resolvedCode;
      }
      const ctx = taskCodeDeliveryContext(activeTask());
      if (ctx) renderConflictDiff(ctx);
      toast('AI 已按指令更新解决结果，请核对后确认合并', 'success');
    }
    if (action === 'confirm-conflict') {
      resolved = true;
      mergeAfterApproval();
    }
    if (action === 'recheck-mr') {
      const task = activeTask(), ctx = taskCodeDeliveryContext(task);
      if (!ctx) return;
      const repos = effectiveRepos(ctx);
      if (!mrAutoChecked) {
        // 首次检测模拟 Squash/Rebase 未自动命中场景，展示人工勾选兜底；再次检测模拟自动命中。
        mrAutoChecked = true;
        mrAutoMatched = false;
        renderMrModal(task, ctx, repos, ctx.mergePolicy?.mergeMode !== 'mr' && scenario === 'protected');
        toast('未自动检测到合入记录（如走 Squash/Rebase 可勾选下方人工确认，或再点一次模拟检测通过）', 'warning');
      } else {
        mrAutoMatched = true;
        repos.filter(r => r.changed).forEach(r => mergedKeys.add(r.key));
        renderMrModal(task, ctx, repos, ctx.mergePolicy?.mergeMode !== 'mr' && scenario === 'protected');
        toast('Git 自动校验通过：目标分支已包含本次任务改动', 'success');
      }
    }
    if (action === 'finish-mr') {
      finishDelivery({ fromPlatform: true, manualConfirmed: !mrAutoMatched && mrManualChecked });
    }
    if (action === 'detect-external') {
      finishDelivery({ fromPlatform: true, externalDetected: true });
    }
  });
}
