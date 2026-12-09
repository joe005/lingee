import '../../styles/parts/cosmic-assets.css';
import { $, $$ } from '../core/dom.js';
import { toast } from '../core/toast.js';
import { setNavActive, showView } from '../core/view.js';
import { selectChatApp } from './attach-app.js';
import { getEnvOptions } from './env.js';
import { addSessionExchange, appendAssistantMessage, appendUserMessage, createArtifactCard, createChatSession, finishSessionExchange, messagesList, resetChatForStandalone } from './composer.js';
import { activeSessionId, chatSessions } from './composer/sessions.js';
import { openChatSession } from './composer/session-open.js';
import { syncTogglePreviewBtn } from './chat.js';
import { applyCosmicPreviewTemplate, resolveCosmicFormTemplate } from './cosmic-form-catalog.js';
import { teamById } from './expert/store.js';
import { tkGetTasks } from './tasks-v2/data.js';
import { openTaskDetail } from './tasks-v2/index.js';

/* 苍穹开发资产（以业务对象为单位的列表视图）+ 聚合文档弹窗 + 会话顶部轻量流程条 */

const COSMIC_OBJECTS = [
  {
    id: 'obj-po',
    name: '采购订单',
    code: 'kdtest_scm_purorder',
    kind: '单据',
    app: '采购订单管理',
    env: 'scm-dev',
    createdByMe: true,
    recent: true,
    updatedAt: '今天 14:20',
    tier: 'large',
    evidence: { config: true, smoke: true, uat: false, released: false },
    docs: [
      { id: 'd1', title: '采购订单需求规格说明书.md', stage: '需求分析', source: '协作 · 供应链空间', scope: 'collab', version: 'v1.3', canContinue: true, content: '# 采购订单需求规格\n\n- 单据头：供应商、采购组织、采购员、币别、付款条件、交货日期\n- 明细分录：物料编码、规格型号、数量、单价、税率、含税金额\n- 业务规则：数量/单价变化重算含税金额与表头总金额；审核按金额走分级审批。' },
      { id: 'd2', title: '采购订单交互原型.html', stage: '原型探索', source: '本地会话', scope: 'local', version: 'v1.1', canContinue: true, content: '已确认主表双栏布局与明细分录合计栏，含金额自动汇总交互与必填提示。' },
      { id: 'd3', title: 'PurOrderBillPlugin 实现摘要.md', stage: '开发实现', source: '协作 · 供应链空间', scope: 'collab', version: 'v1.0', canContinue: false, content: '类名：kdtest.scm.formplugin.PurOrderBillPlugin\nDCS 扫描：0 阻断；回读校验：已通过。' }
    ]
  },
  {
    id: 'obj-leave',
    name: '请假单',
    code: 'kdtest_hr_leave_bill',
    kind: '单据',
    app: '假勤管理',
    env: 'scm-dev',
    createdByMe: true,
    recent: true,
    updatedAt: '今天 11:05',
    tier: 'large',
    evidence: { config: true, smoke: true, uat: false, released: false },
    docs: [
      { id: 'd4', title: '请假与销假整单需求规格.md', stage: '需求分析', source: '协作 · 人力空间', scope: 'collab', version: 'v2.0', canContinue: true, content: '# 请假与销假整单需求\n\n1. 请假单提交时校验可用假期额度，超额拦截\n2. 销假单审批通过后自动回补对应假期额度\n3. 涉及对象：请假单、销假单及假期额度校验插件。' },
      { id: 'd5', title: '跨对象状态流实施设计.md', stage: '实施设计', source: '协作 · 人力空间', scope: 'collab', version: 'v1.2', canContinue: true, content: '先建基础资料与请假/销假单据元数据，再写额度扣减与回补事务插件，并由上游回读放行下游。' }
    ]
  },
  {
    id: 'obj-cancel-leave',
    name: '销假单',
    code: 'kdtest_hr_cancel_bill',
    kind: '单据',
    app: '假勤管理',
    env: 'scm-dev',
    createdByMe: true,
    recent: true,
    updatedAt: '今天 10:48',
    tier: 'large',
    evidence: { config: true, smoke: true, uat: false, released: false },
    docs: [
      { id: 'd4-c', title: '请假与销假整单需求规格.md', stage: '需求分析', source: '协作 · 人力空间', scope: 'collab', version: 'v2.0', canContinue: true, content: '# 请假与销假整单需求\n\n1. 销假单关联已审核请假单生成，校验销假天数不得超过原请假天数\n2. 销假单审批通过后自动回补对应假期额度。' },
      { id: 'd5-c', title: '跨对象状态流实施设计.md', stage: '实施设计', source: '协作 · 人力空间', scope: 'collab', version: 'v1.2', canContinue: true, content: '销假单审批通过后调用假期额度回补接口，并回写原请假单实际请假天数。' }
    ]
  },
  {
    id: 'obj-exp',
    name: '费用报销单',
    code: 'fin_expense_bill',
    kind: '单据',
    app: '费用管理',
    env: 'scm-dev',
    createdByMe: false,
    recent: true,
    updatedAt: '昨天 18:40',
    tier: 'small',
    evidence: { config: true, smoke: true, uat: true, released: false },
    docs: [
      { id: 'd6', title: '报销列表新增项目字段说明.md', stage: '快速修改', source: '本地会话', scope: 'local', version: 'v1.0', canContinue: false, content: '在费用报销单列表展示现有项目字段，放在费用类型之后，支持按项目筛选。' }
    ]
  },
  {
    id: 'obj-contract',
    name: '客户合同审批单',
    code: 'kdtest_crm_contract_bill',
    kind: '单据',
    app: '合同收款应用',
    env: 'scm-dev',
    createdByMe: false,
    recent: true,
    updatedAt: '昨天 10:15',
    tier: 'large',
    evidence: { config: true, smoke: true, uat: true, released: false },
    docs: [
      { id: 'd10', title: '合同里程碑收款校验规范.md', stage: '实施设计', source: '协作 · 营销交付空间', scope: 'collab', version: 'v1.1', canContinue: true, content: '合同收款分录比例合计需等于 100%，审核通过后自动下推生成应收计划。' }
    ]
  },
  {
    id: 'obj-eqp',
    name: '设备维修记录',
    code: 'kd_eqp_repair_bill',
    kind: '单据',
    app: '设备巡检维修系统',
    env: 'scm-dev',
    releasedTo: ['scm-uat', 'prod'],
    createdByMe: false,
    recent: true,
    updatedAt: '12-06',
    tier: 'large',
    evidence: { config: true, smoke: true, uat: true, released: true },
    docs: [
      { id: 'd7', title: '设备维修记录验收报告.md', stage: '业务验收', source: '协作 · 设备运维空间', scope: 'collab', version: 'v1.0', canContinue: false, content: '42 条业务用例全部通过，维修记录自动归入设备履历并开放只读 MCP 服务。' }
    ]
  },
  {
    id: 'obj-po-inbound',
    name: '采购入库单',
    code: 'kdtest_scm_inbound',
    kind: '单据',
    app: '采购订单管理',
    env: 'scm-dev',
    createdByMe: false,
    recent: true,
    updatedAt: '今天 13:40',
    tier: 'large',
    evidence: { config: true, smoke: true, uat: false, released: false },
    collab: { project: '供应链升级项目', taskId: 'TK-1205', owner: '李工', active: true },
    docs: [
      { id: 'd11', title: '采购入库与订单联查需求.md', stage: '需求分析', source: '协作 · 供应链空间', scope: 'collab', version: 'v1.2', canContinue: false, content: '# 采购入库单\n\n- 从已审核采购订单下推生成\n- 实收数量不得超过未入库数量\n- 质检不合格行自动转退货待办' }
    ]
  }
];

