import { billTemplateWithTokens } from '../../core/bill-template.js';
import cosmicCardIcon from '../../../assets/render-card-icons/cosmic-dev.png';
import generalCardIcon from '../../../assets/render-card-icons/general.png';
import { $ } from '../../core/dom.js';
import { input } from '../../core/view.js';
import { syncTogglePreviewBtn } from '../chat.js';
import { EX, xav, xesc } from '../expert/data.js';
import { teamById } from '../expert/store.js';
import { taskExecutorTeam } from '../expert/task-team.js';
import { tkGetTaskArtifacts, tkProjectById } from '../tasks-v2/data.js';
import { taskExecutionStages } from '../tasks-v2/task-execution.js';
import { conversationTaskId, set_conversationTaskId } from './sessions.js';
import { renderConversationTaskReference } from './task-conversation.js';
import { openChatDocViewer } from './doc-viewer.js';
import { renderAttachmentCards } from './attachments.js';
/* 对话：发送按钮、消息列表、消息气泡与产物卡片、任务会话统一文案格式（拆自 composer.js） */

/* ---------- composer input + send ---------- */
var sendBtn=$('#sendBtn');
export function composerText(editor) {
  if (!editor.querySelector('[data-skill-mention]')) return editor.textContent.trim();
  const copy = editor.cloneNode(true);
  copy.querySelectorAll('[data-skill-mention]').forEach(chip => chip.remove());
  return copy.textContent.trim();
}
function refreshSend(){ sendBtn.classList.toggle('active', Boolean(composerText(input))); }
var chatMessages=$('#chatMessages');
var messagesList=$('#messagesList');
function escapeHtml(s){ return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
/* ---------- 任务会话统一文案格式 ----------
   提示语里的阶段名与产物一律从当前任务数据解析，不单独写死，
   保证「XX已完成，请确认」与产物卡片指向同一份阶段产物。 */
/* 阶段名 → 六阶段语义；「实现规划」须先于「实现」判断，避免误入编码实现 */
function stageSemantic(name) {
  var text = String(name || '');
  if (/需求/.test(text)) return 'requirements';
  if (/规划/.test(text)) return 'planning';
  if (/设计/.test(text)) return 'design';
  if (/编码|实现|开发/.test(text)) return 'implementation';
  if (/测试|验证|验收/.test(text)) return 'verification';
  if (/部署|交付|发布/.test(text)) return 'delivery';
  return '';
}
/* 语义 → 标准产物模板 id：实现规划暂无独立产物，并入技术文档（与 submitTaskStage 的模板口径一致） */
var STAGE_ARTIFACT_TEMPLATE = { requirements:'requirements', design:'technical', planning:'technical', implementation:'implementation', verification:'test', delivery:'delivery' };
function taskStageArtifact(task, stageId) {
  var sid = stageId || task.executionStageId;
  var artifacts = tkGetTaskArtifacts(task);
  var exact = artifacts.find(function (artifact) { return artifact.stageId === sid; });
  if (exact) return exact;
  var stage = taskExecutionStages(task).find(function (row) { return row.id === sid; });
  var templateId = stage ? STAGE_ARTIFACT_TEMPLATE[stageSemantic(stage.name)] : '';
  return (templateId && artifacts.find(function (artifact) { return artifact.id === templateId; })) || artifacts[0];
}
function taskStageName(task, stageId) {
  var sid = stageId || task.executionStageId;
  var stage = taskExecutionStages(task).find(function (row) { return row.id === sid; });
  return stage?.name || '当前阶段';
}
/* 模拟会话静态提示语：按会话状态套统一句式「{阶段}+状态+行动指令」，阶段名从任务数据解析 */
function demoExchangeText(session, task, exchange) {
  if (!task) return exchange?.response || '';
  var stageName = taskStageName(task, session.stageId);
  switch (session.demoState) {
    case 'running': return '「' + stageName + '」正在执行，完成后提交产物。';
    case 'review': case 'ended': return '「' + stageName + '」已完成，请确认产物。';
    case 'confirmed': return '「' + stageName + '」已确认，任务交付完成。';
    case 'blocked': return '「' + stageName + '」执行中断，请查看失败原因。';
    default: return exchange?.response || '';
  }
}
/* 任务状态卡片回看补建的会话开场提示，同口径生成 */
function statusConversationOpeningText(task, blocked) {
  var stageName = taskStageName(task);
  if (blocked) return '「' + stageName + '」执行中断，请查看失败原因。';
  return '「' + stageName + '」已完成，请确认产物。';
}
function appendTaskArtifact(result, task, autoOpen) {
  var artifact = taskStageArtifact(task);
  if (!artifact) return;
  var stageName = taskStageName(task);
  var isCosmicImpl = stageSemantic(stageName) === 'implementation' && (task.teamId === 'cosmic-app-dev' || /报销|预算|财务|采购|苍穹/.test((task.title || '') + (task.desc || '')));
  if (isCosmicImpl) {
    /* 苍穹应用开发实现阶段：展示客户端同款应用产物卡片，点击在右侧展开 表单/列表/实体/插件/API 五页签预览 */
    var appCard = createArtifactCard({
      title: task.title || '苍穹应用单据',
      desc: '查看实体、插件、页面等配置结果',
      variant: 'app',
      onOpen: function () {
        var docViewer = document.getElementById('chatDocViewer');
        if (docViewer) docViewer.hidden = true;
        var view = document.getElementById('view-chat');
        var side = document.getElementById('chatPreviewSide');
        var frame = document.getElementById('chatPreviewFrame');
        var urlInput = document.getElementById('previewUrlText');
        if (side) side.classList.remove('is-browser');
        if (task.project === 'equipment' && typeof window.__openEquipmentCosmicPreview === 'function') {
          window.__openEquipmentCosmicPreview(frame, urlInput);
        } else if (frame && !frame.src) {
          var blob = new Blob([billTemplateWithTokens], { type: 'text/html' });
          frame.src = URL.createObjectURL(blob);
        }
        if (view) view.classList.add('preview-open');
        if (typeof syncTogglePreviewBtn === 'function') syncTogglePreviewBtn();
        try { localStorage.setItem('chatPreviewOpen', '1'); } catch (e) {}
      }
    });
    result.appendChild(appCard);
    if (autoOpen) appCard._openPreview();
  } else {
    result.appendChild(createChatResultArtifactCard(task, artifact));
    if (autoOpen) openChatDocViewer(task, artifact, true);
  }
  var stages = taskExecutionStages(task);
  var next = stages[stages.findIndex(function (stage) { return stage.id === task.executionStageId; }) + 1];
  var closing = document.createElement('p');
  closing.className = 'chat-task-result-closing';
  closing.textContent = '「' + stageName + '」产物已生成，' + (next ? '确认后提交并进入「' + next.name + '」。' : '确认后提交并完成任务。');
  result.appendChild(closing);
}
/* 任务会话结果产物卡片：对齐 lingee-build RenderCard（44×44 图标、标题+说明、右侧水平箭头），点击打开产物预览。 */
function createChatResultArtifactCard(task, artifact) {
  var shortTitle = String(artifact.docTitle || '').replace(/^《[^》]+》\s*/, '').trim() || artifact.type;
  return createArtifactCard({
    title: shortTitle,
    desc: artifact.summary || ('查看' + artifact.type + '详情'),
    variant: 'app',
    icon: generalCardIcon,
    onOpen: function () { openChatDocViewer(task, artifact); }
  });
}
function setComposerTaskReference(taskId) {
  set_conversationTaskId(taskId == null ? null : Number(taskId));
  renderConversationTaskReference();
}
function scrollChatBottom(){ chatMessages.scrollTop=chatMessages.scrollHeight; }

/* chips：{skill, app}，苍穹应用会话在气泡开头显示技能与关联应用胶囊（与客户端一致） */
export function cosmicMessageChips(skill, app) {
  return skill || app ? { skill: skill || 'cosmic-app-builder', app } : null;
}

function appendUserMessage(text, chips, attachments){
  var msg=document.createElement('div');
  msg.className='message user';
  var chipHtml=chips?.skill
    ? '<span class="message-user-chips"><span class="message-user-skill"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 8-4 4 4 4"/><path d="m15 8 4 4-4 4"/></svg>'+escapeHtml(chips.skill)+'</span>'
      +(chips.app?'<span class="message-user-app">'+escapeHtml(chips.app)+'</span>':'')+'</span>'
    : '';
  const body = !text && attachments?.length ? '' : '<p>'+chipHtml+escapeHtml(text)+'</p>';
  msg.innerHTML='<div class="message-content">'+body+'</div>';
  if (attachments?.length) {
    const list = document.createElement('div');
    list.className = 'chat-file-list';
    list.setAttribute('role', 'group');
    list.setAttribute('aria-label', '附件');
    renderAttachmentCards(list, attachments);
    msg.querySelector('.message-content').prepend(list);
  }
  messagesList.appendChild(msg);
  scrollChatBottom();
}

function resolveChatTeam(session, task){
  if (session?.previewRepair || session?.mergeRound != null) return null;
  /* 管理板块立项的项目（如设备巡检维修系统建设）不在 CV_PROJECTS 里，按任务项目统一查找 */
  var project = tkProjectById(task?.project || session?.projectId);
  if(task) return taskExecutorTeam(task, project);
  var pick=session?.executionPick;
  if(pick?.kind==='expert'&&EX[pick.id]) return {id:'expert:'+pick.id,name:EX[pick.id].name,members:[pick.id]};
  if(pick) return pick.kind==='team' ? teamById(pick.id) : null;
  return teamById(session?.teamId || '');
}
function teamAvatarHtml(team){
  var members = (team.members || []).map(function (id) { return team.expertDefinitions?.[id] || EX[id]; }).filter(Boolean).slice(0, 3);
  return '<span class="chat-team-avatars" role="img" aria-label="' + xesc(team.name) + '成员头像">'
    + members.map(function (member) { return '<img src="' + xesc(xav(member.k)) + '" alt="" title="' + xesc(member.name) + '">'; }).join('') + '</span>';
}
function appendAssistantMessage(team){
  var msg=document.createElement('div');
  msg.className='message assistant';
  msg.innerHTML='<div class="message-content">'
    + (team ? '<div class="chat-agent-identity">' + teamAvatarHtml(team) + '<strong>' + escapeHtml(team.name) + '</strong></div>' : '')
    + '<div class="assistant-response"></div></div>';
  messagesList.appendChild(msg);
  return msg.querySelector('.assistant-response');
}

function createFinalResult(withHeader){
  var result=document.createElement('div');
  result.className='work-step done final-step' + (withHeader ? '' : ' bare');
  result.innerHTML=(withHeader?'<div class="step-header">'
    +'<div class="step-left">'
    +'<svg class="step-icon done" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg>'
    +'<span class="step-title">生成结果</span></div>'
    +'</div>':'')
    +'<div class="markdown-content"></div>';
  return result;
}

function createArtifactCard(options){
  var card=document.createElement('div');
  /* variant 'app'：苍穹应用产物卡片，对齐客户端（代码文件图标、标题 + 说明、右侧箭头） */
  var isApp=options?.variant==='app';
  card.className='artifact-card'+(isApp?' artifact-card--app':'');
  var previewIcon=isApp
    ? '<img src="'+(options?.icon || cosmicCardIcon)+'" alt="" draggable="false">'
    : '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>';
  var actionSvg=isApp
    ? '<svg class="ic" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M1.875 10.0123C1.8751 9.55216 2.24816 9.17898 2.70833 9.17898H15.2824L11.285 5.17179C10.9602 4.84597 10.9609 4.31839 11.2866 3.9934C11.6124 3.66861 12.14 3.66941 12.465 3.99503L17.8817 9.42312C18.0377 9.57953 18.1252 9.79218 18.125 10.0131C18.1247 10.2341 18.0364 10.4462 17.88 10.6023L12.4634 16.0068C12.1376 16.3317 11.61 16.3309 11.285 16.0052C10.9602 15.6794 10.9609 15.1518 11.2866 14.8268L15.2767 10.8457H2.70833C2.24817 10.8457 1.87511 10.4725 1.875 10.0123Z" fill="currentColor"/></svg>'
    : '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17L17 7"/><path d="M7 7h10v10"/></svg>';
  card.innerHTML='<div class="artifact-preview">'+previewIcon+'</div>'
    +'<div class="artifact-info"><div class="artifact-title">'+escapeHtml(options?.title || '采购订单')+'</div>'
    +(options?.desc?'<div class="artifact-desc">'+escapeHtml(options.desc)+'</div>':'')+'</div>'
    +(options?.onAccept ? '<button type="button" class="artifact-accept-btn">' + (options.accepted ? '✓ 已验收' : '确认验收') + '</button>' : '')
    +'<div class="artifact-action">'+actionSvg+'</div>';
  var acceptBtn=card.querySelector('.artifact-accept-btn');
  if(acceptBtn&&options?.onAccept){
    if(options.accepted){ acceptBtn.classList.add('is-accepted'); acceptBtn.disabled=true; }
    acceptBtn.addEventListener('click',function(e){
      e.stopPropagation();
      if(acceptBtn.disabled) return;
      acceptBtn.disabled=true;
      acceptBtn.classList.add('is-accepted');
      acceptBtn.textContent='✓ 已验收';
      options.onAccept();
    });
  }
  function openPreview(){
    if (options?.onOpen) { options.onOpen(); return; }
    var view=document.getElementById('view-chat');
    var frame=document.getElementById('chatPreviewFrame');
    var side=document.getElementById('chatPreviewSide');
    if(side) side.classList.remove('is-browser');
    if(frame){
      var html=billTemplateWithTokens;
      var blob=new Blob([html],{type:'text/html'});
      frame.src=URL.createObjectURL(blob);
      view.classList.add('preview-open');
      if(typeof syncTogglePreviewBtn==='function') syncTogglePreviewBtn();
      try{localStorage.setItem('chatPreviewOpen','1')}catch(e){}
      var savedW=localStorage.getItem('chatPreviewWidth');
      var ps=document.getElementById('chatPreviewSide');
      if(savedW&&ps){ps.style.width=savedW;}
    }
  }
  card.addEventListener('click',openPreview); /* 仅点击卡片时展开预览 */
  card._openPreview=openPreview;
  return card;
}

export { appendAssistantMessage, appendTaskArtifact, appendUserMessage, chatMessages, createArtifactCard, createChatResultArtifactCard, createFinalResult, demoExchangeText, escapeHtml, messagesList, refreshSend, resolveChatTeam, scrollChatBottom, sendBtn, setComposerTaskReference, stageSemantic, statusConversationOpeningText, taskStageArtifact };
