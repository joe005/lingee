import { $ } from '../../core/dom.js';
import { toast } from '../../core/toast.js';
import { viewChat } from '../../core/view.js';
import { syncTogglePreviewBtn } from '../chat.js';
import { renderExpertChips } from '../expert/chips.js';
import { EX } from '../expert/data.js';
import { activePick } from '../expert/store.js';
import { hideAskQuestion, showAskQuestion } from './ask-question.js';
import { cosmicTeamDocument, cosmicTeamStages } from './cosmic-team-documents.js';
import { closeChatDocViewer, openChatArtifactViewer } from './doc-viewer.js';
import { appendAssistantMessage, appendUserMessage, createArtifactCard, messagesList, resolveChatTeam, scrollChatBottom } from './messages.js';
import { openChatSession } from './session-open.js';
import { closePurchaseDevelopmentPreview, openPurchaseDevelopmentPreview } from './preview.js';
import { activeSessionId, chatSessions, createChatSession, renderChatSessions, saveChatSessions } from './sessions.js';
import { appendTurnProcess } from './turn-process.js';

const stageMembers = {
  requirements:'cosmic-product-manager', design:'cosmic-architect',
  implementation:'cosmic-app-development-expert', verification:'cosmic-qa-engineer',
};

export function startCosmicTeamDevelopment(brief) {
  if (activePick.kind !== 'team' || activePick.id !== 'cosmic-app-dev' || activePick.auto) return false;
  const session = createChatSession(brief.slice(0, 60), null);
  session.projectId = 'cosmic-app-dev';
  session.cosmicTeamDev = { brief, confirmed:0, running:true, reviews:cosmicTeamStages.map(() => []) };
  session.exchanges.push({ prompt:brief, waiting:false, done:false });
  session.executionLocked = true;
  saveChatSessions();
  openChatSession(session.id);
  return true;
}

function openStagePreview(session, index) {
  const stage = cosmicTeamStages[index];
  if (stage.id === 'implementation') {
    closeChatDocViewer(true);
    openPurchaseDevelopmentPreview();
    return;
  }
  closePurchaseDevelopmentPreview();
  openChatArtifactViewer('session:' + session.id, cosmicTeamDocument(session.cosmicTeamDev, stage, index), true);
}

function saveReview(session) {
  const state = session.cosmicTeamDev;
  const complete = state.confirmed === cosmicTeamStages.length;
  session.exchanges[0].waiting = !complete && !state.running;
  session.exchanges[0].done = complete;
  saveChatSessions();
  renderChatSessions();
}

function syncTeamComposer(workflow) {
  const chatInput = $('#chatInput');
  chatInput.contentEditable = String(!workflow.running);
  chatInput.setAttribute('data-placeholder', workflow.running ? '当前阶段正在生成…' : '输入当前阶段的修改意见…');
}

function addFeedback(session, index, text) {
  const state = session.cosmicTeamDev;
  if (activeSessionId !== session.id || index !== state.confirmed || state.running) return;
  state.reviews[index].push(text);
  state.running = true;
  saveReview(session);
  renderTeamDevelopment(session);
}

function showReview(session, index) {
  const state = session.cosmicTeamDev;
  if (activeSessionId !== session.id || index !== state.confirmed || state.running) return;
  const stage = cosmicTeamStages[index];
  const next = cosmicTeamStages[index + 1];
  showAskQuestion(session.id, {
    key:'cosmic-team-' + stage.id + '-' + session.cosmicTeamDev.reviews[index].length,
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
      saveReview(session);
      renderTeamDevelopment(session);
      if (!next) openStagePreview(session, index);
    },
  });
}

function appendStageArtifact(session, response, stage, index) {
  const current = index === session.cosmicTeamDev.confirmed;
  const { docTitle } = cosmicTeamDocument(session.cosmicTeamDev, stage, index);
  const status = document.createElement('p');
  status.className = 'ld-msg-text';
  status.textContent = current ? stage.name + '已生成，请预览确认。' : stage.name + '已确认。';
  const card = createArtifactCard({ title:docTitle, desc:stage.description, variant:stage.id === 'implementation' ? 'app' : undefined, onOpen:() => {
    openStagePreview(session, index);
    showReview(session, index);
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
  const state = session.cosmicTeamDev;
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
    saveReview(session);
    if (viewChat.classList.contains('hidden')) return;
    syncTeamComposer(state);
    appendStageArtifact(session, response, stage, index);
    openStagePreview(session, index);
    showReview(session, index);
    scrollChatBottom();
  } });
}

function renderTeamDevelopment(session) {
  const state = session.cosmicTeamDev;
  const complete = state.confirmed === cosmicTeamStages.length;
  const team = resolveChatTeam(session);
  syncTeamComposer(state);
  hideAskQuestion(session.id);
  messagesList.replaceChildren();
  appendUserMessage(state.brief);
  cosmicTeamStages.slice(0, state.confirmed + 1).forEach((stage, index) => appendStage(session, team, stage, index));
  if (complete) {
    const status = document.createElement('p');
    status.className = 'ld-msg-text';
    status.textContent = '四个阶段均已确认。可在会话中回看各阶段文档。';
    appendAssistantMessage(team).append(status);
  } else if (!state.running) {
    showReview(session, state.confirmed);
  }
  scrollChatBottom();
}

export function openCosmicTeamDevelopment(session) {
  viewChat.classList.remove('preview-open');
  syncTogglePreviewBtn();
  renderExpertChips();
  const chatInput = $('#chatInput');
  chatInput.textContent = '';
  $('#chatSendBtn').classList.remove('active');
  renderTeamDevelopment(session);
  const state = session.cosmicTeamDev;
  const previewIndex = state.running ? state.confirmed - 1 : Math.min(state.confirmed, cosmicTeamStages.length - 1);
  if (previewIndex >= 0) openStagePreview(session, previewIndex);
  renderChatSessions();
}

export function handleCosmicTeamDevelopmentSend(text) {
  const session = chatSessions.find(row => row.id === activeSessionId && row.cosmicTeamDev);
  if (!session) return false;
  const state = session.cosmicTeamDev;
  if (state.running) {
    toast('当前阶段正在生成，完成后可提交修改意见。');
  } else if (state.confirmed < cosmicTeamStages.length) {
    addFeedback(session, state.confirmed, text);
  } else {
    toast('四个阶段已确认。下一项开发任务请新建会话。');
  }
  return true;
}
