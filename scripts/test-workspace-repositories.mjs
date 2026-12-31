import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as capabilities from '../src/scripts/features/collab/capability-config.js';
import * as repositories from '../src/scripts/features/collab/repository-config.js';
import * as tree from '../src/scripts/core/workspace-tree.js';
import * as git from '../src/scripts/core/git-url.js';
const storage = new Map();
globalThis.localStorage = {getItem:key=>storage.get(key) ?? null,setItem:(key,value)=>storage.set(key,value)};
globalThis.document = new EventTarget();
const p={id:'space',name:'费用报销',space:'manage',containsRd:true,repo:'https://Git.Example.com/Team/Expense.git/',baseBranch:'main',workspaces:[
  {id:'backend',name:'后端',parentId:''}, {id:'api',name:'API',parentId:''},
  {id:'legacy',name:'旧分支覆盖',parentId:'',baseBranch:'release/old'},
  {id:'archived',name:'归档',status:'archived',repo:'https://git.example.com/old/repo'},
]};
const q={id:'other',name:'支付业务',space:'manage',containsRd:true,repo:'https://git.example.com/Team/Expense',workspaces:[]};
const general={id:'meeting',name:'管理例会',space:'manage',repo:'https://git.example.com/Meeting/repo'};
let projects=[p,q,general],tasks=[],currentUser='tester';
const original=structuredClone(p);
const A={name:'expense-service',repo:p.repo,baseBranch:'main'}, B={name:'expense-web',repo:'https://git.example.com/Team/Web',baseBranch:'develop'};
const a=repositories.buildRepoIdentity(A.repo),b=repositories.buildRepoIdentity(B.repo);
assert.equal(a,'git.example.com/Team/Expense');
assert.notEqual(a,repositories.buildRepoIdentity('https://git.example.com/team/expense'));
assert.equal(repositories.buildRepoResolve(p,'api').repo,'','new workspace must not inherit');
assert.equal(repositories.buildRepoSave(p,'',{repositories:[A,B],defaultRepo:a}),true);
assert.deepEqual(p,original,'Build config must not mutate Manage data');
assert.equal(repositories.buildRepoList(p,'api').repositories.length,0);
assert.equal(repositories.buildRepoList(p,'api').source.id,'api');
assert.equal(repositories.buildRepoResolve(p,'legacy').baseBranch,'release/old','legacy branch override preserved');
assert.equal(repositories.buildRepoResolve(p,'legacy').repo,A.repo);
assert.equal(repositories.buildRepoSave(p,'backend',{repositories:[B],defaultRepo:b}),true);
assert.equal(repositories.buildRepoList(p,'api').repositories.length,0,'sibling changes do not populate another workspace');
assert.equal(repositories.buildRepoSave(p,'backend',{mode:'inherit'}),false);
assert.equal(repositories.buildRepoSave(p,'backend',{repositories:[]}),true);
assert.equal(repositories.buildRepoSave(p,'api',{repositories:[A,B],defaultRepo:b}),true);
assert.equal(repositories.buildRepoResolve(p,'api').key,b,'primary repository drives task fallback');
const source=readFileSync(new URL('../src/scripts/features/collab/local-dev/core.js',import.meta.url),'utf8');
const names=[...source.matchAll(/export (?:function|var) (\w+)/g)].map(m=>m[1]);
const dependencies={...repositories,...tree,...git,tkCurrentUserId:()=>currentUser,tkGetTasks:()=>tasks,tkGetPerson:()=>({name:'测试',account:'tester'}),tkProjectById:id=>projects.find(p=>p.id===id),tkProjectsForCurrentUser:()=>projects,tkScopeProjects:()=>projects,tkVisibleWorkspaces:p=>tree.wsFlatTree(p)};
const core=new Function(...Object.keys(dependencies),source.replace(/^import .*;\n/gm,'').replace(/\bexport /g,'')+'\nreturn {'+names.join(',')+'};')(...Object.values(dependencies));
assert.equal(core.ldMyDevProjects().length,2,'all repositories listed, even non-default ones');
assert.equal(core.ldMyDevProjects().find(r=>r.key===a).usages.length,4,'deduplicate repositories across active scopes');
let mine=core.ldMine();mine.auths['git.example.com']={username:'tester',source:'token',scopes:['read_repository','write_repository']};core.ldSaveMine(mine);
const envB=core.ldEnvironmentId(B),path=core.ldDefaultPath({...B,_repoResolved:true});
assert.equal(core.ldBindDir(envB,path,'auto'),true);
assert.equal(Object.keys(core.ldMine().repoBindings).length,1);
const executable={id:'task',code:'T1',project:p.id,workspaceId:'api',repositoryKey:b,status:'backlog',assignee:'tester',executionPlan:[{id:'dev',title:'编码实现',assigneeId:'tester',status:'pending'},{id:'test',title:'测试验证',assigneeId:'tester',status:'pending'}]};
tasks.push(executable);
assert.equal(repositories.buildTaskRepoConfig(executable,p).repo,B.repo,'task selects a non-default repository');
assert.ok(repositories.buildTaskRepoSelectionError({...executable,repositoryKey:''},p));
assert.ok(repositories.buildTaskRepoSelectionError({...executable,repositoryKey:'removed'},p));
const executionSource=readFileSync(new URL('../src/scripts/features/tasks-v2/task-execution.js',import.meta.url),'utf8');
const executionNames=[...executionSource.matchAll(/export function (\w+)/g)].map(m=>m[1]);
capabilities.setCapabilityCatalog(() => [{key:'team:repo-test',kind:'team',version:'1.0.0',data:{id:'repo-test',name:'仓库回归团队',members:[]}}]);
assert.equal(capabilities.capabilitySave(p,'',{mode:'independent',keys:['team:repo-test'],defaultKey:'team:repo-test'}),'');
assert.equal(capabilities.capabilityChange(p,'api','install','team:repo-test'),'');
executable.teamId='repo-test';
const executionDeps={...repositories,...capabilities,...core,prepareUpstreamArtifactsForStage:()=>({ok:true}),tkCurrentUserId:()=>currentUser,tkCurrentStageHandlerId:task=>task.assignee,tkCanViewTask:()=>true,tkProjectById:dependencies.tkProjectById,tkUpdateTask:(id,patch)=>Object.assign(tasks.find(task=>task.id===id),patch)};
const execution=new Function(...Object.keys(executionDeps),executionSource.replace(/^import .*;\n/gm,'').replace(/\bexport /g,'')+'\nreturn {'+executionNames.join(',')+'};')(...Object.values(executionDeps));
assert.equal(execution.startTaskStage(executable).ok,true);
assert.equal(executable.repoSnapshot.repoKey,b);
assert.equal(executable.repoSnapshot.baseBranch,'develop');
assert.equal(core.ldTaskDirectory(executable).workingDirectory,core.ldTaskDirectory(executable).taskDirectory);
assert.ok(core.ldCheckDir(envB,path+'-new'),'active task prevents rebinding');
assert.ok(repositories.buildTaskMoveError(executable,p,q,'',b));
assert.ok(repositories.buildTaskMoveError(executable,p,p,'api',a),'started task cannot switch repository');
assert.equal(repositories.buildTaskMoveError({...executable,repoSnapshot:null,status:'backlog',statusHistory:[]},p,q,'',a),'');
const ownSource=readFileSync(new URL('../src/scripts/features/collab/basic-settings-data.js',import.meta.url),'utf8');
const ownNames=[...ownSource.matchAll(/export function (\w+)/g)].map(m=>m[1]);
const ownDeps={...repositories,...core,gitRepoProblem:git.gitRepoProblem,tkGetTasks:()=>tasks,tkUpdateTask:executionDeps.tkUpdateTask,isSpaceManager:()=>true,canManageWs:()=>true};
const basic=new Function(...Object.keys(ownDeps),ownSource.replace(/^import .*;\n/gm,'').replace(/\bexport /g,'')+'\nreturn {'+ownNames.join(',')+'};')(...Object.values(ownDeps));
assert.ok(basic.basicSaveRepo(p,null,{repositories:[A,{...A,repo:'https://git.example.com/Team/Expense'}]}),'duplicate normalized repositories rejected');
assert.equal(basic.basicSaveRepo(p,null,{repositories:[A,{...B,baseBranch:'release/2'}],defaultRepo:a}),'');
assert.equal(executable.repoSnapshot.baseBranch,'develop','configuration changes cannot alter running task snapshot');
assert.equal(basic.basicSaveRepo(p,null,{repositories:[A],defaultRepo:a}),'');
assert.equal(repositories.buildRepoSave(p,'api',{repositories:[A],defaultRepo:a}),true);
assert.ok(repositories.buildTaskRepoSelectionError({...executable,repoSnapshot:null,status:'backlog'},p),'removed repository cannot fall back to default');
assert.equal(core.ldProjectStatus(core.ldTaskEnvironmentId(executable)).ready,true,'running task retains repository binding');
assert.equal(core.ldSettingsProjects().find(r=>r.repo===B.repo).unused,false);
executable.status='done';
assert.equal(core.ldSettingsProjects().find(r=>r.repo===B.repo).unused,true);
assert.equal(core.ldForgetRepoBinding(b),'');
assert.equal(core.ldMine().repoBindings[b],undefined);
currentUser='another';assert.equal(core.ldBindingFor(envB),null);
const setItem=localStorage.setItem;localStorage.setItem=()=>{throw new Error('quota')};
assert.equal(repositories.buildRepoSave(p,'',{repositories:[B]}),false);
localStorage.setItem=setItem;assert.equal(repositories.buildRepoList(p,'').repositories.length,1);
console.log('多仓库、工作区独立配置、默认仓库、兼容迁移、任务选择与实际启动、快照保护、移动限制、目录复用和保存失败回归通过');

