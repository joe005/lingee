import { sendWorkSession } from './work-session.js';
import { sendDeliveryText } from '../tasks-v2/code-delivery.js';
import { $ } from '../../core/dom.js';
import { toast } from '../../core/toast.js';
import { input, showView, viewChat } from '../../core/view.js';
import { appChip, appDd, chatAppDd, selectChatApp } from '../attach-app.js';
import { syncTogglePreviewBtn } from '../chat.js';
import { closePropEditor } from '../cosmic-prop-editor.js';
import { getEnvOptions } from '../env.js';
import { findCosmicCapabilityExample } from '../cosmic-capabilities.js';
import { appendAskCard, appendAutoNote, autoMatch } from '../expert/automatch.js';
import { renderExpertChips } from '../expert/chips.js';
import { MODEL_TIERS, pendingInputs } from '../expert/data.js';
import { pickValid, set_activePick } from '../expert/store.js';
import { tkGetTasks } from '../tasks-v2/data.js';
import { appendAssistantMessage, appendUserMessage, composerText, cosmicMessageChips, messagesList, refreshSend, resolveChatTeam } from './messages.js';
import { closeTaskExceptionHistory } from './task-history.js';
import { activeResponseRun, activeSessionId, activeSessionTaskId, addSessionExchange, chatSessions, createChatSession, finishSessionExchange, isMyChatSession, renderChatSessions, saveChatSessions, set_activeResponseRun, set_activeSessionTaskId } from './sessions.js';
import { openChatSession } from './session-open.js';
import { answerTaskCreateMessage, hideTaskQuestionPanel } from './task-create-chat.js';
import { builderInputText, handleAssetCreateMessage, renderAssetEditChat } from './asset-chat.js';
import { answerTaskQuestion, getConversationTask, renderChatTaskSide, renderConversationTaskReference } from './task-conversation.js';
import { chatViewerActiveKey, chatViewerTabs, closeChatDocViewer, set_chatViewerActiveKey, set_chatViewerTabs } from './doc-viewer.js';
import { simulateAIResponse } from './stream.js';
import { renderDraftAttachments } from './attachments.js';
import { addCosmicDevFollowUp, addCosmicRequirementsFollowUp } from './cosmic-requirements-demo.js';
import { addCosmicRouteFollowUp } from './cosmic-route-demo.js';
import { updatePredictedPrompt } from './predicted-prompt.js';
import { handleLocalEnvSend } from './local-env-chat.js';
import { handleCosmicEnvInstallSend, readCosmicInstallRequest, startCosmicEnvInstall } from './cosmic-env-install.js';
import { handleCodeRuleSend, isCodeRulePrompt, startCodeRuleSession } from './cosmic-coderule-chat.js';
import { handleCosmicTeamDevelopmentSend, startCosmicTeamDevelopment } from './cosmic-team-dev.js';
import { handleGitInstallSend } from './git-install-chat.js';
import { renderPreviewRepairConversation } from './preview-repair.js';
import { selectedCosmicSkill } from './cosmic-skill-picker.js';
import { resolveCosmicFormTemplate } from '../cosmic-form-catalog.js';
/* 对话：新会话与对话页的发送、发送拦截器（拆自 composer.js） */

