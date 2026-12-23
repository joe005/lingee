import {wireTemplates,chosenTemplate} from './quality-templates.js';
import { freeStart } from './page/free-flow.js';
import { capabilityOptions, capabilityExecutor, capabilityList, capabilityTaskError } from '../collab/capability-config.js';
import { wsMemberIds, canCreateTaskIn } from '../manager/workspaces.js';
import { wsById, wsPathNames } from '../../core/workspace-tree.js';
import { getSpaceScope } from './page/space-filter.js';
import { buildRepoList, buildRepoIdentity, buildTaskRepoConfig, buildTaskMoveError, buildDefaultRepoKey, buildOrderedRepos, buildTaskRepoKeys } from '../collab/repository-config.js';
import { showTaskConfirm } from './confirm.js';
import { initSelectDropdowns, niuSelectCaret } from '../../core/select-dropdown.js';
/* 新版任务界面原型。复用当前任务数据；执行计划只在当前页面会话中保存。 */
import { escapeHtml } from './ui-utils.js';
import { TK_STATUSES, tkAddTask, tkCurrentUserId, tkGetTasks, tkPeopleInProject, tkProjectsForCurrentUser, tkScopeProjects, tkUpdateTask, tkProjectById, tkVisibleWorkspaces } from './data.js';
import { CV_MEMBERS, CV_PROJECTS, isWsHost, wsHost } from '../collab/data.js';
import { defaultStageAssigneeId } from './stage-owner.js';
import { tbTeamStages } from '../collab/tb-core.js';
import { TEAMS } from '../expert/store.js';
import { EX, TEAM_STAGE_SCENARIOS } from '../expert/data.js';
import { toast } from '../../core/toast.js';
import { startTaskCreationChat } from '../composer.js';
import { ldIsDevProject } from '../collab/local-dev.js';
import { downloadTaskAttachment, saveTaskAttachments, taskAttachmentRows } from './task-attachments.js';
import { taskExecutionStages, taskStageAgentName } from './task-execution.js';
import { tkAppendTaskEditRecord, tkCanEditTask, tkTaskEditBlockedReason, tkTaskEditChanges, tkTaskEditPhase, tkTaskFieldEditable } from './task-edit-rules.js';

let renderTasks = () => {};
let refreshTaskDetail = () => {};
let currentTaskId = null;
let editingTaskId = null;
let copiedTaskFields = null;
let initialPlanSnapshot = '[]';
let initialCreateSnapshot = '';
let draftAttachments = [];
/* 进行中任务编辑时，原有附件只能保留不能删除（US-2026-104059） */
let lockedAttachmentIds = new Set();
let savingAttachments = false;
function createSnapshot() {
  return JSON.stringify({
    fields: ['niuTitle','niuDescription','niuProject','niuWorkspace','niuRepository','niuTeam','niuType','niuPriority','niuSmartProject','niuSmartPrompt'].map(id => byId(id)?.value || ''),
    owner: selectedOwnerId, stages: draftStages, attachments: draftAttachments.map(item => item.id),
  });
}
function requestCloseOverlays() {
  if (savingAttachments || !byId('tkConfirmOverlay').hidden) return;
  if (!byId('niuCreateOverlay').hidden && createSnapshot() !== initialCreateSnapshot) {
    showTaskConfirm('关闭后，未保存的内容将丢失。', closeOverlays, '放弃更改？', '放弃更改', 'danger', '继续编辑');
    return;
  }
  closeOverlays();
}
let draftStages = [];
let draftConfirmed = false;
let selectedOwnerId = '';
let selectedProjectId = '';
let personPopupTarget = '';
let personPopupStageId = '';
let activePlanScope = 'existing';
const byId = id => document.getElementById(id);
function setDraftAttachments(attachments = []) {
  draftAttachments = attachments;
  byId('niuAttachmentList').innerHTML = attachments.map(item => taskAttachmentRows([item], !lockedAttachmentIds.has(item.id))).join('');
}
function resizeTaskDescription() {
  const field = byId('niuDescription');
  if (!field) return;
  field.style.height = 'auto';
  const style = getComputedStyle(field);
  const borders = parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth);
  const maxHeight = parseFloat(style.maxHeight);
  const contentHeight = field.scrollHeight + borders;
  field.style.height = `${Number.isFinite(maxHeight) ? Math.min(contentHeight, maxHeight) : contentHeight}px`;
}
const currentTask = () => activePlanScope === 'create'
  ? { project: byId('niuProject').value, assignee: selectedOwnerId, title: byId('niuTitle').value, desc: byId('niuDescription').value, issueType: byId('niuType').value, workspaceId: byId('niuWorkspace').value, executorSnapshot:editingTaskId === null ? null : tkGetTasks().find(t => t.id === editingTaskId)?.executorSnapshot, ...executorFields(byId('niuTeam').value) }
  : tkGetTasks().find(task => task.id === currentTaskId);
function scopePeople(projectId) {
  const people = tkPeopleInProject(projectId), task = currentTask();
  const project = tkProjectById(projectId), ws = task?.project === projectId ? wsById(project,task.workspaceId || '') : null;
  return ws ? people.filter(person => wsMemberIds(project,ws).includes(person.id)) : people;
}
function stageOwner(project, people, stageName) {
  return defaultStageAssigneeId(project,people,CV_MEMBERS,stageName) || people.find(p => p.id === tkCurrentUserId())?.id || people[0]?.id || '';
}
/* 所属空间下拉只列开发空间（Manage 的会议、预算等普通空间不列），并平铺包含 Build 新建的独立空间（WS_HOST_ID 下） */
const devProjects = () => tkProjectsForCurrentUser().filter(ldIsDevProject);
const devSpaceOptions = () => {
  const list = [];
  devProjects().forEach(project => {
    list.push({ projectId: project.id, wsId: '', name: project.name });
    tkVisibleWorkspaces(project).forEach(row => {
      list.push({ projectId: project.id, wsId: row.ws.id, name: row.ws.name });
    });
  });
  const host = wsHost();
  if (host) {
    tkVisibleWorkspaces(host).forEach(row => {
      list.push({ projectId: host.id, wsId: row.ws.id, name: row.ws.name });
    });
  }
  return list;
};
const projectName = id => tkScopeProjects().find(project => project.id === id)?.name || '项目';
const spaceDisplayName = (projectId, wsId = '') => {
  const p = tkProjectById(projectId);
  if (p && wsId) {
    const ws = wsById(p, wsId);
    if (ws?.name) return ws.name;
  }
  return projectId ? projectName(projectId) : '';
};
const personName = (projectId, id, fallback = '待分配') => tkPeopleInProject(projectId).find(person => person.id === id)?.name || fallback;
const hasTaskStarted = task => !['planned', 'backlog'].includes(task.status)
  || !['planned', 'backlog'].includes(task.initialStatus || task.status)
  || (task.statusHistory || []).some(change => !['planned', 'backlog'].includes(change.from) || !['planned', 'backlog'].includes(change.to));
const planLocked = () => {
  const taskId = activePlanScope === 'create' ? editingTaskId : currentTaskId;
  const task = tkGetTasks().find(item => item.id === taskId);
  return !!task && hasTaskStarted(task);
};

function closeOverlays() {
  closePersonPopup();
  closeProjectPopup();
  closeRepoPopup();
  byId('niuCreateOverlay').hidden = true;
  byId('niuPlanOverlay').hidden = true;
  lockedAttachmentIds = new Set();
  setDraftAttachments();
  setEditLocks(false);
}

function closePersonPopup() {
  byId('niuPersonPopup').hidden = true;
  document.querySelectorAll('[data-niu-owner-stage]').forEach(button => button.setAttribute('aria-expanded', 'false'));
  personPopupTarget = '';
  personPopupStageId = '';
}

function closeProjectPopup() {
  byId('niuProjectPopup').hidden = true;
  byId('niuProjectTrigger').setAttribute('aria-expanded', 'false');
}

function renderProjectOptions() {
  const query = byId('niuProjectSearch').value.trim().toLocaleLowerCase();
  const currentWs = byId('niuWorkspace').value || '';
  const spaces = devSpaceOptions().filter(item => item.name.toLocaleLowerCase().includes(query));
  byId('niuProjectOptions').innerHTML = spaces.length ? spaces.map(item => {
    const active = item.projectId === selectedProjectId && item.wsId === currentWs;
    return '<button type="button" role="option" aria-selected="' + active + '" data-niu-project="' + escapeHtml(item.projectId) + '" data-niu-ws="' + escapeHtml(item.wsId) + '"><span>' + escapeHtml(item.name) + '</span><b>' + (active ? '✓' : '') + '</b></button>';
  }).join('') : '<p>没有匹配的空间</p>';
}

/* 编辑已有任务按字段锁定时机置灰：归属类（空间、工作区、仓库、类型）启动后只读；
   内容类（描述、优先级、附件）在任务结束后只读；执行类由 planLocked() 控制 */
