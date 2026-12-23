import { $ } from '../../core/dom.js';
import { toast } from '../../core/toast.js';
import { viewChat } from '../../core/view.js';
import { syncTogglePreviewBtn } from '../chat.js';
import { renderExpertChips } from '../expert/chips.js';
import { EX } from '../expert/data.js';
import { hideAskQuestion, showAskQuestion } from './ask-question.js';
import { cosmicTeamDocument, cosmicTeamStages } from './cosmic-team-documents.js';
import { closeChatDocViewer, openChatArtifactViewer } from './doc-viewer.js';
import { appendAssistantMessage, appendUserMessage, createArtifactCard, createFinalResult, messagesList, resolveChatTeam, scrollChatBottom } from './messages.js';
import { closePurchaseDevelopmentPreview, openPurchaseDevelopmentPreview } from './preview.js';
import { openChatSession } from './session-open.js';
import { activeSessionId, chatSessions, createChatSession, isMyChatSession, renderChatSessions, saveChatSessions } from './sessions.js';
import { renderMarkdown } from './stream.js';
import { appendTurnProcess } from './turn-process.js';
/* 对话：开发路线识别预制会话（苍穹开发场景）。
   先做意图识别与工作量判断；任务复杂时询问是否转智能体团队开发流程，
   确认后按阶段产出文档并逐阶段确认。演示脚本不写入真实环境。 */

const sessionTitle = '开发路线识别';
const brief = '在采购管理里新建一张采购申请单，要有申请明细和部门审批，提交时校验到货日期。';
const skill = '苍穹应用开发';
const stageMembers = {
  requirements:'cosmic-product-manager', design:'cosmic-architect',
  implementation:'cosmic-app-development-expert', verification:'cosmic-qa-engineer',
};

const intentSteps = [
  { say:'我先判断这条请求属于哪类开发任务，再评估工作量。', tools:[
    { kind:'skill', text:'开发路线意图识别' },
    { kind:'search', text:'在采购管理应用中检索已有业务对象，确认采购申请单尚未创建。' },
  ] },
  { say:'按对象、页面、行为、权限和验收拆分后，这项改动超出单点修改。', tools:[
    { kind:'think', text:'识别为新建业务对象任务：业务对象、菜单、表单、列表、状态、审批、校验、权限与验收共 9 项交付内容。' },
  ] },
];

const intentReport = [
  '## 意图识别',
  '',
  '| 项目 | 判断 |',
  '| --- | --- |',
  '| 任务类型 | 苍穹开发写任务 · 新建业务对象 |',
  '| 归属应用 | 采购管理 |',
  '| 交付内容 | 业务对象与字段、应用菜单挂载、表单、列表、4 个状态、审批流、3 条校验、2 类数据权限、验收用例 |',
  '',
  '## 工作量评估',
  '',
  '共 9 项交付内容，涉及元数据、业务行为、权限与验收，属于**完整研发**。一次生成后大范围返工的风险较高，建议按阶段推进：每阶段先产出文档，确认后再进入下一阶段。',
].join('\n');

const fastReport = [
  '已直接完成采购申请单开发：表单、列表、状态流转与三条提交校验已生成，可在开发预览中查看表单、列表、实体与插件配置。',
  '',
  '审批人分派与部门默认值按标准口径处理，需要调整可直接在会话里说明；要走分阶段文档与逐阶段确认时，可重新打开「开发路线识别」。',
].join('\n');

/* ---------- 预览与文档 ---------- */

function openStagePreview(session, index) {
  const stage = cosmicTeamStages[index];
  if (stage.id === 'implementation') {
    closeChatDocViewer(true);
    openPurchaseDevelopmentPreview();
    return;
  }
  closePurchaseDevelopmentPreview();
  openChatArtifactViewer('session:' + session.id, cosmicTeamDocument(session.cosmicRouteDemo, stage, index), true);
}

function appendPreviewCard(response, title, onOpen) {
  const card = createArtifactCard({ title, variant:'app', onOpen });
  card.setAttribute('role', 'button');
  card.tabIndex = 0;
  card.addEventListener('keydown', event => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    card.click();
  });
  response.append(card);
}

/* ---------- 消息 ---------- */

function appendReplyText(text) {
  const response = appendAssistantMessage();
  const result = createFinalResult(false);
  result.querySelector('.markdown-content').innerHTML = renderMarkdown(text);
  response.append(result);
  return response;
}

function appendFollowUp(turn) {
  appendUserMessage(turn.prompt, turn.skill ? { skill:turn.skill } : null);
  appendReplyText(turn.response);
}

function renderFollowUps(session) {
  session.exchanges.slice(1).forEach(appendFollowUp);
}

function appendIntentReport() {
  const response = appendAssistantMessage();
  appendTurnProcess(response, intentSteps, { instant:true, durationMs:3200 });
  const result = createFinalResult(false);
  result.querySelector('.markdown-content').innerHTML = renderMarkdown(intentReport);
  response.append(result);
}

/* ---------- 阶段文档 ---------- */

