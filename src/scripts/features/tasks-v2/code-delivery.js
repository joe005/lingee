import '../../../styles/parts/tasks/code-delivery.css';
import { initSelectDropdowns } from '../../core/select-dropdown.js';
import { toast } from '../../core/toast.js';
import { tkCurrentUserId, tkGetPerson, tkGetTasks, tkUpdateTask } from './data.js';
import { canHandleTaskMerge, canReassignMergeHandler, mergeReassignTargets, taskCodeDeliveryContext, taskMergeFallbackRequired } from './code-delivery-context.js';
import { showTaskConfirm, showTaskStageConfirm } from './confirm.js';
import { hideAskQuestion, showAskQuestion } from '../composer/ask-question.js';
import { activeSessionId, revealTaskGroup, chatSessions, createChatSession, saveChatSessions } from '../composer/sessions.js';
import { openChatSession } from '../composer/session-open.js';
import { openChatDocViewer, openChatTaskViewer } from '../composer/doc-viewer.js';
import { appendTurnProcess } from '../composer/turn-process.js';
import { appendTurnFooter } from '../composer/turn-footer.js';
import { renderMarkdown, streamText, TASK_STREAM_PACE } from '../composer/stream.js';
import { createFinalResult, scrollChatBottom } from '../composer/messages.js';

function isGitLabRepo(repo) {
  const url = String(repo?.repo || '');
  return !/github\.com|gitee\.com/i.test(url);
}

function repoDiffCount(repo, index) {
  return repo.changed !== false ? (index === 0 ? 4 : 2) : 0;
}

function buildPrefillMrUrl(task, repo) {
  const base = String(repo?.repo || 'https://git.kingdee.com/lingee/' + encodeURIComponent(repo?.name || 'repo')).replace(/\.git$/, '');
  const src = encodeURIComponent(repo.branch || '');
  const dst = encodeURIComponent(repo.target || 'develop');
  const title = encodeURIComponent((task.code ? task.code + ' ' : '') + (task.title || '代码合并'));
  if (/github\.com/i.test(base)) return `${base}/compare/${dst}...${src}?expand=1&title=${title}`;
  if (/gitee\.com/i.test(base)) return `${base}/pull/new/${src}...${dst}?title=${title}`;
  return `${base}/-/merge_requests/new?merge_request[source_branch]=${src}&merge_request[target_branch]=${dst}&merge_request[title]=${title}`;
}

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

function buildRows(task, info, targetRepos) {
  const scenario = task.branchMergeDemoKey ? task.mergeScenario : '';
  const list = targetRepos.slice();
  const groups = ['conflict', 'multirepo', 'unresolvable'].includes(scenario)
    ? demoConflictGroups({ ...info, repos: list }, list.length > 1)
    : [];
  return list.map((repo, idx) => {
    const group = groups.find(item => item.repoName === repo.name);
    const kind = scenario === 'pr' || !isGitLabRepo(repo) ? 'PR' : 'MR';
    const diff = task.pendingMerge?.docsOnly ? [{path:"docs/wi-" + task.code + "/report.md",before:"",after:"阶段报告"}] : group
      ? group.files.map(file => ({ path: file.path, before: file.targetCode, source: file.taskCode, after: file.resolvedCode }))
      : ['TaskList.tsx', 'StatusFilter.tsx', 'task-query.ts', 'task-query.test.ts'].slice(0, repoDiffCount(repo, idx)).map(file => ({
        path: 'src/' + file,
        before: 'load(page)',
        after: 'load(1, status)',
      }));
    return {
      ...repo,
      kind,
      title: `${task.code} ${task.title}`,
      prefillUrl: buildPrefillMrUrl(task, repo),
      diff,
      hasConflict: !!group,
      conflictNote: group ? group.files.map(file => file.summary).join('\n') : '',
    };
  });
}

function buildMergePrompt(rows) {
  return '请检查任务分支的代码和过程文档，合并前先让我确认。\n' +
    rows.map(row => row.name + ' · ' + row.branch + ' → ' + row.target).join('\n');
}