const ownershipLocked = () => { const task = editingTask(); return !!task && !tkTaskFieldEditable(task, 'ownership'); };
function setEditLocks(editing) {
  const task = editing ? editingTask() : null;
  const contentLocked = !!task && !tkTaskFieldEditable(task, 'content');
  const ownLocked = !!task && ownershipLocked();
  byId('niuProjectTrigger').disabled = ownLocked;
  byId('niuWorkspace').disabled = ownLocked || !tkProjectById(selectedProjectId);
  if (ownLocked) { byId('niuReposTrigger').disabled = true; byId('niuType').disabled = true; }
  byId('niuDescription').readOnly = contentLocked;
  byId('niuDescription').setAttribute('aria-readonly', String(contentLocked));
  byId('niuPriority').disabled = contentLocked;
  byId('niuAttachmentInput').disabled = contentLocked;
  byId('niuAttachmentInput').closest('.niu-attachment-picker').hidden = contentLocked;
  initCreateSelects([byId('niuWorkspace'), byId('niuType'), byId('niuPriority')]);
}
function openProjectPopup() {
  if (ownershipLocked()) return;
  byId('niuProjectSearch').value = '';
  renderProjectOptions();
  const popup = byId('niuProjectPopup');
  const trigger = byId('niuProjectTrigger');
  trigger.setAttribute('aria-expanded', 'true');
  popup.hidden = false;
  popup.scrollTop = 0;
  byId('niuPersonOptions').scrollTop = 0;
  const rect = trigger.getBoundingClientRect();
  popup.style.width = Math.min(rect.width, window.innerWidth - 16) + 'px';
  const ph = popup.offsetHeight;
  const goDown = rect.bottom + ph + 8 <= window.innerHeight;
  popup.style.left = Math.max(8, Math.min(rect.left, window.innerWidth - popup.offsetWidth - 8)) + 'px';
  if (goDown) {
    popup.style.top = (rect.bottom + 4) + 'px';
    popup.style.bottom = 'auto';
  } else {
    popup.style.bottom = (window.innerHeight - rect.top + 4) + 'px';
    popup.style.top = 'auto';
  }
  byId('niuProjectSearch').focus();
}

function renderWorkspaceOptions(selected = '') {
  const p = tkProjectById(selectedProjectId);
  /* 独立工作区容器没有默认工作区，只列可见的工作区 */
  const rows = p ? tkVisibleWorkspaces(p) : [], host = isWsHost(p);
  byId('niuWorkspace').innerHTML = (host || !p ? '' : '<option value="">' + escapeHtml(p.name) + '</option>') + rows.map(row => '<option value="' + escapeHtml(row.ws.id) + '">' + escapeHtml(wsPathNames(p, row.ws.id).join(' / ')) + '</option>').join('');
  byId('niuWorkspace').value = rows.some(row => row.ws.id === selected) ? selected : host && rows.length ? rows[0].ws.id : '';
  byId('niuWorkspace').disabled = !p;
  /* 统一使用平铺的「所属空间」下拉（含 Build 新建空间与子工作区），保留 #niuWorkspace 隐藏同步供仓库与提交逻辑读取 */
  byId('niuWorkspace').closest('.niu-field').hidden = true;
  byId('niuProjectTrigger').closest('.niu-field').hidden = false;
  renderWorkspaceRepoHint();
}
function renderWorkspaceRepoHint(preferred, preserveInvalid = false) {
  const p = tkProjectById(selectedProjectId), select = byId('niuRepository');
  const task = editingTaskId === null ? null : tkGetTasks().find(item => item.id === editingTaskId);
  const frozen = task?.repoSnapshot;
  const list = p ? buildRepoList(p, byId('niuWorkspace').value) : {repositories:[],defaultRepo:''};
  const previous = typeof preferred === 'string' ? preferred : select.value;
  const selected = preserveInvalid && previous && !list.repositories.some(r => r.key === previous) ? previous : frozen ? buildRepoIdentity(frozen.repo) : list.repositories.some(r => r.key === previous) ? previous : list.defaultRepo || (list.repositories.length === 1 ? list.repositories[0].key : '');
  const options = list.repositories.slice();
  if (frozen && !options.some(r => r.key === selected)) options.push({key:selected,name:'已启动任务的仓库',repo:frozen.repo,baseBranch:frozen.baseBranch});
  select.innerHTML = '<option value="">' + (list.repositories.length ? '请选择代码仓库' : '当前范围暂无仓库') + '</option>' + options.map(item => '<option value="' + escapeHtml(item.key) + '">' + escapeHtml(item.name + (item.key === list.defaultRepo ? '（默认）' : '')) + '</option>').join('');
  if (!frozen && selected && !options.some(r => r.key === selected)) select.innerHTML += '<option value="' + escapeHtml(selected) + '">仓库关联已移除，请重新选择</option>';
  select.value = selected;
  select.disabled = !p || !!frozen;
  /* 没有仓库时不再出一行说明，代码仓库字段直接换成提示 +「去设置仓库」（renderRepoPicker） */
  byId('niuRepoHint').hidden = true;
  /* 默认选中主仓库；切换空间后原选择不在新列表里时，也回到主仓库 */
  if (list.repositories.length > 1 && !frozen) setRepoKeys(selectedRepoKeys.some(key => list.repositories.some(r => r.key === key)) ? selectedRepoKeys : [list.defaultRepo || list.repositories[0].key]);
  else { selectedRepoKeys = list.repositories.length === 1 ? [list.repositories[0].key] : []; renderRepoPicker(); }
}
/* 代码仓库下拉：单仓自动选中；多仓默认选中主仓库，主仓库置顶并标记，可逐个勾选，保存时至少选一个。
   新任务默认沿用空间仓库的基准分支，首次执行前可按任务需要按仓覆盖（如 sit、release/*）。
   默认仓库（会话打开、文档落点）= 选中了主仓库就是主仓库，否则按列表顺序取第一个；写回隐藏的 #niuRepository，单仓逻辑沿用它。
   首次执行后仓库范围与基准分支锁定，编辑时只读。 */
