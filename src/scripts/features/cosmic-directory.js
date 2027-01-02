import { $ } from '../core/dom.js';

// 原型应用元数据。功能分组按开发对象归类，菜单按用户访问路径组织。
const applications = new Map([
  ['采购管理', ['scm', '供应链云', '管理采购订单、采购收料与入库业务。']],
  ['假勤管理', ['hr', '人力云', '管理请假、加班与员工考勤。']],
  ['供应商管理', ['supplier', '供应链云', '管理供应商准入及合作资料。']],
  ['库存管理', ['inv', '供应链云', '查看库存周转和库龄分析。']],
  ['基础数据', ['bd', '基础服务云', '维护物料、仓库及往来单位档案。']],
  ['设备巡检维修系统', ['eqp', '资产云', '跟踪设备巡检、报修与维修记录。']]
]);

// 功能组名称、编码、菜单目录、菜单入口。
const bindings = new Map([
  ['kdtest_scm_purorder', ['订单管理', 'PUR04', '采购执行', '采购订单列表']],
  ['kdtest_scm_inbound', ['收货管理', 'PUR05', '采购执行', '采购入库']],
  ['im_purinbill', ['收货管理', 'PUR05', '采购执行', '采购收料通知']],
  ['kdtest_hr_leave_bill', ['休假管理', 'HR01', '员工自助', '请假申请']],
  ['kdtest_supplier_entry', ['供应商准入', 'SUP01', '准入管理', '供应商准入申请']],
  ['kdtest_inv_turnover', ['库存分析', 'INV01', '分析报表', '库存周转分析']],
  ['kdtest_bd_material', ['物料管理', 'BD01', '基础资料', '物料档案']],
  ['kd_eqp_repair_bill', ['维修管理', 'EQP01', '设备运维', '设备维修记录']]
]);

export function groupOf(object) {
  return bindings.get(object.code)?.[0] || '未分组';
}

export function initObjectActions(root) {
  root.addEventListener('beforetoggle', event => {
    if (event.newState !== 'open' || !event.target.matches('.cad-actions')) return;
    const menu = event.target;
    const trigger = menu.previousElementSibling;
    const rect = trigger.getBoundingClientRect();
    menu.style.left = Math.max(8, rect.right - 144) + 'px';
    menu.style.top = rect.bottom + 4 + 'px';
    requestAnimationFrame(() => {
      if (!menu.matches(':popover-open')) return;
      if (menu.getBoundingClientRect().bottom > window.innerHeight - 8) {
        menu.style.top = Math.max(8, rect.top - menu.offsetHeight - 4) + 'px';
      }
    });
  }, true);
  function closeActions() {
    $('.cad-actions:popover-open', root)?.hidePopover();
  }
  root.addEventListener('scroll', closeActions);
  window.addEventListener('resize', closeActions);
  return closeActions;
}

