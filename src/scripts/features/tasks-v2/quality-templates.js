const gate = (name, method, level = '必须', scope = '交付', keyword = '') => ({
  name,
  method,
  level,
  scope,
  keyword,
});
const presets = [
  {
    name: '标准功能开发',
    path: '需求分析 → 开发 → 测试 → 验收',
    checks: [
      gate('需求确认', '人工', '开发前', '需求'),
      gate('开发自测', '工具'),
      gate('测试验证', '智能体'),
      gate('代码审查', '人工', '建议'),
    ],
  },
  { name: '快速功能开发', path: '开发 → 验收', checks: [gate('开发自测', '工具')] },
  { name: '缺陷修复', path: '定位 → 修复 → 回归测试 → 验收', checks: [gate('回归测试', '智能体')] },
  {
    name: '技术调研',
    path: '调研 → 方案评审 → 验收',
    checks: [gate('调研报告', '产物', '必须', '交付', '报告'), gate('方案确认', '人工')],
  },
];
const key = (team) => 'lingee_quality_templates_v1_' + team;
export function templates(team) {
  return JSON.parse(localStorage.getItem(key(team)) || JSON.stringify(presets));
}
function esc(value) {
  const node = document.createElement('span');
  node.textContent = value;
  return node.innerHTML.replaceAll('"', '&quot;');
}
const btn = (op, label, style = 'link') =>
  '<button type="button" class="lf-' + style + '" data-quality="' + op + '">' + label + '</button>';
export function templateList(team, choose = false, index = -1) {
  const list = templates(team);
  return (
    '<div class="lf lf-quality"><div class="lf-row"><strong>协作模板</strong><span class="lf-space"></span>' +
    btn('new', '＋ 新建模板') +
    '</div>' +
    (choose
      ? '<label class="lf-choice"><input type="radio" name="quality" value="-1" ' +
        (index < 0 ? 'checked' : '') +
        '> 不使用模板</label>'
      : '<small>仅保存在本机，修改仅对后续套用的任务生效。</small>') +
    list
      .map(
        (t, i) =>
          '<div class="lf-doc"><div class="lf-row"><label class="lf-choice">' +
          (choose
            ? '<input type="radio" name="quality" value="' +
              i +
              '" ' +
              (i === index ? 'checked' : '') +
              '> '
            : '') +
          esc(t.name) +
          '</label><span class="lf-space"></span>' +
          btn(i, '配置') +
          '</div><small>建议路径　' +
          esc(t.path) +
          '</small><div>' +
          t.checks
            .map((c) => '<span class="lf-chip">' + esc(c.name) + ' · ' + c.level + '</span>')
            .join('') +
          '<span class="lf-chip">负责人验收</span></div></div>',
      )
      .join('') +
    '</div>'
  );
}
export function wireTemplates(host, team, choose = false) {
  host.innerHTML = team ? templateList(team, choose) : '请先选择团队';
  host.onclick = (e) => {
    const b = e.target.closest('[data-quality]');
    if (!b || !team) return;
    e.stopPropagation();
    const list = templates(team);
    const index = b.dataset.quality === 'new' ? list.length : Number(b.dataset.quality);
    const t = list[index] || { name: '', path: '', checks: [gate('', '人工')] };
    const d = document.createElement('dialog');
    d.className = 'lf lf-dialog lf-editor';
    d.setAttribute('aria-label', '协作模板配置');
    const field = (k, v, hint) =>
      '<input class="lf-search" maxlength="80" data-prop="' +
      k +
      '" value="' +
      esc(v) +
      '" placeholder="' +
      hint +
      '" aria-label="' +
      hint +
      '">';
    const radios = (k, v, opts, id) =>
      '<div class="lf-row"><small>' +
      { method: '判定方式', level: '控制强度', scope: '复验依据' }[k] +
      '</small>' +
      opts
        .map(
          (o) =>
            '<label><input type="radio" name="' +
            k +
            id +
            '" data-prop="' +
            k +
            '" value="' +
            o +
            '" ' +
            (v === o ? 'checked' : '') +
            '> ' +
            o +
            '</label>',
        )
        .join('') +
      '</div>';
    let seq = 0;
    function row(c) {
      const id = seq++;
      return (
        '<div class="lf-doc" data-gate><div class="lf-row">' +
        field('name', c.name, '检查点名称') +
        btn('remove', '移除') +
        '</div>' +
        radios('method', c.method, ['人工', '智能体', '工具', '产物'], id) +
        field('keyword', c.keyword, '文件名包含，如 测试报告') +
        radios('level', c.level, ['建议', '必须', '开发前'], id) +
        radios('scope', c.scope, ['需求', '交付'], id) +
        '</div>'
      );
    }
    d.innerHTML =
      '<header>配置协作模板<span class="lf-space"></span>' +
      btn('cancel', '取消') +
      '</header><section>' +
      field('name', t.name, '模板名称') +
      field('path', t.path, '建议路径，如 开发 → 测试 → 验收') +
      '<h4>交付检查点</h4><small>开发前检查限制开发专家接手。需求项跟随需求变更，交付项跟随需求和交付版本变更。</small><div data-rows>' +
      t.checks.map(row).join('') +
      '</div>' +
      btn('add', '＋ 添加检查点') +
      '<p>最后由任务负责人验收</p><div role="alert"></div></section><footer>' +
      btn('save', '保存模板', 'primary') +
      '</footer>';
    document.body.append(d);
    d.onclose = () => d.remove();
    d.onclick = (ev) => {
      const op = ev.target.closest('[data-quality]')?.dataset.quality;
      if (op === 'cancel') return d.close();
      if (op === 'remove') return ev.target.closest('[data-gate]').remove();
      if (op === 'add') {
        d.querySelector('[data-rows]').insertAdjacentHTML('beforeend', row(gate('', '人工')));
        d.querySelector('[data-gate]:last-child input').focus();
      }
      if (op !== 'save') return;
      const read = (root, k) =>
        root.querySelector('[data-prop="' + k + '"]:is(:checked,:not([type=radio]))').value.trim();
      const name = read(d, 'name'),
        path = read(d, 'path');
      const checks = Array.from(d.querySelectorAll('[data-gate]'), (r) =>
        gate(...['name', 'method', 'level', 'scope', 'keyword'].map((k) => read(r, k))),
      );
      const warn = (msg) => (d.querySelector('[role=alert]').textContent = msg);
      if (
        !name ||
        !path ||
        !checks.length ||
        checks.some((c) => !c.name || (c.method === '产物' && !c.keyword))
      )
        return warn('请填写模板名称、建议路径、检查点名称及产物匹配词');
      if (
        list.some((x, i) => i !== index && x.name === name) ||
        new Set(checks.map((c) => c.name)).size !== checks.length
      )
        return warn('模板或检查点名称重复');
      list[index] = { name, path, checks };
      localStorage.setItem(key(team), JSON.stringify(list));
      host.innerHTML = templateList(team, choose, index);
      d.close();
    };
    d.showModal();
  };
}
export function chosenTemplate(host, team) {
  return templates(team)[host.querySelector('input[name=quality]:checked')?.value];
}
