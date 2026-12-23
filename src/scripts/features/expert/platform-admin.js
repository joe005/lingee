import { assetReferences, assetDeleteReferences, removeAssetSpaceReferences, nextAssetIdentity } from './asset-deletion.js';
import { CAPABILITY_KEY, capabilityOptions, capabilityCanInstall, capabilityScopePlan, withCapabilityReadSnapshot } from '../collab/capability-config.js';
import { tkGetTasks } from '../tasks-v2/data.js';
import { localAssetStorageKey, readLocalAssetInstalls, writeLocalAssetInstalls, requiredLocalPackages, localAssetInstallError, isLocalAssetInstalled } from './local-install-state.js';
import { setCapabilityCatalog, setPersonalAssets, setCapabilityLocalChecker } from '../collab/capability-config.js';
import { platformExpertSkills } from './platform-skill-details.js';
import { platformTeamFields, platformTeamMembers } from './platform-team-details.js';
import { REVIEW_KEY, countAssetReviews, renderAssetReviewCards, openAssetReview, rejectedReviewEntries, mergeVersionHistory } from './asset-review.js';
import { CV_PROJECTS, CV_WORKSPACES, cvWorkspace, cvWorkspaceName, cvCanAccessWorkspace, cvCurrentUserName } from '../collab/data.js';
import { $, $$ } from '../../core/dom.js';
import { toast } from '../../core/toast.js';
import { requestDeleteConfirmation } from '../../core/delete-confirm.js';
import { renderExpertChips } from './chips.js';
import upgradeIcon from '../../../assets/figma/expert-assets/upgrade.svg';
import { showView } from '../../core/view.js';
import { getPlatformIdentity, getLoginAccount, getLoginPeople, LOGIN_KEY } from '../login.js';
import { AV_KEYS, EX, EXPERTS, MY_EXPERTS, PRESET_TEAMS, setBuiltinExperts, xav, xesc } from './data.js';
import { TEAMS, activePick, clearPick, setBuiltinTeams } from './store.js';
import { cvRenderExperts } from '../collab/experts.js';
import { renderExpertGrid } from './library.js';
import { bumpVersion, compareVersions, normalizeVersion } from './versioning.js';
import { setCloudAssetProviders } from '../collab/expert-market.js';
import { normalizeVisibility, visibilityLabel, visibilityDetailLabel, visibilityTooltip, visibilityFieldHtml, bindVisibilityField, validateVisibilityField, visibilityError, visibilityCovers, sameVisibility, visibilityVisibleInSpace, visibilitySpaceName, spaceKeyOf } from './visibility.js';
import { enqueueSpaceJoinReviews, syncSpaceJoinReviewsForAsset, clearSpaceJoinReviewsForAsset, readSpaceJoinReviews, SPACE_JOIN_REVIEW_KEY } from './space-join-review.js';
import { visibleSpaceItems } from '../collab/space-switch.js';

/* 同一浏览器内模拟平台发布和客户端安装；ZIP 本体不会写入 localStorage。 */
const META_KEY='lingee.platform.meta.v1';
const VERSION_KEY='lingee.platform.versions.v1';
const INSTALL_KEY='lingee.platform.installed.v1';
const clone=value=>JSON.parse(JSON.stringify(value));
const key=(kind,id)=>kind+':'+id;
const now=()=>new Date().toLocaleString('zh-CN',{hour12:false});
function read(name,fallback){if(name===INSTALL_KEY)return readLocalAssetInstalls();try{const value=JSON.parse(localStorage.getItem(name));return value&&typeof value==='object'?value:clone(fallback);}catch(_){return clone(fallback);}}
function write(name,value){if(name===INSTALL_KEY)return writeLocalAssetInstalls(value);try{localStorage.setItem(name,JSON.stringify(value));return true;}catch(_){return false;}}
const originals={expert:EXPERTS.filter(e=>!e.mine).map(clone),team:PRESET_TEAMS.map(clone)};
const retiredSeedKeys=new Set(['expert:frontend-engineer','expert:ux-designer','expert:cosmic-form','expert:cosmic-workflow','expert:cosmic-report','expert:cosmic-plugin','expert:cosmic-api','expert:cloud-delivery-advisor','expert:cosmic-software-engineer','expert:cosmic-code-reviewer','expert:agent-development-expert','team:kingdee-saas-implementation','team:kingdee-secondary-dev']);
const retiredDemoTeams=new Set(['team:cloud-delivery-team','team:tenant-ws-build-build-delivery-team']);
function retiredSeed(item){
  if(!item)return false;
  if(item.editor==='租户示例数据')return true; /* 租户示例数据已取消，旧存档里的一并下线 */
  const id=key(item.kind,item.id);
  /* 代码里已不存在的原厂种子（智能体、团队）视为下线，避免旧的本地存档残留在列表里；云端样例每次由代码补种，不在此列。 */
  if(item.editor==='平台初始数据'&&['expert','team'].includes(item.kind)&&!originals[item.kind].some(o=>o.id===item.id))return true;
  return (item.editor==='平台初始数据'&&retiredSeedKeys.has(id))
    ||(retiredDemoTeams.has(id)&&['平台初始数据','租户示例数据'].includes(item.editor));
}
const SEED_DEMO_UPDATES=[
  ['expert','software-product-manager','演示更新：补充需求优先级排序与验收场景模板。','需求优先级'],
  ['expert','software-architect','演示更新：增加接口兼容性检查与故障恢复方案。','兼容性检查'],
  ['expert','general-app-product-expert','演示更新：增加用户旅程梳理与边界场景验收。','用户旅程'],
  ['expert','cosmic-product-manager','演示更新：补充需求边界与验收条件梳理。','验收条件'],
  ['expert','general-app-development-expert','演示更新：增强问题定位与回归验证。','问题定位'],
  ['team','cosmic-app-dev','演示更新：需求智能体升级，并优化交付分工。','交付分工'],
  ['team','general-app-dev','演示更新：开发智能体升级，并强化质量收口。','质量收口']
];
function seedDemoData(kind,base,note,extraTag){
  const data=clone(base);
  data.desc=`${data.desc.replace(/[。.]$/,'')}；${note.replace(/^演示更新：/,'').replace(/。$/,'')}。`;
  const field=kind==='team'?'domains':'tags';
  data[field]=[...new Set([...(data[field]||[]),extraTag])];
  return data;
}
let meta={},versions={},installed={},tab='expert',statusTab='all',dialogConfirm=null,cloudDetailTarget=null;
function seed(){
  meta=read(META_KEY,{});versions=read(VERSION_KEY,{});installed=read(INSTALL_KEY,{});
  let changed=false;
  /* Legacy v1/v2 were sequence numbers. Preserve their order as 1.0.0/1.1.0. */
  for(const [id,item] of Object.entries(meta)){
    for(const field of ['activeVersion','pendingVersion']){
      const next=normalizeVersion(item[field]);
      if(item[field]!==next){item[field]=next;changed=true;}
    }
    if(installed[id]){const next=normalizeVersion(installed[id]);if(installed[id]!==next){installed[id]=next;changed=true;}}
  }
  for(const history of Object.values(versions))for(const row of history){
    const next=normalizeVersion(row.version);
    if(row.version!==next){row.version=next;changed=true;}
    if(row.data?.memberRefs){
      if(!Array.isArray(row.data.members))row.data.members=row.data.memberRefs.map(ref=>ref.id);
      delete row.data.memberRefs;changed=true;
    }
  }
  for(const kind of ['expert','team'])for(const item of originals[kind]){
    const id=key(kind,item.id);
    const snapshot=clone(item);
    if(meta[id]){
      /* 未被人工改动的原厂种子（含演示版本）跟随代码里的标品定义刷新快照。 */
      const history=versions[id]||[];
      if(meta[id].editor==='平台初始数据'&&history.length&&history.every(row=>['Lingee','Lingee 演示'].includes(row.author))){
        const demo=SEED_DEMO_UPDATES.find(([k,i])=>k===kind&&i===item.id);
        for(const row of history){
          const data=row.author==='Lingee'?snapshot:demo?seedDemoData(kind,snapshot,demo[2],demo[3]):null;
          if(!data)continue;
          if(row.author==='Lingee 演示'&&row.note!==demo[2]){row.note=demo[2];changed=true;}
          if(JSON.stringify(row.data)!==JSON.stringify(data)){row.data=clone(data);changed=true;}
        }
      }
      continue;
    }
    meta[id]={kind,id:item.id,status:'online',activeVersion:'1.0.0',pendingVersion:'',modified:now(),editor:'平台初始数据'};
    versions[id]=[{version:'1.0.0',data:snapshot,note:'初始标品定义',at:now(),author:'Lingee'}];
    installed[id]='1.0.0';changed=true;
  }
  /* 已安装的 1.0.0 保持不变；尚未改动的原厂种子发布 1.1.0 演示版本。 */
  for(const [kind,id,note,extraTag] of SEED_DEMO_UPDATES){
    const itemKey=key(kind,id),item=meta[itemKey],history=versions[itemKey];
    if(item?.editor!=='平台初始数据'||item.status!=='online'||item.activeVersion!=='1.0.0'||item.pendingVersion||history?.length!==1||history[0].version!=='1.0.0')continue;
    const data=seedDemoData(kind,history[0].data,note,extraTag);
    history.push({version:'1.1.0',data,note,at:now(),author:'Lingee 演示'});
    item.activeVersion='1.1.0';item.modified=now();changed=true;
  }
  for(const expert of originals.expert){
    const itemKey=key('expert',expert.id),history=versions[itemKey];
    if(meta[itemKey]?.editor!=='平台初始数据'||!history?.every(row=>['Lingee','Lingee 演示'].includes(row.author)))continue;
    for(const row of history)if(!row.data.skills?.length&&expert.skills?.length){row.data.skills=clone(expert.skills);changed=true;}
  }
  for(const [id,item] of Object.entries(meta)){
    if(!item.activeVersion&&(item.status==='online'||item.status==='offline')){item.activeVersion=latest(id)?.version||'';changed=true;}
  }
  if(changed){write(META_KEY,meta);write(VERSION_KEY,versions);write(INSTALL_KEY,installed);}
}
function persist(extra=[]){
  const entries=[[META_KEY,meta],[VERSION_KEY,versions],...extra.map(entry=>[entry.name,entry.value])],before=[];
  try{for(const [name,value] of entries){before.push([name,localStorage.getItem(name)]);localStorage.setItem(name,JSON.stringify(value));}return true;}
  catch(_){for(const [name,value] of before)try{if(value===null)localStorage.removeItem(name);else localStorage.setItem(name,value);}catch(__){}return false;}
}
function latest(id){const rows=versions[id]||[];return rows[rows.length-1]||null;}
function version(id,n){return (versions[id]||[]).find(row=>row.version===normalizeVersion(n))||null;}
function active(id){return version(id,meta[id]?.activeVersion);}
function visibleStatus(item){return item.pendingVersion?(item.reviewSubmitted?'review':'draft'):item.status;}
function label(id){return latest(id)?.data?.name||meta[id]?.id||'未命名';}
function identity(){try{return localStorage.getItem(LOGIN_KEY)?getPlatformIdentity():null;}catch(_){return null;}}
export function isFactoryAdmin(){return identity()?.role==='factory'&&platformMode()==='factory';}
function platformExpertName(){return '智能体';}
function platformMode(){return $('#view-platform').dataset.platformMode||identity()?.role||'tenant';}
function previewTenantId(){const user=identity();return user?.role==='tenant'?user.tenantId:'ws-build';}
function inScope(item){return !!item&&item.status!=='deleted'&&!retiredSeed(item)&&(platformMode()==='factory'?!item.tenantId:item.tenantId===previewTenantId());}
export function canApprovePlatformReview(row){return !!localStorage.getItem(LOGIN_KEY)&&!!row&&(isFactoryAdmin()||platformMode()==='tenant'&&row.tenantId===previewTenantId());}
function liveAssetKey(kind,id){return key(kind,nextAssetIdentity(kind,id,meta).id);}
export function nextReviewVersion(kind,id){return bumpVersion(latest(liveAssetKey(kind,id))?.version);}
export function currentPublishedVersion(kind,id){return meta[liveAssetKey(kind,id)]?.activeVersion||'';}
export function canViewPlatformReview(row){return !!localStorage.getItem(LOGIN_KEY)&&!!row&&(platformMode()==='factory'||row.tenantId===previewTenantId());}
function canEdit(){return !!localStorage.getItem(LOGIN_KEY)&&(platformMode()==='tenant'||identity()?.role===platformMode());}
/* 原型企业资产管理面向全员开放；真实产品再接角色权限，仍限定当前企业范围。 */
function canImport(){return !!localStorage.getItem(LOGIN_KEY)&&(platformMode()==='tenant'||canEdit());}
function importIdentity(){return platformMode()==='tenant'?{role:'tenant',tenantId:previewTenantId()}:identity();}
function canManage(item){return canEdit()&&inScope(item);}
function currentTenant(){return identity()?.tenantId||cvWorkspace||'';}
function availableToClient(item){return !retiredSeed(item)&&(!item.tenantId||item.tenantId===currentTenant()||!cvWorkspace&&cvCanAccessWorkspace(item.tenantId,cvCurrentUserName()));}
function refreshAccess(){
  const user=identity(),mode=platformMode(),signedIn=!!localStorage.getItem(LOGIN_KEY),editable=canEdit();
  $('#platformDenied').classList.toggle('hidden',signedIn);$('#platformBody').classList.toggle('hidden',!signedIn);
  $('#view-platform h1').textContent='智能体管理';
  $('[data-platform-tab="expert"]').firstChild.textContent=platformExpertName()+' ';
  $('#platformDeniedTitle').textContent=mode==='factory'?'当前账号没有原厂管理权限':'当前账号没有租户管理权限';
  $('#platformDeniedHint').textContent=mode==='factory'?'请使用金蝶原厂管理员账号。':'请使用租户管理员账号。';
  if(!signedIn){$('#platformList').innerHTML='';return;}
  $('#platformImport').classList.toggle('hidden',!canImport());
  renderCards();
}
/* 可见范围（企业自建内容）见 visibility.js：全员可见经租户管理员审核后全员可在「更多」中安装；
   指定空间可见提交后自动审核通过并上架，仅对指定空间可见，并向尚未添加的指定空间发送加入审核，
   由空间管理员在「设置 › 智能体/智能体团队 › 待审核」审核通过后自动添加到当前空间。 */