const ENV_EXISTING_CATALOG = [
  { code: 'sal_saleorder', name: '销售订单', kind: '单据', app: '销售管理', env: 'scm-dev' },
  { code: 'bd_material', name: '物料基础资料', kind: '基础资料', app: '基础数据', env: 'scm-dev' },
  { code: 'bd_supplier', name: '供应商档案', kind: '基础资料', app: '基础数据', env: 'scm-dev' },
  { code: 'ap_payapply', name: '付款申请单', kind: '单据', app: '应付管理', env: 'scm-dev' },
  { code: 'qm_inspect_bill', name: '来料质检单', kind: '单据', app: '质量管理', env: 'scm-dev' },
  { code: 'im_purinbill', name: '采购收料通知单', kind: '单据', app: '采购订单管理', env: 'scm-dev' },
  { code: 'hr_emp_archive', name: '员工花名册', kind: '基础资料', app: '假勤管理', env: 'hr-sit' },
  { code: 'hr_overtime_bill', name: '加班申请单', kind: '单据', app: '假勤管理', env: 'hr-sit' }
];

const TIER_META = {
  small: {
    label: '快速修改',
    desc: '微调字段、修复缺陷，确认后直接修改',
    stages: ['确认改动', '开发修改', '验证']
  },
  large: {
    label: '标准开发',
    desc: '需求确认 → 开发实现 → 验收',
    stages: ['需求确认', '开发实现', '验收'],
    lockedLast: true
  },
  xlarge: {
    label: '完整研发',
    desc: '多表单协同：需求 → 设计 → 分批开发 → 验收',
    stages: ['需求规格', '方案设计', '分批开发', '验收'],
    lockedLast: true
  }
};

let currentMainTab = 'cosmic';
let currentFilter = 'all';
let currentAppFilter = '';
let selectedEnvName = '';
let activeWorkItem = null;
let modeMenuDismissBound = false;
const objectSessionMap = new Map();

function esc(v) {
  return String(v || '').replace(/[&<>"]/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
  });
}

function resolveEnvList() {
  const list = getEnvOptions();
  const all = (list && list.length) ? list : [
    { id: 'scm-dev', name: 'scm-dev', url: 'https://scm-dev.kingdee.com', enabled: true, pending: '' },
    { id: 'hr-sit', name: 'hr-sit', url: 'https://hr-sit.kingdee.com', enabled: false, pending: '' }
  ];
  /* 开发资产只挂在开发环境；测试 / 生产环境只作为发布去向出现在状态里 */
  const devOnly = all.filter(e => !/(uat|prod|生产|正式)/i.test(e.name));
  return devOnly.length ? devOnly : all;
}

function getActiveEnv() {
  const list = resolveEnvList();
  const enabled = list.find(e => e.enabled);
  if (selectedEnvName) {
    const hit = list.find(e => e.name === selectedEnvName);
    if (hit) return hit;
  }
  return enabled || list[0];
}

function ensureWorkItemBar() {
  let bar = $('#cosmicWorkItemBar');
  if (bar) return bar;
  const stageEl = $('#chatCurrentStage');
  if (!stageEl || !stageEl.parentNode) return null;
  bar = document.createElement('section');
  bar.id = 'cosmicWorkItemBar';
  bar.className = 'cw-bar';
  bar.hidden = true;
  stageEl.parentNode.insertBefore(bar, stageEl.nextSibling);
  if (!modeMenuDismissBound) {
    modeMenuDismissBound = true;
    document.addEventListener('click', function (e) {
      const m = $('#cwModeMenu');
      if (m && !m.hidden && !e.target.closest('.cw-mode-wrap')) {
        m.hidden = true;
        const trigger = $('#cwModeBtn');
        if (trigger) trigger.setAttribute('aria-expanded', 'false');
      }
    });
  }
  return bar;
}

