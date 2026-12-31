import { cosmicImplementationTemplates, localEnvironmentTemplate } from '../cosmic-capabilities.js';

const cosmicSkills = [
  {
    id: 'cosmic-app-builder',
    label: 'cosmic-app-builder',
    title: '苍穹开发，从需求分析到实现与验证',
  },
  ...cosmicImplementationTemplates,
  localEnvironmentTemplate,
];

export function selectedCosmicSkill(editor) {
  return editor.querySelector('[data-cosmic-skill]')?.dataset.cosmicSkill || '';
}

function insertSkillTag(editor, skill) {
  editor.querySelector('[data-cosmic-skill]')?.remove();
  const tag = document.createElement('span');
  tag.className = 'ctag';
  tag.contentEditable = 'false';
  tag.dataset.skillMention = skill.id;
  tag.dataset.cosmicSkill = skill.label;
  const label = document.createElement('span');
  label.className = 'ctag-label';
  label.textContent = skill.label;
  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'ctag-x';
  remove.setAttribute('aria-label', '移除技能 ' + skill.label);
  remove.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';
  remove.addEventListener('click', () => {
    tag.remove();
    editor.focus();
    editor.dispatchEvent(new Event('input', { bubbles: true }));
  });
  tag.append(label, remove);
  editor.prepend(tag);
  return tag;
}

// 环境、应用属于技能上下文，composerText 会把整个标签排除在消息正文之外。
export function presetFormEdit(editor, edit, app) {
  editor.textContent = formEditPrompt(edit.code);
  ensureBuilderSkill(editor, edit.env, app);
}

export function formEditPrompt(code) {
  return '编辑【' + code + '】表单：';
}

export function ensureBuilderSkill(editor, env, app) {
  if (selectedCosmicSkill(editor) === cosmicSkills[0].label) return;
  const tag = insertSkillTag(editor, cosmicSkills[0]);
  if (!env || !app) return;
  tag.classList.add('cosmic-form-context');
  for (const value of [env, app]) {
    const label = document.createElement('span');
    label.className = 'ctag-label';
    label.textContent = value;
    label.title = value;
    tag.insertBefore(label, tag.lastElementChild);
  }
}

function slashAtCaret(editor) {
  const selection = window.getSelection();
  if (!selection?.isCollapsed || !selection.rangeCount) return null;
  const range = selection.getRangeAt(0).cloneRange();
  const node = range.startContainer;
  if (node.nodeType !== Node.TEXT_NODE || !editor.contains(node)) return null;
  const match = /(?:^|\s)[/／]([^\s/／]{0,40})$/u.exec(node.data.slice(0, range.startOffset));
  if (!match) return null;
  range.setStart(node, range.startOffset - match[1].length - 1);
  return { range, query: match[1].toLowerCase() };
}

export function initCosmicSkillPicker(newtaskEditor, chatEditor) {
  const picker = document.createElement('div');
  picker.id = 'cosmicSkillPicker';
  picker.className = 'tk-mention-picker cosmic-skill-picker';
  picker.setAttribute('role', 'listbox');
  picker.setAttribute('aria-label', '苍穹开发技能');
  picker.hidden = true;
  document.body.append(picker);

  let editor;
  let slashRange;
  let items = [];
  let activeIndex = 0;

  function close() {
    picker.hidden = true;
    editor?.removeAttribute('aria-activedescendant');
    editor = null;
    slashRange = null;
  }

  function highlight(index) {
    activeIndex = index;
    items.forEach(({ option }, i) => {
      option.classList.toggle('selected', i === index);
      option.setAttribute('aria-selected', String(i === index));
    });
    const active = items[index]?.option;
    if (active) {
      editor.setAttribute('aria-activedescendant', active.id);
      active.scrollIntoView({ block: 'nearest' });
    } else editor.removeAttribute('aria-activedescendant');
  }

  function open(target, { range, query }) {
    editor = target;
    slashRange = range;
    items = [];
    picker.replaceChildren();
    const matches = cosmicSkills.filter(skill =>
      ['苍穹开发技能', skill.label, skill.title, skill.id].join(' ').toLowerCase().includes(query)
    );
    for (const skill of matches) {
      const option = document.createElement('div');
      const details = document.createElement('span');
      option.className = 'tk-mention-item';
      option.id = 'cosmic-skill-' + items.length;
      option.dataset.skillIndex = items.length;
      option.setAttribute('role', 'option');
      details.className = 'cosmic-skill-description';
      details.textContent = skill.title;
      option.append(skill.label, details);
      picker.append(option);
      items.push({ skill, option });
    }
    if (!items.length) {
      const empty = document.createElement('div');
      empty.className = 'tk-mention-empty';
      empty.setAttribute('role', 'status');
      empty.textContent = '没有匹配的技能';
      picker.append(empty);
    }
    const anchor = target.getBoundingClientRect();
    const width = Math.min(Math.max(anchor.width, 280), 440, window.innerWidth - 16);
    const above = anchor.top - 12;
    const below = window.innerHeight - anchor.bottom - 12;
    const placeAbove = below < 280 && above > below;
    picker.style.width = width + 'px';
    picker.style.left = Math.max(8, Math.min(anchor.left, window.innerWidth - width - 8)) + 'px';
    picker.style.maxHeight = Math.max(0, Math.min(placeAbove ? above : below, 280)) + 'px';
    picker.style.top = placeAbove ? 'auto' : anchor.bottom + 4 + 'px';
    picker.style.bottom = placeAbove ? window.innerHeight - anchor.top + 4 + 'px' : 'auto';
    picker.hidden = false;
    highlight(items.length ? 0 : -1);
  }

  function choose(index) {
    const item = items[index];
    if (!item || !slashRange) return;
    const target = editor;
    const range = slashRange;
    close();
    range.deleteContents();
    range.collapse(true);
    const tag = insertSkillTag(target, item.skill);
    if (range.startContainer === target && range.startOffset === 0) range.setStartAfter(tag);
    range.collapse(true);
    target.focus();
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
    target.dispatchEvent(new Event('input', { bubbles: true }));
  }

  picker.addEventListener('mousedown', event => event.preventDefault());
  picker.addEventListener('click', event => {
    const option = event.target.closest('[data-skill-index]');
    if (option) choose(Number(option.dataset.skillIndex));
  });
  for (const target of [newtaskEditor, chatEditor]) {
    target.setAttribute('role', 'textbox');
    target.setAttribute('aria-multiline', 'true');
    target.setAttribute('aria-autocomplete', 'list');
    target.setAttribute('aria-controls', picker.id);
    const sync = () => {
      const hit = slashAtCaret(target);
      if (hit) open(target, hit);
      else close();
    };
    target.addEventListener('input', event => {
      if (!event.isComposing) sync();
    });
    target.addEventListener('compositionstart', close);
    target.addEventListener('compositionend', sync);
    target.addEventListener('blur', close);
    target.addEventListener('keydown', event => {
      if (editor !== target || event.isComposing || event.keyCode === 229) return;
      if (!['ArrowDown', 'ArrowUp', 'Enter', 'Escape'].includes(event.key) || event.shiftKey) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (event.key === 'Escape') close();
      else if (event.key === 'Enter') choose(activeIndex);
      else if (items.length) {
        const step = event.key === 'ArrowDown' ? 1 : -1;
        highlight((activeIndex + step + items.length) % items.length);
      }
    }, true);
  }
  document.addEventListener('selectionchange', () => {
    if (editor && !slashAtCaret(editor)) close();
  });
  document.addEventListener('scroll', event => {
    if (editor && event.target !== picker) close();
  }, true);
  window.addEventListener('resize', close);
}
