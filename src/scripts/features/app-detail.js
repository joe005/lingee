import { readAppChanges, saveAppChange } from './app-records.js';
import '../../styles/parts/app-detail.css';
import { $, $$ } from '../core/dom.js';
import { toast } from '../core/toast.js';
import { requestDeleteConfirmation } from '../core/delete-confirm.js';
/* 应用开发：应用详情弹窗与卡片更多菜单（2026-11-25 与客户端对齐）
   - 点击应用卡片弹出「应用详情」：名称、类型标签、说明、「新增任务」，文件统计（文件总数、代码文件、配置/资源）和文件树
   - 卡片悬停显示「···」，菜单为编辑、删除；编辑改名称和说明，删除需确认；只在当前页面生效
   文件数据为演示数据，按应用名稳定生成，不读取本机工作区。 */

var ICON = {
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  close: '<path d="M18 6 6 18M6 6l12 12"/>',
  start: '<path d="M6 4v16l13-8Z"/>',
  loading: '<path d="M20 12a8 8 0 1 1-8-8"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
  external: '<path d="M14 4h6v6"/><path d="M10 14 20 4"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'
};
/* 记录各通用应用服务运行状态（原型本地模拟，刷新页面重置）
   status: 'running'（运行中） | 'stopped'（已停止，有历史地址） | 'never'（从未启动过） | 'starting' */
