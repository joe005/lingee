import { getLoginAccount, getLoginPersonId } from '../../features/login.js';
export const agents = ['开发专家', '测试专家', '架构专家'];
export const workMembers = ['张工', '赵琳', '王工', '陈晨'];
export const teams = ['苍穹应用开发团队', '通用应用开发团队'];
export const isMachine = (name) => agents.includes(name) || teams.includes(name);
export const account = () => getLoginPersonId() || getLoginAccount() || 'guest';
export const isLocal = (work) => isMachine(work.who) && work.assignedBy === account();
export const workAssignee = (work) =>
  work.who + (isLocal(work) ? ' · 本机' : isMachine(work.who) ? ' · 非本机' : '');

const groups = [
  ['成员', ['我', ...workMembers]],
  ['本机智能体', agents],
  ['本机团队', teams],
];

export function assigneeOptions(selected = '', defer = true) {
  return (
    (defer ? '<option value="">稍后指定</option>' : '') +
    groups
      .map(
        ([label, names]) =>
          '<optgroup label="' +
          label +
          '">' +
          names.map((x) => '<option value="' + x + '"' + (x === selected ? ' selected' : '') + '>' + x + '</option>').join('') +
          '</optgroup>',
      )
      .join('')
  );
}

export function picker(name, title, initial = '我', defer = false, localOnly = false) {
  const choices = localOnly
    ? [['本人', ['我']], ...groups.slice(1)]
    : defer
      ? [['安排', ['稍后指定']], ...groups]
      : groups;
  return (
    '<fieldset class="mw-assign"><legend>' +
    title +
    '</legend>' +
    choices
      .map(
        ([label, names]) =>
          '<div><small>' +
          label +
          '</small>' +
          names
            .map(
              (x) =>
                '<label><input type="radio" required name="' +
                name +
                '" value="' +
                x +
                '" ' +
                (x === initial ? 'checked' : '') +
                '>' +
                x +
                '</label>',
            )
            .join('') +
          '</div>',
      )
      .join('') +
    '</fieldset>'
  );
}