// Render the actual settings states without launching a browser.
const viewSource=readFileSync(new URL('../src/scripts/features/collab/basic-settings.js',import.meta.url),'utf8');
let selectedScope={project:p.id,ws:''};
let canEdit=true, directoryReady=false, openedDirectory;
const handlers={};
const host={innerHTML:'',dataset:{},classList:{toggle(){}},querySelectorAll:()=>[],
  addEventListener(type,handler){ if (type === 'click') handlers.click=handler; }};
const viewDeps={...repositories,...tree,...core,ldBindingFor:()=>null,mgrCurrentPersonId:()=>currentUser,
  basicCanViewManagement:()=>canEdit,basicEditable:()=>canEdit,getSpaceScope:()=>selectedScope,wsProjectById:dependencies.tkProjectById,
  wsScopePath:(p,ws)=>p.name+' / '+(ws?.name || p.name),
  ldProjectStatus:()=>directoryReady ? {ready:true,key:'ready'} : {ready:false,authOk:false,key:'login',label:'未登录'},
  ldOpenSpaceDialog:(...args)=>{openedDirectory=args;},
  $:()=>null,initSelectDropdowns:selects=>assert.equal(selects.includes(null),false)};
const view=new Function(...Object.keys(viewDeps),viewSource.replace(/^import .*;\n/gm,'').replace(/\bexport /g,'')+'\nreturn {initBasicSettings,renderBasicSettings,setEditing:index=>{repoEditing=index;},setDraft:value=>{repoDraft=value;}};')(...Object.values(viewDeps));
view.initBasicSettings(host);
view.renderBasicSettings(host,'repo');
assert.ok(host.innerHTML.includes('expense-service'));
assert.ok(host.innerHTML.includes('data-cv-repo-add'));
assert.ok(host.innerHTML.includes('cv-repo-info')&&host.innerHTML.includes('仓库地址')&&host.innerHTML.includes('基准分支')&&host.innerHTML.includes('本机执行目录')&&host.innerHTML.includes('默认目录'),'repository cards show address, branch and working directory facts');
assert.ok(host.innerHTML.includes('基准分支')&&host.innerHTML.includes('cv-repo-icon'),'repository cards show the branch and a repository icon');
assert.ok(host.innerHTML.includes('data-cv-repo-local-dir'),'directory configuration opens from the repository card');
assert.ok(!host.innerHTML.includes('data-cv-repo-field="repo"'),'repository cards start in summary mode');
assert.ok(host.innerHTML.includes('data-cv-repo-edit'));
assert.ok(!host.innerHTML.includes('type="submit"'),'summary view has no outer Save button');
view.setEditing(0);view.renderBasicSettings(host,'repo');
assert.ok(host.innerHTML.includes('role="dialog"'),'edit opens a dialog');
assert.equal((host.innerHTML.match(/cv-repo-editor-actions/g)||[]).length,1,'only the editor has save actions');
assert.equal((host.innerHTML.match(/type="submit"/g)||[]).length,1,'the repository editor only saves shared settings');
assert.ok(!host.innerHTML.includes('data-cv-dir-mode'),'shared editing has no personal directory controls');
assert.ok(host.innerHTML.includes('data-cv-repo-field="repo"'),'repository fields belong to the editor');
view.setEditing(-1);view.renderBasicSettings(host,'repo');
assert.ok(!host.innerHTML.includes('主仓库') && !host.innerHTML.includes('默认仓库'));
assert.ok(!host.innerHTML.includes('cv-repo-info-banner'));
assert.ok(!host.innerHTML.includes('管理令牌'));
assert.ok(!host.innerHTML.includes('关联应用'));
selectedScope={project:p.id,ws:'api'};
canEdit=false;
view.renderBasicSettings(host,'repo');
assert.doesNotMatch(host.innerHTML, /data-cv-repo-(add|edit|remove|default)/, 'members cannot edit shared repositories');
assert.ok(host.innerHTML.includes('<h2>仓库</h2>') && host.innerHTML.includes('cv-repo-info')
  && host.innerHTML.includes('仓库地址') && host.innerHTML.includes('基准分支') && host.innerHTML.includes('cv-repo-provider'),
  'members see the same repository card details as managers');
