import { toast } from '../../core/toast.js';
/* 对话：回复尾操作栏（复制回复、重新生成、分叉到新会话、分享）与本轮元信息（智能体 · 模型 · 耗时、共消耗），
   对齐真实版会话的回复尾；分叉与分享在原型中只给出结果提示 */

var ICONS = {
  copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  regenerate: '<path d="M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15 6.7L3 16"/><path d="M8 16H3v5"/>',
  fork: '<circle cx="6" cy="6" r="2"/><circle cx="18" cy="6" r="2"/><circle cx="12" cy="18" r="2"/><path d="M6 8v1a3 3 0 0 0 3 3h6a3 3 0 0 0 3-3V8M12 12v4"/>',
  share: '<path d="M9.75 2C10.3022 2.00007 10.75 2.44776 10.75 3C10.75 3.55224 10.3022 3.99993 9.75 4H6C4.89549 4.00007 4 4.89547 4 6V18C4 19.1045 4.89549 19.9999 6 20H18C19.1045 19.9999 20 19.1045 20 18V14.25C20 13.6978 20.4478 13.2501 21 13.25C21.5522 13.2501 22 13.6978 22 14.25V18C22 20.2091 20.2091 21.9999 18 22H6C3.79092 21.9999 2 20.2091 2 18V6C2 3.7909 3.79092 2.00007 6 2H9.75Z" fill="currentColor"/><path d="M20 2C21.1045 2.00007 22 2.89547 22 4V9C22 9.55224 21.5522 9.99993 21 10C20.4478 9.99993 20 9.55224 20 9V5.41406L13.707 11.707C13.3165 12.0975 12.6835 12.0975 12.293 11.707C11.9025 11.3165 11.9025 10.6835 12.293 10.293L18.5859 4H15.5C14.9478 3.99993 14.5 3.55224 14.5 3C14.5 2.44776 14.9478 2.00007 15.5 2H20Z" fill="currentColor"/>',
  credits: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>'
};

function icon(name) {
  if (name === 'share') {
    return '<svg class="ic" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' + ICONS[name] + '</svg>';
  }
  return '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[name] + '</svg>';
}

function formatDuration(ms) {
  var seconds = Math.max(1, Math.round(ms / 1000));
  if (seconds < 60) return seconds + 's';
  return Math.floor(seconds / 60) + 'm ' + (seconds % 60) + 's';
}

/* 客户端回复尾写执行模式「专家」，不写模型名 */
function currentModelLabel() {
  return '专家';
}

function copyText(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
  return Promise.reject(new Error('clipboard unavailable'));
}

/* opts: text 回复正文，durationMs 本轮耗时，agentName 执行方名称，onRegenerate 重新生成回调（任务会话不提供） */
function appendTurnFooter(responseEl, opts) {
  var footer = document.createElement('div');
  footer.className = 'chat-turn-footer';
  var credits = (Math.max(1, opts.text.length) / 24).toFixed(2);
  var actions = [
    { key: 'copy', label: '复制回复' },
    opts.onRegenerate ? { key: 'regenerate', label: '重新生成' } : null,
    { key: 'fork', label: '分叉到新会话' },
    { key: 'share', label: '分享' }
  ].filter(Boolean);
  footer.innerHTML = '<div class="chat-turn-actions">'
    + actions.map(function (a) {
      return '<button type="button" class="chat-turn-action" data-turn-action="' + a.key + '" data-tooltip="' + a.label + '" aria-label="' + a.label + '">' + icon(a.key) + '</button>';
    }).join('')
    + '</div>'
    + '<span class="chat-turn-meta">' + (opts.agentName || 'Build') + ' · ' + currentModelLabel() + ' · ' + formatDuration(opts.durationMs) + '</span>'
    + '<span class="chat-turn-credits" data-tooltip="本轮对话消耗的点数">' + icon('credits') + '共消耗 ' + credits + '</span>';
  footer.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-turn-action]');
    if (!btn) return;
    var action = btn.getAttribute('data-turn-action');
    if (action === 'copy') {
      copyText(opts.text).then(function () { toast('已复制回复', 'success'); }, function () { toast('复制失败，请手动选择文本复制', 'error'); });
    } else if (action === 'regenerate') {
      opts.onRegenerate();
    } else if (action === 'fork') {
      toast('原型演示：将从这条回复分叉出新会话');
    } else if (action === 'share') {
      toast('原型演示：分享链接需接入真实会话后生成');
    }
  });
  responseEl.appendChild(footer);
  return footer;
}

export { appendTurnFooter };
