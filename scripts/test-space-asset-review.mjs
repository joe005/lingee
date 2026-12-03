import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as capabilities from '../src/scripts/features/collab/capability-config.js';
import * as scope from '../src/scripts/features/expert/visibility-scope.js';
import * as reviews from '../src/scripts/features/expert/space-join-review.js';
import * as versions from '../src/scripts/features/expert/versioning.js';
import * as reviewState from '../src/scripts/features/expert/review-state.js';

// Run production workflows with storage and DOM boundaries replaced; no browser or personal data.
const storage=new Map(),nodes=new Map(),timers=[];
globalThis.localStorage={getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,String(value)),removeItem:key=>storage.delete(key)};
globalThis.sessionStorage={getItem:()=> 'signed-in'};
globalThis.document=new EventTarget();
document.querySelectorAll=()=>[];
globalThis.CustomEvent=class extends Event{constructor(type,options={}){super(type);this.detail=options.detail;}};
function $(selector){
  if(!nodes.has(selector))nodes.set(selector,{value:'',checked:false,textContent:'',innerHTML:'',dataset:{},classList:{toggle(){},add(){},remove(){},contains:()=>true},remove(){},prepend(){},focus(){},addEventListener(){},querySelectorAll:()=>[]});
  return nodes.get(selector);
}
function load(file,deps,expose){
  const source=readFileSync(new URL('../src/scripts/features/'+file,import.meta.url),'utf8')
    .replace(/^import .*;\n/gm,'').replace(/^export \{.*\}(?: from .*?)?;\n/gm,'').replace(/\bexport /g,'');
  return new Function(...Object.keys(deps),source+'\nreturn '+expose)(...Object.values(deps));
}
let user='alice',appliedExperts=[],visibilityChoice={scope:'workspace',spaces:['space:a','space:b']};
const notices=[],fields=[];
let confirmRemoval=true;
let visibleSpaceReads=0;
const p={id:'space',tenantId:'T',name:'研发',workspaces:[{id:'a'},{id:'b'},{id:'c'}]};
const login={getLoginAccount:()=>user,getLoginPersonId:()=>user,getPlatformIdentity:()=>({role:'tenant',tenantId:'T'}),LOGIN_KEY:'login'};
const local=load('expert/local-install-state.js',login,'{localAssetStorageKey,readLocalAssetInstalls,writeLocalAssetInstalls,requiredLocalPackages,localAssetInstallError,isLocalAssetInstalled}');
const uiVisibility=load('expert/visibility.js',{...scope,xesc:String},'{normalizeVisibility,visibilityFieldHtml,visibilityDetailLabel,visibilityLabel,visibilityTooltip,visibilitySpaceName,visibilityCovers,sameVisibility}');
const visibility={...scope,...uiVisibility,
  visibilitySpaces:()=>['a','b','c'].map(id=>({id:'space:'+id,name:id})),
  visibilityFieldHtml:(value,legend,options)=>{fields.push({value:structuredClone(value),options:structuredClone(options)});return '<fieldset></fieldset>';},
  bindVisibilityField(){},validateVisibilityField:()=>structuredClone(visibilityChoice),visibilityError:(body,error)=>notices.push(error)};
