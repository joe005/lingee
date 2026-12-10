import { $ } from '../../core/dom.js';
import { escapeHtml, messagesList } from './messages.js';
import { activeSessionId } from './sessions.js';

const sparkIcon = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/><path d="m12 8 1.5 2.5L16 12l-2.5 1.5L12 16l-1.5-2.5L8 12l2.5-1.5z"/></svg>';
let currentPanel;

export function hideAskQuestion(sessionId) {
  if (!currentPanel || (sessionId && currentPanel.dataset.sessionId !== sessionId)) return;
  currentPanel.parentElement?.classList.remove('ld-asking');
  currentPanel.remove();
  currentPanel = null;
}

export function showAskQuestion(sessionId, question) {
  const {
    key, title, titleHtml, options, cancelLabel, onAnswer, onCancel, onRecommend, onCustom,
    customLabel = '自定义回答', submitOnSelect = false, defaultIndex,
  } = question;
  const rows = onCustom ? [...options, { label:customLabel }] : options;
  if (currentPanel?.dataset.sessionId === sessionId && currentPanel.dataset.key === key) return currentPanel;
  hideAskQuestion();
  if ($('#view-chat').classList.contains('hidden')) return null;

  const panel = document.createElement('section');
  panel.id = 'ldAskPanel';
  panel.className = 'ld-ask';
  panel.dataset.sessionId = sessionId;
  panel.dataset.key = key;
  panel.setAttribute('aria-labelledby', 'ldAskTitle');
  panel.innerHTML = '<div class="ld-ask-head"><strong id="ldAskTitle">' + (titleHtml ?? escapeHtml(title)) + '</strong></div>'
    + '<div class="ld-ask-options" role="' + (submitOnSelect ? 'group' : 'radiogroup') + '" aria-labelledby="ldAskTitle">' + rows.map((option, index) =>
      '<button type="button" class="ld-ask-option"' + (submitOnSelect ? '' : ' role="radio" aria-checked="false"')
      + ' data-ld-ask="' + index + '">'
      + '<span class="ld-ask-no">' + (index + 1) + '</span><span class="ld-ask-body"><span class="ld-ask-label">'
      + escapeHtml(option.label) + (option.rec ? '<em>推荐</em>' : '') + '</span>'
      + (option.desc ? '<span class="ld-ask-desc">' + escapeHtml(option.desc) + '</span>' : '') + '</span></button>'
    ).join('') + '</div>'
    + (onCustom ? '<div class="ld-ask-custom" hidden><input type="text" maxlength="200" aria-label="自定义回答" placeholder="输入你的回答"'
      + (submitOnSelect ? ' enterkeyhint="next"' : '') + ' data-ld-ask-custom><p class="ld-ask-error" id="ldAskError" role="alert" hidden></p></div>' : '')
    + '<div class="ld-ask-foot">'
    + (onRecommend ? '<button type="button" class="ld-ask-rec" data-ld-ask-rec>' + sparkIcon + '全选推荐</button>' : '')
    + '<button type="button" class="ld-ask-skip" data-ld-ask-skip>' + escapeHtml(cancelLabel) + '</button>'
    + '<button type="button" class="ld-ask-ok" data-ld-ask-ok disabled>确定</button></div>';

  const choices = Array.from(panel.querySelectorAll('[data-ld-ask]'));
  const confirm = $('[data-ld-ask-ok]', panel);
  const custom = $('[data-ld-ask-custom]', panel);
  const error = $('#ldAskError', panel);
  const customIndex = custom ? options.length : -1;
  let selected = -1;

  function syncConfirm() {
    confirm.disabled = submitOnSelect || selected < 0 || (selected === customIndex && !custom.value.trim());
  }
  function focusChoice(index, target = choices[index]) {
    choices.forEach((choice, i) => { choice.tabIndex = i === index ? 0 : -1; });
    target.focus();
  }
  function select(index, edit = false) {
    selected = index;
    choices.forEach((choice, i) => {
      choice.classList.toggle('is-on', i === index);
      if (!submitOnSelect) choice.setAttribute('aria-checked', String(i === index));
    });
    if (custom) custom.parentElement.hidden = index !== customIndex;
    syncConfirm();
    focusChoice(index, edit && index === customIndex ? custom : choices[index]);
  }
  function activate(index) {
    if (!panel.isConnected) return;
    if (submitOnSelect && index !== customIndex) onAnswer(index);
    else select(index, true);
  }
  function submitCustom() {
    const value = custom.value.trim();
    if (!value) return;
    const message = onCustom(value);
    if (!message) return;
    error.textContent = message;
    error.hidden = false;
    custom.setAttribute('aria-invalid', 'true');
    custom.setAttribute('aria-describedby', error.id);
    custom.focus();
  }
  function submit() {
    if (confirm.disabled) return;
    if (selected !== customIndex) {
      onAnswer(selected);
      return;
    }
    submitCustom();
  }

  choices.forEach((choice, index) => choice.addEventListener('click', () => activate(index)));
  custom?.addEventListener('input', () => {
    error.hidden = true;
    custom.removeAttribute('aria-invalid');
    custom.removeAttribute('aria-describedby');
    syncConfirm();
  });
  confirm.addEventListener('click', submit);
  $('[data-ld-ask-skip]', panel).addEventListener('click', onCancel);
  $('[data-ld-ask-rec]', panel)?.addEventListener('click', () => onRecommend(Math.max(0, options.findIndex(option => option.rec))));
  panel.addEventListener('keydown', event => {
    if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
    if (custom && event.target === custom) {
      if (event.key === 'Enter') {
        event.preventDefault();
        if (!event.repeat) submitCustom();
      } else if (event.key === 'Escape') {
        event.preventDefault();
        choices[customIndex].focus();
      }
      return;
    }
    const number = Number(event.key);
    const current = choices.indexOf(event.target);
    if (Number.isInteger(number) && number > 0 && number <= choices.length) {
      event.preventDefault();
      if (!submitOnSelect || !event.repeat) activate(number - 1);
    } else if (current >= 0 && ['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft'].includes(event.key)) {
      event.preventDefault();
      const direction = ['ArrowDown', 'ArrowRight'].includes(event.key) ? 1 : -1;
      const next = (current + direction + choices.length) % choices.length;
      if (submitOnSelect) focusChoice(next);
      else select(next);
    } else if (submitOnSelect && event.key === 'Enter' && current >= 0) {
      event.preventDefault();
      if (!event.repeat) activate(current);
    } else if (event.key === 'Enter' && current === selected && selected >= 0) {
      event.preventDefault();
      if (event.repeat) return;
      if (selected === customIndex) custom.focus();
      else submit();
    }
  });

  const composer = $('#chatComposerWrap');
  composer.before(panel);
  panel.parentElement.classList.add('ld-asking');
  currentPanel = panel;
  const recommended = onCustom ? options.findIndex(option => option.rec) : -1;
  const initial = defaultIndex ?? recommended;
  if (initial >= 0 && !submitOnSelect) select(initial);
  else focusChoice(submitOnSelect ? Math.max(0, initial) : 0);
  return panel;
}

export function initAskQuestion() {
  new MutationObserver(() => {
    if (currentPanel?.dataset.sessionId !== activeSessionId) hideAskQuestion();
  }).observe(messagesList, { childList:true });
  document.addEventListener('lingee:chat-leave', () => hideAskQuestion());
}