let selectedRepoKeys = [];
let draftRepoBranches = {};
function currentRepoList() {
  const p = tkProjectById(selectedProjectId);
  return p ? buildRepoList(p, byId('niuWorkspace').value) : {repositories:[], defaultRepo:''};
}
function editingTask() { return editingTaskId === null ? null : tkGetTasks().find(item => item.id === editingTaskId); }
function reposLocked(task) { return !!(task?.reposSnapshot?.length || task?.repoSnapshot); }
function setRepoKeys(keys) {
  const list = currentRepoList();
  selectedRepoKeys = buildOrderedRepos(list).map(r => r.key).filter(key => keys.includes(key));
  if (list.repositories.length > 1) byId('niuRepository').value = buildDefaultRepoKey(selectedRepoKeys, list);
  renderRepoPicker();
}
function resolvedBranchFor(row, snapshot) {
  const key = row.repoKey || row.key;
  if (snapshot?.length) return row.baseBranch;
  const custom = (draftRepoBranches[key] || '').trim();
  return custom || row.baseBranch;
}
function collectRepoBranches(repoList, keys) {
  const result = {};
  (repoList?.repositories || []).forEach(r => {
    if (!keys.includes(r.key)) return;
    const custom = (draftRepoBranches[r.key] || '').trim();
    if (custom && custom !== r.baseBranch) result[r.key] = custom;
  });
  return result;
}
function renderRepoTriggerText(list, task) {
  const snapshot = task?.reposSnapshot?.length ? task.reposSnapshot : task?.repoSnapshot ? [task.repoSnapshot] : [];
  const rows = snapshot.length ? snapshot : buildOrderedRepos(list);
  const selected = snapshot.length || rows.length === 1 ? rows : rows.filter(r => selectedRepoKeys.includes(r.key));
  const labels = selected.map(r => {
    const key = r.repoKey || r.key;
    const name = r.name || list.repositories.find(repo => repo.key === key)?.name || key.split('/').pop();
    const branch = resolvedBranchFor(r, snapshot);
    return { name, branch, address: r.repo || key };
  });
  const trigger = byId('niuReposTrigger');
  byId('niuReposName').innerHTML = labels.length ? labels.map(({name, branch}) =>
    escapeHtml(name) + (branch ? ' <span class="niu-repos-branch-tag">' + escapeHtml(branch) + '</span>' : '')
  ).join('; ') : '请选择代码仓库';
  trigger.classList.toggle('is-placeholder', !labels.length);
  trigger.title = labels.map(({address, branch}) => branch ? address + ' (' + branch + ')' : address).join('; ');
  trigger.setAttribute('aria-label', labels.length ? '代码仓库：' + labels.map(({name, branch}) => branch ? name + '，分支 ' + branch : name).join('; ') : '选择代码仓库');
}
function renderRepoPicker() {
  const field = byId('niuReposField'), list = currentRepoList(), task = editingTask();
  const snapshot = task?.reposSnapshot?.length ? task.reposSnapshot : task?.repoSnapshot ? [task.repoSnapshot] : [];
  const rows = snapshot.length ? snapshot : buildOrderedRepos(list);
  field.hidden = !selectedProjectId;
  if (field.hidden) { closeRepoPopup(); return; }
  /* 空间一个仓库都没有：不出空下拉，字段里直接引导去「设置 › 仓库」 */
  const empty = !rows.length;
  byId('niuReposTrigger').hidden = empty;
  byId('niuReposEmpty').hidden = !empty;
  if (empty) { closeRepoPopup(); return; }
  const locked = reposLocked(task);
  renderRepoTriggerText(list, task);
  byId('niuReposTrigger').disabled = locked;
  if (locked) closeRepoPopup();
  if (!byId('niuReposPopup').hidden) {
    renderRepoPopup();
    positionRepoPopup();
  }
}
function renderRepoPopup() {
  const list = currentRepoList(), rows = buildOrderedRepos(list);
  const single = rows.length === 1;
  const presets = Array.from(new Set(['develop', 'sit', 'main', 'master'].concat(rows.map(r => r.baseBranch).filter(Boolean))));
  byId('niuReposPopup').innerHTML = '<ul class="niu-repos-list">' + rows.map(r => {
    const branch = (draftRepoBranches[r.key] || '').trim() || r.baseBranch;
    return '<li><div class="niu-repos-option">'
      + '<label class="niu-repos-option-main"><input type="checkbox" data-niu-repo-key="' + escapeHtml(r.key) + '"' + (single ? ' checked disabled' : selectedRepoKeys.includes(r.key) ? ' checked' : '') + '>'
      + '<span class="niu-repos-option-name" title="' + escapeHtml(r.repo) + '">' + escapeHtml(r.repo) + '</span>' + (r.key === list.defaultRepo ? '<span class="niu-repos-tag">主仓库</span>' : '') + '</label>'
      + '<input type="text" class="niu-repos-branch-input" data-niu-repo-branch="' + escapeHtml(r.key) + '" list="niuRepoBranchOptions" value="' + escapeHtml(branch) + '" placeholder="' + escapeHtml(r.baseBranch) + '" aria-label="' + escapeHtml(r.name || r.repo) + ' 基准分支" title="默认沿用空间基准分支，首次执行前可按任务需要修改">'
      + '</div></li>';
  }).join('') + '</ul><datalist id="niuRepoBranchOptions">' + presets.map(b => '<option value="' + escapeHtml(b) + '"></option>').join('') + '</datalist>';
}
function positionRepoPopup() {
  const popup = byId('niuReposPopup');
  const rect = byId('niuReposTrigger').getBoundingClientRect();
  const width = Math.min(rect.width, window.innerWidth - 16);
  popup.style.width = width + 'px';
  popup.style.left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8)) + 'px';
  popup.style.maxHeight = '';
  const height = popup.offsetHeight;
  const below = window.innerHeight - rect.bottom - 12;
  const above = rect.top - 12;
  const beforeFooter = byId('niuManualFooter').getBoundingClientRect().top - rect.bottom - 4;
  const openBelow = height <= Math.min(below, beforeFooter) || (height > above && below >= above);
  popup.style.maxHeight = Math.max(0, Math.min(height, openBelow ? below : above)) + 'px';
  popup.style.top = (openBelow ? rect.bottom + 4 : rect.top - popup.offsetHeight - 4) + 'px';
}
function openRepoPopup() {
  const trigger = byId('niuReposTrigger');
  if (byId('niuReposField').hidden || trigger.disabled) return;
  closeProjectPopup();
  renderRepoPopup();
  byId('niuReposPopup').hidden = false;
  trigger.setAttribute('aria-expanded', 'true');
  positionRepoPopup();
  byId('niuReposPopup').querySelector('input:not(:disabled)')?.focus({ preventScroll: true });
}
function closeRepoPopup(restoreFocus) {
  const popup = byId('niuReposPopup');
  if (!popup || popup.hidden) return;
  popup.hidden = true;
  byId('niuReposTrigger').setAttribute('aria-expanded', 'false');
  if (restoreFocus) byId('niuReposTrigger').focus();
}

function selectProject(projectId, wsId = '') {
  const currentWs = byId('niuWorkspace').value || '';
  if (projectId === selectedProjectId && wsId === currentWs) {
    byId('niuSmartProject').value = projectId;
    closeProjectPopup();
    return;
  }
  if (planLocked() && draftStages.some(stage => !tkPeopleInProject(projectId).some(person => person.id === stage.assigneeId))) {
    const task = tkGetTasks().find(item => item.id === editingTaskId);
    if (task) { projectId = task.project; wsId = task.workspaceId || ''; }
    toast('执行计划已锁定，阶段执行人不属于新项目', 'warning');
  }
  selectedProjectId = projectId;
  byId('niuProject').value = projectId;
  renderWorkspaceOptions(wsId);
  fillTeamOptions('',byId('niuType').value);
  refreshTaskInfoErrors();
  const activeWs = byId('niuWorkspace').value || '';
  byId('niuProjectTrigger').classList.toggle('is-placeholder', !projectId);
  byId('niuProjectName').textContent = spaceDisplayName(projectId, activeWs);
  byId('niuSmartProject').value = projectId;
  setDefaultStageOwner(projectId);
  if (!planLocked()) {
    draftStages = defaultPlanStages(projectId);
    draftConfirmed = false;
    byId('niuCreateStageCount').textContent = String(draftStages.length);
    renderPlan();
  }
  closePersonPopup();
  closeProjectPopup();
}

function renderPersonOptions() {
  const projectId = currentTask()?.project;
  const chosen = draftStages.find(stage => stage.id === personPopupStageId)?.assigneeId;
  const query = byId('niuPersonSearch').value.trim().toLocaleLowerCase();
  const people = scopePeople(projectId).filter(person => person.name.toLocaleLowerCase().includes(query));
  byId('niuPersonOptions').innerHTML = people.length ? people.map(person => '<button type="button" role="option" aria-selected="' + (person.id === chosen) + '" data-niu-person="' + escapeHtml(person.id) + '"><span class="niu-person-avatar">' + escapeHtml(person.name.slice(0, 1)) + '</span><span>' + escapeHtml(person.name) + '</span><b>' + (person.id === chosen ? '✓' : '') + '</b></button>').join('') : '<p>没有匹配的项目成员</p>';
}

function openPersonPopup(target, stageId) {
  if (target === 'stage' && planLocked()) return;
  const projectId = currentTask()?.project;
  if (!projectId) { toast('请先选择空间', 'warning'); byId('niuProject').focus(); return; }
  personPopupTarget = target;
  personPopupStageId = stageId || '';
  const list = byId(activePlanScope === 'create' ? 'niuCreateStageList' : 'niuStageList');
  const trigger = list.querySelector('[data-niu-owner-stage="' + CSS.escape(stageId) + '"]');
  if (!trigger) return;
  const popup = byId('niuPersonPopup');
  byId('niuPersonSearch').value = '';
  renderPersonOptions();
  popup.hidden = false;
  popup.scrollTop = 0;
  byId('niuPersonOptions').scrollTop = 0;
  const rect = trigger.getBoundingClientRect();
  const ph = popup.offsetHeight;
  const goDown = rect.bottom + ph + 8 <= window.innerHeight;
  popup.style.left = Math.max(8, Math.min(rect.left, window.innerWidth - popup.offsetWidth - 8)) + 'px';
  popup.style.top = Math.max(8, Math.min(goDown ? rect.bottom + 4 : rect.top - ph - 4, window.innerHeight - ph - 8)) + 'px';
  popup.style.bottom = 'auto';
  trigger.setAttribute('aria-expanded', 'true');
  byId('niuPersonSearch').focus({preventScroll:true});
}

/* 执行计划阶段的默认负责人：当前用户属于项目成员时用本人。 */
function setDefaultStageOwner(projectId) {
  const people = scopePeople(projectId);
  const creatorId = tkCurrentUserId();
  selectedOwnerId = people.some(person => person.id === creatorId) ? creatorId : '';
}

/* 执行计划的执行阶段选项：任务所选智能体团队的每个交付阶段一项，逐个预置、不重复；项目不绑定团队，没选团队时没有阶段可选。 */
const taskTeamOf = task => {
  if (task?.executorSnapshot) return capabilityExecutor(task.executorSnapshot);
  const row = capabilityList(tkProjectById(task?.project),task?.workspaceId || '').entries.find(r => r.key === (task?.expertId ? 'expert:'+task.expertId : 'team:'+task?.teamId));
  return capabilityExecutor(row) || TEAMS.find(item => item.id === task?.teamId) || null;
};
const planStageOptions = projectId => { const task = currentTask(); const team = taskTeamOf(task); return team ? tbTeamStages(team, task).map(stage => ({ name: stage.name, desc: stage.desc || '', expertIds: stage.expertIds || [] })) : []; };