view.renderBasicSettings(host,'members');
assert.ok(host.innerHTML.includes('<h2>仓库</h2>') && !host.innerHTML.includes('成员列表'),'members cannot open workspace membership settings directly');
view.renderBasicSettings(host,'agents');
assert.ok(host.innerHTML.includes('<h2>仓库</h2>'),'members cannot open workspace agent settings directly');
assert.match(host.innerHTML,/data-cv-repo-local-dir="[^"]+">初始化<\/button>/,'members can open initialization before signing in to Git');
const currentRepo = repositories.buildRepoList(p,'api').repositories[0];
const target = core.ldEnvironmentId({...currentRepo,spaceId:p.id,workspaceId:'api'});
const legacyPath = '~/repos/custom';
localStorage.setItem('lingee-repo-dir-pref-v1',JSON.stringify({[currentUser+'|'+target]:{mode:'existing',path:legacyPath}}));
const localButton = {dataset:{cvRepoLocalDir:currentRepo.key}};
await handlers.click({target:{closest:selector=>selector === '[data-cv-repo-local-dir]' ? localButton : null}});
assert.deepEqual(openedDirectory,[target,null,'existing',legacyPath],'member action opens the shared directory dialog and restores a previous directory choice');
directoryReady=true;
view.renderBasicSettings(host,'repo');
assert.match(host.innerHTML,/data-cv-repo-local-dir="[^"]+">修改本机目录<\/button>/,'members can reconfigure a ready local directory');
canEdit=true;
view.renderBasicSettings(host,'repo');
assert.ok(!host.innerHTML.includes('继承'));
assert.ok(host.innerHTML.includes('data-cv-repo-add'),'each workspace can add its own repositories');
repositories.buildRepoSave(p,'api',{repositories:[]});view.setDraft(null);view.renderBasicSettings(host,'repo');
assert.ok(!host.innerHTML.includes('暂无仓库'));
assert.ok(!host.innerHTML.includes('0 个仓库'));
assert.ok(host.innerHTML.includes('data-cv-repo-add'),'empty workspace starts with the add card');
assert.ok(!host.innerHTML.includes('data-cv-repo-inherit'));
assert.ok(!host.innerHTML.includes('代码子目录'));
console.log('仓库设置列表、无继承入口、独立空列表与共享下拉空值防护检查通过');