function buildAiStreamReply(flow) {
  const scope = flow.rows.map(row => '- **' + row.name + '** · ' + row.branch + ' → ' + row.target + ' · ' + row.diff.length + ' 个文件').join('\n');
  const conflicts = flow.rows.flatMap(row => row.diff.filter(file => file.source).map(file => file.path));
  if (flow.scenario === 'offline') return '无法连接远端仓库，尚未核实目标分支。待办已保留。';
  if (flow.step === 'unresolved') return '**需要确认保留哪一版。**\n\n' + conflicts.join('、') + ' 存在冲突。请告诉我保留目标分支还是任务分支的内容。';
  if (flow.step === 'conflict') return '**有 ' + conflicts.length + ' 个文件发生冲突，尚未写入目标分支。**\n\n' + scope + '\n\n' + flow.note;
  if (!flow.direct) return (flow.scenario === 'protected' ? '**目标分支受保护，需要平台审批。**' : '**已准备好合并请求。**') + '\n\n' + scope + '\n\n请在平台完成合并后回来核实结果。';
  return '**未发现冲突，可以直接合并。**\n\n' + scope + '\n\n' +
    (flow.rows.every(row => row.diff.every(file => file.path.startsWith('docs/'))) ? '本次仅包含过程文档。' : '也可以先发起代码评审。');
}

function mergeSteps(flow) {
  const commands = command => flow.rows.map(row => ({kind:'shell',text:row.name + ' · ' + command(row)}));
  const fetch = {say:'先同步远端分支，核对最新提交。',tools:commands(row => 'git fetch origin ' + row.target + ' ' + row.branch)};
  if (flow.scenario === 'offline') return [fetch];
  if (flow.step === 'done') {
    const steps = flow.direct ? [{say:'按确认的范围合并并推送目标分支。',tools:commands(row => 'git push origin HEAD:' + row.target)}] : [];
    return [...steps,{say:'复查每个仓库的远端合入结果。',tools:commands(row => 'git log -1 origin/' + row.target)}];
  }
  const steps = [fetch,{
    say:'对比各仓库的文件变更，检查代码和过程文档是否存在冲突。',
    tools:commands(row => 'git diff --stat origin/' + row.target + '...origin/' + row.branch)
      .concat(commands(row => 'git merge-tree --write-tree origin/' + row.target + ' origin/' + row.branch)),
  }];
  if (flow.rows.some(row => row.hasConflict)) steps.push({
    say:'逐个核对冲突文件，比较双方的修改。',
    tools:flow.rows.flatMap(row => row.diff.filter(file => file.source).map(file => ({kind:'shell',text:'git diff origin/' + row.target + ' origin/' + row.branch + ' -- ' + file.path}))),
  });
  if (!flow.direct) steps.push({say:'核对目标分支的合并限制，准备平台评审链接。',tools:flow.rows.map(row => ({kind:'tool',name:'git-remote',text:row.name}))});
  return steps;
}

function taskFor(session) {
  return tkGetTasks().find(task => task.id === session.taskId);
}

function notifyTask(task, patch) {
  tkUpdateTask(task.id, patch);
  document.dispatchEvent(new CustomEvent('lingee:task-stage-completed', { detail: { taskId: task.id } }));
}

function addTurn(session, prompt, response, extra = {}) {
  session.exchanges.push({ prompt, response, mergeRecord: true, done: true, streaming:true, steps:mergeSteps(session.delivery), ...extra });
}