var serviceStateMap = new Map();
function allocatePort(name) {
  return 5173 + (hash(name) % 200);
}
function getServiceState(name) {
  if (!serviceStateMap.has(name)) {
    var bucket = hash(name) % 3;
    if (bucket === 2) {
      serviceStateMap.set(name, { status: 'never', port: null });
    } else if (bucket === 1) {
      serviceStateMap.set(name, { status: 'stopped', port: allocatePort(name) });
    } else {
      serviceStateMap.set(name, { status: 'running', port: allocatePort(name) });
    }
  }
  return serviceStateMap.get(name);
}
function svg(name, size) {
  return '<svg class="ic" width="' + (size || 16) + '" height="' + (size || 16) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[name] + '</svg>';
}
function esc(text) { return String(text || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function hash(text) { var h = 0; for (var i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) >>> 0; return h; }
function slug(name) {
  var ascii = name.toLowerCase().replace(/[^a-z0-9]+/g, '');
  return ascii || 'app' + (hash(name) % 1000);
}

/* 演示文件树：前后端分目录 + 文档目录 + 根目录配置，数量按应用名稳定生成 */
function appFiles(name) {
  var h = hash(name), base = slug(name);
  var code = 18 + h % 14, config = 9 + (h >> 4) % 10;
  return {
    total: code + config, code: code, config: config,
    tree: [
      { name: 'client', dir: true, children: ['src/App.tsx', 'src/pages/List.tsx', 'src/pages/Detail.tsx', 'src/api.ts', 'vite.config.ts'] },
      { name: 'docs', dir: true, children: ['requirements.md', 'design.md', 'api.md'] },
      { name: 'server', dir: true, children: ['src/index.ts', 'src/routes.ts', 'src/db.ts', 'src/seed.ts'] },
      { name: 'package-lock.json' }, { name: 'package.json' }, { name: base + '.db' }, { name: base + '.db-shm' }, { name: 'README.md' }
    ]
  };
}
function fileBadge(name) {
  var ext = (name.split('.').pop() || '').toLowerCase();
  return ext === 'json' ? '{}' : /^db/.test(ext) ? 'DB' : ext === 'md' ? 'MD' : ext === 'ts' || ext === 'tsx' ? 'TS' : '·';
}
function treeHtml(tree) {
  return tree.map(function (node) {
    if (!node.dir) return '<li class="app-detail-file"><span class="app-detail-file-badge">' + fileBadge(node.name) + '</span><span>' + esc(node.name) + '</span></li>';
    return '<li class="app-detail-dir"><button type="button" class="app-detail-dir-toggle" aria-expanded="false">' + svg('chevron', 14) + svg('folder', 16) + '<span>' + esc(node.name) + '</span></button>'
      + '<ul hidden>' + node.children.map(function (child) { return '<li class="app-detail-file"><span class="app-detail-file-badge">' + fileBadge(child) + '</span><span>' + esc(child) + '</span></li>'; }).join('') + '</ul></li>';
  }).join('');
}

function cardInfo(card) {
  return {
    name: card.querySelector('.card-title')?.textContent.trim() || '',
    desc: card.querySelector('.card-desc')?.textContent.trim() || '',
    type: card.dataset.appType || '通用',
    icon: card.querySelector('.card-icon')?.innerHTML || ''
  };
}

var overlay = null;
function closeDetail() {
  if (!overlay) return;
  overlay.remove();
  overlay = null;
  document.removeEventListener('keydown', onKeyDown, true);
}
function onKeyDown(event) { if (event.key === 'Escape') { event.preventDefault(); closeDetail(); } }

function canStart(svc) {
  return svc.status === 'never' || svc.status === 'stopped';
}

function startService(name, svc) {
  if (!canStart(svc)) return;
  svc.status = 'starting';
  overlay?.dispatchEvent(new CustomEvent('service-change', { detail: svc }));
  toast('正在启动「' + name + '」服务…');
  setTimeout(function () {
    if (!svc.port) svc.port = allocatePort(name);
    svc.status = 'running';
    overlay?.dispatchEvent(new CustomEvent('service-change', { detail: svc }));
    toast('「' + name + '」服务已启动（http://localhost:' + svc.port + '）', 'success');
  }, 900);
}

export function openAppDetail(card) {
  closeDetail();
  var info = cardInfo(card), files = appFiles(info.name), svc = getServiceState(info.name);
  var serviceBarHtml = function () {
    var isRunning = svc.status === 'running';
    var isStarting = svc.status === 'starting';
    var isNever = svc.status === 'never';
    var statusText = isStarting ? '启动中…' : isRunning ? '运行中' : isNever ? '未启动' : '已停止';
    var addrHtml = '';
    if (isRunning && svc.port) {
      addrHtml = '<span class="app-detail-service-url">http://localhost:' + svc.port + '</span>';
    } else if (isStarting) {
      addrHtml = svc.port
        ? '<span class="app-detail-service-url">http://localhost:' + svc.port + '</span>'
        : '<span class="app-detail-service-hint">正在探测本地服务端口…</span>';
    } else if (!isNever && svc.port) {
      addrHtml = '<span class="app-detail-service-hint" title="启动时如端口被占用将自动分配空闲端口">上次地址 <span class="app-detail-service-url">http://localhost:' + svc.port + '</span>（冲突将自动换端口）</span>';
    }
    return '<div class="app-detail-service' + (isStarting ? ' is-starting' : isRunning ? '' : ' is-stopped') + '" id="appDetailService">'
      + '<div class="app-detail-service-info">'
      + '<span class="app-detail-service-dot" aria-hidden="true"></span>'
      + '<strong class="app-detail-service-state">' + statusText + '</strong>'
      + addrHtml
      + '</div>'
      + '<div class="app-detail-service-actions">'
      + (isRunning ? '<button type="button" class="app-detail-svc-btn" data-app-svc="open">' + svg('external', 13) + '<span>打开</span></button>' : '')
      + (isRunning ? '' : '<button type="button" class="app-detail-svc-btn is-primary" data-app-svc="start"' + (isStarting ? ' disabled' : '') + '>' + svg(isStarting ? 'loading' : 'start', 13) + '<span>' + (isStarting ? '启动中…' : '启动服务') + '</span></button>')
      + (isRunning ? '<button type="button" class="app-detail-svc-btn" data-app-svc="stop">' + svg('stop', 12) + '<span>停止</span></button>' : '')
      + '</div></div>';
  };
  overlay = document.createElement('div');
  overlay.className = 'app-detail-overlay';
  overlay.innerHTML = '<section class="app-detail" role="dialog" aria-modal="true" aria-labelledby="appDetailTitle">'
    + '<header class="app-detail-head"><h3 id="appDetailTitle">应用详情</h3><button type="button" class="app-detail-close" data-app-detail-close aria-label="关闭">' + svg('close', 16) + '</button></header>'
    + '<div class="app-detail-body">'
    + '<div class="app-detail-summary"><span class="app-detail-icon">' + info.icon + '</span>'
    + '<div class="app-detail-name"><div><strong>' + esc(info.name) + '</strong><span class="app-detail-type">' + esc(info.type) + '</span></div><p>' + esc(info.desc) + '</p></div>'
    + '<button type="button" class="app-detail-task" data-app-detail-task>新增任务</button></div>'
    + '<div id="appDetailServiceMount">' + serviceBarHtml() + '</div>'
    + '<div class="app-detail-stats">'
    + '<div><strong>' + files.total + '</strong><span>文件总数</span></div>'
    + '<div class="is-code"><strong>' + files.code + '</strong><span>代码文件</span></div>'
    + '<div class="is-config"><strong>' + files.config + '</strong><span>配置/资源</span></div></div>'
    + '<ul class="app-detail-tree">' + treeHtml(files.tree) + '</ul>'
    + '</div></section>';
  var rerenderSvc = function () {
    var mount = overlay && overlay.querySelector('#appDetailServiceMount');
    if (mount) mount.innerHTML = serviceBarHtml();
  };
  overlay.addEventListener('service-change', function (event) {
    if (event.detail === svc) rerenderSvc();
  });
  overlay.addEventListener('click', function (event) {
    if (event.target === overlay || event.target.closest('[data-app-detail-close]')) { closeDetail(); return; }
    var svcBtn = event.target.closest('[data-app-svc]');
    if (svcBtn) {
      var act = svcBtn.getAttribute('data-app-svc');
      if (act === 'start') {
        startService(info.name, svc);
      } else if (act === 'stop') {
        svc.status = 'stopped';
        rerenderSvc();
        toast('已停止「' + info.name + '」本地服务');
      } else if (act === 'open') {
        toast('已打开本地预览：http://localhost:' + svc.port, 'success');
      }
      return;
    }
    var toggle = event.target.closest('.app-detail-dir-toggle');
    if (toggle) {
      var open = toggle.getAttribute('aria-expanded') !== 'true';
      toggle.setAttribute('aria-expanded', String(open));
      toggle.nextElementSibling.hidden = !open;
      return;
    }
    if (event.target.closest('[data-app-detail-task]')) {
      /* 新增任务：回到新会话，按应用类型切到对应模式，由用户继续描述任务 */
      closeDetail();
      var mode = info.type === '苍穹' ? '苍穹应用' : '通用应用';
      document.dispatchEvent(new CustomEvent('lingee:newtask-open', { detail: { mode: mode } }));
      toast('为「' + info.name + '」新增任务，请在输入框描述需求', 'success');
    }
  });
  document.addEventListener('keydown', onKeyDown, true);
  document.body.appendChild(overlay);
  overlay.querySelector('[data-app-detail-close]').focus();
}

/* ---------- 卡片更多菜单：编辑、删除 ---------- */
var menu = null;
function closeMenu() { if (menu) { menu.remove(); menu = null; } }
function openMenu(button) {
  closeMenu();
  var card = button.closest('.app-card');
  menu = document.createElement('div');
  menu.className = 'app-card-menu';
  menu.setAttribute('role', 'menu');
  menu.innerHTML = '<button type="button" role="menuitem" data-app-act="edit"><img src="/src/assets/icons/sidebar/ui-pencil-16.svg" width="16" height="16" alt="">编辑</button>'
    + '<button type="button" role="menuitem" data-app-act="delete"><img src="/src/assets/icons/sidebar/ui-trash-16.svg" width="16" height="16" alt="">删除</button>';
  document.body.appendChild(menu);
  var rect = button.getBoundingClientRect();
  const top = rect.bottom + 4 + menu.offsetHeight <= window.innerHeight - 8
    ? rect.bottom + 4 : rect.top - menu.offsetHeight - 4;
  menu.style.top = Math.max(8, top) + 'px';
  menu.style.left = Math.max(8, Math.min(rect.left, window.innerWidth - menu.offsetWidth - 8)) + 'px';
  menu.addEventListener('click', function (event) {
    var item = event.target.closest('[data-app-act]');
    if (!item) return;
    closeMenu();
    if (item.dataset.appAct === 'edit') editCard(card);
    else deleteCard(card);
  });
}
function editCard(card) {
  var info = cardInfo(card);
  var box = document.createElement('div');
  box.className = 'app-detail-overlay';
  box.innerHTML = '<form class="app-detail app-edit" role="dialog" aria-modal="true" aria-labelledby="appEditTitle">'
    + '<header class="app-detail-head"><h3 id="appEditTitle">编辑应用</h3><button type="button" class="app-detail-close" data-app-edit-cancel aria-label="关闭">' + svg('close', 16) + '</button></header>'
    + '<div class="app-detail-body"><label class="app-edit-field"><span>名称</span><input name="name" maxlength="40" required></label>'
    + '<label class="app-edit-field"><span>说明</span><textarea name="desc" rows="3" maxlength="200"></textarea></label>'
    + '<p class="app-edit-error" hidden>请填写名称</p></div>'
    + '<footer class="app-edit-actions"><button type="button" data-app-edit-cancel>取消</button><button type="submit">保存</button></footer></form>';
  var form = box.querySelector('form');
  form.elements.name.value = info.name;
  form.elements.desc.value = info.desc;
  function close() { box.remove(); document.removeEventListener('keydown', onEsc, true); }
  function onEsc(event) { if (event.key === 'Escape') { event.preventDefault(); close(); } }
  box.addEventListener('click', function (event) { if (event.target === box || event.target.closest('[data-app-edit-cancel]')) close(); });
  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var name = form.elements.name.value.trim();
    if (!name) { form.querySelector('.app-edit-error').hidden = false; form.elements.name.focus(); return; }
    if (name !== info.name || form.elements.desc.value.trim() !== info.desc) {
      const now = new Date();
      const updatedAt = now.toLocaleDateString('sv-SE') + 'T' + now.toTimeString().slice(0, 5);
      if (!saveAppChange('general', card.dataset.recordKey, { name, desc:form.elements.desc.value.trim(), updatedAt })) {
        return toast('保存失败，请检查本地存储', 'error');
      }
      card.dataset.updatedAt = updatedAt;
      renderUpdateTime(card);
    }
    card.querySelector('.card-title').textContent = name;
    var desc = card.querySelector('.card-desc');
    const description = form.elements.desc.value.trim();
    if (description) {
      if (!desc) {
        desc = document.createElement('div');
        desc.className = 'card-desc';
        card.querySelector('.card-body').appendChild(desc);
      }
      desc.textContent = description;
    } else desc?.remove();
    const grid = card.closest('.apps-grid');
    if (name !== info.name || description !== info.desc) {
      grid.querySelector('.apps-list-head').after(card);
    }
    grid.dispatchEvent(new Event('lingee:apps-changed'));
    close();
    toast('已保存', 'success');
  });
  document.addEventListener('keydown', onEsc, true);
  document.body.appendChild(box);
  form.elements.name.focus();
}
function deleteCard(card) {
  var name = cardInfo(card).name;
  requestDeleteConfirmation('删除后「' + name + '」将从应用列表移除。').then(function (ok) {
    if (!ok) return;
    const grid = card.closest('.apps-grid');
    if (!saveAppChange('general', card.dataset.recordKey, null)) return toast('删除失败，请检查本地存储', 'error');
    card.remove();
    grid.dispatchEvent(new Event('lingee:apps-changed'));
    toast('删除成功', 'success');
  });
}