const visibilityOf=item=>normalizeVisibility({scope:item?.scope,spaces:item?.spaces});
function spaceAssetVersion(spaceKey,assetKey){
  if(!spaceKey||!assetKey)return '';
  try{
    const caps=JSON.parse(localStorage.getItem(CAPABILITY_KEY)||'{}');
    const sep=spaceKey.indexOf(':');
    const projectId=sep>=0?spaceKey.slice(0,sep):spaceKey;
    const wsId=sep>=0?spaceKey.slice(sep+1):'';
    const record=caps[JSON.stringify([projectId,wsId])];
    const hit=Array.isArray(record?.entries)?record.entries.find(entry=>entry.key===assetKey):null;
    return hit?(hit.version||'1.0.0'):'';
  }catch(_){return '';}
}
/* 新版本发布后，已添加该资产的空间自动覆盖更新固定版本（含成员快照），不生成待审项；
   本机已安装内容是否同步由云端「强制更新」开关决定，运行中任务沿用启动快照 */
function autoUpgradeRecruitedAssets(versionMap){
  if(!(versionMap instanceof Map)||!versionMap.size)return;
  try{
    const caps=JSON.parse(localStorage.getItem(CAPABILITY_KEY)||'{}');
    let changed=false;
    for(const record of Object.values(caps)){
      if(!Array.isArray(record?.entries))continue;
      for(const entry of record.entries){
        const next=versionMap.get(entry.key);
        if(!next||entry.version===next)continue;
        entry.version=next;
        if(Array.isArray(entry.experts))for(const expert of entry.experts)expert.version=versionMap.get(key('expert',expert.id))||expert.version;
        changed=true;
      }
    }
    if(changed){
      localStorage.setItem(CAPABILITY_KEY,JSON.stringify(caps));
      document.dispatchEvent(new Event('lingee:capabilities-changed'));
    }
  }catch(_){}
}
export function publishedAssetVisibility(kind,assetId){
  meta=read(META_KEY,meta);versions=read(VERSION_KEY,versions);
  const itemKey=liveAssetKey(kind,assetId),item=meta[itemKey];
  if(!item||!['online','offline'].includes(item.status)||!item.activeVersion)return null;
  return {...visibilityOf(item),key:itemKey,version:item.activeVersion,status:item.status};
}
/* 全员可见的团队只能引用全员可见的成员；指定空间团队引用的成员须覆盖团队所选空间 */
export function teamVisibilityGaps(memberIds,visibility,pendingIds=[]){
  return (memberIds||[]).filter(memberId=>!pendingIds.includes(memberId)).map(memberId=>key('expert',memberId)).filter(expertId=>meta[expertId]&&!visibilityCovers(visibilityOf(meta[expertId]),visibility)).map(label);
}
/* 成员缩小可见范围时，引用它且不再被覆盖的已上架团队名称 */
export function reviewedExpertVisibilityGaps(expertDataId,visibility){return meta[key('expert',expertDataId)]?expertVisibilityGaps(key('expert',expertDataId),visibility):[];}
function expertVisibilityGaps(expertId,visibility){
  const memberId=meta[expertId]?.id;
  return Object.entries(meta).filter(([teamId,t])=>!retiredSeed(t)&&t.kind==='team'&&t.status==='online'&&active(teamId)?.data?.members?.includes(memberId)&&!visibilityCovers(visibility,visibilityOf(t))).map(([teamId])=>label(teamId));
}
/* 智能体管理中的内容都按企业自建管理可见范围（2026-11-25）：平台初始数据也显示并可修改，默认全员可见；
   企业管理员新增指定空间直接加入，移除范围同时移除空间关系；转全员可见保留已有空间关系 */