export function initCosmicDirectory(directory, esc, openDetail, refresh) {
  const panel = directory.parentElement;
  const root = $('.cad-tree', directory);
  initDirectoryDivider(panel);
  const dialog = $('.cad-dialog', panel);
  const grouping = $('#caGroups', directory);
  grouping.addEventListener('change', refresh);
  let environment = '';
  let objects = [];
  let treeKey = '';
  const chevron = '<svg class="cad-chevron" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5"/></svg>';
  const expansion = new Map();

  function expansionFor(env) {
    if (!expansion.has(env)) {
      let saved;
      try {
        saved = JSON.parse(localStorage.getItem('lingee.cosmic.tree.' + env));
      } catch { /* 使用默认展开状态。 */ }
      expansion.set(env, {
        cloud: typeof saved?.cloud === 'string' ? saved.cloud : '',
        selected: typeof saved?.selected === 'string' ? saved.selected : '',
        selectedGroup: typeof saved?.selectedGroup === 'string' ? saved.selectedGroup : '',
        folded: saved?.folded === true,
        closed: new Set(Array.isArray(saved?.closed) ? saved.closed : []),
        opened: Array.isArray(saved?.opened) ? new Set(saved.opened) : null
      });
    }
    return expansion.get(env);
  }

  function saveExpansion() {
    const state = expansionFor(environment);
    try {
      localStorage.setItem('lingee.cosmic.tree.' + environment, JSON.stringify({
        cloud: state.cloud, selected: state.selected, selectedGroup: state.selectedGroup, folded: state.folded,
        closed: [...state.closed], opened: state.opened ? [...state.opened] : null
      }));
    } catch { /* 本次会话仍使用内存中的状态。 */ }
  }

  const appNames = new Map();
  const cloudOf = name => applications.get(appNames.get(name))?.[1] || '其他云';
  let appKey;
  let currentLabel;
  function update(rows, env, labelForEnv = currentLabel) {
    currentLabel = labelForEnv;
    appKey = o => labelForEnv ? o.app + ' · ' + labelForEnv(o) : o.app;
    appNames.clear();
    for (const row of rows) appNames.set(appKey(row), row.app);

    objects = rows;
    environment = env;
    const names = [...appNames.keys()].filter(Boolean);
    const state = expansionFor(env);
    if ((state.cloud && !names.some(name => cloudOf(name) === state.cloud)) ||
        (state.selected && !names.includes(state.selected))) {
      state.cloud = '';
      state.selected = '';
      state.selectedGroup = '';
      saveExpansion();
    }
    if (state.selectedGroup && (!grouping.checked || !rows.some(o =>
      appKey(o) === state.selected && groupOf(o) === state.selectedGroup))) {
      state.selectedGroup = '';
      saveExpansion();
    }
    const { selected, selectedGroup } = state;
    if (grouping.checked && !state.opened) {
      state.opened = new Set();
      saveExpansion();
    }
    const key = JSON.stringify([env, names]);
    if (key !== treeKey) {
      treeKey = key;
      const clouds = new Map();
      for (const name of names) {
        const cloud = cloudOf(name);
        if (!clouds.has(cloud)) clouds.set(cloud, []);
        clouds.get(cloud).push(name);
      }
      root.innerHTML = `
        <div class="cad-root">
          <button type="button" class="cad-expand" aria-label="所有应用目录" aria-controls="cadClouds">${chevron}</button>
          <button type="button" class="cad-all">所有的</button>
        </div>
        <div id="cadClouds">` + (Array.from(clouds, ([cloud, apps]) => `
        <div class="cad-cloud" data-cloud="${esc(cloud)}">
          <div class="cad-root">
            <button type="button" class="cad-expand" aria-label="${esc(cloud)}应用目录">${chevron}</button>
            <button type="button" class="cad-cloud-name">${esc(cloud)}</button>
          </div>
          <div class="cad-apps">
          ${apps.map(name => `<div class="cad-node" data-app="${esc(name)}">
            <button type="button" class="cad-expand" aria-label="${esc(name)}功能分组" aria-expanded="false" hidden>
              ${chevron}
            </button>
            <button class="cad-name" type="button" title="${esc(appNames.get(name))}" aria-label="${esc(name)}">${esc(appNames.get(name))}</button>
            <button type="button" class="cad-more" popovertarget="cadMore${names.indexOf(name)}" aria-label="${esc(name)}更多操作" title="更多操作">
              <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="4" cy="10" r="1.5"/><circle cx="10" cy="10" r="1.5"/><circle cx="16" cy="10" r="1.5"/></svg>
            </button>
            <div class="cad-actions ca-env-menu" popover="auto" id="cadMore${names.indexOf(name)}">
              <button type="button" class="ca-env-opt" data-action="info">
                <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8"/><path d="M10 9v5m0-8v.5"/></svg>应用详情
              </button>
              <button type="button" class="ca-env-opt" data-action="menu">
                <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 3v12h5M3 6h5"/><rect x="8" y="4" width="9" height="4" rx="1"/><rect x="8" y="13" width="9" height="4" rx="1"/></svg>应用菜单
              </button>
            </div>
          </div><div class="cad-children" data-app="${esc(name)}" hidden></div>`).join('')}
        </div></div>`).join('') || '<div class="ca-empty">暂无应用</div>') + '</div>';
    }
    $('.cad-all', root).setAttribute('aria-pressed', String(!selected && !state.cloud));
    $('.cad-root .cad-expand', root).setAttribute('aria-expanded', String(!state.folded));
    $('#cadClouds', root).hidden = state.folded;
    root.querySelectorAll('.cad-cloud').forEach(node => {
      const cloud = node.dataset.cloud;
      const closed = state.closed.has(cloud);
      $('.cad-cloud-name', node).setAttribute('aria-pressed', String(state.cloud === cloud));
      $('.cad-expand', node).setAttribute('aria-expanded', String(!closed));
      $('.cad-apps', node).hidden = closed;
    });
    root.querySelectorAll('.cad-node').forEach(node => {
      const app = node.dataset.app;
      const active = app === selected;
      const expand = $('.cad-expand', node);
      const children = node.nextElementSibling;
      $('.cad-name', node).setAttribute('aria-pressed', String(active && !selectedGroup));
      children.hidden = !grouping.checked || !state.opened?.has(app);
      expand.hidden = !grouping.checked;
      expand.setAttribute('aria-expanded', String(!children.hidden));
      if (children.hidden) return;
      const groups = [...new Set(rows.filter(o => appKey(o) === app).map(groupOf))];
      const key = JSON.stringify(groups);
      if (children.dataset.key !== key) {
        children.dataset.key = key;
        children.innerHTML = groups.map(name =>
          `<button type="button" data-group="${esc(name)}" title="${esc(name)}">${esc(name)}</button>`
        ).join('');
      }
      children.querySelectorAll('button').forEach(item => {
        item.setAttribute('aria-pressed', String(active && item.dataset.group === selectedGroup));
      });
    });
    return {
      all: !selected,
      matches: o => !o.isDraft && (!state.cloud || cloudOf(appKey(o)) === state.cloud) && (!selected || appKey(o) === selected) && (!selectedGroup || groupOf(o) === selectedGroup)
    };
  }

  const closeActions = initObjectActions(root);

  root.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || button.matches('.cad-more')) return;
    const state = expansionFor(environment);
    const parentCloud = button.closest('[data-cloud]')?.dataset.cloud;
    const app = button.closest('[data-app]')?.dataset.app;
    if (button.matches('.cad-expand')) {
      if (app || parentCloud) {
        const set = app ? state.opened : state.closed;
        const key = app || parentCloud;
        if (set.has(key)) set.delete(key);
        else set.add(key);
      } else state.folded = !state.folded;
      saveExpansion();
      update(objects, environment);
      return;
    }
    const action = button.dataset.action;
    if (!action) {
      state.cloud = app ? '' : parentCloud || '';
      state.selected = app || '';
      state.selectedGroup = button.dataset.group || '';
      saveExpansion();
      refresh();
      return;
    }
    closeActions();
    const rows = objects.filter(o => appKey(o) === app);
    const [suffix, cloud, description] = applications.get(rows[0]?.app) || [];
    $('#cadTitle', dialog).textContent = action === 'info' ? app + ' · 应用详情' : '菜单配置';
    const content = $('.cad-content', dialog);
    if (action === 'info') {
      const fields = [['应用名称', rows[0]?.app], ['应用编码', suffix && 'kdtest_' + suffix], ['业务云', cloud],
        ['开发环境', currentLabel ? currentLabel(rows[0]) : rows[0]?.env || '—'], ['开发商', suffix && 'kdtest'], ['表单数量', String(rows.length)]];
      content.innerHTML = `<dl>${fields.map(([name,value]) =>
        `<div><dt>${name}</dt><dd>${esc(value || '—')}</dd></div>`).join('')}</dl><p>${esc(description)}</p>`;
    } else {
      const folder = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M2 6V5a2 2 0 0 1 2-2h4l2 2h6a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6Zm0 2h16"/></svg>';
      const form = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 2h8l4 4v12H4zM12 2v5h4M7 10h6m-6 4h4"/></svg>';
      const menus = new Map();
      for (const row of rows) {
        const [, , path, label] = bindings.get(row.code) || [];
        if (!path) continue;
        if (!menus.has(path)) menus.set(path, []);
        menus.get(path).push(`<button type="button" data-id="${esc(row.id)}" title="${esc(row.name)}">
          ${form}<span>${esc(label || row.name)}</span><small>${esc(row.code)}</small>
        </button>`);
      }
      content.innerHTML = Array.from(menus, ([path, items]) =>
        `<details open><summary>${folder}${esc(path)}</summary>${items.join('')}</details>`).join('') ||
        '<div class="ca-empty">暂无应用菜单</div>';
    }
    dialog.showModal();
  });
  dialog.addEventListener('click', event => {
    const item = event.target.closest('[data-id]');
    if (!item) return;
    const object = objects.find(o => String(o.id) === item.dataset.id);
    dialog.close();
    if (object) openDetail(object);
  });
  return update;
}

