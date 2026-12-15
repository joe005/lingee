/* 任务会话结束后，在输入框上方给出下一步提示词；点击只填入输入框，不直接发送 */
import { activeSessionId, chatSessions } from './sessions.js';
import { tkGetTasks } from '../tasks-v2/data.js';
import { taskExecutionStages } from '../tasks-v2/task-execution.js';

function currentStageName(task) {
  if (!task) return '';
  var stage = taskExecutionStages(task).find(function (row) { return row.id === task.executionStageId; });
  return stage?.name || '';
}

var NEXT_PROMPTS = {
  /* 阶段已流转到下一阶段 */
  ended: function (task) {
    var nextStage = currentStageName(task);
    var list = nextStage ? ['开始执行「' + nextStage + '」'] : [];
    list.push('检查本阶段产物，列出风险和遗漏');
    list.push('说明本阶段的关键取舍');
    return list;
  },
  /* 任务交付完成 */
  confirmed: function () {
    return ['总结本任务的交付结果', '生成一份验收清单', '回顾本次改动的风险点'];
  },
};

function endedSession() {
  var session = chatSessions.find(function (row) { return row.id === activeSessionId; });
  if (!session || session.delivery) return null;
  return session.demoState === 'ended' || session.demoState === 'confirmed' ? session : null;
}

function sessionTask(session) {
  if (session.taskId == null) return null;
  return tkGetTasks().find(function (row) { return row.id === Number(session.taskId); }) || null;
}

function renderChatNextPrompts() {
  var host = document.getElementById('chatNextPrompts');
  if (!host) return;
  host.hidden = true;
  host.replaceChildren();
  var session = endedSession();
  if (!session) return;
  var input = document.getElementById('chatInput');
  if (input && input.textContent.trim()) return;
  var prompts = (NEXT_PROMPTS[session.demoState] || function () { return []; })(sessionTask(session));
  if (!prompts.length) return;
  prompts.forEach(function (text) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chat-next-prompt';
    btn.setAttribute('data-chat-next-prompt', '');
    btn.textContent = text;
    host.appendChild(btn);
  });
  host.hidden = false;
}

function initChatNextPrompts() {
  var host = document.getElementById('chatNextPrompts');
  var input = document.getElementById('chatInput');
  if (!host || !input) return;
  host.addEventListener('click', function (event) {
    var btn = event.target.closest('[data-chat-next-prompt]');
    if (!btn) return;
    input.textContent = btn.textContent || '';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.focus();
    var range = document.createRange();
    range.selectNodeContents(input);
    range.collapse(false);
    var selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
  });
  input.addEventListener('input', function () {
    renderChatNextPrompts();
  });
}

export { initChatNextPrompts, renderChatNextPrompts };
