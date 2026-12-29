import { addScenarios } from './my-work/scenarios.js';
import boardIcon from '../../assets/figma/task-list/board.svg';
import listIcon from '../../assets/figma/task-list/list.svg';
import needsDot from '../../assets/figma/task-board/needs-dot.svg';
import runningDot from '../../assets/figma/task-board/running-dot.svg';
import doneDot from '../../assets/figma/task-board/done-dot.svg';
import { initSelectDropdowns } from '../core/select-dropdown.js';
import { toast } from '../core/toast.js';
import { showView, setNavActive } from '../core/view.js';
import { canAccessMyWork } from '../features/login.js';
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
  teams,
  workMembers,
  otherMembers,
  workAssignee,
  workOwnerName,
  taskOwnerName,
  isTaskOwner,
  currentName,
  isSelfName,
  isSelfHumanWork,
  isWorkMine,
  PERSON_NAME_BY_ID,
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
  return {
    title,
    who,
    question,
    result,
    history: [],
    assignedBy: account(),
    assignedByName: currentName(),
  };
}
function record(title, goal, items = [], messages = [], context = [], extra = {}) {
  return { title, goal, items, messages, context, done: false, ...extra };
}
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
function downstream(t, roots) {
  const changed = new Set(roots);
  const affected = [];

  for (const w of [...t.items].sort((a, b) => stage(a) - stage(b))) {
    if (!inputs(t, w).some((x) => changed.has(x))) continue;
    affected.push(w);
    changed.add(w);
  }
  return affected;
}
function invalidate(t, changed) {
  const affected = downstream(t, changed);
  for (const w of affected) {
    if (!w.waiting) {
      archive(w, '上游成果更新');
      w.waiting = true;
      w.feedback = '上游成果已变化，请重新核对';
    }
    changed.add(w);
  }
  return affected;
}
function refreshBasis(t, w) {
  const previous = w.baseBody || t.goal;
  w.instructions ??= (w.brief || '').replace(previous, '').trim();
  w.baseBody = t.spec?.body || t.goal;
  w.version = version(t);
  w.brief = [
    w.baseBody,
    w.instructions,
    ...inputs(t, w)
      .filter((x) => x.result)
      .map((x) => x.title + ' · ' + x.result),
  ]
    .filter(Boolean)
    .join('\n');
  w.criteria = [t.spec?.criteria || t.criteria, w.extraCriteria].filter(Boolean).join('\n');
}
const awaitingStart = (w) =>
  w.who && !isMachine(w.who) && !w.started && !w.update && !w.feedback && !w.offer;
const deliveries = (w) => (w.rounds || []).filter((round) => round.original);
const status = (t, i) =>
  i.waiting && !ready(t, i)
    ? '等待开始'
    : i.result
      ? '已交付'
      : i.offer
        ? isSelfName(i.offer.to)
          ? '待接手'
          : '等待接手'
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
                : awaitingStart(i)
                  ? isWorkMine(i)
                    ? '待我处理'
                    : '待开始'
                  : '执行中';
function state(t) {
  if (t.done) return '已完成';
  if (t.incoming) return '待接手';
  if (t.transfer) return isSelfName(t.transfer.to) ? '待接手' : '执行中';
  if (t.items.some((i) => i.offer && isSelfName(i.offer.to))) return '待接手';
  if (t.items.some((w) => w.offer) && t.items.filter(active).every((w) => w.offer))
    return '等待接手';
  if (!t.items.length) {
    if (!isTaskOwner(t)) return null;
    return t.spec?.final ? '待确认' : t.requirement ? (t.spec ? '待定稿' : '待安排') : null;
  }
  if (t.items.some((w) => w.feedback && !w.waiting && !w.offer && isWorkMine(w))) return '待修改';
  if (t.items.some((i) => i.issue && (isWorkMine(i) || isTaskOwner(t)))) return '待处理';
  if (t.items.some((i) => i.question && (isWorkMine(i) || isTaskOwner(t)))) return '待回答';
  if (isTaskOwner(t) && t.items.some((i) => ready(t, i))) return '待安排';
  if (t.items.some((i) => active(i) && !i.offer && isSelfHumanWork(i) && !i.started && !i.update))
    return '待我处理';
  if (t.items.some((w) => active(w) && w.feedback && !w.offer)) return '等待修改';
  return t.items.every((i) => i.result) ? '待验收' : '执行中';
}
const pending = (t) => {
  const s = state(t);
  if (s === '待验收') return isTaskOwner(t);
  return [
    '待接手',
    '待处理',
    '待修改',
    '待回答',
    '待确认',
    '待定稿',
    '待安排',
    '待我处理',
  ].includes(s);
};
const group = (t) => (!t ? '待我处理' : pending(t) ? '待我处理' : t.done ? '已完成' : '执行中');
const initial = (tasks) =>
  tasks.find(pending) || tasks.find((t) => group(t) === '执行中') || tasks[0];
