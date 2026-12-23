import { wireTemplates, chosenTemplate } from '../quality-templates.js';
import analyst from '../../../../assets/expert-avatars/cosmic-product-manager.png';
import developer from '../../../../assets/expert-avatars/cosmic-plugin-developer.png';
import tester from '../../../../assets/expert-avatars/cosmic-qa-engineer.png';
import lead from '../../../../assets/expert-avatars/cosmic-team-lead.png';
import person from '../../../../assets/avatars/avatar-01.png';

const esc = (value) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const button = (action, label, kind = 'link') =>
  `<button type="button" class="lf-${kind}" data-flow="${action}">${esc(label)}</button>`;
const line = (...items) => `<div class="lf-row">${items.join('')}</div>`;
const spacer = '<span class="lf-space"></span>';
const clock = () => new Date().toTimeString().slice(0, 5);
const face = (m) =>
  `<img width="32" height="32" alt="" src="${m.human ? person : /测试|验证/.test(m.name) ? tester : /需求|产品/.test(m.name) ? analyst : /组长|负责人/.test(m.name) ? lead : developer}">`;
const input = (name, value, placeholder = '') =>
  `<textarea rows="3" maxlength="2400" data-entry="${name}" placeholder="${esc(placeholder)}">${esc(value)}</textarea>`;