/* 默认执行计划：按项目成员角色预选每个阶段的执行人；同角色多人先选第一人。 */
function defaultPlanStages(projectId) {
  const project = tkProjectById(projectId);
  const people = scopePeople(projectId);
  return planStageOptions(projectId).map(stage => ({
    id: crypto.randomUUID(), workType: stage.name, title: stage.name, description: stage.desc, expertIds: (stage.expertIds || []).slice(),
    assigneeId: stageOwner(project,people,stage.name),
    status: 'pending', requiresConfirmation: true,
  }));
}

/* 新建与编辑任务为两步向导：① 任务信息（标题、描述、空间、代码仓库、优先级）② 开发阶段（团队、类型、阶段评审）。
   第一步「下一步」先校验必填项；第二步可「上一步」返回，保存或保存并启动。 */
let wizardStep = 'info';
function setWizardStep(step) {
  wizardStep = step === 'plan' ? 'plan' : 'info';
  const plan = wizardStep === 'plan', creating = editingTaskId === null;
  byId('niuInfoPane').hidden = false;
  byId('niuInfoPane').classList.toggle('is-plan-step', plan);
  byId('niuWizardProgress').hidden = false;
  byId('niuCreateMode').hidden = plan || !creating;
  byId('niuWizardBack').hidden = !plan;
  byId('niuWizardNext').hidden = plan;
  byId('niuCreateSubmit').hidden = !plan;
  /* 新建时「保存」是次要按钮、「保存并启动」是主按钮；编辑已有任务只有「保存修改」 */
  byId('niuCreateStart').hidden = !plan || !creating;
  byId('niuCreateSubmit').classList.toggle('niu-button-primary', !creating);
  byId('niuCreateSubmit').textContent = creating ? '保存' : '保存修改';
  byId('niuWizardProgress').querySelectorAll('[data-niu-wizard-step]').forEach(item => {
    if (item.dataset.niuWizardStep === wizardStep) item.setAttribute('aria-current', 'step'); else item.removeAttribute('aria-current');
    item.toggleAttribute('data-complete', plan && item.dataset.niuWizardStep === 'info');
  });
  byId('lfMode').hidden = !creating || !plan;
  byId('lfFlow').checked = true;
  if (plan) renderPlan();
  closeRepoPopup();
  byId('niuCreateScroll').scrollTop = 0;
}

function renderSmartProjectOptions() {
  const projects = devProjects();
  byId('niuSmartProject').innerHTML = '<option value="">请选择所属空间</option>' + projects.map(project => '<option value="' + escapeHtml(project.id) + '">' + escapeHtml(project.name) + '</option>').join('');
  byId('niuSmartProject').value = projects.some(project => project.id === selectedProjectId) ? selectedProjectId : '';
}

function setCreateMode(mode) {
  const smart = mode === 'smart';
  if(smart){closeOverlays();startTaskCreationChat(selectedProjectId||'');return;}
  closeProjectPopup();
  closePersonPopup();
  byId('niuSmartPane').hidden = !smart;
  byId('niuManualFooter').hidden = smart;
  byId('niuSmartFooter').hidden = !smart;
  byId('niuWizardProgress').hidden = smart;
  byId('niuCreateMode').hidden = smart || editingTaskId !== null;
  byId('niuSmartBackHead').hidden = !smart;
  if (!smart) {
    byId('niuCreateHeading').textContent = editingTaskId === null ? '新建任务' : '编辑任务';
    setWizardStep('info');
    byId('niuTitle').focus();
    return;
  }
  byId('niuInfoPane').hidden = true;
  byId('niuCreateHeading').innerHTML = '智能创建任务 <span class="niu-smart-star">✦</span>';
  renderSmartProjectOptions();
  byId('niuCreateScroll').scrollTop = 0;
  byId(selectedProjectId ? 'niuSmartPrompt' : 'niuSmartProject').focus();
}

function submitSmartCreate() {
  const projectId = byId('niuSmartProject').value;
  const prompt = byId('niuSmartPrompt').value.trim();
  if (!tkProjectsForCurrentUser().some(project => project.id === projectId)) { toast('请选择所属空间', 'warning'); byId('niuSmartProject').focus(); return; }
  if (!prompt) { toast('请输入任务描述', 'warning'); byId('niuSmartPrompt').focus(); return; }
  selectProject(projectId);
  closeOverlays();
  startTaskCreationChat(projectId, prompt);
}

function renderOwner(projectId) {
  const name = selectedOwnerId ? personName(projectId, selectedOwnerId) : '选择负责人';
  byId('niuOwnerName').textContent = name;
  byId('niuOwnerAvatar').textContent = selectedOwnerId ? name.slice(0, 1) : '人';
}

/* 可选择当前工作区已安装的智能体或团队；已启动任务沿用版本快照。 */
/* 任务类型读自执行方的开发流程（功能开发 / 缺陷修复）：没选执行方时不可选，选了才加载，默认功能开发；
   功能开发存为任务类型「需求」、缺陷修复存为「缺陷」，阶段按此取路径 */
function syncFlowOptions(issueType) {
  const select = byId('niuType');
  if (!byId('niuTeam').value) {
    select.innerHTML = '<option value="">请先选择执行方</option>';
    select.disabled = true;
    return;
  }
  select.innerHTML = TEAM_STAGE_SCENARIOS.map(item => '<option value="' + (item.id === 'bug' ? '缺陷' : '需求') + '">' + escapeHtml(item.name) + '</option>').join('');
  select.value = issueType === '缺陷' ? '缺陷' : '需求';
  select.disabled = false;
}
/* 执行方下拉的值是工作区条目 key（team:xxx / expert:xxx），任务里存的是去掉前缀的 id；两个方向都走这里，避免 key 被当成 id 导致找不到团队和阶段 */
function executorFields(value) {
  return value.startsWith('expert:') ? {teamId:'',expertId:value.slice(7)} : {teamId:value.replace(/^team:/,''),expertId:''};
}
const executorKeyOf = task => task?.expertId ? 'expert:'+task.expertId : task?.teamId ? 'team:'+String(task.teamId).replace(/^team:/,'') : '';
function fillTeamOptions(preferred, issueType) {
  const select = byId('niuTeam'), p = tkProjectById(selectedProjectId), ws = byId('niuWorkspace').value;
  const task = editingTaskId === null ? null : tkGetTasks().find(t => t.id === editingTaskId);
  const locked = planLocked();
  const options = capabilityOptions(p,ws).filter(row => !row.personal && row.kind === 'team');
  if (locked) {
    const snap = task?.executorSnapshot;
    const key = snap?.key || executorKeyOf(task);
    const label = snap?.data?.name || options.find(row => row.key === key)?.data?.name || taskTeamOf(task)?.name || '执行方已移除';
    select.innerHTML = '<option value="'+escapeHtml(key || '')+'">'+escapeHtml(label)+'</option>';
    select.value = key || '';
    select.disabled = true;
    syncFlowOptions(issueType);
    return;
  }
  const savedValue = task ? executorKeyOf(task) : '';
  const rows = options.slice();
  const chosen = [preferred,savedValue].concat(rows.filter(row => row.isDefault).map(row => row.key), rows.map(row => row.key)).find(value => value && rows.some(row => row.key === value)) || '';
  select.innerHTML = '<option value="">'+(rows.length ? '请选择智能体团队' : '当前空间暂无可用智能体团队')+'</option>'
    + rows.map(row => '<option value="'+escapeHtml(row.key)+'">'+escapeHtml(row.data.name)+'</option>').join('');
  select.value = chosen;
  select.disabled = false;
  syncFlowOptions(issueType);
}

export function openNewIssueCreate(projectId) {
  const projects = tkScopeProjects();
  if (!projects.length) { toast('请先加入空间再创建任务', 'warning'); return; }
  closeOverlays();
  activePlanScope = 'create';
  currentTaskId = null;
  editingTaskId = null;
  copiedTaskFields = null;
  initialPlanSnapshot = '[]';
  draftStages = [];
  draftConfirmed = false;
  byId('niuCreateStageCount').textContent = '0';
  let lastCreated = {};
  try { lastCreated = JSON.parse(localStorage.getItem('lingee_task_last_created_' + tkCurrentUserId()) || '{}') || {}; } catch (e) {}
  var lastProjectId = projectId || getSpaceScope().project || lastCreated.project || '';
  selectedProjectId = projects.some(project => project.id === lastProjectId) ? lastProjectId : '';
  byId('niuProject').value = selectedProjectId;
  byId('niuRepository').value = '';
  selectedRepoKeys = [];
  draftRepoBranches = {};
  const activeScope = getSpaceScope();
  renderWorkspaceOptions(activeScope.project === selectedProjectId ? activeScope.ws : '');
  byId('niuProjectTrigger').classList.toggle('is-placeholder', !selectedProjectId);
  byId('niuProjectName').textContent = spaceDisplayName(selectedProjectId, byId('niuWorkspace').value || '');
  byId('niuTitle').value = '';
  byId('niuDescription').value = '';
  byId('niuPriority').value = 'medium';
  fillTeamOptions('', '需求');
  setDefaultStageOwner(selectedProjectId);
  draftStages = selectedProjectId ? defaultPlanStages(selectedProjectId) : [];
  initialPlanSnapshot = JSON.stringify(draftStages);
  byId('niuCreateStageCount').textContent = String(draftStages.length);
  byId('niuCreateSubmit').textContent = '保存';
  byId('niuSmartPrompt').value = '';
  renderSmartProjectOptions();
  byId('niuCreateOverlay').hidden = false;
  resizeTaskDescription();
  clearTaskInfoErrors();
  setCreateMode('manual');
  renderPlan();
  byId('niuCreateScroll').scrollTop = 0;
  initialCreateSnapshot = createSnapshot();
}