function recordMergeCompleted(task, flow, sessionId, manualConfirmed = false) {
  const info = taskCodeDeliveryContext(task);
  const time = new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Kuala_Lumpur' });
  const round = (info?.records?.length || 0) + 1;
  const targetsText = flow.rows.map(row => `${row.name} → ${row.target}`).join('、');
  const alreadyDone = task.status === 'done';
  const autoDelete = info?.mergePolicy?.autoDeleteBranch !== false;
  const cleanupNote = alreadyDone
    ? (manualConfirmed ? '（人工确认核销，按护栏保留远端任务分支）'
      : autoDelete ? `（已自动清理远端任务分支 ${info?.branch || ''}）` : '（已按空间设置保留远端任务分支）')
    : '';
  const mergedStageIds = Array.from(new Set([...(task.mergedStageIds || []), flow.stageId].filter(Boolean)));
  const deliveryRecord = {
    id: `${task.code}-R${round}`,
    round,
    target: info?.target || flow.rows[0]?.target || '',
    branch: info?.branch || flow.rows[0]?.branch || '',
    repo: info?.project?.repo || '',
    repos: flow.rows.map(row => ({ name: row.name, target: row.target, branch: row.branch })),
    developer: tkGetPerson(tkCurrentUserId()).name,
    mergeCommit: `demo-${task.code}-r${round}`,
    timestamp: time,
    manualConfirmed: !!manualConfirmed,
    verifiedFromPlatform: !flow.direct,
    simulated: true,
    sessionId,
  };
  const remaining = task.pendingMerge.repos.filter(repo => !flow.rows.some(row => row.key === repo.key));
  const patch = {
    pendingMerge: remaining.length ? {...task.pendingMerge,repos:remaining,
      completed:[...(task.pendingMerge.completed || []), ...flow.rows.map(({key,name,branch,target}) => ({key,name,branch,target}))]} : null,
    mergedStageIds,
    codeDeliveries: [...(task.codeDeliveries || []), deliveryRecord],
    statusHistory: [...(task.statusHistory || []), {
      from: task.status,
      to: task.status,
      authorId: tkCurrentUserId(),
      actorKind: 'person',
      stageId: flow.stageId,
      time,
      message: `已合入 ${targetsText}${manualConfirmed ? '（平台人工核销）' : ''}${cleanupNote}`,
    }],
  };
  notifyTask(task, patch);
  return { targetsText, cleanupNote, remaining:remaining.length };
}

function previewDiff(session) {
  const flow = session.delivery;
  if (!flow?.rows?.length || flow.scenario === 'offline' || flow.step === 'done' || !taskFor(session)) return;
  const sections = flow.rows.flatMap(row => row.diff.map(file => ({
    heading: `${row.name} · ${file.path}`,
    blocks: [
      ...(file.before ? [{ p: `目标分支 · ${row.target}` }, { code: file.before }] : [{ p: `新增文件 · ${row.branch}` }]),
      ...(file.source ? [{ p: '任务分支' }, { code: file.source }] : []),
      { p: '拟合并结果' },
      { code: file.after },
    ],
  })));
  openChatDocViewer(taskFor(session), {
    id: 'merge-' + session.id + '-diff',
    stageId: session.stageId,
    type: '代码差异',
    docTitle: '代码差异',
    fileName: '代码差异.md',
    sections,
  }, true);
}

function showMergeSession(session) {
  revealTaskGroup(taskFor(session));
  hideAskQuestion(session.id);
  openChatSession(session.id);
  openChatTaskViewer(taskFor(session));
}

function completeInChat(session) {
  const task = taskFor(session);
  const flow = session.delivery;
  if (activeSessionId !== session.id || flow.step === 'done' || flow.step === 'unresolved') return;
  if (!canMerge(task) || task.pendingMerge.deferredAt !== flow.deferredAt ||
      flow.rows.some(row => !task.pendingMerge.repos.some(repo => repo.key === row.key))) {
    hideAskQuestion(session.id);
    toast('合并范围已变化，请返回任务详情重新检查','warning');
    return;
  }
  if (flow.scenario === 'offline') return toast('网络异常，暂时无法核实，请稍后重试','warning');
  flow.step = 'done';
  const result = recordMergeCompleted(task,flow,session.id);
  flow.partial = result.remaining > 0;
  addTurn(session,flow.direct ? '确认合并' : '核实平台合并结果',
    '已核实 ' + result.targetsText + ' 已合入。' + (result.remaining ? '还有 ' + result.remaining + ' 个仓库待合并。回复「继续合并」处理剩余仓库。' : '合并待办已关闭。') + result.cleanupNote);
  saveChatSessions();
  showMergeSession(session);
}

