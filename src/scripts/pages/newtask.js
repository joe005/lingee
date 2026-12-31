/* 新会话页视觉单独维护，业务交互继续由 composer 与 expert 模块负责。
   样式在 styles/pages/newtask.css，由 app.css 阻塞加载，避免刷新时无样式闪烁。 */
import templates from '../features/newtask-templates.js';
import { initNewtaskCosmicCapabilities } from '../features/newtask-cosmic-capabilities.js';
import { focusAtEnd } from '../core/dom.js';
import { setNavActive, showView } from '../core/view.js';

const COUNT = 3;
const templatePages = new Map();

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
    // 原型探索按每组三种风格的编排轮换，避免随机出现同一风格。
    page = { rows:mode === '原型探索' ? unique : shuffle(unique), offset:0 };
    templatePages.set(mode, page);
  }
  if (refresh && page.rows.length > COUNT) page.offset = (page.offset + COUNT) % page.rows.length;
  const picked = Array.from({ length:Math.min(COUNT, page.rows.length) },
    (_, index) => page.rows[(page.offset + index) % page.rows.length]);
  grid.replaceChildren(...picked.map(row => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'nt-template-card';
    button.dataset.template = templates.indexOf(row);
    button.dataset.templatePrompt = row.prompt;
    button.textContent = row.title;
    button.setAttribute('aria-label', row.title + '，' + row.mode);
    return button;
  }));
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