function appendStageArtifact(session, response, stage, index) {
  const current = index === session.cosmicRouteDemo.confirmed;
  const { docTitle } = cosmicTeamDocument(session.cosmicRouteDemo, stage, index);
  const status = document.createElement('p');
  status.className = 'ld-msg-text';
  status.textContent = current ? stage.name + '已生成，请预览确认。' : stage.name + '已确认。';
  const card = createArtifactCard({ title:docTitle, desc:stage.description, variant:'app', onOpen:() => {
    openStagePreview(session, index);
    showStageReview(session, index);
  } });
  card.setAttribute('role', 'button');
  card.tabIndex = 0;
  card.addEventListener('keydown', event => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    card.click();
  });
  response.append(status, card);
}

function appendStage(session, team, stage, index) {
  const state = session.cosmicRouteDemo;
  const reviews = state.reviews[index];
  for (const note of reviews) appendUserMessage('修改意见：' + note);
  const memberId = stageMembers[stage.id];
  const member = EX[memberId];
  const executor = member && team?.members?.includes(memberId) ? { name:member.name, members:[memberId] } : team;
  const response = appendAssistantMessage(executor);
  const status = document.createElement('p');
  status.className = 'ld-msg-text';
  status.textContent = '第 ' + (index + 1) + ' / ' + cosmicTeamStages.length + ' 阶段 · ' + stage.name + '（模拟执行）';
  response.append(status);
  const steps = reviews.length ? [
    { say:'我会核对本轮修改意见，保留调整记录，并更新当前阶段的文档草稿。', tools:[{ kind:'think', text:'修改意见随当前版本交付，确认后带入后续阶段。' }, { kind:'edit', text:'更新模拟文档草稿' }] },
  ] : stage.process;
  if (index !== state.confirmed || !state.running) {
    appendTurnProcess(response, steps, { instant:true, durationMs:state.durations?.[index] || 4500 });
    appendStageArtifact(session, response, stage, index);
    return;
  }
  const startedAt = Date.now();
  appendTurnProcess(response, steps, { onDone:() => {
    if (activeSessionId !== session.id || index !== state.confirmed || !response.isConnected || !state.running) return;
    state.running = false;
    state.durations ??= [];
    state.durations[index] = Date.now() - startedAt;
    saveChatSessions();
    appendStageArtifact(session, response, stage, index);
    if (viewChat.classList.contains('hidden')) return;
    openStagePreview(session, index);
    showStageReview(session, index);
    scrollChatBottom();
  } });
}

/* ---------- 确认面板 ---------- */

function showStageReview(session, index) {
  const state = session.cosmicRouteDemo;
  if (activeSessionId !== session.id || index !== state.confirmed || state.running) return;
  const stage = cosmicTeamStages[index];
  const next = cosmicTeamStages[index + 1];
  showAskQuestion(session.id, {
    key:'cosmic-route-' + stage.id + '-' + state.reviews[index].length,
    title:'确认' + stage.name + '？',
    options:[{ label:next ? '确认并进入' + next.name : '确认并完成开发流程' }],
    customLabel:'提出修改意见',
    cancelLabel:'稍后确认',
    onCustom:text => addFeedback(session, index, text),
    onCancel:() => {
      hideAskQuestion(session.id);
      $('#chatInput').focus();
    },
    onAnswer:() => {
      if (activeSessionId !== session.id || index !== state.confirmed || state.running) return;
      state.confirmed += 1;
      state.running = Boolean(next);
      saveChatSessions();
      renderRouteDemo(session);
      if (!next) openStagePreview(session, index);
    },
  });
}

function addFeedback(session, index, text) {
  const state = session.cosmicRouteDemo;
  if (activeSessionId !== session.id || index !== state.confirmed || state.running) return;
  state.reviews[index].push(text);
  state.running = true;
  saveChatSessions();
  renderRouteDemo(session);
}

/* ---------- 路线选择 ---------- */

function showRouteQuestion(session) {
  showAskQuestion(session.id, {
    key:'cosmic-route-choice',
    title:'选择开发路线',
    options:[
      { label:'走智能体团队开发流程', desc:'需求文档 → 架构设计 → 开发实现 → 测试验证，每阶段确认后进入下一阶段', rec:true },
      { label:'直接完成开发', desc:'不拆分阶段，在当前会话直接完成表单、列表与校验' },
    ],
    customLabel:'补充要求',
    cancelLabel:'稍后决定',
    onCustom:text => addRouteNote(session, text),
    onCancel:() => {
      hideAskQuestion(session.id);
      $('#chatInput').focus();
    },
    onAnswer:index => chooseRoute(session, index === 0 ? 'team' : 'fast'),
  });
}

function addRouteNote(session, text, skill) {
  session.exchanges.push({ prompt:text, response:'已记录补充要求。请选择开发路线继续。', done:true, skill });
  saveChatSessions();
  renderRouteDemo(session);
}

function chooseRoute(session, decision) {
  const state = session.cosmicRouteDemo;
  if (state.decision !== 'ask') return;
  state.decision = decision;
  state.running = decision === 'team';
  saveChatSessions();
  renderRouteDemo(session);
  if (decision === 'fast') openStagePreview(session, 2);
}