// Same repository, different long-lived directories; choices remain personal and task bindings stay fixed.
currentUser='tester';
repositories.buildRepoSave(p,'api',{repositories:[A],defaultRepo:a});
const scopeConfig={...A,spaceId:p.id,workspaceId:'api'};
const scopeTarget=core.ldEnvironmentId(scopeConfig);
const sharedTarget=core.ldEnvironmentId(A),sharedPath=core.ldDefaultPath({...A,_repoResolved:true});
assert.equal(core.ldBindDir(sharedTarget,sharedPath,'auto'),true);
assert.equal(core.ldBindingKey(scopeTarget),a,'workspaces reuse the default directory initially');
const independentKey='scope:'+core.ldScopeBindingKey({...scopeConfig,repoKey:a});
const independentTarget=core.ldEnvironmentId({...scopeConfig,bindingKey:independentKey});
const independentPath=core.ldDefaultPath(core.ldTargetProject(independentTarget));
assert.notEqual(independentPath,sharedPath);
assert.equal(core.ldBindDir(independentTarget,independentPath,'auto'),true);
assert.equal(core.ldBindingKey(scopeTarget),independentKey);
assert.equal(core.ldProjectStatus(scopeTarget).binding.path,independentPath);
assert.equal(core.ldProjectStatus(q.id).binding.path,sharedPath,'other workspace keeps shared directory');
assert.equal(Object.values(core.ldMine().repoBindings).filter(binding=>binding.repoKey===a).length,2);
const independentTask={teamId:'repo-test',id:'independent-task',code:'T3',project:p.id,workspaceId:'api',repositoryKey:a,status:'backlog',assignee:'tester',executionPlan:[{id:'dev',title:'编码',assigneeId:'tester',status:'pending'}]};
tasks.push(independentTask);
assert.equal(execution.startTaskStage(independentTask).ok,true);
assert.equal(core.ldTaskDirectory(independentTask).bindingKey,independentKey);
assert.equal(core.ldTaskDirectory(independentTask).repositoryDirectory,independentPath);
assert.equal(core.ldCheckDir(sharedTarget,sharedPath+'-new'),'','independent task must not lock unrelated shared copy');
assert.ok(core.ldCheckDir(independentTarget,independentPath+'-new'));
assert.ok(core.ldAssignScopeDirectory(scopeTarget,a),'active scope cannot switch directories');
assert.ok(core.ldCheckDir(core.ldEnvironmentId({...scopeConfig,bindingKey:'another-copy'}),sharedPath+'-third'),'initializing another copy must not bypass scope lock');
assert.ok(core.ldForgetRepoBinding(independentKey));
let personal=core.ldMine();personal.scopeBindings[core.ldScopeBindingKey({...scopeConfig,repoKey:a})]=a;core.ldSaveMine(personal);
assert.equal(core.ldBindingKey(core.ldTaskEnvironmentId(independentTask)),independentKey,'existing task uses pinned directory even if preference changes');
assert.equal(core.ldBindingKey(scopeTarget),a,'new tasks use current scope preference');
assert.ok(core.ldSettingsProjects().find(row=>row.bindingKey===independentKey));
independentTask.status='done';
assert.equal(core.ldAssignScopeDirectory(scopeTarget,independentKey),'');
assert.equal(core.ldActiveEnvironments().some(row=>row.bindingKey===independentKey),true);
assert.equal(core.ldAssignScopeDirectory(scopeTarget,a),'');
assert.equal(core.ldSettingsProjects().find(row=>row.bindingKey===independentKey).unused,true);
assert.equal(core.ldForgetRepoBinding(independentKey),'');
assert.ok(core.ldMine().repoBindings[a],'cleanup removes only selected binding, not shared copy');
currentUser='another-user';assert.equal(core.ldBindingKey(scopeTarget),a);
assert.equal(core.ldBindingFor(scopeTarget),null,'other users do not inherit private directory choices');
console.log('独立目录、默认复用、范围选择、任务目录冻结、按目录加锁与个人隔离回归通过');