const EX={m:{id:'m',name:'成员',mine:true,ownerId:'alice',modes:['dev'],skills:[],desc:'成员初版'}};
const deps={...capabilities,...scope,...reviews,...versions,...reviewState,...local,...visibility,...login,
  EX,EXPERTS:[],MY_EXPERTS:[],PRESET_TEAMS:[],TEAMS:[],AV_KEYS:[],activePick:{},clearPick(){},
  visibleSpaceItems:()=>{visibleSpaceReads++;return [[p,'a'],[p,'b'],[p,'c']];},CV_PROJECTS:[p],CV_WORKSPACES:[{id:'T'}],cvWorkspace:'T',cvWorkspaceName:()=> '企业',cvCanAccessWorkspace:()=>true,cvCurrentUserName:()=>user,
  setBuiltinExperts:rows=>{appliedExperts=rows;},setBuiltinTeams(){},cvRenderExperts(){},renderExpertGrid(){},renderExpertChips(){},
  assetReferences:()=>[],assetDeleteReferences:()=>[],removeAssetSpaceReferences(){},nextAssetIdentity:(kind,id)=>({id,code:id}),
  platformExpertSkills:data=>data.desc||'',platformTeamFields:()=>'',platformTeamMembers:()=>'',
  countAssetReviews:()=>0,renderAssetReviewCards:()=>'',openAssetReview(){},rejectedReviewEntries:()=>[],mergeVersionHistory:()=>'',
  getLoginPeople:()=>[],tkGetTasks:()=>[],xav:()=>'',xesc:String,$,$$:()=>[],toast:message=>notices.push(message),requestDeleteConfirmation:async()=>confirmRemoval,
  setCloudAssetProviders(){},showView(){},upgradeIcon:'',setTimeout:fn=>{timers.push(fn);},
};
const platform=load('expert/platform-admin.js',deps,`{
  publishedAssetVisibility,publishReviewedBundle,publishedExpertRef,teamVisibilityGaps,reviewedExpertVisibilityGaps,
  assetReviewDialog,assetReviewClose,canViewPlatformReview,canApprovePlatformReview,nextReviewVersion,currentPublishedVersion,reviewVersionHistory,exportReviewSnapshot,
  cloudCatalog,editVisibility,openCloudAssetDetail,automaticUpdateRows,scheduleAutoUpdate,applyInstalled,installWorkspaceAsset,
  confirm:()=>dialogConfirm, state:()=>({meta,versions,installed}),
  setInstalled:value=>{installed=value;writeLocalAssetInstalls(value);}
}`);
const submit=load('expert/asset-review.js',{...deps,...platform,reviews:reviewState.readAssetReviews,assetOwnerKey:()=>user},'{submitAssetForReview}');
const spaceUi=load('collab/capability-settings.js',{...deps,tkCurrentUserId:()=>user,layerOf:()=> 'shared',assetPublishedVisibility:platform.publishedAssetVisibility},'{workspaceInstallCandidates}');
const team={id:'delivery',name:'交付团队',ownerId:'alice',members:['m'],leadId:'m',stageMembers:{dev:['m']}};
const submitTeam=async()=>{submit.submitAssetForReview('team',team);$('#assetReviewNote').value='发布团队';await platform.confirm()();};
await submitTeam();
let all=reviews.readSpaceJoinReviews();
assert.equal(all.length,2,'each selected space receives one request');
assert.ok(all.every(row=>row.kind==='team'),'bundled members never generate independent requests');
assert.equal(reviewState.readAssetReviews().length,1,'team and bundled members share one enterprise submission');
const teamKey='team:tenant-T-delivery',memberKey='expert:tenant-T-m';
assert.equal(platform.state().versions[teamKey][0].data.stageMembers.dev[0],'tenant-T-m','stage references use published member identity');
assert.equal(capabilities.capabilitySave(p,'a',{keys:[teamKey],defaultKey:teamKey}),'','team joins with dependencies without separate member additions');
assert.equal(capabilities.capabilityList(p,'a').entries.length,1,'dependency is not independently added to space');
platform.setInstalled({[teamKey]:'1.0.0',[memberKey]:'1.0.0'});