function renderWorkItemBar() {
  const bar = ensureWorkItemBar();
  if (!bar) return;
  if (!activeWorkItem) {
    bar.hidden = true;
    return;
  }
  const wi = activeWorkItem;
  const meta = TIER_META[wi.tier] || TIER_META.large;
  const lockIcon = '<svg class="cw-stage-lock" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="7" width="9" height="6.5" rx="1.5"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"/></svg>';
  const caretIcon = '<svg class="cw-mode-caret" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4.5 6.5 3.5 3.5 3.5-3.5"/></svg>';

  const stagesHtml = meta.stages.map(function (st, idx) {
    let cls = 'cw-stage-chip';
    let prefix = '';
    let suffix = '';
    let title = '';
    if (wi.skippedFirst && idx === 0) {
      cls += ' skipped';
      prefix = '✓ ';
      title = '已沿用关联文档，跳过该步骤';
    } else if (idx < wi.stageIdx) {
      cls += ' done';
      prefix = '✓ ';
    } else if (idx === wi.stageIdx) {
      cls += ' active';
      prefix = '● ';
    }
    if (meta.lockedLast && idx === meta.stages.length - 1) {
      suffix = lockIcon;
      title = '企业规范：交付前需完成验收';
    }
    return '<span class="' + cls + '"' + (title ? ' title="' + esc(title) + '"' : '') + '>' + prefix + esc(st) + suffix + '</span>';
  }).join('<span class="cw-stage-sep" aria-hidden="true">›</span>');

  const subHtml = (wi.hasInterrupt && wi.subObjects) ? wi.subObjects.map(function (so) {
    const isStopped = so.status.indexOf('中断') > -1 || so.status.indexOf('待续做') > -1;
    return '<div class="cw-subobj-row">'
      + '<span><strong>' + esc(so.name) + '</strong> <span class="ca-obj-code">' + esc(so.code) + '</span></span>'
      + '<span class="ca-tag ' + (isStopped ? 'ca-tag-warning' : 'ca-tag-success') + '">' + esc(so.status) + '</span>'
      + '</div>';
  }).join('') : '';

  const modeOptsHtml = ['small', 'large', 'xlarge'].map(function (k) {
    const item = TIER_META[k];
    return '<button type="button" class="cw-mode-opt' + (wi.tier === k ? ' active' : '') + '" data-cw-tier="' + k + '">'
      + '<span class="cw-mode-opt-title">' + esc(item.label) + '</span>'
      + '<span class="cw-mode-opt-desc">' + esc(item.desc) + '</span>'
      + '</button>';
  }).join('');

  bar.hidden = false;
  bar.innerHTML = ''
    + '<div class="cw-row">'
    +   '<div class="cw-left">'
    +     '<div class="cw-mode-wrap">'
    +       '<button type="button" class="cw-mode-btn" id="cwModeBtn" aria-haspopup="menu" aria-expanded="false">'
    +         '<span>' + esc(meta.label) + '</span>' + caretIcon
    +       '</button>'
    +       '<div class="cw-mode-menu" id="cwModeMenu" role="menu" hidden>' + modeOptsHtml + '</div>'
    +     '</div>'
    +     '<div class="cw-stages" aria-label="当前开发步骤">' + stagesHtml + '</div>'
    +   '</div>'
    +   '<div class="cw-right">'
    +     '<span class="cw-env-pill" title="当前关联的苍穹环境"><span class="ca-env-dot" aria-hidden="true"></span>' + esc(wi.env) + '</span>'
    +     (wi.hasInterrupt ? '<button type="button" class="ca-act-btn is-primary" data-cw-act="reconcile">继续未完成项</button>' : '')
    +     '<button type="button" class="ca-act-btn" data-cw-act="collab">转协作开发</button>'
    +   '</div>'
    + '</div>'
    + (subHtml ? '<div class="cw-details">' + subHtml + '</div>' : '');

  const modeBtn = $('#cwModeBtn', bar);
  const modeMenu = $('#cwModeMenu', bar);
  if (modeBtn && modeMenu) {
    modeBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      const willOpen = modeMenu.hidden;
      modeMenu.hidden = !willOpen;
      modeBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    });
  }

  $$('[data-cw-tier]', bar).forEach(function (btn) {
    btn.addEventListener('click', function () {
      wi.tier = btn.getAttribute('data-cw-tier');
      wi.stageIdx = wi.skippedFirst ? 1 : 0;
      renderWorkItemBar();
      toast('已切换为「' + TIER_META[wi.tier].label + '」');
    });
  });

  const reconBtn = $('[data-cw-act="reconcile"]', bar);
  if (reconBtn) {
    reconBtn.addEventListener('click', function () {
      wi.hasInterrupt = false;
      if (wi.subObjects) {
        wi.subObjects.forEach(function (s) { s.status = '已完成'; });
      }
      wi.stageIdx = Math.max(0, (TIER_META[wi.tier]?.stages.length || 3) - 1);
      wi.evidence.config = true;
      wi.evidence.smoke = true;
      renderWorkItemBar();
      const resp = appendAssistantMessage(teamById('cosmic-app-dev'));
      resp.innerHTML = '<div class="work-steps"><div class="work-step done final-step bare"><div class="markdown-content">'
        + '<p>已核对当前环境中的进度：请假单、销假单结构完好无需重做，已直接补齐「假期额度扣减与回补插件」并同步完成，可以进入验收。</p>'
        + '</div></div></div>';
      toast('已补齐未完成项，未重复建表');
    });
  }

  const collabBtn = $('[data-cw-act="collab"]', bar);
  if (collabBtn) {
    collabBtn.addEventListener('click', function () {
      showView('collab');
      setNavActive('协作开发');
      document.dispatchEvent(new CustomEvent('lingee:collab-nav', { detail: { tab: 'tasks' } }));
      toast('已转入协作开发，已将当前本地文档上传并关联至业务对象', 'success');
    });
  }
}

