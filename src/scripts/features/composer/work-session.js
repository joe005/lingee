import { simulateWorkReply } from '../../pages/my-work/simulation.js';
import { isLocal, account } from '../../pages/my-work/assignment.js';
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
      if (sender === '我') session.exchanges.push({ prompt: text, done: true, workFollowUp: true });
      else if (session.exchanges.length) session.exchanges.at(-1).response = text;
    }
    session.work.syncedChatLen = (work.chat || []).length;
    if (work.question) session.exchanges.at(-1).response = work.question;
  } else {
    const chat = work.chat || [];
    const synced = session.work.syncedChatLen ?? chat.length;
    if (chat.length > synced) {
      for (const [sender, text] of chat.slice(synced)) {
        if (sender === '我') session.exchanges.push({ prompt: text, done: true, workFollowUp: true });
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
    taskTitle: task.title,
    taskCode: task.code,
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
  overlay.querySelector('#mwMergeTitle').textContent = isDirect ? '模拟合并到目标分支' : '模拟 MR/PR 合并';
  overlay.querySelector('#mwMergeSub').textContent = m.spaceName + ' · ' + (isDirect ? '直接合并' : '代码平台 MR/PR');
  const repo = overlay.querySelector('#mwMergeRepo');
  repo.innerHTML = '<div class="tk-merge-confirm-repo"><div class="tk-merge-confirm-repo-top"><strong></strong></div><code></code></div>';
  repo.querySelector('strong').textContent = m.repo;
  repo.querySelector('code').textContent = m.branch + ' → ' + m.target;
  overlay.querySelector('#mwMergeDesc').textContent = '仅更新原型中的合并状态，不会推送代码、创建 MR/PR 或修改远端仓库。';
  overlay.querySelector('#mwMergeExtra').innerHTML = isDirect
    ? ''
    : '<button type="button" class="tk-merge-confirm-mr-btn" data-mwm-mr>模拟创建 MR/PR</button>';
  overlay.querySelector('[data-mwm-ok]').textContent = '确认模拟合并';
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
      toast('已模拟创建 MR/PR（' + m.branch + ' → ' + m.target + '）', 'info');
      return;
    }
    if (event.target.closest('[data-mwm-ok]')) {
      close();
      m.done = true;
      session.work.locked = true;
      session.exchanges.push({
        prompt: '确认模拟合并',
        response: '已模拟将 ' + m.branch + ' 合入 ' + m.target + '。',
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
      toast('已模拟合并到 ' + m.target, 'success');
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
        title: task.title + ' · 模拟代码合并',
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
      done: false,
    };
    const prompt = '模拟将 ' + space.branch + ' 合入 ' + space.target;
    const response = '模拟合并 · ' + space.repo + ' · ' + (isDirect ? '直接合并' : 'MR/PR') +
      '。仅演示操作流程，未连接远端仓库。';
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
      session.exchanges.push({ prompt, response: response || '', done: true, workFollowUp: true });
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
  const header = document.querySelector('#view-chat .chat-header-info');
  if (header) {
    header.querySelector('.work-task-link')?.remove();
    const link = document.createElement('a');
    link.className = 'work-task-link';
    link.href = new URL('my-work', location.href).href;
    link.textContent = [
      session.work.taskCode,
      session.work.taskTitle || session.work.merge?.taskTitle || '我的工作',
    ]
      .filter(Boolean)
      .join(' ');
    link.title = '返回任务详情 · ' + link.textContent;
    link.onclick = (event) => {
      event.preventDefault();
      showView('my-work');
      setNavActiveByView('my-work');
      document.dispatchEvent(new CustomEvent('lingee:resume-work', { detail: { id, op: 'return' } }));
    };
    header.append(link);
  }
  actions.append(
    who + ' · ' + (result ? '已交付' : session.work.waiting ? '等待上游交付' : locked ? '只读' : question ? '等我回答' : '执行中'),
  );
  if (!session.work.merge) {
    const tag = document.createElement('span');
    tag.className = 'ui-tag ui-tag--sm ui-tag--filled ui-tag--processing';
    tag.textContent = '模拟执行 · 未连接真实模型';
    actions.append(tag);
  }
  if (!locked && session.work.queued)
    action('结束本轮并处理排队补充 (' + session.work.queued + ')', 'queue');
  if (!locked && session.work.held) action('带入暂存补充 (' + session.work.held + ')', 'held');
  const hasDialogue = session.exchanges.some(exchange => exchange.workFollowUp);
  if (!locked && !question && !session.work.queued && !session.work.merge && hasDialogue)
    action('准备交付', 'deliver');
  if (session.work.merge && !session.work.merge.done) {
    const confirmBtn = document.createElement('button');
    confirmBtn.type = 'button';
    confirmBtn.textContent = '确认模拟合并';
    confirmBtn.onclick = () => openWorkMergeConfirm(session);
    actions.append(confirmBtn);
  }
  messagesList.append(actions);
  if (session.work.envPrepared && session.work.branch) {
    const envNote = document.createElement('div');
    envNote.className = 'work-session-env';
    envNote.textContent =
      '模拟分支 · ' + (session.work.spaceName ? session.work.spaceName + ' · ' : '') + session.work.branch;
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
  else if (!session.exchanges.at(-1)?.response) reply('可发送工作要求，体验原型预设回复。');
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
  }
  ex.workFollowUp = true;
  ex.response = simulateWorkReply(text, session.title);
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