function askMerge(session,exchange) {
  const flow = session.delivery;
  if (activeSessionId !== session.id || session.exchanges.at(-1) !== exchange ||
      exchange.streaming || flow.scenario === 'offline' || flow.step === 'done' || flow.step === 'unresolved' || !canMerge(taskFor(session))) return;
  const options = flow.direct
    ? [{label:flow.step === 'conflict' ? '按当前方案解决冲突并合并' : '确认直接合并',desc:flow.rows.map(row => row.name + ' → ' + row.target).join('、')}]
    : [{label:'我已在代码平台合并',desc:'核实本次合入结果'}];
  if (flow.direct && flow.step === 'ready') options.push({label:'通过代码平台评审',desc:'生成 MR/PR 链接，等待平台合并'});
  showAskQuestion(session.id,{
    key:'merge-' + session.exchanges.length,
    title:flow.direct ? '是否合入 ' + [...new Set(flow.rows.map(row => row.target))].join('、') + '？' : '平台合并已完成吗？',
    options, cancelLabel:'继续对话',
    onCancel:() => hideAskQuestion(session.id),
    onAnswer:index => {
      if (!index) return completeInChat(session);
      flow.direct = false;
      addTurn(session,'通过代码平台评审',buildAiStreamReply(flow),{showMrLinks:true});
      saveChatSessions();
      showMergeSession(session);
    },
  });
}

function buildMergeSummary(task, flow) {
  const title = (task?.code ? task.code + ' ' : '') + (task?.title || '任务分支合并');
  const branches = flow.rows.map(row => `- ${row.name}：${row.branch} → ${row.target}（${row.diff.length} 个文件）`).join('\n');
  const files = flow.rows.flatMap(row => row.diff.map(file => `- ${row.name}/${file.path}`)).slice(0, 8).join('\n');
  const report = (task?.executionArtifacts || []).slice().reverse().find(item => /测试|验证/.test(String(item.type || item.docTitle || '')));
  const verifyText = report?.summary || (flow.rows.every(row => row.diff.every(file => file.path.startsWith('docs/')))
    ? '仅包含本任务过程文档，阶段验收已通过。'
    : '已完成全部阶段验收，请按平台规则完成评审后合入目标分支。');
  return [
    `## ${title}`,
    '',
    '### 合并范围',
    branches,
    '',
    '### 主要变更',
    files || '- 见分支提交记录',
    '',
    '### 验证结论',
    verifyText,
  ].join('\n');
}

function appendTurnLinks(message, session, exchange) {
  const flow = session.delivery;
  if (exchange.showMrLinks && flow?.rows?.length) {
    const linksWrap = document.createElement('div');
    linksWrap.className = 'tk-merge-links';
    flow.rows.forEach(row => {
      const link = document.createElement('a');
      link.href = row.prefillUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = `去平台建 ${row.kind}：${row.name}（${row.branch} → ${row.target}）↗`;
      link.addEventListener('click', event => {
        event.preventDefault();
        toast(`原型模拟：已打开预填 ${row.kind} 页面（${row.name}：${row.branch} → ${row.target}）`, 'info');
      });
      linksWrap.appendChild(link);
    });
    message.appendChild(linksWrap);

    const summaryText = buildMergeSummary(taskFor(session), flow);
    const summaryBox = document.createElement('div');
    summaryBox.className = 'tk-merge-summary';
    const head = document.createElement('div');
    head.className = 'tk-merge-summary-head';
    const label = document.createElement('span');
    label.textContent = '合并说明摘要';
    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'tk-merge-copy-btn';
    copyBtn.textContent = '复制说明';
    copyBtn.addEventListener('click', () => {
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(summaryText).then(
          () => toast('已复制合并说明摘要', 'success'),
          () => toast('已准备合并说明摘要，可手动选中复制', 'info')
        );
      } else {
        toast('已准备合并说明摘要，可手动选中复制', 'info');
      }
    });
    head.append(label, copyBtn);
    const pre = document.createElement('pre');
    pre.className = 'tk-merge-summary-body';
    pre.textContent = summaryText;
    summaryBox.append(head, pre);
    message.appendChild(summaryBox);
  }
}