const canEditVisibility=m=>!!m?.activeVersion&&!retiredSeed(m)&&canManage(m);
function editVisibility(id){
  const m=meta[id];if(!canEditVisibility(m))return;
  assetReviewDialog(`可见范围设置（${label(id)}）`,visibilityFieldHtml(visibilityOf(m),'可见范围',{allSpaces:true}),async()=>{
    const body=$('#platformDialogBody'),value=validateVisibilityField(body);if(!value)return;
    try{
      refreshPlatformAssets();
      const current=meta[id];if(!canEditVisibility(current))return visibilityError(body,'当前资产状态或权限已变化，请重新打开');
      if(!sameVisibility(current,m)||current.activeVersion!==m.activeVersion)return visibilityError(body,'云端范围或版本已变化，请重新打开后确认');
      const gaps=current.kind==='team'?teamVisibilityGaps(active(id)?.data?.members,value):expertVisibilityGaps(id,value);
      if(gaps.length)return visibilityError(body,current.kind==='team'?`以下成员的可见范围未覆盖所选范围，请先调整：${gaps.join('、')}`:`以下团队引用了它且范围未被覆盖：${gaps.join('、')}，请先调整团队`);
      if(sameVisibility(value,visibilityOf(current))){assetReviewClose();return;}
      const beforeCaps=readSpaceCapabilities();
      const catalog=cloudCatalog(current.tenantId).map(row=>row.key===id?{...row,...value}:row);
      const plan=capabilityScopePlan(beforeCaps,id,visibilityOf(current),value,catalog);
      const pending=JSON.parse(localStorage.getItem(SPACE_JOIN_REVIEW_KEY)||'[]');
      if(!Array.isArray(pending))throw new Error('空间审核记录读取失败');
      const added=new Set(value.scope==='workspace'?value.spaces.filter(space=>current.scope!=='workspace'||!(current.spaces||[]).includes(space)):[]);
      const nextPending=pending.filter(row=>!(row.assetKey===id&&row.status==='pending'&&(value.scope!=='workspace'||!value.spaces.includes(row.spaceKey)||added.has(row.spaceKey)&&row.action==='join')));
      if(plan.removedSpaces.length){
        const names=plan.removedSpaces.map(visibilitySpaceName).join('、');
        const confirmed=await requestDeleteConfirmation(`将从以下空间移除「${label(id)}」：${names}。对应添加关系、默认执行方及待审申请将清理；本机已安装内容和运行中任务不受影响。`,{title:'移除空间范围',confirmLabel:'确认移除'});
        if(!confirmed)return;
        refreshPlatformAssets();
        if(!canEditVisibility(meta[id])||JSON.stringify(meta[id])!==JSON.stringify(current)||JSON.stringify(readSpaceCapabilities())!==JSON.stringify(beforeCaps)||JSON.stringify(JSON.parse(localStorage.getItem(SPACE_JOIN_REVIEW_KEY)||'[]'))!==JSON.stringify(pending))return visibilityError(body,'范围、空间配置或待审记录已变化，请重新打开后确认');
      }
      const old=clone(meta[id]);meta[id]={...old,scope:value.scope,spaces:value.scope==='workspace'?value.spaces:[],modified:now()};
      if(!persist([{name:CAPABILITY_KEY,value:plan.capabilities},{name:SPACE_JOIN_REVIEW_KEY,value:nextPending}])){meta[id]=old;return visibilityError(body,'保存失败，范围和空间配置均保持不变，请重试');}
      assetReviewClose();renderCards();
      document.dispatchEvent(new Event('lingee:capabilities-changed'));
      document.dispatchEvent(new Event('lingee:space-join-reviews-changed'));
      toast('可见范围已保存','success');
    }catch(error){visibilityError(body,error.message||'读取空间配置失败，请刷新后重试');}
  },'保存');
  bindVisibilityField($('#platformDialogBody'));
}
export function assetReviewDialog(title,body,onConfirm,confirmText='确认',options={}){
  cloudDetailTarget=null;
  $('#assetRejectButton')?.remove();$('#platformDialog .platform-dialog-actions > .platform-dialog-links')?.remove();
  $('#platformDialog').dataset.assetDialog=options.style||'';
  $('#platformDialogTitle').textContent=title;$('#platformDialogBody').innerHTML=body;
  $('#platformDialogConfirm').textContent=confirmText;$('#platformDialogConfirm').disabled=false;
  $('#platformDialogCancel').classList.toggle('hidden',!onConfirm);
  /* 详情里的「查看历史版本 / 导出 ZIP」等链接放到底部操作栏左侧 */
  const links=$('#platformDialogBody > .platform-dialog-links, #platformDialogBody > section > .platform-dialog-links');
  if(links)$('#platformDialog .platform-dialog-actions').prepend(links);
  dialogConfirm=onConfirm;$('#platformDialog').classList.remove('hidden');
  (onConfirm?$('#platformDialogCancel'):$('#platformDialogConfirm')).focus({preventScroll:true});
  $('#platformDialogBody').scrollTop=0;
  $('#platformDialog .platform-dialog').scrollTop=0;
}
export function assetReviewClose(){cloudDetailTarget=null;$('#platformDialog').classList.add('hidden');dialogConfirm=null;}
function renderCards(){
  scheduleAutoUpdate();
  decorateClient();
  document.dispatchEvent(new CustomEvent('lingee:cloud-assets-changed'));
  const kw=$('#platformSearch').value.trim().toLowerCase();
  const tenantId=platformMode()==='tenant'?previewTenantId():'';
  const assets=Object.entries(meta).filter(([id,item])=>inScope(item)&&!!latest(id));
  const reviewCount=(kind,statuses)=>countAssetReviews({kind,statuses,tenantId});
  for(const kind of ['expert','team']){
    const count=assets.filter(([,item])=>item.kind===kind).length+reviewCount(kind,['pending','rejected']);
    $(`[data-platform-type-count="${kind}"]`).textContent=`(${count})`;
  }
  const selected=assets.filter(([,item])=>item.kind===tab);
  const counts={
    all:selected.length+reviewCount(tab,['pending','rejected']),
    draft:selected.filter(([,item])=>visibleStatus(item)==='draft').length+reviewCount(tab,['rejected']),
    review:selected.filter(([,item])=>visibleStatus(item)==='review').length+reviewCount(tab,['pending']),
    online:selected.filter(([,item])=>visibleStatus(item)==='online').length,
    offline:selected.filter(([,item])=>visibleStatus(item)==='offline').length
  };
  for(const [status,count] of Object.entries(counts))$(`[data-platform-count="${status}"]`).textContent=count;
  $('[data-platform-count="review"]').classList.toggle('platform-status-count--alert',counts.review>0);
  $('#platformImport').classList.toggle('hidden',!canImport());
  $('#platformImport').textContent='导入';
  $$('.platform-tabs button').forEach(button=>{const on=button.dataset.platformTab===tab;button.classList.toggle('on',on);button.setAttribute('aria-pressed',String(on));});
  $$('.platform-status-tabs button').forEach(button=>{const on=button.dataset.platformStatus===statusTab;button.classList.toggle('on',on);button.setAttribute('aria-pressed',String(on));});
  const rows=Object.entries(meta).filter(([id,m])=>inScope(m)&&m.kind===tab&&latest(id)&&(statusTab==='all'||visibleStatus(m)===statusTab)&&(!kw||`${label(id)} ${m.id}`.toLowerCase().includes(kw))).sort((a,b)=>String(b[1].modified).localeCompare(String(a[1].modified)));
  const cards=rows.map(([id,m])=>{
    const row=latest(id),d=row.data,team=m.kind==='team';
    const face=team?`<span class="platform-faces">${(d.members||[]).slice(0,4).map(memberId=>{const expert=latest(key('expert',memberId))?.data;return expert?`<img src="${xav(expert.k)}" alt="">`:'';}).join('')}</span>`:`<img class="x-av" src="${xav(d.k)}" alt="">`;
    const source=xesc(m.tenantId?cvWorkspaceName(m.tenantId):'原厂'),tags=(team?d.domains:d.tags)||[],updated=String(row.at||'').replace(/:\d{2}$/,'');
    const status=visibleStatus(m);
    const vis=visibilityOf(m),visTip=visibilityTooltip(vis);
    return `<button type="button" class="app-card x-card platform-card" data-platform-card="${xesc(id)}"><div class="card-top">${face}<div class="card-titles"><div class="card-title-row"><span class="card-title">${xesc(d.name)}</span></div><div class="x-sub">${team?(d.members||[]).length+' 个智能体':(d.skills||[]).length+' 个技能'}</div></div><span class="platform-card-version">V${row.version}${m.pendingVersion&&m.reviewSubmitted?' 待审核':''}</span></div><div class="card-desc">${xesc(d.desc||'暂无简介')}</div><div class="card-tags">${tags.slice(0,3).map(value=>`<span class="ptag">${xesc(value)}</span>`).join('')}</div><div class="platform-card-meta"><span class="platform-card-status ${status}">${status==='draft'?'草稿':status==='review'?'待审核':status==='offline'?'已下架':'已上架'}</span>${m.activeVersion?`<span class="platform-card-scope"${visTip?` title="${xesc(visTip)}"`:''}>${xesc(visibilityLabel(vis))}</span>`:''}<time title="${xesc(row.at)}">${xesc(updated)}</time></div></button>`;
  }).join('');
  const reviewStatuses=statusTab==='all'?['pending','rejected']:statusTab==='review'?['pending']:statusTab==='draft'?['rejected']:[];
  const reviewCards=reviewStatuses.length?renderAssetReviewCards(kw,{kind:tab,statuses:reviewStatuses,tenantId}):'';
  $('#platformList').innerHTML=cards+reviewCards||`<div class="platform-empty">暂无符合条件的${tab==='team'?'智能体团队':platformExpertName()}。</div>`;
}
function showCard(id){
  const m=meta[id],row=latest(id);if(!inScope(m)||!row)return;
  const d=row.data,team=m.kind==='team';
  const resolveMember=memberId=>latest(key('expert',memberId)) || (EX[memberId]?{data:EX[memberId]}:null);
  const status=visibleStatus(m);
  const canSubmit=canManage(m)&&!!m.pendingVersion;
  const manageActions=canManage(m)&&!m.pendingVersion&&m.activeVersion?`<button type="button" class="platform-link" data-platform-toggle="${xesc(id)}">${m.status==='offline'?'重新上架':'下架'}</button>`:'';
  const showVis=m.activeVersion||(m.reviewSubmitted&&m.draftVisibility);
  const visValue=m.activeVersion?visibilityOf(m):normalizeVisibility(m.draftVisibility||visibilityOf(m));
  assetReviewDialog(`${team?'智能体团队':platformExpertName()}详情`,`<div class="platform-detail-headline"><strong>${xesc(d.name)}</strong><span>V${row.version}</span></div><dl class="platform-info-list"><dt>状态</dt><dd>${status==='draft'?'草稿':status==='review'?'待审核':status==='offline'?'已下架':'已上架'}</dd><dt>当前上架</dt><dd>${m.activeVersion?'V'+xesc(m.activeVersion):'暂无'}</dd>${showVis?`<dt>可见范围</dt><dd><span>${xesc(visibilityDetailLabel(visValue))}</span>${canEditVisibility(m)?` <button type="button" class="platform-link" data-platform-visibility="${xesc(id)}">修改</button>`:''}</dd>`:''}<dt>最新版本</dt><dd>V${xesc(row.version)}</dd><dt>编码</dt><dd>${xesc(d.code||d.id)}</dd><dt>简介</dt><dd>${xesc(d.desc||'暂无')}</dd><dt>更新说明</dt><dd>${xesc(row.note)}</dd><dt>更新时间</dt><dd>${xesc(row.at)}</dd>${team?platformTeamFields(d,resolveMember):`<dt>技能数</dt><dd>${(d.skills||[]).length}</dd>`}</dl>${team?platformTeamMembers(d,resolveMember):platformExpertSkills(d)}<div class="platform-dialog-links"><button type="button" class="platform-link" data-platform-history="${xesc(id)}">查看历史版本</button> <button type="button" class="platform-link" data-platform-export="${xesc(id)}" data-platform-version="${row.version}">导出 ZIP</button> ${manageActions}${canDeleteEnterpriseAsset(m)?`<button type="button" class="platform-link platform-delete" data-platform-delete="${xesc(id)}">删除</button>`:''}</div>`,canSubmit?()=>publishPending(id):null,canSubmit?(m.reviewSubmitted?'审核通过':'提交审核'):'关闭');
}
/* 空间待审详情读云端当前上架配置，与本机是否安装、是否仍为旧版本无关。 */
function openCloudAssetDetail(kind,assetId){
  meta=read(META_KEY,meta);versions=read(VERSION_KEY,versions);
  const id=liveAssetKey(kind,assetId),m=meta[id],row=active(id);
  if(!m||m.status!=='online'||!row||!availableToClient(m))return;
  const d=row.data,team=kind==='team';
  const resolveMember=memberId=>active(key('expert',memberId));
  assetReviewDialog(team?'智能体团队详情':'智能体详情',`<div class="platform-detail-headline"><strong>${xesc(d.name)}</strong><span>V${xesc(row.version)}</span></div><dl class="platform-info-list"><dt>编码</dt><dd>${xesc(d.code||d.id)}</dd><dt>简介</dt><dd>${xesc(d.desc||'暂无简介')}</dd><dt>可见范围</dt><dd>${xesc(visibilityDetailLabel(visibilityOf(m)))}</dd><dt>更新说明</dt><dd>${xesc(row.note||'暂无')}</dd>${team?platformTeamFields(d,resolveMember):`<dt>技能数</dt><dd>${(d.skills||[]).length}</dd>`}</dl>${team?platformTeamMembers(d,resolveMember):platformExpertSkills(d)}`,null,'关闭');
  cloudDetailTarget={kind,id:assetId};
}
function chooseDraftAvatar(id){
  const m=meta[id],row=version(id,m?.pendingVersion);
  if(!m||m.kind!=='expert'||!canManage(m)||m.reviewSubmitted||!row)return;
  let selected=AV_KEYS.includes(row.data.k)?row.data.k:'eng';
  assetReviewDialog('选择智能体头像',`<p>使用内置头像库，头像会随版本发布并安装到客户端。</p><div class="x-av-picker">${AV_KEYS.map(k=>`<button type="button" class="x-av-opt${k===selected?' on':''}" data-platform-avatar-key="${k}" aria-label="头像 ${k}" aria-pressed="${k===selected}"><img src="${xav(k)}" alt=""></button>`).join('')}</div>`,()=>{
    if(!canManage(m)||m.reviewSubmitted||version(id,m.pendingVersion)!==row)return;
    selected=$('#platformDialogBody [data-platform-avatar-key].on')?.dataset.platformAvatarKey||selected;
    const previous=row.data.k;row.data.k=selected;
    if(!persist()){row.data.k=previous;toast('头像保存失败，请重试','error');return;}
    renderCards();showCard(id);toast('头像已保存到草稿','success');
  },'保存头像');
}
function versionOperator(row){
  const name=row.operator||row.author||'';
  // 系统种子版本使用固定演示操作人，不随当前登录账号变化。
  if(!row.operator&&['Lingee','Lingee 演示'].includes(row.author))return getLoginPeople().find(person=>person.id==='p22')?.name||'未记录';
  return !name||['平台管理员','租户管理员','原厂管理员'].includes(name)?'未记录':name;
}
function showHistory(id){
  if(!inScope(meta[id]))return;
  const rows=(versions[id]||[]).slice().reverse(),rejected=rejectedReviewEntries(meta[id].kind,meta[id].id);
  assetReviewDialog(`${label(id)} · 历史版本`,mergeVersionHistory(rows,rejected,row=>`<div class="platform-history"><strong>V${row.version}</strong><span>${xesc(row.note)}</span><small><span class="platform-history-operator"${!row.operator&&['Lingee','Lingee 演示'].includes(row.author)?' title="演示操作人"':''}>${xesc(versionOperator(row))}</span>${xesc(row.at)}</small><button type="button" class="platform-link" data-platform-export="${xesc(id)}" data-platform-version="${row.version}">导出</button></div>`),null,'关闭');
}
function crc32(bytes){
  let crc=-1;for(const byte of bytes){crc^=byte;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}return (crc^-1)>>>0;
}
function zipManifest(manifest){
  const name=new TextEncoder().encode('manifest.json'),data=new TextEncoder().encode(JSON.stringify(manifest,null,2));
  const localSize=30+name.length+data.length,centralSize=46+name.length,bytes=new Uint8Array(localSize+centralSize+22),view=new DataView(bytes.buffer),crc=crc32(data);
  view.setUint32(0,0x04034b50,true);view.setUint16(4,20,true);view.setUint16(6,0x0800,true);view.setUint32(14,crc,true);view.setUint32(18,data.length,true);view.setUint32(22,data.length,true);view.setUint16(26,name.length,true);
  bytes.set(name,30);bytes.set(data,30+name.length);
  const c=localSize;view.setUint32(c,0x02014b50,true);view.setUint16(c+4,20,true);view.setUint16(c+6,20,true);view.setUint16(c+8,0x0800,true);view.setUint32(c+16,crc,true);view.setUint32(c+20,data.length,true);view.setUint32(c+24,data.length,true);view.setUint16(c+28,name.length,true);bytes.set(name,c+46);
  const e=c+centralSize;view.setUint32(e,0x06054b50,true);view.setUint16(e+8,1,true);view.setUint16(e+10,1,true);view.setUint32(e+12,centralSize,true);view.setUint32(e+16,localSize,true);
  return new Blob([bytes],{type:'application/zip'});
}
export function reviewVersionHistory(kind,id){
  return clone(versions[key(kind,id)]||[]);
}
export function exportReviewSnapshot(kind,data,number,note){
  const definition=clone(data);delete definition.memberRefs;
  const url=URL.createObjectURL(zipManifest({schemaVersion:1,type:kind,...definition,version:number,updateNote:note})),a=document.createElement('a');
  a.href=url;a.download=`${data.id}-V${number}.zip`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function exportVersion(id,number){
  const row=version(id,number),item=meta[id];if(!row||!inScope(item))return;
  const data=clone(row.data);delete data.memberRefs;
  const manifest={schemaVersion:1,type:item.kind,...data,version:row.version,updateNote:row.note};
  const url=URL.createObjectURL(zipManifest(manifest)),a=document.createElement('a');
  a.href=url;a.download=`${item.id}-V${row.version}.zip`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function publishPending(id){
  const m=meta[id],row=version(id,m?.pendingVersion);if(!canManage(m)||!row)return;
  if(!m.reviewSubmitted){
    return assetReviewDialog('提交审核',`<p>提交「${xesc(row.data.name)}」V${row.version}，审核通过后上架。</p>`,()=>{
      if(!canManage(m))return;const old=clone(m);m.reviewSubmitted=true;m.modified=now();
      if(!persist()){meta[id]=old;return assetReviewDialog('提交失败','<p>保存失败，请重试。</p>',null,'关闭');}
      assetReviewClose();renderCards();
    },'确认提交');
  }
  if(m.kind==='team')for(const memberId of row.data.members||[]){const expertId=key('expert',memberId);if(meta[expertId]?.status!=='online'||!active(expertId))return assetReviewDialog('无法上架',`<p>引用的成员 ${xesc(memberId)} 尚未上架。</p>`,null,'知道了');}
  const initialVis=m.draftVisibility?normalizeVisibility(m.draftVisibility):{scope:'tenant',spaces:[]};
  assetReviewDialog(`审核 V${row.version}`,`<p>将「${xesc(row.data.name)}」V${row.version} 上架。客户端卡片会自动提示可升级到这个版本。</p><p class="platform-dialog-note">更新说明：${xesc(row.note)}</p>${visibilityFieldHtml(initialVis,'可见范围',{allSpaces:true})}`,()=>{
    if(!canManage(m))return;
    const visibility=validateVisibilityField($('#platformDialogBody'));if(!visibility)return;
    const gaps=m.kind==='team'?teamVisibilityGaps(row.data.members,visibility):expertVisibilityGaps(id,visibility);
    if(gaps.length)return visibilityError($('#platformDialogBody'),m.kind==='team'?`以下成员的可见范围未覆盖所选范围，请先调整：${gaps.join('、')}`:`以下团队引用了它且范围未被覆盖：${gaps.join('、')}`);
    const old=clone(m);m.activeVersion=row.version;m.pendingVersion='';m.reviewSubmitted=false;m.status='online';m.modified=now();m.scope=visibility.scope;m.spaces=visibility.scope==='workspace'?visibility.spaces:[];delete m.draftVisibility;
    if(!persist()){meta[id]=old;return assetReviewDialog('上架失败','<p>浏览器存储不可用，请重试。</p>',null,'关闭');}
    if(visibility.scope==='workspace'&&visibility.spaces.length){
      syncSpaceJoinReviewsForAsset(id,visibility.spaces);
      autoUpgradeRecruitedAssets(new Map([[id,row.version]]));
      enqueueSpaceJoinReviews({assetKey:id,kind:m.kind,assetId:m.id,assetName:row.data.name,version:row.version,spaces:visibility.spaces,submitter:cvCurrentUserName(),note:row.note,spaceVersion:spaceAssetVersion});
    }else{
      clearSpaceJoinReviewsForAsset(id);
    }
    assetReviewClose();renderCards();
  },'审核通过并上架');
  bindVisibilityField($('#platformDialogBody'));
}
function readSpaceCapabilities(){
  const capabilities=JSON.parse(localStorage.getItem(CAPABILITY_KEY)||'{}');
  if(!capabilities||typeof capabilities!=='object'||Array.isArray(capabilities))throw new Error('空间引用读取失败');
  return capabilities;
}
function refreshPlatformAssets(){
  const savedMeta=JSON.parse(localStorage.getItem(META_KEY)||'{}'),savedVersions=JSON.parse(localStorage.getItem(VERSION_KEY)||'{}');
  if(!savedMeta||Array.isArray(savedMeta)||typeof savedMeta!=='object'||!savedVersions||Array.isArray(savedVersions)||typeof savedVersions!=='object')throw new Error('资产读取失败');
  meta=savedMeta;versions=savedVersions;
}
function onlineTeamReferences(item){
  if(item.kind!=='expert')return [];
  return Object.entries(meta).filter(([teamId,team])=>!retiredSeed(team)&&team.kind==='team'&&team.status==='online'&&assetReferences(item,active(teamId)?.data,'team'));
}
function truncatedListHtml(items, limit = 10){
  if(!items.length)return '';
  const shown=items.slice(0,limit).map(text=>`<li>${xesc(text)}</li>`).join('');
  const extra=items.length>limit?`<li>等共 ${items.length} 项</li>`:'';
  return `<ul>${shown}${extra}</ul>`;
}
function offlineMembersOfTeam(item){
  if(item.kind!=='team')return [];
  const row=active(key('team',item.id))||latest(key('team',item.id));
  return (row?.data?.members||[]).filter(memberId=>{
    const expertKey=key('expert',memberId);
    return meta[expertKey]?.status!=='online'||!active(expertKey);
  }).map(memberId=>label(key('expert',memberId))||memberId);
}
function toggleStatus(id){
  try{
    refreshPlatformAssets();
    const item=meta[id];if(!canManage(item)||(item.pendingVersion&&item.reviewSubmitted)||!['online','offline'].includes(item.status))return;
    const teams=onlineTeamReferences(item);
    if(item.status==='online'&&teams.length)return assetReviewDialog('无法下架',`<p>仍被以下已上架智能体团队引用：${teams.map(([teamId])=>xesc(label(teamId))).join('、')}。请先下架对应团队或移除引用。</p>`,null,'知道了');
    const next=item.status==='offline'?'online':'offline',account=getLoginAccount(),tenant=previewTenantId();
    if(next==='online'&&item.kind==='team'){
      const missing=offlineMembersOfTeam(item);
      if(missing.length)return assetReviewDialog('无法重新上架',`<p>以下成员智能体尚未上架，请先重新上架成员：${missing.map(name=>xesc(name)).join('、')}</p>`,null,'知道了');
      const row=active(id)||latest(id);
      const gaps=teamVisibilityGaps(row?.data?.members,visibilityOf(item));
      if(gaps.length)return assetReviewDialog('无法重新上架',`<p>以下成员的可见范围未覆盖当前团队范围，请先调整：${gaps.map(name=>xesc(name)).join('、')}</p>`,null,'知道了');
    }
    const plan=next==='offline'?removeAssetSpaceReferences(item,readSpaceCapabilities(),CV_WORKSPACES.concat(CV_PROJECTS)):null;
    const affected=plan?.affected||[];
    const pendingJoinCount=next==='offline'?readSpaceJoinReviews().filter(r=>r.status==='pending'&&r.assetKey===id).length:0;
    const teamNote=item.kind==='team'?'下架团队不连带下架其成员智能体。':'';
    const impact=next==='offline'?`<p>下架后停止企业目录新分发，同步清理 ${pendingJoinCount} 条未处理的空间加入待审核申请；${affected.length} 个空间的已有选用与默认执行方将保留并标记「已下架」（新建任务不可选），重新上架自动恢复。${teamNote}</p>${truncatedListHtml(affected.map(space=>space.name))}<p>已有本地安装仅个人本地对话继续可用；运行中任务不受影响。</p>`:'<p>重新上架后恢复企业目录分发，各空间保留的选用与默认执行方自动恢复可用。</p>';
    assetReviewDialog(next==='offline'?'下架资产':'重新上架',`<p>确定${next==='offline'?'下架':'重新上架'}「${xesc(label(id))}」？</p>${impact}`,()=>{
      try{
        refreshPlatformAssets();
        const current=meta[id];
        if(account!==getLoginAccount()||tenant!==previewTenantId()||!canManage(current)||current.status!==item.status||current.activeVersion!==item.activeVersion||(current.pendingVersion&&current.reviewSubmitted)){toast('资产状态或权限已变化，请重新确认','warning');return;}
        if(next==='offline'&&onlineTeamReferences(current).length){toast('智能体的团队引用已变化，请重新确认','warning');return;}
        if(next==='online'&&current.kind==='team'&&offlineMembersOfTeam(current).length){toast('成员智能体状态已变化，请重新确认','warning');return;}
        const old=clone(current);current.status=next;current.modified=now();
        if(!persist()){meta[id]=old;toast('操作失败，资产状态保持不变，请重试','error');return;}
        if(next==='offline')clearSpaceJoinReviewsForAsset(id);
        assetReviewClose();renderCards();document.dispatchEvent(new Event('lingee:capabilities-changed'));toast(next==='offline'?'已下架':'已重新上架','success');
      }catch(_){toast('无法读取资产或空间引用，未执行操作，请刷新后重试','error');}
    },'确认');
  }catch(_){toast('无法读取资产或空间引用，未执行操作，请刷新后重试','error');}
}
function canDeleteEnterpriseAsset(item){
  if(platformMode()!=='tenant'||!canManage(item)||!['expert','team'].includes(item.kind))return false;
  if(item.editor==='平台初始数据')return false;
  if(item.pendingVersion&&item.reviewSubmitted)return false;
  return item.status==='offline'||(!item.activeVersion&&item.status==='draft'&&!item.reviewSubmitted);
}
function deletionReferences(item){
  const reviews=JSON.parse(localStorage.getItem(REVIEW_KEY)||'[]');
  if(!Array.isArray(reviews))throw new Error('引用关系读取失败');
  return assetDeleteReferences({asset:item,meta:Object.fromEntries(Object.entries(meta).filter(([,row])=>!retiredSeed(row))),versions,reviews,tasks:tkGetTasks()});
}
function showDeleteReferences(rows){
  const groups=new Map();
  for(const row of rows){
    if(!groups.has(row.type))groups.set(row.type,[]);
    groups.get(row.type).push(row.name);
  }
  const html=[...groups.entries()].map(([type,names])=>`<p><strong>${xesc(type)}（${names.length}）</strong></p>${truncatedListHtml(names,10)}`).join('');
  assetReviewDialog('无法删除',`<p>请先解除以下引用，再删除资产。</p>${html}`,null,'知道了');
}
async function deleteEnterpriseAsset(id){
  const account=getLoginAccount(),tenant=previewTenantId();
  const refresh=()=>{refreshPlatformAssets();return meta[id];};
  try{
    let item=refresh();
    if(!canDeleteEnterpriseAsset(item)){toast('资产状态或权限已变化，请刷新后重试','warning');return;}
    let references=deletionReferences(item);
    if(references.length)return showDeleteReferences(references);
    const spacePlan=removeAssetSpaceReferences(item,readSpaceCapabilities(),CV_WORKSPACES.concat(CV_PROJECTS));
    const affected=spacePlan.affected;
    const name=label(id),kind=item.kind==='team'?'智能体团队':'智能体';
    const spaceHint=affected.length?`将同步清理 ${affected.length} 个空间的选用及默认执行方（${affected.slice(0,10).map(s=>s.name).join('、')}${affected.length>10?` 等共 ${affected.length} 项`:''}）。`:'';
    const confirmed=await requestDeleteConfirmation(`删除${kind}「${name}」？${spaceHint}删除后不可重新上架，业务编码可重新使用，历史快照与本地已安装副本保留。`,{title:'删除'+kind});
    if(!confirmed)return;
    item=refresh();
    if(account!==getLoginAccount()||tenant!==previewTenantId()||!canDeleteEnterpriseAsset(item)){toast('资产状态或权限已变化，请刷新后重试','warning');return;}
    references=deletionReferences(item);
    if(references.length)return showDeleteReferences(references);
    const currentSpacePlan=removeAssetSpaceReferences(item,readSpaceCapabilities(),CV_WORKSPACES.concat(CV_PROJECTS));
    const previous=clone(item);
    item.status='deleted';item.pendingVersion='';item.reviewSubmitted=false;item.deletedAt=now();item.deletedBy=cvCurrentUserName();item.modified=item.deletedAt;
    if(!persist([{name:CAPABILITY_KEY,value:currentSpacePlan.capabilities}])){meta[id]=previous;toast('删除失败，原资产和空间引用保持不变，请重试','error');return;}
    clearSpaceJoinReviewsForAsset(id);
    assetReviewClose();renderCards();document.dispatchEvent(new Event('lingee:capabilities-changed'));toast('已删除「'+name+'」','success');
  }catch(_){toast('无法读取资产或引用关系，未删除，请刷新后重试','error');}
}
function cleanName(fileName){return fileName.replace(/\.zip$/i,'').replace(/[-_]v?\d+(?:\.\d+)*$/i,'').replace(/[-_]+/g,' ').trim()||'未命名智能体';}
function stableId(raw){const base=String(raw).toLowerCase().replace(/\.zip$/,'').replace(/[-_]v?\d+(?:\.\d+)*$/,'');const ascii=base.replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');if(ascii.length>=3)return ascii.slice(0,64);let hash=2166136261;for(const char of base){hash^=char.charCodeAt(0);hash=Math.imul(hash,16777619);}return 'import-'+(hash>>>0).toString(36);}
function textValue(value){return typeof value==='string'?value:typeof value==='object'&&value?value.zh||value.en||'':'';}
function normalizePackage(kind,id,manifest,file,tenantId=''){
  const previous=latest(key(kind,id))?.data||{};
  const name=textValue(manifest.name||manifest.displayName)||previous.name||cleanName(file.name);
  const desc=textValue(manifest.description||manifest.desc)||previous.desc||'';
  if(kind==='team'){
    const supplied=Array.isArray(manifest.members)?manifest.members:Array.isArray(manifest.memberRefs)?manifest.memberRefs.map(ref=>ref?.id):previous.members||[];
    const members=supplied.filter(memberId=>typeof memberId==='string'&&memberId).map(memberId=>{
      const tenantExpert=tenantId&&key('expert',`tenant-${tenantId}-${memberId}`);
      return tenantExpert&&meta[tenantExpert]?`tenant-${tenantId}-${memberId}`:memberId;
    });
    const lead=manifest.leadId||previous.leadId||members[0]||'';
    const data={...clone(previous),id,name,desc,by:'Lingee 内置',preset:true,domains:Array.isArray(manifest.domains)?manifest.domains:previous.domains||[],members,leadId:members.find(memberId=>memberId===lead||memberId===`tenant-${tenantId}-${lead}`)||members[0]||'',cmds:previous.cmds||[]};
    delete data.memberRefs;
    return data;
  }
  return {...clone(previous),id,name,desc,role:textValue(manifest.role)||previous.role||'智能体',by:'Lingee 内置',k:previous.k||'eng',tags:Array.isArray(manifest.tags)?manifest.tags:previous.tags||[],modes:Array.isArray(manifest.modes)?manifest.modes:previous.modes||[],skills:Array.isArray(manifest.skills)?manifest.skills:previous.skills||[],comp:previous.comp||[],cmds:previous.cmds||[],tier:previous.tier||'',ro:!!previous.ro,rolePrompt:textValue(manifest.rolePrompt||manifest.systemPrompt)||previous.rolePrompt||''};
}
/* 只读取 ZIP 中一个小型 JSON 清单；没有统一清单时仍可按文件名演示导入。 */
async function inspectZip(file){
  if(!/\.zip$/i.test(file.name))throw new Error('请选择 .zip 文件');
  if(file.size>20*1024*1024)throw new Error('原型仅支持 20 MB 以内的 ZIP');
  const bytes=new Uint8Array(await file.arrayBuffer()),view=new DataView(bytes.buffer);
  let end=-1;for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--){if(view.getUint32(i,true)===0x06054b50){end=i;break;}}
  if(end<0)throw new Error('ZIP 结构无效，未找到目录信息');
  const count=view.getUint16(end+10,true),offset=view.getUint32(end+16,true),size=view.getUint32(end+12,true);
  if(!count||count>1000||offset+size>bytes.length)throw new Error('ZIP 目录信息无效');
  let position=offset,candidate=null;const decoder=new TextDecoder();
  for(let i=0;i<count;i++){
    if(position+46>bytes.length||view.getUint32(position,true)!==0x02014b50)throw new Error('ZIP 目录损坏');
    const nameLen=view.getUint16(position+28,true),extra=view.getUint16(position+30,true),comment=view.getUint16(position+32,true);
    const name=decoder.decode(bytes.slice(position+46,position+46+nameLen));
    if(!candidate&&/(^|\/)(expert|expert-team|manifest)\.json$/i.test(name)&&view.getUint32(position+24,true)<=128*1024){
      candidate={method:view.getUint16(position+10,true),packed:view.getUint32(position+20,true),local:view.getUint32(position+42,true)};
    }
    position+=46+nameLen+extra+comment;
  }
  let manifest={};
  if(candidate&&candidate.packed<=256*1024&&candidate.local+30<=bytes.length&&view.getUint32(candidate.local,true)===0x04034b50){
    const start=candidate.local+30+view.getUint16(candidate.local+26,true)+view.getUint16(candidate.local+28,true);
    if(start+candidate.packed<=bytes.length){
      let content=bytes.slice(start,start+candidate.packed);
      try{
        if(candidate.method===8)content=new Uint8Array(await new Response(new Blob([content]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
        if(candidate.method===0||candidate.method===8)manifest=JSON.parse(decoder.decode(content));
      }catch(_){manifest={};}
    }
  }
  return {count,manifest:manifest&&typeof manifest==='object'?manifest:{}};
}
async function importZip(file){
  const user=importIdentity(),kind=tab,account=getLoginAccount();if(!user||!canImport())return;
  // 演示进度不读取、解压或校验实际文件；取消后不继续导入。
  const cancelScan=()=>assetReviewClose();
  const scanBody=step=>`<div class="platform-import-file"><strong>${xesc(file.name)}</strong><span>ZIP 导入 · 原型演示</span></div><div class="platform-import-scan" role="status" aria-live="polite"><p>${step===1?'正在解析包信息…':'解析完成，正在扫描配置…'}</p><progress max="2" value="${step-1}" aria-label="模拟解析与扫描进度"></progress></div><p class="platform-dialog-note">模拟解析与扫描，不读取实际文件，不执行真实安全检测。</p>`;
  assetReviewDialog('解析与扫描',scanBody(1),cancelScan,'取消');
  await new Promise(resolve=>setTimeout(resolve,600));
  if(dialogConfirm!==cancelScan)return;
  assetReviewDialog('解析与扫描',scanBody(2),cancelScan,'取消');
  await new Promise(resolve=>setTimeout(resolve,600));
  if(dialogConfirm!==cancelScan)return;
  if(!canImport()||importIdentity()?.role!==user.role||importIdentity()?.tenantId!==user.tenantId||getLoginAccount()!==account||tab!==kind){assetReviewClose();return;}
  const name=cleanName(file.name),packageId=stableId(name);
  const matching=Object.entries(meta).find(([id,item])=>inScope(item)&&item.kind===kind&&(item.id===name||item.id===packageId||latest(id)?.data?.name===name));
  const code=matching?(matching[1].code||matching[1].id):user.role==='tenant'?`tenant-${user.tenantId}-${packageId}`:packageId;
  const {id}=nextAssetIdentity(kind,code,meta),itemKey=key(kind,id);
  if(meta[itemKey]&&!inScope(meta[itemKey]))return assetReviewDialog('无法导入','<p>同编码内容属于其他管理范围，请更换文件名。</p>',null,'关闭');
  if(meta[itemKey]?.reviewSubmitted)return assetReviewDialog('已有待审核版本','<p>请先完成当前版本的审核，再导入新版本。</p>',null,'关闭');
  const previous=latest(itemKey),data=normalizePackage(kind,id,{name:previous?.data.name||name},file,user.tenantId);data.code=code;
  if(!previous){
    if(kind==='expert'){data.modes=['需求'];data.tags=['演示导入'];}
    else{data.members=Object.entries(meta).filter(([id,item])=>inScope(item)&&item.kind==='expert'&&item.status==='online'&&active(id)).slice(0,2).map(([,item])=>item.id);data.leadId=data.members[0]||'';data.domains=['演示协作'];}
  }
  if(user.role==='tenant'){data.source='tenant';data.tenantId=user.tenantId;data.by=cvWorkspaceName(user.tenantId);}
  let next=bumpVersion(previous?.version);
  function saveDraft(note,draftVisibility,submitNow=false){
    if(!canImport()||importIdentity()?.role!==user.role||importIdentity()?.tenantId!==user.tenantId||getLoginAccount()!==account)return;
    if(meta[itemKey]?.reviewSubmitted){$('#platformImportError').textContent='已有版本提交审核，请先完成审核';return;}
    const occupied=Object.values(meta).find(item=>item.kind===kind&&(item.code||item.id)===code&&item.status!=='deleted'&&item.id!==id);
    if(occupied){$('#platformImportError').textContent='编码已被其他资产占用，请关闭后重新导入';return;}
    const chosen=bumpVersion(latest(itemKey)?.version);
    if(chosen!==next){next=chosen;$('#platformNextVersion').value='V'+chosen;$('#platformImportError').textContent='版本已自动更新，请再次确认';return;}
    const oldMeta=meta[itemKey]?clone(meta[itemKey]):null,oldVersions=versions[itemKey]?clone(versions[itemKey]):null;
    const nextVis=submitNow&&draftVisibility?normalizeVisibility(draftVisibility):null;
    meta[itemKey]={
      kind,id,code,
      source:user.role==='tenant'?'tenant':'factory',
      tenantId:user.tenantId,
      status:oldMeta?.status||'draft',
      activeVersion:oldMeta?.activeVersion||'',
      pendingVersion:chosen,
      reviewSubmitted:!!submitNow,
      scope:oldMeta?.activeVersion?(oldMeta.scope||'tenant'):(nextVis?nextVis.scope:'tenant'),
      spaces:oldMeta?.activeVersion?(Array.isArray(oldMeta.spaces)?clone(oldMeta.spaces):[]):(nextVis?nextVis.spaces:[]),
      draftVisibility:nextVis,
      modified:now(),
      editor:cvCurrentUserName()
    };
    (versions[itemKey]||(versions[itemKey]=[])).push({version:chosen,data,note,at:now(),author:cvCurrentUserName(),operator:cvCurrentUserName(),packageName:file.name,packageBytes:file.size});
    if(!persist()){
      if(oldMeta)meta[itemKey]=oldMeta;else delete meta[itemKey];
      if(oldVersions)versions[itemKey]=oldVersions;else delete versions[itemKey];
      $('#platformImportError').textContent='保存失败，填写内容已保留，请重试';return;
    }
    assetReviewClose();renderCards();
    toast(submitNow?'导入成功并已提交审核':'导入成功，已保存为草稿','success');
    assetReviewDialog('导入成功',`<p>「${xesc(data.name)}」V${chosen} ${submitNow?'已提交审核，可在待审核中完成上架。':'已保存为草稿，可在详情中提交审核。'}</p><p class="platform-dialog-note">原型演示：未读取或校验实际文件，内容按文件名模拟生成。</p>`,null,'关闭');
  }
  const avatarHtml=kind==='expert'?`<section class="platform-import-avatar"><div class="platform-import-note-label">头像</div><div class="x-av-picker">${AV_KEYS.map(k=>`<button type="button" class="x-av-opt${k===(AV_KEYS.includes(data.k)?data.k:'eng')?' on':''}" data-platform-avatar-key="${k}" aria-label="头像 ${k}" aria-pressed="${k===(AV_KEYS.includes(data.k)?data.k:'eng')}"><img src="${xav(k)}" alt=""></button>`).join('')}</div></section>`:'';
  const existingVis=meta[itemKey]?normalizeVisibility(meta[itemKey].draftVisibility||visibilityOf(meta[itemKey])):undefined;
  const importVisibilityHtml=user.role==='tenant'?`<label class="platform-import-submit-check"><input type="checkbox" id="platformImportSubmitNow"><span>导入后立即提交审核</span></label><p class="platform-dialog-note" id="platformImportSubmitHint">导入成功后将生成草稿版本，需另行提交审核。</p><div id="platformImportVisibilityWrap" class="hidden">${visibilityFieldHtml(existingVis,'可见范围',{allSpaces:true})}</div>`:'';
  assetReviewDialog('确认导入'+(kind==='team'?'智能体团队':platformExpertName()),`<div class="platform-import-file"><strong>${xesc(file.name)}</strong><span>模拟解析与扫描完成 · 原型演示</span></div><section class="platform-import-version"><label for="platformImportName">${kind==='team'?'智能体团队':'智能体'}名称 <span>*</span></label><input id="platformImportName" value="${xesc(data.name)}" maxlength="80" autocomplete="off"></section><label class="platform-import-note-label">简介<textarea id="platformImportDesc" rows="3" maxlength="2000" placeholder="填写职责、用途或适用场景">${xesc(data.desc||'')}</textarea></label>${avatarHtml}<section class="platform-import-version"><label for="platformNextVersion">版本号（系统自动生成）</label><input id="platformNextVersion" value="V${next}" readonly aria-readonly="true"></section>${importVisibilityHtml}${previous?`<p>已有内容将生成新版本草稿，请填写更新说明。</p><label class="platform-import-note-label">更新说明 <span>*</span><textarea id="platformImportNote" rows="4" maxlength="500" required placeholder="请输入本次更新的内容说明"></textarea></label>`:''}<div class="platform-dialog-error" id="platformImportError" role="alert"></div>`,()=>{
    const chosenName=$('#platformImportName').value.trim();
    if(!chosenName){$('#platformImportError').textContent='请填写名称';$('#platformImportName').focus();return;}
    const submitNow=user.role==='tenant'&&!!$('#platformImportSubmitNow')?.checked;
    let draftVis=null;
    if(submitNow){
      draftVis=validateVisibilityField($('#platformDialogBody'));
      if(!draftVis)return;
    }
    const note=previous?$('#platformImportNote').value.trim():'首次演示导入';
    if(!note){$('#platformImportError').textContent='请填写更新说明';return;}
    data.name=chosenName;data.desc=$('#platformImportDesc').value.trim();
    if(kind==='expert')data.k=$('#platformDialogBody [data-platform-avatar-key].on')?.dataset.platformAvatarKey||'eng';
    saveDraft(note,draftVis,submitNow);
  },'确定');
  if(user.role==='tenant'){
    bindVisibilityField($('#platformDialogBody'));
    const toggle=$('#platformImportSubmitNow'),wrap=$('#platformImportVisibilityWrap'),hint=$('#platformImportSubmitHint');
    toggle?.addEventListener('change',()=>{
      const on=!!toggle.checked;
      wrap?.classList.toggle('hidden',!on);
      if(hint)hint.textContent=on?'勾选后须选择可见范围，导入完成即提交审核。':'导入成功后将生成草稿版本，需另行提交审核。';
      if(!on)visibilityError($('#platformDialogBody'),'');
    });
  }
}

function openImportDialog(){
  if(!canImport())return;
  const kind=tab;
  assetReviewDialog('导入'+(kind==='team'?'智能体团队':platformExpertName()),`<div class="platform-import-drop-zone" id="platformImportDropZone" tabindex="0" role="button" aria-label="点击或拖拽 ZIP 包到此处上传"><input id="platformDialogZip" type="file" accept=".zip,application/zip" hidden><svg class="platform-import-drop-icon" width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m-4-4 4-4 4 4"/><path d="M5 15v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4"/></svg><p class="platform-import-drop-primary">点击或拖拽 ZIP 包到此处上传</p><p class="platform-import-drop-secondary">支持 .zip 格式，原型演示不校验实际内容</p></div><div class="platform-import-file-bar hidden" id="platformImportFileBar"><div class="platform-import-file-info"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg><div class="platform-import-file-meta"><span id="platformImportFileName" class="platform-import-file-name"></span><span id="platformImportFileSize" class="platform-import-file-size"></span></div></div><button type="button" class="platform-import-file-remove" id="platformImportFileRemove" aria-label="重新选择文件">×</button></div><p class="platform-dialog-note">选择文件后点击“解析并导入”，将进入模拟解析与扫描流程。</p><div class="platform-dialog-error" id="platformImportPickerError" role="alert"></div>`,()=>{
    if(!selectedFile){$('#platformImportPickerError').textContent='请选择一个 ZIP 包';return;}
    assetReviewClose();importZip(selectedFile);
  },'解析并导入');
  let selectedFile=null;
  const input=$('#platformDialogZip'),confirm=$('#platformDialogConfirm'),dropZone=$('#platformImportDropZone'),fileBar=$('#platformImportFileBar'),fileName=$('#platformImportFileName'),fileSize=$('#platformImportFileSize');
  confirm.disabled=true;
  const selectFile=file=>{if(!file)return;selectedFile=file;confirm.disabled=false;dropZone.classList.add('hidden');fileBar.classList.remove('hidden');fileName.textContent=file.name;fileSize.textContent=`${(file.size/1024/1024).toFixed(2)} MB · ZIP 文件`;};
  const resetFile=()=>{selectedFile=null;confirm.disabled=true;input.value='';dropZone.classList.remove('hidden');fileBar.classList.add('hidden');fileName.textContent='';fileSize.textContent='';};
  input?.addEventListener('change',()=>selectFile(input.files?.[0]));
  dropZone?.addEventListener('click',()=>input.click());
  dropZone?.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();input.click();}});
  dropZone?.addEventListener('dragover',event=>{event.preventDefault();dropZone.classList.add('drag-over');});
  dropZone?.addEventListener('dragleave',()=>dropZone.classList.remove('drag-over'));
  dropZone?.addEventListener('drop',event=>{event.preventDefault();dropZone.classList.remove('drag-over');selectFile(event.dataTransfer?.files?.[0]);});
  $('#platformImportFileRemove')?.addEventListener('click',resetFile);
}

function installable(){return Object.entries(meta).filter(([id,m])=>installed[id]&&availableToClient(m)&&m.status==='online'&&active(id)&&compareVersions(installed[id],active(id).version)<0).map(([id,m])=>({id,kind:m.kind,old:installed[id],row:active(id)}));}
function installedSnapshot(kind,id){const itemKey=key(kind,id);return version(itemKey,installed[itemKey])?.data||null;}
function applyInstalled(){
  const experts=originals.expert.filter(e=>installed[key('expert',e.id)]).map(e=>clone(installedSnapshot('expert',e.id)||e));
  for(const [id,m] of Object.entries(meta))if(m.kind==='expert'&&!retiredSeed(m)&&!originals.expert.some(e=>e.id===m.id)&&installed[id]){const data=installedSnapshot('expert',m.id);if(data)experts.push(clone(data));}
  setBuiltinExperts(experts);
  const teams=originals.team.filter(t=>installed[key('team',t.id)]).map(t=>clone(installedSnapshot('team',t.id)||t));
  for(const [id,m] of Object.entries(meta))if(m.kind==='team'&&!retiredSeed(m)&&!originals.team.some(t=>t.id===m.id)&&installed[id]){const data=installedSnapshot('team',m.id);if(data)teams.push(clone(data));}
  setBuiltinTeams(teams);cvRenderExperts();renderExpertGrid();decorateClient();
  scheduleAutoUpdate();
  document.dispatchEvent(new CustomEvent('lingee:cloud-assets-changed'));
}
export function cloudUpgradeBadge(itemKey){
  const item=meta[itemKey],current=installed[itemKey]||'';
  if(!current||item?.status!=='online'||compareVersions(active(itemKey)?.version,current)<=0||!clientCanAcquire(itemKey))return '';
  return `<button type="button" class="expert-upgrade-badge" data-cloud-update="${xesc(itemKey)}" aria-label="将${xesc(active(itemKey).data.name)}升级至 V${active(itemKey).version}" title="本地 V${current}，云端 V${active(itemKey).version}"><img src="${upgradeIcon}" width="16" height="16" alt=""></button>`;
}

function uninstallDependencies(itemKey){
  const item=meta[itemKey];
  if(item?.kind!=='expert')return [];
  return TEAMS.filter(team=>team.members.includes(item.id));
}
async function uninstallCloudAsset(itemKey){
  const uninstallOwner=localAssetStorageKey();
  const item=meta[itemKey];
  if(!item||!installed[itemKey]||!availableToClient(item))return;
  const dependencies=uninstallDependencies(itemKey);
  if(dependencies.length){assetReviewDialog('无法卸载','<p>「'+xesc(label(itemKey))+'」正被以下智能体团队使用：'+dependencies.map(team=>'「'+xesc(team.name)+'」').join('、')+'。请先卸载这些团队或把它移出团队。</p>',null,'知道了',{style:'notice'});return;}
  const name=installedSnapshot(item.kind,item.id)?.name||label(itemKey);
  const confirmed=await requestDeleteConfirmation('卸载「'+name+'」？个人安装将被移除；若空间仍分配此资产，会继续在“我添加的”显示为未安装。云端版本、空间关系、个人配置和会话历史保留。',{title:'卸载'+(item.kind==='team'?'智能体团队':'智能体'),confirmLabel:'确认卸载'});
  if(!confirmed||uninstallOwner!==localAssetStorageKey()||!installed[itemKey])return;
  if(!meta[itemKey]||!availableToClient(meta[itemKey])||uninstallDependencies(itemKey).length){toast('资产权限或团队引用已变化，请刷新列表后重试','warning');return;}
  const next={...installed};delete next[itemKey];
  if(!write(INSTALL_KEY,next)){toast('卸载失败，原版本保持不变','error');return;}
  installed=next;
  if(activePick.kind===item.kind&&activePick.id===item.id)clearPick();
  applyInstalled();
  renderExpertChips();
  toast('已卸载「'+name+'」','success');
}
function cloudPublicationStatus(id,reviewedVersion){
  const item=meta[id];
  if(!item?.activeVersion||!['online','offline'].includes(item.status))return '';
  if(reviewedVersion&&item.activeVersion!==reviewedVersion)return 'offline';
  return item.status;
}
setCloudAssetProviders({catalog:cloudCatalog,upgradeBadge:cloudUpgradeBadge,publicationStatus:cloudPublicationStatus,visibility:publishedAssetVisibility});
setCapabilityLocalChecker(ensureLocalAssetInstalled);
/* 企业资产目录提供当前范围，由各空间按指定列表过滤；本机已安装副本独立保留。 */
setCapabilityCatalog(project => cloudCatalog(project?.tenantId || project?.workspace));
setPersonalAssets(() => ({experts: MY_EXPERTS, teams: TEAMS.filter(team => !team.preset && team.source !== 'tenant'), lookup: id => EX[id] || null}));
const UPDATE_SETTINGS_KEY='lingee.asset-update-settings.v1';
let updateQueued=false,updateAttempt='';
function updateSettingsScope(){return 'tenant:'+(currentTenant()||'factory');}
function updateSettings(){return read(UPDATE_SETTINGS_KEY,{})[updateSettingsScope()]||{expert:false,team:false};}
function showUpdateSettings(){
  const settings=updateSettings();
  const scope=updateSettingsScope();
  assetReviewDialog('更新设置',`<div class="platform-update-options"><label><input type="checkbox" id="autoUpdateExperts" ${settings.expert?'checked':''}> 强制更新智能体</label><label><input type="checkbox" id="autoUpdateTeams" ${settings.team?'checked':''}> 强制更新智能体团队</label></div><div class="platform-dialog-error" id="updateSettingsError"></div>`,()=>{
    if(scope!==updateSettingsScope()){$('#updateSettingsError').textContent='当前企业已变化，请重新配置';return;}
    const all=read(UPDATE_SETTINGS_KEY,{});all[scope]={expert:$('#autoUpdateExperts').checked,team:$('#autoUpdateTeams').checked};
    if(!write(UPDATE_SETTINGS_KEY,all)){$('#updateSettingsError').textContent='设置保存失败，请重试';return;}
    updateAttempt='';assetReviewClose();toast('更新设置已保存','success');scheduleAutoUpdate();
  },'保存设置');
}
/* 指定空间资产只更新到空间已添加的版本，本机自动更新沿用云端「强制更新」开关。 */
function automaticUpdateRows(){
  const settings=updateSettings();
  if(!settings.expert&&!settings.team)return [];
  return withCapabilityReadSnapshot(()=>{
    const rows=new Map();
    const add=row=>rows.set(row.id+'@'+row.row.version,row);
    for(const root of installable().filter(item=>meta[item.id].scope!=='workspace'&&settings[item.kind])){
      cloudInstallRows(root.id).forEach(add);
    }
    for(const [p,wsId] of visibleSpaceItems())for(const entry of capabilityOptions(p,wsId||'')){
      if(entry.personal||!settings[entry.kind]||!installed[entry.key]||entry.scope!=='workspace'||isLocalAssetInstalled(entry)||!capabilityCanInstall(entry,p,wsId||''))continue;
      workspaceInstallPlan(entry).forEach(row=>add({id:row.key,kind:row.kind,old:row.old,row:{version:row.version,data:row.data}}));
    }
    return [...rows.values()];
  });
}
function scheduleAutoUpdate(){
  if(updateQueued||!getLoginAccount())return;
  let roots;
  try{roots=automaticUpdateRows();}catch(_){return;}
  if(!roots.length)return;
  const signature=localAssetStorageKey()+updateSettingsScope()+JSON.stringify(roots.map(item=>[item.id,item.row.version]));
  if(updateAttempt===signature)return;
  updateQueued=true;
  setTimeout(()=>{
    updateQueued=false;
    if(!getLoginAccount())return;
    let rows;
    try{rows=automaticUpdateRows();}
    catch(error){toast('自动更新失败：'+error.message+'，保留原版本','warning');return;}
    if(!rows.length)return;
    updateAttempt=localAssetStorageKey()+updateSettingsScope()+JSON.stringify(rows.map(item=>[item.id,item.row.version]));
    const error=validateInstall(rows);if(error){toast('自动更新失败：'+error+'，保留原版本','warning');return;}
    const next={...installed};
    for(const item of rows)if(!next[item.id]||compareVersions(next[item.id],item.row.version)<0)next[item.id]=item.row.version;
    if(!writeLocalAssetInstalls(next,rows.map(item=>({key:item.id,version:item.row.version})))){toast('自动更新保存失败，保留原版本','warning');return;}
    installed=next;applyInstalled();toast('已自动更新 '+rows.length+' 项智能体与智能体团队内容','success');
  },0);
}
function decorateClient(){
  return withCapabilityReadSnapshot(decorateClientCards);
}
function decorateClientCards(){
  for(const el of document.querySelectorAll('[data-cv-expert], #expertGrid [data-expert], #expertGrid [data-team]')){
    const kind=el.hasAttribute('data-team')?'team':'expert',id=el.getAttribute('data-team')||el.getAttribute('data-cv-expert')||el.getAttribute('data-expert');
    const itemKey=key(kind,id),item=meta[itemKey];if(!item||!installed[itemKey])continue;
    el.querySelector('.platform-client-badge')?.remove();
    el.querySelector('.expert-upgrade-badge')?.remove();
    const badge=document.createElement('span');badge.className='platform-client-badge';
    const stateTag=item.status==='deleted'?' · 已删除':item.status==='offline'?' · 已下架':'';
    badge.textContent=`V${installed[itemKey]}${stateTag}`;
    const source=el.querySelector('.asset-card-summary .asset-source-badge');
    if(source)source.insertAdjacentElement('afterend',badge);
    else el.querySelector('.card-title-row')?.appendChild(badge);
    const upgrade=cloudUpgradeBadge(itemKey);
    if(upgrade)(el.querySelector('.asset-card-upgrade-anchor')||el.querySelector('.card-title-row'))?.insertAdjacentHTML('beforeend',upgrade);
  }
}

function showUpdate(stage='list',error=''){
  if(stage==='checking')$('#platformUpdateOverlay').classList.remove('hidden');
  const rows=installable(),offline=Object.entries(meta).filter(([id,m])=>m.status==='offline'&&installed[id]);
  let html='';
  if(stage==='checking')html='<div class="platform-empty">正在检查更新…</div>';
  else if(stage==='loading')html='<div class="platform-empty">正在校验并安装更新…</div>';
  else if(stage==='success')html='<div class="platform-empty">更新成功，客户端已展示安装的官方版本。</div>';
  else if(stage==='error')html=`<div class="platform-dialog-error">${xesc(error)}。旧版本仍可使用，请重试。</div>`;
  else html=rows.length?rows.map(({kind,old,row})=>`<div class="platform-update-row"><strong>${xesc(row.data.name)}</strong><span>${kind==='expert'?'智能体':'智能体团队'}</span><span>${old?'V'+old:'未安装'} → V${row.version}</span><small>${xesc(row.note)}</small></div>`).join(''):'<div class="platform-empty">当前已是最新版本</div>';
  if(offline.length)html+=`<div class="platform-offline">官方已下架：${offline.map(([id])=>xesc(label(id))).join('、')}。本地已安装版本仍可使用。</div>`;
  $('#platformUpdateBody').innerHTML=html;
  $('#platformUpdateAll').classList.toggle('hidden',!rows.length||['loading','checking','success'].includes(stage));
  $('#platformUpdateAll').textContent=stage==='error'?'重试更新':`更新全部（${rows.length}）`;
}
function validateInstall(rows){
  for(const item of rows){
    if(!item.row?.data?.id||!item.row.data.name)return '发布内容不完整';
    if(item.kind!=='team')continue;
    for(const memberId of item.row.data.members||[]){const id=key('expert',memberId),incoming=rows.some(row=>row.id===id);if(meta[id]?.status!=='online'||!active(id)||(!installed[id]&&!incoming))return `${item.row.data.name} 缺少可安装的成员 ${memberId}`;}
  }
  return '';
}
function doInstall(){
  const installOwner=localAssetStorageKey();
  const rows=installable();if(!rows.length)return showUpdate();showUpdate('loading');
  setTimeout(()=>{
    if(installOwner!==localAssetStorageKey()){toast('账号已变化，请重新更新','warning');return;}
    if($('#platformFailOnce').checked){$('#platformFailOnce').checked=false;return showUpdate('error','模拟下载失败');}
    const error=validateInstall(rows);if(error)return showUpdate('error',error);
    const next={...installed};for(const item of rows)next[item.id]=item.row.version;
    if(!write(INSTALL_KEY,next))return showUpdate('error','本地存储不可用');
    installed=next;applyInstalled();showUpdate('success');
  },500);
}
/* 每个登录人在本机第一次使用时，默认装好平台初始的官方智能体与团队（当前上架版本）；
   之后完全按本人的安装、卸载记录，卸载光了也不会再自动装回。未登录时不装。 */
function ensureDefaultInstalls(){
  try{
    const storageKey=localAssetStorageKey(),flag=storageKey+'.defaults';
    if(storageKey.endsWith(encodeURIComponent('account:guest'))||localStorage.getItem(flag))return;
    if(Object.keys(installed).length){localStorage.setItem(flag,'1');return;}
    const next={};
    for(const kind of ['expert','team'])for(const item of originals[kind]){const id=key(kind,item.id);if(meta[id]?.editor==='平台初始数据'&&meta[id].status==='online'&&!retiredSeed(meta[id]))next[id]=meta[id].activeVersion||'1.0.0';}
    if(Object.keys(next).length&&write(INSTALL_KEY,next)){installed=next;localStorage.setItem(flag,'1');}
  }catch(_){}
}
export function initPlatformAdmin(){
  seed();ensureDefaultInstalls();applyInstalled();
  document.addEventListener('lingee:capabilities-changed',scheduleAutoUpdate);
  document.addEventListener('lingee:mgr-projects-changed',scheduleAutoUpdate);
  document.addEventListener('lingee:auth-changed',()=>{installed=read(INSTALL_KEY,{});ensureDefaultInstalls();applyInstalled();});
  document.addEventListener('lingee:open-cloud-asset-detail',event=>{const target=event.detail;if(target&&['expert','team'].includes(target.kind))openCloudAssetDetail(target.kind,target.id);});
  document.addEventListener('lingee:cloud-assets-changed',()=>{if(cloudDetailTarget&&!$('#platformDialog').classList.contains('hidden'))openCloudAssetDetail(cloudDetailTarget.kind,cloudDetailTarget.id);});
  document.addEventListener('lingee:install-workspace-asset',event=>{if(event.detail?.entry)installWorkspaceAsset(event.detail.entry);});
  $$('[data-asset-update-settings]').forEach(button=>button.addEventListener('click',showUpdateSettings));
  $$('[data-platform-nav]').forEach(button=>button.addEventListener('click',()=>{assetReviewClose();refreshAccess();}));
  $('[data-platform-back]')?.addEventListener('click',()=>showView('collab'));
  $$('.platform-tabs button').forEach(button=>button.addEventListener('click',()=>{tab=button.dataset.platformTab;renderCards();}));
  $$('.platform-status-tabs button').forEach(button=>button.addEventListener('click',()=>{statusTab=button.dataset.platformStatus;renderCards();}));
  $('#platformSearch').addEventListener('input',renderCards);
  $('#platformImport').addEventListener('click',openImportDialog);
  $('#platformList').addEventListener('click',event=>{const review=event.target.closest('[data-asset-review]');if(review){openAssetReview(review.dataset.assetReview,renderCards);return;}const card=event.target.closest('[data-platform-card]');if(card)showCard(card.dataset.platformCard);});
  $('#platformDialogCancel').addEventListener('click',assetReviewClose);
  $('#platformDialogClose').addEventListener('click',assetReviewClose);
  $('#platformDialog').addEventListener('click',event=>{if(event.target===$('#platformDialog'))assetReviewClose();});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!$('#platformDialog').classList.contains('hidden')){event.preventDefault();assetReviewClose();}});
  $('#platformDialogConfirm').addEventListener('click',()=>{if(dialogConfirm)dialogConfirm();else assetReviewClose();});
  $('#platformDialog').addEventListener('click',event=>{const avatar=event.target.closest('[data-platform-avatar]'),option=event.target.closest('[data-platform-avatar-key]');if(avatar){chooseDraftAvatar(avatar.dataset.platformAvatar);return;}if(option){$('#platformDialogBody').querySelectorAll('[data-platform-avatar-key]').forEach(button=>{button.classList.toggle('on',button===option);button.setAttribute('aria-pressed',String(button===option));});return;}const visibilityButton=event.target.closest('[data-platform-visibility]');if(visibilityButton){editVisibility(visibilityButton.dataset.platformVisibility);return;}const deletion=event.target.closest('[data-platform-delete]');if(deletion){deleteEnterpriseAsset(deletion.dataset.platformDelete);return;}const history=event.target.closest('[data-platform-history]'),toggle=event.target.closest('[data-platform-toggle]'),publish=event.target.closest('[data-platform-publish]'),download=event.target.closest('[data-platform-export]');if(history)showHistory(history.dataset.platformHistory);if(toggle)toggleStatus(toggle.dataset.platformToggle);if(publish)publishPending(publish.dataset.platformPublish);if(download)exportVersion(download.dataset.platformExport,download.dataset.platformVersion);});
  document.addEventListener('click',event=>{
    const uninstall=event.target.closest('#view-collab [data-cloud-uninstall]');
    if(uninstall){event.stopPropagation();uninstallCloudAsset(uninstall.dataset.cloudUninstall);return;}
    const button=event.target.closest('#view-collab [data-cloud-update],#view-collab [data-market-install]');if(!button)return;
    event.stopPropagation();installCloudAsset(button.dataset.cloudUpdate||button.dataset.marketInstall,{quick:!!button.dataset.marketInstall});
  },true);
  window.addEventListener('storage',event=>{
    if(event.key===UPDATE_SETTINGS_KEY){updateAttempt='';scheduleAutoUpdate();return;}
    if(![META_KEY,VERSION_KEY,localAssetStorageKey(),REVIEW_KEY].includes(event.key))return;
    if(event.key!==REVIEW_KEY){meta=read(META_KEY,{});versions=read(VERSION_KEY,{});installed=read(INSTALL_KEY,{});applyInstalled();}
    if(!$('#view-platform').classList.contains('hidden'))renderCards();
  });
  $('#platformUpdateClose').addEventListener('click',()=>$('#platformUpdateOverlay').classList.add('hidden'));
  $('#platformUpdateLater').addEventListener('click',()=>$('#platformUpdateOverlay').classList.add('hidden'));
  $('#platformUpdateAll').addEventListener('click',doInstall);
  new MutationObserver(decorateClient).observe($('#cvExpertSections'),{childList:true});
  new MutationObserver(decorateClient).observe($('#expertGrid'),{childList:true});
  document.addEventListener('lingee:auth-changed',refreshAccess);refreshAccess();
}