function initDirectoryDivider(panel) {
  const handle = $('.cad-resize', panel);
  const toggle = $('.cad-collapse', panel);
  const key = 'lingee.cosmic.directory.layout';
  let preferred = null;
  let collapsed = false;
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (Number.isFinite(saved?.width)) preferred = saved.width;
    collapsed = saved?.collapsed === true;
  } catch { /* 本地存储不可用时沿用默认布局。 */ }

  function save() {
    try {
      localStorage.setItem(key, JSON.stringify({ width: preferred, collapsed }));
    } catch { /* 保留本次会话内的调整。 */ }
  }

  let width;
  let maximum;
  const minimum = 164;
  function clamp(value) {
    return Math.max(minimum, Math.min(maximum, Math.round(value)));
  }
  function layout() {
    const available = panel.clientWidth;
    if (!available) return;
    maximum = Math.max(minimum, Math.min(420, Math.floor(available * 0.45)));
    width = clamp(preferred ?? Math.min(244, available * 0.23));
    panel.style.setProperty('--cad-width', width + 'px');
    handle.setAttribute('aria-valuemin', minimum);
    handle.setAttribute('aria-valuemax', maximum);
    handle.setAttribute('aria-valuenow', width);
  }
  function syncToggle() {
    panel.classList.toggle('cad-collapsed', collapsed);
    toggle.setAttribute('aria-expanded', String(!collapsed));
    toggle.title = collapsed ? '展开应用目录' : '收起应用目录';
    toggle.setAttribute('aria-label', toggle.title);
  }
  syncToggle();
  layout();
  new ResizeObserver(layout).observe(panel);
  toggle.addEventListener('click', () => {
    collapsed = !collapsed;
    syncToggle();
    save();
  });

  let drag = null;
  handle.addEventListener('pointerdown', event => {
    if (event.button !== 0 || drag) return;
    layout();
    drag = { id: event.pointerId, x: event.clientX, width };
    handle.setPointerCapture(event.pointerId);
    handle.classList.add('dragging');
  });
  handle.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    preferred = clamp(drag.width + event.clientX - drag.x);
    layout();
  });
  handle.addEventListener('lostpointercapture', event => {
    if (drag?.id !== event.pointerId) return;
    drag = null;
    handle.classList.remove('dragging');
    save();
  });
  handle.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    layout();
    preferred = clamp(width + (event.key === 'ArrowLeft' ? -8 : 8));
    layout();
    save();
  });
}
