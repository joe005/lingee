import { getLoginAccount, getLoginPersonId } from '../../features/login.js';
export const agents = ['开发专家', '测试专家', '架构专家'];
export const workMembers = ['林顾问', '陈工'];
const teams = ['苍穹应用开发团队', '通用应用开发团队'];
export const isMachine = (name) => agents.includes(name) || teams.includes(name);
export const account = () => getLoginPersonId() || getLoginAccount() || 'guest';
export const isLocal = (work) => isMachine(work.who) && work.assignedBy === account();
export const workAssignee = (work) =>
  work.who + (isLocal(work) ? ' · 本机' : isMachine(work.who) ? ' · 非本机' : ' · 成员');
export function picker(name, title, initial, defer = false) {
  const groups = [
    ['成员', ['我', ...workMembers, ...(defer ? ['稍后指定'] : [])]],
    ['本机智能体', agents],
    ['本机团队', teams],
  ];
  return (
    '<fieldset class="mw-assign"><legend>' +
    title +
    '</legend>' +
    groups
      .map(
        ([label, options]) =>
          '<div><small>' +
          label +
          '</small>' +
          options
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
