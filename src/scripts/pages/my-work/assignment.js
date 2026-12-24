import { getLoginAccount, getLoginPersonId } from '../../features/login.js';
export const agents = ['开发专家', '测试专家', '架构专家'];
export const workMembers = ['张工', '赵琳', '王工', '陈晨'];
export const teams = ['苍穹应用开发团队', '通用应用开发团队'];
export const isMachine = (name) => agents.includes(name) || teams.includes(name);
export const account = () => getLoginPersonId() || getLoginAccount() || 'guest';
export const isLocal = (work) =>
  (Boolean(work.agent) && (work.who === '我' || work.assignedBy === account())) ||
  (isMachine(work.who) && work.assignedBy === account());
export const workAssignee = (work) => {
  if (work.agent && !isMachine(work.who)) return work.who + ' · ' + work.agent;
  return work.who + (isLocal(work) ? ' · 本机' : isMachine(work.who) ? ' · 非本机' : '');
};
export function picker(name, title, initial, defer = false, initialAgent = '') {
  const defaultWho = initial && !isMachine(initial) ? initial : initial ? '我' : '我';
  const defaultAgent = initialAgent || (initial && isMachine(initial) ? initial : '');
  const peopleOpts = ['我', ...workMembers, ...(defer ? ['稍后指定'] : [])];
  const machineOpts = ['', ...agents, ...teams];
  return (
    '<fieldset class="mw-assign"><legend>' +
    title +
    '</legend>' +
    '<div><small>责任人</small>' +
    peopleOpts
      .map(
        (x) =>
          '<label><input type="radio" required name="' +
          name +
          '" value="' +
          x +
          '" ' +
          (x === defaultWho ? 'checked' : '') +
          '>' +
          x +
          '</label>',
      )
      .join('') +
    '</div><div><small>智能体</small>' +
    machineOpts
      .map(
        (x) =>
          '<label><input type="radio" name="agent" value="' +
          x +
          '" ' +
          (x === defaultAgent ? 'checked' : '') +
          '>' +
          (x || '不指定') +
          '</label>',
      )
      .join('') +
    '</div></fieldset>'
  );
}