// A different folder can be pasted or selected from the picker and only becomes active after reinitialization.
currentUser='tester';
const spaceFormSource=readFileSync(new URL('../src/scripts/features/collab/local-dev/space-form.js',import.meta.url),'utf8');
let tick, finish;
const formDeps={...core,LD_ICONS:{},ldReadonlyRepoHtml:()=>'',ldInitProgressHtml:()=>'',toast:()=>{},
  ldJobOf:()=>null,ldJobSet:()=>{},ldJobRemove:()=>{},
  setInterval:callback=>{tick=callback;return 1;},clearInterval:()=>{},setTimeout:callback=>{finish=callback;}};
const spaceForm=new Function(...Object.keys(formDeps),spaceFormSource.replace(/^import .*;\n/gm,'').replace(/\bexport /g,'')
  +'\nreturn {ldNewSpaceForm,ldSpaceFormHtml,ldSpaceFormClick,ldSpaceFormTarget,ldRunSpaceInit};')(...Object.values(formDeps));
const form=spaceForm.ldNewSpaceForm(scopeTarget);
const originalPath=core.ldBindingFor(scopeTarget).path;
form.mode='existing';
const directoryHtml=spaceForm.ldSpaceFormHtml(form);
assert.match(directoryHtml, /type="text"/);
assert.match(directoryHtml, /data-ld-form-path/);
assert.match(directoryHtml, /data-ld-form-browse/);
assert.equal(spaceForm.ldSpaceFormClick(form,{closest:selector=>selector === '[data-ld-form-browse]' ? {} : null}),true);
assert.match(spaceForm.ldSpaceFormHtml(form), /data-ld-form-folder="0"/);
const folderButton={dataset:{ldFormFolder:'0'}};
assert.equal(spaceForm.ldSpaceFormClick(form,{closest:selector=>selector === '[data-ld-form-folder]' ? folderButton : null}),true);
const chosenPath=spaceForm.ldSpaceFormTarget(form);
assert.notEqual(chosenPath,originalPath);
assert.equal(core.ldValidateDirPath(chosenPath), '');
let completed=false;
assert.equal(spaceForm.ldRunSpaceInit(form,{render:()=>{},done:()=>{completed=true;}}),true);
assert.equal(core.ldBindingFor(scopeTarget).path,originalPath,'selecting or starting initialization must not replace the previous binding');
for (let step=0;step<12;step++) tick();
finish();
assert.equal(completed,true);
assert.equal(core.ldBindingFor(scopeTarget).path,chosenPath);
assert.ok(core.ldBindingFor(scopeTarget).initializedAt);

// Windows & macOS pasted path normalization and validation.
assert.equal(core.ldNormalizeDirPath('  "/Users/kingdee/My Project/"  ','mac'),'/Users/kingdee/My Project');
assert.equal(core.ldNormalizeDirPath('/Users/kingdee/My\\ Project/','mac'),'/Users/kingdee/My Project');
assert.equal(core.ldValidateDirPath('/Users/kingdee/Projects/cosmic-dev','mac'),'');
assert.equal(core.ldValidateDirPath('~/Projects/cosmic-dev','mac'),'');
assert.ok(core.ldValidateDirPath('/','mac'));
assert.ok(core.ldValidateDirPath('D:\\work\\cosmic-dev','mac'));
assert.ok(core.ldValidateDirPath('relative/path','mac'));

