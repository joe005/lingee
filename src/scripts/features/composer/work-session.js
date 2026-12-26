import { isLocal, account } from '../../pages/my-work/assignment.js';
import { buildWorkMrUrl } from '../../pages/my-work/space-context.js';
// 工作分工只保存关联标识，智能体的对话统一走现有会话存储与输入区。
import { showView, setNavActiveByView } from '../../core/view.js';
import { toast } from '../../core/toast.js';
import {
  chatSessions,
  isMyChatSession,
  renderChatSessions,
  saveChatSessions,
  addSessionExchange,
} from './sessions.js';
import { openChatSession } from './session-open.js';
import {
  appendUserMessage,
  appendAssistantMessage,
  createFinalResult,
  messagesList,
  scrollChatBottom,
} from './messages.js';
import { chatInput, refreshChatSend } from './send.js';
import { renderDraftAttachments } from './attachments.js';

function ensureWorkSession(task, work, space = null, branch = '') {
  let session = chatSessions.find((s) => s.work?.id === work.localWorkId && isMyChatSession(s));
  if (!session) {
    session = {
      id: work.localWorkId,
      title: work.title,
      ownerId: account(),
      exchanges: [],
      taskId: null,
    };
    chatSessions.unshift(session);
    session.projectId = 'my-work';
    session.teamId = '';
    session.executionPick = { kind: null, id: '', auto: false };
    session.work = { id: work.localWorkId, who: work.who };
    const prompt = [
      work.brief || task.goal,
      '请负责「' + work.title + '」。',
      work.criteria ? '验收标准 · ' + work.criteria : '',
    ]
      .filter(Boolean)
      .join('\n');
    session.exchanges.push({ prompt, done: true });
    const history = work.history.map((text, k) => [k % 2 ? '我' : work.who, text]);
    for (const [sender, text] of history.concat(work.chat || [])) {
      if (sender === '我') session.exchanges.push({ prompt: text, done: true });
      else if (session.exchanges.length) session.exchanges.at(-1).response = text;
    }
    session.work.syncedChatLen = (work.chat || []).length;
    if (work.question) session.exchanges.at(-1).response = work.question;
  } else {
    const chat = work.chat || [];
    const synced = session.work.syncedChatLen ?? chat.length;
    if (chat.length > synced) {
      for (const [sender, text] of chat.slice(synced)) {
        if (sender === '我') session.exchanges.push({ prompt: text, done: true });
        else if (session.exchanges.length) session.exchanges.at(-1).response = text;
      }
      session.work.syncedChatLen = chat.length;
    }
  }
  if (space) {
    session.work.spaceName = space.name;
    session.work.repo = space.repo;
    session.work.branch = branch || space.branch;
    session.work.envPrepared = true;
  }
  update(session, task, work);
  saveChatSessions();
  return session;
}
function update(session, task, work) {
  const notes = work.supplements || [];
  for (const [idx, note] of notes.entries()) {
    if (note.status !== '已补充到执行' || session.exchanges.some((x) => x.supplementIndex === idx))
      continue;
    const body = note.kind && note.text.startsWith(note.kind + '\n')
      ? note.text.slice(note.kind.length + 1)
      : note.text;
    session.exchanges.push({
      prompt: (note.kind ? note.by + ' · ' + note.kind : '需求补充') + '\n' + body,
      response: '已带入当前工作。',
      done: true,
      supplementIndex: idx,
    });
  }
  Object.assign(session.work, {
    assignedBy: work.assignedBy,
    queued: notes.filter((x) => x.status === '已排队').length,
    held: notes.filter((x) => x.status === '暂不执行').length,
    question: work.question,
    result: work.result,
    waiting: !!work.waiting,
    locked: !!(task.done || task.transfer || work.waiting || work.result || !isLocal(work)),
  });
}
function ensureWorkMergeModal() {
  let overlay = document.getElementById('mwStreamMergeOverlay');
  if (overlay) return overlay;
  overlay = document.createElement('div');
  overlay.id = 'mwStreamMergeOverlay';
  overlay.className = 'tk-merge-confirm-overlay';
  overlay.hidden = true;
  overlay.innerHTML =
    '<div class="tk-merge-confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="mwMergeTitle">' +
    '  <div class="tk-merge-confirm-head">' +
    '    <div><h3 id="mwMergeTitle"></h3><p class="tk-merge-confirm-sub" id="mwMergeSub"></p></div>' +
    '    <button type="button" class="tk-merge-confirm-close" data-mwm-close aria-label="关闭">×</button>' +
    '  </div>' +
    '  <div class="tk-merge-confirm-body">' +
    '    <div class="tk-merge-confirm-repos" id="mwMergeRepo"></div>' +
    '    <div class="tk-merge-confirm-policy" id="mwMergeDesc"></div>' +
    '    <div class="tk-merge-confirm-extra" id="mwMergeExtra"></div>' +
    '  </div>' +
    '  <div class="tk-merge-confirm-foot">' +
    '    <span></span>' +
    '    <div class="tk-merge-confirm-actions">' +
    '      <button type="button" class="tk-merge-confirm-cancel" data-mwm-close>稍后处理</button>' +
    '      <button type="button" class="tk-merge-confirm-primary" data-mwm-ok>确认合并</button>' +
    '    </div>' +
    '  </div>' +
    '</div>';
  document.body.appendChild(overlay);
  return overlay;
}

