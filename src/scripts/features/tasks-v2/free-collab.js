import analyst from '../../../assets/expert-avatars/cosmic-product-manager.png';
import developer from '../../../assets/expert-avatars/cosmic-plugin-developer.png';
import tester from '../../../assets/expert-avatars/cosmic-qa-engineer.png';
import lead from '../../../assets/expert-avatars/cosmic-team-lead.png';
import person from '../../../assets/avatars/avatar-01.png';
import adviser from '../../../assets/avatars/avatar-04.png';

const h = (value) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const btn = (action, title, style = 'link', disabled = false) =>
  `<button type="button" class="${style === 'link' ? 'fc-link' : style === 'plain' ? 'niu-button' : style === 'primary' ? 'niu-button niu-button-primary' : style}" data-fc="${action}" ${disabled ? 'disabled' : ''}>${h(title)}</button>`;
const row = (...items) => `<div class="fc-row">${items.join('')}</div>`;
const tag = (s) => `<span class="fc-tag">${h(s)}</span>`;
const when = () => new Date().toTimeString().slice(0, 5);
const names = ['吴宏超', '林顾问', '张工', '李工'];
const teams = ['苍穹应用开发团队', '通用应用开发团队'];
const experts = ['需求分析专家', '开发专家', '测试专家', '团队负责人'];
function task(
  {
    title,
    goal,
    owner = names[0],
    team = teams[0],
    people = names,
    agents = experts,
    materials = [],
    space = '协作开发',
  },
  demo = false,
) {
  const members = [...new Set([owner, ...people])].map((name, i) => ({
    name,
    img: i ? adviser : person,
  }));
  const start = members.length;
  agents.forEach((name, i) =>
    members.push({ name, img: [analyst, developer, tester, lead][i % 4], agent: true }),
  );
  const test = start + 2;
  return {
    title,
    goal,
    owner,
    team,
    space,
    members,
    materials,
    code: demo ? 'T1001528' : 'T' + String(Date.now()).slice(-7),
    current: demo ? start + 1 : 0,
    executor: demo ? 2 : 0,
    next: demo ? '转交测试专家，验证当前代码。' : '讨论任务目标并确认下一步。',
    events: [],
    notes: [],
    files: [],
    demo,
    test,
    checks: [],
    log: [],
    runs: [],
  };
}
function sample() {
  const t = task(
    {
      title: '销售订单信用额度控制',
      goal: '提交订单时校验客户可用额度。验证超额拦截、取消释放和重复提交，交付可复核的代码和测试报告。',
      materials: ['客户信用额度样例.xlsx'],
    },
    true,
  );
  t.files = [
    {
      name: '信用额度需求说明书.md',
      live: 1,
      versions: [
        { author: 4, text: '按客户和组织核算可用额度。订单超额时禁止提交。' },
        {
          author: 4,
          text: '按客户和组织核算可用额度，未出库订单计入占用。取消订单立即释放额度，重复提交不得重复扣减。',
        },
        {
          author: 4,
          text: '按客户和组织核算可用额度，未出库订单计入占用。取消订单审批通过后释放额度，重复提交不得重复扣减。',
        },
      ],
    },
    {
      name: '订单服务 · 代码变更',
      live: -1,
      versions: [
        {
          author: 5,
          text: 'sales-order / feature/credit-limit · C17\n提交前检查组织余额，取消后立即释放额度，按订单号防止重复扣减。',
        },
      ],
    },
    {
      name: '开发自测报告.md',
      live: 0,
      versions: [
        {
          author: 5,
          text: 'C17 · 通过 3 / 3\n超额拦截、重复提交、取消释放均通过。跨组织场景待复核。',
        },
      ],
    },
  ];
  t.events = [
    { by: 0, time: '09:12', text: '@需求分析专家 请确认信用额度的占用范围。' },
    { by: 4, time: '09:13', text: '@林顾问 未出库的销售订单也占用额度吗？' },
    { by: 1, time: '09:16', text: '确认。未出库订单也占用额度，按组织分别计算。' },
    { by: 4, time: '09:20', text: '已将业务规则补充到需求说明书。', refs: [[0, 1]] },
    { by: 5, time: '10:24', text: '@测试专家 请补充容易遗漏的边界场景。' },
    {
      by: 6,
      time: '10:25',
      text: '建议验证同一客户跨组织下单，以及取消订单后再次提交。',
      reply: 4,
    },
    {
      by: 5,
      time: '10:42',
      text: '开发和自测已完成，请转交测试专家验证 C17。',
      refs: [
        [1, 0],
        [2, 0],
      ],
    },
    {
      by: 4,
      time: '10:46',
      text: '客户提出取消订单需审批后才释放额度，已起草新版，尚未生效。',
      refs: [[0, 2]],
    },
  ];
  t.notes = [2];
  t.log = ['09:20  吴宏超确认需求说明书 v2', '09:25  吴宏超 → 开发专家 · 张工接手'];
  t.runs = ['需求分析专家 · 需求说明书 v2', '开发专家 · 依据需求 v2 提交 C17、自测报告 v1'];
  return t;
}
let launch;
export function createFreeTask(options) {
  launch(options);
}
export function initFreeCollab(root = document.getElementById('fcRoom'), standalone = false) {
  const pop = root.querySelector('dialog'),
    main = root.querySelector('.fc-shell');
  const key = standalone ? 'lingee:free:preview:1' : 'lingee:free:tasks:1';
  let tasks;
  try {
    tasks = JSON.parse(localStorage.getItem(key));
  } catch {}
  if (!tasks?.length) tasks = [sample()];
  let speaker = 0;
  let t = tasks[0],
    tab = 0,
    reply,
    ref,
    draft = '',
    active,
    volatile = false;
  const who = (i) => t.members[i].name;
  const avatar = (i) =>
    `<img class="fc-face" src="${h(t.members[i].img)}" alt="" width="32" height="32">`;
  const version = (f, v) =>
    btn('view:' + f + ':' + v, t.files[f].name + '  v' + (v + 1), 'fc-file');
  const refs = (list) => (list || []).map((pair) => version(...pair)).join('');
  const add = (by, text, extra = {}) => t.events.push({ by, text, time: when(), ...extra });
  const log = (text) => t.log.unshift(when() + '  ' + text);
  const state = () =>
    t.done ? '已完成' : t.review ? '待评审' : t.pending ? '待接手' : t.busy ? '执行中' : '自由协作';
  const editable = () => !t.done && !t.review && !t.pending && !t.busy;
  const context = () =>
    [
      t.goal,
      ...t.notes.map((i) => t.events[i].text),
      '最近进展 · ' + (t.runs[0] || t.events.at(-1)?.text || '待讨论'),
    ].join('\n');
  const save = () => {
    try {
      localStorage.setItem(key, JSON.stringify(tasks));
    } catch {
      volatile = true;
    }
  };
  const field = (name, value = '', placeholder = '') =>
    `<textarea data-field="${name}" placeholder="${h(placeholder)}" maxlength="4000">${h(value)}</textarea>`;
  const val = (name) => root.querySelector('[data-field="' + name + '"]')?.value.trim() || '';
  function show(title, body, actions = '') {
    pop.innerHTML = `<header><strong>${h(title)}</strong>${btn('dismiss', '关闭')}</header><div class="fc-form">${body}<div role="alert"></div></div>${actions ? '<footer>' + actions + '</footer>' : ''}`;
    if (!pop.open) pop.showModal();
    pop.querySelector('.fc-form').scrollTop = 0;
  }
  const error = (msg) => {
    pop.querySelector('[role=alert]').textContent = msg;
  };
  const people = (act, filter = () => true) =>
    t.members
      .map((m, i) =>
        filter(m, i)
          ? `<button class="fc-person" data-fc="${act}:${i}">${avatar(i)}${h(m.name)}${m.agent ? tag('专家') : ''}</button>`
          : '',
      )
      .join('');
  function history(lines) {
    return lines.length
      ? lines.map((line) => `<div class="fc-entry">${h(line)}</div>`).join('')
      : '暂无记录';
  }
  function thread() {
    return t.events
      .map((e, i) =>
        e.by === null
          ? `<div class="fc-entry">${h(e.time)}　${h(e.text)} ${e.card ? btn('record:' + i, '查看交接') : ''}</div>`
          : `<article id="fc-event-${i}">${avatar(e.by)}<div><div class="fc-row"><strong>${h(who(e.by))}</strong><small>${h(e.time)}</small>${t.notes.includes(i) ? tag('已确认') : ''}<span class="fc-grow"></span>${!t.done ? btn('reply:' + i, '回复') : ''}${editable() && !t.notes.includes(i) ? btn('note:' + i, '确认结论') : ''}</div>
 ${e.reply != null ? btn('jump:' + e.reply, who(t.events[e.reply].by) + ' · ' + t.events[e.reply].text.slice(0, 36), 'fc-quote') : ''}
 <div class="fc-text">${h(e.text).replace(/@([^\s，。]+)/g, '<b>@$1</b>')}</div>${refs(e.refs)}</div></article>`,
      )
      .join('');
  }
  function files() {
    return (
      `<div class="fc-row"><strong>任务产物</strong><span class="fc-grow"></span>${editable() ? btn('publish', '＋ 提交产物', 'plain') : ''}</div>` +
      (t.files
        .map(
          (f, i) =>
            `<div class="fc-entry">${version(i, f.versions.length - 1)} ${tag(f.live < 0 ? '待确认' : '生效 v' + (f.live + 1))} ${f.live >= 0 && f.live < f.versions.length - 1 ? '有新版待确认' : ''}<br>${f.versions.map((v, j) => btn('view:' + i + ':' + j, 'v' + (j + 1))).join('　')}　${editable() ? btn('publish:' + i, '提交新版') : ''}</div>`,
        )
        .join('') || '<p>尚未提交产物</p>') +
      '<h3>任务资料</h3>' +
      history(t.materials)
    );
  }
  function render(bottom = false) {
    save();
    const old = main.querySelector('.fc-feed')?.scrollTop || 0;
    const pending = t.pending;
    const status = pending
      ? row(
          tag('待接手'),
          h(who(t.current) + ' → ' + who(pending.to)),
          btn('receive', '查看并接手', 'primary'),
          btn('withdraw', '撤回'),
        )
      : t.busy
        ? row(
            tag('执行中'),
            h(who(t.current)),
            btn('finish', '完成本轮', 'primary'),
            btn('stop', '停止执行'),
          )
        : t.review
          ? row(tag('待评审'), btn('review', '查看验收单', 'primary'))
          : t.done
            ? tag('验收通过')
            : row(btn('handoff', '转交', 'primary'), btn('review', '提交验收', 'plain'));
    const composer =
      () => `<div class="fc-compose">${reply != null ? row('回复 ' + h(who(t.events[reply].by)), btn('unreply', '取消')) : ''}${ref ? row(version(...ref), btn('unref', '移除')) : ''}
   ${field('message', draft, '输入消息，@ 成员或专家…')}${row(btn('speaker', who(speaker) + ' ▾', 'plain'), btn('mention', '@ 成员'), btn('cite', '引用产物'), '<span class="fc-grow"></span>', btn('send', '发送', 'primary'))}</div>`;
    const portraits = () =>
      t.members
        .map(
          (m, i) =>
            `<button class="fc-portrait" title="${h(m.name)}" data-fc="member:${i}">${avatar(i)}</button>`,
        )
        .join('');
    main.innerHTML = `<header><div class="fc-grow"><div class="fc-row">${btn('list', '任务列表')}<small> / ${h(t.space)} / ${h(t.code)}</small>${tag(state())}${volatile ? tag('仅本次有效') : ''}</div><h2>${h(t.title)}</h2></div>${status}${standalone ? '' : btn('exit', '关闭')}</header>
   <div class="fc-grid"><section class="fc-left"><nav>${['讨论 ' + t.events.length, '产物 ' + t.files.length, '执行记录', '操作记录'].map((label, i) => btn('tab:' + i, label, i === tab ? 'fc-active' : 'fc-tab')).join('')}</nav>
   <div class="fc-feed">${[thread, files, () => history(t.runs), () => history(t.log)][tab]()}</div>
   ${tab === 0 && !t.done ? composer() : ''}</section>
   <aside><h3>${h(t.team)}</h3><div class="fc-row">${portraits()}</div>
   <dl><dt>负责人</dt><dd>${h(t.owner)}</dd><dt>当前处理方</dt><dd>${h(who(t.current))}</dd>${t.members[t.current].agent ? '<dt>执行人</dt><dd>' + h(who(t.executor)) + '</dd>' : ''}</dl>
   <h3>任务目标</h3>${h(t.goal)}<h3>下一步</h3>${h(t.next)}
   <h3>关键结论 · ${t.notes.length}</h3>${t.notes.map((i) => btn('jump:' + i, t.events[i].text, 'fc-quote')).join('') || '尚未确认'}
   <h3>生效产物</h3>${t.files.map((f, i) => (f.live >= 0 ? version(i, f.live) : '')).join('') || '暂无'}
   </aside></div>`;
    const feed = main.querySelector('.fc-feed');
    feed.scrollTop = bottom ? feed.scrollHeight : old;
  }
  function open(task) {
    t = task;
    speaker = 0;
    tab = 0;
    draft = '';
    reply = ref = null;
    if (pop.open) pop.close();
    if (!root.open) root.showModal();
    render(true);
  }
  launch = (options) => {
    tasks.unshift(task(options));
    addFirst(tasks[0]);
    open(tasks[0]);
  };
  function addFirst(item) {
    item.events.push({ by: 0, text: item.goal, time: when() });
  }
  document.getElementById('fcOpen')?.addEventListener('click', () => open(t));
  document.body.append(root);
  if (standalone) open(t);

  function list() {
    show(
      '自由协作任务',
      tasks
        .map((item, i) =>
          btn(
            'open:' + i,
            item.code +
              '　' +
              item.title +
              ' · ' +
              (item.done ? '已完成' : item.members[item.current].name),
            'fc-quote',
          ),
        )
        .join(''),
      btn('reset', '重新体验示例') + btn('new', '新建任务', 'primary'),
    );
  }
  function preview(f, v) {
    const file = t.files[f],
      doc = file.versions[v],
      source = t.events.findIndex((e) => e.refs?.some(([i, j]) => i === f && v === j));
    show(
      file.name,
      row(
        tag('v' + (v + 1)),
        h(who(doc.author)),
        file.live === v ? '已生效' : file.live > v ? '历史版本' : '待确认',
      ) +
        file.versions.map((_, i) => btn('view:' + f + ':' + i, 'v' + (i + 1))).join('　') +
        `<div class="fc-sheet">${h(doc.text)}</div>` +
        (v
          ? `<details><summary>对比上一版</summary><div class="fc-sheet">${h(file.versions[v - 1].text)}</div></details>`
          : ''),
      (source >= 0 ? btn('jump:' + source, '来源讨论') : '') +
        (!t.done ? btn('cite:' + f + ':' + v, '引用', 'plain') : '') +
        (editable() && v > file.live ? btn('approve:' + f + ':' + v, '确认生效', 'primary') : ''),
    );
  }
  function transfer(to) {
    active = to;
    const executors = () =>
      t.members
        .map((m, i) =>
          m.agent
            ? ''
            : `<label><input type="radio" name="exec" value="${i}" ${i === (t.demo && to === t.test ? 3 : t.executor) ? 'checked' : ''}>${h(m.name)}　</label>`,
        )
        .join('');
    const target = t.members[to];
    const materials = t.files
      .map((f, i) => {
        const v = f.live < 0 ? f.versions.length - 1 : f.live;
        return `<label class="fc-row"><input type="checkbox" data-file="${i}" data-version="${v}" checked>${h(f.name)} v${v + 1} ${v !== f.live ? tag('待验证') : ''}</label>`;
      })
      .join('');
    show(
      '转交任务',
      row(avatar(t.current), h(who(t.current)), '→', avatar(to), h(target.name)) +
        (target.agent ? `<h3>执行人</h3>${executors()}` : '') +
        '<h3>交接摘要</h3>' +
        field('summary', context()) +
        '<h3>下一步</h3>' +
        field(
          'next',
          t.demo && to === t.test ? '验证跨组织下单、取消释放和重复提交，提交测试报告。' : t.next,
        ) +
        '<h3>交接产物</h3>' +
        (materials || '仅交接讨论和结论') +
        (t.demo
          ? '<label class="fc-row"><input type="checkbox" id="fcOffline">模拟接手方缺少仓库权限</label>'
          : ''),
      btn('handoff', '上一步') + btn('offer', '确认转交', 'primary'),
    );
  }
  function receive() {
    const p = t.pending;
    show(
      '接手任务',
      row(avatar(p.to), h(who(p.to)), tag('执行人 ' + who(p.executor))) +
        '<h3>交接摘要</h3><div class="fc-text">' +
        h(p.summary) +
        '</div><h3>下一步</h3>' +
        h(p.next) +
        '<h3>交接清单</h3>' +
        refs(p.refs) +
        (p.blocked
          ? '<p class="fc-warning">代码读取失败，订单服务仓库未授权。原处理方继续负责。</p>'
          : '<p>接手检查通过 · 可读取交接资料</p>'),
      btn('reject', '退回补充') +
        (p.blocked
          ? btn('retry', '补齐权限并重试', 'primary')
          : btn('accept', t.members[p.to].agent ? '接手并启动' : '确认接手', 'primary')),
    );
  }
  function submit(name, text, author, index, live = false) {
    const f = index ?? t.files.length;
    if (!t.files[f]) t.files.push({ name, versions: [], live: -1 });
    const v = t.files[f].versions.push({ text, author }) - 1;
    if (live) t.files[f].live = v;
    add(author, '已提交' + (live ? '并确认' : '') + '产物。', { refs: [[f, v]] });
    log(who(author) + ' 提交 ' + name + ' v' + (v + 1));
  }
  function review() {
    const items = t.demo
      ? ['超额拦截', '取消释放', '重复提交', '核对代码与测试报告版本']
      : [t.goal, '核对交付成果'];
    show(
      t.review ? '任务验收' : '提交验收',
      '<h3>完成条件</h3>' +
        items
          .map(
            (s, i) =>
              `<label class="fc-row"><input type="checkbox" data-check="${i}" ${t.review ? '' : 'checked disabled'}>${h(s)}</label>`,
          )
          .join('') +
        '<h3>验收依据</h3>' +
        t.files.map((f, i) => version(i, f.live < 0 ? f.versions.length - 1 : f.live)).join('') +
        t.notes.map((i) => '<p>' + h(t.events[i].text) + '</p>').join('') +
        (t.review ? field('feedback', '', '退回时填写修改意见') : ''),
      t.review
        ? btn('return', '退回修改', 'plain') + btn('pass', '确认通过', 'primary')
        : btn('request', '确认提交', 'primary'),
    );
  }
  root.addEventListener('input', (e) => {
    if (e.target.dataset.field !== 'message') return;
    draft = e.target.value;
    if (e.data === '@' && draft.endsWith('@') && !e.isComposing) show('邀请成员', people('invite'));
  });
  root.addEventListener('keydown', (e) => {
    if (
      e.target.dataset.field === 'message' &&
      !e.isComposing &&
      e.key === 'Enter' &&
      !e.shiftKey
    ) {
      e.preventDefault();
      main.querySelector('[data-fc=send]').click();
    }
  });
  if (standalone) root.addEventListener('cancel', (e) => e.preventDefault());
  root.addEventListener('click', (e) => {
    const control = e.target.closest('[data-fc]');
    if (!control) return;
    const [act, a, b] = control.dataset.fc.split(':'),
      i = a === undefined ? undefined : Number(a),
      v = Number(b);
    const p = t.pending;
    const close = () => {
      if (pop.open) pop.close();
    };
    const focus = () => {
      close();
      tab = 0;
      render(true);
      main.querySelector('textarea')?.focus();
    };
    const msg = val('message');
    switch (act) {
      case 'exit':
        return root.close();
      case 'dismiss':
        return close();
      case 'list':
        return list();
      case 'open':
        return open(tasks[i]);
      case 'reset':
        if (tasks.some((item) => item.demo))
          tasks.find((item) => item.demo).code = 'T' + String(Date.now()).slice(-7);
        tasks.unshift(sample());
        return open(tasks[0]);
      case 'new':
        return show(
          '新建任务',
          '<h3>任务标题</h3>' +
            field('title', '', '输入任务标题') +
            '<h3>智能体团队</h3>' +
            teams
              .map(
                (team, j) =>
                  `<label class="fc-row"><input name="team" value="${j}" type="radio" ${j ? '' : 'checked'}>${team}</label>`,
              )
              .join('') +
            '<h3>协作模式</h3>' +
            tag('自由协作') +
            '<h3>目标与完成条件</h3>' +
            field('goal'),
          btn('create', '创建并讨论', 'primary'),
        );
      case 'create':
        if (!val('title') || !val('goal')) return error('请填写标题和目标');
        return launch({
          title: val('title'),
          goal: val('goal'),
          team: teams[pop.querySelector(':checked').value],
          agents: pop.querySelector(':checked').value === '1' ? [...experts, '架构专家'] : experts,
        });
      case 'tab':
        tab = i;
        render(i === 0);
        if (i) main.querySelector('.fc-feed').scrollTop = 0;
        return;
      case 'member':
        return show(
          who(i),
          row(avatar(i), t.members[i].agent ? h(t.team) : '项目成员'),
          (!t.done ? btn('invite:' + i, '@ 咨询', 'plain') : '') +
            (editable() && i !== t.current ? btn('target:' + i, '转交', 'primary') : ''),
        );
      case 'speaker':
        return show('切换发言人', people('as'));
      case 'as':
        speaker = i;
        return focus();
      case 'mention':
        return show('邀请成员', people('invite'));
      case 'invite':
        draft = draft.replace(/@$/, '') + '@' + who(i) + ' ';
        return focus();
      case 'reply':
        reply = i;
        return focus();
      case 'unreply':
        reply = null;
        return focus();
      case 'unref':
        ref = null;
        return focus();
      case 'cite':
        if (i === undefined)
          return show(
            '引用产物',
            t.files
              .map((f, j) =>
                btn(
                  'cite:' + j + ':' + (f.live < 0 ? f.versions.length - 1 : f.live),
                  f.name + ' v' + (f.live < 0 ? f.versions.length : f.live + 1),
                  'fc-quote',
                ),
              )
              .join('') || '暂无产物',
          );
        ref = [i, v];
        return focus();
      case 'send': {
        if (!msg && !ref) return focus();
        const from = t.events.length;
        add(speaker, msg || '请查看引用的产物。', { reply, refs: ref ? [ref] : [] });
        t.members.forEach((m, j) => {
          if (j === speaker || !msg.includes('@' + m.name)) return;
          if (!m.agent) {
            log('待回答 · ' + m.name);
            return;
          }
          const answer = t.demo
            ? j === t.test
              ? '建议分别验证超额、重复提交、跨组织下单，并核对取消后的释放时点。'
              : '当前规则按组织分别核算。取消释放时点需以生效的需求说明书为准。'
            : '已查看任务目标和引用材料。建议先确认验收范围，再决定是否转交执行。';
          add(j, answer, { reply: from });
          t.runs.unshift(m.name + ' · 只读咨询 · ' + msg);
        });
        draft = '';
        reply = ref = null;
        return focus();
      }
      case 'note':
        return show(
          '确认关键结论',
          h(t.events[i].text),
          btn('confirm:' + i, '确认记录', 'primary'),
        );
      case 'confirm':
        t.notes.push(i);
        log('确认结论 · ' + t.events[i].text);
        break;
      case 'jump':
        close();
        tab = 0;
        render();
        main.querySelector('#fc-event-' + i)?.scrollIntoView({ block: 'center' });
        return;
      case 'view':
        return preview(i, v);
      case 'publish':
        return show(
          i == null ? '提交产物' : '提交新版',
          (i == null ? field('filename', '', '产物名称') : h(t.files[i].name)) +
            field('content', i == null ? '' : t.files[i].versions.at(-1).text, '产物内容'),
          btn('savefile' + (i == null ? '' : ':' + i), '提交', 'primary'),
        );
      case 'savefile': {
        const name = t.files[i]?.name || val('filename');
        if (!name || !val('content')) return error('请输入名称和内容');
        if (i == null && t.files.some((f) => f.name === name))
          return error('已有同名产物，请使用提交新版');
        submit(name, val('content'), 0, i);
        if (t.demo && i === 1) {
          delete t.fixed;
          t.validated = false;
        }
        break;
      }
      case 'approve':
        t.files[i].live = v;
        log(t.files[i].name + ' v' + (v + 1) + ' 已生效');
        add(null, '版本更新 · ' + t.files[i].name + ' v' + (v + 1) + ' 已生效，请复核旧版工作。');
        if (t.demo && i < 2) {
          t.validated = false;
          if (i === 1) delete t.fixed;
        }
        break;
      case 'handoff':
        return show(
          '转交给',
          people('target', (_, j) => j !== t.current),
        );
      case 'target':
        return transfer(i);
      case 'offer': {
        if (!val('next') || !val('summary')) return error('请补充交接摘要和下一步');
        const executor = t.members[active].agent
          ? Number(pop.querySelector('input[name=exec]:checked').value)
          : active;
        t.pending = {
          to: active,
          executor,
          summary: val('summary'),
          next: val('next'),
          blocked: !!pop.querySelector('#fcOffline')?.checked,
          refs: [...pop.querySelectorAll('[data-file]:checked')].map((el) => [
            +el.dataset.file,
            +el.dataset.version,
          ]),
        };
        if (
          t.demo &&
          active === t.test &&
          ![0, 1].every((f) => t.pending.refs.some((r) => r[0] === f))
        ) {
          delete t.pending;
          return error('测试需要需求说明书和代码变更');
        }
        log('发起转交 → ' + who(active));
        save();
        render();
        return receive();
      }
      case 'receive':
        return receive();
      case 'retry':
        p.blocked = false;
        log('仓库权限检查通过');
        save();
        return receive();
      case 'withdraw':
      case 'reject':
        log(act === 'withdraw' ? '已撤回转交' : '接手方退回补充');
        add(null, t.log[0]);
        delete t.pending;
        break;
      case 'accept': {
        const text = who(t.current) + ' → ' + who(p.to) + ' · ' + who(p.executor) + ' 已接手';
        t.current = p.to;
        t.executor = p.executor;
        t.next = p.next;
        t.busy = t.members[p.to].agent;
        add(null, text, { card: p });
        log(text);
        t.input = p;
        delete t.pending;
        tab = 0;
        break;
      }
      case 'record': {
        const card = t.events[i].card;
        return show(
          '交接记录',
          '<div class="fc-text">' +
            h(card.summary) +
            '</div><h3>下一步</h3>' +
            h(card.next) +
            '<h3>当时交付版本</h3>' +
            refs(card.refs),
        );
      }
      case 'finish':
      case 'stop': {
        t.busy = false;
        const done = act === 'finish';
        t.runs.unshift(who(t.current) + ' · ' + (done ? '已完成' : '已停止') + ' · ' + t.next);
        if (done && t.demo && t.current === 5) {
          t.fixed = t.files[0].live;
          t.validated = false;
          submit(
            t.files[1].name,
            '订单服务 · C' +
              (17 + t.files[1].versions.length) +
              ' · 已按需求 v' +
              (t.fixed + 1) +
              ' 更新取消释放规则。',
            5,
            1,
            true,
          );
        }
        if (done && t.demo && t.current === t.test) {
          const basis = t.input.refs
            .slice(0, 2)
            .map(([f, j]) => t.files[f].name + ' v' + (j + 1))
            .join('、');
          t.validated =
            (t.files[0].live === 1 && t.files[1].versions.length === 1) ||
            t.fixed === t.files[0].live;
          submit(
            '测试报告.md',
            basis +
              '\n' +
              (t.validated
                ? '超额拦截、取消释放、重复提交和跨组织验证均通过。'
                : '当前实现与新依据需重新核对，请先修订代码。'),
            t.current,
            t.files.findIndex((f) => f.name === '测试报告.md') < 0
              ? undefined
              : t.files.findIndex((f) => f.name === '测试报告.md'),
            true,
          );
        }
        t.next = done ? '核对执行成果，转交或提交验收。' : '补充工作说明后重新安排。';
        add(t.current, done ? '已完成本轮工作，请确认结果。' : '本轮已停止。');
        break;
      }
      case 'review':
        return review();
      case 'request':
        if (t.demo && !t.validated)
          return error('尚无匹配当前版本的验证报告，请转交测试专家验证。');
        if (!t.notes.length && !t.files.length) return error('请先确认结论或提交产物。');
        t.review = true;
        t.next = '等待 ' + t.owner + ' 验收';
        log('提交验收');
        break;
      case 'return':
        if (!val('feedback')) return error('请填写修改意见');
        t.review = false;
        t.next = val('feedback');
        add(0, '退回修改 · ' + t.next);
        log('退回修改');
        break;
      case 'pass':
        if (pop.querySelector('[data-check]:not(:checked)')) return error('请逐项核对完成条件');
        t.review = false;
        t.done = true;
        t.next = '验收通过';
        log(t.owner + ' 验收通过');
        add(null, '验收通过，任务已完成。');
        break;
      default:
        return;
    }
    close();
    render(tab === 0);
  });
}