export function openNewIssueCopy(taskId) {
  const source = tkGetTasks().find(task => task.id === Number(taskId));
  if (!source) { toast('未找到任务', 'warning'); return; }
  openNewIssueCreate(source.project);
  if (byId('niuCreateOverlay').hidden) return;
  byId('niuTitle').value = source.title || '';
  byId('niuDescription').value = source.desc || '';
  resizeTaskDescription();
  byId('niuPriority').value = source.priority || 'medium';
  if (tkPeopleInProject(source.project).some(person => person.id === source.assignee)) selectedOwnerId = source.assignee;
  selectedRepoKeys = buildTaskRepoKeys(source, tkProjectById(source.project));
  draftRepoBranches = { ...(source.repoBranches || {}) };
  renderWorkspaceOptions(source.workspaceId || '');
  fillTeamOptions(executorKeyOf(source), source.issueType);
  renderWorkspaceRepoHint(source.repositoryKey || buildRepoIdentity(buildTaskRepoConfig(source, tkProjectById(source.project)).repo));
  copiedTaskFields = { labels: [...(source.labels || [])], dueDate: source.dueDate || '', module: source.module || '' };
  draftStages = defaultPlanStages(source.project, selectedOwnerId).map(stage => ({
    ...stage, id: crypto.randomUUID(), status: 'pending', assigneeId: tkPeopleInProject(source.project).some(person => person.id === stage.assigneeId) ? stage.assigneeId : selectedOwnerId,
  }));
  byId('niuCreateStageCount').textContent = String(draftStages.length);
  byId('niuTitle').focus();
}

export function openNewIssueEdit(taskId) {
  const task = tkGetTasks().find(item => item.id === Number(taskId));
  if (!task) { toast('未找到任务', 'warning'); return; }
  const projects = tkScopeProjects();
  if (!projects.some(project => project.id === task.project)) { toast('未加入该项目，无法编辑任务', 'warning'); return; }
  if (!tkCanEditTask(task)) { toast(tkTaskEditBlockedReason(task), 'warning'); return; }
  closeOverlays();
  activePlanScope = 'create';
  currentTaskId = task.id;
  editingTaskId = task.id;
  /* 启动后原有附件只能保留：进行中可新增，结束后不能新增 */
  lockedAttachmentIds = new Set(tkTaskEditPhase(task) === 'unstarted' ? [] : (task.attachments || []).map(item => item.id));
  setDraftAttachments(task.attachments || []);
  draftStages = (task.executionPlan || []).map(stage => ({ ...stage }));
  initialPlanSnapshot = JSON.stringify(draftStages);
  draftConfirmed = task.planStatus === 'confirmed';
  selectedProjectId = task.project;
  byId('niuProject').value = task.project;
  selectedRepoKeys = buildTaskRepoKeys(task, tkProjectById(task.project));
  draftRepoBranches = { ...(task.repoBranches || {}) };
  renderWorkspaceOptions(task.workspaceId || '');
  renderWorkspaceRepoHint(task.repositoryKey || buildRepoIdentity(buildTaskRepoConfig(task, tkProjectById(task.project)).repo), true);
  byId('niuProjectTrigger').classList.remove('is-placeholder');
  byId('niuProjectName').textContent = spaceDisplayName(task.project, byId('niuWorkspace').value || '');
  byId('niuTitle').value = task.title || '';
  byId('niuDescription').value = task.desc || '';
  byId('niuPriority').value = task.priority || 'medium';
  fillTeamOptions(executorKeyOf(task), task.issueType);
  if (!planLocked() && executorKeyOf(task) !== byId('niuTeam').value) { draftStages = defaultPlanStages(selectedProjectId); draftConfirmed = false; }
  /* 预制任务没有保存执行计划时，详情按团队现算阶段：已启动的按同一口径只读展示，未启动的按团队生成默认计划 */
  if (!draftStages.length) {
    draftStages = planLocked() ? taskExecutionStages(task).map(stage => ({
      id: stage.id, workType: stage.name, title: stage.name, description: stage.desc || '', expertIds: stage.expertIds || [],
      agentName: taskStageAgentName(task, stage.id), assigneeId: stage.assigneeId || task.assignee,
      status: 'pending', requiresConfirmation: stage.requiresConfirmation !== false,
    })) : defaultPlanStages(selectedProjectId);
    initialPlanSnapshot = JSON.stringify(draftStages);
  }
  selectedOwnerId = task.assignee || '';
  byId('niuCreateSubmit').textContent = '保存修改';
  byId('niuCreateStageCount').textContent = String(draftStages.length);
  byId('niuCreateOverlay').hidden = false;
  resizeTaskDescription();
  setCreateMode('manual');
  renderPlan();
  renderRepoPicker();
  setEditLocks(true);
  byId('niuCreateScroll').scrollTop = 0;
  initialCreateSnapshot = createSnapshot();
}

function selectCreateTab(tab) {
  setWizardStep(tab);
}

function taskInfoValidationFields() {
  return [
    {input:byId('niuTitle'), control:byId('niuTitle'), valid:!!byId('niuTitle').value.trim()},
    {input:byId('niuDescription'), control:byId('niuDescription'), valid:!!byId('niuDescription').value.trim()},
    {input:byId('niuProject'), control:byId('niuProjectTrigger'), valid:tkScopeProjects().some(item => item.id === byId('niuProject').value)},
    {step:'plan', control:byId('niuTeam').nextElementSibling || byId('niuTeam'), valid:!!byId('niuTeam').value},
    {step:'plan', control:byId('niuType').nextElementSibling || byId('niuType'), valid:!!byId('niuType').value},
  ];
}
function clearTaskInfoErrors() {
  taskInfoValidationFields().forEach(field => { field.control.classList.remove('niu-invalid'); field.control.removeAttribute('aria-invalid'); });
}
function refreshTaskInfoErrors() {
  taskInfoValidationFields().forEach(field => {
    if (field.valid) { field.control.classList.remove('niu-invalid'); field.control.removeAttribute('aria-invalid'); }
  });
}
function validateTaskStep(step) {
  const fields = taskInfoValidationFields().filter(field => (field.step || 'info') === step);
  fields.forEach(field => {
    field.control.classList.toggle('niu-invalid', !field.valid);
    field.control.setAttribute('aria-invalid', String(!field.valid));
  });
  const missing = fields.find(field => !field.valid);
  if (missing) {
    selectCreateTab(step);
    missing.control.focus();
    const noTeams = step === 'plan' && !byId('niuTeam').value
      && !capabilityOptions(tkProjectById(selectedProjectId), byId('niuWorkspace').value).some(row => !row.personal && row.kind === 'team');
    toast(noTeams ? '当前空间尚无可用开发智能体团队，请联系管理员在「设置 → 智能体」添加' : '请填写标红的必填项', 'warning');
    return false;
  }
  return true;
}

function taskSaveMessage(project, stages) {
  const firstOwnerId = stages[0]?.assigneeId;
  const person = tkPeopleInProject(project).find(item => item.id === firstOwnerId);
  return person && firstOwnerId !== tkCurrentUserId()
    ? '保存成功，任务已分配给「' + escapeHtml(person.name) + '」'
    : '保存成功';
}

