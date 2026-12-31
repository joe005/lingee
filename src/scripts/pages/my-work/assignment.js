import { getLoginAccount, getLoginPersonId } from '../../features/login.js';
import { cvCurrentUserName } from '../../features/collab/data.js';
export const agents = ['开发专家', '测试专家', '架构专家'];
export const workMembers = ['张工', '赵琳', '王工', '陈晨'];
export const teams = ['苍穹应用开发团队', '通用应用开发团队'];
export const PERSON_NAME_BY_ID = {
  p01: '张工',
  p02: '李工',
  p03: '王工',
  p04: '赵琳',
  p05: '陈晨',
  p22: '吴宏超',
  p23: '吴晓锋',
};
export const isMachine = (name) => agents.includes(name) || teams.includes(name);
export const account = () => getLoginPersonId() || getLoginAccount() || 'guest';
export const currentName = () =>
  cvCurrentUserName() || PERSON_NAME_BY_ID[getLoginPersonId()] || '我';
export const isSelfName = (name) => {
  if (!name) return false;
  if (name === '我') return true;
  const me = currentName();
  return me !== '我' && name === me;
};
export const isLocal = (work) => isMachine(work.who) && work.assignedBy === account();
export const isSelfHumanWork = (work) => Boolean(work?.who) && !isMachine(work.who) && isSelfName(work.who);
export const isWorkMine = (work) => Boolean(work?.who) && (isLocal(work) || isSelfHumanWork(work));
export const workOwnerName = (work) => {
  if (!work?.who) return '';
  if (!isMachine(work.who)) return work.who;
  return work.assignedByName || PERSON_NAME_BY_ID[work.assignedBy] || '他人';
};
export const taskOwnerName = (task) => task?.owner || task?.ownerName || currentName();
export const isTaskOwner = (task) => {
  if (!task) return false;
  if (task.ownerId) return task.ownerId === account();
  if (task.owner) return isSelfName(task.owner);
  return true;
};
export const workAssignee = (work) => {
  if (!work?.who) return '待指定';
  if (!isMachine(work.who)) return work.who;
  return work.who + (isLocal(work) ? ' · 本机' : ' · ' + workOwnerName(work) + '本机');
};

export const otherMembers = () => workMembers.filter((name) => !isSelfName(name));
const assigneeGroups = () => [
  ['成员', ['我', ...otherMembers()]],
  ['本机智能体', agents],
  ['本机团队', teams],
];

export function assigneeOptions(selected = '', defer = true) {
  return (
    (defer ? '<option value="">稍后指定</option>' : '') +
    assigneeGroups()
      .map(
        ([label, names]) =>
          '<optgroup label="' +
          label +
          '">' +
          names
            .map(
              (x) =>
                '<option value="' +
                x +
                '"' +
                (x === selected ? ' selected' : '') +
                '>' +
                x +
                '</option>',
            )
            .join('') +
          '</optgroup>',
      )
      .join('')
  );
}

export function picker(name, title, initial = '我', defer = false, localOnly = false) {
  const groups = assigneeGroups();
  if (isSelfName(initial)) initial = '我';
  if (initial === '') groups[0][1] = otherMembers();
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
