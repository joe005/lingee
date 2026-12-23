// 独立演示数据。执行、回复和验收都不会调用真实服务。
import {
  account,
  agents,
  workMembers,
  workAssignee,
  isMachine,
  isLocal,
  picker,
} from './my-work/assignment.js';
const tabs = ['工作分工', '讨论', '共享上下文', '交付产物'];
const esc = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
const icon = (name) => {
  const paths = {
    task: 'M5 3h14v18H5z M8 9l2 2 5-5 M9 16h6',
    talk: 'M3 5h18v12H9l-5 4v-4H3z M8 10h8',
    run: 'M4 12a8 8 0 1 1 8 8 M3 7l1 5 5-1 M12 8v5l3 1',
    check: 'M4 12l5 5L20 6',
    ask: 'M4 4h16v14H9l-5 3z M10 9a2 2 0 1 1 3 2l-1 1 M12 15h.1',
    bot: 'M4 7h16v13H4z M12 3v4 M9 12v2 M15 12v2 M2 12v3 M22 12v3',
    plus: 'M12 5v14 M5 12h14',
    back: 'M20 12H4m7-7-7 7 7 7',
    close: 'M6 6l12 12M6 18 18 6',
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
function record(title, goal, items = [], messages = [], context = []) {
  return { title, goal, items, messages, context, done: false };
}
function examples() {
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
        ['林顾问', '未出库订单占用信用额度，各组织独立核算。'],
        ['测试专家', '我会覆盖跨组织下单、重复提交与取消后重提。'],
      ],
      ['未出库订单占用信用额度，各组织独立核算。'],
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
      item('核实历史数据处理范围', '林顾问', '存量供应商是否在下次编辑时重新校验？'),
    ]),
    record('库存预警通知', '发出低库存提醒并合并重复通知。', [
      item('通知去重与重试', '陈工'),
      item('验证消息模板', '测试专家'),
    ]),
    record('应收账款账龄分析', '按客户展示逾期未收金额。', [item('生成账龄明细表', '开发专家')]),
    record(
      '采购订单变更机制',
      '已审批的采购订单允许直接修改吗？',
      [],
      [
        ['林顾问', '要能追溯原单金额，建议通过变更单调整。'],
        ['陈工', '已入库的行还需要限制可修改数量。'],
      ],
    ),
    record(
      '跨组织共享供应商',
      '哪些资料可以跨组织复用？',
      [],
      [['陈工', '基础信息共享，结算账号按组织维护。']],
    ),
  ];
}
const stage = (i) => i.stage ?? 0;
const active = (i) => !i.waiting && !i.result;
const ready = (t, i) => i.waiting && !t.items.some((x) => stage(x) < stage(i) && !x.result);
const status = (t, i) =>
  i.result
    ? '已交付'
    : i.question
      ? '待回答'
      : i.waiting
        ? ready(t, i)
          ? i.hold
            ? '待接续'
            : '待指定'
          : '等待开始'
        : i.who === '我'
          ? '待我处理'
          : '执行中';
function state(t) {
  if (t.done) return '已完成';
  if (t.owner) return '已转交';
  if (!t.items.length)
    return t.spec?.final ? '待确认' : t.requirement ? (t.spec ? '待定稿' : '待安排') : null;
  if (t.items.some((i) => i.question)) return '待回答';
  if (t.items.some((i) => ready(t, i))) return '待安排';
  if (t.items.some((i) => active(i) && i.who === '我')) return '待我处理';
  return t.items.every((i) => i.result) ? '待验收' : '执行中';
}
const pending = (t) =>
  ['待回答', '待验收', '待确认', '待定稿', '待安排', '待我处理'].includes(state(t));
const group = (t) => (pending(t) ? '待我处理' : state(t));
const initial = (tasks) =>
  tasks.find(pending) || tasks.find((t) => group(t) === '执行中') || tasks[0];
const btn = (action, label, cls = '') =>
  '<button type="button" class="' + cls + '" data-do="' + action + '">' + label + '</button>';
const face = (who) =>
  '<span class="mw-face ' +
  (isMachine(who) ? 'machine' : '') +
  '">' +
  (isMachine(who) ? icon('bot') : esc(who[0])) +
  '</span>';