export function renderDeliveryTurn(response, session, exchange) {
  const live = exchange.streaming && session.exchanges.at(-1) === exchange;
  const timeline = document.createElement('div');
  timeline.className = 'work-steps';
  response.appendChild(timeline);
  const started = Date.now();
  const steps = exchange.steps || mergeSteps(session.delivery);
  const text = exchange.response || '';
  appendTurnProcess(response, steps, {
    before:timeline, instant:!live, durationMs:exchange.processMs,
    onDone() {
      if (live) exchange.processMs = Date.now() - started;
      const result = createFinalResult(false);
      timeline.appendChild(result);
      const body = result.querySelector('.markdown-content');
      const finish = () => {
        if (live) {
          exchange.streaming = false;
          exchange.durationMs = Date.now() - started;
          saveChatSessions();
        }
        appendTurnLinks(result,session,exchange);
        if (session.delivery.step === 'done' && session.exchanges.at(-1) === exchange) {
          appendTurnFooter(response,{
            text,durationMs:exchange.durationMs || exchange.processMs || 8000,
            agentName:response.parentElement?.querySelector('.chat-agent-identity strong')?.textContent || '',
          });
        }
        if (live) scrollChatBottom();
        queueMicrotask(() => {
          if (!response.isConnected || activeSessionId !== session.id || session.exchanges.at(-1) !== exchange) return;
          previewDiff(session);
          askMerge(session,exchange);
        });
      };
      if (live) streamText(body,text,finish,TASK_STREAM_PACE);
      else {
        body.innerHTML = renderMarkdown(text);
        finish();
      }
    },
  });
}

export function sendDeliveryText(session, text) {
  const flow = session.delivery;
  if (flow?.partial && /^(继续合并|合并剩余仓库)$/.test(text.trim())) {
    openAiMergeInConversation(taskFor(session));
    return true;
  }
  if (!flow || flow.step === 'done') return false;
  if (/查看差异|查看变更|查看代码差异|对比改动/.test(text)) {
    previewDiff(session);
    return true;
  }
  const task = taskFor(session);
  if (!task) return false;
  const scope = /^(?:只|先|仅)合并\s*(.+)$/.exec(text.trim());
  if (scope && canMerge(task)) {
    const matches = task.pendingMerge.repos.filter(repo => repo.name === scope[1].trim());
    if (matches.length !== 1) {
      toast('请指定一个待合并仓库的完整名称','warning');
      return true;
    }
    const all = buildRows(task,taskCodeDeliveryContext(task),task.pendingMerge.repos);
    flow.rows = all.filter(row => row.key === matches[0].key);
    flow.note = flow.rows.map(row => row.conflictNote).filter(Boolean).join('\n');
    flow.step = flow.note ? (flow.scenario === 'unresolvable' ? 'unresolved' : 'conflict') : 'ready';
    addTurn(session,text,buildAiStreamReply(flow),{showMrLinks:!flow.direct});
    saveChatSessions();
    showMergeSession(session);
    return true;
  }
  if (flow.step !== 'unresolved' && /^(确认|确认合并|合并|我已合并|已合并|合并好了)$/.test(text.trim())) {
    askMerge(session,session.exchanges.at(-1));
    return true;
  }
  if (flow.step === 'conflict' || flow.step === 'unresolved') {
    const target = /目标分支/.test(text);
    const source = /任务分支/.test(text);
    flow.step = 'conflict';
    if (target || source) {
      flow.rows.forEach(row => row.diff.forEach(file => {
        file.after = target ? file.before : (file.source || file.after);
      }));
    }
    flow.note = target ? '已按你的要求采用目标分支版本。' : source ? '已按你的要求采用任务分支版本。' : `已按你的意见调整冲突方案：${text}`;
    addTurn(session, text, buildAiStreamReply(flow), {
      streaming: true,
    });
  } else {
    addTurn(session,text,buildAiStreamReply(flow),{showMrLinks:!flow.direct});
  }
  saveChatSessions();
  showMergeSession(session);
  return true;
}

