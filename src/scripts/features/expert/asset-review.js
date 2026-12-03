import { platformExpertSkills } from './platform-skill-details.js';
import { platformTeamFields, platformTeamMembers } from './platform-team-details.js';
import { toast } from '../../core/toast.js';
import { $ } from '../../core/dom.js';
import { EX, xesc, xav } from './data.js';
import { CV_WORKSPACES, cvCanAccessWorkspace, cvWorkspace, cvWorkspaceName, cvCurrentUserName } from '../collab/data.js';
import { getPlatformIdentity } from '../login.js';
import { assetOwnerKey } from './layers.js';
import { teamVisibilityGaps, reviewedExpertVisibilityGaps, publishedAssetVisibility } from './platform-admin.js';
import { normalizeVisibility, visibilityDetailLabel, visibilityFieldHtml, bindVisibilityField, validateVisibilityField, sameVisibility, visibilitySpaces } from './visibility.js';
import { getLoginPersonId } from '../login.js';
import { REVIEW_KEY, readAssetReviews as reviews, reviewSourceSnapshot, reviewedAsset, hasPersonalReviewChanges } from './review-state.js';
import { assetReviewDialog, assetReviewClose, canViewPlatformReview, canApprovePlatformReview, nextReviewVersion, currentPublishedVersion, reviewVersionHistory, exportReviewSnapshot, publishedExpertRef, publishReviewedBundle } from './platform-admin.js';
import { clearSpaceJoinReviewsForAsset } from './space-join-review.js';
export { REVIEW_KEY };
const clone=value=>JSON.parse(JSON.stringify(value));
function store(rows){try{localStorage.setItem(REVIEW_KEY,JSON.stringify(rows));return true;}catch(_){return false;}}
function definition(kind,item,tenant){
  const data=clone(item);data.id='tenant-'+tenant+'-'+item.id;data.source='tenant';data.tenantId=tenant;data.ownerId='';data.by=cvCurrentUserName();
  delete data.kn;delete data.knOff;delete data.knDocOff;delete data.knUp;
  if(kind==='expert')data.mine=false;else data.preset=true;
  return data;
}
const noteField=`<label class="platform-import-note-label"><span class="asset-review-label">提交说明 <em>*</em></span><textarea id="assetReviewNote" rows="3" maxlength="100" placeholder="说明用途和本次修改"></textarea><small class="asset-review-count" id="assetReviewNoteCount">0/100</small></label><div class="platform-dialog-error" id="assetReviewError"></div>`;
function readNote(){
  const note=$('#assetReviewNote').value.trim();
  if(!note){$('#assetReviewError').textContent='请填写提交说明';return '';}
  if(note.length>100){$('#assetReviewError').textContent='提交说明不能超过 100 字';return '';}
  return note;
}
const bindNoteCount=()=>$('#assetReviewNote').addEventListener('input',event=>{$('#assetReviewNoteCount').textContent=event.target.value.length+'/100';});
const reviewTime=()=>new Date().toLocaleString('zh-CN',{hour12:false});
/* 可见范围：全员可见进入租户管理员审核；指定空间可见自动审核通过并上架，向尚未添加的空间发送加入审核，
   由空间管理员在「设置 › 智能体/智能体团队 › 待审核」审核通过后自动加入当前空间；已添加空间随新版本发布自动覆盖更新。
   个人提交按「我创建的 / 我加入的」分组展示；已发布资产重新提交继承云端范围，范围只能在企业资产中修改。 */
