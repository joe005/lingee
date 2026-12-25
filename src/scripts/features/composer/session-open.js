import { renderWorkSession } from './work-session.js';
import { renderDeliveryTurn } from '../tasks-v2/code-delivery.js';
import { $ } from '../../core/dom.js';
import { setNavActive, showView, viewChat } from '../../core/view.js';
import { chatAppDd, selectChatApp } from '../attach-app.js';
import { syncTogglePreviewBtn } from '../chat.js';
import { appendAskCard } from '../expert/automatch.js';
import { renderExpertChips } from '../expert/chips.js';
import { pendingInputs } from '../expert/data.js';
import { hideAssetEditorPanel } from '../expert/editor-panel.js';
import { clearPick, set_activePick } from '../expert/store.js';
import { tkGetTasks } from '../tasks-v2/data.js';
import { appendAssistantMessage, appendUserMessage, cosmicMessageChips, createChatResultArtifactCard, createFinalResult, demoExchangeText, escapeHtml, messagesList, resolveChatTeam, scrollChatBottom, setComposerTaskReference, taskStageArtifact } from './messages.js';
import { activeResponseRun, activeSessionId, activeSessionTaskId, chatSessions, createChatSession, finishSessionExchange, isMyChatSession, rememberActiveChatSession, renderChatSessions, saveChatSessions, set_activeResponseRun, set_activeSessionId, set_activeSessionTaskId } from './sessions.js';
import { hideTaskQuestionPanel, renderTaskCreateChat, setTaskCreateChipLabel } from './task-create-chat.js';
import { renderAssetCreateChat, renderAssetEditChat } from './asset-chat.js';
import { renderChatTaskSide, renderTaskQuestion } from './task-conversation.js';
import { refreshChatStageConfirm } from './task-stage-confirm.js';
import { chatViewerActiveKey, chatViewerTabs, closeChatDocViewer, openChatDocViewer, set_chatViewerActiveKey, set_chatViewerTabs } from './doc-viewer.js';
import { appendTaskReadingSummary, renderMarkdown, simulateAIResponse } from './stream.js';
import { chatInput } from './send.js';
import { presetFormEdit } from './cosmic-skill-picker.js';
import { closePurchaseDevelopmentPreview } from './preview.js';
import { openLocalEnvSession } from './local-env-chat.js';
import { openCosmicEnvInstallSession } from './cosmic-env-install.js';
import { openCosmicDevDemo, openCosmicRequirementsDemo } from './cosmic-requirements-demo.js';
import { openCosmicRouteDemo } from './cosmic-route-demo.js';
import { renderDraftAttachments } from './attachments.js';
import { clearPredictedPrompt } from './predicted-prompt.js';
import { openCodeRuleSession } from './cosmic-coderule-chat.js';
import { openCosmicTeamDevelopment } from './cosmic-team-dev.js';
import { openGitInstallSession } from './git-install-chat.js';
import { renderPreviewRepairConversation } from './preview-repair.js';
import { renderChatNextPrompts } from './next-prompts.js';
/* 对话：打开历史会话（拆自 composer.js） */

export function openChatWithAttachments(object, docs) {
  if (!docs.length) return;
  const title = docs.length === 1 ? docs[0].title.replace(/\.[^.]+$/, '') : object.name;
  const session = createChatSession(title, null, object.app);
  session.executionPick = { kind:null, id:'', auto:false };
  session.teamId = '';
  session.draftAttachments = docs.map(({ id, title, type, content }) => ({ id, title, type, content }));
  saveChatSessions();
  chatInput.textContent = '';
  openChatSession(session.id);
  setNavActive('新会话');
  viewChat.classList.remove('preview-open');
  syncTogglePreviewBtn();
  chatInput.focus();
}

function openChatSession(sessionId) {
  var session = chatSessions.find(function (row) { return row.id === sessionId; });
  if (!session || !isMyChatSession(session)) return;
  viewChat.classList.add('switching-session');
  try {
    renderChatSession(session);
  } finally {
    // 先应用切换后的抽屉布局，再恢复手动展开和收起的过渡。
    void viewChat.offsetWidth;
    viewChat.classList.remove('switching-session');
  }
}