function openWorkMergeConfirm(session) {
  const m = session.work?.merge;
  if (!m || m.done) return;
  const overlay = ensureWorkMergeModal();
  const isDirect = m.mergeMode === 'direct';
  overlay.querySelector('#mwMergeTitle').textContent = isDirect ? '确认合并到目标分支' : '确认 MR/PR 合并';
  overlay.querySelector('#mwMergeSub').textContent = m.spaceName + ' · ' + (isDirect ? '直接合并' : '代码平台 MR/PR');
  overlay.querySelector('#mwMergeRepo').innerHTML =
    '<div class="tk-merge-confirm-repo"><div class="tk-merge-confirm-repo-top"><strong>' +
    m.repo +
    '</strong></div><code>' +
    m.branch +
    ' → ' +
    m.target +
    '</code></div>';
  overlay.querySelector('#mwMergeDesc').textContent = isDirect
    ? 'AI 已拉取最新目标分支并完成合并预检（无冲突，不使用 --force）。确认后将直接合入目标分支并推送。'
    : 'AI 已推送最新任务分支并生成预填 MR/PR 链接，请在代码平台完成合并后点击确认。';
  overlay.querySelector('#mwMergeExtra').innerHTML = isDirect
    ? ''
    : '<button type="button" class="tk-merge-confirm-mr-btn" data-mwm-mr>去平台建 MR/PR（' + m.repo + '）↗</button>';
  overlay.querySelector('[data-mwm-ok]').textContent = isDirect ? '确认合并' : '确认已合并';
  overlay.hidden = false;

  const close = () => {
    overlay.hidden = true;
  };
  overlay.onclick = (event) => {
    if (event.target === overlay || event.target.closest('[data-mwm-close]')) {
      close();
      return;
    }
    if (event.target.closest('[data-mwm-mr]')) {
      toast('原型模拟：已打开预填 MR/PR 页面（' + m.branch + ' → ' + m.target + '）', 'info');
      return;
    }
    if (event.target.closest('[data-mwm-ok]')) {
      close();
      m.done = true;
      session.work.locked = true;
      session.exchanges.push({
        prompt: isDirect ? '确认合并' : '确认已完成平台合并',
        response: '已将 ' + m.branch + ' 合入 ' + m.target + '，并按空间设置完成收口。',
        done: true,
      });
      saveChatSessions();
      document.dispatchEvent(
        new CustomEvent('lingee:work-merged', {
          detail: { title: m.taskTitle, target: m.target, branch: m.branch },
        }),
      );
      showView('my-work');
      setNavActiveByView('my-work');
      toast('代码已合并到 ' + m.target, 'success');
    }
  };
}