/* 广场通过此接口读取平台已上架版本，安装与个人定义的存储独立。 */
export function cloudCatalog(tenantId){
  return Object.entries(meta)
    .filter(([id,item])=>!retiredSeed(item)&&item.status==='online'&&active(id)&&(tenantId ? !item.tenantId || item.tenantId===tenantId : availableToClient(item)))
    .sort(([aId,a],[bId,b])=>{
      const aTime=Date.parse(a.modified)||0,bTime=Date.parse(b.modified)||0;
      return bTime-aTime||String(bId).localeCompare(String(aId));
    })
    .map(([id,item])=>({key:id,kind:item.kind,data:clone(active(id).data),version:active(id).version,note:active(id).note,modified:item.modified||'',installed:installed[id]||'',scope:item.scope==='workspace'?'workspace':'tenant',spaces:Array.isArray(item.spaces)?clone(item.spaces):[],publisherId:item.publisherId||'',publisherName:item.publisherName||'',sharedOfficial:!item.tenantId&&item.scope!=='workspace'}));
}
function clientCanAcquire(itemKey){
  const item=meta[itemKey];
  if(!item||!availableToClient(item))return false;
  if(item.scope!=='workspace')return true;
  return visibleSpaceItems().some(([p,wsId])=>visibilityVisibleInSpace(visibilityOf(item),spaceKeyOf(p,wsId))&&capabilityOptions(p,wsId||'').some(row=>row.key===itemKey&&row.version===item.activeVersion));
}
function cloudInstallRows(id,reinstall=false){
  const rows=new Map();
  function collect(itemKey){
    const item=meta[itemKey],row=active(itemKey);
    if(!item||item.status!=='online'||!row||!availableToClient(item)||itemKey===id&&!clientCanAcquire(itemKey))throw new Error('内容或依赖版本尚未上架');
    if(compareVersions(installed[itemKey],row.version)>=0&&!(reinstall&&itemKey===id))return;
    if(rows.has(itemKey))return;
    rows.set(itemKey,{id:itemKey,kind:item.kind,old:installed[itemKey]||'',row});
    if(item.kind==='team')for(const memberId of row.data.members||[])collect(key('expert',memberId));
  }
  collect(id);return [...rows.values()];
}
/* 工作区分配仅授权；由成员确认后安装固定的团队及成员版本到本机。保留个人当前版本选择。 */
function workspaceInstallPlan(entry) {
  const rows=[];
  for(const required of requiredLocalPackages(entry)){
    const item=meta[required.key],target=version(required.key,required.version);
    if(!item || item.status!=='online' || !target) throw new Error('资产或依赖版本不可安装，请联系管理员检查空间配置');
    rows.push({key:required.key,kind:item.kind,version:required.version,old:installed[required.key] || '',data:target.data});
  }
  return rows;
}
function ensureLocalAssetInstalled(entry, userId) {
  if (!entry || isLocalAssetInstalled(entry, userId)) return '';
  let plan;
  try {
    plan = workspaceInstallPlan(entry);
  } catch (_) {
    plan = requiredLocalPackages(entry);
  }
  const isSelf = !userId || localAssetStorageKey(userId) === localAssetStorageKey();
  const base = isSelf ? installed : readLocalAssetInstalls(userId);
  const next = { ...base };
  for (const row of plan) next[row.key] ||= row.version;
  if (!writeLocalAssetInstalls(next, plan.map(row => ({ key: row.key, version: row.version })), userId)) {
    return '本机自动安装失败，请重试';
  }
  if (isSelf) {
    installed = next;
    applyInstalled();
  }
  return '';
}
export function installWorkspaceAsset(entry) {
  const allowed=visibleSpaceItems().some(([p,wsId])=>capabilityOptions(p,wsId||'').some(row=>!row.personal&&row.key===entry.key&&row.version===entry.version&&capabilityCanInstall(row,p,wsId||'')));
  if(!allowed){toast('资产已不在空间可安装范围，请刷新后重试','warning');return;}
  let plan;try{plan=workspaceInstallPlan(entry);}catch(error){return assetReviewDialog('无法安装','<p class="platform-dialog-error">'+xesc(error.message)+'</p>',null,'知道了',{style:'notice'});}
  const next={...installed};
  for(const row of plan)next[row.key] ||= row.version;
  if(!writeLocalAssetInstalls(next,plan.map(row=>({key:row.key,version:row.version})))){toast('本机安装失败，原记录保持不变，请重试','error');return;}
  installed=next;applyInstalled();
  toast('已安装「'+(plan.find(row=>row.key===entry.key) || plan[0]).data.name+'」，可执行本空间的任务','success');
}
export function installCloudAsset(id,options={}){
  const installOwner=localAssetStorageKey();
  let rows;try{rows=cloudInstallRows(id,true);}catch(error){return assetReviewDialog('无法安装',`<p class="platform-dialog-error">${xesc(error.message)}</p>`,null,'关闭');}
  if(!rows.length)return assetReviewDialog('已安装', '<p>当前已是最新版本。</p>',null,'关闭');
  const row=active(id),old=installed[id]||'';
  if(options.quick&&!old){
    const error=validateInstall(rows);
    if(error)return assetReviewDialog('无法安装','<p>'+xesc(error)+'</p>',null,'知道了',{style:'notice'});
    const next={...installed};for(const item of rows)next[item.id]=item.row.version;
    if(!write(INSTALL_KEY,next))return assetReviewDialog('安装失败','<p>本地存储不可用，安装状态保持不变。</p>',null,'关闭',{style:'notice'});
    installed=next;applyInstalled();renderExpertChips();toast('已添加'+(meta[id].kind==='team'?'智能体团队':'智能体'),'success');return;
  }
  const reinstall=compareVersions(old,row.version)>=0;
  const kind=meta[id].kind==='team'?'智能体团队':'智能体';
  const dependencyCount=rows.length-1;
  const dependencyRows=rows.filter(item=>item.id!==id).map(item=>'<div class="asset-install-member"><img src="'+xav(item.row.data.k)+'" width="20" height="20" alt=""><span>'+xesc(item.row.data.name)+'</span><small>'+(item.old?'V'+item.old:'未安装')+' → V'+item.row.version+'</small></div>').join('');
  const body=`<div class="platform-install-target"><span class="platform-install-type">${kind}</span><strong>${xesc(row.data.name)}</strong></div>
    <div class="platform-install-versions"><div><span>当前版本</span><strong>${old?'V'+old:'未安装'}</strong></div><span class="platform-install-arrow" aria-hidden="true">→</span><div><span>目标版本</span><strong>V${row.version}</strong></div></div>
    <div class="platform-install-section"><strong>${reinstall?'版本内容':old?'本次更新':'版本内容'}</strong><p>${xesc(row.note||'暂无更新说明')}</p></div>
    ${dependencyCount?`<div class="platform-install-dependency">将同步更新 ${dependencyCount} 位依赖的智能体，确认后一起生效。${dependencyRows}</div>`:''}
    <details class="platform-install-demo" open><summary>演示选项</summary><label><input type="checkbox" id="marketFailOnce"> 模拟本次安装失败</label></details>`;
  assetReviewDialog(reinstall?`重新安装${kind}`:old?`升级${kind}`:`安装${kind}`,body,()=>{
    if(installOwner!==localAssetStorageKey()){toast('账号已变化，请重新安装','warning');return;}
    const simulateFailure=$('#marketFailOnce')?.checked;
    assetReviewDialog('正在安装','<p>正在校验版本及成员依赖…</p>',null,'关闭');
    setTimeout(()=>{
      if(installOwner!==localAssetStorageKey()){toast('账号已变化，请重新安装','warning');return;}
      let current;try{current=cloudInstallRows(id,true);}catch(error){return assetReviewDialog('安装失败',`<p>${xesc(error.message)}，旧版本保持不变。</p>`,()=>installCloudAsset(id),'重试');}
      const error=simulateFailure?'模拟下载失败':validateInstall(current);
      if(error)return assetReviewDialog('安装失败',`<p class="platform-dialog-error">${xesc(error)}，旧版本和个人配置保持不变。</p>`,()=>installCloudAsset(id),'重试');
      const next={...installed};for(const item of current)next[item.id]=item.row.version;
      if(!write(INSTALL_KEY,next))return assetReviewDialog('安装失败','<p>本地存储不可用，旧版本保持不变。</p>',()=>installCloudAsset(id),'重试');
      installed=next;applyInstalled();assetReviewDialog('安装完成','<p>内容已安装，可在“我的”中的官方或租户标签查看；智能体团队缺失的成员智能体已一并安装。</p>',null,'关闭',{style:'notice'});
    },350);
  },reinstall?'确认重新安装':old?'确认升级':'确认安装',{style:'install'});
}

