import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import * as capabilities from '../src/scripts/features/collab/capability-config.js';

const storage=new Map();
let storageReads=0,catalogReads=0;
globalThis.localStorage={getItem:key=>{storageReads++;return storage.get(key)??null;},setItem:(key,value)=>storage.set(key,value)};
globalThis.document=new EventTarget();
const project={id:'space',tenantId:'tenant',workspaces:Array.from({length:10},(_,i)=>({id:'ws-'+i}))};
let catalog=[
  ...Array.from({length:24},(_,i)=>({key:'expert:e'+i,kind:'expert',version:'1.0.0',scope:'tenant',data:{id:'e'+i,name:'智能体'+i,desc:'配置'.repeat(1000)}})),
  ...Array.from({length:6},(_,i)=>({key:'team:t'+i,kind:'team',version:'1.0.0',scope:'tenant',data:{id:'t'+i,name:'团队'+i,members:['e'+i,'e'+(i+6),'e'+(i+12)]}})),
];
capabilities.setCapabilityCatalog(()=>{catalogReads++;return structuredClone(catalog);});
for(const workspace of project.workspaces)assert.equal(capabilities.capabilitySave(project,workspace.id,{keys:['team:t0','team:t1','expert:e0'],defaultKey:'team:t0'}),'');
const tasks=Array.from({length:60},(_,i)=>({project:project.id,workspaceId:'ws-'+(i%10),teamId:'t'+(i%2)}));
function renderReadWorkload(){
  const results=tasks.map(task=>capabilities.capabilityTaskEntry(task,project));
  for(const workspace of project.workspaces){
    const rows=capabilities.capabilityOptions(project,workspace.id);
    results.push(...rows.map(row=>({key:row.key,allowed:capabilities.capabilityCanInstall(row,project,workspace.id)})));
  }
  return results;
}
function measure(callback){
  storageReads=0;catalogReads=0;
  const start=performance.now(),value=callback();
  return {value,storageReads,catalogReads,ms:performance.now()-start};
}
const ordinary=measure(renderReadWorkload);
const batched=measure(()=>capabilities.withCapabilityReadSnapshot(renderReadWorkload));
assert.deepEqual(batched.value,ordinary.value,'batching preserves all task versions, member snapshots and install permissions');
assert.equal(batched.storageReads,1,'one render reads the space records once');
assert.equal(batched.catalogReads,1,'one render generates the asset catalog once');
assert.ok(ordinary.storageReads>batched.storageReads&&ordinary.catalogReads>batched.catalogReads);

// A new user action must never reuse stale visibility or versions from the prior render.
catalog=catalog.map(row=>({...row,scope:'workspace',spaces:['space:ws-1']}));
assert.equal(capabilities.withCapabilityReadSnapshot(()=>capabilities.capabilityCanInstall(ordinary.value[0],project,'ws-0')),false);
assert.equal(capabilities.withCapabilityReadSnapshot(()=>capabilities.capabilityCanInstall(ordinary.value[0],project,'ws-1')),true);
assert.throws(()=>capabilities.withCapabilityReadSnapshot(()=>{capabilities.capabilityCatalog(project);throw new Error('render-failed');}));
catalogReads=0;
capabilities.withCapabilityReadSnapshot(()=>{
  capabilities.capabilityCatalog(project);
  capabilities.withCapabilityReadSnapshot(()=>capabilities.capabilityCatalog(project));
});
assert.equal(catalogReads,1,'nested rendering shares the batch without leaking a failed prior render');
capabilities.withCapabilityReadSnapshot(()=>{
  assert.ok(capabilities.capabilityList(project,'ws-1').entries.length);
  assert.equal(capabilities.capabilitySave(project,'ws-1',{keys:[],defaultKey:''}),'');
  assert.equal(capabilities.capabilityList(project,'ws-1').entries.length,0,'writes invalidate the current read batch');
});
console.log(JSON.stringify({scenario:'60个任务、10个空间、30项资产，同一渲染读取任务版本与安装权限',before:{storageReads:ordinary.storageReads,catalogReads:ordinary.catalogReads,ms:+ordinary.ms.toFixed(2)},after:{storageReads:batched.storageReads,catalogReads:batched.catalogReads,ms:+batched.ms.toFixed(2)},freshness:'跨渲染范围变更、嵌套调用、异常退出与写入失效验证通过'},null,2));
