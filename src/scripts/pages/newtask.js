/* 新会话页视觉单独维护，业务交互继续由 composer 与 expert 模块负责。
   样式在 styles/pages/newtask.css，由 app.css 阻塞加载，避免刷新时无样式闪烁。 */
import templates from '../features/newtask-templates.js';
import { initNewtaskCosmicCapabilities } from '../features/newtask-cosmic-capabilities.js';
import { focusAtEnd } from '../core/dom.js';
import { setNavActive, showView } from '../core/view.js';

/* 场景模板：模式按钮下方三张模板卡，右上「换一换」按批循环展示本模式的模板；
   选中某个模式时只出该模式的模板，没选模式时从全部模板里取；点卡片切到对应模式并把提示词填进输入框。 */
var COUNT = 3;
var MODE_ICON = {
  '技能开发': '<path d="M12 3a9 9 0 1 0 9 9"/><path d="M12 8a4 4 0 1 0 4 4"/><path d="M21 3 12 12"/>',
  '智能体开发': '<rect x="4" y="8" width="16" height="11" rx="3"/><path d="M12 4v4"/><path d="M9 13h.01M15 13h.01"/>',
  '原型探索': '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18"/><path d="M9 9v11"/>',
  '通用应用': '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9Z"/><path d="m4 7.5 8 4.5 8-4.5"/><path d="M12 12v9"/>',
  '苍穹应用': '<path d="m9 8-4 4 4 4"/><path d="m15 8 4 4-4 4"/><path d="m13 6-2 12"/>',
  '业务组件': '<path d="M6 4h7a3 3 0 0 1 0 6H9a3 3 0 0 0 0 6h9"/><circle cx="6" cy="4" r="1.5"/><circle cx="18" cy="16" r="1.5"/>'
};
const templatePages = new Map();

function esc(text) { return String(text).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function currentMode() {
  var checked = document.querySelector('#view-newtask .mode-item.checked');
  return checked ? checked.getAttribute('data-val') : '';
}
function pool(mode) {
  return mode ? templates.filter(function (row) { return row.mode === mode; }) : templates;
}
function shuffle(list) {
  var copy = list.slice();
  for (var i = copy.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = copy[i]; copy[i] = copy[j]; copy[j] = t; }
  return copy;
}
function render(refresh) {
  var grid = document.getElementById('ntTemplateGrid');
  const mode = currentMode();
  let page = templatePages.get(mode);
  if (!page) {
    const titles = new Set();
    const prompts = new Set();
    const unique = pool(mode).filter(row => {
      if (titles.has(row.title) || prompts.has(row.prompt)) return false;
      titles.add(row.title);
      prompts.add(row.prompt);
      return true;
    });
    page = { rows:shuffle(unique), offset:0 };
    templatePages.set(mode, page);
  }
  if (refresh && page.rows.length > COUNT) page.offset = (page.offset + COUNT) % page.rows.length;
  const picked = Array.from({ length:Math.min(COUNT, page.rows.length) },
    (_, index) => page.rows[(page.offset + index) % page.rows.length]);
  grid.innerHTML = picked.map(function (row) {
    var index = templates.indexOf(row);
    return '<button type="button" class="nt-template-card" data-template="' + index + '" data-template-prompt="' + esc(row.prompt) + '">'
      + '<span class="nt-template-type"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (MODE_ICON[row.mode] || '') + '</svg>' + esc(row.mode) + '</span>'
      + '<span class="nt-template-title">' + esc(row.title) + '</span></button>';
  }).join('');
}
function applyTemplate(row) {
  var pill = document.querySelector('#view-newtask .mode-item[data-val="' + row.mode + '"]');
  if (pill && !pill.classList.contains('checked')) pill.click();
  var input = document.getElementById('composerInput');
  if (!input) return;
  input.textContent = row.prompt;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  focusAtEnd(input);
}

function initTemplatePreview(box) {
  const input = document.getElementById('composerInput');
  const tagRow = input.previousElementSibling;
  let hovered = null;
  let focused = null;

  function updateIndent() {
    if (!input.hasAttribute('data-template-preview') || !input.matches(':empty') || currentMode() !== '苍穹应用') return;
    const indent = Math.max(0, input.getBoundingClientRect().left - tagRow.getBoundingClientRect().left);
    input.style.setProperty('--template-preview-indent', indent + 'px');
  }

  function cardOf(target) {
    const card = target instanceof Element ? target.closest('[data-template-prompt]') : null;
    return card && box.contains(card) ? card : null;
  }
  function update() {
    const card = hovered || focused;
    if (card) {
      input.dataset.templatePreview = card.dataset.templatePrompt;
      updateIndent();
    } else {
      input.removeAttribute('data-template-preview');
      input.style.removeProperty('--template-preview-indent');
    }
  }
  function clear() {
    hovered = null;
    focused = null;
    update();
  }
  box.addEventListener('pointerover', event => {
    if (event.pointerType === 'touch') return;
    hovered = cardOf(event.target);
    update();
  });
  box.addEventListener('pointerout', event => {
    if (event.pointerType === 'touch') return;
    hovered = cardOf(event.relatedTarget);
    update();
  });
  box.addEventListener('focusin', event => {
    focused = cardOf(event.target);
    update();
  });
  box.addEventListener('focusout', event => {
    focused = cardOf(event.relatedTarget);
    update();
  });
  box.addEventListener('click', clear, true);
  document.addEventListener('lingee:new-conversation', clear);
  const resize = new ResizeObserver(updateIndent);
  resize.observe(input);
  resize.observe(tagRow);
  return clear;
}

export function init() {
  var box = document.getElementById('ntTemplates');
  if (!box) return;
  var capabilities = document.getElementById('ntCosmicCapabilities');
  var refreshCosmicTemplates = initNewtaskCosmicCapabilities(capabilities);
  var templateGrid = document.getElementById('ntTemplateGrid');
  var clearTemplatePreview = initTemplatePreview(box);
  function updateModeContent() {
    clearTemplatePreview();
    var cosmic = currentMode() === '苍穹应用';
    capabilities.hidden = !cosmic;
    templateGrid.hidden = cosmic;
    if (!cosmic) render(false);
  }
  updateModeContent();
  /* 其他页面要带模式打开新会话时发 lingee:newtask-open（detail.mode），由本页切视图和模式 */
  document.addEventListener('lingee:newtask-open', function (event) {
    var mode = event.detail && event.detail.mode;
    showView('newtask');
    setNavActive('新会话');
    var pill = mode && document.querySelector('#view-newtask .mode-item[data-val="' + mode + '"]');
    if (pill && !pill.classList.contains('checked')) pill.click();
  });
  box.addEventListener('click', function (event) {
    if (event.target.closest('[data-template-refresh]')) {
      if (currentMode() === '苍穹应用') {
        refreshCosmicTemplates();
      } else {
        render(true);
      }
      return;
    }
    var card = event.target.closest('[data-template]');
    if (card) applyTemplate(templates[Number(card.dataset.template)]);
  });
  /* 模式按钮选中状态变化（点选、取消技能标签）后按新模式重排 */
  var bar = document.querySelector('#view-newtask .mode-bar');
  if (bar) new MutationObserver(updateModeContent).observe(bar, { subtree: true, attributes: true, attributeFilter: ['class'] });
}
