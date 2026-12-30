import {
  downloadTaskAttachment,
  readTaskAttachment,
  saveTaskAttachments,
} from '../features/tasks-v2/task-attachments.js';
import { renderMarkdown } from '../features/composer/stream.js';
import { chatSessions, isMyChatSession } from '../features/composer/sessions.js';
import { addScenarios } from './my-work/scenarios.js';
import boardIcon from '../../assets/figma/task-list/board.svg';
import listIcon from '../../assets/figma/task-list/list.svg';
import needsDot from '../../assets/figma/task-board/needs-dot.svg';
import runningDot from '../../assets/figma/task-board/running-dot.svg';
import doneDot from '../../assets/figma/task-board/done-dot.svg';
import { initSelectDropdowns } from '../core/select-dropdown.js';
import { toast } from '../core/toast.js';
import { cvCurrentUserName } from '../features/collab/data.js';
import {
  inboxAddMyWorkMention,
  inboxMyWorkMentions,
  inboxMarkMyWorkMentionRead,
  inboxReload,
} from '../features/inbox/data.js';
// 独立演示数据。执行、回复和验收都不会调用真实服务。
import {
  account,
  agents,
  workMembers,
  workAssignee,
  assigneeOptions,
  isMachine,
  isLocal,
  picker,
} from './my-work/assignment.js';
import {
  myWorkSpaces,
  resolveTaskSpace,
  defaultSpaceKey,
  workItemBranch,
} from './my-work/space-context.js';
const tabs = { 0: '分工', 1: '动态', 3: '产物' };
const esc = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
const icon = (name) => {
  const paths = {
    play: 'M7 4l12 8-12 8z',
    task: 'M5 3h14v18H5z M8 9l2 2 5-5 M9 16h6',
    talk: 'M3 5h18v12H9l-5 4v-4H3z M8 10h8',
    run: 'M4 12a8 8 0 1 1 8 8 M3 7l1 5 5-1 M12 8v5l3 1',
    check: 'M4 12l5 5L20 6',
    ask: 'M4 4h16v14H9l-5 3z M10 9a2 2 0 1 1 3 2l-1 1 M12 15h.1',
    bot: 'M4 7h16v13H4z M12 3v4 M9 12v2 M15 12v2 M2 12v3 M22 12v3',
    plus: 'M12 5v14 M5 12h14',
    back: 'M20 12H4m7-7-7 7 7 7',
    chevron: 'M15 6l-6 6 6 6',
    paperclip:
      'M20 11l-8.5 8.5a4 4 0 0 1-5.7-5.7l9.2-9.2a2.5 2.5 0 0 1 3.5 3.5L9.3 17a1 1 0 0 1-1.4-1.4l8-8',
    close: 'M6 6l12 12M6 18 18 6',
    search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0zM16 16l5 5',
    file: 'M5 3h9l5 5v13H5z M14 3v5h5 M9 13h6 M9 17h4',
  };
  return (
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
    paths[name] +
    '"/></svg>'
  );
};
function item(title, who, question = '', result = '') {
  return { title, who, question, result, history: [], assignedBy: account() };
}
function record(title, goal, items = [], messages = [], context = [], extra = {}) {
  return { title, goal, items, messages, context, done: false, ...extra };
}
const testReply = '我会覆盖跨组织下单、重复提交与取消后重提。';
const testMarkdown = [
  '### 信用额度回归方案',
  '重点验证**额度归属、重复请求和取消后的额度恢复**。',
  '',
  '| 场景 | 操作 | 预期 |',
  '| --- | --- | --- |',
  '| 跨组织下单 | 同一客户分别在 A、B 组织下单 | 两边独立计算可用额度 |',
  '| 重复提交 | 连续提交同一订单两次 | 只占用一次额度 |',
  '| 取消后重提 | 取消未出库订单，再创建一笔订单 | 额度释放后可重新使用 |',
  '',
  '### 还需确认',
  '- 订单金额等于剩余额度时是否允许提交？',
  '- 部分出库后取消剩余商品时，按哪一部分释放额度？',
].join('\n');
const markdownHtml = (text) => renderMarkdown(text, { fileLinks: false });
const quotedReply = (reply) => (typeof reply === 'string' ? { text: reply } : reply);
const quoteText = (reply) => (reply.author ? reply.author + '：' : '') + reply.text;

function examples() {
  const fallbackSpace = defaultSpaceKey();
  return [
    record(
      '销售订单信用额度控制',
      '提交订单时校验客户可用额度，超额拦截。订单取消后释放额度，避免重复占用。',
      [
        item('实现额度占用与释放', '开发专家', '订单金额恰好等于剩余额度时，是否允许提交？'),
        {
          ...item('设计跨组织回归用例', '测试专家'),
          chat: [['测试专家', '我会覆盖跨组织下单、重复提交与取消后重提。']],
        },
        item(
          '评审并发扣减方案',
          '架构专家',
          '',
          '使用订单号作为幂等键。同一客户在同一组织内串行扣减，取消时按原记录释放。',
        ),
      ],
      [
        ['赵琳', '未出库订单占用信用额度，各组织独立核算。'],
        ['测试专家', '我会覆盖跨组织下单、重复提交与取消后重提。'],
      ],
      ['未出库订单占用信用额度，各组织独立核算。'],
      { code: 'T100161', spaceKey: fallbackSpace },
    ),
    record('采购申请审批优化', '复核审批路径和金额边界。', [
      item(
        '审批规则验收报告',
        '测试专家',
        '',
        '已验证 6 条审批路径。5 万元以下由部门经理审批，达到 5 万元追加总经理审批。',
      ),
    ]),
    record('供应商准入校验', '补充统一社会信用代码校验。', [
      item('核实历史数据处理范围', '赵琳', '存量供应商是否在下次编辑时重新校验？'),
    ]),
    record(
      '库存预警通知',
      '发出低库存提醒并合并重复通知。',
      [item('通知去重与重试', '张工'), item('验证消息模板', '测试专家')],
      [],
      [],
      { code: 'T100164', spaceKey: fallbackSpace },
    ),
    record(
      '应收账款账龄分析',
      '按客户展示逾期未收金额。',
      [item('生成账龄明细表', '开发专家')],
      [],
      [],
      { code: 'T100165', spaceKey: fallbackSpace },
    ),
    record(
      '采购订单变更机制',
      '已审批的采购订单允许直接修改吗？',
      [],
      [
        ['赵琳', '要能追溯原单金额，建议通过变更单调整。'],
        ['张工', '已入库的行还需要限制可修改数量。'],
      ],
    ),
    record(
      '跨组织共享供应商',
      '哪些资料可以跨组织复用？',
      [],
      [['张工', '@我 基础信息共享，结算账号按组织维护，你确认下是否可行？']],
      [],
      { unread: true },
    ),
  ];
}
const stage = (i) => i.stage ?? 0;
const active = (i) => !i.waiting && !i.result;

// 未指定依赖时沿用旧版分组。手选依赖只允许指向之前的步骤。
function inputs(t, w) {
  return t.items.filter((x) => (w.depends ? w.depends.includes(x.uid) : stage(x) === stage(w) - 1));
}
const missing = (t, w) => inputs(t, w).filter((x) => !x.result);
const ready = (t, w) => w.waiting && !missing(t, w).length;
const version = (t) => t.spec?.version || (t.spec?.final ? 1 : 0);
function archive(w, comment) {
  if (!w.result) return;
  (w.rounds ??= []).push({
    by: w.who,
    original: w.result,
    comment,
    note: w.result + ' · ' + comment,
    version: w.version,
    filename: w.filename,
    deliveredAt: w.deliveredAt,
  });
  w.result = '';
  delete w.filename;
}
function invalidate(t, changed) {
  for (const w of [...t.items].sort((a, b) => stage(a) - stage(b))) {
    if (!inputs(t, w).some((x) => changed.has(x))) continue;
    if (!w.waiting) {
      archive(w, '上游成果更新');
      w.waiting = true;
      w.feedback = '上游成果已变化，请重新核对';
    }
    changed.add(w);
  }
}
function refreshBasis(t, w) {
  const previous = w.baseBody || t.goal;
  w.instructions ??= (w.brief || '').replace(previous, '').trim();
  w.baseBody = t.spec?.body || t.goal;
  w.version = version(t);
  w.brief = [
    w.baseBody,
    w.instructions,
    ...(t.context || []).filter(
      (text) => !w.baseBody.includes(text) && !w.instructions.includes(text),
    ),
    ...(t.materials || []).filter(
      (text) => !w.baseBody.includes(text) && !w.instructions.includes(text),
    ),
    ...inputs(t, w)
      .filter((x) => x.result)
      .map((x) => x.title + ' · ' + x.result),
  ]
    .filter(Boolean)
    .join('\n');
  w.criteria = [t.spec?.criteria || t.criteria, w.extraCriteria].filter(Boolean).join('\n');
}
const status = (t, i) =>
  i.waiting && !ready(t, i)
    ? '等待开始'
    : i.result
      ? '已交付'
      : i.feedback
        ? '待修改'
        : i.issue
          ? '已中断'
          : i.question
            ? '待回答'
            : i.waiting
              ? ready(t, i)
                ? i.hold
                  ? '待接续'
                  : '待指定'
                : '等待开始'
              : i.who === '我' && !i.started && !i.update
                ? '待我处理'
                : '执行中';
function state(t) {
  if (t.done) return '已完成';
  if (t.incoming) return '待接手';
  if (t.owner) return '已转交';
  if (t.transfer) return '执行中';
  if (!t.items.length && t.started) return '执行中';
  if (!t.items.length)
    return t.spec?.final ? '待确认' : t.requirement ? (t.spec ? '待定稿' : '待安排') : null;
  if (t.items.some((w) => w.feedback && !w.waiting)) return '待处理';
  if (t.items.some((i) => i.issue)) return '待处理';
  if (t.items.some((i) => i.question)) return '待回答';
  if (t.items.some((i) => ready(t, i))) return '待安排';
  if (t.items.some((i) => active(i) && i.who === '我' && !i.started && !i.update))
    return '待我处理';
  return t.items.every((i) => i.result) ? '待验收' : '执行中';
}
const pending = (t) =>
  ['待接手', '待处理', '待回答', '待验收', '待确认', '待定稿', '待安排', '待我处理'].includes(
    state(t),
  );
const group = (t) =>
  !t
    ? '待我处理'
    : pending(t)
      ? '待我处理'
      : t.done ||
          (t.owner &&
            t.items.some((w) => w.who === '我' && w.result) &&
            !t.items.some((w) => w.who === '我' && !w.result))
        ? '已完成'
        : '执行中';
const initial = (tasks) =>
  tasks.find(pending) || tasks.find((t) => group(t) === '执行中') || tasks[0];
const statusTone = (label) =>
  /验收|回答|异常|阻塞|退回|接手/.test(label)
    ? 'is-warn'
    : /已完成|已交付|已通过/.test(label)
      ? 'is-ok'
      : /执行中|进行中|待我处理/.test(label)
        ? 'is-brand'
        : 'is-muted';
const btn = (action, label, cls = '') =>
  '<button type="button" class="' + cls + '" data-do="' + action + '">' + label + '</button>';
const face = (who) =>
  '<span class="mw-face ' +
  (isMachine(who) ? 'machine' : '') +
  '">' +
  (isMachine(who) ? icon('bot') : esc(who[0])) +
  '</span>';

// 启动路由会在页面初始化前清除查询串。
const demoQuery = new URLSearchParams(location.search).get('workDemo') === '1' ? 'DEMO-' : '';