// Consecutive publications replace pending targets; spaces retain the version they accepted.
EX.m.desc='成员第二版';team.name='交付团队第二版';await submitTeam();
EX.m.desc='成员第三版';team.name='交付团队第三版';await submitTeam();
all=reviews.pendingSpaceJoinReviews('space:a');
assert.equal(all.length,1);
assert.equal(all[0].action,'update');
assert.equal(all[0].version,'1.0.2');
assert.equal(reviews.pendingSpaceJoinReviews('space:b').length,1);
assert.equal(capabilities.capabilityList(p,'a').entries[0].version,'1.0.0','publishing never silently changes the accepted version');
platform.openCloudAssetDetail('team','tenant-T-delivery');
assert.ok($('#platformDialogBody').innerHTML.includes('交付团队第三版'),'pending detail reads cloud data even when local installation is older');
assert.ok($('#platformDialogBody').innerHTML.includes('V1.0.2'));
const beforeDisabledUpdate=visibleSpaceReads;
assert.deepEqual(platform.automaticUpdateRows(),[],'force update defaults off');
assert.equal(visibleSpaceReads,beforeDisabledUpdate,'disabled force update performs no space scans');
localStorage.setItem('lingee.asset-update-settings.v1',JSON.stringify({'tenant:T':{expert:true,team:true}}));
assert.deepEqual(platform.automaticUpdateRows(),[],'force update cannot bypass a space update awaiting approval');
assert.equal(capabilities.capabilitySave(p,'a',{keys:[teamKey],defaultKey:teamKey,preserveVersions:true,upgradeKeys:[teamKey]}),'');
reviews.resolveSpaceJoinReview(all[0].id,'approved',user);
assert.equal(capabilities.capabilityList(p,'a').entries[0].version,'1.0.2','approval uses current cloud version');
assert.ok(platform.automaticUpdateRows().some(row=>row.id===teamKey&&row.row.version==='1.0.2'));
platform.scheduleAutoUpdate();while(timers.length)timers.shift()();
assert.equal(platform.state().installed[teamKey],'1.0.2');
assert.equal(platform.state().installed[memberKey],'1.0.2');
assert.ok(local.isLocalAssetInstalled(capabilities.capabilityList(p,'a').entries[0]),'forced update caches the accepted team and member packages');
localStorage.setItem('lingee.asset-update-settings.v1',JSON.stringify({'tenant:T':{expert:false,team:false}}));
assert.deepEqual(platform.automaticUpdateRows(),[],'cloud switch off stops automatic replacements');

// Cloud scope changes revoke new offers, not installed copies or running snapshots.
const installedBefore=structuredClone(local.readLocalAssetInstalls());
const pinned=capabilities.capabilityList(p,'a').entries[0];
const task={project:'space',workspaceId:'a',teamId:'tenant-T-delivery'};
const snapshot=capabilities.capabilityTaskSnapshot(task,p);
visibilityChoice={scope:'workspace',spaces:['space:b']};
platform.editVisibility(teamKey);await platform.confirm()();platform.applyInstalled();
assert.deepEqual(local.readLocalAssetInstalls(),installedBefore,'removing a space never uninstalls local copies');
assert.ok(appliedExperts.some(row=>row.id==='tenant-T-m'),'installed member remains locally usable');
assert.equal(capabilities.capabilityCanInstall(pinned,p,'a'),false,'revoked space cannot offer new installation');
assert.ok(!spaceUi.workspaceInstallCandidates('team').some(row=>row.key===teamKey),'More does not offer revoked snapshots from saved space records');
assert.equal(capabilities.capabilityTaskEntry(task,p),null,'removed space relationship no longer offers the asset for new tasks');
assert.equal(capabilities.capabilityOwn(p,'a').defaultKey,'','removed default executor is cleared');
assert.equal(capabilities.capabilityTaskSnapshot({...task,executorSnapshot:snapshot},p),snapshot,'running task retains its original snapshot');
team.desc='范围调整后的内容更新';
submit.submitAssetForReview('team',team);
assert.deepEqual(fields.at(-1).value.spaces,['space:b'],'resubmission reads cloud scope instead of historical spaces');
assert.equal(fields.at(-1).options.readOnly,true,'all scope controls are read-only after publication');
const staleConfirm=platform.confirm();
const cloud=JSON.parse(localStorage.getItem('lingee.platform.meta.v1'));cloud[teamKey].spaces=['space:a'];localStorage.setItem('lingee.platform.meta.v1',JSON.stringify(cloud));
staleConfirm();
assert.ok($('#assetReviewError').textContent.includes('云端范围或版本已变化'),'concurrent admin changes require reconfirmation');
assert.deepEqual(fields.at(-1).value.spaces,['space:a']);

const pendingB=reviews.pendingSpaceJoinReviews('space:b')[0];
if(pendingB){
  const duplicates=reviews.readSpaceJoinReviews();duplicates.push({...pendingB,id:'legacy-duplicate'});
  localStorage.setItem(reviews.SPACE_JOIN_REVIEW_KEY,JSON.stringify(duplicates));
  assert.equal(reviews.pendingSpaceJoinReviews('space:b').length,1,'legacy duplicate requests are shown once');
  reviews.resolveSpaceJoinReview('legacy-duplicate','rejected',user);
  assert.equal(reviews.pendingSpaceJoinReviews('space:b').length,0,'rejecting a duplicate does not resurrect older pending items');
}