const statusTone = (label) =>
  /验收|回答|异常|阻塞|退回|修改|接手/.test(label)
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
    addScenarios(list, { record, item, refreshBasis });
    return list;
  };
  let listStatus = '',
    relation = '',
    query = demoQuery,
    scope = '',
    focusWork = -1,
    showRail = true,
    quickPanel = '',
    drawerWork = -1,
    showMentions = false;
  const phase = (t) =>
    t.done
      ? '已完成'
      : !t.items.length
        ? '待开始'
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
  // 仅在执行人登录后将正式变更送到其原会话，普通补充仍由成员选择。
  function syncAssignedSession(task, work) {
    if (!isLocal(work) || !work.localWorkId) return false;
    const pending = (work.supplements || []).filter(
      (n) =>
        n.status === '待同步至本机' ||
        (n.status === '待成员确认' && !n.source && /^需求 V\d+\n/.test(n.text)),
    );
    if (!pending.length || !active(work) || task.done || task.transfer) {
      document.dispatchEvent(new CustomEvent('lingee:work-updated', { detail: { task, work } }));
      return false;
    }
    for (const note of pending) {
      if (!note.kind) {
        note.kind = note.text.split('\n')[0];
        note.by = '任务负责人';
      }
    }
    const detail = { task, work, pending };
    document.dispatchEvent(new CustomEvent('lingee:work-supplement', { detail }));
    return pending.every((n) => n.status === '已补充到执行');
  }
  function syncLabel(work) {
    if (!active(work) || !isMachine(work.who)) return '';
    const note = work.supplements?.findLast((n) => n.kind || /^需求 V\d+\n/.test(n.text));
    if (!note) return '';
    const label = note.kind || note.text.split('\n')[0];
    return label + ' · ' + (note.status === '已补充到执行' ? '已带入会话' : note.status);
  }
  function bindLegacy() {
    if (account() === 'guest') return;
    let changed = false;
    for (const task of tasks)
      for (const work of task.items) {
        // 旧版定稿分工可能保存了相对称呼，只用原指派人的信息还原。
        if (work.who === '我') {
          const original = PERSON_NAME_BY_ID[work.assignedBy] || work.assignedByName;
          if (original && original !== '我') {
            work.who = original;
            changed = true;
          }
        }
        if (!work.assignedBy) {
          work.assignedBy = account();
          work.assignedByName = currentName();
          changed = true;
        } else if (!work.assignedByName && PERSON_NAME_BY_ID[work.assignedBy]) {
          work.assignedByName = PERSON_NAME_BY_ID[work.assignedBy];
          changed = true;
        }
        if (syncAssignedSession(task, work)) changed = true;
      }
    if (changed)
      try {
        localStorage.setItem(key, JSON.stringify(tasks));
      } catch {}
  }
  function ensureTaskOwner(t) {
    if (t && !t.owner && !t.ownerId && account() !== 'guest') {
      t.ownerId = account();
      t.owner = currentName();
    }
  }
  function normalizeAssignee(who) {
    if (!who || who === '稍后指定') return '';
    return who === '我' ? currentName() : who;
  }
  bindLegacy();
  document.addEventListener('lingee:auth-changed', () => {
    if (!canAccessMyWork() && root && !root.classList.contains('hidden')) {
      showView('newtask');
      setNavActive('新任务');
    }
    tasks = readTasks();
    quickPanel = '';
    drawerWork = -1;
    scope = relation = listStatus = '';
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
  focusWork = current?.items.findIndex((i) => i.question) ?? -1;
  const people = [...agents, ...teams, ...workMembers];
  function composer(t) {
    const { text = '', target = '', reply } = drafts.get(t) || {};
    const targetItems = target
      ? t.items
          .map((w, k) => ({ w, k }))
          .filter(
            ({ w }) =>
              active(w) &&
              (isMachine(target)
                ? w.who === target && isLocal(w)
                : w.who === target || (isMachine(w.who) && workOwnerName(w) === target)),
          )
      : [];
    const canRoute = target && target !== '所有成员' && (editable(t) || targetItems.length > 0);
    return (
      '<form class="mw-chat">' +
      (reply
        ? '<div class="mw-quote"><span>' +
          esc(reply) +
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
            (teams.includes(x) ? '本机团队' : agents.includes(x) ? '本机智能体' : '成员') +
            '</small></button>',
        )
        .join('') +
      '</div>' +
      (target
        ? '<div class="mw-chat-target"><button type="button" data-target="" class="mw-chip">@' +
          esc(target) +
          ' ×</button>' +
          (canRoute
            ? '<span class="shared-select-host mw-route"><select aria-label="发送方式" name="route"><option value="">仅评论</option>' +
              targetItems
                .map(({ w, k }) => '<option value="' + k + '">补充到 ' + esc(w.title) + '</option>')
                .join('') +
              (editable(t) ? '<option value="start">新开并行工作</option>' : '') +
              '</select></span>'
            : '') +
          '</div>'
        : '') +
      '<textarea name="text" maxlength="1200" rows="2" aria-label="讨论内容" placeholder="' +
      (target
        ? isMachine(target)
          ? '给本机' + target + '留言，回答将自动回发到讨论…'
          : '提及' + target + '…'
        : '讨论当前任务，输入 @ 提及成员或本机智能体…') +
      '">' +
      esc(text) +
      '</textarea>' +
      '<div class="mw-line">' +
      btn('mentions', '@', 'mw-at') +
      (tab !== 6 && !t.done ? btn('import', '从个人会话引用', 'mw-import') : '') +
      '<button class="primary end" aria-label="发送" type="submit" ' +
      (text.trim() ? '' : 'disabled') +
      '>' +
      '↑' +
      '</button></div></form>'
    );
  }
  root.addEventListener('input', (e) => {
    if (mode === 'deliver' && e.target.name === 'text' && e.target.closest('dialog')) {
      const error = e.target.form.querySelector('[role=alert]');
      if (error && e.target.value.trim() !== deliveries(current.items[index]).at(-1)?.original)
        error.textContent = '';
    }
    const create = e.target.closest('.mw-create');
    if (create && ['name', 'text'].includes(e.target.name) && e.target.value.trim()) {
      create.querySelector('[role=alert]').textContent = '';
    }
    if (e.target.type === 'search') {
      query = e.target.value;
      if (e.isComposing) return;
      if (query) collapsedColumns.clear();
      root.querySelector('.mw-board').innerHTML = board(myWorkSpaces());
      return;
    }
    const form = e.target.closest('.mw-chat');
    if (!form) return;
    const text = e.target.value;
    const pop = form.querySelector('.mw-mentions');
    if (pop) {
      const token = text.slice(0, e.target.selectionStart).match(/[@＠]([^\s@＠]*)$/);
      pop.hidden = !token;
      if (token) {
        for (const b of pop.children) b.hidden = !b.dataset.target.includes(token[1]);
        pop.hidden = ![...pop.children].some((b) => !b.hidden);
      }
    }
    const owner = form.matches('.mw-session') ? current.items[index] : current;
    drafts.set(owner, { ...drafts.get(owner), text });
    form.querySelector('[type=submit]').disabled = !text.trim();
  });
  root.addEventListener('keydown', (e) => {
    if (
      e.key === 'Escape' &&
      (drawerWork >= 0 || quickPanel) &&
      !root.querySelector('dialog[open]')
    ) {
      closeDrawer();
      return;
    }
    if (
      e.target.closest('.mw-drawer-form') &&
      e.target.tagName === 'TEXTAREA' &&
      e.key === 'Enter' &&
      !e.shiftKey &&
      !e.isComposing &&
      e.keyCode !== 229
    ) {
      e.preventDefault();
      if (e.target.value.trim()) e.target.closest('form').requestSubmit();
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
    if (e.target.value.trim()) form.requestSubmit();
  });

  const match = (t) =>
    !t.external &&
    (!relation ||
      (relation === 'joined' ? !isTaskOwner(t) || !!t.fromTeam : isTaskOwner(t) && !t.fromTeam)) &&
    (!scope || (t.spaceKey || 'none') === scope) &&
    [
      t.title,
      t.code,
      t.goal,
      taskOwnerName(t),
      ...t.items.flatMap((i) => [i.title, i.who, workOwnerName(i), i.question]),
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
    if (t.incoming || (t.transfer && isSelfName(t.transfer.to)))
      return action('接手任务', 'acceptIncoming');
    const incomingWork = t.items.find((w) => w.offer && isSelfName(w.offer.to));
    if (incomingWork) return action('查看交接', 'open', incomingWork);
    if (!t.items.length) {
      if (!editable(t)) return action('查看详情', 'open');
      if (t.spec?.final) return action('确认完成', 'finish');
      if (t.spec && !t.spec.final) return action('定稿需求', 'compose');
      return action('添加分工', 'add');
    }
    if (state(t) === '待验收')
      return editable(t) ? action('去验收', 'review') : action('查看详情', 'open');
    const running = t.items.filter((w) => active(w) && !w.offer);
    const issue = running.find((w) => w.issue && (isWorkMine(w) || editable(t)));
    if (issue) return action('重试', 'retry', issue);
    const question = running.find((w) => w.question && (isWorkMine(w) || editable(t)));
    if (question) return action('去回答', isLocal(question) ? 'inspect' : 'answer', question);
    const next = editable(t) ? t.items.find((w) => ready(t, w)) : null;
    if (next) return action(next.hold ? '确认接续' : '指定处理人', 'assign', next);
    const myFeedback = running.find((w) => w.feedback && isWorkMine(w));
    if (myFeedback)
      return isLocal(myFeedback)
        ? action('查看会话', 'inspect', myFeedback)
        : action('重新交付', 'deliver', myFeedback);
    const mine =
      running.find((w) => isSelfHumanWork(w) && !w.started && !w.update) ||
      running.find(isSelfHumanWork);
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
    const orderedWork = [
      ...(work && active(work) ? [work] : []),
      ...activeWork.filter((w) => w !== work),
    ];
    const actors = [...new Set(orderedWork.map((w) => w.who).filter(Boolean))];
    const actorLabels = [...new Set(orderedWork.map((w) => workAssignee(w)).filter(Boolean))];
    const owner = taskOwnerName(t);
    const handler = actorLabels.length ? actorLabels.join('、') : '负责人 · ' + owner;
    const info = [t.code, spaces.get(t.spaceKey)].filter(Boolean).join(' · ');
    const currentWork = work || activeWork[0];
    const badge = '<span class="mw-badge ' + statusTone(hint) + '">' + esc(hint) + '</span>';
    const unread = t.unread ? '<i class="mw-unread-dot" aria-label="有未读动态"></i>' : '';
    const quick = btn('quick:' + k, (op === 'start' ? icon('play') : '') + label, 'mw-quick');
    return { actors, orderedWork, owner, handler, info, currentWork, badge, unread, quick };
  }
  function card(row, spaces) {
    const { t, k } = row;
    const { actors, owner, handler, info, currentWork, badge, unread, quick } = overview(
      row,
      spaces,
    );
    const cardBadge = ['进行中', '执行中', '已完成'].includes(row.hint) ? '' : badge;
    const feedbackHint = currentWork?.feedback
      ? isWorkMine(currentWork)
        ? currentWork.feedback
        : '等待 ' + workOwnerName(currentWork) + ' 修改重交'
      : '';
    const summary =
      currentWork?.question ||
      currentWork?.issue ||
      feedbackHint ||
      (currentWork?.title !== t.title ? currentWork?.title : '') ||
      (t.goal !== t.title ? t.goal : '');
    return (
      '<div class="mw-card-wrap">' +
      btn(
        'open:' + k,
        (info || unread || cardBadge
          ? '<span class="mw-card-line">' +
            cardBadge +
            '<small class="mw-clip">' +
            esc(info) +
            '</small>' +
            unread +
            '</span>'
          : '') +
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
          (t.items.length ? '<small>已交付 ' + ratio(t) + '</small>' : '') +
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
      ['任务名称', '状态', '负责人', '当前分工', '交付进度', '操作']
        .map((x) => '<th scope="col">' + x + '</th>')
        .join('') +
      '</tr></thead><tbody>' +
      rows
        .map((row) => {
          const { t, k } = row;
          const { orderedWork, owner, info, currentWork, badge, unread, quick } = overview(
            row,
            spaces,
          );
          const show = orderedWork.length ? orderedWork : currentWork ? [currentWork] : [];
          const assignments = show
            .map(
              (w) =>
                '<div class="mw-current-work">' +
                esc(w.who ? workAssignee(w) : '待指定') +
                (w.title !== t.title ? ' · ' + esc(w.title) : '') +
                '</div>',
            )
            .join('');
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
            (assignments || '—') +
            '</td><td>' +
            (t.items.length ? ratio(t) : '—') +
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
    const rows = entries().filter(
      (row) => layout !== 'list' || !listStatus || row.category === listStatus,
    );
    if (!rows.length)
      return (
        '<div class="mw-empty" role="status">' +
        (query || scope || relation || (layout === 'list' && listStatus)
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
  const ratio = (t) => t.items.filter((i) => i.result).length + ' / ' + t.items.length;
  const editable = (t) => !t.done && !t.transfer && !t.incoming && isTaskOwner(t);
  const canOperateWork = (t, w) =>
    Boolean(w) && !t.done && !t.transfer && !w.waiting && isWorkMine(w);
  const canReplyQuestion = (t, w) =>
    Boolean(w?.question) && !t.done && !w.waiting && (isWorkMine(w) || editable(t));

  let jumpMessage = null,
    sourceMessage = null;
  const unresolved = (n) => ['待同步至本机', '待成员确认', '暂不执行', '已排队'].includes(n.status);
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
              const heading =
                (!pos || stage(rows[pos - 1].w) !== stage(w)) &&
                (parallel || stage(rows.at(-1).w) > 0)
                  ? '<div class="mw-step">第 ' +
                    (stage(w) + 1) +
                    ' 步' +
                    (parallel ? ' · 并行' : '') +
                    '</div>'
                  : '';
              return (
                heading +
                btn(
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
                )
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
  function taskMeta(t) {
    const space = resolveTaskSpace(t);
    const rawDesc =
      t.goal === t.title
        ? ''
        : t.goal.startsWith(t.title) && /^[。！？\n]/.test(t.goal.slice(t.title.length))
          ? t.goal.slice(t.title.length + 1).trim()
          : t.goal;
    const ownerName = taskOwnerName(t);
    const participants = [
      ...new Set([...(t.members || []), ...t.items.map((w) => workOwnerName(w))]),
    ].filter(
      (x) =>
        x && x !== ownerName && x !== '他人' && !(x === '我' && isTaskOwner(t)) && !isMachine(x),
    );
    const ownerEl =
      editable(t) && t.items.length
        ? btn('transfer', esc(ownerName), 'mw-meta-btn')
        : '<span>' + esc(ownerName) + '</span>';
    const statusLabel = state(t) ? phase(t) : '讨论';
    return (
      '<section class="mw-meta" aria-label="任务信息">' +
      '<dl class="mw-meta-grid">' +
      '<div><dt>状态</dt><dd><span class="mw-badge ' +
      statusTone(statusLabel) +
      '">' +
      esc(statusLabel) +
      '</span></dd></div>' +
      '<div><dt>负责人</dt><dd>' +
      ownerEl +
      '</dd></div><div><dt>参与人</dt><dd>' +
      esc(participants.join('、') || '暂无') +
      '</dd></div>' +
      (space
        ? '<div><dt>所属空间</dt><dd><span class="mw-tag">' + esc(space.name) + '</span></dd></div>'
        : '') +
      '</dl>' +
      '<div class="mw-meta-desc"><dt>任务描述</dt><dd class="' +
      (rawDesc ? '' : 'is-empty') +
      '">' +
      esc(rawDesc || '暂无描述') +
      '</dd></div>' +
      '</section>'
    );
  }
  function productsSection(t) {
    const listHtml = documentPreview(t) + outputs();
    return (
      '<section class="mw-products"><div class="mw-line"><b>产物</b>' +
      (editable(t)
        ? btn(
            'compose',
            version(t) ? '变更需求' : t.spec ? '编辑需求文档' : '整理需求文档',
            'link end',
          )
        : '') +
      '</div>' +
      (listHtml ? '<div class="mw-file-list">' + listHtml + '</div>' : '<p>暂无产物</p>') +
      '</section>'
    );
  }
  function rail(t) {
    const rows = t.items.map((w, k) => ({ w, k })).sort((a, b) => stage(a.w) - stage(b.w));
    function rank(w) {
      return w.result
        ? 3
        : w.issue || w.question || ready(t, w) || (!w.waiting && w.feedback)
          ? 0
          : w.waiting
            ? 2
            : 1;
    }
    return (
      '<section class="mw-rail">' +
      '<div class="mw-rail-section">' +
      '<div class="mw-line"><b>工作分工</b>' +
      (editable(t)
        ? btn('plan', '从模板添加', 'link end') + btn('add', icon('plus') + '添加', 'link')
        : '') +
      '</div>' +
      (rows.length
        ? rows
            .map(({ w, k }, pos) => {
              const s = status(t, w);
              const parallel = t.items.filter((x) => stage(x) === stage(w)).length > 1;
              const blocked = w.waiting
                ? missing(t, w)
                    .map((x) => x.title)
                    .join('、')
                : '';
              const detail = blocked
                ? '等待 ' + blocked
                : w.offer
                  ? '等待 ' + w.offer.to + ' 接手'
                  : w.result
                    ? w.filename
                    : [syncLabel(w), w.update].filter(Boolean).join(' · ');
              const heading =
                (!pos || stage(rows[pos - 1].w) !== stage(w)) &&
                (parallel || stage(rows.at(-1).w) > 0)
                  ? '<div class="mw-step">第 ' +
                    (stage(w) + 1) +
                    ' 步' +
                    (parallel ? ' · 并行' : '') +
                    '</div>'
                  : '';
              return (
                heading +
                btn(
                  'monitor:' + k,
                  '<i class="mw-dot d' +
                    [2, 1, 0, 3][rank(w)] +
                    '"></i><span>' +
                    esc(w.title) +
                    '<small class="mw-worker">' +
                    esc(w.who ? workAssignee(w) : '待指定') +
                    '</small>' +
                    (detail ? '<small class="mw-dependency">' + esc(detail) + '</small>' : '') +
                    '</span><small class="end mw-status-text ' +
                    statusTone(s) +
                    '">' +
                    s +
                    '</small>',
                  'mw-log' + (tab === 6 && index === k ? ' chosen' : ''),
                )
              );
            })
            .join('')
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
    if (meta.event || (/^(已交付「|安排.+处理「|邀请了|验收通过$)/.test(msg) && !meta.time)) {
      const actor = who === '我' ? taskOwnerName(t) : who;
      return (
        '<div data-message="' +
        j +
        '" class="mw-event"><span>' +
        esc(actor + ' · ' + msg) +
        (meta.time ? ' · ' + esc(meta.time) : '') +
        '</span></div>'
      );
    }
    const mine = isSelfName(who) || who.startsWith('我');
    const canSupplementAny =
      editable(t) || t.items.some((w) => active(w) && isWorkMine(w) && !linked(w, j));
    const metaTag = meta.localAgentBy
      ? '　' + esc(meta.time || '') + ' · 由 ' + esc(meta.localAgentBy) + ' 本机自动回发'
      : meta.time
        ? '　' + esc(meta.time)
        : '';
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
      metaTag +
      (t.context.includes(msg) ? '　已确认结论' : '') +
      '</small><div class="mw-body">' +
      (meta.reply ? '<blockquote>' + esc(meta.reply) + '</blockquote>' : '') +
      esc(msg) +
      '</div>' +
      receipt(t, j) +
      (t.done
        ? ''
        : '<div class="mw-actions">' +
          btn('reply:' + j, '回复') +
          (editable(t)
            ? (t.context.includes(msg) ? '' : btn('confirm:' + j, '确认结论')) +
              btn('delegate:' + j, '新增分工')
            : '') +
          (canSupplementAny && t.items.some((w) => active(w) && !linked(w, j))
            ? btn('supplement:' + j, '补充到工作', 'link')
            : '') +
          '</div>') +
      '</div></div>'
    );
  }
  function toolbar(t) {
    if (t.done) return '';
    if (t.transfer && isTaskOwner(t))
      return (
        '<div class="mw-notice"><div class="mw-notice-body"><b>等待 ' +
        esc(t.transfer.to) +
        ' 接手</b></div><div class="mw-notice-actions">' +
        btn('withdraw', '撤回', 'link') +
        '</div></div>'
      );
    return '';
  }
  function headMore(t) {
    if (!editable(t)) return '';
    const moreItems =
      btn('invite', '邀请成员') +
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
    if (current.incoming || (current.transfer && isSelfName(current.transfer.to)))
      return (
        '<div class="mw-notice"><div class="mw-notice-body"><b>' +
        esc(taskOwnerName(current)) +
        ' 邀请你担任任务负责人</b></div><div class="mw-notice-actions">' +
        btn('declineIncoming', '退回', 'plain') +
        btn('acceptIncoming', '接手任务', 'primary') +
        '</div></div>'
      );
    if (!current.items.length) {
      if (editable(current) && !current.done)
        return (
          '<div class="mw-notice"><div class="mw-notice-body"><b>' +
          (current.spec?.final
            ? '需求文档已定稿，可直接结束或继续安排分工'
            : current.spec
              ? '需求文档尚未定稿'
              : '任务尚未安排执行') +
          '</b></div><div class="mw-notice-actions">' +
          (current.spec && !current.spec.final
            ? btn('compose', '定稿需求', 'primary') + btn('add', '添加分工', 'plain')
            : current.spec?.final
              ? btn('finish', '结束任务', 'primary') + btn('add', '添加分工', 'plain')
              : btn('add', '添加分工', 'plain') + btn('plan', '从模板添加', 'primary')) +
          '</div></div>'
        );
      return '';
    }
    if (current.transfer) return '';

    if (current.done) {
      const space = resolveTaskSpace(current);
      if (space && !space.merged && isTaskOwner(current)) {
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
        ' 已验收完成' +
        (space?.merged ? '（已合入 ' + esc(space.target) + '）' : '') +
        '</div>'
      );
    }
    const offeredIdx = current.items.findIndex((w) => w.offer && isSelfName(w.offer.to));
    if (offeredIdx >= 0) {
      const w = current.items[offeredIdx];
      return (
        '<div class="mw-notice"><div class="mw-notice-body"><b>邀请你接手「' +
        esc(w.title) +
        '」</b><p>' +
        esc(w.offer.note || w.brief || current.goal) +
        '</p></div><div class="mw-notice-actions">' +
        btn('rejectOffer:' + offeredIdx, '退回', 'plain') +
        btn('receive:' + offeredIdx, '接手工作', 'primary') +
        '</div></div>'
      );
    }
    const blocked = current.items.findIndex(
      (w, k) =>
        w.issue && (isWorkMine(w) || editable(current)) && (focusWork < 0 || k === focusWork),
    );
    if (blocked >= 0)
      return (
        '<div class="mw-notice"><div class="mw-notice-body"><b class="wait">' +
        esc(current.items[blocked].issue) +
        '</b></div><div class="mw-notice-actions">' +
        btn('monitor:' + blocked, '处理异常', 'primary') +
        '</div></div>'
      );
    const questions = current.items
      .map((i, k) =>
        i.question && canReplyQuestion(current, i) && (focusWork < 0 || focusWork === k)
          ? '<div class="mw-notice"><div class="mw-notice-body"><b>' +
            esc(workAssignee(i)) +
            ' 等我回答</b><p>' +
            esc(i.question) +
            '</p></div><div class="mw-notice-actions">' +
            btn((isLocal(i) ? 'inspect:' : 'monitor:') + k, '去回答', 'primary') +
            '</div></div>'
          : '',
      )
      .join('');
    const next = editable(current)
      ? current.items[focusWork] && ready(current, current.items[focusWork])
        ? current.items[focusWork]
        : current.items.find((i) => ready(current, i))
      : null;
    if (next && !questions)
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
    if (questions) return questions;
    const mine = current.items.findIndex(
      (w, j) =>
        active(w) &&
        !w.offer &&
        isWorkMine(w) &&
        (w.feedback || isSelfHumanWork(w)) &&
        (focusWork < 0 || focusWork === j),
    );
    if (mine >= 0) {
      const w = current.items[mine];
      const needStart = !w.feedback && isSelfHumanWork(w) && !w.started && !w.update;
      return (
        '<div class="mw-notice"><div class="mw-notice-body"><b>' +
        esc(w.title + ' · ' + (w.feedback ? '修改意见' : needStart ? '待我开始' : '待我交付')) +
        '</b><p>' +
        esc(w.feedback || w.criteria || current.spec?.criteria || w.title) +
        '</p></div><div class="mw-notice-actions">' +
        (needStart
          ? btn('start:' + mine, '开始工作', 'primary')
          : (isLocal(w) ? btn('inspect:' + mine, '查看执行会话', 'plain') : '') +
            btn('deliver:' + mine, w.feedback ? '重新交付' : '提交成果', 'primary')) +
        '</div></div>'
      );
    }
    if (state(current) === '待验收')
      return editable(current)
        ? '<div class="mw-notice"><div class="mw-notice-body"><b>全部产物已提交，等我验收</b></div><div class="mw-notice-actions">' +
            btn('review', '开始验收', 'primary') +
            '</div></div>'
        : '<div class="mw-notice is-running"><div class="mw-notice-body"><b>全部产物已提交，等待负责人 ' +
            esc(taskOwnerName(current)) +
            ' 验收</b></div></div>';
    const runningItems = current.items
      .map((w, k) => ({ w, k }))
      .filter(({ w }) => active(w) && !w.offer);
    if (runningItems.length) {
      const first = runningItems[0];
      const localFirst = runningItems.find(({ w }) => isLocal(w));
      const actor = workAssignee(first.w);
      const title =
        runningItems.length === 1
          ? syncLabel(first.w).includes('待同步')
            ? '等待' + workOwnerName(first.w) + '本机同步「' + first.w.title + '」'
            : first.w.feedback
              ? actor + ' 正在按修改意见返工「' + first.w.title + '」'
              : awaitingStart(first.w)
                ? '等待 ' + actor + ' 开始「' + first.w.title + '」'
                : actor + ' 正在执行「' + first.w.title + '」'
          : runningItems.length + ' 项分工进行中';
      const sub =
        runningItems.length === 1
          ? [syncLabel(first.w), first.w.update].filter(Boolean).join(' · ') ||
            (first.w.feedback
              ? '等待 ' + workOwnerName(first.w) + ' 修改并重新交付；可在下方留言或查看分工。'
              : '当前无需你处理，等待对方交付；可在下方留言补充或查看进展。')
          : runningItems.map(({ w }) => w.title + '（' + workAssignee(w) + '）').join('、');
      return (
        '<div class="mw-notice is-running"><div class="mw-notice-body"><b>' +
        esc(title) +
        '</b><p>' +
        esc(sub) +
        '</p></div><div class="mw-notice-actions">' +
        (localFirst
          ? btn('inspect:' + localFirst.k, '查看执行会话', 'plain')
          : btn('monitor:' + first.k, '查看分工', 'plain')) +
        '</div></div>'
      );
    }
    const offered = current.items.findIndex((w) => w.offer);
    if (offered >= 0) {
      const w = current.items[offered];
      return (
        '<div class="mw-notice"><b>等待 ' +
        esc(w.offer.to) +
        ' 接手「' +
        esc(w.title) +
        '」</b>' +
        btn('monitor:' + offered, '查看分工', 'plain') +
        '</div>'
      );
    }
    return '';
  }

  function changeWorker(t, i, to, note) {
    const resolvedTo = normalizeAssignee(to);
    const previousOwner = workAssignee(i);
    if (i.localWorkId)
      document.dispatchEvent(
        new CustomEvent('lingee:work-updated', {
          detail: { task: { ...t, done: true }, work: { ...i }, revision: '' },
        }),
      );
    Object.assign(i, {
      who: resolvedTo,
      started: false,
      update: '',
      assignedBy: account(),
      assignedByName: currentName(),
      brief: note,
      question: '',
      chat: [],
      history: [],
      localWorkId: null,
    });
    startLocal(t, i);
    t.messages.push([
      currentName(),
      i.offer
        ? '已接手' + previousOwner + '转交的「' + i.title + '」'
        : '「' +
          i.title +
          '」已转交给' +
          (isLocal(i) ? i.who + ' · ' + currentName() + '本机' : workAssignee(i)),
      { event: true, time: stamp() },
    ]);
  }
  function monitor(t) {
    const w = t.items[index];
    const upstream = inputs(t, w).filter((x) => x.result);
    const basis = w.baseBody || t.goal;
    const row = (label, value) =>
      value ? '<dt>' + esc(label) + '</dt><dd>' + esc(value) + '</dd>' : '';
    const description = w.instructions ?? (w.brief !== basis ? w.brief : '');
    const waiting = missing(t, w)
      .map((x) => x.title)
      .join('、');
    const s = status(t, w);
    const mineWork = canOperateWork(t, w);
    const canManage = editable(t);
    const needStart = mineWork && isSelfHumanWork(w) && !w.started && !w.update && !w.feedback;
    const isOfferRecipient = Boolean(w.offer && isSelfName(w.offer.to));
    return (
      '<div class="mw-line mw-parent">' +
      btn('tab:0', icon('back') + '<span>返回 ' + esc(t.title) + '</span>', 'mw-back-link') +
      '</div>' +
      '<div class="mw-line mw-detail-head"><h2>' +
      esc(w.title) +
      '</h2><span class="mw-badge ' +
      statusTone(s) +
      '">' +
      esc(s) +
      '</span></div>' +
      '<div class="mw-line mw-work-meta"><span>处理人：' +
      esc(workAssignee(w)) +
      '</span>' +
      (w.waiting && canManage
        ? btn('assign:' + index, '调整安排', 'link end')
        : !w.waiting && isLocal(w) && !t.transfer
          ? btn('inspect:' + index, '查看会话', 'link end')
          : '') +
      '</div><dl class="mw-facts">' +
      row('工作内容', description && description !== w.title ? description : '') +
      row('验收标准', w.criteria || (basis !== t.title ? basis : '')) +
      (w.waiting && waiting ? row('等待交付', waiting) : '') +
      row('中断原因', w.issue) +
      row('待确认', w.question) +
      row('修改意见', w.feedback) +
      row('最新进展', !w.result && w.update) +
      row('交付成果', w.result) +
      upstream.map((x) => row(x.title + '成果', x.result)).join('') +
      row('开发分支', workItemBranch(t, w)) +
      '</dl>' +
      (basis !== t.title && basis !== description && w.criteria && basis !== w.criteria
        ? '<details><summary>任务需求' +
          (w.version ? ' V' + esc(w.version) : '') +
          '</summary><p>' +
          esc(basis) +
          '</p></details>'
        : '') +
      deliveries(w)
        .map(
          (r, j) =>
            '<details><summary>第 ' +
            (j + 1) +
            ' 轮交付 · ' +
            esc(r.by) +
            '</summary><p>' +
            esc(r.note) +
            '</p></details>',
        )
        .join('') +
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
            (active(w) && unresolved(n)
              ? isLocal(w)
                ? btn('applyNote:' + j, '补充到当前执行', 'plain')
                : mineWork
                  ? btn('ack:' + j, '确认已知悉', 'plain')
                  : canManage && !isMachine(w.who)
                    ? btn('ack:' + j, '模拟已知悉', 'plain') +
                      btn('take:' + j, '模拟带入会话', 'link')
                    : ''
              : '') +
            '</div>',
        )
        .join('') +
      (w.question && !isLocal(w) && canReplyQuestion(t, w) ? replyForm(w) : '') +
      (t.done || t.transfer || w.waiting
        ? ''
        : isOfferRecipient
          ? '<div class="mw-note">邀请你接手此项工作<p>' +
            esc(w.offer.note) +
            '</p>' +
            btn('receive:' + index, '接手工作', 'primary') +
            btn('rejectOffer:' + index, '退回', 'plain') +
            '</div>'
          : w.offer && (canManage || mineWork)
            ? '<div class="mw-note">等待 ' +
              esc(w.offer.to) +
              ' 接手<p>' +
              esc(w.offer.note) +
              '</p>' +
              (mineWork ? btn('cancelOffer:' + index, '撤回') : '') +
              '</div>'
            : w.issue && (mineWork || canManage)
              ? btn('retry:' + index, mineWork ? '重试执行' : '模拟恢复并重试', 'primary')
              : w.result && canManage
                ? btn('revise:' + index, '批注并退回', 'plain')
                : !w.result && mineWork
                  ? '<div class="mw-line mw-tools mw-submit">' +
                    (w.question
                      ? isLocal(w)
                        ? btn('inspect:' + index, '在会话中回答', 'primary')
                        : ''
                      : needStart
                        ? btn('start:' + index, '开始工作', 'primary')
                        : btn(
                            'deliver:' + index,
                            w.feedback ? '重新交付' : '提交成果',
                            'primary',
                          )) +
                    (!needStart ? btn('updateProgress:' + index, '更新进展') : '') +
                    btn('direct:' + index, '补充要求') +
                    btn('handoff:' + index, '转交工作') +
                    '</div>'
                  : !w.result && canManage && !w.waiting
                    ? btn('direct:' + index, '补充要求', 'plain')
                    : '')
    );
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
  function dialogHeader(title, actions = '') {
    return (
      '<header><h2 id="mw-dialog-title">' +
      esc(title) +
      '</h2>' +
      actions +
      '<button type="button" data-do="close" aria-label="关闭">' +
      icon('close') +
      '</button></header>'
    );
  }
  function preview(file) {
    if (!file) return;
    const dialog = root.querySelector('dialog');
    const sources = (file.sources || [])
      .map((j) => btn('origin:' + j, '讨论 #' + (j + 1), 'link'))
      .join('');
    dialog.innerHTML =
      dialogHeader(file.name, download(file.name, file.body)) +
      '<div class="mw-dialog-body"><div class="mw-preview">' +
      esc(file.body) +
      '</div>' +
      (sources
        ? '<div class="mw-preview-sources"><small>来源讨论</small>' + sources + '</div>'
        : '') +
      '</div>';
    dialog.showModal();
    dialog.scrollTop = 0;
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
          '<details class="mw-output-more"><summary aria-label="更多产物操作" title="更多操作">•••</summary><div class="mw-row-actions">' +
          download(file.name, file.body) +
          '</div></details></div></div>'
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
      '<div class="mw-brief"><label>流程模板<select aria-label="流程模板" name="template">' +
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
  const suggestions = [
    ['开发实现', '张工'],
    ['测试用例', '测试专家'],
    ['联调验证', '赵琳'],
  ];
  function compose(t) {
    const candidates = t.messages
      .map(([who, msg, m = {}], j) => ({ who, msg, j, m }))
      .filter(
        ({ who, msg, m, j }) =>
          j >= (t.spec?.through || 0) &&
          !m.event &&
          !t.context.includes(msg) &&
          !/^已交付「/.test(msg) &&
          !t.spec?.body.includes(msg),
      );
    const questions = candidates.filter((x) => /[？?]/.test(x.msg));
    const statements = candidates.filter((x) => !questions.includes(x));
    const base = [
      t.spec?.body || (/[?？]/.test(t.goal) ? '## 讨论背景\n' : '## 目标\n') + t.goal,
      ...t.context.filter((x) => !t.spec?.body.includes(x)),
      ...(t.materials || []).filter((x) => !t.spec?.body.includes(x)).map((x) => '参考资料 · ' + x),
    ].join('\n');
    const choices = statements
      .map(
        ({ who, msg, j, m }) =>
          '<label><input type="checkbox" name="source" value="' +
          j +
          '" ' +
          (who === '我' && !m.reply && !/^[@＠]/.test(msg) && !t.items.some((w) => linked(w, j))
            ? 'checked'
            : '') +
          '> ' +
          esc(who) +
          ' · ' +
          esc(msg) +
          '</label>',
      )
      .join('');
    const roles = ['我', ...otherMembers(), ...agents, ...teams];
    const plan = suggestions
      .map(
        ([name, who], k) =>
          '<div class="mw-plan"><input type="checkbox" aria-label="启用' +
          name +
          '" name="step" value="' +
          k +
          '" checked><input aria-label="分工名称' +
          k +
          '" name="title' +
          k +
          '" value="' +
          name +
          '"><select aria-label="处理人' +
          k +
          '" name="person' +
          k +
          '">' +
          roles
            .map(
              (x) =>
                '<option ' +
                ((isSelfName(who) ? '我' : who) === x ? 'selected' : '') +
                '>' +
                x +
                '</option>',
            )
            .join('') +
          '</select></div>',
      )
      .join('');
    modal(
      version(t) ? '变更需求 · V' + (version(t) + 1) : '整理讨论 · 生成需求文档',
      '<div class="mw-brief">' +
        (choices ? '<b>纳入需求的讨论</b>' + choices : '') +
        (questions.length
          ? '<details open><summary class="wait">待确认 · 不自动写入正文</summary>' +
            questions.map((x) => '<p>' + esc(x.msg) + '</p>').join('') +
            '</details>'
          : '') +
        '<label>需求正文<textarea name="text" required>' +
        esc(base) +
        '</textarea></label><label>验收标准<textarea required name="criteria" placeholder="填写可验证的预期结果">' +
        esc(t.spec?.criteria || t.criteria || (/[?？]/.test(t.goal) ? '' : t.goal)) +
        '</textarea></label>' +
        (!t.items.length
          ? '<details><summary>定稿后安排分工</summary><label><input type="checkbox" name="start">同时启动所选分工</label><b>开发与用例并行</b>' +
            plan +
            '<label>联调依赖<select aria-label="联调依赖" name="deps"><option value="both">全部已选前置工作</option><option value="0">仅开发实现</option><option value="1">仅测试用例</option></select></label></details>'
          : '<b>受影响的工作 · 勾选后重新核对</b>' +
            t.items
              .map(
                (w, k) =>
                  '<label><input type="checkbox" name="impact" checked value="' +
                  k +
                  '" ' +
                  (w.waiting ? 'disabled' : '') +
                  '> ' +
                  esc(w.title) +
                  ' · ' +
                  esc(workAssignee(w)) +
                  ' · ' +
                  '<span>' +
                  (w.waiting ? '启动时同步' : w.result ? '退回重交' : '同步执行') +
                  '</span>' +
                  '</label>',
              )
              .join('')) +
        '<p role="alert"></p></div>',
      t.items.length ? '确认并同步' : '确认定稿',
    );
    const form = root.querySelector('dialog form');
    const impacts = [...form.querySelectorAll('input[name="impact"]')];
    function syncImpact() {
      const selected = impacts.filter((box) => box.checked).map((box) => t.items[box.value]);
      const linked = new Set(downstream(t, selected));
      for (const box of impacts) {
        const work = t.items[box.value];
        if (work.waiting) continue;
        box.disabled = linked.has(work);
        box.parentElement.querySelector('span').textContent = box.disabled
          ? '等待上游重交后复核'
          : !box.checked
            ? '保留原工作'
            : work.result
              ? '退回重交'
              : '同步执行';
      }
    }
    impacts.forEach((box) => box.addEventListener('change', syncImpact));
    syncImpact();
    form.elements.start?.addEventListener('change', (e) => {
      form.querySelector('footer .primary').textContent = e.target.checked
        ? '定稿并启动分工'
        : '确认定稿';
    });
    if (!version(t) && !t.items.length)
      form
        .querySelector('footer .primary')
        .insertAdjacentHTML(
          'beforebegin',
          '<button type="submit" class="plain" data-draft>保存草稿</button>',
        );
    function sync() {
      const selected = new FormData(form).getAll('source').map((j) => '• ' + t.messages[j][1]);
      const field = form.elements.text;
      const before = field.dataset.appended || '';
      const body = before ? field.value.replace(before, '') : field.value;
      const after = selected.length
        ? '\n\n## ' + (version(t) ? '变更内容' : '业务规则') + '\n' + selected.join('\n')
        : '';
      field.value = body + after;
      field.dataset.appended = after;
    }
    sync();
    form.addEventListener('change', (e) => {
      if (e.target.name === 'source') sync();
    });
  }
  function publish(t, data, get, button, form) {
    const draft = button?.hasAttribute('data-draft');
    const start = !draft && !t.items.length && data.has('start');
    const selected = data.getAll('step').map(Number);
    const warn = (msg) => {
      form.querySelector('[role=alert]').textContent = msg;
      return false;
    };
    if (start && (!selected.length || selected.some((k) => !get('title' + k))))
      return warn('请选择分工并填写名称');
    if (
      start &&
      selected.includes(2) &&
      get('deps') !== 'both' &&
      !selected.includes(Number(get('deps')))
    )
      return warn('请先选择对应的前置工作');
    const old = t.spec,
      v = version(t);
    if (v && old.body === get('text') && old.criteria === get('criteria'))
      return warn('需求内容和验收标准没有变化');
    if (v) (t.versions ??= []).unshift({ ...old, version: v });
    const sources = [
      ...new Set([...(old?.sources || []), ...data.getAll('source').map(Number)]),
    ].filter((j) => get('text').includes(t.messages[j][1]));
    t.requirement = true;
    t.spec = {
      body: get('text'),
      criteria: get('criteria'),
      publishedAt: t.messages.length,
      version: draft ? 0 : v + 1,
      final: !draft,
      sources,
      through: draft ? 0 : t.messages.length,
    };
    if (!draft) {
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
          w.checkedVersion = v + 1;
          w.version ??= v;
          continue;
        }
        refreshBasis(t, w);
        if (!w.waiting) {
          const note = {
            text: '需求 V' + (v + 1) + '\n' + w.brief + '\n验收标准 · ' + w.criteria,
            kind: '需求 V' + (v + 1),
            by: currentName(),
            status: isMachine(w.who)
              ? '待同步至本机'
              : isSelfHumanWork(w)
                ? '本人已知悉'
                : '待成员确认',
          };
          (w.supplements ??= []).push(note);
          if (isMachine(w.who)) {
            w.update = '';
            syncAssignedSession(t, w);
          }
        }
      }
      if (start)
        for (const k of selected) {
          const depends =
            k === 2
              ? selected
                  .filter((x) => x < 2 && (get('deps') === 'both' || get('deps') === String(x)))
                  .map((x) => 'plan-' + x)
              : [];
          t.items.push({
            ...item(get('title' + k), normalizeAssignee(get('person' + k))),
            uid: 'plan-' + k,
            stage: depends.length ? 1 : 0,
            waiting: true,
            ...(k === 2 && get('deps') !== 'both' ? { depends } : {}),
          });
        }
      advance(t);
    }
    t.messages.push([
      '我',
      draft ? '保存需求草稿' : '需求文档 V' + (v + 1) + ' 已确认',
      { event: true },
    ]);
    tab = start ? 0 : 3;
    return true;
  }
  function panel() {
    const t = current;
    return (
      '<div class="mw-section-title">动态</div>' +
      '<div class="mw-thread mw-room" role="log" aria-label="讨论消息">' +
      activity(t) +
      '</div>' +
      toolbar(t) +
      action() +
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
          if (!i.result && (review || !deliveries(i).length)) return '';
          const fname = i.filename || i.title + '.md';
          const meta =
            (i.filename && i.filename !== i.title + '.md' ? esc(i.title) + ' · ' : '') +
            (i.version
              ? '需求 V' +
                i.version +
                (i.checkedVersion > i.version ? '（V' + i.checkedVersion + ' 无影响）' : '') +
                ' · '
              : '') +
            esc(workAssignee(i));
          const historyHtml = (i.rounds || [])
            .filter((r) => r.original)
            .map(
              (r, v) =>
                '<details class="mw-delivery-history"><summary>第 ' +
                (v + 1) +
                ' 版 · ' +
                (r.comment === '上游成果更新' ? '上游变更前' : '已退回') +
                (r.version ? ' · 需求 V' + r.version : '') +
                '</summary><p>' +
                esc(r.original) +
                '</p><b>修改意见</b><p>' +
                esc(r.comment) +
                '</p></details>',
            )
            .join('');
          if (!i.result)
            return (
              '<div class="mw-delivery-row"><b>' +
              esc(i.title) +
              ' · 历史产物</b>' +
              historyHtml +
              '</div>'
            );
          if (review) {
            return (
              '<div class="mw-note mw-delivery">' +
              '<div class="mw-line"><b>' +
              icon('file') +
              ' ' +
              esc(fname) +
              '</b>' +
              download(fname, i.result) +
              '</div><small>' +
              meta +
              '</small><p>' +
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
            '<details class="mw-output-more"><summary aria-label="更多产物操作" title="更多操作">•••</summary><div class="mw-row-actions">' +
            download(fname, i.result) +
            (editable(current) ? btn('revise:' + j, '批注并退回', 'link') : '') +
            '</div></details></div>' +
            historyHtml +
            '</div>'
          );
        })
        .join('')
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
    if (
      work &&
      op === 'deliver' &&
      canOperateWork(current, work) &&
      !work.result &&
      !work.question
    ) {
      mode = 'deliver';
      complete(work);
    }
  });
  document.addEventListener('lingee:work-answer', ({ detail: { id, text } }) => {
    const work = locate(id);
    if (!work?.question || !canReplyQuestion(current, work)) return;
    current.messages.push([work.who, work.question], [currentName(), text, { time: stamp() }]);
    work.question = '';
    save();
  });
  document.addEventListener('lingee:work-session-msg', ({ detail: { id, prompt, response } }) => {
    const task = tasks.find((t) => t.items.some((i) => i.localWorkId === id && isLocal(i)));
    if (!task) return;
    const work = task.items.find((i) => i.localWorkId === id && isLocal(i));
    if (!work) return;
    work.chat ??= [];
    work.chat.push(['我', prompt, stamp()]);
    if (response) work.chat.push([work.who || '智能体', response, stamp()]);
    save();
  });
  document.addEventListener('lingee:apply-work-notes', ({ detail: { id, op } }) => {
    const work = locate(id);
    if (!work || !isLocal(work) || !canOperateWork(current, work) || work.result) return;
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
    if (!payload || !canAccessMyWork()) return;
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
      drawerWork = -1;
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
  function replyForm(i) {
    return (
      '<form class="mw-chat mw-session"><b>' +
      esc(i.question) +
      '</b><textarea name="text" required rows="2" placeholder="回复到任务讨论"></textarea><button class="primary" type="submit" disabled>回复到讨论</button></form>'
    );
  }
  function closeDrawer() {
    quickPanel = '';
    drawerWork = -1;
    render();
    root
      .querySelector('[data-do="quick:' + tasks.indexOf(current) + '"]')
      ?.focus({ preventScroll: true });
  }
  function taskDrawer(t) {
    const title =
      quickPanel === 'answer' ? '回答问题' : quickPanel === 'products' ? '交付产物' : '工作进展';
    const w = t.items[index];
    let body = '';
    if (quickPanel === 'products') body = productsSection(t);
    else if (quickPanel === 'answer' && w?.question) {
      body =
        '<div class="mw-work-meta">' + esc(w.title) + ' · ' + esc(w.who) + '</div>' + replyForm(w);
    } else {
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
              (syncLabel(work) ? '<p>' + esc(syncLabel(work)) + '</p>' : '') +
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
  function sessionDrawer(t) {
    if (drawerWork < 0 || !t?.items[drawerWork]) return '';
    const w = t.items[drawerWork];
    const s = status(t, w);
    const branch = workItemBranch(t, w);
    const agentName = w.who || '智能体';
    const logs = w.chat || [];
    const supplements = w.supplements || [];
    return (
      '<div class="mw-drawer-backdrop" data-do="closeDrawer"></div>' +
      '<section class="mw-drawer" role="dialog" aria-label="执行会话">' +
      '<header class="mw-drawer-head">' +
      '<div class="mw-drawer-title">' +
      face(agentName) +
      '<div><h3>' +
      esc(w.title) +
      '</h3><div class="mw-drawer-sub"><span>' +
      esc(t.title) +
      '</span><span>·</span><span>' +
      esc(w.who ? workAssignee(w) : '待指定') +
      '</span>' +
      (branch ? '<span>·</span><span>' + esc(branch) + '</span>' : '') +
      '</div></div></div>' +
      '<div class="mw-drawer-actions">' +
      '<span class="mw-badge ' +
      statusTone(s) +
      '">' +
      esc(s) +
      '</span>' +
      btn(
        'popout:' + drawerWork,
        '<svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M9.5 2.5h4v4M13.5 2.5l-6 6M6.5 3.5H3.5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-3" stroke="currentColor" stroke-width="1.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg><span>独立窗口打开</span>',
        'plain',
      ) +
      btn('closeDrawer', '✕', 'mw-drawer-close') +
      '</div></header>' +
      '<div class="mw-drawer-body">' +
      '<div class="mw-drawer-context">' +
      '<b>执行依据</b><p>' +
      esc(w.brief || t.goal) +
      '</p>' +
      (w.criteria ? '<b>验收标准</b><p>' + esc(w.criteria) + '</p>' : '') +
      '</div>' +
      '<div class="mw-drawer-stream">' +
      '<div class="mw-bubble">' +
      face(agentName) +
      '<div class="mw-content"><small><b>' +
      esc(agentName) +
      '</b></small><div class="mw-body">' +
      esc(
        w.result
          ? '已完成「' + w.title + '」并提交成果：\n' + w.result
          : w.question
            ? '执行到关键节点，需要你确认：\n' + w.question
            : w.feedback
              ? '本轮修改要求 · ' + w.feedback
              : '正在按任务目标与依据推进「' +
                w.title +
                '」。你可以在下方直接追问或补充要求，确认无误后点击「提交成果」完成交付。',
      ) +
      '</div></div></div>' +
      supplements
        .map(
          (n, j) =>
            '<div class="mw-bubble mine">' +
            face(n.by || '我') +
            '<div class="mw-content"><small><b>' +
            esc(n.by || '我') +
            '</b>　' +
            esc(n.kind || '补充要求') +
            ' · ' +
            esc(n.status) +
            '</small><div class="mw-body">' +
            esc(n.kind && n.text.startsWith(n.kind + '\n') ? n.text.slice(n.kind.length + 1) : n.text) +
            (active(w) && canOperateWork(t, w) && unresolved(n)
              ? '<div class="mw-drawer-note-actions">' +
                btn('applyNoteDrawer:' + j, '带入当前执行', 'link') +
                '</div>'
              : '') +
            '</div></div></div>',
        )
        .join('') +
      logs
        .map(
          ([who, msg, time]) =>
            '<div class="mw-bubble ' +
            (isSelfName(who) ? 'mine' : '') +
            '">' +
            face(who) +
            '<div class="mw-content"><small><b>' +
            esc(who) +
            '</b>' +
            (time ? '　' + esc(time) : '') +
            '</small><div class="mw-body">' +
            esc(msg) +
            '</div></div></div>',
        )
        .join('') +
      '</div></div>' +
      (t.done || w.result || !canOperateWork(t, w)
        ? ''
        : '<form class="mw-drawer-form">' +
          '<textarea name="text" rows="2" maxlength="1200" placeholder="在当前执行会话中追问或补充指令…"></textarea>' +
          '<div class="mw-line">' +
          btn('updateProgress:' + drawerWork, '更新进展', 'link') +
          btn('deliver:' + drawerWork, w.feedback ? '重新交付' : '提交成果', 'plain') +
          '<button type="submit" class="primary end">发送</button>' +
          '</div></form>') +
      '</section>'
    );
  }
  function render() {
    if (tab === 6 && !current?.items[index]) tab = 0;
    if (detail || !current || (quickPanel === 'answer' && !current.items[index]?.question))
      quickPanel = '';
    const drawerItem = current?.items[drawerWork];
    if (!drawerItem || drawerItem.waiting || !isLocal(drawerItem) || current.transfer)
      drawerWork = -1;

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
      (layout === 'list'
        ? '<div class="shared-select-host mw-list-status"><select name="listStatus" aria-label="任务状态"><option value="">全部状态</option>' +
          taskGroups
            .map(
              ([key, label]) =>
                '<option value="' +
                key +
                '" ' +
                (key === listStatus ? 'selected' : '') +
                '>' +
                label +
                '</option>',
            )
            .join('') +
          '</select></div>'
        : '') +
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
          btn(
            'back',
            icon('back') + (layout === 'list' ? '返回列表' : '返回看板'),
            'mw-back-link',
          ) +
          (t.code ? '<small>' + esc(t.code) + '</small>' : '') +
          '<div class="mw-header-actions end">' +
          mentionCenter() +
          '</div></div>' +
          '<div class="mw-columns with-rail"><article>' +
          (tab === 6
            ? monitor(t)
            : '<div class="mw-line mw-detail-head"><h2>' +
              esc(t.title) +
              '</h2>' +
              headMore(t) +
              '</div>' +
              taskMeta(t) +
              panel()) +
          '</article>' +
          rail(t) +
          '</div>'
        : header +
          '<div class="mw-board' +
          (layout === 'list' ? ' mw-list' : '') +
          '">' +
          board(spaces) +
          '</div>') +
      (quickPanel ? taskDrawer(t) : sessionDrawer(t)) +
      '</div><dialog role="dialog" aria-labelledby="mw-dialog-title"></dialog>';
    initSelectDropdowns(root.querySelectorAll('select'));
    if (quickPanel || drawerWork >= 0) {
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
  const samples = [
    '额度按订单所属组织计算，不跨组织抵扣。',
    '取消订单时，仅释放该订单实际占用的额度。',
    '重复提交相同订单号，不重复扣减额度。',
  ];
  function modal(title, body, label, withMerge = false) {
    const el = root.querySelector('dialog');
    el.innerHTML =
      '<form>' +
      dialogHeader(title) +
      '<div class="mw-dialog-body">' +
      body +
      '</div><footer>' +
      btn('close', '取消', 'plain') +
      (withMerge
        ? '<button type="submit" class="plain" data-review-mode="defer">暂不合并，先验收</button><button type="submit" class="primary" data-review-mode="merge">'
        : '<button type="submit" class="primary">') +
      label +
      '</button></footer></form>';
    const selects = el.querySelectorAll('select');
    selects.forEach((select) => select.parentElement.classList.add('shared-select-host'));
    initSelectDropdowns(selects);
    if (!el.open) el.showModal();
    el.querySelector('input[name=name],input[name=work]:enabled,textarea[name=text]')?.focus({
      preventScroll: true,
    });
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
    if (work.waiting || work.issue || work.question || work.result) return;
    if (!canOperateWork(current, work) || work.offer) return;
    const previous = deliveries(work).at(-1);
    const unconfirmed = (work.supplements || []).filter(
      (n) => unresolved(n) && /^需求 V\d+/.test(n.text),
    );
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
        '<div class="mw-note"><b>完成条件</b><p>' +
        esc(work.criteria || current.spec?.criteria || current.criteria || current.goal) +
        '</p>' +
        (work.feedback ? '<b>修改意见</b><p>' + esc(work.feedback) + '</p>' : '') +
        '</div>' +
        (work.feedback
          ? inputs(current, work)
              .filter((x) => x.result)
              .map(
                (x) =>
                  '<details><summary>上游产物 · ' +
                  esc(x.filename || x.title) +
                  '</summary><p class="mw-note">' +
                  esc(x.result) +
                  '</p></details>',
              )
              .join('')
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
        '<label>成果名称<input required name="filename" value="' +
        esc(previous?.filename || work.title + '.md') +
        '"></label><label>导入文本成果<input type="file" name="artifact" accept=".md,.txt,.csv,.json"></label><small role="status"></small><label>交付内容<textarea required name="text" placeholder="填写本次交付内容，或导入文本成果">' +
        esc(previous || isSelfHumanWork(work) ? '' : sampleResult(current, work)) +
        '</textarea></label>' +
        (others.length
          ? '<p>等待同一步的工作交付 · ' + esc(others.map((x) => x.title).join('、')) + '</p>'
          : '') +
        (later
          ? '<p>后续工作已启动，保留现有分工。</p>'
          : '<fieldset><legend>下一步</legend>' +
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
            '</fieldset>'),
      '确认交付',
    );
  }
  function startLocal(task, work) {
    if (!isLocal(work) || !active(work)) return;
    work.localWorkId ??= Date.now().toString(36) + Math.random().toString(36).slice(2);
    if (!syncAssignedSession(task, work))
      document.dispatchEvent(new CustomEvent('lingee:work-supplement', { detail: { task, work } }));
  }
  function advance(t) {
    for (const work of t.items) {
      if (!ready(t, work) || !work.who || work.hold) continue;
      work.waiting = false;
      refreshBasis(t, work);
      if (isMachine(work.who) && work.feedback)
        (work.supplements ??= []).push({
          kind: '上游更新',
          by: currentName(),
          text: work.brief + '\n验收标准 · ' + work.criteria,
          status: '待同步至本机',
        });
      t.messages.push([
        currentName(),
        '「' + work.title + '」已交给' + work.who,
        { event: true, time: stamp() },
      ]);
      startLocal(t, work);
    }
  }
  function arrange(source = '') {
    const t = current;
    const open = t.items.filter((x) => !x.result && !x.waiting);
    const later = open.length && stage(open[0]) < stage(t.items.at(-1));
    const brief = [t.spec?.body || t.goal, source, ...t.context, ...(t.materials || [])];
    modal(
      '新增分工',
      '<b>' +
        esc(t.title) +
        '</b>' +
        workInput() +
        (t.items.length && t.items.some((x) => stage(x) === stage(t.items.at(-1)) && !x.result)
          ? '<fieldset><legend>开始时间</legend>' +
            choice('after', '第 ' + (stage(t.items.at(-1)) + 1) + ' 步全部交付后', true) +
            (later ? choice('now', '立即开始，与第 ' + (stage(open[0]) + 1) + ' 步并行') : '') +
            choice('parallel', '与「' + t.items.at(-1).title + '」并行') +
            '</fieldset>'
          : '') +
        picker('who', '交给谁处理', '我', true) +
        '<label>工作依据<textarea required name="text">' +
        esc([...new Set(brief.filter(Boolean))].join('\n')) +
        '</textarea></label>' +
        '<label>验收标准<textarea name="criteria" maxlength="1200">' +
        esc(t.spec?.criteria || t.criteria || '') +
        '</textarea></label>',
      '确认分配',
    );
  }
  function inviteFields(members = []) {
    return (
      '<fieldset class="mw-checks"><legend>邀请成员</legend><div class="mw-check-row">' +
      otherMembers()
        .concat(agents)
        .map(
          (a) =>
            '<label><input type="checkbox" name="invite" value="' +
            a +
            '" ' +
            (members.includes(a) ? 'checked disabled' : '') +
            '>' +
            a +
            '</label>',
        )
        .join('') +
      '</div></fieldset>'
    );
  }
  root.addEventListener('change', (event) => {
    if (event.target.closest('dialog') && mode === 'review') {
      syncReview();
      return;
    }
    if (['scope', 'relation', 'listStatus'].includes(event.target.name)) {
      if (event.target.name === 'scope') scope = event.target.value;
      else if (event.target.name === 'listStatus') listStatus = event.target.value;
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
      const box = event.target.form.querySelector('[data-pick]');
      if (!box) return;
      const value = event.target.value;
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
    if (pop && !e.target.closest('.mw-chat')) pop.hidden = true;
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
      root.querySelector('.mw-chat textarea').focus();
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
      root.querySelector('dialog')?.close();
      jumpMessage = Number(k);
      detail = true;
      tab = 1;
      render();
      return;
    }
    if (op === 'applyNote' || op === 'applyNoteDrawer') {
      const work = current.items[op === 'applyNoteDrawer' ? drawerWork : index],
        note = work?.supplements?.[k];
      if (
        !work ||
        !note ||
        !isLocal(work) ||
        !canOperateWork(current, work) ||
        !active(work) ||
        !unresolved(note)
      )
        return;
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
      const mine = canOperateWork(current, work);
      note.status = mine ? '本人已知悉' : op === 'ack' ? '成员已知悉' : '成员已带入会话';
      current.messages.push([
        mine ? currentName() : work.who,
        (mine ? '' : '模拟反馈 · ') + note.status + '「' + work.title + '」',
        { event: true, time: stamp() },
      ]);
      save();
      return;
    }
    if (op === 'spec') return preview(specEntry(current, k));
    if (op === 'output') {
      const w = current.items[Number(k)];
      return preview({ name: w.filename || w.title + '.md', body: w.result });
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
      drawerWork = -1;
      render();
      root
        .querySelector('[data-do="open:' + tasks.indexOf(current) + '"]')
        ?.focus({ preventScroll: true });
      return;
    }
    if (op === 'clearFilters') {
      query = scope = relation = listStatus = '';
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
    if (op === 'popout') {
      const wIdx = Number(k);
      const work = current?.items[wIdx];
      drawerWork = -1;
      if (!work || !isLocal(work) || work.waiting) {
        render();
        return;
      }
      work.localWorkId ??= Date.now().toString(36) + Math.random().toString(36).slice(2);
      const space = resolveTaskSpace(current);
      const branch = workItemBranch(current, work);
      save();
      document.dispatchEvent(
        new CustomEvent('lingee:open-work-session', {
          detail: { task: current, work, space, branch },
        }),
      );
      return;
    }
    if (op === 'quick') {
      current = tasks[k];
      if (!current) return;
      const next = shortcut(current);
      op = next.op;
      index = next.work ? current.items.indexOf(next.work) : 0;
      if (op !== 'open') k = next.work ? String(index) : undefined;
      focusWork = -1;
      drawerWork = -1;
      if (['products', 'monitor', 'answer'].includes(op)) {
        quickPanel = op;
        render();
        root
          .querySelector(
            op === 'answer' ? '.mw-session textarea' : '.mw-quick-panel .mw-drawer-close',
          )
          ?.focus({ preventScroll: true });
        return;
      }
    }
    if (op === 'open') {
      drawerWork = -1;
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

    if (
      ['start', 'updateProgress', 'handoff', 'deliver'].includes(op) &&
      (!canOperateWork(t, i) || !active(i) || i.offer)
    )
      return;
    if (['review', 'revise', 'transfer'].includes(op) && !editable(t)) return;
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
    if (op === 'acceptIncoming' || op === 'declineIncoming') {
      const isTransferRecipient = Boolean(t.transfer && isSelfName(t.transfer.to));
      if (!t.incoming && !isTransferRecipient) return;
      delete t.incoming;
      if (isTransferRecipient) delete t.transfer;
      if (op === 'acceptIncoming') {
        t.owner = currentName();
        t.ownerId = account();
        if (!detail) toast('已接手「' + t.title + '」', 'success');
      }
      t.messages.push([
        currentName(),
        op === 'acceptIncoming' ? '接手任务，保留已有分工' : '退回负责人邀请',
        { event: true, time: stamp() },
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
      return;
    }
    if (op === 'handoff')
      return modal(
        '转交工作',
        '<b>' +
          esc(i.title) +
          '</b>' +
          picker('who', '接手方', '') +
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
      if (!i?.offer || t.done || t.transfer || !active(i)) return;
      const to = i.offer.to;
      if (op === 'cancelOffer' ? !isWorkMine(i) : !isSelfName(to)) return;
      if (op === 'receive') changeWorker(t, i, to, i.offer.note);
      else
        t.messages.push([
          currentName(),
          (op === 'cancelOffer' ? '撤回转交' : '退回转交') + ' · ' + i.title,
          { event: true, time: stamp() },
        ]);
      delete i.offer;
      save();
      return;
    }
    if (op === 'material') return modal('添加资料', field('资料内容或链接'), '添加');
    if (op === 'reply' || op === 'unquote') {
      drafts.set(t, {
        ...drafts.get(t),
        reply: op === 'reply' ? t.messages[index].slice(0, 2).join(' · ') : '',
      });
      root.querySelector('.mw-chat').outerHTML = composer(t);
      root.querySelector('.mw-chat textarea').focus();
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
          '<small>补充内容同步到讨论，成员自行确认，定稿保持不变。</small><p role="alert"></p>',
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
      return arrange(t.messages[index].slice(0, 2).join(' · '));
    }
    if (op === 'transfer')
      return modal(
        '变更负责人',
        '<b>' +
          esc(t.title) +
          '</b>' +
          choose(otherMembers(), '新负责人') +
          field('交接说明', t.goal) +
          '<p>对方接手后负责整项任务及验收，已有分工不变。</p>',
        '发起转交',
      );
    if (op === 'withdraw' && t.transfer && isTaskOwner(t)) {
      tab = 0;
      t.messages.push([currentName(), '已撤回转交', { event: true, time: stamp() }]);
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
          '<label>标题<input name="name" autocomplete="off" maxlength="64" placeholder="留空时取描述首句"></label>' +
          '<label>描述<textarea name="text" maxlength="1200" placeholder="' +
          (req ? '描述任务目标和期望的结果' : '描述想讨论的问题') +
          '"></textarea></label>' +
          '<p role="alert" class="wait"></p><div class="mw-fields">' +
          (req
            ? '<label>交给谁处理<select aria-label="交给谁处理" name="who">' +
              assigneeOptions() +
              '</select></label>'
            : '') +
          (spaces.length
            ? '<label>所属空间<select aria-label="所属空间" name="space"><option value="">无空间</option>' +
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
          (req
            ? '<details><summary>更多选项</summary><label>验收标准<input name="criteria" autocomplete="off" placeholder="选填，留空沿用任务目标"></label></details>'
            : '') +
          '</div>',
        req ? '创建任务' : '发起讨论',
      );
    }
    if (op === 'invite') modal('邀请成员', inviteFields(t.members), '邀请');
    if (op === 'plan' && editable(t)) return planDialog();
    if (op === 'finish') modal('完成任务', '<p>' + esc(t.title) + '</p>', '确认完成');
    if ((op === 'assign' || op === 'inspect') && i.waiting && editable(t)) {
      mode = 'assign';
      return modal(
        '安排工作',
        workInput(i.title) +
          picker('who', '处理人', i.who || '我') +
          '<label>工作依据<textarea required name="text">' +
          esc(i.brief || t.spec?.body || t.goal) +
          '</textarea></label>',
        ready(t, i) ? '确认交接' : '保存安排',
      );
    }
    if (op === 'inspect' || op === 'answer') {
      if (!i.waiting && isLocal(i) && !t.transfer) {
        drawerWork = index;
        render();
        root.querySelector('.mw-drawer-form textarea')?.focus();
        return;
      }
      tab = 6;
      detail = true;
      render();
      if (i.question && canReplyQuestion(t, i)) root.querySelector('.mw-session textarea')?.focus();
      return;
    }
    if (op === 'deliver') complete(i);
    if (op === 'revise') {
      const affected = downstream(t, [i]).filter((w) => !w.waiting);
      modal(
        '退回修改',
        '<b>' +
          esc(i.title) +
          ' · 退回给' +
          esc(workAssignee(i)) +
          '</b>' +
          (affected.length
            ? '<p class="wait">「' +
              esc(affected.map((w) => w.title).join('、')) +
              '」将等待上游重新交付，已有产物保留为历史版。</p>'
            : '') +
          '<p>' +
          esc(i.result) +
          '</p><details><summary>引用部分原文</summary><label>引用原文<input name="excerpt" maxlength="300"></label></details>' +
          field('修改意见') +
          '<small role="alert"></small>',
        '确认退回',
      );
    }
    if (op === 'review') {
      const space = resolveTaskSpace(t);
      if (space && !space.merged) {
        modal(
          '交付验收',
          outputs(true) +
            '<div class="mw-note"><b>代码合并 · ' +
            esc(space.repo) +
            '</b><small>' +
            esc(space.branch + ' → ' + space.target) +
            '（' +
            (space.mergeMode === 'direct' ? '直接合并' : '代码平台 MR/PR') +
            '）</small></div>',
          '验收并合并',
          true,
        );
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
    if (op === 'import')
      modal(
        '从个人会话引用',
        '<b>销售订单 · 额度校验方案（示例）</b>' +
          samples
            .map(
              (s, j) =>
                '<label class="mw-pick"><input type="checkbox" name="quote" value="' +
                j +
                '">' +
                s +
                '</label>',
            )
            .join('') +
          '<p>仅分享选中内容，发布后可在讨论中确认结论。</p><small role="alert"></small>',
        '引用到讨论',
      );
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
      form.elements.text.dispatchEvent(new Event('input', { bubbles: true }));
      form.elements.filename.value = file.name;
      hint.textContent = '已导入正文';
      submit.disabled = false;
    } catch (err) {
      hint.textContent = err.message;
      input.value = '';
      submit.disabled = false;
      form.elements.text.value = '';
    }
  });
  root.addEventListener('submit', (e) => {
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
        const note = {
          text,
          status: isSelfHumanWork(work) ? '本人已知悉' : status,
          source: origin,
        };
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
    if (form.matches('.mw-drawer-form')) {
      const w = t?.items[drawerWork];
      if (!w || !text || !canOperateWork(t, w) || !isLocal(w) || !active(w)) return;
      const agentName = w.who || '智能体';
      const now = stamp();
      let replyText = '';
      w.chat ??= [];
      w.chat.push(['我', text, now]);
      if (w.question) {
        t.messages.push([w.who, w.question], [currentName(), text, { time: now }]);
        w.question = '';
        replyText = '已收到你的确认，继续推进「' + w.title + '」。';
      } else {
        replyText = '已收到补充指令，将在当前「' + w.title + '」执行中按此调整。';
      }
      w.chat.push([agentName, replyText, now]);
      w.localWorkId ??= Date.now().toString(36) + Math.random().toString(36).slice(2);
      document.dispatchEvent(
        new CustomEvent('lingee:work-updated', {
          detail: { task: t, work: w, revision: '', prompt: text, response: replyText },
        }),
      );
      save();
      root.querySelector('.mw-drawer-form textarea')?.focus();
      return;
    }
    if (form.matches('.mw-session')) {
      if (!text || t.done || i.result || !canReplyQuestion(t, i)) return;
      if (i.question) {
        t.messages.push([i.who, i.question], [currentName(), text, { time: stamp() }]);
        i.question = '';
      }
      tab = 1;
      drafts.delete(i);
      if (!detail) toast('已回复到任务讨论', 'success');
      save();
      root.querySelector('.mw-chat textarea')?.focus();
      return;
    }
    if (form.matches('.mw-chat')) {
      if (!text || t.done) return;
      const { target, reply } = drafts.get(t) || {};
      const sender = currentName();
      t.messages.push([
        sender,
        target ? '@' + target + ' ' + text : text,
        { reply, time: stamp() },
      ]);
      const route = get('route');
      if (target && route) {
        const source = t.messages.length - 1;
        if (route === 'start' && editable(t)) {
          if (!isMachine(target)) ensureTaskOwner(t);
          const start = t.items.find(active);
          const step = start ? stage(start) : t.items.length ? stage(t.items.at(-1)) + 1 : 0;
          const work = {
            ...item(text.slice(0, 48), normalizeAssignee(target)),
            brief: text,
            sourceMessage: source,
            stage: step,
            waiting: true,
            depends: [],
          };
          const at = t.items.findIndex((x) => stage(x) > step);
          t.items.splice(at < 0 ? t.items.length : at, 0, work);
          t.requirement = true;
          advance(t);
          if (isMachine(target)) {
            toast('已由本机「' + target + '」开始执行', 'success');
          } else {
            inboxAddMyWorkMention({
              toName: target,
              fromName: sender,
              taskTitle: t.title,
              taskCode: t.code || '',
              messageIndex: source,
              text,
              isAction: true,
            });
            toast('已通知 ' + target + ' 并加入其「待处理」', 'success');
          }
        } else if (route !== 'start') {
          const w = t.items[Number(route)];
          const matched =
            w &&
            active(w) &&
            (isMachine(target)
              ? w.who === target && isLocal(w)
              : w.who === target || (isMachine(w.who) && workOwnerName(w) === target));
          if (matched) {
            const note = { source, text, status: isLocal(w) ? '已补充到执行' : '待成员确认' };
            (w.supplements ??= []).push(note);
            if (isLocal(w)) {
              w.localWorkId ??= Date.now().toString(36);
              document.dispatchEvent(
                new CustomEvent('lingee:work-supplement', { detail: { task: t, work: w, note } }),
              );
              t.messages.push([
                target,
                '已收到，已将补充要求同步到本机「' + w.title + '」执行。',
                { time: stamp(), reply: text, localAgentBy: sender },
              ]);
              toast('已将补充要求同步到本机「' + target + '」执行', 'success');
            } else {
              ensureTaskOwner(t);
              t.messages.push([
                target,
                '已收到，已将补充要求挂入「' + w.title + '」待确认。',
                { time: stamp(), reply: text },
              ]);
              inboxAddMyWorkMention({
                toName: target,
                fromName: sender,
                taskTitle: t.title,
                taskCode: t.code || '',
                messageIndex: source,
                text,
                isAction: true,
              });
              toast('已通知 ' + target + ' 并加入其「待处理」', 'success');
            }
          }
        }
      } else if (agents.includes(target) || teams.includes(target)) {
        const advice = {
          开发专家: '我会先核对现有接口和校验位置，再补充异常处理。可以从这条消息新增分工。',
          测试专家: '建议覆盖正常提交、边界值、重复提交和失败回滚。哪一种情况需要优先验证？',
          架构专家: '建议先确认数据归属和写入边界，再检查并发更新时是否会重复处理。',
          苍穹应用开发团队:
            '收到。建议先明确单据字段、业务规则和验收口径，确认后我们按「需求分析 → 开发实现 → 测试验证」推进，可直接从这里新增分工或交给团队执行。',
          通用应用开发团队:
            '收到。我们可以先梳理接口与页面交互方案，确认范围后按分工并行开发与验证，需要的话可直接分配给我们。',
        };
        t.messages.push([
          target,
          advice[target],
          { time: stamp(), reply: text, localAgentBy: sender },
        ]);
        toast('本机「' + target + '」分析完成，已自动回发到讨论', 'success');
      }
      if (!route && workMembers.includes(target)) {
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
          { time: stamp(), reply: text },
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
        toast('已发送通知给 ' + target + '（仅提醒，不进入待处理）');
      } else if (!route && target === '所有成员') {
        inboxAddMyWorkMention({
          toName: '所有成员',
          fromName: cvCurrentUserName() || '我',
          taskTitle: t.title,
          taskCode: t.code || '',
          messageIndex: t.messages.length - 1,
          text,
          isAction: false,
        });
        toast('已发送通知给所有成员（仅提醒，不进入待处理）');
      }
      drafts.delete(t);
      tab = 1;
      save();
      root.querySelector('.mw-chat textarea').focus();
      return;
    }
    if (mode === 'compose') {
      if (!editable(t) || !publish(t, data, get, e.submitter, form)) return;
    }
    if (mode === 'updateProgress') {
      if (!canOperateWork(t, i) || i.offer || !active(i)) return;
      i.update = text;
      t.messages.push([currentName(), text, { time: stamp(), reply: i.title }]);
    }
    if (mode === 'material') (t.materials ??= []).push(text);
    if (mode === 'start') {
      if (!canOperateWork(t, i) || !active(i) || !isSelfHumanWork(i) || i.offer) return;
      if (isMachine(who)) {
        changeWorker(t, i, who, i.brief || t.goal);
        if (detail) drawerWork = index;
        tab = 1;
      } else {
        i.started = true;
        tab = 6;
        t.messages.push([
          currentName(),
          '开始处理「' + i.title + '」',
          { event: true, time: stamp() },
        ]);
      }
    }
    if (mode === 'handoff') {
      if (!canOperateWork(t, i) || i.offer || !active(i)) return;
      const targetWho = normalizeAssignee(who);
      if (!targetWho || targetWho === i.who || (isSelfHumanWork(i) && isSelfName(targetWho))) {
        form.querySelector('[role=alert]').textContent = '请选择其他处理方';
        return;
      }
      if (isMachine(targetWho) || isSelfName(targetWho)) changeWorker(t, i, targetWho, text);
      else {
        ensureTaskOwner(t);
        i.offer = { to: targetWho, note: text };
        t.messages.push([
          currentName(),
          '邀请' + targetWho + '接手「' + i.title + '」',
          { event: true, time: stamp() },
        ]);
        inboxAddMyWorkMention({
          toName: targetWho,
          fromName: currentName(),
          taskTitle: t.title,
          taskCode: t.code || '',
          messageIndex: t.messages.length - 1,
          text: '邀请你接手「' + i.title + '」：' + text,
          isAction: true,
        });
      }
    }
    if (mode === 'transfer') {
      ensureTaskOwner(t);
      tab = 0;
      t.transfer = { to: who, note: text };
      t.messages.push([
        currentName(),
        '申请转交给' + who + ' · ' + text,
        { event: true, time: stamp() },
      ]);
    }
    if (mode === 'deliver') {
      if (!canOperateWork(t, i) || i.offer || !active(i) || i.question || i.issue) return;
      if (i.feedback && text === deliveries(i).at(-1)?.original) {
        const error = form.querySelector('[role=alert]');
        error.textContent = '与已退回的成果相同，请更新后再交付';
        error.scrollIntoView({ block: 'center' });
        return;
      }
      const next = get('next');
      if (next === 'new') {
        const nextWho = normalizeAssignee(who);
        if (nextWho && !isMachine(nextWho) && !isSelfName(nextWho)) ensureTaskOwner(t);
        const pos = t.items.findIndex((x) => x.waiting && stage(x) === stage(i) + 1);
        if (pos >= 0)
          for (const x of t.items)
            if (x.waiting && stage(x) > stage(i)) {
              if (stage(x) === stage(i) + 1) delete x.depends;
              x.stage++;
            }
        t.items.splice(pos < 0 ? t.items.length : pos, 0, {
          ...item(get('work'), nextWho),
          stage: stage(i) + 1,
          waiting: true,
          criteria: t.spec?.criteria,
        });
      } else if (next.startsWith('pick-')) {
        const nextWho = normalizeAssignee(who);
        if (nextWho && !isMachine(nextWho) && !isSelfName(nextWho)) ensureTaskOwner(t);
        const target = t.items[Number(next.slice(5))];
        Object.assign(target, {
          who: nextWho,
          assignedBy: account(),
          assignedByName: currentName(),
          hold: false,
        });
        t.messages.push([
          i.who,
          '指定' + workAssignee(target) + '处理「' + target.title + '」',
          { event: true, time: stamp() },
        ]);
      } else if (next === 'hold') {
        for (const x of t.items) if (x.waiting && stage(x) === stage(i) + 1) x.hold = true;
        t.messages.push([i.who, '下一步交回负责人安排', { event: true, time: stamp() }]);
      }
      if (get('ackVersion'))
        for (const n of i.supplements || [])
          if (unresolved(n) && /^需求 V\d+/.test(n.text)) n.status = '交付时已核对';
      drawerWork = -1;
      i.deliveredAt = t.messages.length;
      i.result = text;
      i.filename = get('filename') || i.title + '.md';
      i.version ??= version(t);
      delete i.offer;
      if (i.feedback && isLocal(i))
        (i.chat ??= []).push([i.who, '已重新交付 · ' + i.filename, stamp()]);
      delete i.feedback;
      const sub = workItemBranch(t, i);
      const space = resolveTaskSpace(t);
      if (space && sub && sub !== space.branch) {
        i.subBranch = sub;
        i.mergedToTask = true;
        t.messages.push([i.who, '已交付「' + i.title + '」，并行子分支已合回任务分支']);
      } else {
        t.messages.push([
          isLocal(i) ? currentName() + ' · ' + i.who : i.who,
          '已交付「' + i.title + '」',
        ]);
      }
      tab = t.items.every((w) => w.result) ? 3 : 0;
    }
    if (mode === 'revise') {
      if (!editable(t) || !i?.result) return;
      if (!i.result.includes(get('excerpt'))) {
        form.querySelector('details').open = true;
        form.querySelector('[role=alert]').textContent = '请引用当前成果中的原文';
        return;
      }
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
      if (isMachine(i.who)) {
        (i.supplements ??= []).push({
          kind: '验收退回',
          by: currentName(),
          status: '待同步至本机',
          text: '修改意见 · ' + text + '\n上次交付 · ' + i.result,
        });
      } else {
        i.chat ??= [];
        i.chat.push(
          [i.who, '上次交付 · ' + i.result],
          [currentName(), '修改意见 · ' + text, stamp()],
        );
      }
      i.update = '';
      i.result = '';
      syncAssignedSession(t, i);
      const reset = invalidate(t, new Set([i]));
      t.messages.push([
        currentName(),
        '退回「' +
          i.title +
          '」给' +
          workAssignee(i) +
          '，' +
          text +
          (reset.length ? ' · 等待重交：' + reset.map((w) => w.title).join('、') : ''),
        { event: true, time: stamp() },
      ]);
      if (!isWorkMine(i)) {
        ensureTaskOwner(t);
        inboxAddMyWorkMention({
          toName: workOwnerName(i),
          fromName: currentName(),
          taskTitle: t.title,
          taskCode: t.code || '',
          messageIndex: t.messages.length - 1,
          text: '已退回「' + i.title + '」：' + text,
          isAction: true,
        });
      }
      tab = 6;
    }
    if (mode === 'review') {
      if (!editable(t) || !form.checkValidity() || state(t) !== '待验收') return;
      t.done = true;
      t.messages.push([currentName(), '验收通过', { event: true, time: stamp() }]);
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
    if (mode === 'discuss' || mode === 'create') {
      const spaceKey = mode === 'create' ? get('space') : '';
      if (!text && !get('name')) {
        form.querySelector('[role=alert]').textContent = '填写标题或描述';
        form.elements.namedItem('name').focus();
        return;
      }
      const title = get('name') || text.split(/[。！？\n]/)[0].slice(0, 48) || text.slice(0, 48);
      current = record(title, text || title, [], [], [], {
        code: 'T' + String(Date.now()).slice(-6),
        owner: currentName(),
        ownerId: account(),
        ...(spaceKey ? { spaceKey } : {}),
      });
      tasks.unshift(current);
      detail = true;
      tab = 1;
      current.requirement = mode === 'create';
      scope = query = relation = listStatus = '';
      if (get('criteria')) current.criteria = get('criteria');
      if (who) {
        current.items.push({
          ...item(current.title, normalizeAssignee(who)),
          brief: current.goal,
          waiting: true,
        });
        advance(current);
        index = 0;
        tab = 1;
      }
    }
    if (['create', 'discuss', 'invite'].includes(mode)) {
      const invited = data.getAll('invite');
      current.members = [...(current.members || []), ...invited];
      if (invited.length)
        current.messages.push([
          currentName(),
          '邀请了' + invited.join('、'),
          { event: true, time: stamp() },
        ]);
    }
    if (mode === 'finish') {
      t.done = true;
      t.messages.push([currentName(), '已完成需求', { event: true, time: stamp() }]);
    }
    if (mode === 'plan') {
      const selected = data.getAll('steps');
      if (!selected.length || selected.some((k) => !get('title' + k))) {
        form.querySelector('[role=alert]').textContent = '请勾选步骤并填写工作内容';
        return;
      }
      ensureTaskOwner(t);
      const first = t.items.length ? stage(t.items.at(-1)) + 1 : 0;
      selected.forEach((k, j) =>
        t.items.push({
          ...item(get('title' + k), normalizeAssignee(get('person' + k))),
          stage: first + j,
          waiting: true,
        }),
      );
      t.requirement = true;
      t.messages.push([
        currentName(),
        '预设步骤 · ' + selected.map((k) => get('title' + k)).join(' → '),
        { event: true, time: stamp() },
      ]);
      advance(t);
      tab = 0;
    }
    if (mode === 'assign') {
      const targetWho = normalizeAssignee(who);
      if (targetWho && !isMachine(targetWho) && !isSelfName(targetWho)) ensureTaskOwner(t);
      Object.assign(i, {
        title: get('work'),
        who: targetWho,
        assignedBy: account(),
        assignedByName: currentName(),
        brief: text,
        baseBody: t.spec?.body || t.goal,
        instructions: text.replace(t.spec?.body || t.goal, '').trim(),
        criteria: i.criteria ?? t.spec?.criteria,
        hold: false,
      });
      tab = 0;
    }
    if (mode === 'add') {
      t.requirement = true;
      const targetWho = normalizeAssignee(who);
      if (targetWho && !isMachine(targetWho) && !isSelfName(targetWho)) ensureTaskOwner(t);
      const last = t.items.at(-1);
      const step =
        get('next') === 'now'
          ? stage(t.items.find(active))
          : last
            ? stage(last) + (get('next') === 'parallel' ? 0 : 1)
            : 0;
      const position = t.items.findIndex((w) => stage(w) > step);
      index = position < 0 ? t.items.length : position;
      t.items.splice(index, 0, {
        ...item(get('work'), targetWho),
        brief: text,
        baseBody: t.spec?.body || t.goal,
        extraCriteria: get('criteria') === (t.spec?.criteria || t.criteria) ? '' : get('criteria'),
        sourceMessage,
        criteria: get('criteria'),
        stage: step,
        waiting: true,
      });
      tab = 0;
    }
    if (['add', 'assign', 'deliver'].includes(mode)) {
      advance(t);
      const work = mode === 'add' ? t.items[index] : i;
      if (work.waiting)
        t.messages.push([
          '我',
          '预设「' + work.title + '」 · ' + (work.who || '待指定'),
          { event: true },
        ]);
    }
    if (mode === 'confirm' && !t.context.includes(text)) t.context.push(text);
    if (mode === 'import') {
      const picks = data.getAll('quote');
      if (!picks.length) {
        form.querySelector('[role=alert]').textContent = '请选择要分享的内容';
        return;
      }
      picks.forEach((j) => t.messages.push(['我 · 引用自销售订单额度校验方案', samples[j]]));
      tab = 1;
    }
    if (['transfer', 'accept', 'review', 'revise', 'deliver', 'compose'].includes(mode)) {
      for (const work of current.items)
        if (work.localWorkId && isLocal(work))
          document.dispatchEvent(
            new CustomEvent('lingee:work-updated', {
              detail: {
                task: current,
                work,
              },
            }),
          );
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
