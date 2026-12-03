/* 企业自建智能体与团队的可见范围，两级：
   全员可见＝提交后由租户管理员审核，通过后企业内全员可在「更多」中安装，各空间也可添加；
   指定空间可见＝提交后自动审核通过并上架，默认不出现在「更多」里；仅对指定的空间可见，
   并向指定空间发送加入/更新审核，空间管理员在「设置 › 智能体/智能体团队 › 待审核」通过后自动加入或覆盖更新到当前空间。
   兼容旧数据：{scope:'workspace', spaces:[]} 表示历史「空间可见（全部空间）」，仍对所有空间可见且不批量触发加入审核。 */
import { xesc } from './data.js';

export const VISIBILITY_LABELS = { tenant: '全员可见', workspace: '指定空间可见' };

let spaceProvider = () => [];
export function setVisibilitySpaceProvider(provider) {
  spaceProvider = typeof provider === 'function' ? provider : () => [];
}

export function spaceKeyOf(p, ws) {
  if (!p) return '';
  const wsId = typeof ws === 'string' ? ws : (ws?.id || '');
  return `${p.id}:${wsId}`;
}

export function visibilitySpaces(options = {}) {
  const rows = spaceProvider(options);
  return Array.isArray(rows) ? rows : [];
}

export function visibilitySpaceName(id) {
  if (!id) return '';
  const hit = visibilitySpaces({ all: true }).find(item => item.id === id);
  return hit ? hit.name : id;
}

export function normalizeVisibility(value) {
  const scope = value?.scope === 'workspace' ? 'workspace' : 'tenant';
  if (scope !== 'workspace') return { scope: 'tenant', spaces: [] };
  const spaces = Array.isArray(value?.spaces)
    ? [...new Set(value.spaces.filter(item => typeof item === 'string' && item.trim()))]
    : [];
  return { scope: 'workspace', spaces };
}

export function isLegacyAllWorkspaceVisibility(value) {
  const v = normalizeVisibility(value);
  return v.scope === 'workspace' && v.spaces.length === 0;
}

export function visibilityVisibleInSpace(value, spaceKey) {
  const v = normalizeVisibility(value);
  if (v.scope === 'tenant') return true;
  if (!v.spaces.length) return true; /* 兼容旧数据：未指定具体空间的「空间可见」对全部空间可见 */
  return !!spaceKey && v.spaces.includes(spaceKey);
}

export function visibilityLabel(value) {
  const v = normalizeVisibility(value);
  if (v.scope === 'tenant') return VISIBILITY_LABELS.tenant;
  if (!v.spaces.length) return '空间可见（全部空间）';
  return `指定空间（${v.spaces.length}）`;
}

export function visibilityDetailLabel(value) {
  const v = normalizeVisibility(value);
  if (v.scope === 'tenant') return VISIBILITY_LABELS.tenant;
  if (!v.spaces.length) return '空间可见（全部空间）';
  const names = v.spaces.map(visibilitySpaceName).join('、');
  return `指定空间可见（${names}）`;
}

export function visibilityTooltip(value) {
  const v = normalizeVisibility(value);
  if (v.scope !== 'workspace' || !v.spaces.length) return '';
  return v.spaces.map(visibilitySpaceName).join('、');
}

export function sameVisibility(a, b) {
  const na = normalizeVisibility(a), nb = normalizeVisibility(b);
  if (na.scope !== nb.scope) return false;
  if (na.scope === 'tenant') return true;
  if (na.spaces.length !== nb.spaces.length) return false;
  const setA = new Set(na.spaces);
  return nb.spaces.every(id => setA.has(id));
}

/* 全员可见的团队只能引用全员可见的成员；
   指定空间可见的团队可引用全员可见、旧全空间可见，或指定空间覆盖团队全部指定空间的成员 */
export function visibilityCovers(member, team) {
  const m = normalizeVisibility(member), t = normalizeVisibility(team);
  if (m.scope === 'tenant') return true;
  if (t.scope === 'tenant') return false;
  if (!m.spaces.length) return true; /* 兼容旧数据：成员对全部空间可见 */
  if (!t.spaces.length) return false; /* 团队为旧全空间可见，成员仅指定部分空间则无法覆盖 */
  const memberSet = new Set(m.spaces);
  return t.spaces.every(id => memberSet.has(id));
}

function renderSpaceItem(item, selectedSet, lockedSet) {
  const locked = lockedSet.has(item.id);
  const checked = locked || selectedSet.has(item.id) ? ' checked' : '';
  const disabled = locked ? ' disabled' : '';
  const relationAttr = item.relation ? ` data-space-relation="${xesc(item.relation)}"` : '';
  return `<label class="asset-visibility-space-item${locked ? ' is-locked' : ''}"${relationAttr}><input type="checkbox" name="assetVisibilitySpace" value="${xesc(item.id)}"${checked}${disabled}><span title="${xesc(item.name)}">${xesc(item.name)}</span>${locked ? '<small class="asset-visibility-locked-tag">已提交</small>' : ''}</label>`;
}