const beforeLegacy=localStorage.getItem('lingee.platform.meta.v1');
assert.ok(platform.publishReviewedBundle([], '',null,{scope:'workspace',spaces:[]},{auto:true}).includes('升级客户端'));
assert.equal(localStorage.getItem('lingee.platform.meta.v1'),beforeLegacy,'legacy client invalid submission never changes cloud data');
assert.ok(scope.visibilityVisibleInSpace({scope:'workspace',spaces:[]},'space:c'),'stored legacy all-space assets remain readable');
assert.ok(local.isLocalAssetInstalled(pinned),'cached old packages survive scope changes');
// Read-only presentation and submit boundary both prevent authors changing published scope.
assert.ok(uiVisibility.visibilityFieldHtml({scope:'workspace',spaces:['space:a']},'可见范围',{readOnly:true}).includes(' disabled'));
assert.ok(!uiVisibility.visibilityFieldHtml({scope:'workspace',spaces:['space:a']},'可见范围',{readOnly:true}).includes('type="search"'));
visibilityChoice={scope:'tenant',spaces:[]};
$('#assetReviewNote').value='更新内容';staleConfirm();
assert.deepEqual(platform.publishedAssetVisibility('team','tenant-T-delivery').spaces,['space:a'],'submitted form values cannot override inherited cloud scope');
const unchangedCount=reviewState.readAssetReviews().length;
submit.submitAssetForReview('team',team);
assert.equal(reviewState.readAssetReviews().length,unchangedCount);
assert.ok(notices.at(-1).includes('内容未修改'),'unchanged published content cannot append spaces through author submission');

// The enterprise admin expands scope without publishing a version; member coverage is enforced.
const beforeAdminVersion=platform.publishedAssetVisibility('team','tenant-T-delivery').version;
visibilityChoice={scope:'workspace',spaces:['space:a','space:b','space:c']};
platform.editVisibility(teamKey);await platform.confirm()();
assert.ok(notices.at(-1).includes('以下成员'),'team scope cannot silently expand member scope');
assert.deepEqual(platform.publishedAssetVisibility('team','tenant-T-delivery').spaces,['space:a']);
platform.editVisibility(memberKey);await platform.confirm()();
platform.editVisibility(teamKey);await platform.confirm()();
assert.equal(platform.publishedAssetVisibility('team','tenant-T-delivery').version,beforeAdminVersion);
assert.equal(reviews.pendingSpaceJoinReviews('space:c').filter(row=>row.assetKey===teamKey).length,0,'admin addition does not create a join request');
assert.equal(capabilities.capabilityList(p,'c').entries.find(row=>row.key===teamKey)?.version,beforeAdminVersion,'new space directly pins the current published version');
visibilityChoice={scope:'tenant',spaces:[]};
platform.editVisibility(teamKey);await platform.confirm()();
assert.ok(notices.at(-1).includes('以下成员'),'full-tenant team requires full-tenant members');
platform.editVisibility(memberKey);await platform.confirm()();
EX.m.desc='全员成员的新内容';team.desc='成员更新仍保留各自范围';
await submitTeam();
assert.equal(platform.publishedAssetVisibility('expert','tenant-T-m').scope,'tenant','bundled member content update preserves its own broader scope');
const beforeFullVersion=platform.publishedAssetVisibility('team','tenant-T-delivery').version;
const savedSpaces=localStorage.getItem(capabilities.CAPABILITY_KEY);
const savedInstalls=structuredClone(local.readLocalAssetInstalls());
platform.editVisibility(teamKey);await platform.confirm()();
assert.equal(platform.publishedAssetVisibility('team','tenant-T-delivery').scope,'tenant');
assert.deepEqual(platform.publishedAssetVisibility('team','tenant-T-delivery').spaces,[]);
assert.equal(platform.publishedAssetVisibility('team','tenant-T-delivery').version,beforeFullVersion);
assert.equal(localStorage.getItem(capabilities.CAPABILITY_KEY),savedSpaces,'scope conversion preserves space assignments and settings');
assert.deepEqual(local.readLocalAssetInstalls(),savedInstalls);
assert.ok(!reviews.readSpaceJoinReviews().some(row=>row.assetKey===teamKey&&row.status==='pending'));
team.desc='全员范围下的新版本';submit.submitAssetForReview('team',team);
assert.equal(fields.at(-1).value.scope,'tenant');assert.equal(fields.at(-1).options.readOnly,true);
visibilityChoice={scope:'workspace',spaces:['space:b']};$('#assetReviewNote').value='提交新版';await platform.confirm()();
assert.equal(reviewState.readAssetReviews().at(-1).visibility.scope,'tenant');
assert.equal(reviewState.readAssetReviews().at(-1).status,'pending','full-tenant content updates still require enterprise review');

