import '../../../styles/parts/tasks/code-delivery.css';
import { toast } from '../../core/toast.js';
import { tkCanViewTask, tkCurrentStageHandlerId, tkCurrentUserId, tkGetPerson, tkGetTasks, tkProjectById, tkUpdateTask } from './data.js';
import { taskCodeDeliveryContext } from './code-delivery-context.js';
import { reviewTaskStage } from './task-execution.js';

function cdEscape(value) { return String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]); }
function cdButton(label, action, primary, disabled) { return '<button type="button" class="' + (primary ? 'tk-btn-primary' : 'tk-btn-ghost') + '" data-cd-action="' + action + '"' + (disabled ? ' disabled' : '') + '>' + label + '</button>'; }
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
function renderRepoSummary(repos, mergedKeys) {
  return '<div class="tk-cd-repos">' + repos.map(repo => {
    const badge = !repo.changed
      ? '<span class="tk-cd-tag tk-cd-tag--muted">未改动 · 跳过</span>'
      : mergedKeys.has(repo.key)
        ? '<span class="tk-cd-tag tk-cd-tag--success">已合并</span>'
        : '<span class="tk-cd-tag tk-cd-tag--pending">待合并</span>';
    return '<div class="tk-cd-repo-row"><div><strong>' + cdEscape(repo.name) + '</strong><code>' + cdEscape(repo.branch) + ' → ' + cdEscape(repo.target || '未配置') + '</code></div>' + badge + '</div>';
  }).join('') + '</div>';
}