function renderSpaceOptions(spaces, selectedSet, lockedSet, query = '', groupByRelation = false) {
  const kw = query.trim().toLocaleLowerCase();
  const list = spaces.filter(item => !kw || item.name.toLocaleLowerCase().includes(kw));
  if (!spaces.length) return '<div class="asset-visibility-empty">暂无可选空间</div>';
  if (!list.length) return '<div class="asset-visibility-empty">没有匹配的空间</div>';
  if (groupByRelation && list.some(item => item.relation)) {
    const groups = ['我创建的', '我加入的'];
    const html = groups.map(label => {
      const items = list.filter(item => (item.relation || '我加入的') === label);
      if (!items.length) return '';
      return `<div class="asset-visibility-group" role="group" aria-label="${label}"><div class="asset-visibility-group-head"><strong>${label}</strong><span>${items.length}</span></div>${items.map(item => renderSpaceItem(item, selectedSet, lockedSet)).join('')}</div>`;
    }).join('');
    if (html) return html;
  }
  return list.map(item => renderSpaceItem(item, selectedSet, lockedSet)).join('');
}

export function visibilityFieldHtml(value, legend = '可见范围', options = {}) {
  const v = normalizeVisibility(value);
  const allSpaces = visibilitySpaces({ all: !!options.allSpaces });
  const knownIds = new Set(allSpaces.map(item => item.id));
  const lockedSet = new Set(Array.isArray(options.lockedSpaces) ? options.lockedSpaces.filter(Boolean) : []);
  const selectedSet = new Set([...v.spaces, ...lockedSet]);
  /* 保留已选/已提交但可能不在当前列表里的空间 ID，避免静默丢失 */
  const extraSpaces = [...selectedSet].filter(id => !knownIds.has(id)).map(id => ({ id, name: visibilitySpaceName(id), relation: options.groupByRelation ? '我加入的' : '' }));
  const merged = allSpaces.concat(extraSpaces);
  const radio = scope => `<label class="asset-visibility-radio"><input type="radio" name="assetVisibility" value="${scope}"${v.scope === scope ? ' checked' : ''}><span>${VISIBILITY_LABELS[scope]}</span></label>`;
  const hidden = v.scope !== 'workspace' ? ' hidden' : '';
  const groupFlag = options.groupByRelation ? '1' : '0';
  return `<fieldset class="asset-visibility" data-visibility-all="${options.allSpaces ? '1' : '0'}" data-visibility-grouped="${groupFlag}"><legend>${xesc(legend)}</legend><div class="asset-visibility-radios">${radio('tenant')}${radio('workspace')}</div><div class="asset-visibility-spaces" data-visibility-spaces${hidden}><input type="search" class="asset-visibility-search" data-visibility-search placeholder="搜索空间" autocomplete="off"><div class="asset-visibility-space-list" data-visibility-space-list>${renderSpaceOptions(merged, selectedSet, lockedSet, '', !!options.groupByRelation)}</div></div><div class="platform-dialog-error" data-visibility-error></div></fieldset>`;
}

export function bindVisibilityField(root) {
  const fieldset = root?.querySelector('.asset-visibility');
  if (!fieldset) return;
  const all = fieldset.dataset.visibilityAll === '1';
  const grouped = fieldset.dataset.visibilityGrouped === '1';
  const box = fieldset.querySelector('[data-visibility-spaces]');
  const search = fieldset.querySelector('[data-visibility-search]');
  const listEl = fieldset.querySelector('[data-visibility-space-list]');
  const locked = new Set([...fieldset.querySelectorAll('input[name=assetVisibilitySpace]:disabled')].map(el => el.value));
  const selected = new Set([...fieldset.querySelectorAll('input[name=assetVisibilitySpace]:checked')].map(el => el.value));
  const initialOptions = [...fieldset.querySelectorAll('input[name=assetVisibilitySpace]')].map(el => ({
    id: el.value,
    name: el.nextElementSibling?.textContent || el.value,
    relation: el.closest('[data-space-relation]')?.dataset.spaceRelation || '',
  }));
  const allSpaces = initialOptions.length ? initialOptions : visibilitySpaces({ all });

  const rerender = () => {
    if (!listEl) return;
    listEl.innerHTML = renderSpaceOptions(allSpaces, selected, locked, search?.value || '', grouped);
  };

  fieldset.addEventListener('change', event => {
    const target = event.target;
    if (target?.name === 'assetVisibility') {
      if (box) box.hidden = target.value !== 'workspace';
      visibilityError(root, '');
      return;
    }
    if (target?.name === 'assetVisibilitySpace') {
      if (locked.has(target.value)) {
        target.checked = true;
        return;
      }
      if (target.checked) selected.add(target.value);
      else selected.delete(target.value);
      visibilityError(root, '');
    }
  });

  search?.addEventListener('input', rerender);
  /* 把已选与锁定状态挂在 fieldset 上，确保搜索过滤隐藏某些选项后，readVisibilityField 仍读到完整集合 */
  fieldset._selectedSpaces = selected;
  fieldset._lockedSpaces = locked;
}

export function readVisibilityField(root) {
  const fieldset = root?.querySelector('.asset-visibility');
  const scope = fieldset?.querySelector('input[name=assetVisibility]:checked')?.value;
  if (scope !== 'workspace') return { scope: 'tenant', spaces: [] };
  const spaces = fieldset?._selectedSpaces
    ? [...fieldset._selectedSpaces]
    : [...(fieldset?.querySelectorAll('input[name=assetVisibilitySpace]:checked') || [])].map(el => el.value);
  return normalizeVisibility({ scope: 'workspace', spaces });
}

export function validateVisibilityField(root) {
  const value = readVisibilityField(root);
  if (value.scope === 'workspace' && !value.spaces.length) {
    visibilityError(root, '请至少选择一个空间');
    return null;
  }
  return value;
}

export function visibilityError(root, message) {
  const node = root?.querySelector('[data-visibility-error]');
  if (node) node.textContent = message;
}