// 未发送的编辑草稿随会话暂存，保留手动改写的文字和技能标签的事件。
const formDrafts = new WeakMap();
let editingForm = null;
function renderChatSession(session) {
  if (editingForm && !editingForm.exchanges.length) {
    formDrafts.set(editingForm, Array.from(chatInput.childNodes));
    chatInput.replaceChildren();
  }
  editingForm = null;
  /* 苍穹开发场景的演示会话：预览打开时会话区默认保持最小宽度 */
  var cosmicScenario = Boolean(session.cosmicEnvInstall || session.cosmicRequirementsDemo || session.cosmicDevDemo || session.cosmicRouteDemo);
  viewChat.classList.toggle('cosmic-scenario', cosmicScenario);
  if (cosmicScenario) $('#chatPreviewSide').style.width = '';
  clearPredictedPrompt(chatInput);
  closePurchaseDevelopmentPreview();
  if (session.taskId != null && !session.stageId) {
    var sessionTask = tkGetTasks().find(function (row) { return row.id === Number(session.taskId); });
    var promptMatch = /^执行「([^」]+)」/.exec(session.exchanges?.[0]?.prompt || '');
    var matchedStage = promptMatch && sessionTask?.executionPlan?.find(function (st) { return st.name === promptMatch[1]; });
    session.stageId = session.stageEndMarkers?.[0]?.stageId || matchedStage?.id || sessionTask?.executionStageId || '';
    saveChatSessions();
  }
  set_activeResponseRun(activeResponseRun + 1);
  set_activeSessionId(session.id);
  rememberActiveChatSession(session.id);
  renderChatNextPrompts();
  set_activeSessionTaskId(session.taskId == null ? null : Number(session.taskId));
  document.getElementById('chatCurrentStageToggle').setAttribute('aria-expanded', 'false');
  document.getElementById('chatCurrentStageDetails').hidden = true;
  if (session.previewRepair) {
    session.teamId = '';
    session.executionPick = {kind:null,id:'',auto:false};
    clearPick();
  }
  showView('chat',{cosmicApp:!!session.cosmicAppName,cosmicFormEdit:!!session.cosmicFormEdit});
  document.dispatchEvent(new CustomEvent('lingee:cosmic-flow-hide'));
  if(session.cosmicAppName){
    selectChatApp(session.cosmicAppName);
    chatAppDd.classList.add('disabled');
  }
  messagesList.innerHTML = '';
  renderDraftAttachments(session);
  hideTaskQuestionPanel();
  closeChatDocViewer(true);
  hideAssetEditorPanel();
  set_chatViewerTabs([]);
  set_chatViewerActiveKey(null);
  if(!session.taskId&&!session.assetCreate&&!session.assetEdit&&!session.taskCreate&&!session.localEnv&&!session.gitInstall) set_activePick(session.executionPick || (session.teamId ? {kind:'team',id:session.teamId,auto:false} : {kind:null,id:'',auto:false}));
  if(session.assetEdit)set_activePick({kind:session.assetEdit.kind,id:session.assetEdit.id,auto:false});
  renderChatTaskSide();
  setComposerTaskReference(activeSessionTaskId);
  $('#chatTitle').textContent = session.title;
  if(session.assetEdit){
    viewChat.classList.remove('preview-open');
    syncTogglePreviewBtn();
    renderAssetEditChat(session);
    document.dispatchEvent(new CustomEvent('lingee:asset-edit-session',{detail:session.assetEdit}));
    renderChatSessions();
    return;
  }
  if(session.assetCreate){
    set_activePick({kind:'expert',id:'software-product-manager',auto:false});
    renderChatTaskSide();
    renderAssetCreateChat(session);
    renderChatSessions();
    return;
  }
  if (session.localEnv) { openLocalEnvSession(session); return; }
  if (session.gitInstall) { openGitInstallSession(session); return; }
  if (session.cosmicEnvInstall) { openCosmicEnvInstallSession(session); return; }
  if (session.cosmicRequirementsDemo) { openCosmicRequirementsDemo(session); return; }
  if (session.cosmicDevDemo) { openCosmicDevDemo(session); return; }
  if (session.cosmicRouteDemo) { openCosmicRouteDemo(session); return; }
  if (session.cosmicCodeRule) { openCodeRuleSession(session); return; }
  if (session.cosmicTeamDev) { openCosmicTeamDevelopment(session); return; }
  if (session.taskCreate) {
    set_activePick({kind:'expert', id:'software-product-manager', auto:false});
    renderExpertChips();
    setTaskCreateChipLabel();
    renderTaskCreateChat(session);
    renderChatSessions();
    return;
  }
  if (session.previewRepair) {
    chatInput.contentEditable = 'true';
    chatInput.setAttribute('data-placeholder', '输入消息…');
    renderPreviewRepairConversation(session);
    renderChatSessions();
    return;
  }
  chatInput.contentEditable = 'true';
  chatInput.setAttribute('data-placeholder', '布置开发任务，输入 / 调用技能或命令');
  if (session.cosmicFormEdit && !session.exchanges.length) {
    editingForm = session;
    const draft = formDrafts.get(session);
    if (draft) {
      chatInput.replaceChildren(...draft);
      formDrafts.delete(session);
    } else presetFormEdit(chatInput, session.cosmicFormEdit, session.cosmicAppName);
  }
  chatInput.dispatchEvent(new Event('input', { bubbles:true }));
  var task = tkGetTasks().find(function (row) { return row.id === activeSessionTaskId; });
  $('#chatTitle').textContent = session.mergeRound != null ? session.title : task ? task.title : session.title;
  if (session.delivery && session.delivery.step !== 'done') {
    chatInput.setAttribute('data-placeholder', session.delivery.step === 'archive' ? '告诉灵基如何调整归档内容' : '输入调整意见，或询问合并进度');
  }
  if (session.work) { renderWorkSession(session); renderChatSessions(); return; }
  if (session.demoState && session.demoState !== 'running') {
    if (session.demoState !== 'question') session.exchanges.forEach(function (exchange, index) {
      if (!exchange) return;
      if (!exchange.mergeRecord || exchange.prompt) appendUserMessage(exchange.prompt);
      var response = appendAssistantMessage(resolveChatTeam(session, task));
      if (exchange.mergeRecord) {
        renderDeliveryTurn(response,session,exchange);
        return;
      }
      if (task) appendTaskReadingSummary(response, task);
      var timeline = document.createElement('div');
      timeline.className = 'work-steps';
      response.appendChild(timeline);
      var result = createFinalResult(false);
      result.querySelector('.markdown-content').innerHTML = renderMarkdown(demoExchangeText(session, task, exchange));
      timeline.appendChild(result);
      if (session.demoState === 'blocked' || exchange.failure) {
        var failure = document.createElement('div');
        failure.className = 'task-exception-error';
        failure.innerHTML = '<strong>执行失败</strong><p>' + escapeHtml(exchange.failure || session.demoFailure || 'AI 点数不足，无法继续解析扩展属性锁定规则。补充点数后可重试本阶段。') + '</p>';
        result.appendChild(failure);
      }
      if (task && !exchange.failure && (session.demoArtifact || session.demoState === 'review' || session.demoState === 'ended' || session.demoState === 'confirmed')) {
        var artifact = taskStageArtifact(task, session.stageId);
        if (artifact) result.appendChild(createChatResultArtifactCard(task, artifact));
      }
    });
    if (session.demoQuestion) {
      renderTaskQuestion(session, task);
      if (session.demoQuestion.answer && task) {
        var continuation = appendAssistantMessage(resolveChatTeam(session, task));
        simulateAIResponse(continuation, !!session.demoQuestion.continuationDone, task, session.demoQuestion.answer, function () {
          session.demoQuestion.continuationDone = true;
          session.demoArtifact = true;
          saveChatSessions();
          renderChatSessions();
        });
      }
    }
    else document.getElementById('chatTaskQuestionPanel')?.remove();
    if (session.demoArtifact && task && !session.delivery) {
      var previewArtifact = taskStageArtifact(task, session.stageId);
      if (previewArtifact) openChatDocViewer(task, previewArtifact);
    }
    renderChatSessions();
    refreshChatStageConfirm();
    scrollChatBottom();
    return;
  }
  session.exchanges.forEach(function (exchange, index) {
    if (!exchange.mergeRecord || exchange.prompt) appendUserMessage(exchange.prompt, cosmicMessageChips(exchange.skill, exchange.prompt && session.cosmicAppName), exchange.attachments);
    if (exchange.waiting) { appendAskCard(pendingInputs(exchange.prompt)); return; }
    var response = appendAssistantMessage(resolveChatTeam(session, task));
    if (exchange.mergeRecord) {
      renderDeliveryTurn(response,session,exchange);
      return;
    }
    if (exchange.failure) {
      var failedResult = createFinalResult(false);
      failedResult.querySelector('.markdown-content').innerHTML = renderMarkdown(exchange.response || '上次执行未完成。');
      var failure = document.createElement('div');
      failure.className = 'task-exception-error';
      failure.innerHTML = '<strong>执行失败</strong><p>' + escapeHtml(exchange.failure) + '</p>';
      failedResult.appendChild(failure);
      response.appendChild(failedResult);
      return;
    }
    simulateAIResponse(response, !!exchange.done, task, exchange.prompt, function () { finishSessionExchange(session.id, index); }, exchange.attachments);
  });
  if (session.demoState === 'running' && task?.status === 'in_review' && session.exchanges.some(function (exchange) { return exchange.done; })) {
    var readyArtifact = taskStageArtifact(task);
    if (readyArtifact) openChatDocViewer(task, readyArtifact);
  }
  if (session.demoQuestion) renderTaskQuestion(session, task);
  else document.getElementById('chatTaskQuestionPanel')?.remove();
  renderChatSessions();
  scrollChatBottom();
}

export { openChatSession };
