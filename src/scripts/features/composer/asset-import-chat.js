import { $ } from '../../core/dom.js';
import { toast } from '../../core/toast.js';
import { EXPERTS, MY_EXPERTS, xesc } from '../expert/data.js';
import { savePersonalAsset } from '../expert/asset-creation.js';
import { assetOwnerKey, layerOf, layerVisible } from '../expert/layers.js';
import { TEAMS } from '../expert/store.js';
import { appendAssistantMessage, appendUserMessage, messagesList, scrollChatBottom } from './messages.js';
import { activeSessionId, isMyChatSession, renderChatSessions, saveChatSessions } from './sessions.js';
import { chatInput, refreshChatSend } from './send.js';
import { appendTurnProcess } from './turn-process.js';

/* 复用资产创建会话的持久化、账号隔离、历史恢复和结果编辑。仅演示适配，不改写来源文件。 */
function prepareAssetImportDraft(draft,context){
  draft.name=context.name;
  draft.desc='从「'+context.source.label+'」适配导入';
  draft.modes=['需求'];
  draft.importSource={...context.source,changes:context.changes,skippedFiles:context.skippedFiles||[]};
  draft.status='adapting';
  const teamNote=draft.kind==='team'?'若存在本机未安装的团队成员，请先引导我逐个导入成员。':'';
  draft.messages=['请把「'+context.source.label+'」中的'+(draft.kind==='team'?'智能体团队':'智能体')+'按灵基规范调整并导入到我的个人开发。保留原有职责和提示词含义，不改写来源文件。需要处理：'+context.changes.map(change=>change.title+'（'+change.before+' → '+change.after+'）').join('；')+'。缺省必填字段请给出默认值供我确认，'+teamNote+'缺少必要信息时先向我确认。'];
  draft.importReplies=[];
}

function importSteps(draft){
  const skipped=draft.importSource.skippedFiles||[];
  return [
    {say:'先核对来源文件和待适配项。',tools:[{kind:'skill',text:'expert-builder'},{kind:'search',text:draft.importSource.label}]},
    {say:'按灵基规范适配配置，补齐默认元数据并保留原有职责和提示词含义。',tools:[
      ...draft.importSource.changes.map(change=>({kind:'edit',text:change.title+'：'+change.before+' → '+change.after})),
      ...(skipped.length?[{kind:'tool',name:'过滤不支持文件',text:'已剔除 '+skipped.map(p=>p.split('/').pop()).join('、')}]:[]),
    ]},
    {say:'检查必要配置与关联关系，准备保存到个人开发。',tools:[{kind:'tool',name:'配置校验',text:draft.kind==='team'?'核对团队配置、本机已安装成员与资源引用':'智能体配置与资源引用'}]},
  ];
}

function finishAssetImport(session){
  const draft=session.assetCreate;
  if(draft.status!=='adapting'||!isMyChatSession(session))return;
  const current=draft.kind==='team'?TEAMS:MY_EXPERTS;
  const duplicate=current.some(asset=>asset.ownerId===assetOwnerKey()&&asset.name===draft.name);
  if(draft.kind==='team')draft.members=EXPERTS.filter(asset=>layerOf('expert',asset)==='builtin'&&layerVisible('expert',asset)).slice(0,2).map(asset=>asset.id);
  const result=duplicate?{ok:false,message:'个人开发中已有同名资产，请在对话中修改名称后重试'}:savePersonalAsset(draft);
  draft.status=result.ok?'done':'import-error';
  draft.error=result.ok?'':result.message;
  if(result.ok){draft.createdId=result.item.id;draft.scope='personal';}
  saveChatSessions();
  renderChatSessions();
  if(activeSessionId===session.id){
    renderAssetImportChat(session);
    if(result.ok)toast('已导入到个人开发','success');
  }
}