function renderUpdateTime(card) {
  const stamp = card.querySelector('.app-update-time');
  const value = card.dataset.updatedAt;
  if (!value || Number.isNaN(Date.parse(value))) {
    stamp.textContent = '—';
    stamp.removeAttribute('datetime');
    stamp.removeAttribute('title');
    return;
  }
  const [date, time] = value.split('T');
  const now = new Date();
  const today = now.toLocaleDateString('sv-SE');
  now.setDate(now.getDate() - 1);
  const yesterday = now.toLocaleDateString('sv-SE');
  const [year, month, day] = date.split('-');
  let label = year === today.slice(0, 4) ? Number(month) + ' 月 ' + Number(day) + ' 日' : date;
  if (date === today || date === yesterday) {
    label = date === today ? '今天' : '昨天';
    if (time) label += ' ' + time.slice(0, 5);
  }
  stamp.dateTime = value;
  stamp.title = value.replace('T', ' ');
  stamp.textContent = label;
}

function restoreGeneralApps(grid, cards, defaults) {
  const changes = readAppChanges('general');
  for (const card of cards) {
    const key = card.dataset.recordKey;
    const record = changes.has(key) ? changes.get(key) : defaults.get(card);
    if (record === null) {
      card.remove();
      continue;
    }
    if (record) {
      card.querySelector('.card-title').textContent = record.name;
      let desc = card.querySelector('.card-desc');
      if (!desc && record.desc) {
        desc = document.createElement('div');
        desc.className = 'card-desc';
        card.querySelector('.card-body').appendChild(desc);
      }
      if (desc && record.desc) desc.textContent = record.desc;
      else desc?.remove();
      card.dataset.updatedAt = record.updatedAt;
    }
  }
  cards.forEach(card => {
    renderUpdateTime(card);
  });
  const head = grid.querySelector('.apps-list-head');
  head.after(...cards.filter(card => changes.get(card.dataset.recordKey) !== null)
    .sort((a,b) => Date.parse(b.dataset.updatedAt) - Date.parse(a.dataset.updatedAt)));
  grid.dispatchEvent(new Event('lingee:apps-changed'));
}