export function publishedExpertRef(id){
  const itemKey=liveAssetKey('expert',id),item=meta[itemKey];
  return item?.status==='online'&&active(itemKey)&&availableToClient(item)?{id:item.id}:null;
}
/* options.auto：空间可见的提交自动审核通过，不需要审核权限；options.publisher：提交人，空间可见内容按提交人所在空间进入添加目录 */
export function publishReviewedBundle(bundle,note,reviewEntry,visibility,options={}){
  const request=reviewEntry?.value?.find(row=>row.status==='approved'&&row.bundle===bundle);
  const main=bundle.find(item=>item.kind==='team')||bundle.at(-1);
  const current=main&&publishedAssetVisibility(main.kind,main.data.id);
  // 已发布内容沿用当前云端范围；仅企业审核人明确修改范围时使用审核设置。
  const scope=normalizeVisibility(request?.reviewVisibility||current||visibility),publisher=options.publisher||{};
  if(scope.scope==='workspace'&&!scope.spaces.length&&!(current?.scope==='workspace'&&!current.spaces.length&&!request?.reviewVisibility))return '请升级客户端后选择指定空间再提交';
  if(request)request.approvedVisibility=scope;
  const requestTenant=reviewEntry?.value?.find(row=>row.status==='approved'&&row.bundle===bundle)?.tenantId||bundle[0]?.data.tenantId;
  if(!options.auto&&!canApprovePlatformReview({tenantId:requestTenant})||bundle.some(item=>item.data.tenantId!==requestTenant))return '当前账号没有审核权限';
  const identities=new Map(bundle.map(item=>[item.data.id,nextAssetIdentity(item.kind,item.data.id,meta)]));
  bundle=bundle.map(item=>{
    const identity=identities.get(item.data.id),data={...clone(item.data),...identity};
    if(item.kind==='team'){
      const resolve=id=>identities.get(id)?.id||nextAssetIdentity('expert',id,meta).id;
      data.members=(data.members||[]).map(resolve);data.leadId=resolve(data.leadId);
      if(data.stageMembers)data.stageMembers=Object.fromEntries(Object.entries(data.stageMembers).map(([stage,ids])=>[stage,ids.map(resolve)]));
    }
    return {...item,data};
  });
  const pendingIds=bundle.filter(item=>item.kind==='expert'&&!meta[key(item.kind,item.data.id)]?.activeVersion).map(item=>item.data.id);
  // 团队带着成员更新内容时，已有成员保留各自范围，不能跟随团队自动扩大或缩小。
  const itemScope=item=>item.kind==='expert'&&bundle.some(entry=>entry.kind==='team')&&meta[key(item.kind,item.data.id)]?.activeVersion?visibilityOf(meta[key(item.kind,item.data.id)]):scope;
  for(const item of bundle){
    const gaps=item.kind==='team'?teamVisibilityGaps(item.data.members,scope,pendingIds):reviewedExpertVisibilityGaps(item.data.id,itemScope(item));
    if(gaps.length)return '可见范围未覆盖关联资产：'+gaps.join('、');
  }
  const oldMeta=clone(meta),oldVersions=clone(versions),numbers={};
  for(const item of bundle){const id=key(item.kind,item.data.id);numbers[id]=bumpVersion(latest(id)?.version);}
  for(const item of bundle){
    const data=clone(item.data),id=key(item.kind,data.id),number=numbers[id],effectiveScope=itemScope(item);
    if(item.kind==='team')for(const memberId of data.members||[]){const expertId=key('expert',memberId);if(!numbers[expertId]&&!(meta[expertId]?.status==='online'&&active(expertId))){meta=oldMeta;versions=oldVersions;return '引用的成员尚未发布，无法发布智能体团队';}}
    delete data.memberRefs;
    meta[id]={kind:item.kind,id:data.id,code:data.code,source:'tenant',tenantId:data.tenantId,status:'online',activeVersion:number,pendingVersion:'',modified:now(),editor:options.auto?'自动审核':'平台管理员',scope:effectiveScope.scope,spaces:effectiveScope.scope==='workspace'?effectiveScope.spaces:[],publisherId:publisher.id||'',publisherName:publisher.name||''};
    (versions[id]||(versions[id]=[])).push({version:number,data,note,at:now(),author:data.by,operator:cvCurrentUserName()});
  }
  if(!persist([reviewEntry])){meta=oldMeta;versions=oldVersions;return '保存失败，发布内容保持原样，请重试';}
  const reviewItems=bundle.some(item=>item.kind==='team')?bundle.filter(item=>item.kind==='team'):bundle;
  for(const item of bundle)autoUpgradeRecruitedAssets(new Map([[key(item.kind,item.data.id),numbers[key(item.kind,item.data.id)]]]));
  for(const item of reviewItems){
    const id=key(item.kind,item.data.id);
    if(scope.scope==='workspace'&&scope.spaces.length){
      syncSpaceJoinReviewsForAsset(id,scope.spaces);
      enqueueSpaceJoinReviews({assetKey:id,kind:item.kind,assetId:item.data.id,assetName:item.data.name,version:numbers[id],spaces:scope.spaces,submitter:publisher.name||cvCurrentUserName(),note,spaceVersion:spaceAssetVersion});
    }else{
      clearSpaceJoinReviewsForAsset(id);
    }
  }
  renderCards();return '';
}
