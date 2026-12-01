import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { bumpVersion } from '../src/scripts/features/expert/versioning.js';
import { assetDeleteReferences, nextAssetIdentity } from '../src/scripts/features/expert/asset-deletion.js';

const asset = {kind:'expert',id:'tenant-ws-agent',tenantId:'ws',status:'offline',activeVersion:'1.0.0'};
const row = (data, version = '1.0.0') => ({version,data});
function fixture() {
  return {asset,meta:{['expert:'+asset.id]:{...asset}},versions:{},reviews:[],capabilities:{},tasks:[],spaces:[]};
}
test('blocks current and draft team references, but ignores historical versions and deleted teams', () => {
  const state=fixture();
  state.meta['team:active']={kind:'team',id:'active',status:'offline',activeVersion:'2.0.0',pendingVersion:'3.0.0'};
  state.versions['team:active']=[row({name:'历史',members:[asset.id]}),row({name:'当前',members:[]},'2.0.0'),row({name:'草稿',stageMembers:{build:[asset.id]}},'3.0.0')];
  assert.deepEqual(assetDeleteReferences(state).map(r=>r.name),['草稿']);
  state.meta['team:active'].pendingVersion='';
  assert.deepEqual(assetDeleteReferences(state),[]);
  state.meta['team:active'].activeVersion='1.0.0';state.meta['team:active'].status='deleted';
  assert.deepEqual(assetDeleteReferences(state),[]);
});
test('blocks pending review bundles without treating approved review history as live configuration', () => {
  const state=fixture();
  state.reviews=[{id:'pending',status:'pending',name:'审核中的团队',bundle:[{data:{members:[asset.id]}}]},{id:'history',status:'approved',bundle:[{data:{id:asset.id}}]}];
  assert.deepEqual(assetDeleteReferences(state).map(r=>r.id),['pending']);
});
test('lists direct, indirect and default executor space references with readable names', () => {
  const state=fixture();state.spaces=[{id:'s',name:'产品空间'},{id:'w',name:'应用开发'}];
  state.capabilities={'["s",""]':{entries:[{key:'expert:'+asset.id}]},'["s","w"]':{entries:[{kind:'team',experts:[{id:asset.id}]}]},'["other",""]':{defaultKey:'expert:'+asset.id}};
  assert.deepEqual(assetDeleteReferences(state).map(r=>r.name),['产品空间','产品空间 / 应用开发','other']);
});
test('blocks all unfinished task states including stage and snapshot references; preserves finished history', () => {
  const state=fixture();
  state.tasks=[
    {id:'planned',status:'planned',expertId:asset.id},
    {id:'running',status:'in_progress',executorSnapshot:{experts:[{id:asset.id}]}},
    {id:'review',status:'in_review',executionPlan:[{expertIds:[asset.id]}]},
    {id:'blocked',status:'blocked',executorSnapshot:{data:{},experts:[{id:asset.id}]}},
    {id:'done',status:'done',expertId:asset.id},
    {id:'cancelled',status:'cancelled',expertId:asset.id}
  ];
  assert.deepEqual(assetDeleteReferences(state).map(r=>r.id),['planned','running','review','blocked']);
});
test('a reused business code allocates a new identity while live generations keep their identity', () => {
  const state=fixture();state.meta['expert:'+asset.id].status='deleted';
  const identity=nextAssetIdentity('expert',asset.id,state.meta,()=> 'new');
  assert.deepEqual(identity,{id:asset.id+'-new',code:asset.id});
  assert.equal(state.meta['expert:'+asset.id].status,'deleted');
  state.meta['expert:'+identity.id]={...asset,...identity};
  assert.deepEqual(nextAssetIdentity('expert',asset.id,state.meta),identity);
  assert.deepEqual(nextAssetIdentity('expert',identity.id,state.meta),identity);
});