export function launchCosmicWorkItem(obj, opts) {
  const options = opts || {};
  const env = getActiveEnv();
  const activeEnvName = env ? env.name : obj.env;
  resetChatForStandalone();
  showView('chat', { cosmicApp: true });
  setNavActive('新会话');
  const titleEl = $('#chatTitle');
  if (titleEl) titleEl.textContent = options.title || obj.name;
  const emptyEl = $('#chatEmpty');
  if (emptyEl) emptyEl.remove();
  messagesList.replaceChildren();
  selectChatApp(obj.app);

  const tier = obj.tier || 'large';
  const tierInfo = TIER_META[tier] || TIER_META.large;
  const isAccepted = !!(obj.evidence && (obj.evidence.uat || obj.evidence.released));
  const isPendingAccept = !!(obj.evidence && obj.evidence.config && !isAccepted);
  const initialStageIdx = options.fromDoc
    ? 1
    : isAccepted
      ? tierInfo.stages.length
      : isPendingAccept
        ? Math.max(0, tierInfo.stages.length - 1)
        : 1;

  activeWorkItem = {
    id: obj.id,
    env: activeEnvName,
    tier: tier,
    stageIdx: initialStageIdx,
    skippedFirst: !!options.fromDoc,
    hasInterrupt: false,
    subObjects: null,
    evidence: { ...obj.evidence }
  };
  renderWorkItemBar();

  const userPrompt = options.fromDoc
    ? '基于「' + options.fromDoc.title + '」继续开发「' + obj.name + '」'
    : options.forPreview
      ? '预览「' + obj.name + '」（' + obj.code + '）'
      : isPendingAccept
        ? '打开「' + obj.name + '」（' + obj.code + '）进行验收'
        : '继续开发「' + obj.name + '」（' + obj.code + '）';
  const session = createChatSession(options.title || obj.name, null, obj.app);
  if (session && session.id) {
    objectSessionMap.set(obj.id, session.id);
    if (obj.code) objectSessionMap.set(obj.code, session.id);
  }
  const exIdx = addSessionExchange(userPrompt);
  if (session && exIdx != null) finishSessionExchange(session.id, exIdx);
  appendUserMessage(userPrompt);

  const resp = appendAssistantMessage(teamById('cosmic-app-dev'));
  const reconText = options.fromDoc
    ? '<p>已载入「' + esc(options.fromDoc.title) + '」（' + esc(options.fromDoc.version) + '），跳过「' + esc(tierInfo.stages[0]) + '」，直接进入 <strong>' + esc(tierInfo.stages[1] || '开发实现') + '</strong>。</p>'
    : options.forPreview
      ? '<p>已从 <code>' + esc(activeWorkItem.env) + '</code> 环境加载「' + esc(obj.name) + '」实时预览。如需修改字段或逻辑，直接在下方输入需求即可。</p>'
      : isPendingAccept
        ? '<p>已连接 <code>' + esc(activeWorkItem.env) + '</code> 环境中的「' + esc(obj.name) + '」，当前等待业务验收。确认无误后点击下方「确认验收」；如需继续修改字段或逻辑，直接在输入框说明即可。</p>'
        : '<p>已连接 <code>' + esc(activeWorkItem.env) + '</code> 环境中的「' + esc(obj.name) + '」，上一轮修改已完成验收。直接在下方输入新的修改需求即可发起新一轮迭代。</p>';
  const lookupKey = (obj.code && obj.code.indexOf('待生成') === -1) ? obj.code : obj.name;
  const tpl = obj.template || resolveCosmicFormTemplate(lookupKey, obj.app);
  resp.innerHTML = '<div class="work-steps"><div class="work-step done final-step bare"><div class="markdown-content">'
    + reconText
    + '<p>右侧已打开表单实时预览，点工具栏「点选改属性」可直接修改控件属性，需要拖拽调整布局时点「在苍穹设计器中打开」。</p>'
    + '</div></div></div>';
  const stepBox = resp.querySelector('.work-step');
  if (stepBox) {
    stepBox.appendChild(createArtifactCard({
      title: obj.name,
      desc: '查看实体、插件、页面等配置结果',
      variant: 'app',
      accepted: isAccepted,
      onAccept: function () {
        document.dispatchEvent(new CustomEvent('lingee:cosmic-asset-accepted', {
          detail: { template: tpl, code: obj.code, title: obj.name, objId: obj.id }
        }));
      },
      onOpen: function () {
        const viewEl = $('#view-chat');
        const sideEl = $('#chatPreviewSide');
        if (sideEl) sideEl.classList.remove('is-browser');
        applyCosmicPreviewTemplate(tpl, activeWorkItem.env);
        if (viewEl) viewEl.classList.add('preview-open');
      }
    }));
  }

  /* 打开右侧预览面板并按当前对象加载对应苍穹表单、列表、实体与插件预览 */
  const view = $('#view-chat');
  const side = $('#chatPreviewSide');
  if (side) side.classList.remove('is-browser');
  applyCosmicPreviewTemplate(tpl, activeWorkItem.env);
  if (view) {
    view.classList.add('preview-open');
    document.dispatchEvent(new CustomEvent('lingee:cosmic-preview-ready', { detail: { obj: obj, env: activeWorkItem.env, template: tpl } }));
  }
}

function openCollabTaskForObject(obj) {
  if (!obj || !obj.collab) return;
  showView('collab');
  setNavActive('协作开发');
  document.dispatchEvent(new CustomEvent('lingee:collab-nav', { detail: { tab: 'tasks' } }));
  const tasks = tkGetTasks();
  const target = tasks.find(t => String(t.id) === '1205' || (t.title && t.title.indexOf('采购') > -1))
    || tasks.find(t => t.status === 'in_progress')
    || tasks[0];
  if (target) {
    setTimeout(function () { openTaskDetail(target.id); }, 60);
  }
  toast('已跳转至协作任务「' + (target ? target.title : obj.collab.taskId) + '」');
}

function findExistingSessionForObject(obj) {
  const mappedId = objectSessionMap.get(obj.id) || (obj.code && objectSessionMap.get(obj.code));
  if (mappedId) {
    const byId = chatSessions.find(function (s) { return s.id === mappedId; });
    if (byId) return byId;
  }
  return chatSessions.find(function (s) {
    return !s.taskId && !s.assetCreate && !s.assetEdit && !s.taskCreate && s.title && s.title.indexOf(obj.name) > -1;
  }) || null;
}

function openObjectPreviewInChat(obj) {
  const existing = findExistingSessionForObject(obj);
  const env = getActiveEnv();
  const envName = env ? env.name : (obj.env || 'scm-dev');
  const lookupKey = (obj.code && obj.code.indexOf('待生成') === -1) ? obj.code : obj.name;
  const tpl = obj.template || resolveCosmicFormTemplate(lookupKey, obj.app);

  if (existing) {
    openChatSession(existing.id);
    const tier = obj.tier || 'large';
    const tierInfo = TIER_META[tier] || TIER_META.large;
    const isAccepted = !!(obj.evidence && (obj.evidence.uat || obj.evidence.released));
    const isPendingAccept = !!(obj.evidence && obj.evidence.config && !isAccepted);
    activeWorkItem = {
      id: obj.id,
      env: envName,
      tier: tier,
      stageIdx: isAccepted ? tierInfo.stages.length : (isPendingAccept ? Math.max(0, tierInfo.stages.length - 1) : 1),
      skippedFirst: false,
      hasInterrupt: false,
      subObjects: null,
      evidence: { ...obj.evidence }
    };
    renderWorkItemBar();
    const view = $('#view-chat');
    const side = $('#chatPreviewSide');
    if (side) side.classList.remove('is-browser');
    applyCosmicPreviewTemplate(tpl, envName);
    if (view) view.classList.add('preview-open');
    syncTogglePreviewBtn();
    toast('已进入「' + obj.name + '」关联会话并打开预览');
    return;
  }

  launchCosmicWorkItem(obj, { forPreview: true });
}