// Production More renderer: multiple space references merge with the tenant asset into one card.
const market=load('collab/expert-market.js',{...deps,layerOf:()=> 'shared',layerVisible:()=>true,assetSourceBadge:()=>'',UNLISTED_EXPERT_IDS:new Set()},'{cloudCardsHtml,setCloudAssetProviders,setWorkspaceMoreInstall}');
for(const kind of ['expert','team']){
  const assetKey=kind==='team'?teamKey:memberKey;
  const entry=platform.cloudCatalog().find(row=>row.key===assetKey);
  market.setWorkspaceMoreInstall(()=>({tag:'<span>空间</span>',button:'SPACE_INSTALL',version:'1.0.0'}),()=>[{...entry,installed:'local'},{...entry,installed:'local'}]);
  market.setCloudAssetProviders({catalog:()=>[{...entry,installed:''},{...entry,installed:''}]});
  let html=market.cloudCardsHtml(kind,'');
  assert.equal(html.split('data-asset-key="'+assetKey+'"').length-1,1);
  assert.ok(html.includes('>添加</button>'),'space assignment does not imply local installation');
  assert.ok(!html.includes('>空间<')&&!html.includes('SPACE_INSTALL'),'full-tenant asset no longer uses space badge or ordinary space install action');
  market.setCloudAssetProviders({catalog:()=>[{...entry,installed:'1.0.0'}]});
  html=market.cloudCardsHtml(kind,'');
  assert.ok(html.includes(' disabled')&&html.includes('>已添加</button>'));
  assert.ok(!html.includes('data-market-install='),'already installed asset cannot be added twice');
}
// Cancellation and write failure must preserve scope, assignments, pending reviews, and local installs.
visibilityChoice={scope:'workspace',spaces:['space:a']};
const beforeCancel=new Map(storage);
confirmRemoval=false;platform.editVisibility(teamKey);await platform.confirm()();
assert.deepEqual(storage,beforeCancel,'canceling removal changes nothing');
confirmRemoval=true;
const originalWrite=localStorage.setItem;
let failOnce=true;
localStorage.setItem=(key,value)=>{if(key===reviews.SPACE_JOIN_REVIEW_KEY&&failOnce){failOnce=false;throw new Error('模拟存储失败');}originalWrite(key,value);};
platform.editVisibility(teamKey);await platform.confirm()();
localStorage.setItem=originalWrite;
assert.deepEqual(storage,beforeCancel,'failed review write rolls back scope and space relationships');
assert.ok(notices.at(-1).includes('保存失败'));
platform.editVisibility(teamKey);await platform.confirm()();
assert.equal(capabilities.capabilityOwn(p,'b').entries.some(row=>row.key===teamKey),false);
assert.equal(capabilities.capabilityOwn(p,'c').entries.some(row=>row.key===teamKey),false);
assert.deepEqual(local.readLocalAssetInstalls(),savedInstalls);
const preservedA=structuredClone(capabilities.capabilityOwn(p,'a'));
visibilityChoice={scope:'workspace',spaces:['space:a','space:c']};
platform.editVisibility(teamKey);await platform.confirm()();
assert.deepEqual(capabilities.capabilityOwn(p,'a'),preservedA,'existing space version, default, and configuration remain untouched');
assert.equal(capabilities.capabilityOwn(p,'c').entries.find(row=>row.key===teamKey)?.version,beforeFullVersion,'re-added space receives the current version without review');
assert.ok(!reviews.pendingSpaceJoinReviews('space:c').some(row=>row.assetKey===teamKey));
assert.equal(capabilities.capabilityTaskSnapshot({...task,executorSnapshot:snapshot},p),snapshot);
console.log('指定空间审核验证通过：作者提交审核、管理员直接加入/移除/重新加入、已有版本保留、取消与失败回滚、团队范围、本机及任务快照保留、更多去重。');
