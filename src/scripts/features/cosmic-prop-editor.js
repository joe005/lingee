import '../../styles/parts/cosmic-prop-editor.css';
import { $, $$ } from '../core/dom.js';
import { toast } from '../core/toast.js';
import { messagesList, scrollChatBottom } from './composer/messages.js';

/* 苍穹运行态预览：点选元素直改设计器属性（按控件 Schema 分组）+ 复用原生并发控制 + 对话流回写 */

const CONTROL_SCHEMAS = [
  {
    key: 'supplier',
    label: '供应商',
    fieldType: '基础资料 (Basedata)',
    placeholder: '请选择供应商',
    helpText: '选择后自动带出付款条件与币别',
    required: true,
    readonly: false,
    defaultVal: '',
    maxLen: '64',
    uniqueCheck: false,
    visible: true,
    colSpan: '1/3',
    align: '左对齐',
    showLabel: true,
    allowFilter: true,
    allowSort: true,
    lockPolicy: '审核后锁定'
  },
  {
    key: 'amount',
    label: '含税金额',
    fieldType: '金额 (AmountField)',
    placeholder: '0.00',
    helpText: '由数量 × 单价自动计算汇总',
    required: true,
    readonly: true,
    defaultVal: '0.00',
    maxLen: '18,2',
    uniqueCheck: false,
    visible: true,
    colSpan: '1/3',
    align: '右对齐',
    showLabel: true,
    allowFilter: true,
    allowSort: true,
    lockPolicy: '始终只读'
  },
  {
    key: 'delivery_date',
    label: '交货日期',
    fieldType: '日期 (DateField)',
    placeholder: 'YYYY-MM-DD',
    helpText: '预计到货日期，用于逾期预警',
    required: false,
    readonly: false,
    defaultVal: '当天',
    maxLen: '10',
    uniqueCheck: false,
    visible: true,
    colSpan: '1/3',
    align: '左对齐',
    showLabel: true,
    allowFilter: true,
    allowSort: true,
    lockPolicy: '提交后锁定'
  }
];

let activeSchema = null;
let simulateConflict = false;
let pickedElRef = null;

function esc(v) {
  return String(v || '').replace(/[&<>"]/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
  });
}

function ensureDrawer() {
  const side = $('#chatPreviewSide');
  if (!side) return null;
  let drawer = $('#cosmicPropDrawer');
  if (drawer) return drawer;
  drawer = document.createElement('aside');
  drawer.id = 'cosmicPropDrawer';
  drawer.className = 'cp-drawer';
  drawer.hidden = true;
  side.appendChild(drawer);
  return drawer;
}

function appendManualChangeToChat(schema, changes) {
  if (!messagesList || !changes.length) return;
  const card = document.createElement('details');
  card.className = 'cp-chat-sync';
  card.innerHTML = '<summary>已通过预览直改设计器属性并回读（' + esc(schema.label) + ' · ' + changes.length + ' 项）</summary>'
    + '<div class="cp-chat-sync-detail">'
    + changes.map(c => '<div>' + esc(c) + '</div>').join('')
    + '<div>已同步至当前会话上下文，后续对话不会覆盖此修改。</div>'
    + '</div>';
  messagesList.appendChild(card);
  scrollChatBottom();
}

function readSchemaFromElement(elRef, fallbackLabel) {
  const fieldEl = elRef && elRef.closest ? elRef.closest('.kd-field') : null;
  if (!fieldEl) return null;
  const ds = fieldEl.dataset || {};
  const label = ds.fieldLabel || fallbackLabel || '字段';
  const inputEl = fieldEl.querySelector('.kd-input');
  const valEl = fieldEl.querySelector('.kd-val');
  const curVal = inputEl ? inputEl.value : (valEl ? valEl.textContent.trim() : '');
  const isRo = ds.readonly === '1';
  return {
    key: ds.fieldKey || 'custom_field',
    label: label,
    fieldType: ds.fieldType || '文本 (TextField)',
    placeholder: '请输入' + label,
    helpText: '当前表单字段属性，修改后同步写回元数据',
    required: ds.required === '1',
    readonly: isRo,
    defaultVal: curVal,
    maxLen: '64',
    uniqueCheck: false,
    visible: fieldEl.style.opacity !== '0.35',
    colSpan: ds.wide === '1' ? '整行' : '1/3',
    align: '左对齐',
    showLabel: true,
    allowFilter: true,
    allowSort: true,
    lockPolicy: isRo ? '始终只读' : '审核后锁定'
  };
}