export function initWorkSessions() {
  document.addEventListener('lingee:open-work-session', ({ detail: { task, work, space, branch } }) => {
    if (isLocal(work)) openChatSession(ensureWorkSession(task, work, space, branch).id);
  });
  document.addEventListener('lingee:open-work-merge', ({ detail: { task, space } }) => {
    const mergeId = 'mw-merge-' + (task.code || task.title);
    let session = chatSessions.find((s) => s.id === mergeId && isMyChatSession(s));
    if (!session) {
      session = {
        id: mergeId,
        title: task.title + ' · 代码合并',
        ownerId: account(),
        exchanges: [],
        taskId: null,
        projectId: 'my-work',
        teamId: '',
        executionPick: { kind: null, id: '', auto: false },
        work: { id: mergeId, who: '开发专家', locked: false },
      };
      chatSessions.unshift(session);
    }
    const isDirect = space.mergeMode === 'direct';
    const mrUrl = buildWorkMrUrl(task, space);
    session.work.spaceName = space.name;
    session.work.repo = space.repo;
    session.work.branch = space.branch;
    session.work.envPrepared = true;
    session.work.locked = false;
    session.work.merge = {
      taskTitle: task.title,
      spaceName: space.name,
      repo: space.repo,
      branch: space.branch,
      target: space.target,
      mergeMode: space.mergeMode,
      mrUrl,
      done: false,
    };
    const prompt = isDirect
      ? '请将任务分支 ' + space.branch + ' 合并到目标分支 ' + space.target + '（空间策略：直接合并）。先拉取最新目标分支预检，无冲突后确认推送（禁止 --force）。'
      : '请推送任务分支 ' + space.branch + ' 并生成合入 ' + space.target + ' 的预填 MR/PR 链接（空间策略：代码平台 MR/PR，严禁直推目标分支）。';
    const response = isDirect
      ? '1. 已静默拉取最新目标分支 ' + space.target + '… 完成\n2. 正在执行合并预检（' + space.repo + '：' + space.branch + ' → ' + space.target + '）… 无冲突\n3. 已准备就绪，请在弹窗中确认是否合入并推送。'
      : '1. 已推送最新任务分支 ' + space.branch + '（按护栏未直推目标分支）… 完成\n2. 已拉取目标分支 ' + space.target + ' 检查冲突… 无冲突\n3. 已生成预填 MR/PR 链接，请在弹窗中前往平台合并并确认。';
    session.exchanges.push({ prompt, response, done: true, streamingMerge: true });
    saveChatSessions();
    openChatSession(session.id);
  });
  document.addEventListener('lingee:work-supplement', ({ detail: { task, work, pending = [] } }) => {
    if (!isLocal(work)) return;
    for (const note of pending) note.status = '已补充到执行';
    ensureWorkSession(task, work);
    renderChatSessions();
  });
  document.addEventListener('lingee:work-updated', ({ detail: { task, work, revision, prompt, response } }) => {
    const session = chatSessions.find((s) => s.work?.id === work.localWorkId && isMyChatSession(s));
    if (!session) return;
    if (revision)
      session.exchanges.push({
        prompt: '退回修改 · ' + revision,
        response: '已收到修改意见，继续处理。',
        done: true,
      });
    if (prompt) {
      session.exchanges.push({ prompt, response: response || '', done: true });
      session.work.syncedChatLen = (work.chat || []).length;
    }
    update(session, task, work);
    saveChatSessions();
  });
}
function reply(text) {
  const response = appendAssistantMessage();
  const result = createFinalResult(false);
  result.querySelector('.markdown-content').textContent = text;
  response.appendChild(result);
}
export function renderWorkSession(session) {
  const { id, who, question, locked, result } = session.work;
  const actions = document.createElement('div');
  actions.className = 'work-session-bar';
  function action(label, op) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.onclick = () => {
      if (op === 'queue' || op === 'held') {
        document.dispatchEvent(new CustomEvent('lingee:apply-work-notes', { detail: { id, op } }));
        messagesList.replaceChildren();
        renderWorkSession(session);
        return;
      }
      showView('my-work');
      setNavActiveByView('my-work');
      document.dispatchEvent(new CustomEvent('lingee:resume-work', { detail: { id, op } }));
    };
    actions.append(button);
  }
  action('← 我的工作', 'return');
  actions.append(
    who + ' · ' + (result ? '已交付' : session.work.waiting ? '等待上游交付' : locked ? '只读' : question ? '等我回答' : '执行中'),
  );
  if (!locked && session.work.queued)
    action('结束本轮并处理排队补充 (' + session.work.queued + ')', 'queue');
  if (!locked && session.work.held) action('带入暂存补充 (' + session.work.held + ')', 'held');
  if (!locked && !question && !session.work.queued && !session.work.merge) action('完成工作', 'deliver');
  if (session.work.merge && !session.work.merge.done) {
    const confirmBtn = document.createElement('button');
    confirmBtn.type = 'button';
    confirmBtn.textContent = session.work.merge.mergeMode === 'direct' ? '确认合并' : '确认已合并';
    confirmBtn.onclick = () => openWorkMergeConfirm(session);
    actions.append(confirmBtn);
  }
  messagesList.append(actions);
  if (session.work.envPrepared && session.work.branch) {
    const envNote = document.createElement('div');
    envNote.className = 'work-session-env';
    envNote.textContent =
      '✓ 本机环境已静默就绪 · ' +
      (session.work.spaceName ? session.work.spaceName + ' · ' : '') +
      session.work.branch +
      '（已复用空间凭据）';
    messagesList.append(envNote);
  }
  for (const ex of session.exchanges) {
    appendUserMessage(ex.prompt, null, ex.attachments);
    if (ex.streamingMerge) {
      ex.streamingMerge = false;
      const response = appendAssistantMessage();
      const resultBox = createFinalResult(false);
      const md = resultBox.querySelector('.markdown-content');
      response.appendChild(resultBox);
      const full = String(ex.response || '');
      let pos = 0;
      const step = Math.max(3, Math.ceil(full.length / 45));
      const tick = () => {
        if (!md.isConnected) return;
        pos = Math.min(full.length, pos + step);
        md.textContent = full.slice(0, pos);
        scrollChatBottom();
        if (pos < full.length) {
          setTimeout(tick, 26);
          return;
        }
        saveChatSessions();
        setTimeout(() => openWorkMergeConfirm(session), 160);
      };
      setTimeout(tick, 50);
    } else if (ex.response) {
      reply(ex.response);
    }
  }
  if (result) reply(result);
  else if (!session.exchanges.at(-1)?.response) reply(who + '正在处理「' + session.title + '」');
  chatInput.contentEditable = String(!locked);
  chatInput.dataset.placeholder = locked
    ? '会话只读'
    : question
      ? '回答问题，回复将同步到任务结论'
      : '补充要求给' + who;
  refreshChatSend();
  scrollChatBottom();
}
export function sendWorkSession(session, text, skill) {
  if (
    (session.work.assignedBy && session.work.assignedBy !== account()) ||
    session.work.locked ||
    (!text && session.work.question)
  )
    return;
  const index = addSessionExchange(text, skill);
  const ex = session.exchanges[index];
  if (session.work.question) {
    document.dispatchEvent(
      new CustomEvent('lingee:work-answer', { detail: { id: session.work.id, text } }),
    );
    session.work.question = '';
    ex.response = '已记录确认的规则，继续处理「' + session.title + '」。';
  } else ex.response = '已收到补充要求，继续处理「' + session.title + '」。';
  ex.done = true;
  document.dispatchEvent(
    new CustomEvent('lingee:work-session-msg', {
      detail: { id: session.work.id, prompt: text, response: ex.response },
    }),
  );
  session.work.syncedChatLen = (session.work.syncedChatLen ?? 0) + 2;
  saveChatSessions();
  chatInput.textContent = '';
  renderDraftAttachments(session);
  messagesList.replaceChildren();
  renderWorkSession(session);
  chatInput.focus();
}