function openAiMergeInConversation(task) {
  const currentTask = tkGetTasks().find(row => row.id === task.id) || task;
  if (!canMerge(currentTask)) return;
  const info = taskCodeDeliveryContext(currentTask);
  if (!info) {
    toast('未找到任务代码仓库，请检查空间仓库配置', 'warning');
    return;
  }
  const targetRepos = currentTask.pendingMerge.repos;
  if (!targetRepos.length) return;
  const stageId = currentTask.pendingMerge.stageId;

  const rows = buildRows(currentTask, info, targetRepos);
  const scenario = currentTask.branchMergeDemoKey ? currentTask.mergeScenario : '';
  const direct = !['protected','pr','mr','squash','offline'].includes(scenario);
  const hasConflict = rows.some(row => row.hasConflict);
  const step = scenario === 'unresolvable' ? 'unresolved' : hasConflict ? 'conflict' : 'ready';
  const flow = {
    step,
    deferredAt: currentTask.pendingMerge.deferredAt,
    rows,
    direct,
    scenario,
    stageId,
    isFinal: true,
    note: rows.map(row => row.conflictNote).filter(Boolean).join('\n'),
  };
  const existing = chatSessions.find(row => row.taskId === currentTask.id &&
    row.ownerId === tkCurrentUserId() && row.mergeRound != null && (row.delivery?.step !== 'done' || row.delivery?.partial) &&
    row.delivery?.deferredAt === flow.deferredAt);
  if (existing && !existing.delivery.partial && existing.delivery.rows.length === rows.length &&
      rows.every(repo => existing.delivery.rows.some(row => row.key === repo.key))) {
    const last = existing.exchanges.at(-1);
    if (last?.mergeRecord && !last.steps) {
      last.steps = mergeSteps(existing.delivery);
      last.response = buildAiStreamReply(existing.delivery);
      last.streaming = true;
      saveChatSessions();
    }
    showMergeSession(existing);
    return;
  }
  const session = existing || createChatSession('分支合并',currentTask.id);
  session.teamId = '';
  session.executionPick = {kind:null,id:'',auto:false};
  session.mergeRound = session.mergeRound ?? (currentTask.codeDeliveries?.length || 0) + 1;
  session.stageId = 'branch-merge';
  session.delivery = flow;
  addTurn(session,buildMergePrompt(rows),buildAiStreamReply(flow),{
    streaming:true,showMrLinks:!direct && step === 'ready',
  });
  saveChatSessions();
  showMergeSession(session);
}

export function checkAndConfirmStageApproval(task, onApprove) {
  showTaskStageConfirm(task, () => onApprove({}));
}

function canMerge(task) {
  return canHandleTaskMerge(task);
}

function initMergeReassignDialog() {
  const dialog = document.createElement('dialog');
  dialog.className = 'tk-stage-return tk-merge-reassign';
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-labelledby', 'tkMergeReassignTitle');
  dialog.innerHTML =
    '<form>' +
      '<div class="tk-stage-return-head">' +
        '<h2 id="tkMergeReassignTitle">改派合并责任人</h2>' +
        '<button type="button" class="tk-stage-return-close" data-reassign-cancel aria-label="关闭">' +
          '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>' +
        '</button>' +
      '</div>' +
      '<p class="tk-stage-return-notice"><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="currentColor"/><path d="M12 11v6m0-10v1" stroke="var(--bg)" stroke-width="2" stroke-linecap="round"/></svg><span id="tkMergeReassignNotice"></span></p>' +
      '<div class="tk-stage-return-field">' +
        '<label for="tkMergeReassignTarget">改派给<span class="tk-stage-return-required" aria-hidden="true">*</span></label>' +
        '<div class="tk-stage-return-select shared-select-host">' +
          '<select id="tkMergeReassignTarget" required><option value="" disabled selected>请选择成员</option></select>' +
        '</div>' +
      '</div>' +
      '<p class="tk-stage-return-error" role="alert" hidden></p>' +
      '<div class="tk-stage-return-actions"><button type="button" data-reassign-cancel>取消</button><button type="submit">确定改派</button></div>' +
    '</form>';
  document.body.appendChild(dialog);
  let taskId = null, trigger = null;
  const select = dialog.querySelector('select');
  const notice = dialog.querySelector('#tkMergeReassignNotice');
  const error = dialog.querySelector('[role="alert"]');
  initSelectDropdowns([select]);
  select.style.display = 'none';
  const selectTrigger = select.nextElementSibling;
  selectTrigger.classList.add('shared-select-trigger');
  select.addEventListener('invalid', event => {
    event.preventDefault();
    error.textContent = '请选择新的合并责任人';
    error.hidden = false;
    selectTrigger.focus();
  });
  dialog.querySelectorAll('[data-reassign-cancel]').forEach(button => button.addEventListener('click', () => dialog.close()));
  dialog.addEventListener('close', () => {
    const popup = dialog.querySelector('.niu-select-popup');
    if (popup) popup.hidden = true;
    selectTrigger.setAttribute('aria-expanded', 'false');
    if (trigger?.isConnected) trigger.focus();
  });
  dialog.querySelector('form').addEventListener('submit', event => {
    event.preventDefault();
    const task = tkGetTasks().find(row => row.id === taskId);
    if (!canReassignMergeHandler(task)) {
      dialog.close();
      toast('当前任务状态或权限已变更', 'warning');
      return;
    }
    const nextHandlerId = select.value;
    if (!nextHandlerId) {
      error.textContent = '请选择新的合并责任人';
      error.hidden = false;
      selectTrigger.focus();
      return;
    }
    const nextPerson = tkGetPerson(nextHandlerId);
    const time = new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Kuala_Lumpur' });
    notifyTask(task, {
      pendingMerge: {
        ...task.pendingMerge,
        handlerId: nextHandlerId,
        missingHistory: false,
        noWritePermission: false,
      },
      statusHistory: [...(task.statusHistory || []), {
        from: task.status,
        to: task.status,
        authorId: tkCurrentUserId(),
        actorKind: 'person',
        stageId: task.pendingMerge.stageId,
        time,
        message: `将分支合并责任人改派给「${nextPerson.name}」`,
      }],
    });
    dialog.close();
    toast('已将合并责任人改派给「' + nextPerson.name + '」', 'success');
  });
  return function open(task, opener) {
    if (!canReassignMergeHandler(task)) return;
    const targets = mergeReassignTargets(task);
    if (!targets.length) {
      toast('当前空间没有可改派的其他成员，你可以直接兜底处理合并', 'warning');
      return;
    }
    taskId = task.id;
    trigger = opener || null;
    const reason = task.pendingMerge.missingHistory
      ? '历史交接记录缺失，无法自动确定归属。'
      : task.pendingMerge.noWritePermission
        ? '原合并责任人无仓库写入权限。'
        : taskMergeFallbackRequired(task)
          ? '原合并责任人已离开空间。'
          : '';
    notice.textContent = reason + '改派后由所选成员接收合并待办并处理剩余分支。';
    select.replaceChildren(new Option('请选择成员', ''));
    select.options[0].disabled = true;
    targets.forEach(person => select.add(new Option(person.name, person.id)));
    select.selectedIndex = 0;
    select.dispatchEvent(new Event('change'));
    error.hidden = true;
    dialog.showModal();
    selectTrigger.focus();
  };
}