/* ---------- 渲染 ---------- */

function renderFastRoute(session) {
  appendUserMessage('直接完成开发。');
  const response = appendReplyText(fastReport);
  appendPreviewCard(response, '采购申请单 · 开发预览', () => openStagePreview(session, 2));
}

function renderRouteDemo(session) {
  const state = session.cosmicRouteDemo;
  hideAskQuestion(session.id);
  messagesList.replaceChildren();
  const team = resolveChatTeam(session);
  appendUserMessage(brief, { skill, app:session.cosmicAppName });
  appendIntentReport();
  if (state.decision === 'ask') {
    renderFollowUps(session);
    showRouteQuestion(session);
  } else if (state.decision === 'fast') {
    renderFastRoute(session);
    renderFollowUps(session);
  } else {
    appendUserMessage('按智能体团队开发流程推进。');
    cosmicTeamStages.slice(0, state.confirmed + 1).forEach((stage, index) => appendStage(session, team, stage, index));
    if (state.confirmed === cosmicTeamStages.length) {
      const status = document.createElement('p');
      status.className = 'ld-msg-text';
      status.textContent = '四个阶段均已确认，采购申请单已按团队流程交付。可在会话中回看各阶段文档与开发预览。';
      appendAssistantMessage(team).append(status);
    } else if (!state.running) {
      showStageReview(session, state.confirmed);
    }
    renderFollowUps(session);
  }
  renderChatSessions();
  scrollChatBottom();
}

/* ---------- 入口 ---------- */

export function initCosmicRouteDemo() {
  $('[data-session="cosmic-route-demo"]')?.addEventListener('click', () => {
    let session = chatSessions.find(row => row.cosmicRouteDemo && isMyChatSession(row));
    if (!session) {
      session = createChatSession(sessionTitle, null, '采购管理');
      session.cosmicRouteDemo = { decision:'ask', confirmed:0, running:false, reviews:cosmicTeamStages.map(() => []), durations:[] };
      session.teamId = 'cosmic-app-dev';
      session.executionPick = { kind:'team', id:'cosmic-app-dev', auto:false };
      session.executionLocked = true;
      session.exchanges = [{ prompt:brief, response:'', done:true }];
      saveChatSessions();
    }
    openChatSession(session.id);
  });
}

export function openCosmicRouteDemo(session) {
  if (session.title !== sessionTitle) {
    session.title = sessionTitle;
    saveChatSessions();
  }
  viewChat.classList.remove('preview-open');
  syncTogglePreviewBtn();
  renderExpertChips();
  const chatInput = $('#chatInput');
  chatInput.textContent = '';
  chatInput.contentEditable = 'true';
  chatInput.setAttribute('data-placeholder', '布置开发任务，输入 / 调用技能或命令');
  const state = session.cosmicRouteDemo;
  /* 生成中刷新视为已生成，落到当前阶段的待确认状态，避免停在无面板的执行态 */
  if (state.running) {
    state.running = false;
    saveChatSessions();
  }
  renderRouteDemo(session);
  if (state.decision === 'team') openStagePreview(session, Math.min(state.confirmed, cosmicTeamStages.length - 1));
  else if (state.decision === 'fast') openStagePreview(session, 2);
  chatInput.dispatchEvent(new Event('input', { bubbles:true }));
  chatInput.focus({ preventScroll:true });
  renderChatSessions();
  scrollChatBottom();
}

export function addCosmicRouteFollowUp(session, prompt, skill) {
  const state = session.cosmicRouteDemo;
  if (state.decision === 'ask') {
    addRouteNote(session, prompt, skill);
    return;
  }
  if (state.decision === 'team' && state.confirmed < cosmicTeamStages.length) {
    if (state.running) {
      toast('当前阶段正在生成，完成后可提交修改意见。');
      return;
    }
    addFeedback(session, state.confirmed, prompt);
    return;
  }
  const turn = { prompt, response:routeFollowUpReply(prompt), done:true, skill };
  session.exchanges.push(turn);
  saveChatSessions();
  appendFollowUp(turn);
  renderChatSessions();
  scrollChatBottom();
}

function routeFollowUpReply(prompt) {
  if (/审批/.test(prompt)) return '审批流按部门负责人审批：提交后进入待审批，驳回后申请人可修改重提，历次审批意见保留。';
  if (/校验|规则/.test(prompt)) return '提交校验共三条：单号同组织唯一、明细至少一行且数量大于零、到货日期不早于申请日。';
  if (/测试|验收/.test(prompt)) return '## 验收用例\n\n1. **草稿**：留空部门保存，重开核对明细；重复单号保存应被拦截。\n2. **提交**：零数量提交失败，补齐后转待审批。\n3. **审批**：驳回后修改重提，历次审批意见保留。\n4. **权限**：跨组织账号查不到单据，未分派审批人无法审核。';
  if (/团队|流程|切换/.test(prompt)) return '这件任务已按当前路线推进。需要按阶段产出文档时，可重新打开「开发路线识别」走团队开发流程。';
  return '这条演示可继续补充审批流、校验规则或验收用例，也可以从侧栏重新打开开发路线识别。';
}