async function createTask(startNow) {
  if (savingAttachments) return;
  if (!validateTaskStep('info') || !validateTaskStep('plan')) return;
  /* 编辑已有任务：归属类锁定后不再校验仓库与空间；执行类锁定后不再校验团队和处理人 */
  const editTarget = editingTask();
  const ownLocked = !!editTarget && ownershipLocked();
  const skipPlanChecks = !!editTarget && !tkTaskFieldEditable(editTarget, 'execution');
  const title = byId('niuTitle').value.trim();
  const description = byId('niuDescription').value.trim();
  const project = byId('niuProject').value;
  const workspaceId = byId('niuWorkspace').value;
  const repoList = buildRepoList(tkProjectById(project), workspaceId);
  const multiRepo = repoList.repositories.length > 1 && !reposLocked(editingTask());
  if (!ownLocked && multiRepo && !selectedRepoKeys.length) { toast('请选择代码仓库', 'warning'); selectCreateTab('info'); openRepoPopup(); return; }
  const repositoryKeys = multiRepo ? selectedRepoKeys.slice() : undefined;
  const repositoryKey = multiRepo ? buildDefaultRepoKey(repositoryKeys, repoList) : byId('niuRepository').value;
  const activeKeys = multiRepo ? repositoryKeys : (repositoryKey ? [repositoryKey] : []);
  const repoBranches = collectRepoBranches(repoList, activeKeys);
  const repoBranchesPatch = Object.keys(repoBranches).length ? { repoBranches } : { repoBranches: undefined };
  if (!ownLocked && repositoryKey && !tkGetTasks().find(item => item.id === editingTaskId)?.repoSnapshot && !repoList.repositories.some(r => r.key === repositoryKey)) { toast('所选仓库关联已移除，请重新选择', 'warning'); selectCreateTab('info'); return; }
  const issueType = byId('niuType').value;
  const {teamId,expertId} = executorFields(byId('niuTeam').value);
  const executorError = capabilityTaskError({project,workspaceId,teamId,expertId,executorSnapshot:planLocked() ? tkGetTasks().find(t => t.id === editingTaskId)?.executorSnapshot : null},tkProjectById(project));
  if (executorError && !skipPlanChecks) { toast(executorError,'warning'); return; }
  const owner = selectedOwnerId;
  const scopeProject = tkProjectById(project), workspace = wsById(scopeProject, workspaceId);
  if (!ownLocked && workspace && (!canCreateTaskIn(scopeProject, workspace) || workspace.status === 'archived')) { toast('当前空间不可新建或移入任务', 'warning'); return; }
  const free = editingTaskId === null && byId('lfFree').checked;
  const team = free && taskTeamOf(currentTask());
  const agents = free && [...new Set((team?.members?.length ? team.members : planStageOptions(project).flatMap(stage => stage.expertIds))
    .map(id => team?.expertDefinitions?.[id]?.name || EX[id]?.name).filter(Boolean))];
  if (free && !agents.length) { toast('当前团队没有可用的专家', 'warning'); return; }
  if (!skipPlanChecks && workspace && [owner].concat(free ? [] : draftStages.filter(stage => stage.status !== 'done').map(stage => stage.assigneeId)).some(id => id && !wsMemberIds(scopeProject, workspace).includes(id))) { toast('任务负责人和阶段执行人须先加入当前空间，请联系负责人添加成员', 'warning'); return; }
  if (!free && !planLocked() && !draftStages.length) { toast('暂时无法安排执行计划，请检查空间已安装的智能体或团队', 'warning'); return; }
  const originalProject = editingTaskId === null ? null : tkGetTasks().find(item => item.id === editingTaskId)?.project;
  const unassignedStage = (!planLocked() || project !== originalProject) && draftStages.find(stage => !tkPeopleInProject(project).some(person => person.id === stage.assigneeId));
  if (!free && unassignedStage) { toast('请为节点选择当前项目的执行人', 'warning'); selectCreateTab('plan'); byId('niuCreateStageList').querySelector('[data-niu-owner-stage="' + CSS.escape(unassignedStage.id) + '"]')?.focus(); return; }
  const task = editingTask();
  if (editingTaskId !== null && !task) { toast('未找到任务', 'warning'); closeOverlays(); return; }
  if (task && !ownLocked) {
    const moveError = buildTaskMoveError(task, tkProjectById(task.project), tkProjectById(project), workspaceId, repositoryKey);
    if (moveError) { toast(moveError, 'warning'); return; }
  }
  let attachments;
  const saveButtons = ['niuWizardBack', 'niuCreateSubmit', 'niuCreateStart'].map(byId);
  savingAttachments = true;
  saveButtons.forEach(button => { button.disabled = true; });
  try {
    attachments = await saveTaskAttachments(draftAttachments);
  } catch (_) {
    toast('附件保存失败，请重试', 'warning');
    return;
  } finally {
    savingAttachments = false;
    saveButtons.forEach(button => { button.disabled = false; });
  }
  if (task) {
    /* 按锁定时机只保存还能改的字段 */
    if (!tkCanEditTask(task)) { toast(tkTaskEditBlockedReason(task), 'warning'); closeOverlays(); return; }
    const patch = { title };
    if (tkTaskFieldEditable(task, 'content')) Object.assign(patch, { desc: description, attachments, priority: byId('niuPriority').value });
    const executionEditable = tkTaskFieldEditable(task, 'execution');
    if (executionEditable) Object.assign(patch, { assignee: owner, teamId, expertId });
    if (!ownLocked) Object.assign(patch, { project, workspaceId, repositoryKey, ...(repositoryKeys ? {repositoryKeys} : {}), ...repoBranchesPatch, issueType });
    if (executionEditable && JSON.stringify(draftStages) !== initialPlanSnapshot) {
      patch.executionPlan = draftStages.map(stage => ({ ...stage }));
      patch.planStatus = 'draft';
    }
    const labels = row => {
      const space = tkProjectById(row.project);
      return { teamName: taskTeamOf(row)?.name || '', projectName: projectName(row.project),
        workspaceName: row.workspaceId && space ? wsPathNames(space, row.workspaceId).join(' / ') : projectName(row.project) };
    };
    const after = { ...task, ...patch };
    const changes = tkTaskEditChanges({ ...task, ...labels(task) }, { ...after, ...labels(after) });
    if (!changes.length) { closeOverlays(); return; }
    tkUpdateTask(task.id, patch);
    tkAppendTaskEditRecord(tkGetTasks().find(item => item.id === task.id), changes, 'ui');
    renderTasks();
    refreshTaskDetail(task.id);
    closeOverlays();
    toast(taskSaveMessage(project, patch.executionPlan || task.executionPlan || []), 'success');
    return;
  }
  const created = tkAddTask({
    repositoryKey, ...(repositoryKeys ? {repositoryKeys} : {}), ...(Object.keys(repoBranches).length ? { repoBranches } : {}), workspaceId, title, desc: description, issueType, attachments,
    status: 'backlog', priority: byId('niuPriority').value, dueDate: copiedTaskFields?.dueDate || '',
    assignee: owner, createdBy: tkCurrentUserId(), project, teamId, expertId, labels: copiedTaskFields?.labels || [], module: copiedTaskFields?.module || '',
    executionPlan: free ? [] : draftStages.map(stage => ({ ...stage })),
    ...(free ? { freeFlow: {template:chosenTemplate(byId('lfTemplates'),team.name),...freeStart(team.name, agents, [personName(project,owner), ...tkPeopleInProject(project)
      .filter(p => p.id !== owner && (!workspace || wsMemberIds(scopeProject,workspace).includes(p.id))).map(p => p.name)], description) } } : {}),
    planStatus: 'draft',
  });
  if (created) {
    try { localStorage.setItem('lingee_task_last_created_' + tkCurrentUserId(), JSON.stringify({ project, workspaceId, teamId })); } catch (e) {}
  }
  /* 「保存并启动」：创建人正好是第一阶段处理人时直接进入执行，否则只创建并提示 */
  const shouldStart = startNow && created && created.executionPlan?.[0]?.assigneeId === tkCurrentUserId();
  renderTasks();
  closeOverlays();
  if (free && created) {
    refreshTaskDetail(created.id, true);
    return;
  }
  if (shouldStart) {
    import('./page/utils.js').then(function (taskActions) {
      taskActions.startTaskExecution(created.id, {fromSave:true});
    });
    return;
  }
  toast(taskSaveMessage(project, created?.executionPlan || draftStages), 'success');
}