assert.equal(core.ldNormalizeDirPath(' "d:/work/cosmic-dev/" ','win'),'D:\\work\\cosmic-dev');
assert.equal(core.ldNormalizeDirPath('"\\\\server\\share\\cosmic-dev\\"','win'),'\\\\server\\share\\cosmic-dev');
assert.equal(core.ldValidateDirPath('"D:\\work\\cosmic-dev"','win'),'');
assert.equal(core.ldValidateDirPath('\\\\server\\share\\cosmic-dev','win'),'');
assert.ok(core.ldValidateDirPath('C:\\','win'));
assert.ok(core.ldValidateDirPath('/Users/kingdee/cosmic-dev','win'));
assert.ok(core.ldValidateDirPath('D:\\work\\bad*name','win'));
assert.ok(core.ldValidateDirPath('D:\\work\\CON','win'));
assert.ok(core.ldValidateDirPath('D:\\work\\trailing.','win'));
assert.equal(core.ldSameDirPath('D:\\Work\\App\\','d:/work/app','win'),true);
console.log('自定义目录粘贴（Windows/macOS）、选择与重新初始化回归通过');

// Legacy custom bindings could point at the same path as the default directory.
assert.equal(core.ldBindDir(scopeTarget,originalPath,'existing'),true);
const dialogSource=readFileSync(new URL('../src/scripts/features/collab/local-dev/space-dialog.js',import.meta.url),'utf8');
const dialogElements=new Map();
const dialogHandlers={};
const dialogDeps={...core,...spaceForm,ldJobOf:()=>null,ldShow:()=>{},
  $:selector=>{
    if (!dialogElements.has(selector)) dialogElements.set(selector,{setAttribute(){},addEventListener(type,handler){dialogHandlers[type]=handler;}});
    return dialogElements.get(selector);
  },
  ldSpaceFormChange:(form,input)=>{form.mode=input.value;return true;}};
const dialog=new Function(...Object.keys(dialogDeps),dialogSource.replace(/^import .*;\n/gm,'').replace(/\bexport /g,'')
  +'\nreturn {initSpaceDialog,ldOpenSpaceDialog};')(...Object.values(dialogDeps));
dialog.initSpaceDialog();
dialog.ldOpenSpaceDialog(scopeTarget);
assert.equal(dialogElements.get('#ldSpaceDone').disabled,true,'unchanged custom binding cannot reinitialize');
assert.match(dialogElements.get('#ldSpaceBody').innerHTML,/当前已使用所选目录/);
dialogHandlers.change({target:{value:'auto'}});
assert.equal(dialogElements.get('#ldSpaceDone').disabled,false,'switching a legacy custom binding to default works even at the same path');