const empty = (copy) => `<p class="lf-empty">${esc(copy)}</p>`;
export function freeStart(team, experts, people, goal) {
  return {
    team,
    members: [
      ...experts.map((name) => ({ name })),
      ...people.map((name) => ({ name, human: true })),
    ],
    phase: 'ready',
    current: experts.length,
    goal,
    files: [],
    runs: [],
    comments: [],
    decisions: [],
    log: [],
    summary: '尚未开始',
    origin: experts.length,
  };
}
export function freeBadge(flow) {
  return {
    ready: flow.runs.length ? '待安排下一步' : '待分配',
    running: '执行中',
    waiting: '待接手',
    review: '待验收',
    done: '已完成',
  }[flow.phase];
}
export function mountFreeFlow(root, task, persist, readOnly, showFilePanel, hideFilePanel) {
  const f = task.freeFlow;
  const current = () => f.members[f.current];
  const who = (i) => f.members[i].name;
  const latest = () => f.runs.at(-1);
  const writable = () => !readOnly && f.phase !== 'done';
  let tab = 0,
    session = -1,
    selected = f.current;
  const dialog = document.createElement('dialog');
  dialog.className = 'lf lf-dialog';
  dialog.setAttribute('aria-label', '任务操作');
  const body = document.createElement('div');
  body.className = 'lf lf-body';
  root.replaceChildren(body, dialog);
  const get = (name) => root.querySelector('[data-entry="' + name + '"]')?.value.trim() || '';
  const item = (i, v = f.files[i].live) =>
    button('file:' + i + ':' + v, f.files[i].name + '   v' + (v + 1), 'file');
  const snapshot = () => f.files.map((file, i) => [i, file.live]);
  const links = (versions) => versions.map(([i, v]) => item(i, v)).join('');
  function prompt(title, contents, actions = '') {
    dialog.innerHTML = `<header>${esc(title)}${spacer}${button('dismiss', '关闭')}</header><section>${contents}<div role="alert"></div></section>${actions ? '<footer>' + actions + '</footer>' : ''}`;
    if (!dialog.open) dialog.showModal();
    dialog.querySelector('section').scrollTop = 0;
  }
  function warn(message) {
    dialog.querySelector('[role=alert]').textContent = message;
  }
  function save(action, detail = {}) {
    f.activity.push({ by: owner, time: clock(), action, ...detail });
    if (dialog.open) dialog.close();
    hideFilePanel();
    if (!tab && session < 0) newest = true;
    persist(f);
    render();
  }
  const notes = () => [...f.decisions, ...(f.requirements || [])];
  let draft = '',
    newest = true;
  const owner = who(f.origin);
  const assignment = (r, i) =>
    i === 0
      ? '将任务分配给 ' + who(r.by)
      : f.runs[i - 1].by === r.by
        ? '请 ' + who(r.by) + ' 继续处理'
        : '将任务从 ' + who(f.runs[i - 1].by) + ' 转交给 ' + who(r.by);
  function history() {
    const events = [];
    const sample = f.example && f.runs[0]?.time === '09:22';
    const archived = sample && f.log.some((x) => x.startsWith('11:30') && x.includes('验收通过'));
    const times = sample ? (archived ? ['09:00', '09:28', '10:40'] : ['09:00', '09:28']) : [];
    f.runs.forEach((r, i) => {
      events.push({
        by: owner,
        time: times[i] || r.time,
        action: assignment(r, i),
        run: i,
        text: r.request,
      });
      r.steps
        .filter((s) => s.consult)
        .forEach((s) => {
          const seeded = sample && i === 1;
          events.push(
            {
              by: who(r.by),
              time: seeded ? '10:15' : r.time,
              action: '请 @' + s.consult + ' 协助',
              text: s.question,
            },
            {
              by: s.consult,
              time: seeded ? '10:18' : r.time,
              action: '回复了 ' + who(r.by),
              text: s.reply,
            },
          );
        });
      if (r.result)
        events.push({
          by: who(r.by),
          time: r.time,
          action: r.status + '本轮工作',
          run: i,
          text: r.result,
          files: r.outputs,
        });
    });
    f.comments.forEach((c, i) =>
      events.push({ by: c.by, time: c.time, action: '发表了评论', comment: i }),
    );
    if (archived)
      events.push(
        { by: who(f.current), time: '11:25', action: '提交验收', text: f.summary },
        { by: owner, time: '11:30', action: '验收通过' },
      );
    for (const entry of f.log.slice().reverse()) {
      const [time, action] = entry.split('　');
      if (!action || /开始处理|补充评论|咨询 | · 已完成| · 已停止/.test(action)) continue;
      if (
        times.includes(time) ||
        (sample && ['09:22', '10:35'].includes(time)) ||
        (archived && ['11:20', '11:30'].includes(time))
      )
        continue;
      events.push({ by: owner, time, action });
    }
    return events.sort((a, b) => a.time.localeCompare(b.time));
  }
  f.activity ??= history();
  function intent(c) {
    if (!c || c.by !== owner || c.choice || c.targets?.length !== 1) return false;
    const words = c.text.replace('@' + who(c.targets[0]), '').trim();
    return (
      !/不要|不用|不必|先别|暂不|无需|别再|不需要|不想|是否|能否|可否|可以吗|[?？]|怎么看|看看|看一下|建议|咨询|协助|确认一下|评估/.test(
        words,
      ) &&
      /处理|接手|接管|负责|跟进|来做|实现|开发|执行|完成|修复|修改|测试一下|验证一下|交给你|做一下|做一个|做个/.test(
        words,
      )
    );
  }
  function canOffer(c) {
    return (
      writable() &&
      f.phase === 'ready' &&
      intent(c) &&
      f.comments.at(-1) === c &&
      (c.offer || f.activity.at(-1)?.comment === f.comments.length - 1)
    );
  }
  function commentTools(c, i) {
    if (!c?.targets?.length) return '';
    if (canOffer(c)) {
      const m = f.members[c.targets[0]];
      return (
        '<div class="lf-offer"><strong>' +
        esc(m.human ? '将任务转交给' + m.name + '？' : '指定' + m.name + '执行任务？') +
        '</strong>' +
        '<small>' +
        (m.human ? '对方确认接手后开始处理' : '确认后立即开始执行') +
        ' · 随附任务背景和 ' +
        f.files.length +
        ' 份产物</small>' +
        line(
          button('adjust:' + i, '编辑交接内容'),
          spacer,
          button('only:' + i, '仅提及', 'plain'),
          button('delegate:' + i, m.human ? '确认转交' : '确认执行', 'primary'),
        ) +
        '</div>'
      );
    }
    if (c.choice === 'assigned') return '<small>已发起交接</small>';
    return c.targets
      .filter((j) => f.members[j].human)
      .map((j) =>
        line(
          '<small>' +
            esc(who(j)) +
            (c.replies?.includes(j) ? ' 已回复' : ' · 已模拟送达') +
            '</small>',
          writable() && !c.replies?.includes(j)
            ? button('inbox:' + i + ':' + j, '查看提醒 · 模拟')
            : '',
        ),
      )
      .join('');
  }
  function pass(info) {
    if (f.phase !== 'ready' || !writable()) return;
    const pre = blocked().filter((c) => c.level === '开发前');
    if (
      pre.length &&
      !f.members[info.by].human &&
      /开发|工程师|程序员|编码/.test(who(info.by)) &&
      !/测试|需求/.test(who(info.by))
    )
      return prompt(
        '开发前请先完成检查',
        pre.map((c) => button('verify:' + checks().indexOf(c), c.name)).join(' '),
      );
    const c = f.comments.at(-1);
    if (c && intent(c)) c.choice = info.comment != null ? 'assigned' : 'only';
    if (!f.members[info.by].human || info.by === f.current) return start(info);
    tab = 0;
    f.pending = info;
    f.phase = 'waiting';
    save('邀请 ' + who(info.by) + ' 接手', { text: info.request, files: info.inputs });
  }
  function requestFrom(c) {
    const words = c.text.replace('@' + who(c.targets[0]), '').trim();
    return words
      .replace(/^(请|麻烦)?你?(来)?(处理|跟进|接手|负责|做)(一下|下)?[。！!]*/, '')
      .trim() === ''
      ? task.desc || task.title
      : words;
  }
  function consultComment(comment, action) {
    const c = f.comments[comment];
    const experts = c.targets.map((j) => f.members[j]).filter((m) => !m.human);
    if (!experts.length) return save(action, { comment });
    f.activity.push({ by: owner, time: clock(), action, comment });
    for (const expert of experts) {
      const answer = /hello\s*world/i.test(task.title)
        ? '建议用单页展示 Hello World，检查浏览器打开后文字是否居中、窄屏是否完整显示。'
        : f.example
          ? /测试/.test(expert.name)
            ? '建议补测额度恰好用完、超出 1 元和取消后再次提交。'
            : /开发/.test(expert.name)
              ? '订单服务 C17 已加入提交前校验和重复提交保护。'
              : '按组织独立核算，订单取消后应释放该组织的占用额度。'
          : '建议对照验收条件核查边界情况和异常处理。';
      const reply = { by: expert.name, text: answer };
      if (expert === experts.at(-1)) return save('回复了 ' + owner, reply);
      f.activity.push({ ...reply, time: clock(), action: '回复了 ' + owner });
    }
  }
  function eventRow(event) {
    const { by, action, time, run, files = [], comment } = event;
    const member = f.members.find((m) => m.name === by) || { human: true };
    const c = f.comments[comment];
    const extra = canOffer(c)
      ? ''
      : c
        ? f.decisions.includes(c.text)
          ? '<small>已确认为结论</small>'
          : writable() && f.phase === 'ready'
            ? button('decide:' + comment, '确认结论')
            : ''
        : run != null
          ? button('run:' + run, f.members[f.runs[run].by].human ? '查看详情' : '查看会话')
          : '';
    const text = c?.text || event.text;
    return `<section class="lf-step">${face(member)}<div>
    ${line('<strong>' + esc(by) + '</strong>', '<span>' + esc(action) + '</span>', spacer, '<small>' + esc(time) + '</small>', extra)}
    ${text ? '<div class="lf-text">' + esc(text) + '</div>' : ''}
    ${commentTools(c, comment)}${links(files)}</div></section>`;
  }
  function composer() {
    if (!writable() || tab || session >= 0) return '';
    return (
      '<div class="lf-compose"><textarea rows="2" maxlength="2400" data-entry="comment" placeholder="写评论，输入 @ 请成员或专家协助">' +
      esc(draft) +
      '</textarea>' +
      line(button('mention', '@ 提及'), spacer, button('post', '发送', 'primary')) +
      '</div>'
    );
  }
  function mentions(text) {
    return f.members.flatMap((m, i) => {
      if (i === f.origin) return [];
      const parts = text.split('@' + m.name);
      return parts.slice(1).some((t) => !t || /^[\s，。！？、,.!?：:；;@]/.test(t)) ? [i] : [];
    });
  }
  function participants() {
    const ids = new Set([f.origin, f.current, ...(f.invited || [])]);
    if (f.pending) ids.add(f.pending.by);
    const addName = (name) => {
      const i = f.members.findIndex((m) => m.name === name);
      if (i >= 0) ids.add(i);
    };
    for (const run of f.runs) {
      ids.add(run.by);
      for (const step of run.steps) if (step.consult) addName(step.consult);
    }
    for (const c of f.comments) {
      addName(c.by);
      for (const id of c.targets ?? mentions(c.text)) ids.add(id);
    }
    for (const event of f.activity) addName(event.by);
    return ids;
  }
  function roster() {
    const ids = participants();
    const chips = [...ids].map((i) => {
      const m = f.members[i];
      const label = esc(m.name);
      const canTag = writable() && i !== f.origin;
      const title = (canTag ? '@ ' : '') + label + (m.human ? ' · 项目成员' : ' · 智能体');
      const tag = canTag ? 'button' : 'span';
      return (
        '<' +
        tag +
        ' class="lf-chip" title="' +
        title +
        '" ' +
        (canTag ? 'type="button" data-flow="tag:' + i + '"' : '') +
        '>' +
        (m.human ? '<b>' + esc(m.name.slice(0, 1)) + '</b>' : face(m)) +
        '<span>' +
        label +
        '</span></' +
        tag +
        '>'
      );
    });
    return (
      '<div class="lf-roster"><small>参与者 ' +
      ids.size +
      '</small>' +
      chips.join('') +
      (writable() && ids.size < f.members.length
        ? '<button type="button" data-flow="invite" class="lf-plus" title="邀请参与者" aria-label="邀请参与者">＋</button>'
        : '') +
      '</div>'
    );
  }
  function pickMember(invite) {
    const ids = participants();
    prompt(
      invite ? '邀请参与者' : '@ 提及',
      '<input type="search" class="lf-search" placeholder="搜索成员或智能体" aria-label="搜索成员或智能体"><div class="lf-options"></div>',
    );
    const search = dialog.querySelector('.lf-search');
    const options = dialog.querySelector('.lf-options');
    const draw = () => {
      const query = search.value.trim().toLowerCase();
      const groups = [true, false].map((human) => {
        const items = menu(
          invite ? 'join' : 'tag',
          (m, i) =>
            !!m.human === human &&
            i !== f.origin &&
            (!invite || !ids.has(i)) &&
            m.name.toLowerCase().includes(query),
        );
        return items ? '<h4>' + (human ? '项目成员' : '团队智能体') + '</h4>' + items : '';
      });
      options.innerHTML = groups.join('') || empty('没有匹配的成员或智能体');
      options.scrollTop = 0;
    };
    draw();
    search.addEventListener('input', draw);
    search.focus();
  }
  const checks = () => f.template?.checks || [];
  const requirement = (file) => /需求|规格|验收标准/.test(file.name);
  function evidence(c) {
    return snapshot().filter(([i]) =>
      c.method === '产物'
        ? f.files[i].name.includes(c.keyword)
        : c.scope === '需求'
          ? requirement(f.files[i])
          : true,
    );
  }
  function invalidate(file) {
    const stale = checks().filter(
      (c) =>
        c.status === '通过' &&
        (!file ||
          requirement(file) ||
          (c.method === '产物' ? file.name.includes(c.keyword) : c.scope === '交付')),
    );
    if (!stale.length) return;
    stale.forEach((c) => (c.status = '待复验'));
    f.activity.push({
      by: owner,
      time: clock(),
      action: '需要重新验证',
      text: stale.map((c) => c.name).join('、'),
    });
  }
  const blocked = () => checks().filter((c) => c.level !== '建议' && c.status !== '通过');
  function checklist(interactive = true) {
    if (!f.template)
      return interactive && writable() && f.phase === 'ready'
        ? line('<small>自由协作 · 未使用模板</small>', spacer, button('templates', '套用协作模板'))
        : '';
    const required = checks().filter((c) => c.level !== '建议');
    const count = required.length - blocked().length + Number(f.phase === 'done');
    return (
      '<details class="lf-gates" open><summary>交付检查点　必检 ' +
      count +
      '/' +
      (required.length + 1) +
      '　' +
      esc(f.template.name) +
      '</summary><small>建议路径　' +
      esc(f.template.path) +
      '</small>' +
      checks()
        .map(
          (c, i) =>
            line(
              '<span class="lf-badge">' +
                (c.status || (c.level === '建议' ? '可选' : '待验证')) +
                '</span>',
              '<strong>' + esc(c.name) + '</strong>',
              '<small>' + c.level + ' · ' + c.method + '</small>',
              spacer,
              interactive && writable() && f.phase === 'ready'
                ? button(
                    'verify:' + i,
                    c.status === '通过' ? '查看结果' : c.method === '人工' ? '去确认' : '去验证',
                  )
                : '',
            ) +
            (c.result
              ? '<small class="lf-proof">' +
                (c.status === '待复验' ? '上次结果 · ' : '') +
                esc(c.by + ' · ' + c.result) +
                ' ' +
                links(c.files) +
                '</small>'
              : ''),
        )
        .join('') +
      line(
        '<span class="lf-badge">' +
          (f.phase === 'done' ? '通过' : f.phase === 'review' ? '待验收' : '待提交') +
          '</span>',
        '<strong>负责人验收</strong>',
        spacer,
        esc(owner),
      ) +
      '</details>'
    );
  }
  function verifier(c) {
    if (c.method === '工具') return '构建工具';
    if (c.method !== '智能体') return owner;
    const experts = f.members.filter((m) => !m.human);
    return experts.find((m) => /测试|验证/.test(m.name))?.name || experts[0]?.name || f.team;
  }
  function verify(i) {
    const c = checks()[i],
      files = evidence(c);
    if (c.status === '通过')
      return prompt(
        c.name + ' · 已通过',
        '<p>' + esc(c.by + ' · ' + c.result) + '</p>' + links(c.files),
      );
    const manual = c.method === '人工',
      artifact = c.method === '产物';
    const desc =
      '<p>' +
      esc(task.desc) +
      '</p>' +
      notes()
        .map((x) => '<p>' + esc(x) + '</p>')
        .join('') +
      (artifact ? '<p>文件名包含「' + esc(c.keyword) + '」</p>' : '') +
      links(files);
    if (
      (artifact && !files.length) ||
      (!artifact &&
        c.scope === '交付' &&
        !manual &&
        !files.some(([index]) => !requirement(f.files[index])))
    )
      return prompt(
        c.name,
        desc + '<p>缺少有效产物，请先提交对应文件。</p>',
        button('tofiles', '查看共享产物', 'primary'),
      );
    const tip = manual
      ? '已核对任务目标和验收条件。'
      : artifact
        ? '已找到 ' + files.length + ' 份匹配产物。'
        : c.method === '工具'
          ? '模拟构建成功，自测通过。'
          : f.example
            ? '额度边界、超额拦截、取消释放、重复提交、跨组织隔离均通过。'
            : '已核对任务目标与当前交付版本，未发现阻断问题。';
    prompt(
      c.name + ' · ' + c.method + (manual || artifact ? '' : '模拟验证'),
      desc +
        (manual || artifact
          ? ''
          : '<p class="lf-badge">模拟验证 · ' + esc(verifier(c)) + ' · 依据当前生效版本</p>') +
        '<h4>验证意见</h4>' +
        input('proof', tip),
      (artifact ? '' : button('fail:' + i, '未通过', 'plain')) +
        button('approve:' + i, manual ? '确认通过' : artifact ? '确认匹配' : '模拟通过', 'primary'),
    );
  }

  function overview() {
    const waiting = f.phase === 'waiting',
      done = f.phase === 'done',
      review = f.phase === 'review';
    const name = review || done ? f.origin : waiting ? f.pending.by : f.current;
    const label =
      review || done ? '验收人' : waiting ? '待接手人' : !f.runs.length ? '待安排人' : '当前执行人';
    const detail = waiting ? f.pending.request : done ? '已验收 · ' + f.summary : f.summary;
    return `<div class="lf-summary">
    <dl><dt>专家团</dt><dd>${esc(f.team)}</dd><dt>负责人</dt><dd>${esc(who(f.origin))}</dd></dl>
    ${roster()}
    <div class="lf-text"><small>任务目标　</small>${esc(task.desc)}</div>
    ${task.attachments?.length ? '<small>资料 · ' + esc(task.attachments.map((x) => x.name || x.fileName).join('、')) + '</small>' : ''}
    ${notes()
      .map((d) => '<div class="lf-text"><small>补充要求　</small>' + esc(d) + '</div>')
      .join('')}
    <div class="lf-current">${face(f.members[name])}<div>
    ${line('<small>' + label + '</small>', '<strong>' + esc(who(name)) + '</strong>', f.members[name].human ? '' : '<small>智能体</small>', spacer, '<span class="lf-badge">' + freeBadge(f) + '</span>')}
    <div class="lf-text">${esc(detail)}</div></div></div></div>
    ${checklist()}<h4>任务动态 · ${f.activity.length} ${spacer}${button('order', newest ? '最新在前 ↓' : '最早在前 ↑')}</h4>
    ${(newest ? f.activity.slice().reverse() : f.activity).map(eventRow).join('') || empty('暂无动态')}`;
  }
  function files() {
    return (
      (f.files
        .map(
          (file, i) => `<section class="lf-doc">${line(item(i), spacer, '<small>当前生效</small>')}
 ${line(...file.versions.map((v, j) => button('file:' + i + ':' + j, 'v' + (j + 1))), spacer, writable() && f.phase === 'ready' ? button('draft:' + i, '上传新版') : '')}</section>`,
        )
        .join('') || empty('尚无交付产物')) +
      (writable() && f.phase === 'ready' ? button('draft', '＋ 添加产物', 'plain') : '')
    );
  }
  function conversation() {
    const r = f.runs[session],
      human = f.members[r.by].human;
    return `<div class="lf-summary">${line(face(f.members[r.by]), '<strong>' + esc(who(r.by)) + '</strong>', human ? '项目成员' : '智能体', esc(r.status), spacer, button('back', '返回任务'))}
    <h4>交接要求</h4><p>${esc(r.request)}</p>
    <details><summary>收到的任务背景和产物（${r.inputs.length}）</summary><p class="lf-text">${esc(r.context)}</p>${links(r.inputs)}</details></div>
    <h4>执行过程</h4>
    ${r.steps.map((s) => (s.consult ? '<details><summary>已咨询 ' + esc(s.consult) + '</summary><p>' + esc(s.question) + '</p><p>' + esc(s.reply) + '</p></details>' : '<p><small>' + esc(s.by || who(r.by)) + '　</small>' + esc(s.text) + '</p>')).join('')}
    ${r.result ? '<h4>处理结果</h4>' + esc(r.result) + links(r.outputs) : ''}
    ${r.status === '执行中' && writable() ? input('ask', '', '补充要求，或请其他专家协助') + line(button('consult', '@ 专家协助'), spacer, button('send', '发送', 'plain')) : ''}`;
  }
  function actions() {
    if (!writable()) return '';
    if (session >= 0)
      return (
        button('back', '返回任务', 'plain') +
        (f.runs[session].status === '执行中'
          ? button('stop', '停止本轮') + button('finish', '完成本轮', 'primary')
          : '')
      );
    if (f.phase === 'waiting')
      return (
        button('withdraw', '撤回') +
        button('receive', '查看' + who(f.pending.by) + '的待办 · 模拟', 'primary')
      );
    if (f.phase === 'review')
      return button('revision', '退回修改', 'plain') + button('accept', '验收通过', 'primary');
    const add = button('more', '补充要求', 'plain');
    if (f.phase === 'running')
      return (
        add +
        button('run:' + (f.runs.length - 1), '查看执行过程', 'plain') +
        button('finish', '完成本轮', 'primary')
      );
    const ready = f.runs.some((r) => r.status === '已完成') || f.files.length;
    return (
      add +
      (ready ? button('check', f.template ? '提交验收' : '完成任务', 'plain') : '') +
      button('next', f.runs.length ? '转交任务' : '选择执行人', 'primary')
    );
  }
  function render() {
    const tabs = ['任务动态', '共享产物 · ' + f.files.length];
    body.innerHTML =
      (session < 0
        ? '<nav>' +
          tabs.map((label, i) => button('tab:' + i, label, i === tab ? 'active' : 'tab')).join('') +
          spacer +
          '<small>自由协作</small></nav>'
        : '') +
      '<div class="lf-scroll">' +
      (session >= 0 ? conversation() : [overview, files][tab]()) +
      '</div>' +
      composer() +
      '<footer>' +
      actions() +
      '</footer>';
  }
  function menu(key, filter) {
    return f.members
      .map((m, i) =>
        filter(m, i)
          ? `<button type="button" data-flow="${key}:${i}" class="lf-member">${face(m)}${esc(m.name)}${spacer}<small>${m.human ? '项目成员' : f.example && f.current === 1 && /测试/.test(m.name) && key === 'choose' ? '建议下一步' : '团队专家'}</small></button>`
          : '',
      )
      .join('');
  }
  function next() {
    prompt(
      f.runs.length ? '转交任务' : '选择执行人',
      (f.runs.length ? button('continue', '继续由' + who(f.current) + '处理', 'option') : '') +
        '<h4>团队专家</h4>' +
        menu('choose', (m, i) => !m.human && (i !== f.current || !f.runs.length)) +
        '<h4>项目成员</h4>' +
        menu('choose', (m, i) => m.human && (i !== f.current || !f.runs.length)) +
        (f.runs.some((r) => r.status === '已完成') || f.files.length || f.decisions.length
          ? button('check', '提交验收', 'option')
          : ''),
    );
  }
  let sourceComment;
  function handoff(i, comment) {
    sourceComment = comment;
    selected = i;
    const m = f.members[i];
    const request =
      (comment != null ? requestFrom(f.comments[comment]) : '') ||
      f.rework ||
      (f.example && f.files[0]?.live === 1 && /测试/.test(m.name) && f.current !== i
        ? '按需求说明书 v2 验证订单服务 C17，重点检查超额拦截、取消释放、重复提交和跨组织隔离，提交测试报告。'
        : '') ||
      (!f.runs.length
        ? task.desc
        : /测试|验证/.test(m.name)
          ? '验证本次修改，提交测试结果。'
          : i === f.current
            ? '继续完善当前成果。'
            : m.human
              ? '确认业务规则并给出处理意见。'
              : '根据已有成果继续处理。');
    prompt(
      '交给' + m.name,
      line(face(m), esc(m.name), spacer, '<small>' + esc(f.team) + '</small>') +
        '<h4>下一步</h4>' +
        input('request', request) +
        '<h4>随任务转交的背景和 ' +
        f.files.length +
        ' 份产物</h4>' +
        input('context', [task.desc, ...notes(), f.summary].join('\n')) +
        f.files
          .map(
            (file, j) =>
              `<label><input type="checkbox" checked data-share="${j}"> ${esc(file.name)} v${file.live + 1}</label>`,
          )
          .join(''),
      button('next', '返回') +
        button('assign', i !== f.current ? '确认转交' : '开始处理', 'primary'),
    );
  }
  function start(info) {
    const pending = f.pending;
    f.current = info.by;
    f.phase = 'running';
    f.summary = info.request;
    f.runs.push({
      ...info,
      status: '执行中',
      steps: [
        {
          text: current().human
            ? '已接手任务。'
            : '已读取任务目标和 ' + info.inputs.length + ' 份共享产物。',
        },
        ...(f.example && /测试/.test(current().name)
          ? [
              { text: '准备两组订单，分别验证额度刚好用完和超额 1 元。' },
              { text: '复核取消释放、重复提交和跨组织额度隔离。' },
            ]
          : []),
      ],
      time: clock(),
      outputs: [],
    });
    delete f.pending;
    delete f.rework;
    session = -1;
    tab = 0;
    const run = f.runs.length - 1;
    save(info === pending ? '接手了任务' : assignment(info, run), {
      by: info === pending ? who(info.by) : owner,
      text: info.request,
      run,
    });
  }
  function deliver(name, text, index) {
    const i = index ?? f.files.length;
    if (!f.files[i]) f.files.push({ name, versions: [] });
    const doc = f.files[i];
    doc.live = doc.versions.push({ text, by: f.current, time: clock() }) - 1;
    return [i, doc.live];
  }
  function finish() {
    const m = current();
    const qa = /测试|验证/.test(m.name);
    const hello = /hello\s*world/i.test(task.title) && !qa && !/需求|产品/.test(m.name);
    const result = hello
      ? '已完成 Hello World 页面，标题居中显示，支持手机和桌面浏览器。'
      : m.human
        ? f.example
          ? '已核对业务规则，确认取消订单后释放额度，各组织独立核算。'
          : ''
        : qa
          ? f.example
            ? '额度临界值、超额拦截、取消释放、重复提交、跨组织隔离，5 项验证通过。'
            : '验证完成，已记录测试范围和结果。'
          : /需求|产品/.test(m.name)
            ? '已整理业务规则及验收条件。'
            : '已按本轮要求完成修改，交付变更说明。';
    const file = hello
      ? 'index.html'
      : m.human
        ? ''
        : qa
          ? '测试报告.md'
          : /需求|产品/.test(m.name)
            ? '需求说明书.md'
            : '变更说明.md';
    prompt(
      '完成本轮',
      '<h4>处理结果</h4>' +
        input('result', result, '填写处理结果') +
        '<details><summary>' +
        (file ? '提交 ' + file : '添加产物') +
        '</summary>' +
        input('filename', file, '文件名') +
        input(
          'content',
          hello
            ? '<html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Hello World</title><body style="display:grid;place-items:center;min-height:100vh;margin:0"><h1>Hello World</h1></body></html>'
            : file
              ? latest().request + '\n' + result
              : '',
          '产物内容',
        ) +
        '</details>',
      button('complete', '确认完成', 'primary'),
    );
  }
  function preview(i, v) {
    const file = f.files[i],
      doc = file.versions[v];
    if (dialog.open) {
      const section = dialog.querySelector('section');
      let info = section.querySelector('.lf-inline-file');
      if (!info) {
        info = document.createElement('div');
        info.className = 'lf-inline-file lf-summary';
        section.prepend(info);
      }
      info.innerHTML =
        '<strong>' +
        esc(file.name) +
        ' v' +
        (v + 1) +
        '</strong><p class="lf-text">' +
        esc(doc.text) +
        '</p>';
      section.scrollTop = 0;
      return;
    }
    showFilePanel({
      id: 'free-' + task.id + '-' + i + '-' + v,
      fileName: file.name,
      docTitle: file.name,
      content: doc.text,
    });
    const head = root.querySelector('#tkDocPreview .tk-doc-preview-head');
    const controls = document.createElement('div');
    controls.className = 'lf lf-preview-tools';
    controls.innerHTML =
      line(
        '<strong>' + esc(file.name) + '</strong>',
        '<small>' + esc(who(doc.by)) + ' · ' + esc(doc.time) + '</small>',
      ) +
      line(
        ...file.versions.map((_, j) =>
          j === v
            ? '<strong class="lf-badge">v' + (j + 1) + '</strong>'
            : button('file:' + i + ':' + j, 'v' + (j + 1)),
        ),
        '<small>' +
          (file.live === v ? '当前生效' : v > file.live ? '待确认' : '历史版本') +
          '</small>',
        v > file.live && writable() && f.phase === 'ready'
          ? button('apply:' + i + ':' + v, '确认生效', 'primary')
          : '',
      );
    controls.addEventListener('click', dispatch);
    head.prepend(controls);
  }
  function dispatch(e) {
    const el = e.target.closest('[data-flow]');
    if (!el) return;
    e.stopPropagation();
    const [action, arg, value] = el.dataset.flow.split(':');
    const i = arg == null ? undefined : Number(arg),
      v = Number(value);
    switch (action) {
      case 'templates':
        prompt('套用协作模板', '<div data-picker></div>', button('use', '套用模板', 'primary'));
        wireTemplates(dialog.querySelector('[data-picker]'), f.team, true);
        return;
      case 'use': {
        const t = chosenTemplate(dialog, f.team);
        if (!t) return warn('请选择模板');
        f.template = t;
        return save('套用了协作模板 · ' + t.name);
      }
      case 'tofiles':
        dialog.close();
        tab = 1;
        break;
      case 'verify':
        return verify(i);
      case 'fail':
        return prompt(
          '记录未通过原因',
          input('proof', '', '填写问题和修改建议'),
          button('rejectgate:' + i, '确认未通过', 'primary'),
        );
      case 'rejectgate':
      case 'approve': {
        const c = checks()[i];
        const result = get('proof');
        if (!result) return warn('请填写验证意见');
        const by = verifier(c);
        Object.assign(c, {
          status: action === 'approve' ? '通过' : '未通过',
          result,
          files: evidence(c),
          by,
        });
        return save(c.name + ' · ' + c.status, { by, text: result, files: c.files });
      }

      case 'dismiss':
        dialog.close();
        return;
      case 'tab':
        tab = i;
        break;
      case 'back':
        session = -1;
        tab = 0;
        break;
      case 'run':
        session = i;
        break;
      case 'file':
        return preview(i, v);
      case 'next':
        return next();
      case 'continue':
        return handoff(f.current);
      case 'choose':
        return handoff(i);
      case 'assign': {
        if (!get('request')) return warn('请填写下一步工作');
        const info = {
          by: selected,
          from: f.current,
          request: get('request'),
          context: get('context'),
          inputs: [...dialog.querySelectorAll('[data-share]:checked')].map((box) => {
            const j = Number(box.dataset.share);
            return [j, f.files[j].live];
          }),
        };
        return pass({ ...info, comment: sourceComment });
      }
      case 'reason':
        return prompt(
          '退回给' + owner,
          input('why', '需要补充具体的交付要求和验收标准。'),
          button('receive', '返回') + button('reject', '确认退回', 'primary'),
        );
      case 'withdraw':
      case 'reject': {
        const target = who(f.pending.by);
        f.phase = 'ready';
        delete f.pending;
        return save(action === 'withdraw' ? '撤回了给 ' + target + ' 的交接' : '退回了交接请求', {
          by: action === 'withdraw' ? owner : target,
          text: action === 'reject' ? get('why') : '',
        });
      }
      case 'receive':
        return prompt(
          who(f.pending.by) + '的待办 · 模拟',
          '<strong>' +
            esc(task.title) +
            '</strong><p>' +
            esc(owner) +
            ' 邀请你接手</p><p>' +
            esc(f.pending.request) +
            '</p><details open><summary>交接资料</summary><p class="lf-text">' +
            esc(f.pending.context) +
            '</p>' +
            links(f.pending.inputs) +
            '</details>',
          button('reason', '退回') + button('take', '确认接手', 'primary'),
        );
      case 'take':
        return start(f.pending);
      case 'consult': {
        const members = menu('ask', (m, j) => !m.human && f.current !== j);
        return prompt('请专家协助', members || empty('团队内没有其他可咨询的专家'));
      }
      case 'ask': {
        const question = get('ask') || '请检查本轮工作还有哪些遗漏。';
        const answer = f.example
          ? '建议覆盖同一客户跨组织下单、重复提交以及取消后额度释放。'
          : '建议核对验收条件、异常分支和回归范围。';
        latest().steps.push({ consult: who(i), question, reply: answer });
        f.activity.push({
          by: owner,
          time: clock(),
          action: '请 @' + who(i) + ' 协助',
          text: question,
        });
        return save('回复了 ' + owner, { by: who(i), text: answer });
      }
      case 'more':
        return prompt(
          '补充要求',
          input('extra', '', '填写需要后续执行人关注的要求'),
          button('extra', '确认补充', 'primary'),
        );
      case 'extra':
      case 'send':
        {
          const text = get(action === 'extra' ? 'extra' : 'ask');
          if (!text) return action === 'extra' ? warn('请填写要求') : undefined;
          (f.requirements ??= []).push(text);
          invalidate();
          if (f.phase === 'running') latest().steps.push({ by: who(f.origin), text });
        }
        return save('补充了要求', { text: f.requirements.at(-1) });
      case 'finish':
        return finish();
      case 'complete':
      case 'stop': {
        const r = latest();
        if (action === 'complete') {
          if (!get('result')) return warn('请填写处理结果');
          const name = get('filename');
          if (name && !get('content')) return warn('请填写产物内容');
          if (name) {
            const idx = f.files.findIndex((doc) => doc.name === name);
            r.outputs.push(deliver(name, get('content'), idx < 0 ? undefined : idx));
            invalidate({ name });
          }
          r.result = get('result');
          r.status = '已完成';
        } else {
          r.result = '本轮已停止，保留此前成果。';
          r.status = '已停止';
        }
        f.summary = r.result;
        f.phase = 'ready';
        session = -1;
        tab = 0;
        return save(r.status + '本轮工作', {
          by: who(r.by),
          text: r.result,
          run: f.runs.length - 1,
          files: r.outputs,
        });
      }
      case 'draft':
        return prompt(
          i == null ? '添加产物' : '提交新版',
          i == null ? input('filename', '', '文件名') : esc(f.files[i].name),
          button('prepare' + (i == null ? '' : ':' + i), '下一步', 'primary'),
        );
      case 'prepare': {
        const name = i == null ? get('filename') : f.files[i].name;
        if (!name) return warn('请填写文件名');
        if (i == null && f.files.some((doc) => doc.name === name))
          return warn('同名文件请使用提交新版');
        return prompt(
          '提交产物',
          '<strong data-name="' +
            esc(name) +
            '">' +
            esc(name) +
            '</strong>' +
            input(
              'content',
              i == null ? '' : f.files[i].versions[f.files[i].live].text,
              '产物内容',
            ),
          button('publish' + (i == null ? '' : ':' + i), '提交', 'primary'),
        );
      }
      case 'publish': {
        if (!get('content')) return warn('请填写内容');
        const old = f.files[i]?.live;
        const [idx, j] = deliver(
          dialog.querySelector('[data-name]').dataset.name,
          get('content'),
          i,
        );
        if (old != null) f.files[idx].live = old;
        else invalidate({ name: f.files[idx].name });
        save('提交了产物', { files: [[idx, j]] });
        return preview(idx, j);
      }
      case 'apply':
        if (!writable() || f.phase !== 'ready' || v <= f.files[i].live) return;
        f.files[i].live = v;
        invalidate(f.files[i]);
        return save('确认生效 · ' + f.files[i].name + ' v' + (v + 1));
      case 'order':
        newest = !newest;
        break;
      case 'invite':
        return pickMember(true);
      case 'join':
        if (!writable() || participants().has(i)) return;
        (f.invited ??= []).push(i);
        return save('邀请了 ' + who(i) + ' 参与任务');
      case 'mention':
        return pickMember(false);
      case 'tag': {
        if (dialog.open) dialog.close();
        const area = body.querySelector('[data-entry=comment]');
        const pos = area.selectionStart;
        area.setRangeText(
          '@' + who(i) + ' ',
          area.value[pos - 1] === '@' ? pos - 1 : pos,
          area.selectionEnd,
          'end',
        );
        draft = area.value;
        area.focus();
        return;
      }
      case 'post': {
        const text = get('comment');
        if (!text) return;
        draft = '';
        const targets = mentions(text);
        const comment = f.comments.push({ by: owner, text, time: clock(), targets }) - 1;
        const c = f.comments[comment];
        if (f.phase === 'ready' && intent(c)) {
          c.offer = true;
          save('提出了任务安排', { comment });
          body.querySelector('.lf-offer')?.scrollIntoView({ block: 'nearest' });
          return;
        }
        return consultComment(
          comment,
          targets.some((j) => !f.members[j].human)
            ? '发起了咨询'
            : targets.length
              ? '提及了项目成员'
              : '发表了评论',
        );
      }
      case 'delegate':
      case 'adjust':
      case 'only': {
        const c = f.comments[i];
        if (!canOffer(c)) return;
        const by = c.targets[0];
        if (action === 'adjust') return handoff(by, i);
        if (action === 'only') {
          c.choice = 'only';
          if (!f.members[by].human) {
            const answer = /hello\s*world/i.test(task.title)
              ? '可以先做一个居中显示 Hello World 的静态网页。'
              : '我会先核对任务目标、已有产物和验收条件。';
            return save('回复了 ' + owner, { by: who(by), text: answer });
          }
          return save('仅提醒了 ' + who(by) + '，未转交任务');
        }
        return pass({
          by,
          from: f.current,
          comment: i,
          request: requestFrom(c),
          context: [task.desc, ...notes(), f.summary].filter(Boolean).join('\n'),
          inputs: snapshot(),
        });
      }
      case 'inbox':
        return prompt(
          who(v) + '的提醒 · 模拟',
          '<strong>' +
            esc(task.title) +
            '</strong><p>' +
            esc(owner) +
            ' 在任务中提到了你</p><p>' +
            esc(f.comments[i].text) +
            '</p>' +
            input('response', '', '回复' + owner),
          button('respond:' + i + ':' + v, '回复', 'primary'),
        );
      case 'respond': {
        const text = get('response');
        if (!text) return warn('请填写回复');
        (f.comments[i].replies ??= []).push(v);
        const comment = f.comments.push({ by: who(v), text, time: clock(), targets: [] }) - 1;
        return save('回复了 ' + owner, { by: who(v), comment });
      }
      case 'decide':
        f.decisions.push(f.comments[i].text);
        invalidate();
        return save('将评论确认为结论', { text: f.comments[i].text });
      case 'check':
        if (blocked().length)
          return prompt(
            '暂不能提交验收',
            '<p>请先完成以下检查</p>' +
              blocked()
                .map((c) =>
                  line(esc(c.name), spacer, button('verify:' + checks().indexOf(c), '去验证')),
                )
                .join(''),
          );
        return prompt(
          '提交验收',
          checklist(false) +
            '<p>' +
            esc(task.desc) +
            '</p>' +
            notes()
              .map((x) => '<p>' + esc(x) + '</p>')
              .join('') +
            links(snapshot()) +
            '<h4>交付摘要</h4>' +
            input('summary', f.summary),
          button('submit', '提交验收', 'primary'),
        );
      case 'submit':
        if (blocked().length) return warn('请先完成必检项');
        if (!get('summary')) return warn('请填写交付摘要');
        f.phase = 'review';
        f.summary = get('summary');
        tab = 0;
        return save('提交验收', { text: f.summary, files: snapshot() });
      case 'accept':
        return prompt(
          '确认验收',
          checklist(false) +
            '<p>' +
            esc(task.desc) +
            '</p><p>' +
            esc(f.summary) +
            '</p>' +
            links(snapshot()),
          button('done', '确认完成', 'primary'),
        );
      case 'done':
        if (blocked().length) return warn('请先完成必检项');
        f.phase = 'done';
        tab = 0;
        return save('验收通过', { files: snapshot(), text: f.summary });
      case 'revision':
        return prompt(
          '退回修改',
          input('reason', '', '填写修改意见'),
          button('return', '确认退回', 'primary'),
        );
      case 'return':
        if (!get('reason')) return warn('请填写修改意见');
        invalidate({ name: '交付' });
        f.rework = get('reason');
        f.summary = f.rework;
        f.phase = 'ready';
        tab = 0;
        return save('退回修改 · ' + f.rework);
    }
    render();
  }
  body.addEventListener('input', (e) => {
    if (e.target.dataset.entry !== 'comment') return;
    draft = e.target.value;
    if (!e.isComposing && e.data === '@') pickMember(false);
  });
  body.addEventListener('click', dispatch);
  dialog.addEventListener('click', dispatch);
  render();
}