const lastVisibility=(kind,sourceId,tenant)=>reviews().findLast(row=>row.kind===kind&&row.sourceId===sourceId&&row.tenantId===tenant&&row.visibility)?.visibility;
const visibilityField=(kind,sourceId,tenant,options={})=>visibilityFieldHtml(options.initialVisibility||lastVisibility(kind,sourceId,tenant),'可见范围',{groupByRelation:true,readOnly:!!options.readOnly});
const readVisibility=()=>validateVisibilityField($('#platformDialogBody'));
/* 审核单最终的可见范围：审核通过时写入；旧数据只有 scope 字符串 */
const approvedVisibility=row=>row.approvedVisibility||(row.scope?normalizeVisibility({scope:row.scope,spaces:row.spaces}):null);
/* 待审核单当前的可见范围：审核人改过用审核人的，否则用提交时的选择 */
const pendingVisibility=row=>normalizeVisibility(row.reviewVisibility||publishedAssetVisibility(row.kind,reviewedAsset(row)?.id)||row.visibility);
const visibilityText=value=>`<span>${xesc(visibilityDetailLabel(value))}</span>`;
const publisherOf=row=>({id:row.authorId||'',name:row.author||''});
/* 空间可见：写入审核记录后直接自动审核通过并发布；返回错误信息 */
function autoApprove(rows,request){
  request.status='approved';request.reviewer='自动审核';request.approvedVisibility=normalizeVisibility(request.visibility);
  const target=reviewedAsset(request);if(target)request.version=nextReviewVersion(request.kind,target.id);
  return publishReviewedBundle(request.bundle,request.note,{name:REVIEW_KEY,value:rows},request.approvedVisibility,{auto:true,publisher:publisherOf(request)});
}
/* 团队独立提交；未发布成员先各自提交审核——空间可见自动通过可一起提交，全员可见人工审核通过后再提交团队。
   团队包只记录已发布成员的版本引用；空间只审核团队，不按成员另发申请。 */