export function initTaskCodeDelivery() {
  const dialog = document.getElementById('tkCodeDeliveryDialog');
  if (!dialog) return;
  document.body.appendChild(dialog);
  const body = dialog.querySelector('#tkCodeDeliveryBody');
  const foot = dialog.querySelector('#tkCodeDeliveryFoot');
  let taskId = null, snapshot = null, opener = null, busy = false;
  let scenario = 'normal', resolved = false, protectedVerified = false;
  let activeGroups = [], activeFileId = '', mergedKeys = new Set();

  function activeTask() { return tkGetTasks().find(task => task.id === taskId); }
  function allowed(task) {
    if (!task || !tkCanViewTask(task) || task.status !== 'in_review') return false;
    const me = tkCurrentUserId();
    if (!me) return false;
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
    show('任务会话 · AI 解决冲突', content, cdButton('放弃', 'abandon') + cdButton('确认合并', 'confirm-conflict', true));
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

  function mergeAfterApproval() {
    const task = activeTask(), info = taskCodeDeliveryContext(task);
    if (!allowed(task) || !info?.isDevelopment) { close(); toast('任务状态或审核权限已变化', 'warning'); return; }
    snapshot = signature(task, info);
    const repos = effectiveRepos(info);
    const changedRepos = repos.filter(r => r.changed);
    const missingTarget = changedRepos.find(r => !r.target);

    if (missingTarget) {
      show('暂未通过审核', '<div class="tk-cd-callout warning">仓库「' + cdEscape(missingTarget.name) + '」未配置目标分支，请先到空间「设置 › 仓库」配置。任务保留在开发待评审阶段。</div>', cdButton('返回审核', 'close'));
      return;
    }
    if (!info.test.assigneeId) {
      show('暂未通过审核', '<div class="tk-cd-callout warning">请先在已有执行计划中指定测试处理人，任务保留在开发待评审阶段。</div>', cdButton('返回审核', 'close'));
      return;
    }
    const mrOnly = info.mergePolicy?.mergeMode === 'mr';
    if ((mrOnly || scenario === 'protected') && !protectedVerified) {
      const firstRepo = changedRepos[0] || repos[0];
      const mrUrl = platformMrUrl(firstRepo, task);
      const heading = mrOnly ? '请在代码平台发起 MR/PR 合并' : '目标分支受保护';
      const tip = mrOnly
        ? '当前空间配置为「仅在代码平台发起 MR/PR」，已推送任务分支，不直接推送目标分支。请点击下方按钮打开预填好的平台 MR/PR 页面提交并合并，完成后再点核实流转。'
        : '目标分支 <code>' + cdEscape(info.target) + '</code> 已开启保护或无推送权限，开发阶段保持待评审。请点击下方按钮前往代码平台创建 MR/PR 合并（支持 Squash / Rebase 及合并后删除源分支），完成后点核实流转。';
      show(heading, '<div class="tk-cd-callout warning">' + tip + '</div>'
        + renderRepoSummary(repos, mergedKeys)
        + '<p class="tk-cd-note">预填链接示例：<code>' + cdEscape(mrUrl) + '</code></p>',
        cdButton('返回审核', 'close') + cdButton('去平台新建 MR/PR', 'open-mr') + cdButton('已在平台合并，核实并流转', 'verify-protected', true));
      return;
    }
    if (scenario === 'unresolvable') {
      show('AI 无法自动解决冲突', '<div class="tk-cd-callout warning">AI 解决后仍存在未解决的冲突文件，任务分支已恢复原样，开发阶段保持待评审。请在本地解决冲突并推送任务分支后，再次「通过验收」。</div>'
        + '<div class="tk-cd-grid"><div><span>任务分支</span><code>' + cdEscape(info.branch) + '</code></div><div><span>冲突文件</span><code>src/pages/orders/list.tsx</code></div></div>',
        cdButton('返回审核', 'close'));
      return;
    }
    if ((scenario === 'conflict' || scenario === 'multirepo') && !resolved) {
      if (scenario === 'multirepo' && repos[0]) mergedKeys.add(repos[0].key);
      busy = true;
      show('AI 正在解决冲突', '<p class="tk-cd-note">检测到目标分支有新提交并与任务分支冲突，AI 正在任务分支上尝试解决冲突，请稍候…</p>'
        + (repos.length > 1 ? renderRepoSummary(repos, mergedKeys) : ''),
        cdButton('处理中…', 'none', true, true));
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

    const next = task.executionPlan[task.executionPlan.findIndex(stage => stage.id === info.dev.id) + 1];
    if (next && !next.assigneeId && !task.flowAssignee) {
      show('暂未通过审核', '<div class="tk-cd-callout warning">请先在现有执行计划中指定下一阶段处理人，任务仍保留在开发待评审阶段。</div>', cdButton('返回审核', 'close'));
      return;
    }

    busy = true;
    const completeNormalMerge = () => {
      const latest = activeTask(), context = taskCodeDeliveryContext(latest);
      if (!allowed(latest) || !context || signature(latest, context) !== snapshot) { busy = false; close(); toast('任务或空间配置已变化，请重新审核', 'warning'); return; }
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
        verifiedFromPlatform: protectedVerified,
        simulated: true,
      };
      tkUpdateTask(latest.id, { codeDeliveries: context.records.concat(record) });
      const result = reviewTaskStage(activeTask(), true);
      busy = false;
      close();
      document.dispatchEvent(new CustomEvent('lingee:task-stage-completed', { detail: { taskId } }));
      const msg = protectedVerified
        ? '已核实目标分支包含本次任务改动，开发审核通过并流转下一阶段'
        : '开发审核通过，已合并到 ' + (mergedList.length > 1 ? mergedList.join('、') : context.target) + '，并流转下一阶段';
      toast(result.ok ? msg : '合并记录已保留，审核流转未完成：' + (result.message || '请检查执行计划'), result.ok ? 'success' : 'warning');
    };
    if (dialog.open || scenario !== 'normal') {
      show('正在合并并推送', '<p class="tk-cd-note">正在同步目标分支、合入任务代码并双推任务分支与目标分支，成功后将由云端推进阶段流转。</p>'
        + (repos.length > 1 ? renderRepoSummary(repos, mergedKeys) : ''),
        cdButton('正在合并…', 'none', true, true));
      setTimeout(completeNormalMerge, 450);
    } else {
      completeNormalMerge();
    }
  }

  document.addEventListener('lingee:code-delivery-approve', event => {
    if (busy || dialog.open) return;
    taskId = Number(event.detail.taskId);
    resolved = false;
    protectedVerified = false;
    mergedKeys = new Set();
    const demoKey = activeTask()?.branchMergeDemoKey;
    scenario = demoKey && ['conflict', 'protected', 'unresolvable', 'multirepo'].includes(initialScenario) ? initialScenario : 'normal';
    mergeAfterApproval();
  });

  dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
  dialog.addEventListener('click', event => {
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
    if (action === 'open-mr') {
      toast('原型模拟：已打开代码平台新建 MR/PR 页面（已预填源分支、目标分支与任务标题）', 'success');
    }
    if (action === 'verify-protected') {
      protectedVerified = true;
      mergeAfterApproval();
    }
  });
}