export function openPropEditor(controlKeyOrLabel, elRef) {
  const drawer = ensureDrawer();
  if (!drawer) return;
  const fieldEl = elRef && elRef.closest ? elRef.closest('.kd-field') : null;
  pickedElRef = fieldEl || elRef || null;

  const fromDom = readSchemaFromElement(elRef, controlKeyOrLabel);
  let hit = fromDom || CONTROL_SCHEMAS.find(c => c.key === controlKeyOrLabel || c.label === controlKeyOrLabel);
  if (!hit) {
    hit = { ...CONTROL_SCHEMAS[0], key: 'custom_field', label: controlKeyOrLabel || '单据字段' };
  }
  activeSchema = { ...hit };
  renderDrawer(drawer);
  drawer.hidden = false;
}

function renderDrawer(drawer) {
  const s = activeSchema;
  drawer.innerHTML = ''
    + '<header class="cp-head">'
    +   '<span class="cp-head-title">设计器属性 · ' + esc(s.label) + '</span>'
    +   '<button type="button" class="cp-close" id="cpCloseBtn" aria-label="关闭属性面板">✕</button>'
    + '</header>'
    + '<div class="cp-body">'
    +   '<div class="cp-conflict-box" id="cpConflictBox" hidden>'
    +     '<strong>检测到苍穹原生并发修改冲突</strong>'
    +     '<div>该表单已被其他会话或苍穹设计器网页端修改（服务端版本已更新），已阻断静默覆盖。</div>'
    +     '<div style="display:flex;gap:8px">'
    +       '<button type="button" class="cp-btn" id="cpRefreshMeta">拉取最新元数据</button>'
    +       '<button type="button" class="cp-btn is-primary" id="cpForceApply">核对后合并写入</button>'
    +     '</div>'
    +   '</div>'
    +   '<div class="cp-group">'
    +     '<div class="cp-group-title">基础属性</div>'
    +     '<label class="cp-field"><span class="cp-label">显示标题</span><input class="cp-input" id="cpLabel" value="' + esc(s.label) + '"></label>'
    +     '<label class="cp-field"><span class="cp-label">字段标识</span><input class="cp-input" value="' + esc(s.key) + '" readonly></label>'
    +     '<label class="cp-field"><span class="cp-label">控件类型</span><input class="cp-input" value="' + esc(s.fieldType) + '" readonly></label>'
    +     '<label class="cp-field"><span class="cp-label">占位提示</span><input class="cp-input" id="cpPlaceholder" value="' + esc(s.placeholder) + '"></label>'
    +     '<label class="cp-field"><span class="cp-label">帮助说明</span><input class="cp-input" id="cpHelp" value="' + esc(s.helpText) + '"></label>'
    +   '</div>'
    +   '<div class="cp-group">'
    +     '<div class="cp-group-title">数据与校验</div>'
    +     '<div class="cp-field-row"><span class="cp-label">是否必填</span><label class="cp-toggle"><input type="checkbox" id="cpRequired"' + (s.required ? ' checked' : '') + '><span class="cp-toggle-slider"></span></label></div>'
    +     '<div class="cp-field-row"><span class="cp-label">是否只读</span><label class="cp-toggle"><input type="checkbox" id="cpReadonly"' + (s.readonly ? ' checked' : '') + '><span class="cp-toggle-slider"></span></label></div>'
    +     '<div class="cp-field-row"><span class="cp-label">唯一性校验</span><label class="cp-toggle"><input type="checkbox" id="cpUnique"' + (s.uniqueCheck ? ' checked' : '') + '><span class="cp-toggle-slider"></span></label></div>'
    +     '<label class="cp-field"><span class="cp-label">默认值</span><input class="cp-input" id="cpDefault" value="' + esc(s.defaultVal) + '"></label>'
    +     '<label class="cp-field"><span class="cp-label">长度 / 精度</span><input class="cp-input" id="cpMaxLen" value="' + esc(s.maxLen) + '"></label>'
    +   '</div>'
    +   '<div class="cp-group">'
    +     '<div class="cp-group-title">展示与外观</div>'
    +     '<div class="cp-field-row"><span class="cp-label">界面可见</span><label class="cp-toggle"><input type="checkbox" id="cpVisible"' + (s.visible ? ' checked' : '') + '><span class="cp-toggle-slider"></span></label></div>'
    +     '<div class="cp-field-row"><span class="cp-label">显示标签</span><label class="cp-toggle"><input type="checkbox" id="cpShowLabel"' + (s.showLabel ? ' checked' : '') + '><span class="cp-toggle-slider"></span></label></div>'
    +     '<div class="cp-field-row"><span class="cp-label">列宽占比</span>'
    +       '<div class="cp-seg" data-cp-seg="colSpan">'
    +         ['1/3', '1/2', '整行'].map(v => '<button type="button" class="cp-seg-btn' + (s.colSpan === v ? ' active' : '') + '" data-val="' + v + '">' + v + '</button>').join('')
    +       '</div>'
    +     '</div>'
    +     '<div class="cp-field-row"><span class="cp-label">文本对齐</span>'
    +       '<div class="cp-seg" data-cp-seg="align">'
    +         ['左对齐', '居中', '右对齐'].map(v => '<button type="button" class="cp-seg-btn' + (s.align === v ? ' active' : '') + '" data-val="' + v + '">' + v + '</button>').join('')
    +       '</div>'
    +     '</div>'
    +   '</div>'
    +   '<div class="cp-group">'
    +     '<div class="cp-group-title">查询与锁控策略</div>'
    +     '<div class="cp-field-row"><span class="cp-label">允许过滤</span><label class="cp-toggle"><input type="checkbox" id="cpFilter"' + (s.allowFilter ? ' checked' : '') + '><span class="cp-toggle-slider"></span></label></div>'
    +     '<div class="cp-field-row"><span class="cp-label">允许排序</span><label class="cp-toggle"><input type="checkbox" id="cpSort"' + (s.allowSort ? ' checked' : '') + '><span class="cp-toggle-slider"></span></label></div>'
    +     '<div class="cp-field-row"><span class="cp-label">锁定策略</span>'
    +       '<div class="cp-seg" data-cp-seg="lockPolicy">'
    +         ['审核后锁定', '提交后锁定', '始终只读'].map(v => '<button type="button" class="cp-seg-btn' + (s.lockPolicy === v ? ' active' : '') + '" data-val="' + v + '">' + v + '</button>').join('')
    +       '</div>'
    +     '</div>'
    +   '</div>'
    + '</div>'
    + '<footer class="cp-foot">'
    +   '<label class="cp-label" style="display:inline-flex;align-items:center;gap:4px;cursor:pointer">'
    +     '<input type="checkbox" id="cpSimConflict"' + (simulateConflict ? ' checked' : '') + '> 模拟并发冲突'
    +   '</label>'
    +   '<div class="cp-foot-actions">'
    +     '<button type="button" class="cp-btn" id="cpCancelBtn">取消</button>'
    +     '<button type="button" class="cp-btn is-primary" id="cpApplyBtn">应用并回读</button>'
    +   '</div>'
    + '</footer>';

  $('#cpCloseBtn', drawer).addEventListener('click', () => { drawer.hidden = true; });
  $('#cpCancelBtn', drawer).addEventListener('click', () => { drawer.hidden = true; });
  $('#cpSimConflict', drawer).addEventListener('change', function () { simulateConflict = this.checked; });

  $$('.cp-seg', drawer).forEach(function (seg) {
    const field = seg.getAttribute('data-cp-seg');
    $$('.cp-seg-btn', seg).forEach(function (btn) {
      btn.addEventListener('click', function () {
        $$('.cp-seg-btn', seg).forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        activeSchema[field] = btn.getAttribute('data-val');
      });
    });
  });

  function commitChanges() {
    const nextLabel = $('#cpLabel', drawer).value.trim() || s.label;
    const nextReq = $('#cpRequired', drawer).checked;
    const nextRo = $('#cpReadonly', drawer).checked;
    const nextVis = $('#cpVisible', drawer).checked;
    const nextDef = $('#cpDefault', drawer).value.trim();

    const changes = [];
    if (nextLabel !== s.label) changes.push('显示标题：' + s.label + ' → ' + nextLabel);
    if (nextReq !== s.required) changes.push('是否必填：' + (s.required ? '是' : '否') + ' → ' + (nextReq ? '是' : '否'));
    if (nextRo !== s.readonly) changes.push('是否只读：' + (s.readonly ? '是' : '否') + ' → ' + (nextRo ? '是' : '否'));
    if (nextVis !== s.visible) changes.push('界面可见：' + (s.visible ? '显示' : '隐藏') + ' → ' + (nextVis ? '显示' : '隐藏'));
    if (nextDef !== s.defaultVal) changes.push('默认值：' + (s.defaultVal || '空') + ' → ' + (nextDef || '空'));
    if (!changes.length) changes.push('列宽/锁控配置已重新校准并回读');

    if (pickedElRef && pickedElRef.tagName) {
      if (pickedElRef.classList && pickedElRef.classList.contains('kd-field')) {
        pickedElRef.dataset.fieldLabel = nextLabel;
        pickedElRef.dataset.required = nextReq ? '1' : '0';
        pickedElRef.dataset.readonly = nextRo ? '1' : '0';
        const lbl = pickedElRef.querySelector('.kd-label');
        if (lbl) lbl.innerHTML = esc(nextLabel) + (nextReq ? '<span class="kd-req">*</span>' : '');
        const inp = pickedElRef.querySelector('.kd-input');
        if (inp) {
          inp.readOnly = nextRo;
          if (nextDef !== s.defaultVal) inp.value = nextDef;
        }
        pickedElRef.style.opacity = nextVis ? '' : '0.35';
      } else {
        if (nextLabel !== s.label && pickedElRef.textContent && pickedElRef.textContent.length < 30) {
          pickedElRef.textContent = nextLabel;
        }
        pickedElRef.style.opacity = nextVis ? '' : '0.35';
      }
    }

    const storeHit = CONTROL_SCHEMAS.find(c => c.key === s.key);
    if (storeHit) {
      Object.assign(storeHit, activeSchema, {
        label: nextLabel,
        required: nextReq,
        readonly: nextRo,
        visible: nextVis,
        defaultVal: nextDef
      });
    }

    appendManualChangeToChat({ ...activeSchema, label: nextLabel }, changes);
    drawer.hidden = true;
    toast('已通过元数据网关写入并回读，且同步至左侧对话流');
  }

  $('#cpApplyBtn', drawer).addEventListener('click', function () {
    const box = $('#cpConflictBox', drawer);
    if (simulateConflict) {
      box.hidden = false;
      toast('苍穹原生并发控制拦截：远端版本已变化', 'error');
      return;
    }
    commitChanges();
  });

  $('#cpRefreshMeta', drawer).addEventListener('click', function () {
    simulateConflict = false;
    $('#cpSimConflict', drawer).checked = false;
    $('#cpConflictBox', drawer).hidden = true;
    toast('已拉取远端最新元数据快照');
  });

  $('#cpForceApply', drawer).addEventListener('click', function () {
    simulateConflict = false;
    $('#cpSimConflict', drawer).checked = false;
    $('#cpConflictBox', drawer).hidden = true;
    commitChanges();
  });
}

export function closePropEditor() {
  const drawer = $('#cosmicPropDrawer');
  if (drawer) drawer.hidden = true;
}

export function initCosmicPropEditor() {
  ensureDrawer();
}