export function init() {
  const root = document.getElementById('view-my-work');
  const key = 'lingee-my-work-preview-v2';
  const layoutKey = 'lingee-my-work-layout';
  let layout = 'board',
    listScroll = { left: 0, top: 0 };
  try {
    if (localStorage.getItem(layoutKey) === 'list') layout = 'list';
  } catch {}
  const readTasks = () => {
    const raw =
      localStorage.getItem(key) || localStorage.getItem('lingee-my-work-preview-v1') || 'null';
    const saved = JSON.parse(raw.replaceAll('陈' + '工', '张工').replaceAll('林' + '顾问', '赵琳'));
    const list = saved?.length ? saved : examples();
    if (!localStorage.getItem(key))
      list.push(
        record('月结报表回归', '核对结账前后的期末余额。', [
          { ...item('核对总账与明细账', '测试专家'), issue: '测试环境连接中断' },
        ]),
        record(
          '客户档案去重',
          '确认同一税号下的历史客户合并规则。',
          [item('确认合并规则', '张工')],
          [['张工', '请核对合并范围，尤其是已有交易的客户。']],
          [],
          { owner: '张工', incoming: true, fromTeam: true },
        ),
        record('发票抬头校验', '统一开票资料中的税号格式。', [], [], [], { requirement: true }),
        record(
          '付款单导出',
          '导出审批日期和付款状态。',
          [item('导出验证', '张工', '', '已核对 12 张付款单，日期与状态均一致。')],
          [['我', '验收通过']],
          [],
          { done: true },
        ),
        record('应付账款对账', '核对跨月冲销和汇率差异。', [item('核对汇兑差额', '赵琳')], [], [], {
          owner: '张工',
          external: true,
        }),
      );
    // 旧版同时记录责任人和智能体。保留成员分工，仅将本人委派迁移为本机执行。
    for (const task of list)
      for (const work of task.items) {
        if (!work.agent) continue;
        if (work.who === '我' && isMachine(work.agent)) work.who = work.agent;
        else if (!isMachine(work.who) && work.localWorkId) {
          work.previousSessionId = work.localWorkId;
          delete work.localWorkId;
        }
        delete work.agent;
      }
    const sample = list.find((t) => t.code === 'T100161' && t.title === '销售订单信用额度控制');
    const shortReply = sample?.messages.find(
      ([who, text]) => who === '测试专家' && text === testReply,
    );
    if (shortReply) shortReply[1] = testMarkdown;
    addScenarios(list, { record, item, refreshBasis });
    return list;
  };
  let relation = '',
    query = demoQuery,
    scope = '',
    focusWork = -1,
    showRail = true,
    quickPanel = '',
    filePreview = null,
    showMentions = false;
  const phase = (t) =>
    t.done
      ? '已完成'
      : !t.items.length
        ? (t.started ? '进行中' : '待开始')
        : t.items.every((w) => w.result)
          ? '待验收'
          : '进行中';

  let tasks = examples();
  try {
    tasks = readTasks();
  } catch {}
  /* 兼容旧缓存：为已有示例任务关联当前真实协作空间 */
  const defaultSpace = defaultSpaceKey();
  const sampleMeta = new Map([
    ['销售订单信用额度控制', 'T100161'],
    ['库存预警通知', 'T100164'],
    ['应收账款账龄分析', 'T100165'],
  ]);
  for (const t of tasks) {
    if (!t.spaceKey && defaultSpace && sampleMeta.has(t.title)) {
      t.spaceKey = defaultSpace;
      t.code ??= sampleMeta.get(t.title);
    }
  }
  let current = initial(tasks),
    tab = 1,
    filter = group(current),
    boardScroll = { left: 0, tops: [] },
    detail = false,
    mode = '',
    index = 0;
  function bindLegacy() {
    if (account() === 'guest') return;
    let changed = false;
    for (const task of tasks)
      for (const work of task.items)
        if (!work.assignedBy) {
          work.assignedBy = account();
          changed = true;
        }
    if (changed)
      try {
        localStorage.setItem(key, JSON.stringify(tasks));
      } catch {}
  }
  bindLegacy();
  document.addEventListener('lingee:auth-changed', () => {
    tasks = readTasks();
    quickPanel = '';
    clearFilePreview();
    scope = relation = '';
    query = demoQuery;
    focusWork = -1;
    bindLegacy();
    current = initial(tasks);
    tab = 1;
    detail = false;
    filter = group(current);
    render();
  });
  const drafts = new WeakMap();
  const expandedMessages = new WeakMap();
  root.addEventListener(
    'toggle',
    (event) => {
      const fold = event.target;
      if (!fold.matches?.('.mw-message-fold') || !fold.isConnected || !current) return;
      const message = Number(fold.closest('[data-message]').dataset.message);
      const expanded = expandedMessages.get(current) || new Set();
      if (fold.open) expanded.add(message);
      else expanded.delete(message);
      expandedMessages.set(current, expanded);
      fold.querySelector('.mw-fold-label').textContent = fold.open ? '收起' : '展开全文';
    },
    true,
  );
  const documentDrafts = new WeakMap();
  let referenceCandidates = [];
  function references(query = '') {
    const needle = query.trim().toLowerCase();
    referenceCandidates = chatSessions.filter(isMyChatSession).flatMap((session) => {
      const exchanges = [...(session.exchanges || [])].reverse();
      const excerpt =
        exchanges.find((ex) => typeof ex.response === 'string' && ex.response.trim())?.response ||
        exchanges.find((ex) => typeof ex.prompt === 'string' && ex.prompt.trim())?.prompt;
      return excerpt
        ? [{ title: session.title || '未命名对话', excerpt: excerpt.trim().slice(0, 280) }]
        : [];
    });
    if (!referenceCandidates.length)
      referenceCandidates = [
        {
          title: '销售订单额度校验方案（示例）',
          excerpt: '额度按订单所属组织计算，不跨组织抵扣。取消订单时，仅释放该订单实际占用的额度。',
        },
      ];
    return (
      referenceCandidates
        .map(({ title, excerpt }, k) =>
          (title + ' ' + excerpt).toLowerCase().includes(needle)
            ? btn(
                'reference:' + k,
                icon('talk') +
                  '<span><b>' +
                  esc(title) +
                  '</b><small>' +
                  esc(excerpt) +
                  '</small></span>',
              )
            : '',
        )
        .filter(Boolean)
        .slice(0, 12)
        .join('') || '<p>没有匹配的对话</p>'
    );
  }
  function referenceList(form, query = '') {
    const panel = form.querySelector('.mw-reference-list');
    panel.hidden = false;
    panel.querySelector('input').value = query;
    panel.querySelector('.mw-reference-results').innerHTML = references(query);
    form.querySelector('.mw-mentions').hidden = true;
  }
  focusWork = current?.items.findIndex((i) => i.question) ?? -1;
  const teams = ['苍穹应用开发团队', '通用应用开发团队'];
  const people = [...agents, ...teams, ...workMembers];
  function composer(t) {
    const { text = '', target = '', reply, reference } = drafts.get(t) || {};
    return (
      '<form class="mw-chat mw-discussion">' +
      '<div class="mw-reference-list" hidden><input aria-label="搜索个人对话" placeholder="搜索个人对话"><div class="mw-reference-results"></div></div>' +
      (reference
        ? '<div class="mw-quote"><span><b>' +
          esc(reference.title) +
          '</b><br>' +
          esc(reference.excerpt) +
          '</span>' +
          (reference.work != null && t.items[reference.work]?.result &&
          isLocal(t.items[reference.work]) && editable(t) && !target && !reply
            ? btn('requestRevision', '交给 AI 修改', 'link')
            : '') +
          btn('unreference', '移除引用', 'link end') +
          '</div>'
        : '') +
      (reply
        ? '<div class="mw-quote"><span>' +
          esc(quoteText(quotedReply(reply))) +
          '</span>' +
          btn('unquote', '取消引用', 'link end') +
          '</div>'
        : '') +
      '<div hidden class="mw-mentions">' +
      people
        .concat('所有成员')
        .map(
          (x) =>
            '<button type="button" data-target="' +
            x +
            '">' +
            face(x) +
            esc(x) +
            '<small class="end">' +
            (teams.includes(x) ? '团队' : agents.includes(x) ? '智能体' : '成员') +
            '</small></button>',
        )
        .join('') +
      '</div>' +
      (target
        ? '<div class="mw-chat-target"><button type="button" data-target="" class="mw-chip" aria-label="移除提及 ' +
          esc(target) +
          '">@' +
          esc(target) +
          ' ×</button></div>'
        : '') +
      '<textarea name="text" maxlength="1200" rows="2" aria-label="讨论内容" placeholder="' +
      (target
        ? agents.includes(target)
          ? '给' + target + '留言…'
          : '提及' + target + '…'
        : '讨论当前任务，输入 @ 提及成员或智能体…') +
      '">' +
      esc(text) +
      '</textarea>' +
      '<div class="mw-line">' +
      btn('mentions', '@', 'mw-at') +
      (tab !== 6 && tab !== 4 && !t.owner ? btn('import', '引用对话', 'mw-import') : '') +
      '<button class="primary end" aria-label="发送" type="submit" ' +
      (text.trim() || reference ? '' : 'disabled') +
      '>' +
      '↑' +
      '</button></div></form>'
    );
  }
  root.addEventListener('input', (e) => {
    if (e.target.type === 'search') {
      query = e.target.value;
      if (e.isComposing) return;
      if (query) collapsedColumns.clear();
      root.querySelector('.mw-board').innerHTML = board(myWorkSpaces());
      return;
    }
    const refSearch = e.target.closest('.mw-reference-list input');
    if (refSearch) {
      refSearch.form.querySelector('.mw-reference-results').innerHTML = references(refSearch.value);
      return;
    }
    if (e.target.matches('.mw-document-draft textarea')) {
      documentDrafts.get(current).body = e.target.value;
      return;
    }
    const form = e.target.closest('.mw-chat');
    if (!form || !e.target.matches('textarea')) return;
    const text = e.target.value;
    if (form.matches('.mw-discussion')) {
      const token = text
        .slice(0, e.target.selectionStart)
        .match(/(?:^|\s)@conversation:([^\s]*)$/i);
      if (token) referenceList(form, token[1]);
      else form.querySelector('.mw-reference-list').hidden = true;
    }
    const pop = form.querySelector('.mw-mentions');
    if (pop && form.querySelector('.mw-reference-list')?.hidden) {
      const token = text.slice(0, e.target.selectionStart).match(/[@＠]([^\s@＠]*)$/);
      pop.hidden = !token;
      if (token) {
        for (const b of pop.children) b.hidden = !b.dataset.target.includes(token[1]);
        pop.hidden = ![...pop.children].some((b) => !b.hidden);
      }
    }
    const owner = form.matches('.mw-session') ? current.items[Number(form.dataset.work)] : current;
    drafts.set(owner, { ...drafts.get(owner), text });
    form.querySelector('[type=submit]').disabled = !text.trim() && !drafts.get(owner)?.reference;
  });
  root.addEventListener('keydown', (e) => {
    const referencesPanel = e.target
      .closest('.mw-discussion')
      ?.querySelector('.mw-reference-list:not([hidden])');
    if (referencesPanel && !e.isComposing) {
      const options = [...referencesPanel.querySelectorAll('.mw-reference-results button')];
      if (e.key === 'Escape') {
        referencesPanel.hidden = true;
        referencesPanel.closest('form').elements.text.focus();
        e.preventDefault();
        return;
      }
      if (options.length && ['ArrowDown', 'ArrowUp'].includes(e.key)) {
        const currentOption = options.indexOf(e.target);
        const next =
          currentOption < 0
            ? e.key === 'ArrowDown'
              ? 0
              : options.length - 1
            : (currentOption + (e.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length;
        options[next].focus();
        e.preventDefault();
        return;
      }
      if (e.key === 'Enter' && !e.shiftKey && !e.target.closest('button')) {
        e.preventDefault();
        options[0]?.click();
        return;
      }
    }
    if (e.target.matches('[data-do="editDescription"]') && ['Enter', ' '].includes(e.key)) {
      e.preventDefault();
      e.target.click();
      return;
    }
    if (e.key === 'Escape' && (filePreview || quickPanel) && !root.querySelector('dialog[open]')) {
      if (filePreview) closeFilePreview();
      else closeDrawer();
      return;
    }
    const menu = e.target.closest('.mw-chat')?.querySelector('.mw-mentions:not([hidden])');
    if (menu && !e.isComposing && e.keyCode !== 229) {
      const opts = [...menu.children].filter((b) => !b.hidden);
      if (e.key === 'Escape') {
        menu.hidden = true;
        e.preventDefault();
        return;
      }
      if (['ArrowUp', 'ArrowDown'].includes(e.key)) {
        e.preventDefault();
        opts[
          (opts.indexOf(e.target) + (e.key === 'ArrowDown' ? 1 : -1) + opts.length) % opts.length
        ]?.focus();
        return;
      }
      if (e.key === 'Enter' && e.target.tagName === 'TEXTAREA') {
        e.preventDefault();
        opts[0]?.click();
        return;
      }
    }

    if (e.target.type === 'search') return;
    const form = e.target.closest('.mw-chat');
    if (
      !form ||
      e.target.tagName !== 'TEXTAREA' ||
      e.key !== 'Enter' ||
      e.shiftKey ||
      e.isComposing ||
      e.keyCode === 229
    )
      return;
    e.preventDefault();
    if (e.target.value.trim() || (form.matches('.mw-discussion') && drafts.get(current)?.reference))
      form.requestSubmit();
  });

  const match = (t) =>
    !t.external &&
    (!relation || (relation === 'joined') === !!t.fromTeam) &&
    (!scope || (t.spaceKey || 'none') === scope) &&
    [
      t.title,
      t.code,
      t.goal,
      t.owner || '我',
      ...t.items.flatMap((i) => [i.title, i.who, i.question]),
    ]
      .join(' ')
      .toLowerCase()
      .includes(query.trim().toLowerCase());
  const collapsedColumns = new Set();
  const taskGroups = [
    ['待我处理', '待处理', needsDot],
    ['执行中', '进行中', runningDot],
    ['已完成', '已完成', doneDot],
  ];
  function entries() {
    return tasks.flatMap((t, k) =>
      match(t)
        ? [{ t, k, category: group(t), hint: t.transfer ? '待接手' : state(t) || '进行中' }]
        : [],
    );
  }
  function firstEntry(rows) {
    for (const [key] of taskGroups) {
      const hit = rows.find((r) => r.category === key);
      if (hit) return hit;
    }
    return rows[0];
  }
  function shortcut(t) {
    const action = (label, op, work) => ({ label, op, work });
    if (t.done)
      return t.spec || t.items.some((w) => w.result)
        ? action('查看产物', 'products')
        : action('查看详情', 'open');
    if (t.incoming) return action('接手任务', 'acceptIncoming');
    if (!editable(t)) return action('查看进展', 'monitor');
    if (!t.items.length) return action('添加分工', 'add');
    if (state(t) === '待验收') return action('去验收', 'review');
    const running = t.items.filter((w) => active(w) && !w.offer);
    const issue = running.find((w) => w.issue);
    if (issue) return action('重试', 'retry', issue);
    const question = running.find((w) => w.question);
    if (question) return action('去回答', 'answer', question);
    const next = t.items.find((w) => ready(t, w));
    if (next) return action(next.hold ? '确认接续' : '指定处理人', 'assign', next);
    const mine =
      running.find((w) => w.who === '我' && !w.started && !w.update) ||
      running.find((w) => w.who === '我');
    if (mine)
      return mine.feedback || mine.started || mine.update
        ? action('提交成果', 'deliver', mine)
        : action('开始工作', 'start', mine);
    const local = running.find(isLocal);
    if (local) return action('查看会话', 'inspect', local);
    return action('查看进展', 'monitor', running[0] || t.items.find(active));
  }
  function overview({ t, k, hint }, spaces) {
    const { label, work, op } = shortcut(t);
    const activeWork = t.items.filter(active);
    const actors = [
      ...new Set(
        [work && active(work) ? work.who : null, ...activeWork.map((w) => w.who)].filter(Boolean),
      ),
    ];
    const owner = t.owner || '我';
    const handler = actors.length ? actors.join('、') : '负责人 · ' + owner;
    const info = [t.code, spaces.get(t.spaceKey)].filter(Boolean).join(' · ');
    const currentWork = work || activeWork[0];
    const badge = '<span class="mw-badge ' + statusTone(hint) + '">' + esc(hint) + '</span>';
    const unread = t.unread ? '<i class="mw-unread-dot" aria-label="有未读动态"></i>' : '';
    const quick = btn('quick:' + k, (op === 'start' ? icon('play') : '') + label, 'mw-quick');
    return { actors, owner, handler, info, currentWork, badge, unread, quick };
  }
  function card(row, spaces) {
    const { t, k } = row;
    const { actors, owner, handler, info, currentWork, badge, unread, quick } = overview(
      row,
      spaces,
    );
    const summary =
      currentWork?.question ||
      currentWork?.issue ||
      currentWork?.feedback ||
      (currentWork?.title !== t.title ? currentWork?.title : '') ||
      (t.goal !== t.title ? t.goal : '');
    return (
      '<div class="mw-card-wrap">' +
      btn(
        'open:' + k,
        '<span class="mw-card-line">' +
          badge +
          '<small class="mw-clip">' +
          esc(info) +
          '</small>' +
          unread +
          '</span>' +
          '<strong>' +
          esc(t.title) +
          '</strong>' +
          (summary ? '<span class="mw-card-summary mw-clip">' + esc(summary) + '</span>' : '') +
          '<span class="mw-card-line mw-card-foot">' +
          face(actors[0] || owner) +
          '<span class="mw-clip" title="' +
          esc(handler) +
          '">' +
          esc(handler) +
          '</span>' +
          '</span>',
        'mw-card',
      ) +
      quick +
      '</div>'
    );
  }
  function table(rows, spaces) {
    return (
      '<table class="mw-task-table" aria-label="任务列表"><thead><tr>' +
      ['任务名称', '状态', '负责人', '当前处理人', '当前工作', '操作']
        .map((x) => '<th scope="col">' + x + '</th>')
        .join('') +
      '</tr></thead><tbody>' +
      rows
        .map((row) => {
          const { t, k, hint } = row;
          const { actors, owner, info, currentWork, badge, unread, quick } = overview(row, spaces);
          const who = actors.join('、') || (t.done ? '—' : owner);
          const title = currentWork?.title || (t.done ? '—' : hint);
          return (
            '<tr><td>' +
            btn(
              'open:' + k,
              unread +
                '<span><strong>' +
                esc(t.title) +
                '</strong>' +
                (info ? '<small>' + esc(info) + '</small>' : '') +
                '</span>',
              'mw-row-open',
            ) +
            '</td><td>' +
            badge +
            '</td><td>' +
            esc(owner) +
            '</td><td>' +
            esc(who) +
            '</td><td>' +
            esc(title) +
            '</td><td>' +
            quick +
            '</td></tr>'
          );
        })
        .join('') +
      '</tbody></table>'
    );
  }
  function board(spaces) {
    const rows = entries();
    if (!rows.length)
      return (
        '<div class="mw-empty" role="status">' +
        (query || scope || relation
          ? '没有匹配的任务' + btn('clearFilters', '清除筛选', 'link')
          : '暂无任务') +
        '</div>'
      );
    const names = new Map(spaces.map((space) => [space.key, space.name]));
    if (layout === 'list') return table(rows, names);
    return taskGroups
      .map(([key, label, dot]) => {
        const items = rows.filter((r) => r.category === key);
        const closed = collapsedColumns.has(label);
        return (
          '<section class="tk-board-col' +
          (closed ? ' is-collapsed' : '') +
          '" aria-label="' +
          label +
          '"><div class="tk-board-col-head">' +
          '<div class="tk-board-col-head-left"><img src="' +
          dot +
          '" width="16" height="16" alt="">' +
          '<span class="tk-board-col-name">' +
          label +
          '</span><span class="tk-board-col-count">· ' +
          items.length +
          '</span></div>' +
          '<button type="button" data-do="collapse" aria-label="' +
          (closed ? '展开' : '折叠') +
          label +
          '" aria-expanded="' +
          !closed +
          '"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 10l5-5 5 5"/></svg></button></div>' +
          '<div class="tk-board-col-body' +
          (closed ? ' collapsed' : '') +
          '">' +
          (items.map((row) => card(row, names)).join('') || '<p>暂无任务</p>') +
          '</div></section>'
        );
      })
      .join('');
  }
  const editable = (t) => !t.done && !t.owner && !t.transfer;

  let jumpMessage = null,
    sourceMessage = null;
  const unresolved = (n) => ['待成员确认', '暂不执行', '已排队'].includes(n.status);
  function stageRows(t, compact = false) {
    const groups = new Map();
    t.items.forEach((work, k) => {
      const step = compact
        ? work.result
          ? 3
          : work.issue || work.question || ready(t, work) || (!work.waiting && work.feedback)
            ? 0
            : work.waiting
              ? 2
              : 1
        : stage(work);
      if (!groups.has(step)) groups.set(step, []);
      groups.get(step).push({ work, k });
    });
    return [...groups]
      .sort(([a], [b]) => a - b)
      .map(([step, rows]) => {
        const delivered = rows.filter((r) => r.work.result).length;
        const groupTitle = compact
          ? ['待处理', '执行中', '等待开始', '已交付'][step]
          : (groups.size > 1 ? '第 ' + (step + 1) + ' 步' : '') +
            (rows.length > 1 ? ' 并行工作' : '');
        return (
          '<section class="mw-batch">' +
          (groupTitle ? '<div class="mw-line"><b>' + groupTitle + '</b></div>' : '') +
          rows
            .map(({ work: w, k }) => {
              const flag = w.offer ? '待 ' + esc(w.offer.to) + ' 接手' : status(t, w);
              return btn(
                'monitor:' + k,
                (compact
                  ? '<i class="mw-dot d' +
                    (w.result ? 3 : w.issue || w.question || w.feedback ? 2 : w.waiting ? 0 : 1) +
                    '"></i>'
                  : face(w.who || '？')) +
                  '<span class="grow"><strong>' +
                  esc(w.title) +
                  '</strong>' +
                  '</span><span class="' +
                  (w.result
                    ? 'ok'
                    : w.issue || w.question || w.feedback
                      ? 'wait'
                      : w.waiting
                        ? ''
                        : 'link') +
                  '">' +
                  flag +
                  '</span>',
                'mw-workrow' +
                  (compact ? ' compact' : '') +
                  (tab === 6 && index === k ? ' chosen' : ''),
              );
            })
            .join('') +
          '</section>'
        );
      })
      .join('');
  }
  function followups(t) {
    const byMessage = new Map();
    for (const work of t.items)
      for (const note of work.supplements || []) {
        if (note.source == null) continue;
        if (!byMessage.has(note.source)) byMessage.set(note.source, []);
        byMessage.get(note.source).push(note);
      }
    const updates = [...byMessage]
      .sort(([a], [b]) => b - a)
      .map(([j, notes]) => {
        const pending = notes.filter(unresolved).length;
        return btn(
          'origin:' + j,
          '<span>' +
            esc(notes[0].text) +
            '</span><small class="' +
            (pending ? 'wait' : 'ok') +
            '">' +
            (pending
              ? '待处理 ' + pending + ' / ' + notes.length
              : '已处理 ' + notes.length + ' / ' + notes.length) +
            '　查看讨论 ›</small>',
          'mw-track',
        );
      })
      .join('');
    return (
      '<p>已交付 ' +
      t.items.filter((w) => w.result).length +
      '　处理中 ' +
      t.items.filter(active).length +
      '　未开始 ' +
      t.items.filter((w) => w.waiting).length +
      '</p>' +
      (updates ? '<h3>补充跟踪</h3>' + updates : '')
    );
  }
  function taskDescription(t) {
    if (t.description != null) return t.description;
    if (t.goal === t.title) return '';
    return t.goal.startsWith(t.title) && /^[。！？\n]/.test(t.goal.slice(t.title.length))
      ? t.goal.slice(t.title.length + 1).trim()
      : t.goal;
  }
  function taskAttachments(t) {
    return (t.attachments || [])
      .map((file, k) => {
        const previewable = /\.(md|txt|csv|json|png|jpe?g|gif|webp)$/i.test(file.name);
        return (
          '<div class="mw-attachment-row">' +
          icon('file') +
          '<span title="' +
          esc(file.name) +
          '">' +
          esc(file.name) +
          '</span>' +
          (previewable ? btn('attachmentPreview:' + k, '预览', 'link') : '') +
          btn('attachmentDownload:' + k, '下载', 'link') +
          '</div>'
        );
      })
      .join('');
  }
  function taskMeta(t) {
    const space = resolveTaskSpace(t);
    const rawDesc = taskDescription(t);
    const attachments = taskAttachments(t);
    const participants = [...new Set([...(t.members || []), ...t.items.map((w) => w.who)])].filter(
      (x) => x && x !== (t.owner || '我') && !isMachine(x),
    );
    const ownerEl =
      editable(t)
        ? btn('transfer', esc(t.owner || '我'), 'mw-meta-btn')
        : '<span>' + esc(t.owner || '我') + '</span>';
    const statusLabel = phase(t);
    const statusAction = !t.items.length ? 'editStatus' : statusLabel === '待验收' ? 'review' : '';
    const badge = '<span class="mw-badge ' + statusTone(statusLabel) + '">' + statusLabel + '</span>';
    const memberText = esc(participants.join('、') || '暂无');
    return (
      '<section class="mw-meta" aria-label="任务信息">' +
      '<dl class="mw-meta-grid">' +
      '<div><dt>状态</dt><dd>' +
      (editable(t) && statusAction ? btn(statusAction, badge, 'mw-inline') : badge) +
      '</dd></div>' +
      '<div><dt>负责人</dt><dd>' +
      ownerEl +
      '</dd></div><div><dt>参与人</dt><dd>' +
      (editable(t) ? btn('invite', memberText, 'mw-meta-btn') : memberText) +
      '</dd></div>' +
      (space
        ? '<div><dt>所属空间</dt><dd><span class="mw-tag">' + esc(space.name) + '</span></dd></div>'
        : '') +
      '</dl>' +
      '<div class="mw-meta-desc"><div class="mw-line"><b>任务描述</b>' +
      (editable(t)
        ? '<label class="mw-attachment-icon end" title="添加附件">' +
          icon('paperclip') +
          '<input type="file" name="taskAttachments" aria-label="添加任务附件" multiple></label>'
        : '') +
      '</div>' +
      '<div class="mw-markdown"' +
      (editable(t) ? ' data-do="editDescription" tabindex="0" role="button" aria-label="编辑任务描述"' : '') +
      '>' + (rawDesc ? markdownHtml(rawDesc) : '暂无描述') + '</div>' +
      (attachments
        ? '<div class="mw-attachment-list" aria-label="任务附件">' + attachments + '</div>'
        : '') +
      '</div>' +
      '</section>'
    );
  }
  function productsSection(t) {
    const deliveredCount = t.items.filter((w) => w.result).length;
    const listHtml = documentPreview(t) + (deliveredCount ? outputs() : '');
    return (
      '<section class="mw-products"><div class="mw-line"><b>产物</b></div>' +
      (listHtml ? '<div class="mw-file-list">' + listHtml + '</div>' : '<p>暂无产物</p>') +
      '</section>'
    );
  }
  function rail(t) {
    const stages = new Map();
    t.items.forEach((work, index) => {
      const number = stage(work);
      if (!stages.has(number)) stages.set(number, []);
      stages.get(number).push({ work, index });
    });
    const steps = [...stages].sort(([a], [b]) => a - b);
    const timeline = steps
      .map(([step, jobs]) => {
        const parallel = jobs.length > 1;
        const completed = jobs.every(({ work }) => work.result);
        return (
          '<li class="mw-flow-step"><div class="mw-flow-heading"><span class="mw-flow-number' +
          (completed ? ' is-ok' : '') +
          '">' +
          (step + 1) +
          '</span><b>步骤 ' +
          (step + 1) +
          '</b>' +
          (parallel ? '<span class="mw-tag">并行 · ' + jobs.length + ' 项</span>' : '') +
          (completed ? '<small class="ok end">已交付</small>' : '') +
          '</div><div class="mw-flow-work">' +
          jobs
            .map(({ work: w, index: k }) => {
              const s = status(t, w);
              const blocked = w.waiting
                ? missing(t, w)
                    .map((x) => x.title)
                    .join('、')
                : '';
              const note = blocked
                ? '等待 ' + blocked + ' 交付'
                : w.offer
                  ? '等待 ' + w.offer.to + ' 接手'
                  : '';
              const local = isLocal(w) && !w.waiting && !w.issue && !t.owner && !t.transfer;
              return (
                '<div class="mw-flow-item' +
                (tab === 6 && index === k ? ' chosen' : '') +
                '">' +
                (tab === 6 && index === k ? workEditor(t, w, k) : btn(
                  (local ? 'inspect:' : w.result ? 'output:' : 'monitor:') + k,
                  '<span class="mw-flow-item-main"><strong>' +
                    esc(w.title) +
                    '</strong><small>' +
                    esc(w.who ? workAssignee(w) : '待指定') +
                    '</small>' +
                    (note ? '<small class="mw-flow-wait">' + esc(note) + '</small>' : '') +
                    '</span>' +
                    '<span class="mw-status-text ' +
                    statusTone(s) +
                    '">' +
                    esc(s) +
                    '</span>',
                  'mw-flow-open',
                )) +
                (local && !w.result && editable(t) && !(tab === 6 && index === k)
                  ? btn('monitor:' + k, '编辑', 'link mw-work-detail') : '') +
                (local && w.result ? btn('output:' + k, '查看产物', 'link mw-work-detail') : '') +
                '</div>'
              );
            })
            .join('') +
          '</div></li>'
        );
      })
      .join('');
    return (
      '<section class="mw-rail"><div class="mw-rail-section"><div class="mw-line"><b>工作分工</b>' +
      (editable(t)
        ? btn('plan', '从模板添加', 'link end') + btn('add', icon('plus') + '添加', 'link')
        : '') +
      '</div>' +
      (timeline
        ? '<ol class="mw-flow" aria-label="分工顺序">' + timeline + '</ol>'
        : '<p>暂无分工</p>') +
      (t.items.some((w) => w.supplements?.length) ? followups(t) : '') +
      '</div>' +
      productsSection(t) +
      '</section>'
    );
  }
  const stamp = () =>
    new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false });

  const linked = (w, j) => w.sourceMessage === j || w.supplements?.some((n) => n.source === j);
  function receipt(t, j) {
    const links = t.items
      .map((w, k) => {
        if (!linked(w, j)) return '';
        const note = w.supplements?.find((n) => n.source === j);
        return btn(
          'monitor:' + k,
          '<span>' +
            esc(w.who || '待指定') +
            (w.sourceMessage === j ? '' : ' · ' + esc(w.title)) +
            '</span><span class="' +
            (note && unresolved(note) ? 'wait' : 'link') +
            '">' +
            esc(note?.status || status(t, w)) +
            ' ›</span>',
          'mw-receipt',
        );
      })
      .join('');
    return links ? '<div class="mw-links">' + links + '</div>' : '';
  }
  function chatLine(t, [who, msg, meta = {}], j) {
    if (meta.event || (/^(已交付「|安排.+处理「|邀请了|验收通过$)/.test(msg) && !meta.time))
      return '';
    const mine = who.startsWith('我');
    const long = msg.length >= 200 || msg.split('\n').length >= 7;
    const heading = msg
      .trim()
      .split('\n')[0]
      .replace(/^#+\s*/, '');
    const brief = heading.length > 64 ? heading.slice(0, 64) + '…' : heading;
    const expanded = expandedMessages.get(t)?.has(j);
    const reply = quotedReply(meta.reply);
    const markdown = msg ? '<div class="mw-markdown">' + markdownHtml(msg) + '</div>' : '';
    return (
      '<div data-message="' +
      j +
      '" class="mw-bubble ' +
      (mine ? 'mine' : '') +
      '">' +
      face(who) +
      '<div class="mw-content"><small><b>' +
      esc(who) +
      '</b>' +
      (meta.time ? '　' + esc(meta.time) + (mine ? '' : ' · 模拟回复') : '') +
      (t.context.includes(msg) ? '　已确认结论' : '') +
      '</small><div class="mw-body">' +
      (reply
        ? '<details class="mw-reply-quote"><summary><span>' +
          esc(quoteText(reply).split('\n')[0]) +
          '</span>' +
          icon('chevron') +
          '</summary><div class="mw-markdown">' +
          markdownHtml(reply.text) +
          '</div></details>' +
          (reply.author
            ? '<span class="mw-reply-to">回复 <b>@' + esc(reply.author) + '</b></span>'
            : '')
        : '') +
      (meta.reference
        ? '<blockquote><b>' +
          esc(meta.reference.title) +
          '</b><p>' +
          esc(meta.reference.excerpt) +
          '</p></blockquote>'
        : '') +
      (long
        ? '<details class="mw-message-fold" ' +
          (expanded ? 'open' : '') +
          '><summary>' +
          '<span class="mw-fold-title">' +
          esc(brief) +
          '</span><span class="mw-fold-label">' +
          (expanded ? '收起' : '展开全文') +
          '</span></summary>' +
          markdown +
          '</details>'
        : markdown) +
      '</div>' +
      receipt(t, j) +
      (t.done
        ? ''
        : '<div class="mw-actions">' +
          btn('reply:' + j, '回复') +
          (t.owner || t.transfer
            ? ''
            : (t.context.includes(msg) ? '' : btn('confirm:' + j, '确认结论')) +
              (editable(t)
                ? btn('delegate:' + j, '新增分工') +
                  (t.items.some((w) => active(w) && !linked(w, j))
                    ? btn('supplement:' + j, '补充到工作', 'link')
                    : '')
                : '')) +
          '</div>') +
      '</div></div>'
    );
  }
  function toolbar(t) {
    if (t.done || t.owner) return '';
    if (t.transfer)
      return (
        '<div class="mw-notice"><div class="mw-notice-body"><b>等待 ' +
        esc(t.transfer.to) +
        ' 接手</b></div><div class="mw-notice-actions">' +
        btn('withdraw', '撤回', 'link') +
        btn('decline', '模拟退回', 'link') +
        btn('accept', '模拟接手', 'plain') +
        '</div></div>'
      );
    return '';
  }
  function headMore(t) {
    if (t.done || t.owner || t.transfer) return '';
    const moreItems =
      btn('invite', '管理参与人') +
      (t.items.length
        ? btn('transfer', '变更负责人')
        : t.requirement
          ? btn('finish', '结束任务')
          : '');
    if (!moreItems) return '';
    return (
      '<details class="mw-more end"><summary aria-label="更多操作">•••</summary><div>' +
      moreItems +
      '</div></details>'
    );
  }
  function action() {
    if (current.incoming)
      return (
        '<div class="mw-notice"><div class="mw-notice-body"><b>' +
        esc(current.owner) +
        ' 邀请你担任任务负责人</b></div><div class="mw-notice-actions">' +
        btn('declineIncoming', '退回', 'plain') +
        btn('acceptIncoming', '接手任务', 'primary') +
        '</div></div>'
      );
    if (!current.items.length) return '';
    if (current.owner || current.transfer) return '';

    if (current.done) {
      const space = resolveTaskSpace(current);
      if (space && !space.merged) {
        return (
          '<div class="mw-notice"><div class="mw-notice-body"><b>已验收 · 代码尚未合入 ' +
          esc(space.target) +
          '</b><p>' +
          esc(space.repo + ' · ' + space.branch + ' → ' + space.target) +
          '</p></div><div class="mw-notice-actions">' +
          btn('mergeMain', '去合并', 'primary') +
          '</div></div>'
        );
      }
      return (
        '<div class="mw-line mw-accepted">' +
        icon('check') +
        ' 我已验收' +
        (space?.merged ? '（已合入 ' + esc(space.target) + '）' : '') +
        '</div>'
      );
    }
    const blocked = current.items.findIndex(
      (w, k) => w.issue && (focusWork < 0 || k === focusWork),
    );
    if (blocked >= 0)
      return (
        '<div class="mw-notice"><div class="mw-notice-body"><b class="wait">' +
        esc(current.items[blocked].issue) +
        '</b></div><div class="mw-notice-actions">' +
        btn('monitor:' + blocked, '处理异常', 'primary') +
        '</div></div>'
      );
    if (current.items.some((w) => active(w) && w.question)) return '';
    const next =
      current.items[focusWork] && ready(current, current.items[focusWork])
        ? current.items[focusWork]
        : current.items.find((i) => ready(current, i));
    if (next)
      return (
        '<div class="mw-notice"><div class="mw-notice-body"><b>' +
        esc(next.title) +
        ' · ' +
        status(current, next) +
        '</b></div><div class="mw-notice-actions">' +
        btn(
          'assign:' + current.items.indexOf(next),
          next.hold ? '确认接续' : '指定处理人',
          'primary',
        ) +
        '</div></div>'
      );
    const mine = current.items.findIndex(
      (w, j) =>
        active(w) &&
        !w.offer &&
        (w.feedback || w.who === '我') &&
        (focusWork < 0 || focusWork === j),
    );
    if (mine >= 0) {
      const w = current.items[mine];
      return (
        '<div class="mw-notice"><div class="mw-notice-body"><b>' +
        esc(w.title + ' · ' + (w.feedback ? '修改意见' : '待我交付')) +
        '</b><p>' +
        esc(w.feedback || w.criteria || current.spec?.criteria || w.title) +
        '</p></div><div class="mw-notice-actions">' +
        btn(
          'deliver:' + mine,
          w.who === '我' ? (w.feedback ? '重新交付' : '提交成果') : '模拟重新交付',
          'primary',
        ) +
        '</div></div>'
      );
    }
    const runningItems = current.items
      .map((w, k) => ({ w, k }))
      .filter(({ w }) => active(w) && !w.offer);
    if (runningItems.length) {
      const first = runningItems[0];
      const localFirst = runningItems.find(({ w }) => isLocal(w));
      const actor = first.w.who || '成员';
      const title =
        runningItems.length === 1
          ? actor + ' 正在执行「' + first.w.title + '」'
          : runningItems.length + ' 项分工正在执行中';
      return (
        '<div class="mw-bubble mw-running-event"><div class="mw-content">' +
        esc(title) +
        (localFirst ? btn('inspect:' + localFirst.k, '查看会话', 'link') : '') +
        '</div></div>'
      );
    }
    return '';
  }

  function changeWorker(t, i, to, note) {
    (i.rounds ??= []).push({ by: i.who, note: '转交给' + to + ' · ' + note });
    if (i.localWorkId)
      document.dispatchEvent(
        new CustomEvent('lingee:work-updated', {
          detail: { task: { ...t, done: true }, work: { ...i }, revision: '' },
        }),
      );
    Object.assign(i, {
      who: to,
      started: false,
      assignedBy: account(),
      brief: note,
      question: '',
      chat: [],
      history: [],
      localWorkId: null,
    });
    startLocal(t, i);
    t.messages.push(['我', '「' + i.title + '」已转交给' + to, { event: true }]);
  }
  function workEditor(t, w, k) {
    if (!editable(t) || w.result) return '<p>' + esc(w.update || status(t, w)) + '</p>';
    const options = assigneeOptions(w.who, !!w.waiting);
    return (
      '<form class="mw-work-editor" data-index="' + k + '">' +
      '<input name="title" aria-label="分工名称" maxlength="64" required value="' + esc(w.title) + '">' +
      '<div class="shared-select-host"><select name="who" aria-label="处理人"' +
      (w.offer ? ' disabled' : '') + '>' + options + '</select></div>' +
      '<div class="mw-line">' + btn('tab:1', '取消', 'plain end') +
      '<button class="primary" type="submit">保存</button></div></form>' +
      (w.update ? '<p>' + esc(w.update) + '</p>' : '') +
      (w.sourceMessage != null ? btn('origin:' + w.sourceMessage, '查看分工来源', 'link') : '') +
      (w.supplements || [])
        .map(
          (n, j) =>
            '<div class="mw-note"><div class="mw-line"><b>补充要求</b><small class="' +
            (unresolved(n) ? 'wait' : 'ok') +
            '">' +
            esc(n.status) +
            '</small></div><p>' +
            esc(n.text) +
            '</p>' +
            (n.source != null ? btn('origin:' + n.source, '定位讨论', 'link') : '') +
            (active(w) && editable(t) && unresolved(n)
              ? isLocal(w)
                ? btn('applyNote:' + j, '补充到当前执行', 'plain')
                : btn('ack:' + j, '模拟已知悉', 'plain') + btn('take:' + j, '模拟带入会话', 'link')
              : '') +
            '</div>',
        )
        .join('') +
      (!editable(t) || w.waiting
        ? ''
        : w.issue
          ? btn('retry:' + index, '模拟恢复并重试', 'primary')
          : w.result
            ? btn('revise:' + index, '批注并退回', 'plain')
            : w.offer
              ? '<div class="mw-note">等待 ' +
                esc(w.offer.to) +
                ' 接手<p>' +
                esc(w.offer.note) +
                '</p>' +
                btn('receive:' + index, '模拟接手', 'primary') +
                btn('rejectOffer:' + index, '模拟退回') +
                btn('cancelOffer:' + index, '撤回') +
                '</div>'
              : '<div class="mw-line mw-tools mw-submit">' +
                (w.question
                  ? btn('answer:' + index, '回答', 'primary')
                  : btn(
                      'deliver:' + index,
                      w.who === '我' ? (w.feedback ? '重新交付' : '提交成果') : '模拟交付',
                      'primary',
                    )) +
                btn('updateProgress:' + index, w.who === '我' ? '更新进展' : '模拟进展') +
                btn('direct:' + index, '补充要求') +
                btn('handoff:' + index, '转交工作') +
                '</div>')
    );
  }

  const selectedAttachments = new WeakMap();
  const formAttachments = (form) =>
    selectedAttachments.get(form) || Array.from(form.elements.attachments?.files || []);
  function renderAttachmentSelection(form, files) {
    selectedAttachments.set(form, files);
    const list = form.querySelector('.mw-create-attachments');
    list.hidden = !files.length;
    list.innerHTML = files
      .map(
        (file, k) =>
          '<div class="mw-attachment-row">' +
          icon('file') +
          '<span title="' +
          esc(file.name) +
          '">' +
          esc(file.name) +
          '</span>' +
          btn('removeAttachment:' + k, '移除', 'link') +
          '</div>',
      )
      .join('');
  }
  const storeWorkAttachments = (files) =>
    saveTaskAttachments(
      files.map((file) => ({
        id: 'my-work-' + crypto.randomUUID(),
        file,
        name: file.name,
        size: file.size,
      })),
    );
  async function uploadAttachments(form) {
    const files = formAttachments(form);
    if (!files.length) return [];
    const submit = form.querySelector('[type=submit]');
    submit.disabled = true;
    try {
      return await storeWorkAttachments(files);
    } catch {
      form.querySelector('[role=alert]').textContent = '附件保存失败，请重试';
      return null;
    } finally {
      submit.disabled = false;
    }
  }
  async function previewAttachment(t, attachment) {
    const dialog = root.querySelector('dialog');
    try {
      const file = await readTaskAttachment(attachment);
      if (!file) {
        toast('当前浏览器中没有此附件', 'warning');
        return;
      }
      const isImage = /^image\/(png|jpeg|gif|webp)$/.test(file.type);
      if (!isImage && /\.(png|jpe?g|gif|webp)$/i.test(attachment.name)) {
        toast('此图片无法预览，可下载查看', 'warning');
        return;
      }
      const text = isImage ? null : await file.text();
      if (current !== t || !dialog.isConnected || dialog.open) return;
      if (!isImage) {
        preview({
          name: attachment.name,
          body: text,
          markdown: /\.md$/i.test(attachment.name),
          attachment: t.attachments.indexOf(attachment),
        });
        return;
      }
      preview({
        name: attachment.name,
        imageUrl: URL.createObjectURL(file),
        attachment: t.attachments.indexOf(attachment),
      });
    } catch {
      toast('附件预览失败，请重试', 'warning');
    }
  }
  function download(name, body) {
    return (
      '<a class="mw-file" download="' +
      esc(name) +
      '" href="data:text/plain;charset=utf-8,' +
      encodeURIComponent(body) +
      '">下载</a>'
    );
  }
  function specFile(t, spec, v) {
    return {
      name: t.title + '-需求文档-' + (v ? 'V' + v : '草稿') + '.md',
      body: '# ' + t.title + '\n\n' + spec.body + '\n\n## 验收标准\n' + (spec.criteria || t.goal),
    };
  }
  // 只引用已有正文。旧数据缺少动态序号时，按原交付记录匹配。
  function activityFiles(t) {
    const files = [];
    const used = new Set();
    function add(file, at, matches) {
      if (at == null) at = t.messages.findLastIndex((m, j) => !used.has(j) && matches(m));
      used.add(at);
      files.push({ ...file, at });
    }
    for (const spec of [t.spec, ...(t.versions || [])]) {
      if (spec?.version == null && !spec?.final) continue;
      const v = spec.version ?? 1;
      const title = v ? '需求文档 V' + v + ' 已确认' : '保存需求草稿';
      add(
        { ...specFile(t, spec, v), event: title, history: spec !== t.spec },
        spec.publishedAt,
        ([, msg, meta]) => meta?.event && msg === title,
      );
    }
    for (const w of t.items) {
      for (const r of [w, ...(w.rounds || []).slice().reverse()]) {
        const body = r === w ? w.result : r.original;
        if (!body) continue;
        const who = r === w ? w.who : r.by;
        const event = '已交付「' + w.title + '」';
        add(
          {
            name: r.filename || w.title + '.md',
            body,
            event: who + '　' + event,
            work: r === w ? t.items.indexOf(w) : undefined,
            history: r !== w,
          },
          r.deliveredAt,
          ([by, msg, meta]) => !meta?.time && by === who && msg.startsWith(event),
        );
      }
    }
    return files;
  }
  function activity(t) {
    return t.messages.map((m, j) => chatLine(t, m, j)).join('');
  }
  function clearFilePreview() {
    if (filePreview?.file.imageUrl) URL.revokeObjectURL(filePreview.file.imageUrl);
    filePreview = null;
  }
  function preview(file) {
    if (!file) return;
    const from = root.querySelector('.mw-thread')?.scrollTop;
    const trigger = document.activeElement?.dataset.do;
    clearFilePreview();
    filePreview = { task: current, file, trigger };
    render();
    if (from != null) {
      const thread = root.querySelector('.mw-thread');
      if (thread) thread.scrollTop = from;
    }
    root
      .querySelector('.mw-file-preview [data-do="closeFilePreview"]')
      ?.focus({ preventScroll: true });
  }
  function closeFilePreview() {
    const trigger = filePreview?.trigger;
    const from = root.querySelector('.mw-thread')?.scrollTop;
    clearFilePreview();
    render();
    if (from != null) {
      const thread = root.querySelector('.mw-thread');
      if (thread) thread.scrollTop = from;
    }
    if (trigger)
      Array.from(root.querySelectorAll('[data-do]'))
        .find((x) => x.dataset.do === trigger)
        ?.focus({ preventScroll: true });
  }
  function captureExcerpt() {
    if (!filePreview) return;
    const body = root.querySelector('.mw-file-preview .mw-preview');
    const selection = window.getSelection();
    if (!body || !selection) return;
    filePreview.excerpt = body.contains(selection.anchorNode) && body.contains(selection.focusNode)
      ? selection.toString().trim() : '';
    const button = root.querySelector('[data-do="annotate"]');
    if (button) button.textContent = filePreview.excerpt ? '批注选文' : '评论';
  }
  root.addEventListener('pointerup', captureExcerpt);
  root.addEventListener('keyup', captureExcerpt);
  root.addEventListener('mousedown', (event) => {
    if (event.target.closest('[data-do="annotate"]')) event.preventDefault();
  });
  function filePreviewPanel() {
    const { file } = filePreview;
    const sources = (file.sources || [])
      .map((j) => btn('origin:' + j, '讨论 #' + (j + 1), 'link'))
      .join('');
    const markdown = file.markdown ?? /\.md$/i.test(file.name);
    return (
      '<section class="mw-file-preview" aria-label="产物预览"><header><h2 title="' +
      esc(file.name) +
      '">' +
      esc(file.name) +
      '</h2>' +
      (file.attachment == null
        ? download(file.name, file.body)
        : btn('attachmentDownload:' + file.attachment, '下载', 'link')) +
      (!current.done ? btn('annotate', '评论', 'link') : '') +
      btn('closeFilePreview', '关闭', 'link') +
      '</header><div class="mw-file-preview-content">' +
      (file.imageUrl
        ? '<img class="mw-attachment-image" alt="' +
          esc(file.name) +
          '" src="' +
          esc(file.imageUrl) +
          '">'
        : '<div class="mw-preview' +
          (markdown ? ' mw-markdown' : '') +
          '">' +
          (markdown ? markdownHtml(file.body) : esc(file.body)) +
          '</div>') +
      (sources
        ? '<div class="mw-preview-sources"><small>来源讨论</small>' + sources + '</div>'
        : '') +
      '</div></section>'
    );
  }
  function specEntry(t, k) {
    const idx = Number(k);
    const x = idx === 0 ? t.spec : (t.versions || [])[idx - 1];
    if (!x) return null;
    const v = idx === 0 ? version(t) : x.version;
    return { ...specFile(t, x, v), sources: x.sources || [] };
  }
  function documentPreview(t) {
    if (!t.spec) return '';
    const rows = [
      {
        x: t.spec,
        v: version(t),
        key: 0,
        badge: t.spec.final ? 'V' + version(t) + ' 已定稿' : '草稿',
        meta: '需求文档',
        history: false,
      },
      ...(t.versions || []).map((x, idx) => ({
        x,
        v: x.version,
        key: idx + 1,
        badge: '历史版 V' + x.version,
        meta: '需求文档',
        history: true,
      })),
    ];
    return rows
      .map(({ x, v, key, badge, meta, history }) => {
        const file = specFile(t, x, v);
        return (
          '<div class="mw-delivery-row' +
          (history ? ' is-history' : '') +
          '"><div class="mw-delivery-main">' +
          btn(
            'spec:' + key,
            icon('file') +
              '<span class="mw-delivery-info"><span class="mw-delivery-title"><span>' +
              esc(file.name) +
              '</span><span class="mw-tag">' +
              esc(badge) +
              '</span></span></span>',
            'mw-delivery-trigger',
          ) +
          '<div class="mw-row-actions">' +
          btn('spec:' + key, '预览', 'link') +
          download(file.name, file.body) +
          '</div></div></div>'
        );
      })
      .join('');
  }
  function sampleResult(t, w) {
    const goal = w.criteria || t.goal;
    const kind = /测试|验证|用例/.test(w.title)
      ? '验证范围'
      : /开发|实现/.test(w.title)
        ? '实现说明'
        : '工作说明';
    return [
      '【模拟】' + w.title + ' · ' + w.who,
      kind +
        ' · 需求 V' +
        (w.version || version(t) || '草稿') +
        '\n' +
        (w.baseBody || t.spec?.body || t.goal).replace(/^## /gm, ''),
      ...(w.feedback ? ['修改依据 · ' + w.feedback] : []),
      '核对标准\n' + goal,
      ...inputs(t, w).map((x) => '关联成果 · ' + (x.filename || x.title)),
    ].join('\n\n');
  }
  const steps = ['需求分析', '方案设计', '开发实现', '测试验证'];
  const templates = [
    ['需求分析 → 开发 → 测试', [0, 2, 3]],
    ['开发 → 测试', [2, 3]],
    ['需求分析 → 设计 → 开发 → 测试', [0, 1, 2, 3]],
    ['自定义', []],
  ];
  function planDialog() {
    modal(
      '从模板添加',
      '<div class="mw-brief"><label>流程模板<select name="template">' +
        templates.map(([title], k) => '<option value="' + k + '">' + title + '</option>').join('') +
        '</select></label>' +
        steps
          .map(
            (title, k) =>
              '<div class="mw-plan"><input aria-label="启用' +
              title +
              '" type="checkbox" name="steps" value="' +
              k +
              '" ' +
              (templates[0][1].includes(k) ? 'checked' : '') +
              '><input maxlength="100" aria-label="工作内容 ' +
              (k + 1) +
              '" name="title' +
              k +
              '" value="' +
              title +
              '"><select aria-label="处理人 ' +
              (k + 1) +
              '" name="person' +
              k +
              '">' +
              assigneeOptions() +
              '</select></div>',
          )
          .join('') +
        '<p role="alert"></p></div>',
      '确认分工',
    );
    const form = root.querySelector('dialog form');
    const rows = [...form.querySelectorAll('.mw-plan')];
    function syncSteps(reset) {
      rows.forEach((row, k) => {
        const check = row.querySelector('[name=steps]');
        if (reset) check.checked = templates[Number(form.elements.template.value)][1].includes(k);
        form.elements['title' + k].disabled = form.elements['person' + k].disabled = !check.checked;
      });
    }
    form.addEventListener('change', (e) => syncSteps(e.target.name === 'template'));
    syncSteps(false);
  }
  function compose(t) {
    const previous = t.spec?.body || '';
    const base = previous || '## 目标\n' + t.goal;
    const candidates = t.messages.flatMap(([who, message, meta = {}], index) =>
      index < (t.spec?.through || 0) ||
      meta.event ||
      previous.includes(message) ||
      /^已交付「/.test(message)
        ? []
        : [{ who, message, index }],
    );
    const decisions = t.context.filter((line) => !base.includes(line));
    const notes = candidates.filter(({ message }) => !t.context.includes(message));
    const questions = notes.filter(({ message }) => /[？?]/.test(message));
    const statements = notes.filter((note) => !questions.includes(note));
    const markdown = (heading, lines) =>
      lines.length ? '\n\n## ' + heading + '\n' + lines.map((line) => '- ' + line).join('\n') : '';
    // 模拟 AI 指令的产出。讨论意见和待确认问题分别归类，定稿前由负责人校对。
    const body =
      base +
      markdown('已确认结论', decisions) +
      markdown(
        '讨论要点',
        statements.map(({ who, message }) => who + ' · ' + message),
      ) +
      markdown(
        '待确认问题',
        questions.map(({ message }) => message),
      ) +
      markdown(
        '参考资料',
        (t.materials || []).filter((line) => !base.includes(line)),
      );
    if (!documentDrafts.has(t))
      documentDrafts.set(t, { body, sources: candidates.map((x) => x.index), editing: false });
    render();
    root.querySelector('.mw-document-draft button')?.focus();
  }
  function draftDocument(t, draft) {
    const impacted = t.items.flatMap((w, k) =>
      w.waiting
        ? []
        : [
            '<label><input type="checkbox" name="impact" value="' +
              k +
              '">' +
              esc(w.title) +
              (w.result ? ' · 退回重交' : ' · 同步更新') +
              '</label>',
          ],
    );
    return (
      '<form class="mw-document-draft"><h3>需求草稿</h3>' +
      (draft.editing
        ? '<textarea name="text" aria-label="编辑 Markdown" required>' +
          esc(draft.body) +
          '</textarea>'
        : '<div class="mw-markdown">' +
          markdownHtml(draft.body) +
          '</div><input type="hidden" name="text" value="' +
          esc(draft.body) +
          '">') +
      draft.sources.map((j) => '<input type="hidden" name="source" value="' + j + '">').join('') +
      (impacted.length
        ? '<details><summary>同步到现有分工</summary>' + impacted.join('') + '</details>'
        : '') +
      '<p role="alert"></p><div class="mw-line">' +
      btn('cancelDocument', '关闭', 'link') +
      btn('editDocument', draft.editing ? '预览' : '编辑', 'link end') +
      '<button type="submit" class="primary">确认定稿</button></div></form>'
    );
  }
  function publish(t, data, get, form) {
    const criteria = t.spec?.criteria || t.criteria || '';
    const warn = (msg) => {
      form.querySelector('[role=alert]').textContent = msg;
      return false;
    };
    const old = t.spec,
      v = version(t);
    if (v && old.body === get('text')) return warn('需求内容和验收标准没有变化');
    if (v) (t.versions ??= []).unshift({ ...old, version: v });
    const sources = [
      ...new Set([...(old?.sources || []), ...data.getAll('source').map(Number)]),
    ].filter((j) => t.messages[j] && get('text').includes(t.messages[j][1]));
    t.requirement = true;
    t.spec = {
      body: get('text'),
      criteria,
      publishedAt: t.messages.length,
      version: v + 1,
      final: true,
      sources,
      through: t.messages.length,
    };
    const affected = new Set(data.getAll('impact').map((j) => t.items[j]));
    for (const w of t.items) {
      w.baseBody ??= old?.body || t.goal;
      w.extraCriteria ??= w.criteria === old?.criteria ? '' : w.criteria;
      if (affected.has(w) && w.result) {
        archive(w, '需求变更 · V' + (v + 1));
        w.feedback = '按需求 V' + (v + 1) + ' 重新核对并交付';
      }
    }
    invalidate(t, affected);
    for (const w of t.items) {
      if (!w.waiting && !affected.has(w)) {
        w.version ??= v;
        continue;
      }
      refreshBasis(t, w);
      if (!w.waiting) {
        const note = {
          text: '需求 V' + (v + 1) + '\n' + w.brief + '\n验收标准 · ' + w.criteria,
          status: isLocal(w) ? '已补充到执行' : w.who === '我' ? '本人已知悉' : '待成员确认',
        };
        (w.supplements ??= []).push(note);
        if (isLocal(w) && w.localWorkId)
          document.dispatchEvent(
            new CustomEvent('lingee:work-supplement', { detail: { task: t, work: w, note } }),
          );
      }
    }
    advance(t);
    t.messages.push(['我', '需求文档 V' + (v + 1) + ' 已确认', { event: true }]);
    tab = 3;
    return true;
  }
  function panel() {
    const t = current;
    const draft = editable(t) && documentDrafts.get(t);
    const canOrganize =
      editable(t) &&
      !draft &&
      (t.spec ||
        t.messages.some(
          ([, msg, meta]) =>
            msg.trim() && !meta?.event && !/^(已交付「|安排.+处理「|邀请了|验收通过$)/.test(msg),
        ));
    return (
      '<div class="mw-section-title mw-line"><b>动态</b>' +
      (canOrganize
        ? btn('compose', version(t) ? '整理需求变更' : '整理讨论为需求文档', 'link end')
        : '') +
      '</div>' +
      '<div class="mw-thread mw-room" role="log" aria-label="讨论消息">' +
      activity(t) +
      (draft ? draftDocument(t, draft) : '') +
      (editable(t)
        ? t.items
            .map((w, k) =>
              active(w) && w.question
                ? '<div class="mw-bubble mw-question">' +
                  face(w.who) +
                  '<div class="mw-content"><b>' +
                  esc(w.who) +
                  '</b>' +
                  replyForm(w, k) +
                  '</div></div>'
                : '',
            )
            .join('')
        : '') +
      toolbar(t) +
      action() +
      '</div>' +
      (editable(t) && state(t) === '待验收'
        ? '<div class="mw-notice mw-review-bar"><div class="mw-notice-body"><b>全部产物已提交，等我验收</b></div>' +
          btn('review', '开始验收', 'primary') + '</div>'
        : '') +
      (t.done ? '' : composer(t))
    );
  }
  function syncReview() {
    const dialog = root.querySelector('dialog');
    const remaining = dialog.querySelectorAll('input[type=checkbox]:not(:checked)').length;
    for (const button of dialog.querySelectorAll('[type=submit]')) button.disabled = remaining > 0;
  }
  function outputs(review = false) {
    return (
      (review
        ? '<b>验收标准</b><p>' +
          esc(current.spec?.criteria || current.criteria || current.goal) +
          '</p>'
        : '') +
      current.items
        .map((i, j) => {
          if (!i.result) return '';
          const fname = i.filename || i.title + '.md';
          const meta =
            (i.filename && i.filename !== i.title + '.md' ? esc(i.title) + ' · ' : '') +
            (i.version
              ? '需求 V' +
                i.version +
                (i.checkedVersion > i.version ? '（V' + i.checkedVersion + ' 无影响）' : '') +
                ' · '
              : '') +
            esc(i.who);
          const historyHtml = (i.rounds || [])
            .filter((r) => r.original)
            .map(
              (r, v) =>
                '<details class="mw-delivery-history"><summary>第 ' +
                (v + 1) +
                ' 版 · 已退回' +
                (r.version ? ' · 需求 V' + r.version : '') +
                '</summary><p>' +
                esc(r.original) +
                '</p><b>修改意见</b><p>' +
                esc(r.comment) +
                '</p></details>',
            )
            .join('');
          if (review) {
            return (
              '<div class="mw-note mw-delivery">' +
              '<div class="mw-line"><b>' +
              icon('file') +
              ' ' +
              esc(fname) +
              '</b>' +
              download(fname, i.result) +
              '</div><p>' +
              esc(i.result) +
              '</p>' +
              historyHtml +
              '<div class="mw-line"><label><input type="checkbox" required>已核对该成果</label>' +
              btn('revise:' + j, '批注并退回', 'link end') +
              '</div></div>'
            );
          }
          return (
            '<div class="mw-delivery-row"><div class="mw-delivery-main">' +
            btn(
              'output:' + j,
              icon('file') +
                '<span class="mw-delivery-info"><span class="mw-delivery-title"><span>' +
                esc(fname) +
                '</span></span></span>',
              'mw-delivery-trigger',
            ) +
            '<div class="mw-row-actions">' +
            btn('output:' + j, '预览', 'link') +
            download(fname, i.result) +
            (editable(current) ? btn('revise:' + j, '批注并退回', 'link') : '') +
            '</div></div>' +
            historyHtml +
            '</div>'
          );
        })
        .join('')
    );
  }
  function progress(t) {
    const i = t.items[index],
      canEdit = editable(t) && !i.waiting;
    const notes = (i.supplements || [])
      .map(
        (note, j) =>
          '<div class="mw-note"><small>' +
          esc(note.status) +
          '</small><p>' +
          esc(note.text) +
          '</p>' +
          (canEdit && !i.result && note.status === '待成员确认'
            ? btn('ack:' + j, '模拟已知悉', 'plain') + btn('take:' + j, '模拟带入会话', 'link')
            : '') +
          '</div>',
      )
      .join('');
    const s = status(t, i);
    return (
      '<div class="mw-line mw-parent">' +
      btn('tab:0', icon('back') + '<span>返回 ' + esc(t.title) + '</span>', 'mw-back-link') +
      '</div>' +
      '<div class="mw-line mw-detail-head"><h2>' +
      esc(i.title) +
      '</h2><span class="mw-badge ' +
      statusTone(s) +
      '">' +
      esc(s) +
      '</span></div>' +
      '<div class="mw-line mw-work-meta"><span>处理人：' +
      (i.who ? esc(workAssignee(i)) : '未指定') +
      '</span></div>' +
      '<div class="mw-note"><b>工作依据</b><p>' +
      esc(i.brief || t.goal) +
      '</p>' +
      (workItemBranch(t, i)
        ? '<small>代码分支 · ' +
          esc(workItemBranch(t, i)) +
          (i.mergedToTask ? '（已合回任务分支）' : '') +
          '</small>'
        : '') +
      (i.criteria ? '<b>验收标准</b><p>' + esc(i.criteria) + '</p>' : '') +
      '</div>' +
      (i.result ? '<div class="mw-note"><b>交付产物</b><p>' + esc(i.result) + '</p></div>' : '') +
      (notes ? '<b>需求补充</b>' + notes : '') +
      (!canEdit
        ? ''
        : i.result
          ? btn('revise:' + index, '退回修改', 'plain')
          : i.question
            ? replyForm(i, index)
            : '<div class="mw-line mw-tools">' +
              btn('tab:1', '前往讨论', 'plain') +
              btn('direct', '补充需求', 'primary') +
              btn(
                'deliver',
                i.who === '我' ? '完成工作' : '模拟成员交付',
                i.who === '我' ? 'primary' : 'link',
              ) +
              '</div>')
    );
  }
  function locate(id) {
    const task = tasks.find((t) => t.items.some((i) => i.localWorkId === id && isLocal(i)));
    if (!task) return;
    current = task;
    index = task.items.findIndex((i) => i.localWorkId === id);
    filter = group(current);
    detail = true;
    tab = 0;
    return task.items[index];
  }
  document.addEventListener('lingee:resume-work', ({ detail: { id, op } }) => {
    const work = locate(id);
    render();
    if (work && op === 'deliver' && !current.owner && !work.result && !work.question) {
      mode = 'deliver';
      complete(work);
    }
  });
  document.addEventListener('lingee:work-answer', ({ detail: { id, text } }) => {
    const work = locate(id);
    if (!work?.question || current.owner) return;
    current.messages.push(
      [work.who, work.question],
      ['我', text, { reply: { author: work.who, text: work.question }, time: stamp() }],
    );
    work.question = '';
    save();
  });
  document.addEventListener('lingee:apply-work-notes', ({ detail: { id, op } }) => {
    const work = locate(id);
    if (!work || !isLocal(work) || current.owner || work.result) return;
    for (const note of work.supplements || [])
      if (note.status === (op === 'queue' ? '已排队' : '暂不执行')) note.status = '已补充到执行';
    document.dispatchEvent(
      new CustomEvent('lingee:work-supplement', { detail: { task: current, work } }),
    );
    save();
  });
  document.addEventListener('lingee:work-merged', ({ detail: { title, target, branch } }) => {
    const task = tasks.find((t) => t.title === title && resolveTaskSpace(t)?.branch === branch);
    if (!task) return;
    task.branchMerged = true;
    task.messages.push([
      '我',
      '已将任务分支 ' + branch + ' 合入目标分支 ' + target,
      { event: true },
    ]);
    current = task;
    filter = group(task);
    detail = true;
    tab = 0;
    save();
  });
  document.addEventListener('lingee:my-work-open', ({ detail: payload }) => {
    if (!payload) return;
    tasks = readTasks();
    const hit =
      tasks.find((t) => (payload.code && t.code === payload.code) || t.title === payload.title) ||
      current;
    if (hit) {
      current = hit;
      if (current.unread) {
        current.unread = false;
        try {
          localStorage.setItem(key, JSON.stringify(tasks));
        } catch {}
      }
      filter = group(current);
      tab = 1;
      detail = true;
      clearFilePreview();
      if (typeof payload.msgIndex === 'number') jumpMessage = payload.msgIndex;
      render();
    }
  });
  window.addEventListener('storage', (e) => {
    if (e.key?.startsWith('lingee-inbox-v1:')) {
      inboxReload();
      render();
      return;
    }
    if (e.key !== key) return;
    const prevTitle = current?.title;
    const prevCode = current?.code;
    tasks = readTasks();
    current =
      tasks.find((t) => (prevCode && t.code === prevCode) || t.title === prevTitle) ||
      initial(tasks);
    render();
  });
  function allMentions() {
    const fromInbox = inboxMyWorkMentions();
    const fromTasks = tasks
      .map((t, ti) => {
        if (!t.unread || t.external) return null;
        const msgIdx = t.messages.findLastIndex(([, msg]) => /@我|@所有成员/.test(msg));
        if (msgIdx < 0) return null;
        const [who, msg] = t.messages[msgIdx];
        return {
          id: 'task-unread-' + ti,
          actor_id: who,
          title: t.title,
          body: msg,
          read: false,
          my_work: { title: t.title, code: t.code || '', msgIndex: msgIdx },
        };
      })
      .filter(Boolean);
    return [...fromInbox, ...fromTasks];
  }
  function mentionCenter() {
    const list = allMentions();
    const unread = list.filter((x) => !x.read).length;
    return (
      '<div class="mw-mention-center">' +
      '<button type="button" data-do="toggleMentions" class="mw-mention-btn' +
      (unread ? ' has-unread' : '') +
      (showMentions ? ' is-open' : '') +
      '" aria-expanded="' +
      showMentions +
      '"><span>@ 提到我</span>' +
      '<span class="mw-mention-badge' +
      (unread ? ' is-alert' : '') +
      '">' +
      (unread > 99 ? '99+' : unread) +
      '</span>' +
      '</button>' +
      (showMentions
        ? '<div class="mw-mention-popover" role="dialog" aria-label="提到我的消息">' +
          '<div class="mw-mention-pop-head"><b>@ 提到我（' +
          unread +
          ' 条未读）</b>' +
          (unread ? btn('readAllMentions', '全部已读', 'link') : '') +
          '</div>' +
          (list.length
            ? '<div class="mw-mention-pop-list">' +
              list
                .map(
                  (item) =>
                    '<button type="button" class="mw-mention-item' +
                    (item.read ? '' : ' unread') +
                    '" data-do="openMention:' +
                    esc(item.id) +
                    '">' +
                    '<span class="mw-mention-item-head">' +
                    (item.read ? '' : '<i class="mw-unread-dot"></i>') +
                    '<strong>' +
                    esc(item.actor_id || '同事') +
                    '</strong><small>' +
                    esc(item.title) +
                    '</small></span>' +
                    '<span class="mw-mention-item-body">' +
                    esc(item.body) +
                    '</span></button>',
                )
                .join('') +
              '</div>'
            : '<div class="mw-mention-empty">暂无 @ 提到你的消息</div>') +
          '</div>'
        : '') +
      '</div>'
    );
  }
  function replyForm(i, workIndex) {
    return (
      '<form class="mw-chat mw-session" data-work="' +
      workIndex +
      '"><b>' +
      esc(i.question) +
      '</b><textarea name="text" aria-label="回答问题" required rows="2" placeholder="输入回答">' +
      esc(drafts.get(i)?.text || '') +
      '</textarea><button class="primary" type="submit" ' +
      (drafts.get(i)?.text?.trim() ? '' : 'disabled') +
      '>发送回答</button></form>'
    );
  }
  function requestRevision(t, i, text) {
    (i.rounds ??= []).push({
      by: i.who,
      note: i.result + ' · 修改意见 · ' + text,
      original: i.result,
      version: i.version,
      filename: i.filename,
      deliveredAt: i.deliveredAt,
      comment: text,
    });
    i.feedback = text;
    i.chat ??= [];
    i.chat.push([i.who, '上次交付 · ' + i.result], ['我', '修改意见 · ' + text]);
    i.result = '';
    invalidate(t, new Set([i]));
    t.messages.push(['我', '退回「' + i.title + '」给' + i.who + '，' + text]);
  }
  function syncWorkSessions(task, revised, note) {
    for (const work of task.items)
      if (work.localWorkId && isLocal(work))
        document.dispatchEvent(
          new CustomEvent('lingee:work-updated', {
            detail: {
              task,
              work,
              revision: work === revised ? note : '',
            },
          }),
        );
  }
  function openExecutionSession(task, work) {
    if (!work || !isLocal(work) || work.waiting || task.owner || task.transfer) return;
    work.localWorkId ??= Date.now().toString(36) + Math.random().toString(36).slice(2);
    const space = resolveTaskSpace(task);
    const branch = workItemBranch(task, work);
    clearFilePreview();
    quickPanel = '';
    save();
    document.dispatchEvent(
      new CustomEvent('lingee:open-work-session', { detail: { task, work, space, branch } }),
    );
  }
  function closeDrawer() {
    quickPanel = '';
    clearFilePreview();
    render();
    root
      .querySelector('[data-do="quick:' + tasks.indexOf(current) + '"]')
      ?.focus({ preventScroll: true });
  }
  function taskDrawer(t) {
    const title = quickPanel === 'products' ? '交付产物' : '工作进展';
    let body = '';
    if (quickPanel === 'products') body = productsSection(t);
    else {
      body =
        (t.transfer ? '<p>等待 ' + esc(t.transfer.to) + ' 接手任务</p>' : '') +
        t.items
          .map((work) => {
            const note = work.offer
              ? '等待 ' + work.offer.to + ' 接手'
              : work.issue || work.question || work.feedback || work.update || work.filename;
            return (
              '<div class="mw-note"><div class="mw-line"><b>' +
              esc(work.title) +
              '</b><small class="end">' +
              esc(status(t, work)) +
              '</small></div><div class="mw-work-meta">' +
              esc(work.who ? workAssignee(work) : '待指定') +
              '</div>' +
              (note ? '<p>' + esc(note) + '</p>' : '') +
              '</div>'
            );
          })
          .join('');
    }
    return (
      '<div class="mw-drawer-backdrop" data-do="closeDrawer"></div><section class="mw-drawer mw-quick-panel" role="dialog" aria-label="' +
      title +
      '"><header class="mw-drawer-head"><h2>' +
      title +
      '</h2>' +
      btn('closeDrawer', '关闭', 'mw-drawer-close') +
      '</header><div class="mw-drawer-body"><b>' +
      esc(t.title) +
      '</b>' +
      body +
      '</div></section>'
    );
  }
  function render() {
    if (tab === 6 && !current?.items[index]) tab = 0;
    if (detail || !current) quickPanel = '';
    if (filePreview && filePreview.task !== current) clearFilePreview();

    const t = current;
    const previous = root.querySelector('.mw-board');
    if (previous?.classList.contains('mw-list'))
      listScroll = { left: previous.scrollLeft, top: previous.scrollTop };
    else if (previous && previous.children.length === taskGroups.length)
      boardScroll = {
        left: previous.scrollLeft,
        tops: [...previous.querySelectorAll('.tk-board-col-body')].map((el) => el.scrollTop),
      };
    const spaces = myWorkSpaces();
    const header =
      '<header><div class="mw-heading"><h1>我的工作</h1><div class="tk-layout-toggle end" role="group" aria-label="任务展示方式">' +
      [
        ['board', '看板', boardIcon],
        ['list', '列表', listIcon],
      ]
        .map(
          ([key, label, img]) =>
            '<button type="button" class="tk-layout-btn" data-do="layout:' +
            key +
            '" aria-pressed="' +
            (key === layout) +
            '"><img src="' +
            img +
            '" alt="" width="16" height="16">' +
            label +
            '</button>',
        )
        .join('') +
      '</div></div>' +
      '<div class="shared-select-host mw-relation"><select aria-label="参与关系" name="relation"><option value="">全部关联</option><option value="created" ' +
      (relation === 'created' ? 'selected' : '') +
      '>我发起的</option><option value="joined" ' +
      (relation === 'joined' ? 'selected' : '') +
      '>我参与的</option></select></div>' +
      '<div class="shared-select-host"><select aria-label="筛选空间" name="scope"><option value="">全部空间</option><option value="none" ' +
      (scope === 'none' ? 'selected' : '') +
      '>未关联仓库</option>' +
      spaces
        .map(
          (s) =>
            '<option value="' +
            esc(s.key) +
            '" ' +
            (s.key === scope ? 'selected' : '') +
            '>' +
            esc(s.name) +
            '</option>',
        )
        .join('') +
      '</select></div>' +
      '<div class="mw-search"><input type="search" aria-label="搜索任务" placeholder="搜索任务或编号" value="' +
      esc(query) +
      '">' +
      icon('search') +
      '</div>' +
      '<div class="mw-header-actions">' +
      mentionCenter() +
      btn('create', icon('plus') + '新建任务', 'primary') +
      '</div>' +
      '</header>';
    const opened = detail && t;
    root.innerHTML =
      '<div class="mw-shell ' +
      (opened ? 'mw-full show-detail' : '') +
      '">' +
      (opened
        ? '<div class="mw-crumb">' +
          '<button type="button" class="mw-root-back" data-do="back" aria-label="' +
          (layout === 'list' ? '返回列表' : '返回看板') +
          '">' +
          icon('chevron') +
          '我的工作</button>' +
          (t.code ? '<small>' + esc(t.code) + '</small>' : '') +
          '<div class="mw-header-actions end">' +
          mentionCenter() +
          '</div></div>' +
          '<div class="mw-columns with-rail' +
          (filePreview ? ' has-file-preview' : '') +
          '"><article>' +
          (tab === 4
              ? progress(t)
              : '<div class="mw-line mw-detail-head"><h2>' +
                (editable(t) ? btn('editTitle', esc(t.title), 'mw-inline') : esc(t.title)) +
                '</h2>' +
                headMore(t) +
                '</div>' +
                taskMeta(t) +
                panel()) +
          '</article>' +
          (filePreview ? filePreviewPanel() : rail(t)) +
          '</div>'
        : header +
          '<div class="mw-board' +
          (layout === 'list' ? ' mw-list' : '') +
          '">' +
          board(spaces) +
          '</div>') +
      (!opened && filePreview
        ? '<div class="mw-file-preview-overlay">' + filePreviewPanel() + '</div>'
        : quickPanel
          ? taskDrawer(t)
          : '') +
      '</div><dialog role="dialog" aria-label="工作操作"></dialog>';
    initSelectDropdowns(root.querySelectorAll('select'));
    if (quickPanel && !filePreview) {
      for (const el of root.querySelectorAll('.mw-shell > :not(.mw-drawer,.mw-drawer-backdrop)'))
        el.inert = true;
    }
    const surface = root.querySelector('.mw-board');
    if (surface) {
      surface.scrollLeft = layout === 'list' ? listScroll.left : boardScroll.left;
      if (layout === 'list') surface.scrollTop = listScroll.top;
      surface.querySelectorAll('.tk-board-col-body').forEach((el, k) => {
        el.scrollTop = boardScroll.tops[k] || 0;
      });
    }
    const thread = root.querySelector('.mw-thread');
    if (thread) {
      const target =
        jumpMessage != null && thread.querySelector('[data-message="' + jumpMessage + '"]');
      if (target) {
        target.classList.add('mw-origin');
        thread.scrollTop +=
          target.getBoundingClientRect().top - thread.getBoundingClientRect().top - 12;
      } else thread.scrollTop = thread.scrollHeight;
      jumpMessage = null;
    }
  }
  function save() {
    try {
      localStorage.setItem(key, JSON.stringify(tasks));
    } catch {
      alert('本次变更仅在当前页面保留');
    }
    filter = group(current);

    focusWork = -1;
    render();
  }
  function modal(title, body, label, withAttachments = false) {
    const el = root.querySelector('dialog');
    el.innerHTML =
      '<form><header><h2>' +
      title +
      '</h2>' +
      (body.includes('class="mw-create"')
        ? '<button type="button" class="end" data-do="close" aria-label="关闭">' +
          icon('close') +
          '</button>'
        : btn('close', icon('close') + '<span>关闭</span>', 'end')) +
      '</header>' +
      body +
      (withAttachments
        ? '<input hidden type="file" aria-label="添加附件" name="attachments" multiple>' +
          '<div class="mw-create-attachments" aria-label="已选附件" aria-live="polite" hidden></div>'
        : '') +
      '<footer>' +
      (withAttachments
        ? '<button type="button" class="mw-attachment-icon mw-add-attachment" data-do="chooseAttachments" title="添加附件" aria-label="添加附件">' + icon('paperclip') + '</button>'
        : '') +
      btn('close', '取消', 'plain') +
      '<button type="submit" class="primary">' +
      label +
      '</button></footer></form>';
    if (!el.open) el.showModal();
    el.scrollTop = 0;
    el.querySelector('input[name=name],textarea[name=text]')?.focus({ preventScroll: true });
    initSelectDropdowns(el.querySelectorAll('select:not(.mw-brief select)'));
  }
  const field = (title, value = '') =>
    '<label>' +
    title +
    '<textarea required maxlength="1200" name="text">' +
    esc(value) +
    '</textarea></label>';
  const choose = (choices, title) =>
    '<fieldset><legend>' +
    title +
    '</legend>' +
    choices
      .map(
        (a, i) =>
          '<label><input type="radio" name="who" value="' +
          a +
          '" ' +
          (!i ? 'checked' : '') +
          '>' +
          a +
          '</label>',
      )
      .join('') +
    '</fieldset>';
  const workInput = (value = '') =>
    '<label class="mw-field-block">工作内容<input name="work" required maxlength="100" value="' +
    esc(value) +
    '"></label>';
  const choice = (value, label, checked = false) =>
    '<label><input type="radio" name="next" value="' +
    value +
    '" ' +
    (checked ? 'checked' : '') +
    '>' +
    esc(label) +
    '</label>';
  function complete(work) {
    if (work.waiting || work.issue || work.question || work.result || !editable(current)) return;
    const previous = work.rounds?.at(-1);
    const unconfirmed = (work.supplements || []).filter(
      (n) => unresolved(n) && /^需求 V\d+/.test(n.text),
    );
    const revised =
      previous &&
      (previous.version !== work.version || work.feedback === '上游成果已变化，请重新核对');
    const next = current.items.filter((x) => x.waiting && inputs(current, x).includes(work));
    const later = current.items.some((x) => stage(x) > stage(work) && !x.waiting);
    const others = current.items.filter(
      (x) =>
        x !== work &&
        !x.result &&
        stage(x) === stage(work) &&
        (!next.length || next.some((n) => inputs(current, n).includes(x))),
    );
    const plan = next
      .map((x) => x.title + ' · ' + (x.hold ? '待负责人安排' : x.who || '待负责人指定'))
      .join('、');
    modal(
      work.feedback ? '重新交付' : '提交成果',
      '<b>' +
        esc(work.title) +
        '</b>' +
        (work.feedback
          ? '<div class="mw-note"><b>修改意见</b><p>' + esc(work.feedback) + '</p></div>'
          : '') +
        (work.supplements || [])
          .filter(unresolved)
          .map(
            (n) => '<p class="wait">补充尚未处理 · ' + esc(n.status) + ' · ' + esc(n.text) + '</p>',
          )
          .join('') +
        (unconfirmed.length
          ? '<label><input type="checkbox" required name="ackVersion"> 已按最新需求核对本次交付</label>'
          : '') +
        (previous
          ? '<details><summary>对照上一版成果</summary><p class="mw-note">' +
            esc(previous.original) +
            '</p></details><p role="alert" class="wait"></p>'
          : '') +
        '<input type="hidden" name="filename" value="' +
        esc(work.rounds?.at(-1)?.filename || work.title + '.md') +
        '">' +
        '<label>成果说明或链接<textarea required name="text" placeholder="简述已完成的工作，或粘贴成果链接">' +
        esc(
          (revised ? '' : work.update || previous?.original) ||
            (work.who !== '我' && !work.feedback ? sampleResult(current, work) : ''),
        ) +
        '</textarea></label><details><summary>导入已有文本成果</summary>' +
        '<input aria-label="导入已有文本成果" type="file" name="artifact" accept=".md,.txt,.csv,.json"><small role="status"></small></details>' +
        (others.length
          ? '<p>等待同一步的工作交付 · ' + esc(others.map((x) => x.title).join('、')) + '</p>'
          : '') +
        (later
          ? '<p>后续工作已启动，保留现有分工。</p>'
          : '<p data-handoff="' +
            esc(plan ? '按安排交接 · ' + plan : '全部交付后由负责人验收') +
            '">' +
            esc(plan ? '按安排交接 · ' + plan : '全部交付后由负责人验收') +
            '</p>' +
            '<details><summary>调整交接</summary><fieldset aria-label="调整交接">' +
            (plan
              ? choice('auto', '按安排交接 · ' + plan, true)
              : choice('review', others.length ? '全部交付后验收' : '提交负责人验收', true)) +
            next
              .map((x) =>
                choice('pick-' + current.items.indexOf(x), '指定「' + x.title + '」的处理人'),
              )
              .join('') +
            choice('new', plan ? '在预设步骤前插入工作' : '新增下一步并指定处理人') +
            (plan ? choice('hold', '交回负责人安排') : '') +
            '</fieldset><fieldset hidden disabled data-pick><div data-new>' +
            workInput() +
            '</div>' +
            picker('who', '下一步处理人') +
            '</fieldset></details>'),
      '确认交付',
    );
  }
  function startLocal(task, work) {
    if (!isLocal(work) || !active(work)) return;
    work.localWorkId ??= Date.now().toString(36) + Math.random().toString(36).slice(2);
    document.dispatchEvent(new CustomEvent('lingee:work-supplement', { detail: { task, work } }));
  }
  function advance(t) {
    for (const work of t.items) {
      if (!ready(t, work) || !work.who || work.hold) continue;
      work.waiting = false;
      refreshBasis(t, work);
      if (work.localWorkId && isLocal(work) && work.feedback)
        (work.supplements ??= []).push({ text: work.brief, status: '已补充到执行' });
      t.messages.push(['我', '「' + work.title + '」已交给' + work.who, { event: true }]);
      startLocal(t, work);
    }
  }
  function arrange() {
    modal(
      '新增分工',
      '<b>' + esc(current.title) + '</b>' + picker('who', '交给谁处理', '我', true),
      '确认分配',
    );
  }
  function inviteFields(members = []) {
    return (
      '<fieldset class="mw-checks"><legend>邀请成员</legend><div class="mw-check-row">' +
      workMembers
        .concat(agents)
        .map(
          (a) =>
            '<label><input type="checkbox" name="invite" value="' +
            a +
            '" ' +
            (members.includes(a) ? 'checked' : '') +
            '>' +
            a +
            '</label>',
        )
        .join('') +
      '</div></fieldset>'
    );
  }
  root.addEventListener('change', async (event) => {
    if (event.target.name === 'taskAttachments') {
      const input = event.target,
        task = current;
      const files = Array.from(input.files || []);
      if (!files.length || !editable(task)) return;
      input.disabled = true;
      try {
        const saved = await storeWorkAttachments(files);
        if (!tasks.includes(task) || !editable(task)) return;
        (task.attachments ??= []).push(...saved);
        save();
        toast('已添加附件', 'success');
      } catch {
        toast('附件保存失败，请重试', 'warning');
      } finally {
        input.disabled = false;
        input.value = '';
      }
      return;
    }
    if (
      event.target.name === 'attachments' &&
      event.target.form?.querySelector('.mw-create-attachments')
    ) {
      const input = event.target;
      const files = selectedAttachments.get(input.form) || [];
      const additions = Array.from(input.files || []);
      renderAttachmentSelection(input.form, [
        ...files,
        ...additions.filter(
          (file) =>
            !files.some(
              (existing) =>
                existing.name === file.name &&
                existing.size === file.size &&
                existing.lastModified === file.lastModified,
            ),
        ),
      ]);
      input.value = '';
      return;
    }
    if (event.target.closest('dialog') && mode === 'review') {
      syncReview();
      return;
    }
    if (['scope', 'relation'].includes(event.target.name)) {
      if (event.target.name === 'scope') scope = event.target.value;
      else relation = event.target.value;
      const rows = entries();
      const previous = current;
      current = rows.find((x) => x.t === previous)?.t || firstEntry(rows)?.t;
      if (current !== previous) tab = current && state(current) === '待验收' ? 3 : 1;
      detail = false;
      focusWork = -1;
      render();
      return;
    }
    if (event.target.name === 'next') {
      const { form, value } = event.target;
      const box = form.querySelector('[data-pick]');
      const label = event.target.closest('label').textContent.trim();
      if (!box) return;
      const handoff = form.querySelector('[data-handoff]');
      handoff.textContent = ['auto', 'review'].includes(value) ? handoff.dataset.handoff : label;
      box.hidden = box.disabled = !(value === 'new' || value.startsWith('pick-'));
      box.querySelector('[data-new]').hidden = box.querySelector('[name=work]').disabled =
        value !== 'new';
      return;
    }
    if (event.target.name !== 'affected') return;
    const form = event.target.form;
    const options = form.querySelector('[data-local-delivery]');
    if (options)
      options.hidden = !new FormData(form)
        .getAll('affected')
        .some((j) => isLocal(current.items[j]));
  });
  root.addEventListener('click', (e) => {
    if (showMentions && !e.target.closest('.mw-mention-center')) {
      showMentions = false;
      render();
    }
    if (!e.target.closest('.mw-more')) root.querySelector('.mw-more')?.removeAttribute('open');
    const pop = root.querySelector('.mw-mentions');
    if (e.target.closest('[data-do="mentions"]')) {
      for (const b of pop.children) b.hidden = false;
      pop.hidden = !pop.hidden;
      pop.closest('form').elements.text.focus();
      return;
    }
    if (pop && !e.target.closest('.mw-discussion')) {
      pop.hidden = true;
      root.querySelector('.mw-reference-list').hidden = true;
    }
    const targetButton = e.target.closest('[data-target]');
    if (targetButton) {
      const form = targetButton.closest('.mw-chat');
      const target = targetButton.dataset.target;
      const ta = form.elements.text;
      const cursor = ta.selectionStart;
      const before = ta.value.slice(0, cursor).replace(/[@＠][^\s@＠]*$/, '');
      drafts.set(current, {
        ...drafts.get(current),
        target,
        text: before + ta.value.slice(cursor),
      });
      form.outerHTML = composer(current);
      root.querySelector('.mw-discussion textarea')?.focus();
      return;
    }
    const button =
      e.target.closest('[data-do]') ||
      e.target.closest('.mw-task-table tbody tr')?.querySelector('.mw-row-open');
    if (!button) return;
    let [op, k, j] = button.dataset.do.split(':');
    if (op === 'layout') {
      layout = k;
      try {
        localStorage.setItem(layoutKey, layout);
      } catch {}
      render();
      root.querySelector('[data-do="layout:' + layout + '"]').focus({ preventScroll: true });
      return;
    }
    root.querySelector('.mw-more')?.removeAttribute('open');
    if (op === 'rail') {
      showRail = !showRail;
      render();
      return;
    }
    if (op === 'origin') {
      clearFilePreview();
      quickPanel = '';
      root.querySelector('dialog')?.close();
      jumpMessage = Number(k);
      detail = true;
      tab = 1;
      render();
      return;
    }
    if (op === 'applyNote') {
      const work = current.items[index],
        note = work.supplements[k];
      if (!isLocal(work) || !editable(current) || !active(work) || !unresolved(note)) return;
      note.status = '已补充到执行';
      document.dispatchEvent(
        new CustomEvent('lingee:work-supplement', { detail: { task: current, work, note } }),
      );
      save();
      return;
    }
    if (op === 'ack' || op === 'take') {
      const work = current.items[index],
        note = work.supplements[k];
      note.status = op === 'ack' ? '成员已知悉' : '成员已带入会话';
      current.messages.push([
        work.who,
        '模拟反馈 · ' + note.status + '「' + work.title + '」',
        { event: true },
      ]);
      save();
      return;
    }
    if (op === 'attachmentPreview' || op === 'attachmentDownload') {
      const file = current.attachments?.[Number(k)];
      if (file)
        return op === 'attachmentPreview'
          ? previewAttachment(current, file)
          : downloadTaskAttachment(file);
      return;
    }
    if (op === 'chooseAttachments') return button.form.elements.attachments.click();
    if (op === 'removeAttachment') {
      const form = button.form;
      renderAttachmentSelection(
        form,
        formAttachments(form).filter((_, j) => j !== Number(k)),
      );
      (
        form.querySelector('.mw-create-attachments button') ||
        form.querySelector('[data-do="chooseAttachments"]')
      )?.focus();
      return;
    }
    if (op === 'annotate' && filePreview && !current.done) {
      const { file, excerpt } = filePreview;
      const draft = drafts.get(current) || {};
      const reference = {
        title: file.name,
        excerpt: excerpt || '全文',
        work: file.work,
        round: current.items[file.work]?.rounds?.length || 0,
      };
      drafts.set(current, { ...draft, reference });
      detail = true;
      quickPanel = '';
      tab = 1;
      if (!button.closest('.mw-columns') || getComputedStyle(button.closest('.mw-file-preview')).position === 'fixed')
        clearFilePreview();
      render();
      root.querySelector('.mw-discussion textarea')?.focus();
      return;
    }
    if (op === 'requestRevision') {
      const { reference, text } = drafts.get(current) || {};
      const work = current.items[reference?.work];
      if (!work?.result || !isLocal(work) || !editable(current) ||
          (work.rounds?.length || 0) !== reference.round)
        return toast('产物已更新，请重新选择');
      if (!text?.trim()) return toast('请填写修改意见');
      const note = reference.title + '「' + reference.excerpt + '」' + text.trim();
      requestRevision(current, work, note);
      drafts.delete(current);
      syncWorkSessions(current, work, note);
      openExecutionSession(current, work);
      return;
    }
    if (op === 'closeFilePreview') return closeFilePreview();
    if (op === 'spec') return preview(specEntry(current, k));
    if (op === 'output') {
      const w = current.items[Number(k)];
      return preview({ name: w.filename || w.title + '.md', body: w.result, work: Number(k) });
    }
    if (op === 'preview') return preview(activityFiles(current)[Number(k)]);
    if (op === 'close') {
      root.querySelector('dialog').close();
      return;
    }
    if (op === 'collapse') {
      const col = button.closest('.tk-board-col');
      const closed = col.classList.toggle('is-collapsed');
      const label = col.getAttribute('aria-label');
      if (closed) collapsedColumns.add(label);
      else collapsedColumns.delete(label);
      col.querySelector('.tk-board-col-body').classList.toggle('collapsed', closed);
      button.setAttribute('aria-expanded', String(!closed));
      button.setAttribute(
        'aria-label',
        (closed ? '展开' : '折叠') + col.getAttribute('aria-label'),
      );
      return;
    }
    if (op === 'back') {
      detail = false;
      clearFilePreview();
      render();
      root
        .querySelector('[data-do="open:' + tasks.indexOf(current) + '"]')
        ?.focus({ preventScroll: true });
      return;
    }
    if (op === 'clearFilters') {
      query = scope = relation = '';
      current = firstEntry(entries())?.t;
      detail = false;
      focusWork = -1;
      tab = current && state(current) === '待验收' ? 3 : 1;
      render();
      return;
    }
    if (op === 'filter') {
      if (filter === k) {
        if (detail) {
          detail = false;
          render();
        }
        return;
      }
      filter = k;
      current = entries().find((r) => r.category === filter)?.t;
      focusWork = -1;
      detail = false;
      tab = current && state(current) === '待验收' ? 3 : 1;
      render();
      root.querySelector('.mw-status [aria-pressed="true"]')?.focus({ preventScroll: true });
      return;
    }
    if (op === 'toggleMentions') {
      showMentions = !showMentions;
      render();
      return;
    }
    if (op === 'readAllMentions') {
      inboxMarkMyWorkMentionRead();
      for (const item of tasks) if (item.unread) item.unread = false;
      try {
        localStorage.setItem(key, JSON.stringify(tasks));
      } catch {}
      render();
      return;
    }
    if (op === 'openMention') {
      const item = allMentions().find((x) => x.id === k);
      showMentions = false;
      if (item) {
        if (!item.id.startsWith('task-unread-')) inboxMarkMyWorkMentionRead(item.id);
        if (item.my_work) {
          document.dispatchEvent(new CustomEvent('lingee:my-work-open', { detail: item.my_work }));
          return;
        }
      }
      render();
      return;
    }
    if (op === 'closeDrawer') return closeDrawer();
    if (op === 'quick') {
      current = tasks[k];
      if (!current) return;
      const next = shortcut(current);
      op = next.op;
      index = next.work ? current.items.indexOf(next.work) : 0;
      if (op !== 'open') k = next.work ? String(index) : undefined;
      focusWork = -1;
      clearFilePreview();
      if (['products', 'monitor'].includes(op)) {
        quickPanel = op;
        render();
        root.querySelector('.mw-quick-panel .mw-drawer-close')?.focus({ preventScroll: true });
        return;
      }
    }
    if (op === 'open') {
      clearFilePreview();
      current = tasks[k];
      if (current?.unread) {
        current.unread = false;
        try {
          localStorage.setItem(key, JSON.stringify(tasks));
        } catch {}
      }
      filter = group(current);
      focusWork = -1;
      detail = true;
      tab = state(current) === '待验收' ? 3 : 1;
      render();
      root.querySelector('[data-do=back]')?.focus({ preventScroll: true });
      return;
    }
    if (op === 'tab') {
      tab = Number(k);
      render();
      return;
    }
    mode = op;
    if (k !== undefined) index = Number(k);
    const t = current,
      i = t?.items[index];

    if (op === 'start')
      return modal(
        '开始工作',
        '<b>' +
          esc(i.title) +
          '</b><p>' +
          esc(i.brief || t.goal) +
          '</p>' +
          picker('who', '处理方式', '我', false, true),
        '开始工作',
      );
    if (op === 'compose' && editable(t)) return compose(t);
    if (op === 'editDocument' || op === 'cancelDocument') {
      const draft = documentDrafts.get(t);
      if (!draft) return;
      if (op === 'cancelDocument') documentDrafts.delete(t);
      else draft.editing = !draft.editing;
      render();
      root.querySelector('.mw-document-draft textarea')?.focus();
      return;
    }
    if (op === 'acceptIncoming' || op === 'declineIncoming') {
      delete t.incoming;
      if (op === 'acceptIncoming') {
        delete t.owner;
        if (!detail) toast('已接手「' + t.title + '」', 'success');
      }
      t.messages.push([
        '我',
        op === 'acceptIncoming' ? '接手任务，保留已有分工' : '退回负责人邀请',
        { event: true },
      ]);
      save();
      return;
    }
    if (op === 'retry') {
      (i.rounds ??= []).push({ by: i.who, note: i.issue });
      delete i.issue;
      t.messages.push(['我', '重新执行「' + i.title + '」', { event: true }]);
      if (!detail) toast('已重试「' + i.title + '」', 'success');
      save();
      return;
    }
    if (op === 'updateProgress')
      return modal('更新进展', field('当前进展', i.update || ''), '发布到讨论');
    if (op === 'monitor') {
      tab = 6;
      detail = true;
      render();
      root.querySelector('.mw-work-editor input')?.focus();
      return;
    }
    if (op === 'handoff')
      return modal(
        '转交工作',
        '<b>' +
          esc(i.title) +
          '</b>' +
          picker('who', '接手方') +
          field(
            '交接说明',
            [
              i.brief || t.goal,
              ...t.context,
              i.question,
              ...(i.supplements || []).map((x) => x.text),
            ]
              .filter(Boolean)
              .join('\n'),
          ) +
          '<small role="alert"></small>',
        '确认转交',
      );
    if (op === 'receive' || op === 'cancelOffer' || op === 'rejectOffer') {
      const to = i.offer.to;
      if (op === 'receive') changeWorker(t, i, to, i.offer.note);
      else
        t.messages.push([
          '我',
          (op === 'cancelOffer' ? '撤回转交' : '模拟退回') + ' · ' + i.title,
          { event: true },
        ]);
      delete i.offer;
      save();
      return;
    }
    if (op === 'editStatus' && editable(t) && !t.items.length) {
      return modal('修改状态', '<label class="shared-select-host">状态<select name="status">' +
        ['待开始', '进行中', '已完成'].map((label) =>
          '<option value="' + label + '"' + (phase(t) === label ? ' selected' : '') + '>' + label + '</option>',
        ).join('') + '</select></label>', '保存');
    }
    if ((op === 'editDescription' || op === 'editTitle') && editable(t)) {
      if (e.target.closest('a')) return;
      const title = op === 'editTitle';
      const editor = document.createElement('form');
      editor.className = 'mw-inline-editor';
      editor.dataset.field = op;
      editor.innerHTML = (title
        ? '<input name="text" aria-label="标题" maxlength="64" required>'
        : '<textarea name="text" aria-label="任务描述" placeholder="支持 Markdown"></textarea>') +
        '<div class="mw-line">' + btn('cancelEdit', '取消', 'plain end') +
        '<button class="primary" type="submit">保存</button></div>';
      button.replaceWith(editor);
      editor.elements.text.value = title ? t.title : taskDescription(t);
      editor.elements.text.focus();
      return;
    }
    if (op === 'cancelEdit') return render();
    if (op === 'material') return modal('添加资料', field('资料内容或链接'), '添加');
    if (op === 'reply' || op === 'unquote') {
      drafts.set(t, {
        ...drafts.get(t),
        reply: op === 'reply' ? { author: t.messages[index][0], text: t.messages[index][1] } : null,
      });
      root.querySelector('.mw-discussion').outerHTML = composer(t);
      root.querySelector('.mw-discussion textarea')?.focus();
      return;
    }
    if (op === 'direct' || op === 'supplement') {
      const direct = op === 'direct';
      modal(
        '补充到工作',
        field('补充要求', direct ? '' : t.messages[index][1]) +
          '<fieldset><legend>影响的工作</legend>' +
          t.items
            .map((x, j) =>
              !active(x) || (!direct && linked(x, index))
                ? ''
                : '<label class="mw-pick"><input name="affected" type="checkbox" value="' +
                  j +
                  '" ' +
                  (direct && j === index ? 'checked' : '') +
                  '>' +
                  esc(x.title) +
                  ' · ' +
                  esc(workAssignee(x)) +
                  '</label>',
            )
            .join('') +
          '</fieldset>' +
          (t.items.some((x) => !x.result && isLocal(x))
            ? '<fieldset data-local-delivery hidden><legend>本机处理方式</legend>' +
              ['补充到当前执行', '本轮结束后处理', '暂不执行']
                .map(
                  (x, k) =>
                    '<label><input name="delivery" type="radio" value="' +
                    k +
                    '" ' +
                    (k === 2 ? 'checked' : '') +
                    '>' +
                    x +
                    '</label>',
                )
                .join('') +
              '</fieldset>'
            : '') +
          '<p role="alert"></p>',
        '确认补充',
      );
      const delivery = root.querySelector('[data-local-delivery]');
      if (direct && delivery && isLocal(i)) delivery.hidden = false;
      return;
    }
    if (op === 'add') sourceMessage = null;
    if (op === 'delegate') {
      sourceMessage = index;
      mode = 'add';
      return arrange();
    }
    if (op === 'transfer')
      return modal(
        '变更负责人',
        '<b>' + esc(t.title) + '</b>' + choose(workMembers, '新负责人') + field('交接说明', t.goal),
        '发起转交',
      );
    if (['withdraw', 'decline', 'accept'].includes(op)) {
      const { to } = t.transfer;
      tab = 0;
      if (op === 'accept') t.owner = to;
      t.messages.push([
        op === 'withdraw' ? '我' : to,
        op === 'accept' ? '已接手任务' : op === 'withdraw' ? '已撤回转交' : '已退回转交',
        { event: true },
      ]);
      delete t.transfer;
      save();
      return;
    }
    if (op === 'add') arrange();
    if (op === 'create' || op === 'discuss') {
      const req = op === 'create';
      const spaces = req ? myWorkSpaces() : [];
      modal(
        req ? '新建任务' : '发起讨论',
        '<div class="mw-create">' +
          '<input aria-label="标题" name="name" autocomplete="off" maxlength="64" placeholder="标题">' +
          '<textarea aria-label="描述" name="text" maxlength="1200" placeholder="描述任务目标和期望的结果（支持 Markdown）"></textarea>' +
          '<p role="alert" class="wait"></p><div class="mw-fields">' +
          (req
            ? '<label class="shared-select-host">负责人<select aria-label="负责人" name="owner">' +
              ['我', ...workMembers].map((name) => '<option value="' + esc(name) + '">' + esc(name) + '</option>').join('') +
              '</select></label>'
            : '') +
          (spaces.length
            ? '<label class="shared-select-host">所属空间<select aria-label="所属空间" name="space"><option value="">无空间</option>' +
              spaces
                .map(
                  (x) =>
                    '<option value="' +
                    esc(x.key) +
                    '" ' +
                    (x.key === scope ? 'selected' : '') +
                    '>' +
                    esc(x.name) +
                    '</option>',
                )
                .join('') +
              '</select></label>'
            : '') +
          '</div>' +
          inviteFields() +
          '</div>',
        req ? '创建任务' : '发起讨论',
        true,
      );
    }
    if (op === 'invite' && editable(t)) modal('管理参与人', inviteFields(t.members), '保存');
    if (op === 'plan' && editable(t)) return planDialog();
    if (op === 'finish') modal('完成任务', '<p>' + esc(t.title) + '</p>', '确认完成');
    if ((op === 'assign' || op === 'inspect') && i.waiting && !t.owner && !t.transfer) {
      mode = 'assign';
      return modal(
        '安排工作',
        '<b>' + esc(i.title) + '</b>' + picker('who', '处理人', i.who || '我'),
        ready(t, i) ? '确认交接' : '保存安排',
      );
    }
    if (op === 'answer') {
      clearFilePreview();
      detail = true;
      tab = 1;
      render();
      root.querySelector('.mw-session[data-work="' + index + '"] textarea')?.focus();
      return;
    }
    if (op === 'inspect') {
      if (!i.waiting && isLocal(i) && !t.owner && !t.transfer) return openExecutionSession(t, i);
      tab = 4;
      detail = true;
      render();
      if (i.question && !t.owner) root.querySelector('.mw-session textarea')?.focus();
      return;
    }
    if (op === 'deliver') complete(i);
    if (op === 'revise')
      modal(
        '退回修改',
        '<b>' +
          esc(i.title) +
          '</b><p>' +
          esc(i.result) +
          '</p><details><summary>引用部分原文</summary><label>引用原文<input name="excerpt" maxlength="300"></label></details>' +
          field('修改意见') +
          '<small role="alert"></small>',
        '确认退回',
      );
    if (op === 'review') {
      const space = resolveTaskSpace(t);
      if (space && !space.merged) {
        const el = root.querySelector('dialog');
        el.innerHTML =
          '<form><header><h2>交付验收</h2>' +
          btn('close', icon('close') + '<span>关闭</span>', 'end') +
          '</header>' +
          outputs(true) +
          '<div class="mw-note"><b>代码合并 · ' +
          esc(space.repo) +
          '</b><small>' +
          esc(space.branch + ' → ' + space.target) +
          '（' +
          (space.mergeMode === 'direct' ? '直接合并' : '代码平台 MR/PR') +
          '）</small></div>' +
          '<footer>' +
          btn('close', '取消', 'plain') +
          '<button type="submit" class="plain" data-review-mode="defer">暂不合并，先验收</button>' +
          '<button type="submit" class="primary" data-review-mode="merge">验收并合并</button>' +
          '</footer></form>';
        if (!el.open) el.showModal();
        syncReview();
        return;
      }
      modal('交付验收', outputs(true), '验收通过');
      syncReview();
    }
    if (op === 'mergeMain') {
      const space = resolveTaskSpace(t);
      if (!space || space.merged) return;
      document.dispatchEvent(
        new CustomEvent('lingee:open-work-merge', { detail: { task: t, space } }),
      );
      return;
    }
    if (op === 'confirm') modal('确认结论', field('加入共享上下文', t.messages[index][1]), '确认');
    if (op === 'import') {
      const form = button.closest('.mw-discussion');
      if (!form) return;
      const panel = form.querySelector('.mw-reference-list');
      if (panel.hidden) {
        referenceList(form);
        panel.querySelector('input').focus();
      } else {
        panel.hidden = true;
        form.elements.text.focus();
      }
      return;
    }
    if (op === 'reference' || op === 'unreference') {
      const form = button.closest('.mw-discussion');
      const ref = op === 'reference' ? referenceCandidates[Number(k)] : undefined;
      const state = drafts.get(current) || {};
      const ta = form.elements.text;
      const text =
        ta.value.slice(0, ta.selectionStart).replace(/(^|\s)@conversation:[^\s]*$/i, '$1') +
        ta.value.slice(ta.selectionStart);
      drafts.set(current, { ...state, text, reference: ref });
      form.outerHTML = composer(current);
      root.querySelector('.mw-discussion textarea').focus();
    }
  });
  root.addEventListener('change', async (e) => {
    const input = e.target;
    if (input.name !== 'artifact') return;
    const file = input.files[0],
      form = input.form;
    if (!file) return;
    const hint = form.querySelector('[role=status]');
    const submit = form.querySelector('button[type=submit]');
    submit.disabled = true;
    try {
      if (file.size > 102400 || !/\.(md|txt|csv|json)$/i.test(file.name))
        throw Error('请选择 100 KB 以内的文本文件');
      const content = await file.text();
      if (!content.trim()) throw Error('文件内容为空');
      form.elements.text.value = content;
      form.elements.filename.value = file.name;
      hint.textContent = '已导入正文';
      submit.disabled = false;
    } catch (err) {
      hint.textContent = err.message;
      input.value = '';
      submit.disabled = false;
    }
  });
  root.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target,
      data = new FormData(form),
      get = (n) => String(data.get(n) || '').trim();
    for (const el of form.querySelectorAll('[required]:enabled'))
      if (!el.value.trim()) {
        el.value = '';
        el.reportValidity();
        return;
      }
    const t = current,
      i = t?.items[index],
      text =
        (mode === 'revise' && get('excerpt') ? '「' + get('excerpt') + '」 ' : '') + get('text'),
      who = get('who');
    if (form.matches('.mw-work-editor')) {
      const work = t.items[Number(form.dataset.index)];
      if (!editable(t) || !work || work.result) return;
      if (!work.waiting && !work.offer && !who) return;
      work.title = get('title');
      if (!work.offer && who !== work.who) {
        if (work.waiting) {
          Object.assign(work, { who, assignedBy: account(), hold: false });
          advance(t);
        } else {
          changeWorker(t, work, who, work.brief || t.goal);
        }
      }
      tab = 1;
      save();
      return;
    }
    if (form.matches('.mw-inline-editor') && editable(t)) {
      t.description = form.dataset.field === 'editTitle' ? taskDescription(t) : text;
      if (form.dataset.field === 'editTitle') t.title = text;
      t.goal = t.description || t.title;
      syncWorkSessions(t);
      save();
      return;
    }
    if (form.closest('dialog') && (mode === 'direct' || mode === 'supplement')) {
      const selected = data.getAll('affected').map((j) => t.items[j]);
      if (!selected.length) {
        form.querySelector('[role=alert]').textContent = '请至少选择一项工作';
        return;
      }
      const origin =
        mode === 'supplement' && text === t.messages[index][1] ? index : t.messages.length;
      if (origin === t.messages.length)
        t.messages.push([
          '我',
          text,
          { time: stamp(), reply: mode === 'direct' ? '补充要求' : t.messages[index][1] },
        ]);
      for (const work of selected) {
        const status = isLocal(work)
          ? ['已补充到执行', '已排队', '暂不执行'][get('delivery')]
          : '待成员确认';
        const note = { text, status: work.who === '我' ? '本人已知悉' : status, source: origin };
        (work.supplements ??= []).push(note);
        if (isLocal(work)) {
          work.localWorkId ??= Date.now().toString(36) + Math.random().toString(36).slice(2);
          document.dispatchEvent(
            new CustomEvent('lingee:work-supplement', { detail: { task: t, work, note } }),
          );
        }
      }
      tab = 1;
      jumpMessage = origin;
      form.closest('dialog').close();
      save();
      return;
    }
    if (form.matches('.mw-document-draft')) {
      if (!editable(t) || !get('text') || !publish(t, data, get, form)) return;
      documentDrafts.delete(t);
      save();
      root.querySelector('.mw-products [data-do="spec:0"]')?.focus();
      return;
    }
    if (form.matches('.mw-session')) {
      const work = t.items[Number(form.dataset.work)];
      if (!text || !editable(t) || !work?.question || !active(work)) return;
      t.messages.push(
        [work.who, work.question],
        ['我', text, { reply: { author: work.who, text: work.question }, time: stamp() }],
      );
      work.question = '';
      drafts.delete(work);
      if (isLocal(work) && work.localWorkId)
        document.dispatchEvent(
          new CustomEvent('lingee:work-updated', { detail: { task: t, work, revision: '' } }),
        );
      tab = 1;
      save();
      root.querySelector('.mw-discussion textarea')?.focus();
      return;
    }
    if (form.matches('.mw-chat')) {
      const { target, reply, reference } = drafts.get(t) || {};
      if ((!text && !reference) || t.done) return;
      t.messages.push([
        '我',
        target ? '@' + target + ' ' + text : text,
        { reply, reference, time: stamp() },
      ]);
      if (text && (agents.includes(target) || teams.includes(target))) {
        const advice = {
          开发专家: '我会先核对现有接口和校验位置，再补充异常处理。可以从这条消息新增分工。',
          测试专家: '建议覆盖正常提交、边界值、重复提交和失败回滚。哪一种情况需要优先验证？',
          架构专家: '建议先确认数据归属和写入边界，再检查并发更新时是否会重复处理。',
          苍穹应用开发团队:
            '收到。建议先明确单据字段、业务规则和验收口径，确认后我们按「需求分析 → 开发实现 → 测试验证」推进，可直接从这里新增分工或交给团队执行。',
          通用应用开发团队:
            '收到。我们可以先梳理接口与页面交互方案，确认范围后按分工并行开发与验证，需要的话可直接分配给我们。',
        };
        t.messages.push([target, advice[target], { time: stamp(), reply: { author: '我', text } }]);
      }
      if (workMembers.includes(target)) {
        const msgIdx = t.messages.length - 1;
        const memberReply = {
          张工: '收到。请把要实现的范围和验收标准发给我，确认后可以分配给我。',
          赵琳: '我来核对业务规则，确认前请先保留原处理方式。',
          王工: '收到，我先看一下相关代码改动范围，稍后同步你。',
          陈晨: '收到，我这边把测试场景先梳理出来，有边界情况再和你确认。',
        };
        t.messages.push([
          target,
          memberReply[target] || '收到，我稍后跟进。',
          { time: stamp(), reply: { author: '我', text } },
        ]);
        inboxAddMyWorkMention({
          toName: target,
          fromName: cvCurrentUserName() || '我',
          taskTitle: t.title,
          taskCode: t.code || '',
          messageIndex: msgIdx,
          text,
          isAction: false,
        });
        toast('已提及 ' + target);
      } else if (target === '所有成员') {
        inboxAddMyWorkMention({
          toName: '所有成员',
          fromName: cvCurrentUserName() || '我',
          taskTitle: t.title,
          taskCode: t.code || '',
          messageIndex: t.messages.length - 1,
          text,
          isAction: false,
        });
        toast('已提及所有成员');
      }
      drafts.delete(t);
      tab = 1;
      save();
      root.querySelector('.mw-discussion textarea')?.focus();
      return;
    }

    if (mode === 'updateProgress') {
      i.update = text;
      t.messages.push([i.who, text, { time: stamp(), reply: i.title }]);
    }
    if (mode === 'material') (t.materials ??= []).push(text);
    if (mode === 'start') {
      if (!editable(t) || !active(i) || i.who !== '我' || i.offer) return;
      if (isMachine(who)) {
        changeWorker(t, i, who, i.brief || t.goal);
        if (detail) {
          tab = 1;
          form.closest('dialog').close();
          openExecutionSession(t, i);
          return;
        }
        tab = 1;
      } else {
        i.started = true;
        tab = 6;
        t.messages.push(['我', '开始处理「' + i.title + '」', { event: true }]);
      }
    }
    if (mode === 'handoff') {
      if (who === i.who) {
        form.querySelector('[role=alert]').textContent = '请选择其他处理方';
        return;
      }
      if (isMachine(who) || who === '我') changeWorker(t, i, who, text);
      else {
        i.offer = { to: who, note: text };
        t.messages.push(['我', '邀请' + who + '接手「' + i.title + '」', { event: true }]);
      }
    }
    if (mode === 'transfer') {
      tab = 0;
      t.transfer = { to: who, note: text };
      t.messages.push(['我', '申请转交给' + who + ' · ' + text, { event: true }]);
    }
    if (mode === 'deliver') {
      if (i.waiting || i.question || i.issue || i.result || !editable(t)) return;
      if (i.feedback && text === i.rounds?.at(-1)?.original) {
        const error = form.querySelector('[role=alert]');
        error.textContent = '与已退回的成果相同，请更新后再交付';
        error.scrollIntoView({ block: 'center' });
        return;
      }
      const next = get('next');
      if (next === 'new') {
        const pos = t.items.findIndex((x) => x.waiting && stage(x) === stage(i) + 1);
        if (pos >= 0)
          for (const x of t.items)
            if (x.waiting && stage(x) > stage(i)) {
              if (stage(x) === stage(i) + 1) delete x.depends;
              x.stage++;
            }
        t.items.splice(pos < 0 ? t.items.length : pos, 0, {
          ...item(get('work'), who),
          stage: stage(i) + 1,
          waiting: true,
          criteria: t.spec?.criteria,
        });
      } else if (next.startsWith('pick-')) {
        const target = t.items[Number(next.slice(5))];
        Object.assign(target, { who, assignedBy: account(), hold: false });
        t.messages.push([i.who, '指定' + who + '处理「' + target.title + '」', { event: true }]);
      } else if (next === 'hold') {
        for (const x of t.items) if (x.waiting && stage(x) === stage(i) + 1) x.hold = true;
        t.messages.push([i.who, '下一步交回负责人安排', { event: true }]);
      }
      if (get('ackVersion'))
        for (const n of i.supplements || [])
          if (unresolved(n) && /^需求 V\d+/.test(n.text)) n.status = '交付时已核对';
      clearFilePreview();
      i.deliveredAt = t.messages.length;
      i.result = text;
      i.filename = get('filename') || i.title + '.md';
      i.version ??= version(t);
      delete i.offer;
      delete i.feedback;
      const sub = workItemBranch(t, i);
      const space = resolveTaskSpace(t);
      if (space && sub && sub !== space.branch) {
        i.subBranch = sub;
        i.mergedToTask = true;
        t.messages.push([i.who, '已交付「' + i.title + '」，并行子分支已合回任务分支']);
      } else {
        t.messages.push([i.who, '已交付「' + i.title + '」']);
      }
      tab = t.items.every((w) => w.result) ? 3 : 0;
    }
    if (mode === 'revise') {
      if (!i.result.includes(get('excerpt'))) {
        form.querySelector('details').open = true;
        form.querySelector('[role=alert]').textContent = '请引用当前成果中的原文';
        return;
      }
      requestRevision(t, i, text);
      tab = 1;
    }
    if (mode === 'review') {
      if (!form.checkValidity() || state(t) !== '待验收') return;
      t.done = true;
      t.messages.push(['我', '验收通过']);
      tab = 3;
      const space = resolveTaskSpace(t);
      if (e.submitter?.dataset?.reviewMode === 'merge' && space && !space.merged) {
        form.closest('dialog').close();
        save();
        document.dispatchEvent(
          new CustomEvent('lingee:open-work-merge', { detail: { task: t, space } }),
        );
        return;
      }
    }
    if (mode === 'editStatus' && editable(t) && !t.items.length) {
      t.started = get('status') === '进行中';
      t.done = get('status') === '已完成';
    }
    if (mode === 'discuss' || mode === 'create') {
      const spaceKey = mode === 'create' ? get('space') : '';
      if (!text && !get('name')) {
        form.querySelector('[role=alert]').textContent = '填写标题或描述';
        return;
      }
      const attachments = formAttachments(form).length ? await uploadAttachments(form) : [];
      if (!attachments || !form.isConnected || !form.closest('dialog')?.open) return;
      const title =
        get('name') ||
        text
          .split(/[。！？\n]/)[0]
          .replace(/^#+\s*/, '')
          .slice(0, 48) ||
        text.slice(0, 48);
      current = record(title, text || title, [], [], [], {
        code: 'T' + String(Date.now()).slice(-6),
        description: text,
        owner: get('owner') === '我' ? '' : get('owner'),
        ...(attachments.length ? { attachments } : {}),
        ...(spaceKey ? { spaceKey } : {}),
      });
      tasks.unshift(current);
      detail = true;
      tab = 1;
      current.requirement = mode === 'create';
      scope = query = relation = '';
    }
    if (mode === 'invite' && editable(t)) {
      const next = data.getAll('invite');
      const added = next.filter((name) => !t.members?.includes(name));
      const removed = (t.members || []).filter((name) => !next.includes(name));
      t.members = next;
      if (added.length) t.messages.push(['我', '邀请了' + added.join('、'), { event: true }]);
      if (removed.length) t.messages.push(['我', '移除邀请成员 ' + removed.join('、'), { event: true }]);
    }
    if (['create', 'discuss'].includes(mode)) {
      const invited = data.getAll('invite').filter((name) => name !== current.owner);
      current.members = [...(current.members || []), ...invited];
      if (invited.length)
        current.messages.push(['我', '邀请了' + invited.join('、'), { event: true }]);
    }
    if (mode === 'finish') {
      t.done = true;
      t.messages.push(['我', '已完成需求', { event: true }]);
    }
    if (mode === 'plan') {
      const selected = data.getAll('steps');
      if (!selected.length || selected.some((k) => !get('title' + k))) {
        form.querySelector('[role=alert]').textContent = '请勾选步骤并填写工作内容';
        return;
      }
      const first = t.items.length ? stage(t.items.at(-1)) + 1 : 0;
      selected.forEach((k, j) =>
        t.items.push({
          ...item(get('title' + k), get('person' + k)),
          stage: first + j,
          waiting: true,
        }),
      );
      t.requirement = true;
      t.messages.push([
        '我',
        '预设步骤 · ' + selected.map((k) => get('title' + k)).join(' → '),
        { event: true },
      ]);
      advance(t);
      tab = 0;
    }
    if (mode === 'assign') {
      Object.assign(i, {
        who,
        assignedBy: account(),
        hold: false,
      });
      tab = 0;
    }
    if (mode === 'add') {
      t.requirement = true;
      const last = t.items.at(-1);
      const step = last ? stage(last) + 1 : 0;
      const source = sourceMessage == null ? '' : t.messages[sourceMessage][1];
      const title =
        source
          .trim()
          .split('\n')[0]
          .replace(/^#+\s*/, '')
          .slice(0, 64) || t.title;
      index = t.items.length;
      t.items.push({
        ...item(title, who === '稍后指定' ? '' : who),
        instructions:
          sourceMessage == null ? '' : t.messages[sourceMessage].slice(0, 2).join(' · '),
        sourceMessage,
        stage: step,
        waiting: true,
      });
      tab = 0;
    }
    if (['add', 'assign', 'deliver'].includes(mode)) {
      const work = mode === 'add' ? t.items[index] : i;
      if (mode !== 'deliver' && work.waiting) refreshBasis(t, work);
      advance(t);
      if (work.waiting)
        t.messages.push([
          '我',
          '预设「' + work.title + '」 · ' + (work.who || '待指定'),
          { event: true },
        ]);
    }
    if (mode === 'confirm' && !t.context.includes(text)) t.context.push(text);
    if (['transfer', 'accept', 'review', 'revise', 'deliver'].includes(mode)) {
      syncWorkSessions(current, mode === 'revise' ? i : null, text);
    }
    form.closest('dialog').close();
    if (!detail) {
      const message = {
        start: '已开始工作',
        assign: '已指定处理人',
        add: '已添加分工',
        deliver: '已提交成果',
        review: '验收通过',
        revise: '已退回修改',
      }[mode];
      if (message) toast(message + ' · ' + t.title, 'success');
    }
    save();
  });
  render();
}