function renderPlan() {
  const task = currentTask();
  if (!task) return;
  const locked = planLocked();
  const disabled = locked ? ' disabled' : '';
  const completed = draftStages.filter(stage => stage.status === 'done').length;
  const banner = '<span class="niu-plan-state"><i></i>' + (draftConfirmed ? '已确认' : '计划草案') + ' · ' + draftStages.length + ' 个阶段</span><span>' + (locked ? '任务已启动，执行计划已锁定' : draftStages.every(stage => stage.assigneeId) ? '✓ 各阶段已分配执行人' : '部分阶段待分配执行人') + '</span>';
  const stageOptions = planStageOptions(task.project);
  const stageList = draftStages.length ? draftStages.map((stage, index) => {
    const options = stageOptions.map(row => '<option value="' + escapeHtml(row.name) + '"' + (row.name === stage.workType ? ' selected' : '') + '>' + escapeHtml(row.name) + '</option>').join('')
      + (stageOptions.some(row => row.name === stage.workType) || !stage.workType ? '' : '<option value="' + escapeHtml(stage.workType) + '" selected>' + escapeHtml(stage.workType) + '</option>');
    const confirmation = stage.requiresConfirmation !== false;
    const owner = '<button type="button" class="niu-stage-owner" data-niu-owner-stage="' + escapeHtml(stage.id) + '" aria-haspopup="listbox" aria-expanded="false" aria-label="选择第 ' + (index + 1) + ' 节点执行人"' + disabled + '>' + escapeHtml(personName(task.project, stage.assigneeId, '')) + niuSelectCaret + '</button>';
    const fields = '<div class="niu-stage-fields"><label><span>执行阶段</span><select data-niu-work-type="' + escapeHtml(stage.id) + '" aria-label="第 ' + (index + 1) + ' 执行阶段"' + disabled + '>' + options + '</select></label><label><span>阶段工作说明</span><input data-niu-description="' + escapeHtml(stage.id) + '" value="' + escapeHtml(stage.description || '') + '" placeholder="填写本节点要完成的工作" aria-label="第 ' + (index + 1) + ' 阶段工作说明"' + disabled + '></label></div>';
    const completion = '<div class="niu-stage-completion"><span class="niu-stage-label">完成方式</span><div class="niu-stage-choice" role="group" aria-label="第 ' + (index + 1) + ' 节点完成方式"><button type="button" data-niu-confirm-mode="' + escapeHtml(stage.id) + '" data-required="false" aria-pressed="' + (!confirmation) + '"' + disabled + '>直接继续</button><button type="button" data-niu-confirm-mode="' + escapeHtml(stage.id) + '" data-required="true" aria-pressed="' + confirmation + '"' + disabled + '>需要确认</button></div>' + owner + '</div>';
    if (activePlanScope === 'create') {
      const reviewMode = '<label class="niu-auto-review-switch"><input type="checkbox" data-niu-review-mode="' + escapeHtml(stage.id) + '" aria-label="第 ' + (index + 1) + ' 节点人工评审"' + (confirmation ? ' checked' : '') + (locked ? ' disabled' : '') + '><span aria-hidden="true"></span></label>';
      const definitions = taskTeamOf(task)?.expertDefinitions || EX;
      const experts = (stage.expertIds?.length ? stage.expertIds : (stageOptions.find(row => row.name === stage.workType)?.expertIds || [])).filter(id => definitions[id]);
      const expertCell = '<div class="niu-stage-experts">' + (experts.length
        ? experts.map(id => '<span class="niu-stage-expert" title="由智能体执行">✦ ' + escapeHtml(definitions[id].name) + '</span>').join('')
        : stage.agentName ? '<span class="niu-stage-expert" title="由智能体执行">✦ ' + escapeHtml(stage.agentName) + '</span>'
        : '<span class="niu-stage-expert niu-stage-expert--empty">未匹配智能体</span>') + '</div>';
      return '<tr class="niu-stage-row" data-niu-stage="' + escapeHtml(stage.id) + '"><td class="niu-stage-index">' + String(index + 1) + '</td><td><span class="niu-stage-name">' + escapeHtml(stage.workType || stage.title || '') + '</span></td><td>' + expertCell + '</td><td class="niu-stage-review-cell">' + reviewMode + '</td><td>' + owner + '</td></tr>';
    }
    return '<div class="niu-stage" data-niu-stage="' + escapeHtml(stage.id) + '"><span class="niu-stage-index">' + String(index + 1) + '</span>' + fields + completion + '</div>';
  }).join('') : (activePlanScope === 'create' ? '<tr><td colspan="5" class="niu-plan-empty">' + (taskTeamOf(task) ? '还没有工作阶段。' : '当前空间尚无可用智能体或团队。') + '</td></tr>' : '<div class="niu-plan-empty">还没有工作阶段。添加阶段后可直接在分录中编辑。</div>');
  if (activePlanScope === 'create') {
    byId('niuCreateStageCount').textContent = String(draftStages.length);
    byId('niuCreateStageList').innerHTML = stageList;
    initCreateSelects(Array.from(byId('niuCreateStageList').querySelectorAll('select')));
    return;
  }
  byId('niuBreadcrumb').textContent = '项目  /  ' + projectName(task.project) + '  /  ' + task.code;
  byId('niuPlanHeading').textContent = task.title;
  byId('niuPlanCode').textContent = task.code + ' · ' + (task.issueType || '未设置类型') + ' · 当前页面演示数据';
  byId('niuPlanTab').textContent = '执行计划 ' + draftStages.length;
  byId('niuPlanBanner').innerHTML = banner;
  byId('niuPlanConfirm').disabled = !draftStages.length || draftStages.some(stage => !stage.assigneeId);
  byId('niuPlanSave').disabled = locked;
  if (locked) byId('niuPlanConfirm').disabled = true;
  byId('niuPlanConfirm').textContent = draftConfirmed ? '已确认计划' : '确认计划';
  byId('niuStageList').innerHTML = stageList;
  initCreateSelects(Array.from(byId('niuStageList').querySelectorAll('select')));
  const teamName = taskTeamOf(task)?.name || '未设置';
  const statusName = TK_STATUSES.find(status => status.id === task.status)?.name || '待办';
  byId('niuPlanAside').innerHTML = '<dl><div><dt>状态</dt><dd>' + escapeHtml(statusName) + '</dd></div><div><dt>所属空间</dt><dd>' + escapeHtml(projectName(task.project)) + '</dd></div><div><dt>智能体团队</dt><dd>' + escapeHtml(teamName) + '</dd></div><div><dt>任务负责人</dt><dd>' + escapeHtml(personName(task.project, task.assignee)) + '</dd></div><div><dt>计划进度</dt><dd>' + completed + ' / ' + draftStages.length + '</dd></div></dl><div class="niu-progress"><span style="width:' + (draftStages.length ? completed / draftStages.length * 100 : 0) + '%"></span></div><p>工作类型决定每个阶段的职责。计划确认后再开始执行。</p>';
}

export function openNewIssuePlan(taskId) {
  const task = tkGetTasks().find(item => item.id === Number(taskId));
  if (!task) { toast('未找到任务', 'warning'); return; }
  currentTaskId = task.id;
  activePlanScope = 'existing';
  draftStages = (task.executionPlan || []).map(stage => ({ ...stage }));
  draftConfirmed = task.planStatus === 'confirmed';
  closeOverlays();
  byId('niuPlanOverlay').hidden = false;
  renderPlan();
}

function savePlan(confirm) {
  const task = currentTask();
  if (!task) return;
  if (planLocked()) { toast('任务已启动，执行计划已锁定', 'warning'); return; }
  if (confirm && (!draftStages.length || draftStages.some(stage => !stage.assigneeId))) { toast('请先为每个阶段指定执行人', 'warning'); return; }
  draftConfirmed = !!confirm;
  tkUpdateTask(task.id, { executionPlan: draftStages.map(stage => ({ ...stage })), planStatus: draftConfirmed ? 'confirmed' : 'draft' });
  renderPlan();
  renderTasks();
  toast(confirm ? '执行计划已确认' : '执行计划已保存', 'success');
}

function initCreateSelects(selects = [byId('niuTeam'), byId('niuType'), byId('niuPriority'), byId('niuWorkspace'), byId('niuRepository')]) {
  /* 所属空间、代码仓库的自定义触发器统一用下拉箭头 */
  ['niuProjectTrigger', 'niuReposTrigger'].forEach(id => { const caret = byId(id)?.querySelector('.niu-person-chevron'); if (caret) caret.outerHTML = niuSelectCaret; });
  initSelectDropdowns(selects, closeProjectPopup);
}