export function init() {
  const root = document.getElementById('view-my-work');
  const key = 'lingee-my-work-preview-v1';
  let tasks = examples();
  try {
    tasks = JSON.parse(localStorage.getItem(key)) || tasks;
  } catch {}
  let current = initial(tasks),
    tab = current.items.length ? 0 : 1,
    filter = group(current) || '待我处理',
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
    tasks = JSON.parse(localStorage.getItem(key) || 'null') || examples();
    bindLegacy();
    current = initial(tasks);
    tab = current.items.length ? 0 : 1;
    detail = false;
    filter = group(current) || '待我处理';
    render();
  });
  const drafts = new WeakMap();
  function composer(t) {
    const { text = '', target = '', reply } = drafts.get(t) || {};
    return (
      '<form class="mw-chat">' +
      (reply
        ? '<div class="mw-quote"><span>' +
          esc(reply) +
          '</span>' +
          btn('unquote', '取消引用', 'link end') +
          '</div>'
        : '') +
      '<div class="mw-targets" role="group" aria-label="发言对象">' +
      ['', ...agents, ...workMembers]
        .map(
          (a) =>
            '<button type="button" data-target="' +
            a +
            '" aria-pressed="' +
            (target === a) +
            '">' +
            (a ? '@' + a : '发言') +
            '</button>',
        )
        .join('') +
      '</div><textarea name="text" maxlength="1200" rows="2" aria-label="讨论内容" placeholder="' +
      (target
        ? agents.includes(target)
          ? '向' + target + '提问，仅咨询'
          : '提及' + target + '…'
        : '写下你的想法…') +
      '">' +
      esc(text) +
      '</textarea>' +
      '<div class="mw-line"><small>Enter 发送 · Shift + Enter 换行</small><button class="primary end" type="submit" ' +
      (text.trim() ? '' : 'disabled') +
      '>' +
      (agents.includes(target) ? '咨询' + target : '发送') +
      '</button></div></form>'
    );
  }
  root.addEventListener('input', (e) => {
    const form = e.target.closest('.mw-chat');
    if (!form) return;
    const text = e.target.value;
    const owner = form.matches('.mw-session') ? current.items[index] : current;
    drafts.set(owner, { ...drafts.get(owner), text });
    form.querySelector('[type=submit]').disabled = !text.trim();
  });
  root.addEventListener('keydown', (e) => {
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
  function list() {
    const rows = [],
      topics = [];
    tasks.forEach((t, i) => {
      const category = group(t);
      if (category && category !== filter) return;
      const label = state(t);
      const question = t.items.find((x) => x.question);
      const tip = t.transfer
        ? '待接手 · ' + t.transfer.to
        : t.owner
          ? '负责人 · ' + t.owner
          : question
            ? question.who + ' · ' + question.question
            : label === '执行中'
              ? t.items
                  .filter(active)
                  .map((x) => x.who)
                  .join('、')
              : label === '待定稿'
                ? '待定稿 · ' + t.goal
                : label === '待安排' || label === '待确认'
                  ? label + ' · ' + (t.items.find((i) => ready(t, i))?.title || '负责人 我')
                  : label === '待验收'
                    ? '待验收 · 工作已交付'
                    : t.goal;
      const glyph = category
        ? { 待我处理: 'ask', 执行中: 'run', 已完成: 'check', 已转交: 'task' }[category]
        : 'talk';
      (category ? rows : topics).push(
        btn(
          'open:' + i,
          '<span class="mw-line">' +
            icon(glyph) +
            '<strong>' +
            esc(t.title) +
            '</strong></span><small>' +
            esc(tip) +
            '</small>',
          'mw-row ' + (t === current ? 'chosen' : ''),
        ),
      );
    });
    return (
      '<section>' +
      (rows.join('') || '<p class="mw-note">暂无' + filter + '的工作</p>') +
      '</section>' +
      (topics.length
        ? '<section class="mw-topics"><h3>独立讨论　' +
          topics.length +
          '</h3>' +
          topics.join('') +
          '</section>'
        : '')
    );
  }
  const stamp = () =>
    new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false });
  function chatLine(t, [who, msg, meta = {}], j) {
    if (meta.event || (/^(已交付「|安排.+处理「|邀请了|验收通过$)/.test(msg) && !meta.time))
      return '<div class="mw-event">' + esc(who) + ' · ' + esc(msg) + '</div>';
    const mine = who.startsWith('我');
    return (
      '<div class="mw-bubble ' +
      (mine ? 'mine' : '') +
      '">' +
      face(who) +
      '<div class="mw-content"><small>' +
      esc(who) +
      (meta.time ? '　' + esc(meta.time) + (mine ? '' : ' · 模拟回复') : '') +
      '</small><div class="mw-body">' +
      (meta.reply ? '<blockquote>' + esc(meta.reply) + '</blockquote>' : '') +
      esc(msg) +
      '</div>' +
      (t.done
        ? ''
        : '<div class="mw-actions">' +
          btn('reply:' + j, '回复') +
          (t.owner || t.transfer
            ? ''
            : (t.context.includes(msg)
                ? '<small>已确认</small>'
                : btn('confirm:' + j, '确认结论')) +
              (t.items.length || t.requirement
                ? btn('delegate:' + j, '新增分工') +
                  (t.items.some(active) ? btn('supplement:' + j, '补充到工作', 'link') : '')
                : '')) +
          '</div>') +
      '</div></div>'
    );
  }
  function toolbar(t) {
    if (t.done || t.owner) return '';
    if (t.transfer)
      return (
        '<div class="mw-line mw-tools">等待' +
        esc(t.transfer.to) +
        '接手' +
        btn('withdraw', '撤回', 'link') +
        btn('decline', '模拟退回', 'link') +
        btn('accept', '模拟接手', 'plain') +
        '</div>'
      );
    if (!t.items.length)
      return (
        '<div class="mw-line mw-tools">' +
        (t.members?.length ? '<small>参与人　我、' + esc(t.members.join('、')) + '</small>' : '') +
        btn('invite', '邀请成员', 'plain') +
        (t.requirement
          ? btn('plan', '预设步骤', 'plain') +
            btn('add', '新增分工', 'primary') +
            btn('finish', '完成需求', 'link')
          : '') +
        (!t.spec?.final && tab !== 5 ? btn('tab:5', '整理需求文档', 'plain') : '') +
        '</div>'
      );
    return tab === 1
      ? '<div class="mw-line mw-tools">' +
          btn('invite', '邀请成员', 'plain') +
          btn('add', '新增分工', 'plain') +
          '</div>'
      : '';
  }
  function action() {
    if (!current.items.length || current.owner || current.transfer) return '';

    if (current.done) return '<div class="mw-notice">' + icon('check') + ' 已验收 · 我</div>';
    const questions = current.items
      .map((i, k) =>
        i.question
          ? '<div class="mw-notice"><div><b>' +
            esc(i.who) +
            ' 等我回答</b><p>' +
            esc(i.question) +
            '</p></div>' +
            btn('answer:' + k, '去回答', 'primary') +
            '</div>'
          : '',
      )
      .join('');
    const next = current.items.find((i) => ready(current, i));
    if (next)
      return (
        questions +
        '<div class="mw-notice"><b>' +
        esc(next.title) +
        ' · ' +
        status(current, next) +
        '</b>' +
        btn(
          'assign:' + current.items.indexOf(next),
          next.hold ? '确认接续' : '指定处理人',
          'primary',
        ) +
        '</div>'
      );
    if (questions) return questions;
    if (state(current) === '待验收')
      return (
        '<div class="mw-notice">全部产物已提交，等我验收' +
        btn('review', '查看交付', 'primary') +
        '</div>'
      );
    return '';
  }
  function panel() {
    const t = current;
    if (tab === 5) {
      const spec = t.spec;
      const extra = t.context.filter((c) => !spec?.body.includes(c));
      return (
        '<div class="mw-line"><b>需求文档 · ' +
        (spec?.final ? '已定稿' : '草稿') +
        '</b>' +
        (t.done || t.owner || t.transfer
          ? ''
          : btn('editSpec', spec?.final ? '重新编辑' : '编辑文档', 'link end') +
            (spec?.final ? '' : btn('finalize', '确认定稿', 'primary'))) +
        '</div>' +
        '<p class="mw-note">' +
        esc(spec?.body || [t.goal, ...t.context].join('\n')) +
        '</p><b>验收标准</b><p>' +
        esc(spec?.criteria || '待补充') +
        '</p>' +
        (spec && extra.length ? '<b>文档外的确认结论</b><p>' + esc(extra.join('\n')) + '</p>' : '')
      );
    }
    if (tab === 0)
      return (
        '<div class="mw-line"><b>工作分工</b><small>' +
        t.items.filter((i) => i.result).length +
        ' / ' +
        t.items.length +
        ' 已交付</small>' +
        (!t.done && !t.transfer && !t.owner
          ? btn('add', icon('plus') + '新增分工', 'primary end')
          : '') +
        '</div><div class="mw-tree">' +
        t.items
          .map((i, k) =>
            btn(
              'inspect:' + k,
              face(i.who || '？') +
                '<span class="grow"><strong>' +
                (t.items.some((x) => x.stage != null) ? stage(i) + 1 + ' · ' : '') +
                esc(i.title) +
                '</strong><small>' +
                (t.items.filter((x) => stage(x) === stage(i)).length > 1 ? '并行 · ' : '') +
                (i.who ? esc(workAssignee(i)) : '未指定') +
                (i.supplements?.length ? ' · ' + esc(i.supplements.at(-1).status) : '') +
                '</small></span><span class="' +
                (i.result ? 'ok' : i.question ? 'wait' : 'link') +
                '">' +
                status(t, i) +
                '</span><span class="link">' +
                (i.waiting
                  ? t.owner || t.transfer
                    ? '查看安排'
                    : i.who
                      ? '调整安排'
                      : '指定处理人'
                  : isLocal(i)
                    ? i.result
                      ? '查看会话'
                      : '进入会话'
                    : i.result
                      ? '查看产物'
                      : '查看进展') +
                '</span>',
              'mw-item',
            ),
          )
          .join('') +
        '</div>'
      );
    if (tab === 1)
      return (
        '<div class="mw-thread mw-room" role="log" aria-label="讨论消息">' +
        (t.messages.map((m, j) => chatLine(t, m, j)).join('') ||
          '<div class="mw-event">讨论已创建</div>') +
        '</div>' +
        (t.done ? '' : composer(t))
      );
    if (tab === 2)
      return (
        '<div class="mw-line"><b>已确认结论</b>' +
        (t.done || t.owner ? '' : btn('import', '从个人会话引用', 'link end')) +
        '</div>' +
        t.context.map((s) => '<p class="mw-note">' + esc(s) + '</p>').join('') +
        (t.context.length ? '' : '<p>暂无已确认结论</p>')
      );
    return outputs() || '<p>暂未提交产物</p>';
  }
  function outputs() {
    return current.items
      .map((i) =>
        i.result
          ? '<div class="mw-note"><b>' +
            icon('file') +
            ' ' +
            esc(i.title) +
            '</b><small>' +
            i.who +
            '</small><p>' +
            esc(i.result) +
            '</p></div>'
          : '',
      )
      .join('');
  }
  function progress(t) {
    const i = t.items[index],
      canEdit = !t.done && !t.owner && !t.transfer;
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
    return (
      btn('tab:0', icon('back') + esc(t.title), 'mw-return') +
      '<h2>' +
      esc(i.title) +
      '</h2><p>' +
      (i.who ? esc(workAssignee(i)) : '未指定') +
      ' · ' +
      status(t, i) +
      '</p>' +
      '<div class="mw-note"><b>工作依据</b><p>' +
      esc(i.brief || t.goal) +
      '</p>' +
      (i.criteria ? '<b>验收标准</b><p>' + esc(i.criteria) + '</p>' : '') +
      '</div>' +
      (i.result ? '<div class="mw-note"><b>交付产物</b><p>' + esc(i.result) + '</p></div>' : '') +
      (notes ? '<b>需求补充</b>' + notes : '') +
      (!canEdit
        ? ''
        : i.result
          ? btn('revise:' + index, '退回修改', 'plain')
          : i.question
            ? '<form class="mw-chat mw-session"><b>' +
              esc(i.question) +
              '</b><textarea name="text" required rows="2" placeholder="回复到任务讨论"></textarea><button class="primary" type="submit" disabled>回复到讨论</button></form>'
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
    const task = tasks.find((t) => t.items.some((i) => i.localWorkId === id));
    if (!task) return;
    current = task;
    index = task.items.findIndex((i) => i.localWorkId === id);
    filter = group(current) || '待我处理';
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
    current.messages.push([work.who, work.question], ['我', text]);
    if (!current.context.includes(text)) current.context.push(text);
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
  function render() {
    if (tab === 4 && !current.items[index].waiting && isLocal(current.items[index])) {
      const work = current.items[index];
      tab = 0;
      work.localWorkId ??= Date.now().toString(36) + Math.random().toString(36).slice(2);
      save();
      document.dispatchEvent(
        new CustomEvent('lingee:open-work-session', { detail: { task: current, work } }),
      );
      return;
    }
    const t = current;
    root.innerHTML =
      '<div class="mw-shell ' +
      (detail ? 'show-detail' : '') +
      '"><header><h1>我的工作</h1>' +
      btn('discuss', icon('talk') + '发起讨论', 'plain end') +
      btn('create', icon('plus') + '新建需求', 'primary') +
      '</header><div class="mw-columns"><aside><nav>' +
      ['待我处理', '执行中', '已完成', ...(tasks.some((x) => x.owner && !x.done) ? ['已转交'] : [])]
        .map((s) => btn('filter:' + s, s, s === filter ? 'on' : ''))
        .join('') +
      '</nav>' +
      list() +
      '</aside><article>' +
      (!t
        ? '<p>暂无事项</p>'
        : tab === 4
          ? progress(t)
          : btn('back', icon('back') + '我的工作', 'mw-back') +
            '<div class="mw-line"><small>' +
            (t.items.length ? '研发任务' : t.requirement ? '需求' : '独立讨论') +
            (state(t) ? '　/　' + state(t) : '') +
            '</small><small class="end">' +
            (t.items.length || t.requirement ? '负责人' : '发起人') +
            '　' +
            esc(t.owner || '我') +
            '</small>' +
            (t.items.length && !t.owner && !t.transfer && !t.done
              ? btn('transfer', '变更负责人', 'link')
              : '') +
            '</div><h2>' +
            esc(t.title) +
            '</h2><p>' +
            esc(t.goal) +
            '</p>' +
            toolbar(t) +
            (tab === 1 ? '' : action()) +
            '<nav>' +
            tabs
              .map((s, i) =>
                !t.items.length && (i === 0 || i === 3)
                  ? ''
                  : btn(
                      'tab:' + i,
                      s + (i === 1 ? ' ' + t.messages.length : ''),
                      tab === i ? 'on' : '',
                    ),
              )
              .join('') +
            (!t.items.length || t.spec || t.requirement
              ? btn('tab:5', '需求文档', tab === 5 ? 'on' : '')
              : '') +
            '</nav>' +
            panel()) +
      '</article></div></div><dialog aria-label="工作操作"></dialog>';
    const thread = root.querySelector('.mw-thread');
    if (thread) thread.scrollTop = thread.scrollHeight;
  }
  function save() {
    try {
      localStorage.setItem(key, JSON.stringify(tasks));
    } catch {
      alert('本次变更仅在当前页面保留');
    }
    filter = group(current) || filter;
    detail = true;
    render();
  }
  const samples = [
    '额度按订单所属组织计算，不跨组织抵扣。',
    '取消订单时，仅释放该订单实际占用的额度。',
    '重复提交相同订单号，不重复扣减额度。',
  ];
  function modal(title, body, label) {
    const el = root.querySelector('dialog');
    el.innerHTML =
      '<form><header><h2>' +
      title +
      '</h2>' +
      btn('close', icon('close') + '<span>关闭</span>', 'end') +
      '</header>' +
      body +
      '<footer>' +
      btn('close', '取消', 'plain') +
      '<button type="submit" class="primary">' +
      label +
      '</button></footer></form>';
    if (!el.open) el.showModal();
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
    '<label>工作内容<input name="work" required maxlength="100" value="' +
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
    const next = current.items.filter((x) => x.waiting && stage(x) === stage(work) + 1);
    const later = current.items.some((x) => stage(x) > stage(work) && !x.waiting);
    const others = current.items.filter((x) => x !== work && !x.result && stage(x) === stage(work));
    const plan = next
      .map((x) => x.title + ' · ' + (x.hold ? '待负责人安排' : x.who || '待负责人指定'))
      .join('、');
    modal(
      '完成工作',
      '<b>' +
        esc(work.title) +
        '</b>' +
        field('交付内容') +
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
      '确认完成',
    );
  }
  function advance(t) {
    for (const work of t.items) {
      if (!ready(t, work) || !work.who || work.hold) continue;
      work.waiting = false;
      work.criteria ??= t.spec?.criteria;
      const results = t.items
        .filter((x) => stage(x) === stage(work) - 1 && x.result)
        .map((x) => x.title + ' · ' + x.result);
      work.brief = [work.brief || t.spec?.body || t.goal, ...results].join('\n');
      t.messages.push(['我', '「' + work.title + '」已交给' + work.who, { event: true }]);
      if (isLocal(work)) {
        work.localWorkId ??= Date.now().toString(36) + Math.random().toString(36).slice(2);
        document.dispatchEvent(
          new CustomEvent('lingee:work-supplement', { detail: { task: t, work } }),
        );
      }
    }
  }
  function arrange(source = '') {
    const t = current;
    const brief = [t.spec?.body || t.goal, source, ...t.context];
    modal(
      '新增分工',
      '<b>' +
        esc(t.title) +
        '</b>' +
        workInput() +
        (t.items.length && !t.items.at(-1).result
          ? '<fieldset><legend>开始时间</legend>' +
            choice('after', '上一步交付后', true) +
            choice('parallel', '与「' + t.items.at(-1).title + '」并行') +
            '</fieldset>'
          : '') +
        picker('who', '分配给', null, true) +
        '<label>工作依据<textarea required name="text">' +
        esc([...new Set(brief.filter(Boolean))].join('\n')) +
        '</textarea></label>' +
        '<label>验收标准<textarea name="criteria" maxlength="1200">' +
        esc(t.spec?.criteria || '') +
        '</textarea></label>',
      '确认分配',
    );
  }
  function inviteFields(members = []) {
    return (
      '<fieldset><legend>邀请成员</legend>' +
      workMembers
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
      '</fieldset>'
    );
  }
  root.addEventListener('change', (event) => {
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
    const targetButton = e.target.closest('[data-target]');
    if (targetButton) {
      const form = targetButton.closest('.mw-chat');
      const target = targetButton.dataset.target;
      drafts.set(current, { ...drafts.get(current), target, text: form.elements.text.value });
      form.outerHTML = composer(current);
      root.querySelector('.mw-chat textarea').focus();
      return;
    }
    const button = e.target.closest('[data-do]');
    if (!button) return;
    const [op, k] = button.dataset.do.split(':');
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
    if (op === 'close') {
      root.querySelector('dialog').close();
      return;
    }
    if (op === 'back') {
      detail = false;
      render();
      return;
    }
    if (op === 'filter' || op === 'open') {
      if (op === 'filter') {
        filter = k;
        current = tasks.find((t) => group(t) === filter);
        detail = false;
      } else {
        current = tasks[k];
        detail = true;
      }
      tab = current?.items.length ? 0 : 1;
      render();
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
              !active(x)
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
      return;
    }
    if (op === 'delegate') {
      mode = 'add';
      return arrange(t.messages[index].slice(0, 2).join(' · '));
    }
    if (op === 'transfer')
      return modal(
        '变更负责人',
        '<b>' +
          esc(t.title) +
          '</b>' +
          choose(workMembers, '新负责人') +
          field('交接说明', t.goal) +
          '<p>对方接手后负责整项任务及验收，已有分工不变。</p>',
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
      modal(
        req ? '新建需求' : '发起讨论',
        '<label>' +
          (req ? '需求名称' : '讨论主题') +
          '<input required name="name" maxlength="64"></label>' +
          field(req ? '需求说明' : '需要讨论的问题') +
          inviteFields(),
        req ? '创建需求' : '发起讨论',
      );
    }
    if (op === 'invite') modal('邀请成员', inviteFields(t.members), '邀请');
    if (op === 'editSpec' || op === 'finalize') {
      const body = t.spec?.body || t.goal;
      const extra = t.context.filter((c) => !body.includes(c));
      modal(
        op === 'finalize' ? '确认需求定稿' : '编辑需求文档',
        '<label>需求内容<textarea name="text" required>' +
          esc([body, ...extra].join('\n')) +
          '</textarea></label>' +
          '<label>验收标准<textarea name="criteria" ' +
          (op === 'finalize' ? 'required' : '') +
          '>' +
          esc(t.spec?.criteria || '') +
          '</textarea></label>',
        op === 'finalize' ? '确认定稿' : '保存草稿',
      );
    }
    if (op === 'plan')
      modal(
        '预设步骤',
        '<fieldset><legend>按顺序执行</legend>' +
          ['需求分析', '方案设计', '开发实现', '测试验证']
            .map(
              (x) =>
                '<label><input type="checkbox" name="steps" value="' + x + '">' + x + '</label>',
            )
            .join('') +
          '</fieldset><small role="alert"></small>',
        '生成分工',
      );
    if (op === 'finish') modal('完成需求', '<p>' + esc(t.title) + '</p>', '确认完成');
    if ((op === 'assign' || op === 'inspect') && i.waiting && !t.owner && !t.transfer) {
      mode = 'assign';
      return modal(
        '安排工作',
        workInput(i.title) +
          picker('who', '处理人', i.who) +
          '<label>工作依据<textarea required name="text">' +
          esc(i.brief || t.spec?.body || t.goal) +
          '</textarea></label>',
        ready(t, i) ? '确认交接' : '保存安排',
      );
    }
    if (op === 'inspect' || op === 'answer') {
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
        '<b>' + esc(i.title) + '</b><p>交回' + esc(i.who) + '</p>' + field('修改意见'),
        '确认退回',
      );
    if (op === 'review') modal('交付验收', outputs(), '验收通过');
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
      text = get('text'),
      who = get('who');
    if (form.closest('dialog') && (mode === 'direct' || mode === 'supplement')) {
      const selected = data.getAll('affected').map((j) => t.items[j]);
      if (!selected.length) {
        form.querySelector('[role=alert]').textContent = '请至少选择一项工作';
        return;
      }
      for (const work of selected) {
        const status = isLocal(work)
          ? ['已补充到执行', '已排队', '暂不执行'][get('delivery')]
          : '待成员确认';
        const note = { text, status };
        (work.supplements ??= []).push(note);
        if (isLocal(work)) {
          work.localWorkId ??= Date.now().toString(36) + Math.random().toString(36).slice(2);
          document.dispatchEvent(
            new CustomEvent('lingee:work-supplement', { detail: { task: t, work, note } }),
          );
        }
      }
      t.messages.push([
        '我',
        text,
        { time: stamp(), reply: '需求补充 · ' + selected.map((x) => x.title).join('、') },
      ]);
      tab = 0;
      form.closest('dialog').close();
      save();
      return;
    }
    if (form.matches('.mw-session')) {
      if (!text || t.done || i.result) return;
      if (i.question) {
        t.messages.push([i.who, i.question], ['我', text]);
        i.question = '';
        if (!t.context.includes(text)) t.context.push(text);
      }
      tab = 1;
      drafts.delete(i);
      save();
      root.querySelector('.mw-chat textarea')?.focus();
      return;
    }
    if (form.matches('.mw-chat')) {
      if (!text || t.done) return;
      const { target, reply } = drafts.get(t) || {};
      t.messages.push(['我', target ? '@' + target + ' ' + text : text, { reply, time: stamp() }]);
      if (agents.includes(target)) {
        const advice = {
          开发专家: '我会先核对现有接口和校验位置，再补充异常处理。可以从这条消息新增分工。',
          测试专家: '建议覆盖正常提交、边界值、重复提交和失败回滚。哪一种情况需要优先验证？',
          架构专家: '建议先确认数据归属和写入边界，再检查并发更新时是否会重复处理。',
        };
        t.messages.push([target, advice[target], { time: stamp(), reply: text }]);
      }
      if (workMembers.includes(target))
        t.messages.push([
          target,
          target === '陈工'
            ? '收到。请把要实现的范围和验收标准发给我，确认后可以分配给我。'
            : '我来核对业务规则，确认前请先保留原处理方式。',
          { time: stamp(), reply: text },
        ]);
      drafts.delete(t);
      save();
      root.querySelector('.mw-chat textarea').focus();
      return;
    }
    if (mode === 'transfer') {
      tab = 0;
      t.transfer = { to: who, note: text };
      t.messages.push(['我', '申请转交给' + who + ' · ' + text, { event: true }]);
    }
    if (mode === 'deliver') {
      const next = get('next');
      if (next === 'new') {
        const pos = t.items.findIndex((x) => x.waiting && stage(x) === stage(i) + 1);
        if (pos >= 0) for (const x of t.items) if (x.waiting && stage(x) > stage(i)) x.stage++;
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
      i.result = text;
      t.messages.push([i.who, '已交付「' + i.title + '」']);
      tab = 0;
    }
    if (mode === 'revise') {
      i.chat ??= [];
      i.chat.push([i.who, '上次交付 · ' + i.result], ['我', '修改意见 · ' + text]);
      i.result = '';
      t.messages.push(['我', '退回「' + i.title + '」给' + i.who + '，' + text]);
      tab = 0;
    }
    if (mode === 'review') {
      t.done = true;
      t.messages.push(['我', '验收通过']);
      tab = 3;
    }
    if (mode === 'discuss' || mode === 'create') {
      current = record(get('name'), text);
      tasks.unshift(current);
      tab = 1;
      current.requirement = mode === 'create';
    }
    if (['create', 'discuss', 'invite'].includes(mode)) {
      const invited = data.getAll('invite');
      current.members = [...(current.members || []), ...invited];
      if (invited.length)
        current.messages.push(['我', '邀请了' + invited.join('、'), { event: true }]);
    }
    if (mode === 'editSpec' || mode === 'finalize') {
      t.requirement = true;
      t.spec = { body: text, criteria: get('criteria'), final: mode === 'finalize' };
      t.messages.push(['我', t.spec.final ? '已确认需求文档' : '更新了需求草稿', { event: true }]);
      tab = 5;
    }
    if (mode === 'finish') {
      t.done = true;
      t.messages.push(['我', '已完成需求', { event: true }]);
    }
    if (mode === 'plan') {
      const steps = data.getAll('steps');
      if (!steps.length) {
        form.querySelector('[role=alert]').textContent = '请选择步骤';
        return;
      }
      steps.forEach((title, k) => t.items.push({ ...item(title, ''), stage: k, waiting: true }));
      t.messages.push(['我', '预设步骤 · ' + steps.join(' → '), { event: true }]);
      tab = 0;
    }
    if (mode === 'assign') {
      Object.assign(i, {
        title: get('work'),
        who,
        assignedBy: account(),
        brief: text,
        criteria: i.criteria ?? t.spec?.criteria,
        hold: false,
      });
      tab = 0;
    }
    if (mode === 'add') {
      const last = t.items.at(-1);
      const step = last ? stage(last) + (get('next') === 'parallel' ? 0 : 1) : 0;
      t.items.push({
        ...item(get('work'), who === '稍后指定' ? '' : who),
        brief: text,
        criteria: get('criteria'),
        stage: step,
        waiting: true,
      });
      tab = 0;
    }
    if (['add', 'assign', 'deliver'].includes(mode)) {
      advance(t);
      const work = mode === 'add' ? t.items.at(-1) : i;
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
    if (['transfer', 'accept', 'review', 'revise', 'deliver'].includes(mode)) {
      for (const work of current.items)
        if (work.localWorkId && isLocal(work))
          document.dispatchEvent(
            new CustomEvent('lingee:work-updated', {
              detail: {
                task: current,
                work,
                revision: mode === 'revise' && work === i ? text : '',
              },
            }),
          );
    }
    form.closest('dialog').close();
    save();
  });
  render();
}