function personalMemberRef(member,tenant){
  const review=reviews().findLast(row=>row.kind==='expert'&&row.sourceId===member.id&&row.tenantId===tenant);
  if(review?.status==='approved'&&!hasPersonalReviewChanges('expert',member,review))return publishedExpertRef(reviewedAsset(review)?.id);
  const bundled=reviews().filter(row=>row.tenantId===tenant&&row.status==='approved').flatMap(row=>row.bundle||[]).findLast(entry=>entry.kind==='expert'&&entry.data.id==='tenant-'+tenant+'-'+member.id&&JSON.stringify(reviewSourceSnapshot('expert',entry.data))===JSON.stringify(reviewSourceSnapshot('expert',member)));
  return bundled?publishedExpertRef(bundled.data.id):null;
}
function reviewTenants(){
  const tenant=getPlatformIdentity()?.tenantId;
  return CV_WORKSPACES.filter(workspace=>tenant?workspace.id===tenant:cvCanAccessWorkspace(workspace.id,cvCurrentUserName()));
}
export function submitAssetForReview(kind,item){
  if(item.ownerId&&item.ownerId!==assetOwnerKey())return;
  const choices=reviewTenants(),accountTenant=getPlatformIdentity()?.tenantId;
  if(!choices.length)return assetReviewDialog('无法提交','<p>当前账号没有可提交的企业，请联系管理员配置企业归属。</p>',null,'关闭');
  /* 个人内容本地直接运行，提交审核只会提交给所在企业，不需要再选；
     账号绑定了企业就用该企业，否则用当前所在企业（无权限时退回第一个可用企业） */
  submitToTenant(kind,item,accountTenant||(choices.some(workspace=>workspace.id===cvWorkspace)?cvWorkspace:choices[0].id));
}
function submitToTenant(kind,item,tenant){
  if(item.ownerId&&item.ownerId!==assetOwnerKey())return;
  const tenantName=cvWorkspaceName(tenant);
  const existing=reviews().find(row=>row.kind===kind&&row.sourceId===item.id&&row.tenantId===tenant&&row.status==='pending');
  if(existing)return assetReviewDialog('已提交审核','<p>已有待审核版本，请等待管理平台审核。</p>',null,'关闭');
  const bundle=[],data=definition(kind,item,tenant);
  const sourceSnapshot=clone(reviewSourceSnapshot(kind,item));
  const memberSubmissions=[];  /* 未发布成员，提交时先各自提交审核 */
  if(kind==='expert'){
    if(!data.modes?.length)return assetReviewDialog('无法提交','<p>智能体至少需要一种工作模式。</p>',null,'关闭');
  }else{
    data.members=[];
    for(const id of item.members){
      const member=EX[id];if(!member)return assetReviewDialog('无法提交',`<p>成员 ${xesc(id)} 不存在。</p>`,null,'关闭');
      if(member.source==='tenant'&&member.tenantId!==tenant)return assetReviewDialog('无法提交','<p>智能体团队包含其他企业的智能体，请调整成员后重试。</p>',null,'关闭');
      if(member.mine&&member.ownerId&&member.ownerId!==assetOwnerKey())return assetReviewDialog('无法提交','<p>智能体团队包含其他用户的个人智能体，请调整成员后重试。</p>',null,'关闭');
      if(member.mine){
        const pending=reviews().some(row=>row.kind==='expert'&&row.sourceId===member.id&&row.tenantId===tenant&&row.status==='pending');
        if(pending||!member.modes?.length)return assetReviewDialog('成员尚未就绪',`<p>${xesc(member.name)}${pending?'正在企业审核中':'缺少工作模式'}。</p>`,null,'关闭');
        const ref=personalMemberRef(member,tenant);
        if(ref){data.members.push(ref.id);continue;}
        const expert=definition('expert',member,tenant);
        memberSubmissions.push({expert,name:member.name,sourceId:member.id});
        data.members.push(expert.id);
        continue;
      }
      const ref=publishedExpertRef(id);
      if(ref){data.members.push(ref.id);continue;}
      const expert=definition('expert',member,tenant);
      memberSubmissions.push({expert,name:member.name,sourceId:id});
      data.members.push(expert.id);
    }
    const memberMap=new Map(item.members.map((id,index)=>[id,data.members[index]]));
    data.leadId=memberMap.get(item.leadId)||data.members[0];
    if(data.stageMembers)data.stageMembers=Object.fromEntries(Object.entries(data.stageMembers).map(([stage,ids])=>[stage,ids.map(id=>memberMap.get(id)).filter(Boolean)]));
    delete data.memberRefs;
  }
  bundle.push({kind,data});
  const latestApproved=reviews().findLast(row=>row.kind===kind&&row.sourceId===item.id&&row.tenantId===tenant&&row.status==='approved');
  let publishedVis=publishedAssetVisibility(kind,data.id);
  if(publishedVis?.status==='online'&&latestApproved&&!hasPersonalReviewChanges(kind,item,latestApproved)){
    toast('内容未修改，无需重新提交','warning');return;
  }
  const initialVisibility=publishedVis?normalizeVisibility(publishedVis):undefined;
  assetReviewDialog('提交审核',`${visibilityField(kind,item.id,tenant,{initialVisibility,readOnly:!!publishedVis})}${noteField}`,()=>{
    if(!reviewTenants().some(workspace=>workspace.id===tenant)||item.ownerId&&item.ownerId!==assetOwnerKey()){$('#assetReviewError').textContent='当前账号已无提交权限，请重新登录后重试';return;}
    const currentVisibility=publishedAssetVisibility(kind,data.id);
    if(!!currentVisibility!==!!publishedVis||currentVisibility&&(!sameVisibility(currentVisibility,publishedVis)||currentVisibility.version!==publishedVis.version||currentVisibility.status!==publishedVis.status)){
      publishedVis=currentVisibility;
      const field=$('#platformDialogBody .asset-visibility');
      field.outerHTML=visibilityFieldHtml(normalizeVisibility(currentVisibility),'可见范围',{groupByRelation:true,readOnly:!!currentVisibility});
      bindVisibilityField($('#platformDialogBody'));
      $('#assetReviewError').textContent='云端范围或版本已变化，请重新确认';return;
    }
    const visibility=publishedVis?normalizeVisibility(publishedVis):readVisibility();if(!visibility)return;
    const allowedSpaces=new Set(visibilitySpaces().map(space=>space.id));
    if(!publishedVis&&visibility.scope==='workspace'&&visibility.spaces.some(id=>!allowedSpaces.has(id))){$('#assetReviewError').textContent='所选空间已不可访问，请重新选择';return;}
    const note=readNote();if(!note)return;
    const rows=reviews();if(rows.some(row=>row.kind===kind&&row.sourceId===item.id&&row.tenantId===tenant&&row.status==='pending')){$('#assetReviewError').textContent='该内容已有待审核版本';return;}
    const mergedVisibility=visibility;
    if(kind==='team'){
      const newMemberIds=memberSubmissions.map(m=>m.expert.id);
      const gaps=teamVisibilityGaps(data.members,mergedVisibility,newMemberIds);
      if(gaps.length){$('#assetReviewError').textContent=`以下成员的可见范围未覆盖团队范围，请先在企业资产中调整：${gaps.join('、')}`;return;}
    }
    /* 团队提交时，未发布成员先各自提交审核：
       空间可见自动审核通过，然后团队也自动通过；全员可见成员提交人工审核，暂不提交团队 */
    if(kind==='team'&&memberSubmissions.length){
      const names=memberSubmissions.map(m=>m.name).join('、');
      if(mergedVisibility.scope==='workspace'){
        for(const {expert,sourceId} of memberSubmissions){
          const expertRow={id:'review-'+Date.now()+'-'+expert.id,kind:'expert',sourceId,name:expert.name||expert.id,tenantId:tenant,tenantName,author:cvCurrentUserName(),authorId:getLoginPersonId(),ownerId:assetOwnerKey(),status:'pending',note,visibility:mergedVisibility,bundle:[{kind:'expert',data:expert}],sourceSnapshot:{},at:reviewTime()};
          rows.push(expertRow);
          const error=autoApprove(rows,expertRow);if(error){$('#assetReviewError').textContent=error;return;}
          clearSpaceJoinReviewsForAsset('expert:'+expert.id);  /* 成员不单独生成空间加入申请，只团队生成 */
        }
      }else{
        for(const {expert,sourceId} of memberSubmissions){
          rows.push({id:'review-'+Date.now()+'-'+expert.id,kind:'expert',sourceId,name:expert.name||expert.id,tenantId:tenant,tenantName,author:cvCurrentUserName(),authorId:getLoginPersonId(),ownerId:assetOwnerKey(),status:'pending',note,visibility:mergedVisibility,bundle:[{kind:'expert',data:expert}],sourceSnapshot:{},at:reviewTime()});
        }
        if(!store(rows)){$('#assetReviewError').textContent='保存失败，请重试';return;}
        assetReviewClose();
        document.dispatchEvent(new Event('lingee:cloud-assets-changed'));
        $('#expertModal')?.classList.remove('show');$('#teamModal')?.classList.remove('show');
        toast('<span class="asset-submit-toast"><strong>成员已提交审核</strong><span>'+xesc(names)+' 已提交到 '+xesc(tenantName)+'，待企业管理员审核通过后再提交团队。</span></span>','success');
        return;
      }
    }
    rows.push({id:'review-'+Date.now(),kind,sourceId:item.id,name:item.name,tenantId:tenant,tenantName,author:cvCurrentUserName(),authorId:getLoginPersonId(),ownerId:assetOwnerKey(),status:'pending',note,visibility:mergedVisibility,bundle,sourceSnapshot,at:reviewTime()});
    const auto=mergedVisibility.scope==='workspace';
    if(auto){const error=autoApprove(rows,rows.at(-1));if(error){$('#assetReviewError').textContent=error;return;}}
    else if(!store(rows)){$('#assetReviewError').textContent='保存失败，请重试';return;}
    assetReviewClose();
    document.dispatchEvent(new Event('lingee:cloud-assets-changed'));   /* 卡片上的发布去向随之刷新 */
    $('#expertModal')?.classList.remove('show');$('#teamModal')?.classList.remove('show');
    const isUpdate=!!publishedVis&&auto;
    const memberNote=kind==='team'&&memberSubmissions.length?' 成员 '+memberSubmissions.map(m=>m.name).join('、')+' 已自动提交审核。':'';
    toast(auto?(isUpdate?'<span class="asset-submit-toast"><strong>已发布新版本</strong><span>「'+xesc(item.name)+'」已添加空间自动更新到新版本（运行中任务不受影响），未添加空间收到加入申请。'+memberNote+'</span></span>':'<span class="asset-submit-toast"><strong>已发布为指定空间可见</strong><span>「'+xesc(item.name)+'」已向所选空间发送加入申请，空间管理员在「设置 › 智能体/智能体团队」审核通过后自动加入。'+memberNote+'</span></span>'):'<span class="asset-submit-toast"><strong>提交成功！</strong><span>「'+xesc(item.name)+'」已提交到 '+xesc(tenantName)+'，待企业管理员审核。审核通过前，内容不会出现在"更多"中，个人开发版本仍可继续使用。</span></span>','success');
  },'提交',{style:'submit'});
  bindVisibilityField($('#platformDialogBody'));
  bindNoteCount();
}
function matchingReviews({kind='',statuses=[],tenantId='',keyword=''}={}){
  /* 已驳回只在没有更新的提交时展示；重新提交后，旧驳回只留在历史版本里 */
  const all=reviews();
  return all.filter((row,index)=>row.status!=='rejected'||!all.slice(index+1).some(later=>later.kind===row.kind&&later.sourceId===row.sourceId&&later.tenantId===row.tenantId))
    .filter(row=>(!kind||row.kind===kind)&&(!statuses.length||statuses.includes(row.status))&&(!tenantId||row.tenantId===tenantId)&&(!keyword||`${row.name} ${row.author} ${row.tenantName}`.toLowerCase().includes(keyword)));
}
/* 被驳回的审核单没有生成发布版本，把它们作为一条事件并入对应资产的历史版本 */
const stamp=()=>new Date().toLocaleString('zh-CN',{hour12:false});
const timeOf=value=>{const t=Date.parse(String(value||'').replace(/-/g,'/'));return Number.isNaN(t)?0:t;};
export function rejectedReviewEntries(kind,assetId){
  return reviews().filter(row=>row.status==='rejected'&&row.bundle.some(item=>item.kind===kind&&item.data.id===assetId))
    .map(row=>({rejected:true,version:row.version||'',reason:row.reason||'',reviewer:row.reviewer||'',submitter:row.author||'',submitNote:row.note||'',at:row.rejectedAt||row.at||''}));
}
/* published：已发布版本（带原始下标，导出按下标取）；返回按时间从新到旧的历史行 */
export function mergeVersionHistory(published,rejected,renderPublished){
  const rows=published.map((entry,index)=>({time:timeOf(entry.at),html:renderPublished(entry,index)}))
    .concat(rejected.map(entry=>({time:timeOf(entry.at),html:`<div class="platform-history platform-history--rejected"><strong>${entry.version?'V'+xesc(entry.version):'审核'}</strong><span><b class="platform-history-tag">已驳回</b>${xesc(entry.reason||'未填写原因')}${entry.submitter?`<em>提交人：${xesc(entry.submitter)}${entry.submitNote?' · '+xesc(entry.submitNote):''}</em>`:''}</span><small>${xesc(entry.at)}${entry.reviewer?' · '+xesc(entry.reviewer):''}</small><span></span></div>`})));
  return rows.sort((a,b)=>b.time-a.time).map(row=>row.html).join('');
}
export function countAssetReviews(options){return matchingReviews(options).length;}
export function renderAssetReviewCards(keyword,{kind='',statuses=[],tenantId=''}={}){
  return matchingReviews({kind,statuses,tenantId,keyword}).reverse().map(row=>{
    const data=row.bundle.find(item=>item.kind===row.kind)?.data||{},team=row.kind==='team';
    const face=team?`<span class="platform-faces">${(data.members||[]).slice(0,4).map(id=>`<img src="${xav((row.bundle.find(item=>item.data.id===id)?.data||EX[id])?.k||'lead')}" alt="">`).join('')}</span>`:`<img class="x-av" src="${xav(data.k||'eng')}" alt="">`;
    return `<button type="button" class="app-card x-card platform-card" data-asset-review="${xesc(row.id)}"><div class="card-top">${face}<div class="card-titles"><div class="card-title-row"><span class="card-title">${xesc(row.name)}</span></div><div class="x-sub">${team?(data.members||[]).length+' 个智能体':(data.skills||[]).length+' 个技能'}</div></div><span class="platform-card-version">V${nextReviewVersion(row.kind,data.id)}</span></div><div class="card-desc">${xesc(data.desc||'暂无简介')}</div><div class="card-tags">${(team?data.domains||[]:data.tags||[]).slice(0,3).map(tag=>`<span class="ptag">${xesc(tag)}</span>`).join('')}</div><div class="platform-card-meta"><span class="platform-card-status ${row.status}">${{pending:'待审核',approved:'审核通过',rejected:'已驳回'}[row.status]}</span><time>${xesc(row.at)}</time></div></button>`;
  }).join('');
}
export function openAssetReview(id,onChange){
  const row=reviews().find(item=>item.id===id);if(!canViewPlatformReview(row))return;
  const canApprove=canApprovePlatformReview(row);
  /* 团队和成员一起提交时，团队放在最前面，成员跟在「同时提交的成员」下面；历史版本和导出只对团队提供，放在底部 */
  const ordered=row.bundle.filter(item=>item.kind===row.kind).concat(row.bundle.filter(item=>item.kind!==row.kind));
  const contents=ordered.map((item,index)=>{
    const d=item.data,team=item.kind==='team';
    const resolveMember=id=>{const member=row.bundle.find(entry=>entry.kind==='expert'&&entry.data.id===id);return member?{data:member.data,version:member.version||nextReviewVersion('expert',id)}:reviewVersionHistory('expert',id).at(-1)||(EX[id]?{data:EX[id]}:null);};
    const main=item.kind===row.kind;
    return `${!main&&index===1?'<h3 class="platform-review-members-title">同时提交的成员</h3>':''}<section class="platform-review-definition${main?'':' platform-review-definition--member'}"><div class="platform-detail-headline">${team?'':`<img class="x-av" src="${xav(d.k||'eng')}" alt="">`}<strong>${xesc(d.name)}</strong><span>V${nextReviewVersion(item.kind,d.id)}</span></div><dl class="platform-info-list"><dt>状态</dt><dd>${{pending:'待审核',approved:'审核通过',rejected:'已驳回'}[row.status]}</dd><dt>当前上架</dt><dd>${currentPublishedVersion(item.kind,d.id)?'V'+currentPublishedVersion(item.kind,d.id):'暂无'}</dd><dt>最新版本</dt><dd>V${nextReviewVersion(item.kind,d.id)}</dd><dt>编码</dt><dd>${xesc(d.id)}</dd><dt>简介</dt><dd>${xesc(d.desc||'暂无简介')}</dd><dt>更新说明</dt><dd>${xesc(row.note)}</dd><dt>更新时间</dt><dd>${xesc(row.at)}</dd>${item.kind!==row.kind?'':row.status==='pending'?`<dt>可见范围</dt><dd>${visibilityText(pendingVisibility(row))}${canApprove?' <button type="button" class="platform-link" data-review-visibility>修改</button>':''}</dd>`:approvedVisibility(row)?`<dt>可见范围</dt><dd>${visibilityText(approvedVisibility(row))}</dd>`:''}${team?platformTeamFields(d,resolveMember):`<dt>技能数</dt><dd>${(d.skills||[]).length}</dd>`}</dl>${team?platformTeamMembers(d,resolveMember):platformExpertSkills(d)}${main?`<div class="platform-dialog-links"><button type="button" class="platform-link" data-review-history="${xesc(d.id)}">查看历史版本</button> <button type="button" class="platform-link" data-review-export="${xesc(d.id)}">导出 ZIP</button></div>`:''}</section>`;
  }).join('');
  assetReviewDialog((row.kind==='team'?'智能体团队':'智能体')+'详情',`${contents}${row.reason?`<p>驳回原因：${xesc(row.reason)}</p>`:''}${row.status==='pending'&&canApprove?'<label class="platform-import-note-label" id="assetRejectFields" hidden>驳回原因<textarea id="assetRejectReason" rows="2" maxlength="500" placeholder="请填写驳回原因"></textarea></label><div class="platform-dialog-error" id="assetReviewError"></div>':''}`,row.status==='pending'&&canApprove?()=>{
    if(!canApprovePlatformReview(row))return;
    const rows=reviews(),request=rows.find(item=>item.id===id);if(!request||request.status!=='pending')return;
    if(!$('#assetRejectFields').hidden){
      const reason=$('#assetRejectReason').value.trim();
      if(!reason){$('#assetReviewError').textContent='请填写驳回原因';$('#assetRejectReason').focus();return;}
      request.status='rejected';request.reason=reason;request.reviewer=cvCurrentUserName();request.rejectedAt=stamp();
      const target=reviewedAsset(request);if(target)request.version=nextReviewVersion(request.kind,target.id);
      if(!store(rows)){$('#assetReviewError').textContent='保存失败，请重试';return;}
      assetReviewClose();onChange();return;
    }
    const visibility=pendingVisibility(request),team=request.bundle.find(item=>item.kind==='team');
    const gaps=team?teamVisibilityGaps(team.data.members,visibility,request.bundle.filter(item=>item.kind==='expert'&&!publishedAssetVisibility('expert',item.data.id)).map(item=>item.data.id)):reviewedExpertVisibilityGaps(request.bundle[0]?.data.id,visibility);
    if(gaps.length){$('#assetReviewError').textContent=team?`以下成员的可见范围未覆盖团队范围，请先调整：${gaps.join('、')}`:`以下团队引用了它且范围未被覆盖：${gaps.join('、')}`;return;}
    request.status='approved';request.reviewer=cvCurrentUserName();request.approvedVisibility=visibility;
    const target=reviewedAsset(request);if(target)request.version=nextReviewVersion(request.kind,target.id);
    const error=publishReviewedBundle(request.bundle,request.note,{name:REVIEW_KEY,value:rows},visibility,{publisher:publisherOf(request)});
    if(error){$('#assetReviewError').textContent=error;return;}assetReviewClose();onChange();
  }:null,row.status==='pending'&&canApprove?'审核通过':'关闭');
  $('#platformDialog').querySelectorAll('[data-review-export]').forEach(button=>button.addEventListener('click',()=>{
    if(!canViewPlatformReview(row))return;
    const item=row.bundle.find(entry=>entry.data.id===button.dataset.reviewExport);if(!item)return;
    exportReviewSnapshot(item.kind,item.data,nextReviewVersion(item.kind,item.data.id),row.note);
  }));
  $('#platformDialog').querySelectorAll('[data-review-history]').forEach(button=>button.addEventListener('click',()=>{
    if(!canViewPlatformReview(row))return;
    const item=row.bundle.find(entry=>entry.data.id===button.dataset.reviewHistory);if(!item)return;
    const history=reviewVersionHistory(item.kind,item.data.id).reverse(),rejected=rejectedReviewEntries(item.kind,item.data.id);
    assetReviewDialog(item.data.name+' · 历史版本',history.length||rejected.length?mergeVersionHistory(history,rejected,(entry,index)=>`<div class="platform-history"><strong>V${entry.version}</strong><span>${xesc(entry.note)}</span><small>${xesc(entry.at)}</small><button type="button" class="platform-link" data-review-history-export="${index}">导出</button></div>`):'<p>暂无历史版本，首次审核通过后生成发布记录。</p>',()=>openAssetReview(id,onChange),'返回详情');
    $('#platformDialogBody').querySelectorAll('[data-review-history-export]').forEach(exportButton=>exportButton.addEventListener('click',()=>{
      if(!canViewPlatformReview(row))return;
      const entry=history[Number(exportButton.dataset.reviewHistoryExport)];if(entry)exportReviewSnapshot(item.kind,entry.data,entry.version,entry.note);
    }));
  }));
  if(row.status==='pending'&&canApprove){
    /* 与已上架资产一致：点「修改」打开可见范围设置，保存后回到审核详情 */
    $('#platformDialogBody [data-review-visibility]')?.addEventListener('click',()=>{
      if(!canApprovePlatformReview(row))return;
      assetReviewDialog(`可见范围设置（${row.name}）`,visibilityFieldHtml(pendingVisibility(row),'可见范围',{allSpaces:true}),()=>{
        const value=validateVisibilityField($('#platformDialogBody'));if(!value)return;
        const rows=reviews(),request=rows.find(item=>item.id===id);if(!request||request.status!=='pending'||!canApprovePlatformReview(request))return;
        request.reviewVisibility=value;
        if(!store(rows)){$('#platformDialogBody [data-visibility-error]').textContent='保存失败，请重试';return;}
        openAssetReview(id,onChange);
      },'保存');
      bindVisibilityField($('#platformDialogBody'));
    });
    const button=document.createElement('button');button.type='button';button.className='platform-btn';button.id='assetRejectButton';button.textContent='驳回';
    $('#platformDialogConfirm').before(button);
    button.addEventListener('click',()=>{
      if(!canApprovePlatformReview(row))return;
      const fields=$('#assetRejectFields');fields.hidden=!fields.hidden;
      button.textContent=fields.hidden?'驳回':'取消驳回';
      $('#platformDialogConfirm').textContent=fields.hidden?'审核通过':'确认驳回';
      $('#assetReviewError').textContent='';
      if(!fields.hidden)$('#assetRejectReason').focus();
    });
  }
}