function openObjectDocsModal(obj) {
  const existing = $('.ca-doc-overlay');
  if (existing) existing.remove();
  let activeDoc = obj.docs[0];

  const overlay = document.createElement('div');
  overlay.className = 'ca-doc-overlay';
  overlay.innerHTML = ''
    + '<section class="ca-doc-modal" role="dialog" aria-modal="true" aria-labelledby="caDocTitle">'
    +   '<header class="ca-doc-head">'
    +     '<h3 id="caDocTitle">' + esc(obj.name) + ' · 全量文档</h3>'
    +     '<button type="button" class="app-detail-close" data-ca-doc-close aria-label="关闭">✕</button>'
    +   '</header>'
    +   '<div class="ca-doc-split">'
    +     '<div class="ca-doc-list" id="caDocList"></div>'
    +     '<div class="ca-doc-preview" id="caDocPreview"></div>'
    +   '</div>'
    +   '<footer class="ca-doc-foot">'
    +     '<div class="ca-actions">'
    +       '<button type="button" class="ca-act-btn" data-ca-doc-close>关闭</button>'
    +       '<button type="button" class="ca-act-btn is-primary" id="caDocContinueBtn">基于此文档继续开发</button>'
    +     '</div>'
    +   '</footer>'
    + '</section>';

  function renderModalBody() {
    const listEl = $('#caDocList', overlay);
    const previewEl = $('#caDocPreview', overlay);
    const contBtn = $('#caDocContinueBtn', overlay);

    listEl.innerHTML = obj.docs.map(function (d) {
      return '<button type="button" class="ca-doc-item' + (d.id === activeDoc.id ? ' active' : '') + '" data-doc-id="' + esc(d.id) + '">'
        + '<span class="ca-doc-item-title">' + esc(d.title) + '</span>'
        + '<span class="ca-doc-item-meta"><span class="ca-tag ca-tag-gray">' + esc(d.stage) + '</span><span>' + esc(d.version) + '</span></span>'
        + '</button>';
    }).join('');

    const isLocal = activeDoc.scope === 'local';
    const srcCls = isLocal ? 'ca-tag-gray' : 'ca-tag-brand';
    const srcTip = isLocal
      ? '保存在本机工作区；转入协作开发后将上传并关联至当前业务对象'
      : '来自协作开发项目，已关联至当前业务对象';
    previewEl.innerHTML = ''
      + '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">'
      +   '<strong>' + esc(activeDoc.title) + '</strong>'
      +   '<span class="ca-tag ' + srcCls + '" title="' + esc(srcTip) + '">' + esc(activeDoc.source) + '</span>'
      + '</div>'
      + '<pre>' + esc(activeDoc.content) + '</pre>';

    if (contBtn) {
      contBtn.hidden = !activeDoc.canContinue;
    }

    $$('.ca-doc-item', listEl).forEach(function (btn) {
      btn.addEventListener('click', function () {
        const hit = obj.docs.find(x => x.id === btn.getAttribute('data-doc-id'));
        if (hit) {
          activeDoc = hit;
          renderModalBody();
        }
      });
    });
  }

  function close() {
    overlay.remove();
    document.removeEventListener('keydown', onEsc, true);
  }
  function onEsc(e) {
    if (e.key === 'Escape') { e.preventDefault(); close(); }
  }

  overlay.addEventListener('click', function (e) {
    if (e.target === overlay || e.target.closest('[data-ca-doc-close]')) { close(); return; }
    if (e.target.closest('#caDocContinueBtn')) {
      close();
      launchCosmicWorkItem(obj, { fromDoc: activeDoc });
    }
  });

  renderModalBody();
  document.addEventListener('keydown', onEsc, true);
  document.body.appendChild(overlay);
}