export function initAppCardMenus() {
  const grid = $('#view-apps .apps-grid');
  if (!grid) return;
  const cards = $$('.app-card', grid);
  const defaults = new Map(cards.map(card => [card, { ...cardInfo(card), updatedAt:card.dataset.updatedAt }]));
  cards.forEach(function (card) {
    card.dataset.recordKey = card.dataset.appId || cardInfo(card).name;
    if (!card.querySelector('.app-update-time')) {
      const stamp = document.createElement('time');
      stamp.className = 'app-update-time';
      card.appendChild(stamp);
    }
    if (card.querySelector('.app-card-more')) return;
    var more = document.createElement('button');
    more.type = 'button';
    more.className = 'app-card-more';
    more.setAttribute('aria-label', '更多操作');
    more.setAttribute('aria-haspopup', 'menu');
    more.innerHTML = '<svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><circle cx="4" cy="10" r="1.5"/><circle cx="10" cy="10" r="1.5"/><circle cx="16" cy="10" r="1.5"/></svg>';
    card.appendChild(more);
  });
  function refreshGeneral() {
    try {
      closeMenu();
      restoreGeneralApps(grid, cards, defaults);
      return true;
    } catch {
      toast('无法读取通用应用，请重试', 'error');
      return false;
    }
  }
  document.addEventListener('lingee:auth-changed', refreshGeneral);
  grid.addEventListener('lingee:refresh-general', event => {
    if (!refreshGeneral()) event.preventDefault();
  });
  refreshGeneral();
  document.addEventListener('click', function (event) {
    var more = event.target.closest('#view-apps .app-card-more');
    if (more) { event.stopPropagation(); event.preventDefault(); openMenu(more); return; }
    if (menu && !event.target.closest('.app-card-menu')) closeMenu();
  }, true);
  document.addEventListener('keydown', function (event) { if (event.key === 'Escape') closeMenu(); });
  window.addEventListener('resize', closeMenu);
}
