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
    ready: '待安排',
    running: '执行中',
    waiting: '待接手',
    review: '待验收',
    done: '已完成',
  }[flow.phase];
}
export function mountFreeFlow(root, task, persist, readOnly = false) {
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
  function save(action) {
    if (dialog.open) dialog.close();
    f.log.unshift(clock() + '　' + action);
    persist(f);
    render();
  }
  function record(run, i) {
    const m = f.members[run.by];
    return `<section class="lf-step">${face(m)}<div>${line('<strong>' + esc(m.name) + '</strong>', '<small>' + esc(run.time) + '</small>', spacer, button('run:' + i, run.status === '执行中' ? '进入会话' : '查看记录'))}
 <div class="lf-text">${esc(run.result || run.request)}</div>${links(run.outputs)}
 </div></section>`;
  }
  function overview() {
    return `<div class="lf-summary"><dl><dt>智能体团队</dt><dd>${esc(f.team)}</dd><dt>任务负责人</dt><dd>${esc(who(f.origin))}</dd></dl>
 <div class="lf-text">${esc(task.desc)}</div>${task.attachments?.length ? '<small>资料 · ' + esc(task.attachments.map((x) => x.name || x.fileName).join('、')) + '</small>' : ''}
 ${f.decisions.length ? '<details><summary>已确认的结论 · ' + f.decisions.length + '</summary>' + f.decisions.map((d) => '<p>' + esc(d) + '</p>').join('') + '</details>' : ''}</div>
 ${f.runs.length ? '<h4>执行进展</h4>' + f.runs.map(record).join('') : empty('选择第一位处理人后，这里会显示执行进展。')}`;
  }
  function runs() {
    return (
      f.runs.map(record).join('') +
      '<h4>操作记录</h4>' +
      f.log.map((s) => '<p>' + esc(s) + '</p>').join('')
    );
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
  function comments() {
    return (
      (f.comments
        .map(
          (c, i) =>
            `<div class="lf-doc">${line(esc(c.by), '<small>' + esc(c.time) + '</small>', spacer, f.decisions.includes(c.text) ? '已确认为结论' : writable() && f.phase === 'ready' ? button('decide:' + i, '确认结论') : '')}<p>${esc(c.text)}</p></div>`,
        )
        .join('') || empty('暂无评论')) +
      (writable()
        ? input('comment', '', '补充意见或需要确认的问题') +
          line(spacer, button('post', '发表评论', 'plain'))
        : '')
    );
  }
  function conversation() {
    const r = f.runs[session];
    return `<div class="lf-summary">${line(face(f.members[r.by]), '<strong>' + esc(who(r.by)) + '</strong>', spacer, button('back', '返回任务'))}
 <p>${esc(r.request)}</p>
 <details><summary>本轮依据 · ${r.inputs.length} 份产物</summary><p>${esc(r.context)}</p>${links(r.inputs)}</details></div>
 ${r.steps.map((s) => (s.consult ? '<details><summary>已咨询 ' + esc(s.consult) + '</summary><p>' + esc(s.question) + '</p><p>' + esc(s.reply) + '</p></details>' : '<p>' + esc(s.text) + '</p>')).join('')}
 <div class="lf-text">${esc(r.result || '正在处理…')}</div>${links(r.outputs)}
 ${r.status === '执行中' && writable() ? input('ask', '', '补充要求，或请其他专家协助') + line(button('consult', '@ 专家协助'), spacer, button('send', '发送', 'plain')) : ''}`;
  }
  function actions() {
    if (!writable()) return '';
    if (session >= 0 && f.runs[session].status !== '执行中') return '';
    if (f.phase === 'running')
      return (
        button('stop', '停止本轮') +
        (session < 0 ? button('run:' + (f.runs.length - 1), '进入会话', 'plain') : '') +
        button('finish', '完成本轮', 'primary')
      );
    if (f.phase === 'waiting')
      return button('withdraw', '撤回') + button('receive', '查看交接', 'primary');
    if (f.phase === 'review')
      return button('revision', '退回修改', 'plain') + button('accept', '验收通过', 'primary');
    return (
      (f.runs.some((r) => r.status === '已完成') || f.files.length || f.decisions.length
        ? button('check', '提交验收', 'plain')
        : '') + button('next', f.runs.length ? '安排下一步' : '选择处理方', 'primary')
    );
  }
  function render() {
    const title =
      f.phase === 'waiting'
        ? '等待 ' + who(f.pending.by) + ' 接手'
        : f.phase === 'review'
          ? '请核对本次交付成果'
          : f.phase === 'done'
            ? '验收通过'
            : f.phase === 'running'
              ? latest().request
              : f.summary;
    const tabs = [
      '任务概览',
      '执行记录',
      '产物 ' + f.files.length,
      '评论' + (f.comments.length ? ' ' + f.comments.length : ''),
    ];
    const top = `<div class="lf-current">${face(current())}<div>${line('<strong>' + esc(who(f.current)) + '</strong>', '<span class="lf-badge">' + freeBadge(f) + '</span>', spacer, '<small>自由协作</small>')}<div class="lf-text">${esc(title)}</div></div></div>`;
    body.innerHTML = `${session < 0 ? top : ''}
 ${session < 0 ? '<nav>' + tabs.map((label, i) => button('tab:' + i, label, i === tab ? 'active' : 'tab')).join('') + '</nav>' : ''}
 <div class="lf-scroll">${session >= 0 ? conversation() : [overview, runs, files, comments][tab]()}</div>
 <footer>${actions()}</footer>`;
  }
  function menu(key, filter) {
    return f.members
      .map((m, i) =>
        filter(m, i)
          ? `<button type="button" data-flow="${key}:${i}" class="lf-member">${face(m)}${esc(m.name)}${spacer}<small>${m.human ? '项目成员' : '团队专家'}</small></button>`
          : '',
      )
      .join('');
  }
  function next() {
    prompt(
      '安排下一步',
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
  function handoff(i) {
    selected = i;
    const m = f.members[i];
    const request =
      f.rework ||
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
        '<details><summary>自动带入上下文和 ' +
        f.files.length +
        ' 份产物</summary>' +
        input('context', [task.desc, ...f.decisions, f.summary].join('\n')) +
        f.files
          .map(
            (file, j) =>
              `<label><input type="checkbox" checked data-share="${j}"> ${esc(file.name)} v${file.live + 1}</label>`,
          )
          .join('') +
        '</details>',
      button('next', '返回') +
        button('assign', m.human && i !== f.current ? '确认转交' : '开始处理', 'primary'),
    );
  }
  function start(info) {
    f.current = info.by;
    f.phase = 'running';
    f.summary = info.request;
    f.runs.push({
      ...info,
      status: '执行中',
      steps: [{ text: '已读取任务目标和本轮交接资料。' }],
      time: clock(),
      outputs: [],
    });
    delete f.pending;
    delete f.rework;
    session = f.runs.length - 1;
    save('开始处理 · ' + who(info.by));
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
    const result = m.human
      ? ''
      : qa
        ? f.example
          ? '超额拦截、取消释放、重复提交均验证通过。'
          : '验证完成，已记录测试范围和结果。'
        : /需求|产品/.test(m.name)
          ? '已整理业务规则及验收条件。'
          : '已按本轮要求完成修改，交付变更说明。';
    const file = m.human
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
        input('content', file ? latest().request + '\n' + result : '', '产物内容') +
        '</details>',
      button('complete', '确认完成', 'primary'),
    );
  }
  function preview(i, v) {
    const file = f.files[i],
      doc = file.versions[v];
    prompt(
      file.name,
      line(
        'v' + (v + 1),
        esc(who(doc.by)),
        doc.time,
        spacer,
        file.live === v ? '当前生效' : v > file.live ? '待确认' : '历史版本',
      ) +
        '<p class="lf-text">' +
        esc(doc.text) +
        '</p>' +
        file.versions.map((_, j) => button('file:' + i + ':' + j, 'v' + (j + 1))).join('　'),
      v > file.live && writable() && f.phase === 'ready'
        ? button('apply:' + i + ':' + v, '确认生效', 'primary')
        : '',
    );
  }
  function dispatch(e) {
    const el = e.target.closest('[data-flow]');
    if (!el) return;
    e.stopPropagation();
    const [action, arg, value] = el.dataset.flow.split(':');
    const i = arg == null ? undefined : Number(arg),
      v = Number(value);
    switch (action) {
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
          request: get('request'),
          context: get('context'),
          inputs: [...dialog.querySelectorAll('[data-share]:checked')].map((box) => {
            const j = Number(box.dataset.share);
            return [j, f.files[j].live];
          }),
        };
        if (!f.members[selected].human || selected === f.current) return start(info);
        f.pending = info;
        f.phase = 'waiting';
        return save('邀请 ' + who(selected) + ' 接手');
      }
      case 'withdraw':
      case 'reject':
        f.phase = 'ready';
        delete f.pending;
        return save(action === 'withdraw' ? '已撤回' : '已退回');
      case 'receive':
        return prompt(
          who(f.pending.by) + ' · 接手任务',
          '<p>' +
            esc(f.pending.request) +
            '</p><details><summary>交接资料</summary><p>' +
            esc(f.pending.context) +
            '</p>' +
            links(f.pending.inputs) +
            '</details>',
          button('reject', '退回') + button('take', '确认接手', 'primary'),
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
        return save('咨询 ' + who(i));
      }
      case 'send':
        if (!get('ask')) return;
        latest().steps.push({ text: get('ask') });
        return save('补充执行要求');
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
        return save(who(r.by) + ' · ' + r.status);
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
        save('提交产物 · ' + f.files[idx].name);
        return preview(idx, j);
      }
      case 'apply':
        f.files[i].live = v;
        return save('确认生效 · ' + f.files[i].name + ' v' + (v + 1));
      case 'post':
        if (!get('comment')) return;
        f.comments.push({ by: who(f.origin), text: get('comment'), time: clock() });
        return save('补充评论');
      case 'decide':
        f.decisions.push(f.comments[i].text);
        return save('已确认结论');
      case 'check':
        return prompt(
          '提交验收',
          '<p>' + esc(task.desc) + '</p>' + links(snapshot()) + input('summary', f.summary),
          button('submit', '提交验收', 'primary'),
        );
      case 'submit':
        if (!get('summary')) return warn('请填写交付摘要');
        f.phase = 'review';
        f.summary = get('summary');
        tab = 2;
        return save('已提交验收');
      case 'accept':
        return prompt(
          '确认验收',
          '<p>' + esc(task.desc) + '</p><p>' + esc(f.summary) + '</p>' + links(snapshot()),
          button('done', '确认完成', 'primary'),
        );
      case 'done':
        f.phase = 'done';
        tab = 0;
        return save('验收通过');
      case 'revision':
        return prompt(
          '退回修改',
          input('reason', '', '填写修改意见'),
          button('return', '确认退回', 'primary'),
        );
      case 'return':
        if (!get('reason')) return warn('请填写修改意见');
        f.rework = get('reason');
        f.summary = f.rework;
        f.phase = 'ready';
        tab = 0;
        return save('退回修改 · ' + f.rework);
    }
    render();
  }
  body.addEventListener('click', dispatch);
  dialog.addEventListener('click', dispatch);
  render();
}