// 任务概览「代码仓库」展示规则（US-2026-114447）：无仓隐藏，单仓与多仓均展示。
const subtasksSource=readFileSync(new URL('../src/scripts/features/tasks-v2/page/subtasks.js',import.meta.url),'utf8');
const reposHelperStart=subtasksSource.indexOf('var REPO_BRANCH_ICON =');
const reposHelperEnd=subtasksSource.indexOf('/* 阶段卡片里按仓库显示本阶段的交接结果');
assert.ok(reposHelperStart>=0&&reposHelperEnd>reposHelperStart,'taskReposRow helpers exist');
const escapeHtmlTest=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
let detailVersion='latest';
const repoSpace={...p,id:'repo-overview-space'};
const C={name:'expense-admin',repo:'https://git.example.com/Team/Admin.git',baseBranch:'release/1'};
const c=repositories.buildRepoIdentity(C.repo);
assert.equal(repositories.buildRepoSave(repoSpace,'',{repositories:[A,B,C],defaultRepo:a}),true);
const renderForSpace=new Function('buildTaskRepos','tkProjectById','escapeHtml','pageState',
  subtasksSource.slice(reposHelperStart,reposHelperEnd)+'\nreturn taskReposRow;'
)(repositories.buildTaskRepos,id=>id===repoSpace.id?repoSpace:null,escapeHtmlTest,{get taskDetailVersion(){return detailVersion;}});
assert.equal(renderForSpace({id:'no-repo',code:'T0',project:repoSpace.id,repositoryKeys:[]}),'','0 个关联仓库时隐藏代码仓库');
assert.equal(renderForSpace({id:'no-project',code:'T0B',project:'missing-space'}),'','无空间且无快照时隐藏代码仓库');
const singleUnstarted=renderForSpace({id:'s1',code:'T10',project:repoSpace.id,repositoryKeys:[a]});
assert.match(singleUnstarted,/代码仓库/,'单仓未启动任务展示代码仓库');
assert.match(singleUnstarted,/https:\/\/git\.example\.com\/Team\/Expense\.git\//,'单仓任务直接显示仓库地址');
assert.doesNotMatch(singleUnstarted,/>(主仓|默认仓库)</,'单仓任务不显示「主仓 / 默认仓库」标签');
assert.doesNotMatch(singleUnstarted,/<span class="tk-task-repo-tag">默认<\/span>/,'不再使用「默认」文案');
assert.match(singleUnstarted,/>main</,'未启动任务显示基准分支');
assert.doesNotMatch(singleUnstarted,/kteam\//,'未启动任务不显示任务分支');
assert.doesNotMatch(singleUnstarted,/<(button|input|select)\b/,'代码仓库区只读、无修改入口');
const singleStarted=renderForSpace({id:'s2',code:'T11',project:repoSpace.id,repositoryKey:b,repoSnapshot:{repoKey:b,repo:'https://git.example.com/Team/Web.git/',baseBranch:'release/hotfix'}});
assert.match(singleStarted,/https:\/\/git\.example\.com\/Team\/Web/,'单仓已启动任务直接显示仓库地址');
assert.match(singleStarted,/kteam\/repo-overview-space\/T11 → release\/hotfix/,'单仓已启动任务显示快照分支');
const singleFallbackName=renderForSpace({id:'s3',code:'T12',project:repoSpace.id,reposSnapshot:[{repoKey:a,name:'fallback-name',repo:'',baseBranch:'sit',primary:true,isDefault:true}]});
assert.match(singleFallbackName,/>fallback-name</,'仓库地址缺失时回退显示名称');
assert.match(singleFallbackName,/kteam\/repo-overview-space\/T12 → sit/,'地址缺失回退仍展示任务分支与基准分支');
const singleFallbackTail=renderForSpace({id:'s3b',code:'T12B',project:repoSpace.id,reposSnapshot:[{repoKey:'git.example.com/Team/TailOnly.git',name:'',repo:'',baseBranch:'sit',primary:true,isDefault:true}]});
assert.match(singleFallbackTail,/>TailOnly</,'地址与名称均缺失时回退取 repoKey 末段');
const multiUnstarted=renderForSpace({id:'m1',code:'T20',project:repoSpace.id,repositoryKeys:[c,b,a]});
const multiLabels=[...multiUnstarted.matchAll(/<(?:a|strong)[^>]*>([^<]+)<\/(?:a|strong)>/g)].map(m=>m[1]);
assert.deepEqual(multiLabels,[A.repo,C.repo,B.repo],'默认工作仓置顶，附加仓按选择顺序排列并显示完整地址');
assert.doesNotMatch(multiUnstarted,/>(主仓|默认仓库)</,'多仓任务也不显示「主仓 / 默认仓库」标签');
assert.match(singleUnstarted,/<a class="tk-task-repo-link" href="https:\/\/git\.example\.com\/Team\/Expense\.git\/" target="_blank" rel="noopener noreferrer" title="https:\/\/git\.example\.com\/Team\/Expense\.git\/">https:\/\/git\.example\.com\/Team\/Expense\.git\/<\/a>/,'https 仓库地址渲染安全外链');
const sshRepoHtml=renderForSpace({id:'s4',code:'T13',project:repoSpace.id,reposSnapshot:[{repoKey:'ssh-repo',name:'ssh-service',repo:'git@git.example.com:team/ssh-service.git',baseBranch:'main',primary:true,isDefault:true}]});
assert.match(sshRepoHtml,/<strong title="git@git\.example\.com:team\/ssh-service\.git">git@git\.example\.com:team\/ssh-service\.git<\/strong>/,'非 http(s) 地址显示完整地址并回退只读文本');
assert.doesNotMatch(sshRepoHtml,/<a\b/,'非 http(s) 地址不渲染链接');
const jsRepoHtml=renderForSpace({id:'s5',code:'T14',project:repoSpace.id,reposSnapshot:[{repoKey:'js-repo',name:'bad',repo:'javascript:alert(1)',baseBranch:'main',primary:true,isDefault:true}]});
assert.doesNotMatch(jsRepoHtml,/<a\b/,'javascript 伪协议不渲染链接');
assert.equal(renderForSpace({id:'m2',code:'T21',project:repoSpace.id,status:'done',repositoryKeys:[a,b],pendingMerge:{repos:[{name:'expense-service',branch:'kteam/repo-overview-space/T21',target:'main'}]}}),'','待合并态由 US-2026-027754 mergeRow 承接，不重复渲染');
detailVersion='v1';
assert.match(renderForSpace({id:'m2',code:'T21',project:repoSpace.id,status:'done',repositoryKeys:[a,b],pendingMerge:{repos:[{name:'expense-service',branch:'kteam/repo-overview-space/T21',target:'main'}]}}),/代码仓库/,'v1 视图保留 taskReposRow 展示');
const latestDescIdx=subtasksSource.indexOf("sidebar.append(descriptionRow);");
const latestReposMoveIdx=subtasksSource.indexOf("if (reposRow) sidebar.append(reposRow);");
assert.ok(latestReposMoveIdx>=0&&latestDescIdx>latestReposMoveIdx,'最新版概览将代码仓库放在描述上方');
assert.match(singleUnstarted,/<li class="tk-task-repo"><a class="tk-task-repo-link"[\s\S]*?<\/a><span class="tk-task-repo-branch" title="main"><svg[\s\S]*?<\/svg><span class="tk-task-repo-branch-text">main<\/span><\/span><\/li>/,'单仓不显示标签，带图标分支标签紧靠链接单行展示');
assert.match(multiUnstarted,/<li class="tk-task-repo"><a class="tk-task-repo-link"[\s\S]*?<\/a><span class="tk-task-repo-branch" title="main"><svg[\s\S]*?<\/svg><span class="tk-task-repo-branch-text">main<\/span><\/span><\/li>/,'多仓也不显示主仓或默认仓库标签，带图标分支标签紧靠链接单行展示');
const extraOnly=renderForSpace({id:'s1b',code:'T10B',project:repoSpace.id,repositoryKeys:[b]});
assert.doesNotMatch(extraOnly,/>(主仓|默认仓库)</,'仅选附加仓时不显示「主仓 / 默认仓库」标签');
const taskDetailCss=readFileSync(new URL('../src/styles/parts/tasks/figma-task-detail-create.css',import.meta.url),'utf8');
assert.match(taskDetailCss,/\.tk-drawer \.tk-task-repo\s*\{[^}]*display:\s*flex;[^}]*flex-wrap:\s*nowrap;/,'仓库行采用 flex 不换行单行布局');
assert.match(taskDetailCss,/\.tk-drawer \.tk-task-repo-branch\s*\{[^}]*max-width:\s*35%;[^}]*overflow:\s*hidden;/,'分支标签限制最大宽度 35% 且超长隐藏不溢出');
assert.match(taskDetailCss,/\.tk-drawer \.tk-task-repo-branch-text\s*\{[^}]*min-width:\s*0;[^}]*text-overflow:\s*ellipsis;/,'分支标签内文本支持省略截断');
const formatOverviewTimeFn=new Function(subtasksSource.slice(subtasksSource.indexOf('function formatTaskOverviewTime(value)'),subtasksSource.indexOf('function repoDisplayName(repo)'))+'\nreturn formatTaskOverviewTime;')();
assert.equal(formatOverviewTimeFn('2026-12-23 16:33:45'),'2026-12-23 16:33','时间格式化为 YYYY-MM-DD HH:mm');
assert.equal(formatOverviewTimeFn('2026-12-23T09:05:00Z'),'2026-12-23 09:05','ISO 时间格式化为 YYYY-MM-DD HH:mm');
assert.equal(formatOverviewTimeFn('2026-12-23'),'2026-12-23','仅有日期时保留日期');
assert.equal(formatOverviewTimeFn(''),'—','时间缺失时回退 —');
const propOrderIdx=subtasksSource.indexOf("['项目', '状态', '任务类型', '优先级']");
const createdAppendIdx=subtasksSource.indexOf('propList.append(createdAtRow, creatorRow);');
assert.ok(propOrderIdx>=0&&createdAppendIdx>propOrderIdx&&latestReposMoveIdx>createdAppendIdx,'任务概览创建时间/创建人位于优先级下方、代码仓库与描述上方');
const spaceDialogCss=readFileSync(new URL('../src/styles/parts/collab/local-dev/space-dialog.css',import.meta.url),'utf8');
const prepZ=Number(spaceDialogCss.match(/#ldSpaceOverlay,#ldPrepOverlay\{z-index:(\d+)\}/)?.[1]||0);
const spaceDirZ=Number(spaceDialogCss.match(/#ldSpaceDirOverlay\{z-index:(\d+)\}/)?.[1]||0);
assert.ok(prepZ>201&&spaceDirZ>prepZ,'#ldSpaceDirOverlay 层级高于 #ldPrepOverlay 与 #tkDrawer，避免初始化弹窗被遮挡');
assert.match(spaceDialogCss,/\.ld-modal--space \.sync-modal__body>\*\{flex-shrink:0\}/,'初始化弹窗内容区子项不被 flex 压缩遮挡');
console.log('任务概览代码仓库、创建时间/创建人顺序与初始化弹窗层级回归检查通过');