/* 演示流程（如新会话里用智能体开发创建设备故障诊断助手）可接管首页发送；返回 true 表示已处理 */
var newtaskSendInterceptor=null;
function setNewtaskSendInterceptor(fn){ newtaskSendInterceptor=typeof fn==='function'?fn:null; }
function doSend(automatic){
  var t=composerText(input);
  const skill = selectedCosmicSkill(input);
  if(!t){ input.focus(); return; }
  /* 苍穹应用模式未选择关联应用时拦截；带任务关联的会话不依赖关联应用 */
  var modeEl=$('.mode-item.checked');
  var currentMode=modeEl?modeEl.getAttribute('data-val'):'';
  var linkedTask = getConversationTask();
  const cosmicMode = currentMode === '苍穹应用';
  const cosmicRequest = cosmicMode || Boolean(skill);
  var cosmicExample = !linkedTask && cosmicRequest ? findCosmicCapabilityExample(t) : null;
  if(automatic !== true && !skill && newtaskSendInterceptor && !linkedTask && newtaskSendInterceptor(t, currentMode)){ input.innerHTML=''; refreshSend(); return; }
  if (automatic !== true && !linkedTask && startCosmicTeamDevelopment(t)) {
    input.textContent = '';
    refreshSend();
    return;
  }
  if (automatic !== true && cosmicRequest && !linkedTask) {
    const installRequest = readCosmicInstallRequest(t);
    if (installRequest) {
      startCosmicEnvInstall(installRequest.prompt, installRequest.draft, skill);
      input.innerHTML = '';
      refreshSend();
      return;
    }
    if (cosmicMode && !skill) {
      const environments = getEnvOptions();
      const current = environments.find(environment => environment.enabled);
      if (!environments.length || (cosmicExample && (!current || current.pending))) {
        toast(current?.pending ? '请先完成环境授权' : '请先选择环境','error');
        $('#ntEnvDropdown [data-chip]').focus();
        return;
      }
    }
  }
  /* 编码规则：走技能式多轮询问会话（业务对象 → 拆分确认 → 保存 → 启用），不直接出示例产物 */
  if(automatic !== true && cosmicExample && cosmicExample.id==='numbering' && !linkedTask){
    startCodeRuleSession(t, skill);
    input.innerHTML='';
    refreshSend();
    return;
  }
  if(automatic !== true && cosmicMode && !skill && appChip.classList.contains('muted') && !linkedTask){
    toast('请先选择关联应用','error');
    appDd.classList.remove('error');
    void appDd.offsetWidth;
    appDd.classList.add('error');
    return;
  }
  var autoPicked=false;
  /* 已选开发快捷卡片由对应 builder 承接，不再叠加关键词匹配的专家团。 */
  if(!pickValid()&&!currentMode&&!skill){
    var am=autoMatch(t);
    if(am){ set_activePick(am); renderExpertChips(); autoPicked=true; }
  }
  var cosmicAppName = !linkedTask && cosmicMode && !appChip.classList.contains('muted')
    ? $('.chip-label',appChip).textContent.trim() : '';
  var stageIdToReuse = linkedTask?.executionStageId || '';
  var reusedSession = stageIdToReuse ? chatSessions.find(function (row) {
    if (Number(row.taskId) !== Number(linkedTask.id) || !isMyChatSession(row) || row.taskCreate || row.mergeRound != null) return false;
    var rowStageId = row.stageId || row.stageEndMarkers?.[0]?.stageId || '';
    if (rowStageId) return rowStageId === stageIdToReuse;
    var promptMatch = /^执行「([^」]+)」/.exec(row.exchanges?.[0]?.prompt || '');
    var stageName = linkedTask.executionPlan?.find(function (st) { return st.id === stageIdToReuse; })?.name || '';
    return !!stageName && promptMatch?.[1] === stageName;
  }) : null;
  var session;
  if (reusedSession) {
    reusedSession.stageId = stageIdToReuse;
    delete reusedSession.stageEndMarkers;
    reusedSession.exchanges.forEach(function (exchange) { exchange.done = true; });
    saveChatSessions();
    openChatSession(reusedSession.id);
    session = reusedSession;
  } else {
    showView('chat',{cosmicApp:!!cosmicAppName});
    document.dispatchEvent(new CustomEvent('lingee:cosmic-flow-hide'));
    /* 发起新会话时先收起上一个会话残留的右侧预览面板与属性抽屉，待本次生成完成后再展开新预览 */
    var chatViewEl = $('#view-chat');
    var previewSideEl = $('#chatPreviewSide');
    if (chatViewEl) chatViewEl.classList.remove('preview-open');
    if (previewSideEl) { previewSideEl.style.width = ''; previewSideEl.style.maxWidth = ''; }
    closePropEditor();
    syncTogglePreviewBtn();
    try { localStorage.setItem('chatPreviewOpen', '0'); } catch (e) {}
    messagesList.innerHTML = '';
    hideTaskQuestionPanel();
    set_activeSessionTaskId(linkedTask ? linkedTask.id : null);
    set_activeResponseRun(activeResponseRun + 1);
    closeChatDocViewer();
    set_chatViewerTabs([]);
    set_chatViewerActiveKey(null);
    $('#chatTitle').textContent = linkedTask?.title || cosmicExample?.title || t.slice(0, 60);
    session = createChatSession($('#chatTitle').textContent, activeSessionTaskId, cosmicAppName);
    if (cosmicExample) session.projectId = 'cosmic-app-dev';
  }
  var exchangeIndex = addSessionExchange(t, skill);
  renderChatTaskSide();
  renderConversationTaskReference();
  var empty=$('#chatEmpty');
  if(empty) empty.remove();
  appendUserMessage(t, cosmicMessageChips(skill, cosmicAppName));
  if(autoPicked) appendAutoNote();
  input.innerHTML=''; refreshSend();
  var pend=linkedTask ? [] : pendingInputs(t);
  if(pend.length && appendAskCard(pend)){
    /* 缺输入就停在追问上，确认完再执行 */
    session.exchanges[exchangeIndex].waiting = true;
    saveChatSessions();
    renderChatSessions();
  }else{
    var responseEl=appendAssistantMessage(resolveChatTeam(session, linkedTask));
    simulateAIResponse(responseEl,false,linkedTask,t,function () { finishSessionExchange(session.id, exchangeIndex); });
  }
  chatInput.innerHTML='';
  var chatSend=$('#chatSendBtn');
  chatSend.classList.remove('active');
  chatInput.focus();
  if (linkedTask) {
    selectChatApp('');
    chatAppDd.classList.remove('disabled');
  } else {
    /* 独立演示会话按输入内容匹配对应苍穹示例应用。 */
    var matchedTpl = resolveCosmicFormTemplate(t);
    selectChatApp(cosmicAppName || (matchedTpl ? matchedTpl.app : '采购管理'));
    chatAppDd.classList.add('disabled');
  }
}