// Run the actual deletion handler without starting a browser. Only UI and storage are replaced.
const source=readFileSync(new URL('../src/scripts/features/expert/platform-admin.js',import.meta.url),'utf8').replace(/^import .*;\n/gm,'').replace(/\bexport /g,'');
function handlerHarness(options={}) {
  const state=fixture();state.versions['expert:'+asset.id]=[row({id:asset.id,name:'测试智能体'})];
  const storage=new Map([['lingee.platform.meta.v1',JSON.stringify(state.meta)],['lingee.platform.versions.v1',JSON.stringify(state.versions)],['installs',JSON.stringify({['expert:'+asset.id]:'1.0.0'})]]);
  const before=new Map(storage),messages=[];let confirmCount=0;
  const context={crypto,bumpVersion,normalizeVisibility:value=>value,setCloudAssetProviders(){},setCapabilityLocalChecker(){},setCapabilityCatalog(){},setPersonalAssets(){},localAssetInstallError(){},EXPERTS:[],PRESET_TEAMS:[],assetDeleteReferences,nextAssetIdentity,CAPABILITY_KEY:'capabilities',REVIEW_KEY:'reviews',LOGIN_KEY:'login',CV_WORKSPACES:[],CV_PROJECTS:[],
    localStorage:{getItem:key=>storage.get(key)??null,setItem:(key,value)=>{if(options.failWrite&&key==='lingee.platform.meta.v1')throw new Error('quota');storage.set(key,value);},removeItem:key=>storage.delete(key)},
    sessionStorage:{getItem:()=> 'signed-in'},getPlatformIdentity:()=>({role:'tenant',tenantId:'ws'}),getLoginAccount:()=> 'account',cvCurrentUserName:()=> '管理员',tkGetTasks:()=>state.tasks,
    $:()=>({dataset:{platformMode:'tenant'}}),toast:message=>messages.push(message),Event:class {},document:{dispatchEvent(){}},
    requestDeleteConfirmation:async()=>{confirmCount++;options.onConfirm?.({state,storage});return options.confirm!==false;},console};
  vm.createContext(context);
  vm.runInContext(source+"\nassetReviewClose=()=>{};renderCards=()=>{};showDeleteReferences=rows=>toast('references:'+rows.length);globalThis.removeAsset=deleteEnterpriseAsset;globalThis.visible=inScope;globalThis.publish=publishReviewedBundle;globalThis.load=()=>{meta=JSON.parse(localStorage.getItem(META_KEY));versions=JSON.parse(localStorage.getItem(VERSION_KEY));};",context);
  return {state,storage,before,messages,context,run:()=>context.removeAsset('expert:'+asset.id),confirmCount:()=>confirmCount};
}
test('cancel leaves asset and history unchanged',async()=>{
  const h=handlerHarness({confirm:false});await h.run();assert.deepEqual(h.storage,h.before);
});
test('deletion hides the asset and retains version data and local installation',async()=>{
  const h=handlerHarness();await h.run();
  const deleted=JSON.parse(h.storage.get('lingee.platform.meta.v1'))['expert:'+asset.id];
  assert.equal(deleted.status,'deleted');assert.equal(deleted.deletedBy,'管理员');assert.equal(h.context.visible(deleted),false);
  assert.equal(h.storage.get('lingee.platform.versions.v1'),h.before.get('lingee.platform.versions.v1'));
  assert.equal(h.storage.get('installs'),h.before.get('installs'));assert.match(h.messages.at(-1),/已删除/);
});
test('new references appearing during confirmation block deletion',async()=>{
  const h=handlerHarness({onConfirm:({state})=>{state.tasks.push({id:'new',status:'backlog',expertId:asset.id});}});await h.run();
  assert.deepEqual(h.storage,h.before);assert.equal(h.messages.at(-1),'references:1');
});
test('relisting during confirmation blocks deletion',async()=>{
  const h=handlerHarness({onConfirm:({state,storage})=>{state.meta['expert:'+asset.id].status='online';storage.set('lingee.platform.meta.v1',JSON.stringify(state.meta));}});await h.run();
  assert.equal(JSON.parse(h.storage.get('lingee.platform.meta.v1'))['expert:'+asset.id].status,'online');assert.match(h.messages.at(-1),/状态或权限已变化/);
});
test('failed storage write preserves the original asset and never reports success',async()=>{
  const h=handlerHarness({failWrite:true});await h.run();assert.deepEqual(h.storage,h.before);assert.match(h.messages.at(-1),/删除失败/);
});
test('unreadable references fail closed before confirmation',async()=>{
  const h=handlerHarness();h.storage.set('capabilities','not-json');await h.run();
  assert.equal(h.confirmCount(),0);assert.equal(h.storage.get('lingee.platform.meta.v1'),h.before.get('lingee.platform.meta.v1'));assert.match(h.messages.at(-1),/未删除/);
});

test('republishing a deleted code creates fresh version history and never revives the deleted identity',async()=>{
  const h=handlerHarness();await h.run();h.context.load();
  const bundle=[{kind:'expert',data:{id:asset.id,name:'新智能体',tenantId:'ws'}}];
  const result=h.context.publish(bundle,'重新发布',{name:'reviews',value:[]},{scope:'tenant'},{auto:true});
  assert.equal(result,'');
  const meta=JSON.parse(h.storage.get('lingee.platform.meta.v1'));
  const created=Object.values(meta).find(item=>item.status==='online');
  assert.ok(created);assert.notEqual(created.id,asset.id);assert.equal(created.code,asset.id);
  assert.equal(meta['expert:'+asset.id].status,'deleted');
  const versions=JSON.parse(h.storage.get('lingee.platform.versions.v1'));
  assert.equal(versions['expert:'+created.id][0].version,'1.0.0');
  assert.equal(versions['expert:'+asset.id][0].data.name,'测试智能体');
});