export function initCosmicAssets() {
  const viewApps = $('#view-apps');
  const panel = $('#cosmicAssetsPanel');
  const grid = $('#view-apps .apps-grid');
  if (!viewApps || !panel || !grid) return;

  const envBtn = $('#caEnvBtn');
  const envMenu = $('#caEnvMenu');
  const envAlert = $('#caEnvAlert');
  const appBtn = $('#caAppBtn');
  const appMenu = $('#caAppMenu');
  const tbody = $('#caObjectTbody');
  const searchInput = $('#view-apps .apps-search input');

  function isInActiveEnv(o, envName) {
    if (o.isDraft || !envName) return true;
    const envs = resolveEnvList();
    const primaryName = envs[0] ? envs[0].name : 'scm-dev';
    if (o.env === envName) return true;
    if (o.env === 'scm-dev' && envName === primaryName) return true;
    if (/hr/i.test(envName) && o.app === '假勤管理') return true;
    return false;
  }

  function renderAppFilter() {
    if (!appBtn || !appMenu) return;
    const activeEnv = getActiveEnv();
    const envName = activeEnv ? activeEnv.name : '';
    const envObjects = COSMIC_OBJECTS.filter(o => !o.isDraft && isInActiveEnv(o, envName));
    const apps = [];
    envObjects.forEach(function (o) {
      if (apps.indexOf(o.app) === -1) apps.push(o.app);
    });
    if (currentAppFilter && apps.indexOf(currentAppFilter) === -1) currentAppFilter = '';
    $('#caAppLabel').textContent = currentAppFilter || '全部应用';
    appBtn.classList.toggle('is-active', !!currentAppFilter);
    const countOf = function (app) {
      return envObjects.filter(o => !app || o.app === app).length;
    };
    appMenu.innerHTML = [''].concat(apps).map(function (app) {
      const isActive = app === currentAppFilter;
      return '<button type="button" class="ca-env-opt' + (isActive ? ' active' : '') + '" data-ca-app="' + esc(app) + '">'
        + '<span>' + esc(app || '全部应用') + '</span><span class="ca-app-opt-count">' + countOf(app) + '</span></button>';
    }).join('');
    $$('[data-ca-app]', appMenu).forEach(function (opt) {
      opt.addEventListener('click', function () {
        currentAppFilter = opt.getAttribute('data-ca-app') || '';
        appMenu.hidden = true;
        appBtn.setAttribute('aria-expanded', 'false');
        renderAppFilter();
        renderTable();
      });
    });
  }

  function renderEnvSelector() {
    const envs = resolveEnvList();
    const active = getActiveEnv();
    const isWarn = !active || !!active.pending;

    if (envBtn) {
      envBtn.classList.toggle('is-warn', isWarn);
      $('#caEnvLabel').textContent = active ? active.name : '未配置环境';
    }
    if (envAlert) {
      envAlert.hidden = !isWarn;
    }
    if (envMenu) {
      envMenu.innerHTML = '<div class="ca-env-head">开发环境</div>' + envs.map(function (e) {
        const isActive = active && e.name === active.name;
        const meta = e.pending ? '<span class="ca-env-opt-meta">需重新授权</span>' : '';
        return '<button type="button" class="ca-env-opt' + (isActive ? ' active' : '') + '" data-ca-env="' + esc(e.name) + '">'
          + '<span>' + esc(e.name) + '</span>' + meta + '</button>';
      }).join('')
        + '<div class="ca-env-foot"><button type="button" class="ca-env-opt" data-ca-env-manage>管理环境</button></div>';

      $$('[data-ca-env]', envMenu).forEach(function (opt) {
        opt.addEventListener('click', function () {
          selectedEnvName = opt.getAttribute('data-ca-env');
          const hit = envs.find(e => e.name === selectedEnvName);
          if (hit && hit.id && !hit.pending && !hit.enabled) {
            document.dispatchEvent(new CustomEvent('lingee:env-enable', { detail: { id: hit.id } }));
          }
          envMenu.hidden = true;
          renderEnvSelector();
          renderAppFilter();
          renderTable();
          toast('已切换开发环境：' + selectedEnvName);
        });
      });
      const manageBtn = $('[data-ca-env-manage]', envMenu);
      if (manageBtn) {
        manageBtn.addEventListener('click', function () {
          envMenu.hidden = true;
          showView('settings');
          toast('已打开环境配置');
        });
      }
    }
  }

  function renderTable() {
    if (!tbody) return;
    const q = (searchInput ? searchInput.value.trim().toLowerCase() : '');
    const activeEnv = getActiveEnv();
    const envName = activeEnv ? activeEnv.name : '';

    const rows = COSMIC_OBJECTS.filter(function (o) {
      if (currentFilter === 'recent' && !o.recent) return false;
      if (currentFilter === 'mine' && !o.createdByMe) return false;
      if (currentAppFilter && o.app !== currentAppFilter) return false;
      if (!isInActiveEnv(o, envName)) return false;
      if (q) {
        const hay = (o.name + ' ' + o.code + ' ' + o.app + ' ' + o.kind).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="ca-empty">当前筛选条件下暂无匹配的苍穹业务对象</td></tr>';
      return;
    }

    tbody.innerHTML = rows.map(function (o) {
      const collab = o.collab;
      const collabTag = collab
        ? '<span class="ca-tag ca-tag-brand" title="' + esc('协作任务 ' + collab.taskId + ' · 负责人 ' + collab.owner + (collab.active ? ' · 进行中' : '')) + '">协作 · ' + esc(collab.project) + '</span>'
        : '';
      const isCollabActive = !!(collab && collab.active);
      const nameActionAttr = isCollabActive
        ? 'data-obj-task="' + esc(o.id) + '"'
        : 'data-obj-dev="' + esc(o.id) + '"';
      const devBtn = isCollabActive
        ? '<button type="button" class="ca-act-btn is-primary" data-obj-task="' + esc(o.id) + '" title="该对象正在协作任务中修改，请在任务里继续">查看任务</button>'
        : '<button type="button" class="ca-act-btn is-primary" data-obj-dev="' + esc(o.id) + '">开发</button>';
      return '<tr>'
        + '<td><div class="ca-obj-title-row"><button type="button" class="ca-obj-name-btn" ' + nameActionAttr + '>' + esc(o.name) + '</button>' + collabTag + '</div></td>'
        + '<td><span class="ca-obj-code">' + esc(o.code) + '</span></td>'
        + '<td><span class="ca-tag ca-tag-gray">' + esc(o.kind) + '</span></td>'
        + '<td>' + esc(o.app) + '</td>'
        + '<td style="color:var(--text-secondary);font-size:var(--font-size-12);white-space:nowrap">' + esc(o.updatedAt) + '</td>'
        + '<td><div class="ca-actions">'
        +   '<button type="button" class="ca-act-btn" data-obj-docs="' + esc(o.id) + '">文档 (' + o.docs.length + ')</button>'
        +   devBtn
        + '</div></td>'
        + '</tr>';
    }).join('');

    $$('[data-obj-task]', tbody).forEach(function (btn) {
      btn.addEventListener('click', function () {
        const obj = COSMIC_OBJECTS.find(x => x.id === btn.getAttribute('data-obj-task'));
        openCollabTaskForObject(obj);
      });
    });

    $$('[data-obj-docs]', tbody).forEach(function (btn) {
      btn.addEventListener('click', function () {
        const obj = COSMIC_OBJECTS.find(x => x.id === btn.getAttribute('data-obj-docs'));
        if (obj) openObjectDocsModal(obj);
      });
    });

    $$('[data-obj-dev]', tbody).forEach(function (btn) {
      btn.addEventListener('click', function () {
        const obj = COSMIC_OBJECTS.find(x => x.id === btn.getAttribute('data-obj-dev'));
        if (obj) openObjectPreviewInChat(obj);
      });
    });
  }

  function applyMainTab(tab) {
    currentMainTab = tab;
    $$('.apps-segment-btn', viewApps).forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-apps-seg') === tab);
    });
    panel.hidden = tab !== 'cosmic';
    grid.style.display = tab === 'general' ? '' : 'none';
  }

  $$('.apps-segment-btn', viewApps).forEach(function (btn) {
    btn.addEventListener('click', function () {
      applyMainTab(btn.getAttribute('data-apps-seg'));
    });
  });

  $$('.ca-filter-pill', panel).forEach(function (pill) {
    pill.addEventListener('click', function () {
      $$('.ca-filter-pill', panel).forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      currentFilter = pill.getAttribute('data-ca-filter') || 'all';
      renderTable();
    });
  });

  if (envBtn && envMenu) {
    envBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      envMenu.hidden = !envMenu.hidden;
    });
    document.addEventListener('click', function (e) {
      if (!envMenu.hidden && !e.target.closest('.ca-env-wrap')) envMenu.hidden = true;
    });
  }

  if (appBtn && appMenu) {
    appBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      const willOpen = appMenu.hidden;
      appMenu.hidden = !willOpen;
      appBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    });
    document.addEventListener('click', function (e) {
      if (!appMenu.hidden && !e.target.closest('.ca-app-wrap')) {
        appMenu.hidden = true;
        appBtn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  const alertFix = $('#caEnvAlertFix');
  if (alertFix) {
    alertFix.addEventListener('click', function () {
      showView('settings');
      toast('已跳转至环境配置进行授权修复');
    });
  }

  if (searchInput) {
    searchInput.addEventListener('input', function () {
      if (currentMainTab === 'cosmic') renderTable();
    });
  }

  let deliveredSeq = 0;
  document.addEventListener('lingee:cosmic-asset-delivered', function (event) {
    const detail = event.detail || {};
    const tpl = detail.template;
    if (!tpl) return;
    const activeEnv = getActiveEnv();
    const envName = activeEnv ? activeEnv.name : 'scm-dev';
    const isCustom = tpl.id === 'custom-bill';
    const existingIdx = COSMIC_OBJECTS.findIndex(function (o) {
      return isCustom ? o.name === tpl.title : (o.code === tpl.code || o.name === tpl.title);
    });
    const headFields = (tpl.fields || []).slice(0, 6).map(f => f.label).join('、');
    const entryCols = (tpl.entryColumns || []).map(c => c.label).join('、');
    const summaryDoc = {
      id: 'd-gen-' + (++deliveredSeq),
      title: tpl.title + '开发实现摘要.md',
      stage: '开发实现',
      source: '本地会话',
      scope: 'local',
      version: 'v1.0',
      canContinue: true,
      content: '# ' + tpl.title + '\n\n- 所属应用：' + (detail.app || tpl.app) + '\n- 主表字段：' + headFields + '等（共 ' + (tpl.fields || []).length + ' 项）\n- ' + (tpl.entryTitle || '单据明细') + '：' + entryCols + '\n- 业务插件：' + tpl.pluginName + '（' + tpl.pluginDesc + '）'
    };

    if (existingIdx > -1) {
      const hit = COSMIC_OBJECTS.splice(existingIdx, 1)[0];
      hit.app = detail.app || hit.app;
      hit.env = envName;
      hit.recent = true;
      hit.isDraft = false;
      hit.updatedAt = '刚刚';
      hit.evidence = { ...hit.evidence, config: true, smoke: true };
      hit.template = tpl;
      if (!hit.docs.some(d => d.title === summaryDoc.title)) {
        hit.docs.unshift(summaryDoc);
      }
      COSMIC_OBJECTS.unshift(hit);
      if (activeSessionId) {
        objectSessionMap.set(hit.id, activeSessionId);
        if (hit.code) objectSessionMap.set(hit.code, activeSessionId);
      }
    } else {
      const code = isCustom ? ('kdtest_biz_' + String(deliveredSeq).padStart(2, '0')) : tpl.code;
      const newObj = {
        id: 'obj-gen-' + deliveredSeq,
        name: tpl.title,
        code: code,
        kind: '单据',
        app: detail.app || tpl.app,
        env: envName,
        createdByMe: true,
        recent: true,
        updatedAt: '刚刚',
        tier: 'large',
        evidence: { config: true, smoke: true, uat: false, released: false },
        template: { ...tpl, code: code },
        docs: [summaryDoc]
      };
      COSMIC_OBJECTS.unshift(newObj);
      if (activeSessionId) {
        objectSessionMap.set(newObj.id, activeSessionId);
        objectSessionMap.set(newObj.code, activeSessionId);
      }
    }
    renderAppFilter();
    renderTable();
    if (activeWorkItem) {
      const stages = (TIER_META[activeWorkItem.tier] || TIER_META.large).stages;
      activeWorkItem.stageIdx = Math.max(0, stages.length - 1);
      activeWorkItem.evidence = { ...activeWorkItem.evidence, config: true, smoke: true };
      renderWorkItemBar();
    }
  });

  document.addEventListener('lingee:cosmic-asset-accepted', function (event) {
    const detail = event.detail || {};
    const hit = COSMIC_OBJECTS.find(function (o) {
      return (detail.objId && o.id === detail.objId)
        || (detail.code && o.code === detail.code)
        || (detail.title && o.name === detail.title);
    });
    if (hit) {
      hit.evidence = { ...hit.evidence, config: true, smoke: true, uat: true };
      hit.updatedAt = '刚刚';
      renderTable();
    }
    if (activeWorkItem) {
      const stages = (TIER_META[activeWorkItem.tier] || TIER_META.large).stages;
      activeWorkItem.stageIdx = stages.length;
      activeWorkItem.evidence = { ...activeWorkItem.evidence, config: true, smoke: true, uat: true };
      renderWorkItemBar();
    }
    toast('已确认验收「' + (detail.title || (hit && hit.name) || '当前单据') + '」');
  });

  function openImportCosmicModal() {
    const activeEnv = getActiveEnv();
    const envName = activeEnv ? activeEnv.name : 'scm-dev';
    const existingCodes = new Set(COSMIC_OBJECTS.filter(o => o.env === envName).map(o => o.code));
    const candidates = ENV_EXISTING_CATALOG.filter(item => item.env === envName);
    const selected = new Set();

    const overlay = document.createElement('div');
    overlay.className = 'ca-doc-overlay';
    overlay.innerHTML = ''
      + '<section class="ca-doc-modal ca-import-modal" role="dialog" aria-modal="true" aria-labelledby="caImportTitle">'
      + '<header class="ca-doc-head">'
      + '<div class="ca-doc-head-title"><h3 id="caImportTitle">引入已有苍穹对象</h3>'
      + '<p>从当前开发环境（' + esc(envName) + '）选择历史对象纳入开发资产，便于直接发起二次开发</p></div>'
      + '<button type="button" class="ca-doc-close" data-import-close aria-label="关闭">✕</button>'
      + '</header>'
      + '<div class="ca-import-body">'
      + '<div class="ca-import-search"><input type="search" id="caImportSearch" placeholder="搜索对象名称、编码或所属应用" autocomplete="off"></div>'
      + '<div class="ca-import-list" id="caImportList"></div>'
      + '</div>'
      + '<footer class="ca-doc-foot ca-import-foot">'
      + '<span class="ca-import-hint">列表默认仅展示 Lingee 创建、修改或已引入的对象</span>'
      + '<div class="ca-import-actions">'
      + '<button type="button" class="ca-act-btn" data-import-close>取消</button>'
      + '<button type="button" class="ca-act-btn is-primary" id="caImportConfirm" disabled>确认引入</button>'
      + '</div></footer></section>';

    const listEl = overlay.querySelector('#caImportList');
    const searchEl = overlay.querySelector('#caImportSearch');
    const confirmBtn = overlay.querySelector('#caImportConfirm');

    function updateConfirmBtn() {
      confirmBtn.disabled = selected.size === 0;
      confirmBtn.textContent = selected.size ? ('确认引入（' + selected.size + '）') : '确认引入';
    }

    function renderCandidates() {
      const q = (searchEl.value || '').trim().toLowerCase();
      const rows = candidates.filter(function (c) {
        if (!q) return true;
        return (c.name + ' ' + c.code + ' ' + c.app + ' ' + c.kind).toLowerCase().indexOf(q) > -1;
      });
      if (!rows.length) {
        listEl.innerHTML = '<div class="ca-empty">未找到匹配的已有对象</div>';
        return;
      }
      listEl.innerHTML = rows.map(function (c) {
        const imported = existingCodes.has(c.code);
        const checked = selected.has(c.code);
        return '<label class="ca-import-row' + (imported ? ' is-imported' : checked ? ' is-selected' : '') + '">'
          + '<input type="checkbox" data-import-code="' + esc(c.code) + '"' + (imported ? ' disabled checked' : checked ? ' checked' : '') + '>'
          + '<div class="ca-import-main">'
          + '<div class="ca-import-name"><strong>' + esc(c.name) + '</strong><span class="ca-tag ca-tag-gray">' + esc(c.kind) + '</span></div>'
          + '<div class="ca-import-sub"><code>' + esc(c.code) + '</code><span>·</span><span>' + esc(c.app) + '</span></div>'
          + '</div>'
          + (imported ? '<span class="ca-tag ca-tag-success">已引入</span>' : '')
          + '</label>';
      }).join('');
    }

    function close() {
      overlay.remove();
      document.removeEventListener('keydown', onEsc, true);
    }
    function onEsc(e) {
      if (e.key === 'Escape') { e.preventDefault(); close(); }
    }

    searchEl.addEventListener('input', renderCandidates);
    listEl.addEventListener('change', function (e) {
      const cb = e.target.closest('input[data-import-code]');
      if (!cb) return;
      const code = cb.getAttribute('data-import-code');
      if (cb.checked) selected.add(code);
      else selected.delete(code);
      updateConfirmBtn();
      renderCandidates();
    });

    confirmBtn.addEventListener('click', function () {
      let added = 0;
      candidates.forEach(function (c) {
        if (!selected.has(c.code) || existingCodes.has(c.code)) return;
        added++;
        COSMIC_OBJECTS.unshift({
          id: 'obj-imp-' + c.code,
          name: c.name,
          code: c.code,
          kind: c.kind,
          app: c.app,
          env: envName,
          createdByMe: false,
          recent: true,
          updatedAt: '刚刚',
          tier: 'small',
          evidence: { config: true, smoke: true, uat: true, released: false },
          docs: [
            {
              id: 'd-imp-' + c.code,
              title: c.name + '环境基线说明.md',
              stage: '环境引入',
              source: '环境基线',
              scope: 'local',
              version: 'v1.0',
              canContinue: true,
              content: '# ' + c.name + '（' + c.code + '）\n\n- 来源环境：' + envName + '\n- 所属应用：' + c.app + '\n- 说明：从开发环境引入的历史存量对象，可直接点「开发」发起字段调整、插件扩展或逻辑改造。'
            }
          ]
        });
      });
      close();
      applyMainTab('cosmic');
      renderAppFilter();
      renderTable();
      toast('已引入 ' + added + ' 个苍穹对象，可点击「开发」进行二次开发', 'success');
    });

    overlay.addEventListener('click', function (e) {
      if (e.target === overlay || e.target.closest('[data-import-close]')) close();
    });
    document.addEventListener('keydown', onEsc, true);
    renderCandidates();
    document.body.appendChild(overlay);
    searchEl.focus();
  }

  document.addEventListener('lingee:cosmic-import-open', openImportCosmicModal);

  document.addEventListener('lingee:cosmic-flow-hide', function () {
    activeWorkItem = null;
    renderWorkItemBar();
  });

  document.addEventListener('lingee:cosmic-flow-start', function (event) {
    const stageEl = $('#chatCurrentStage');
    if (stageEl && !stageEl.hidden) return;
    const detail = event.detail || {};
    const tpl = detail.template;
    const activeEnv = getActiveEnv();
    const tier = detail.tier && TIER_META[detail.tier] ? detail.tier : 'large';
    activeWorkItem = {
      id: tpl ? tpl.code : 'cosmic-live',
      env: activeEnv ? activeEnv.name : 'scm-dev',
      tier: tier,
      stageIdx: typeof detail.stageIdx === 'number' ? detail.stageIdx : 1,
      skippedFirst: false,
      hasInterrupt: false,
      subObjects: null,
      evidence: { config: false, smoke: false, uat: false, released: false }
    };
    renderWorkItemBar();
  });

  document.addEventListener('lingee:envs-changed', function () {
    const envs = resolveEnvList();
    const enabled = envs.find(e => e.enabled);
    if (enabled) selectedEnvName = enabled.name;
    renderEnvSelector();
    renderAppFilter();
    renderTable();
    if (activeWorkItem && enabled) {
      activeWorkItem.env = enabled.name;
      renderWorkItemBar();
    }
  });

  renderEnvSelector();
  renderAppFilter();
  renderTable();
  applyMainTab('cosmic');
  /* 等 env.js 初始化完成后对齐全局启用环境 */
  Promise.resolve().then(function () {
    renderEnvSelector();
    renderAppFilter();
    renderTable();
  });
}