function startTaskConversationSimulation(taskId) {
  if (getConversationTask()?.id !== taskId) return;
  var task = getConversationTask();
  input.textContent = task.desc || task.title || '开始执行任务';
  refreshSend();
  doSend(true);
}

/* 任务「开始执行」等入口直接以指定文本发起会话：不进输入框，落到聊天页即运行中 */
function sendComposerText(text){
  text=String(text||'').trim();
  if(!text) return;
  closeTaskExceptionHistory();
  input.textContent=text;
  refreshSend();
  doSend();
}

/* ---------- chat composer 发送 ---------- */
var chatInput=$('#chatInput');
var chatSendBtn=$('#chatSendBtn');
function refreshChatSend(){
  const session = chatSessions.find(row => row.id === activeSessionId);
  chatSendBtn.classList.toggle('active', Boolean(builderInputText() || session?.draftAttachments?.length));
  updatePredictedPrompt(chatInput, session);
}
/* 演示流程（如智能体开发）可临时接管会话发送；返回 true 表示已处理 */
var chatSendInterceptor=null;
function setChatSendInterceptor(fn){ chatSendInterceptor=typeof fn==='function'?fn:null; }
function chatDoSend(){
  var t=builderInputText();
  const skill = selectedCosmicSkill(chatInput);
  var session = chatSessions.find(row => row.id === activeSessionId);
  const hasAttachments = Boolean(session?.draftAttachments?.length);
  if(!t&&!hasAttachments){ chatInput.focus(); return; }
  if (session?.work) { sendWorkSession(session,t,skill); return; }
  if (session?.delivery && !hasAttachments && sendDeliveryText(session,t)) {
    chatInput.textContent = '';
    refreshChatSend();
    chatInput.focus();
    return;
  }
  if (session?.cosmicRequirementsDemo) {
    addCosmicRequirementsFollowUp(session, t, skill);
    chatInput.textContent = '';
    refreshChatSend();
    return;
  }
  if (session?.cosmicDevDemo) {
    addCosmicDevFollowUp(session, t, skill);
    chatInput.textContent = '';
    refreshChatSend();
    return;
  }
  if (session?.cosmicRouteDemo) {
    addCosmicRouteFollowUp(session, t, skill);
    chatInput.textContent = '';
    refreshChatSend();
    return;
  }
  if(!hasAttachments&&chatSendInterceptor&&chatSendInterceptor(t)){ chatInput.innerHTML=''; refreshChatSend(); return; }
  if(handleLocalEnvSend(t)){ chatInput.innerHTML=''; refreshChatSend(); chatInput.focus(); return; }
  if (handleCosmicEnvInstallSend(t)) {
    chatInput.innerHTML = '';
    refreshChatSend();
    if (!viewChat.classList.contains('hidden')) chatInput.focus();
    return;
  }
  if (handleCodeRuleSend(t)) { chatInput.innerHTML = ''; refreshChatSend(); return; }
  if (!hasAttachments && isCodeRulePrompt(t) && !session?.cosmicCodeRule) {
    startCodeRuleSession(t, skill);
    chatInput.innerHTML = '';
    refreshChatSend();
    return;
  }
  if (handleCosmicTeamDevelopmentSend(t)) {
    chatInput.textContent = '';
    refreshChatSend();
    return;
  }
  if(handleGitInstallSend(t)){ chatInput.innerHTML=''; refreshChatSend(); chatInput.focus(); return; }
  var repairSession = chatSessions.find(function (row) { return row.id === activeSessionId && row.previewRepair; });
  if (repairSession) {
    repairSession.exchanges.push({ prompt:t, done:true, response:repairSession.previewRepair.status === 'resolved'
      ? '应用预览已恢复：残留进程已清理，devserver 重启成功，页面返回 HTTP 200。可以点击“打开应用预览”查看运行成果。'
      : '正在按启动日志排查并恢复服务，完成后会展示验证结果和应用预览入口。' });
    saveChatSessions(); chatInput.innerHTML = ''; refreshChatSend();
    renderPreviewRepairConversation(repairSession); chatInput.focus(); return;
  }
  var assetEditing=chatSessions.find(function(row){return row.id===activeSessionId&&row.assetEdit;});
  if(assetEditing){
    var edit=assetEditing.assetEdit;
    /* 模型级别只在对话里改：快速 / 深度 / 专家，改完需在右侧保存 */
    var tierAsk=edit.kind==='expert'&&/模型(?:级别|等级|档位)?|档位/.test(t)&&/(快速|深度|专家|极致|自动|不设置|清除|取消)/.exec(t);
    if(tierAsk){
      var tierClear=/不设置|清除|取消/.test(tierAsk[1]);
      var tierHit=tierClear?{id:'',label:'不设置'}:MODEL_TIERS.find(function(row){return row.label===tierAsk[1];});
      if(tierHit)document.dispatchEvent(new CustomEvent('lingee:asset-edit-tier',{detail:{id:edit.id,tier:tierHit.id}}));
      assetEditing.exchanges.push({prompt:t,response:tierClear?'已把模型级别改为不设置，对话将沿用使用者上一次会话的选择，请在右侧保存后生效。':tierHit?'已把模型级别改为「'+tierHit.label+'」，请在右侧保存后生效。':'模型级别可选快速、深度、专家或不设置，暂不支持「'+tierAsk[1]+'」。'});
      saveChatSessions();
      chatInput.innerHTML='';renderAssetEditChat(assetEditing);chatInput.focus();return;
    }
    var field=/^(?:把|将)?(?:智能体|智能体团队|数字员工|智能体团队|智能体)?(?:的)?(名称|名字|简介|说明|描述)(?:改为|改成|修改为|设为|设置为|：|:|是)\s*[「“]?(.+?)[」”]?\s*$/.exec(t);
    var target=field&&(field[1]==='名称'||field[1]==='名字'?(edit.kind==='team'?'teamName':'xeName'):(edit.kind==='team'?'teamDesc':'xeDesc'));
    var inputEl=target&&document.getElementById(target);
    if(inputEl){inputEl.value=field[2].replace(/^[「“]|[」”]$/g,'').trim();inputEl.dispatchEvent(new Event('input',{bubbles:true}));}
    var response=inputEl?'已在右侧更新'+(field[1]==='名称'||field[1]==='名字'?'名称':'说明')+'，请确认并保存。':'你可以在右侧修改完整配置；对话支持“名称改为…”“说明改为…”'+(edit.kind==='expert'?'或“模型级别改为深度”。':'。');
    assetEditing.exchanges.push({prompt:t,response:response});
    saveChatSessions();
    chatInput.innerHTML='';renderAssetEditChat(assetEditing);chatInput.focus();return;
  }
  var assetCreation=chatSessions.find(function(row){return row.id===activeSessionId&&row.assetCreate;});
  if(assetCreation){
    if(assetCreation.assetCreate.status==='done')return;
    chatInput.innerHTML='';
    handleAssetCreateMessage(assetCreation,t);
    refreshChatSend();chatInput.focus();return;
  }
  var creation = chatSessions.find(function (row) { return row.id === activeSessionId && row.taskCreate; });
  if (creation) { if (answerTaskCreateMessage(creation, t)) { chatInput.innerHTML=''; refreshChatSend(); } chatInput.focus(); return; }
  if (answerTaskQuestion(t)) { chatInput.innerHTML=''; refreshChatSend(); return; }
  session ||= createChatSession($('#chatTitle').textContent || t.slice(0, 60),activeSessionTaskId);
  var exchangeIndex = addSessionExchange(t, skill);
  const attachments = session.exchanges[exchangeIndex].attachments;
  if (hasAttachments) renderDraftAttachments(session);
  renderChatTaskSide();
  var empty=$('#chatEmpty');
  if(empty) empty.remove();
  appendUserMessage(t, cosmicMessageChips(skill, t && session.cosmicAppName), attachments);
  chatInput.innerHTML=''; refreshChatSend();
  var task = tkGetTasks().find(function (row) { return row.id === activeSessionTaskId; });
  var responseEl=appendAssistantMessage(resolveChatTeam(session, task));
  set_activeResponseRun(activeResponseRun + 1);
  simulateAIResponse(responseEl,false,task,t,function () { finishSessionExchange(session.id, exchangeIndex); },attachments);
  chatInput.focus();
}

export { chatDoSend, chatInput, chatSendBtn, doSend, refreshChatSend, sendComposerText, setChatSendInterceptor, setNewtaskSendInterceptor, startTaskConversationSimulation };