export function initNewIssueUI(renderCallback, detailCallback) {
  initCreateSelects();
  const attachmentInput = byId('niuAttachmentInput');
  attachmentInput.addEventListener('change', () => {
    const files = Array.from(attachmentInput.files, file => ({
      id: Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join(''),
      name: file.name,
      size: file.size,
      file,
    }));
    setDraftAttachments(draftAttachments.concat(files));
    attachmentInput.value = '';
  });
  byId('niuAttachmentList').addEventListener('click', event => {
    const download = event.target.closest('[data-task-attachment-download]');
    if (download) {
      const attachment = draftAttachments.find(item => item.id === download.dataset.taskAttachmentDownload);
      if (attachment) void downloadTaskAttachment(attachment);
      return;
    }
    const button = event.target.closest('[data-task-attachment-remove]');
    if (!button || lockedAttachmentIds.has(button.dataset.taskAttachmentRemove)) return;
    setDraftAttachments(draftAttachments.filter(item => item.id !== button.dataset.taskAttachmentRemove));
    attachmentInput.focus();
  });
  byId('niuWorkspace').addEventListener('change', () => {
    renderWorkspaceRepoHint();
    if (!planLocked()) { fillTeamOptions('',byId('niuType').value); setDefaultStageOwner(selectedProjectId); draftStages = defaultPlanStages(selectedProjectId); draftConfirmed = false; byId('niuCreateStageCount').textContent = String(draftStages.length); renderPlan(); }
  });
  document.addEventListener('lingee:capabilities-changed', () => { if (!byId('niuCreateOverlay').hidden && !planLocked()) { fillTeamOptions('',byId('niuType').value); setDefaultStageOwner(selectedProjectId); draftStages = defaultPlanStages(selectedProjectId); draftConfirmed = false; byId('niuCreateStageCount').textContent = String(draftStages.length); renderPlan(); } });
  byId('niuReposTrigger').addEventListener('click', () => { if (byId('niuReposPopup').hidden) openRepoPopup(); else closeRepoPopup(); });
  /* 去设置仓库：关弹窗，打开协作开发「设置 › 仓库」 */
  byId('niuReposGoSettings').addEventListener('click', () => {
    closeOverlays();
    document.dispatchEvent(new CustomEvent('lingee:collab-nav', { detail: { tab: 'local' } }));
    requestAnimationFrame(() => document.querySelector('[data-cv-basic-tab="repo"]')?.click());
  });
  byId('niuReposPopup').addEventListener('change', event => {
    const box = event.target.closest('[data-niu-repo-key]');
    if (!box) return;
    const key = box.dataset.niuRepoKey;
    setRepoKeys(box.checked ? selectedRepoKeys.concat(key) : selectedRepoKeys.filter(item => item !== key));
    byId('niuReposPopup').querySelector('[data-niu-repo-key="' + CSS.escape(key) + '"]')?.focus({ preventScroll: true });
  });
  byId('niuReposPopup').addEventListener('input', event => {
    const branchInput = event.target.closest('[data-niu-repo-branch]');
    if (!branchInput) return;
    const key = branchInput.dataset.niuRepoBranch;
    const val = branchInput.value.trim();
    if (val) draftRepoBranches[key] = val;
    else delete draftRepoBranches[key];
    renderRepoTriggerText(currentRepoList(), editingTask());
  });
  byId('niuCreateOverlay').addEventListener('keydown', event => {
    if (event.key === 'Escape' && !byId('niuReposPopup').hidden) { event.stopPropagation(); closeRepoPopup(true); }
  });
  document.addEventListener('mousedown', event => { if (!event.target.closest('#niuReposTrigger, #niuReposPopup')) closeRepoPopup(); });
  byId('niuCreateScroll').addEventListener('scroll', () => closeRepoPopup());
  window.addEventListener('resize', () => closeRepoPopup());
  document.addEventListener('lingee:build-repositories-changed', () => { if (!byId('niuCreateOverlay').hidden) renderWorkspaceRepoHint(undefined, true); });
  byId('niuDescription').addEventListener('input', resizeTaskDescription);
  ['niuTitle','niuDescription','niuTeam','niuType'].forEach(id => {
    byId(id).addEventListener('input', refreshTaskInfoErrors);
    byId(id).addEventListener('change', refreshTaskInfoErrors);
  });
  renderTasks = renderCallback;
  refreshTaskDetail = detailCallback;
  byId('niuProjectTrigger').addEventListener('click', openProjectPopup);
  byId('niuProjectSearch').addEventListener('input', renderProjectOptions);
  byId('niuPersonSearch').addEventListener('input', renderPersonOptions);
  byId('lfMode').addEventListener('change', () => {
    const free = byId('lfFree').checked;
    if(free) wireTemplates(byId('lfTemplates'),taskTeamOf(currentTask())?.name,true);
    byId('niuCreateStart').hidden = free;
    byId('niuCreateSubmit').classList.toggle('niu-button-primary', free);
    byId('niuCreateSubmit').textContent = free ? '创建并安排' : '保存';
  });
  byId('niuWizardNext').addEventListener('click', () => {
    if (!validateTaskStep('info')) return;
    setWizardStep('plan');
    byId('niuCreatePlanPane').focus({ preventScroll: true });
  });
  byId('niuWizardBack').addEventListener('click', () => { setWizardStep('info'); byId('niuTitle').focus({ preventScroll: true }); });
  byId('niuCreateSubmit').addEventListener('click', () => createTask(false));
  byId('niuCreateStart').addEventListener('click', () => createTask(true));
  byId('niuSmartCreate').addEventListener('click', () => setCreateMode('smart'));
  byId('niuSmartBackHead').addEventListener('click', () => setCreateMode('manual'));
  byId('niuSmartSubmit').addEventListener('click', submitSmartCreate);
  byId('niuSmartProject').addEventListener('change', event => selectProject(event.target.value));
  byId('niuTeam').addEventListener('change', () => {
    if(byId('lfFree').checked) wireTemplates(byId('lfTemplates'),taskTeamOf(currentTask())?.name,true);
    /* 已启动任务的类型锁定；未启动编辑换团队时保留当前所选类型 */
    const editing = editingTask();
    syncFlowOptions(editing ? byId('niuType').value || editing.issueType : '需求');
    if (editing && ownershipLocked()) byId('niuType').disabled = true;
    initCreateSelects([byId('niuType')]);
    if (activePlanScope !== 'create' || planLocked()) return;
    draftStages = defaultPlanStages(selectedProjectId);
    draftConfirmed = false;
    byId('niuCreateStageCount').textContent = String(draftStages.length);
    renderPlan();
  });
  byId('niuType').addEventListener('change', () => {
    if (activePlanScope !== 'create' || planLocked()) return;
    draftStages = defaultPlanStages(selectedProjectId);
    draftConfirmed = false;
    byId('niuCreateStageCount').textContent = String(draftStages.length);
    renderPlan();
  });
  byId('niuSmartPrompt').addEventListener('keydown', event => {
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) { event.preventDefault(); submitSmartCreate(); }
  });
  byId('niuPlanSave').addEventListener('click', () => savePlan(false));
  byId('niuPlanConfirm').addEventListener('click', () => savePlan(true));
  document.addEventListener('input', event => {
    const input = event.target.closest('[data-niu-description]');
    if (!input || planLocked()) return;
    const stage = draftStages.find(item => item.id === input.dataset.niuDescription);
    if (stage) { stage.description = input.value; draftConfirmed = false; }
  });
  document.addEventListener('change', event => {
    if (event.target.closest('[data-niu-description]')) { renderPlan(); return; }
    const reviewMode = event.target.closest('[data-niu-review-mode]');
    if (reviewMode) {
      if (planLocked()) return;
      const stage = draftStages.find(item => item.id === reviewMode.dataset.niuReviewMode);
      if (stage) {
        stage.requiresConfirmation = reviewMode.checked;
        draftConfirmed = false;
        renderPlan();
      }
      return;
    }
    const select = event.target.closest('[data-niu-work-type]');
    if (!select || planLocked()) return;
    const stage = draftStages.find(item => item.id === select.dataset.niuWorkType);
    if (!stage) return;
    if (select.value !== stage.workType && draftStages.some(item => item.id !== stage.id && item.workType === select.value)) {
      toast('「' + select.value + '」阶段已在执行计划中，请选择其他交付阶段', 'warning');
      renderPlan();
      return;
    }
    const stageOptions = planStageOptions(currentTask()?.project);
    const previousDefault = stageOptions.find(row => row.name === stage.workType)?.desc || '';
    const updateDescription = !stage.description || stage.description === previousDefault;
    stage.workType = select.value;
    stage.title = select.value;
    stage.expertIds = (stageOptions.find(row => row.name === select.value)?.expertIds || []).slice();
    if (updateDescription) stage.description = stageOptions.find(row => row.name === select.value)?.desc || '';
    stage.assigneeId = stageOwner(tkProjectById(currentTask()?.project),scopePeople(currentTask()?.project),select.value);
    draftConfirmed = false;
    renderPlan();
  });
  document.addEventListener('click', event => {
    const person = event.target.closest('[data-niu-person]');
    if (person && personPopupTarget) {
      if (planLocked()) { closePersonPopup(); return; }
      const stage = draftStages.find(item => item.id === personPopupStageId);
      if (!scopePeople(currentTask()?.project).some(p => p.id === person.dataset.niuPerson)) { closePersonPopup(); toast('该人员已不在当前空间，请重新选择','warning'); return; }
      if (stage) { stage.assigneeId = person.dataset.niuPerson; draftConfirmed = false; }
      closePersonPopup();
      renderPlan();
      return;
    }
    const owner = event.target.closest('[data-niu-owner-stage]');
    if (owner) { openPersonPopup('stage', owner.dataset.niuOwnerStage); return; }
    if (event.target.closest('[data-niu-close]')) requestCloseOverlays();
    const projectOption = event.target.closest('[data-niu-project]');
    if (projectOption) { selectProject(projectOption.dataset.niuProject, projectOption.dataset.niuWs || ''); return; }
    const plan = event.target.closest('[data-niu-plan]');
    if (plan) openNewIssuePlan(plan.dataset.niuPlan);
    if (personPopupTarget && !event.target.closest('#niuPersonPopup')) closePersonPopup();
    if (!byId('niuProjectPopup').hidden && !event.target.closest('#niuProjectPopup, #niuProjectTrigger')) closeProjectPopup();
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !byId('tkConfirmOverlay').hidden) return;
    if (!byId('niuPersonPopup').hidden) closePersonPopup();
    else if (!byId('niuProjectPopup').hidden) closeProjectPopup();
    else if (!byId('niuCreateOverlay').hidden || !byId('niuPlanOverlay').hidden) requestCloseOverlays();
  });
  byId('niuPlanOverlay').addEventListener('click', event => { if (event.target === event.currentTarget) requestCloseOverlays(); });
}