function verifyMerge(task) {
  if (!canMerge(task)) return;
  const repos = task.pendingMerge.repos;
  const rows = repos;
  if (!rows.length) return;
  const manual = task.mergeScenario === 'squash';
  if (task.mergeScenario === 'offline') return toast('网络异常，无法核实合并结果，请稍后重试','warning');
  const scope = rows.map(row => row.name + ' · ' + row.branch + ' → ' + row.target).join('、');
  const note = manual ? 'Squash 后无法自动核实，请确认全部改动已合入。远端任务分支将保留。' : '模拟核实结果为全部改动已合入。';
  showTaskConfirm(scope + '。' + note, () => {
      const latest = tkGetTasks().find(row => row.id === task.id);
    if (!canMerge(latest) || latest.pendingMerge.repos !== repos) return;
    recordMergeCompleted(latest,{rows,stageId:latest.pendingMerge.stageId},null,manual);
    toast('已更新分支合并结果','success');
  }, '标记合并', '确认标记','primary');
}

export function initTaskCodeDelivery() {
  const openMergeReassign = initMergeReassignDialog();
  document.addEventListener('lingee:code-delivery-supplement', event => {
    const task = tkGetTasks().find(row => row.id === Number(event.detail.taskId));
    if (task) openAiMergeInConversation(task);
  });
  document.addEventListener('click', event => {
    const reassign = event.target.closest('[data-reassign-merge-task]');
    if (reassign) {
      event.stopPropagation();
      const task = tkGetTasks().find(row => row.id === Number(reassign.dataset.reassignMergeTask));
      if (task) openMergeReassign(task, reassign);
      return;
    }
    const verify = event.target.closest('[data-verify-task]');
    if (verify) {
      event.stopPropagation();
      verifyMerge(tkGetTasks().find(row => row.id === Number(verify.dataset.verifyTask)));
      return;
    }
    const entry = event.target.closest('[data-tk-supplement-merge],[data-list-task-action="merge"]');
    if (!entry) return;
    event.stopPropagation();
    const task = tkGetTasks().find(row => row.id === Number(entry.dataset.tkSupplementMerge || entry.dataset.listTaskId));
    if (task) openAiMergeInConversation(task);
  }, true);
}