function renderAssetImportChat(session){
  if(!isMyChatSession(session))return;
  const draft=session.assetCreate;
  messagesList.innerHTML='';
  appendUserMessage(draft.messages[0],{skill:'expert-builder'});
  messagesList.lastElementChild.querySelector('.message-content').insertAdjacentHTML('beforeend','<div class="asset-import-source-file"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg><span><strong>'+xesc(draft.importSource.label)+'</strong><small>'+xesc(draft.importSource.type)+'</small></span></div>');
  const response=appendAssistantMessage(null);
  if(draft.status!=='import-cancelled'){
    appendTurnProcess(response,importSteps(draft),{
      instant:draft.status!=='adapting',
      durationMs:12000,
      onDone:draft.status==='adapting'?()=>finishAssetImport(session):undefined,
    });
  }
  if(draft.status==='adapting'){
    response.insertAdjacentHTML('beforeend','<button type="button" class="asset-create-inline-action" data-asset-import-cancel>取消导入</button>');
  }else if(draft.status==='done'){
    const skipped=draft.importSource.skippedFiles||[];
    const skippedNote=skipped.length?'<p>未带入不支持文件：'+xesc(skipped.map(p=>p.split('/').pop()).join('、'))+'。</p>':'';
    response.insertAdjacentHTML('beforeend','<p>已完成配置适配，保存到个人开发。你可以打开配置并发起试用。</p>'+skippedNote+'<div class="asset-create-result"><strong>'+xesc(draft.name)+'</strong><p>'+xesc(draft.importSource.changes.map(change=>change.title+'已适配').join(' · '))+'</p><button type="button" class="asset-create-inline-action" data-asset-open>查看'+(draft.kind==='team'?'智能体团队':'智能体')+'</button></div>');
  }else if(draft.status==='import-error'){
    response.insertAdjacentHTML('beforeend','<p role="alert">'+xesc(draft.error)+'</p><button type="button" class="asset-create-inline-action" data-asset-import-retry>重试导入</button>');
  }else{
    response.insertAdjacentHTML('beforeend','<p>已取消导入，未新增资产。</p><button type="button" class="asset-create-inline-action" data-asset-import-retry>重新开始</button>');
  }
  draft.importReplies.forEach(reply=>{
    appendUserMessage(reply.text);
    appendAssistantMessage(null).innerHTML='<p>'+xesc(reply.answer)+'</p>';
  });
  chatInput.contentEditable=draft.status==='done'?'false':'true';
  chatInput.innerHTML='';
  chatInput.setAttribute('data-placeholder',draft.status==='done'?'导入已完成':draft.status==='import-error'?'补充信息，或输入“名称改为…”后重试…':'补充适配要求，或取消导入…');
  $('#chatExpertLabel').textContent='expert-builder';
  refreshChatSend();
  scrollChatBottom();
}

function handleAssetImportMessage(session,text){
  if(!isMyChatSession(session))return;
  const draft=session.assetCreate;
  if(draft.status==='done')return;
  const name=text.match(/(?:名称|名字)\s*(?:改为|改成|设为|设置为|[:：])\s*[「“]?([^\n」”]{1,80})/);
  const description=text.match(/(?:说明|简介|职责)\s*(?:改为|改成|设为|设置为|[:：])\s*[「“]?([^\n」”]+)/);
  let answer='正在按检查结果适配，完成后会展示导入结果。';
  if(/取消导入|暂不导入|停止导入/.test(text)){
    draft.status='import-cancelled';
    answer='已停止适配，不会保存资产。';
  }else if(name){
    draft.name=name[1].trim();
    draft.status='adapting';
    answer='将以「'+draft.name+'」继续适配并导入。';
  }else if(description){
    draft.desc=description[1].trim();
    draft.status='adapting';
    answer='已按你的要求更新职责说明，继续适配并导入。';
  }else if(/重试导入|重新开始|继续导入/.test(text)){
    draft.status='adapting';
  }else{
    answer='适配会保留原有职责和提示词含义；需要修改名称可输入“名称改为…”，也可以取消导入。';
  }
  draft.importReplies.push({text,answer});
  saveChatSessions();
  renderChatSessions();
  renderAssetImportChat(session);
}

export { handleAssetImportMessage, prepareAssetImportDraft, renderAssetImportChat };
