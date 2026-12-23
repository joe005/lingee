import { isLocal, account } from '../../pages/my-work/assignment.js';
// 工作分工只保存关联标识，智能体的对话统一走现有会话存储与输入区。
import { showView, setNavActiveByView } from '../../core/view.js';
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

function ensureWorkSession(task, work) {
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
      else session.exchanges.at(-1).response = text;
    }
    if (work.question) session.exchanges.at(-1).response = work.question;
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
    session.exchanges.push({
      prompt: '需求补充 · ' + note.text,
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
    locked: !!(task.owner || task.done || work.result),
  });
}
export function initWorkSessions() {
  document.addEventListener('lingee:open-work-session', ({ detail: { task, work } }) => {
    if (isLocal(work)) openChatSession(ensureWorkSession(task, work).id);
  });
  document.addEventListener('lingee:work-supplement', ({ detail: { task, work } }) => {
    if (!isLocal(work)) return;
    ensureWorkSession(task, work);
    renderChatSessions();
  });
  document.addEventListener('lingee:work-updated', ({ detail: { task, work, revision } }) => {
    const session = chatSessions.find((s) => s.work?.id === work.localWorkId && isMyChatSession(s));
    if (!session) return;
    if (revision)
      session.exchanges.push({
        prompt: '退回修改 · ' + revision,
        response: '已收到修改意见，继续处理。',
        done: true,
      });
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
    who + ' · ' + (result ? '已交付' : locked ? '只读' : question ? '等我回答' : '执行中'),
  );
  if (!locked && session.work.queued)
    action('结束本轮并处理排队补充 (' + session.work.queued + ')', 'queue');
  if (!locked && session.work.held) action('带入暂存补充 (' + session.work.held + ')', 'held');
  if (!locked && !question && !session.work.queued) action('完成工作', 'deliver');
  messagesList.append(actions);
  for (const ex of session.exchanges) {
    appendUserMessage(ex.prompt, null, ex.attachments);
    if (ex.response) reply(ex.response);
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
  saveChatSessions();
  chatInput.textContent = '';
  renderDraftAttachments(session);
  messagesList.replaceChildren();
  renderWorkSession(session);
  chatInput.focus();
}
