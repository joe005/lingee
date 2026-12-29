import { $, $$, focusAtEnd } from './dom.js';
import { appDd } from '../features/attach-app.js';
import { closeAll } from '../features/dropdown.js';
import { withBase } from './base-path.js';
import { canAccessMyWork } from '../features/login.js';
/* 视图切换、侧边栏导航、首页卡片、Logo 回首页
   拆分自 src/scripts/main.js，逻辑逐行保留；副作用集中在下方 init* 函数里，
   由 main.js 按拆分前的原始顺序调用。 */


/* ---------- mode ↔ sidebar sync ---------- */
var modeItems=$$('.mode-item');
var input=$('#composerInput');
var navItems=$$('.sb-scroll .nav-item');
var navByName={};

/* 导航项文本匹配须排除所有菜单徽标（审核数等），避免徽标影响导航。 */
function navText(n){
  if(!n.querySelector('.menu-badge')) return n.textContent.trim();
  var clone=n.cloneNode(true);
  clone.querySelectorAll('.menu-badge').forEach(function(badge){ badge.remove(); });
  return clone.textContent.trim();
}
var lastDevAssetView='apps';
function setNavActive(name){
  if(name==='任务') name='协作开发';
  if(name==='新会话') name='新任务';
  if(name==='应用开发'||name==='苍穹应用'||name==='技能开发'||name==='智能体开发'||name==='业务组件') name='开发资产';
  navItems.forEach(function(n){ n.classList.toggle('active', navText(n)===name); });
}
/* 新页面的侧栏项写 data-nav-view="视图名"，按视图名高亮，不依赖菜单文字 */
function setNavActiveByView(view){
  navItems.forEach(function(n){ n.classList.toggle('active', n.dataset.navView===view); });
}
function applyMode(mode,fromChip){
  modeItems.forEach(function(m){ m.classList.toggle('checked', m.getAttribute('data-val')===mode); });
  appDd.classList.remove('error');
  input.setAttribute('data-placeholder',mode?'布置'+mode+'任务':'布置开发任务，输入 / 调用技能或命令');
  appDd.classList.toggle('hidden', mode!=='苍穹应用');
  if(mode!=='苍穹应用'){
    appDd.classList.remove('open');
    input.focus();
  }else{
    focusAtEnd(input);
  }
}

/* ---------- view switching ---------- */
/* 所有视图按 id="view-<名称>" 自动登记；新页面放进 src/views/pages/ 即可被 showView 切换 */
var allViews=$$('.view[id^="view-"]');
var viewChat=$('#view-chat'), viewDesign=$('#view-design'), viewTasks=$('#view-tasks'), viewPlatform=$('#view-platform');
var tasksStandaloneParent=viewTasks.parentNode, tasksStandaloneNext=viewTasks.nextSibling;
function setTasksEmbedded(embedded, container){
  var target=embedded ? (container||$('#cv-tasks-current')) : tasksStandaloneParent;
  if(embedded){
    if(viewTasks.parentNode!==target) target.appendChild(viewTasks);
    viewTasks.classList.remove('hidden');
  }else if(viewTasks.parentNode!==tasksStandaloneParent){
    tasksStandaloneParent.insertBefore(viewTasks,tasksStandaloneNext);
  }
}
/* 任务视图挂进项目详情（container）或退出项目详情；外部只调这两个函数，不直接改任务视图的 DOM */
function setTasksInProject(on, container){
  if(on) setTasksEmbedded(true, container);
  viewTasks.classList.toggle('pj-embedded-task-view', !!on);
}
function isTasksEmbedded(){
  return viewTasks.parentNode!==tasksStandaloneParent;
}
function setUrlState(path){
  /* path 是应用内路径（/collab、/design?token=…）；写进地址栏要带上部署前缀，
     存进 localStorage 的仍是应用内路径，换部署路径后旧记录依然可用 */
  try{history.replaceState(null,'',withBase(path));localStorage.setItem('lingeeUrlState',path)}catch(e){}
}
function showView(which,{cosmicApp=false,cosmicFormEdit=false}={}){
  if(which==='my-work' && !canAccessMyWork()){
    which='newtask';
    setNavActive('新任务');
  }
  viewChat.classList.toggle('cosmic-app-session',which==='chat'&&cosmicApp);
  viewChat.classList.toggle('cosmic-form-edit',which==='chat'&&cosmicFormEdit);
  /* 兼容仍调用 tasks 的旧入口：任务统一留在协作开发容器内。 */
  var openCollabTasks=which==='tasks';
  if(openCollabTasks) which='collab';
  if(which!=='chat')document.dispatchEvent(new Event('lingee:chat-leave'));
  if(which!=='collab'&&which!=='tasks')document.dispatchEvent(new Event('lingee:project-tasks-leave'));
  if(which==='newtask') document.dispatchEvent(new Event('lingee:new-conversation'));
  if(which==='skills'||which==='agents'||which==='apps'||which==='components'){
    lastDevAssetView=which;
    $$('.da-tab').forEach(function(t){
      var on=t.getAttribute('data-da-tab')===which;
      t.classList.toggle('active',on);
      t.setAttribute('aria-selected',on?'true':'false');
    });
  }
  allViews.forEach(function(v){
    /* 任务视图可嵌在协作开发的项目详情里，此时随协作开发一起显示 */
    if(v===viewTasks) v.classList.toggle('hidden', which!=='tasks' && !(which==='collab' && viewTasks.classList.contains('pj-embedded-task-view')));
    else v.classList.toggle('hidden', which!==v.id.slice(5));
  });
  $('.sidebar').classList.toggle('hidden', which==='design');
  closeAll(null);
  if(which!=='design') setUrlState('/'+which);
  if(openCollabTasks){
    setNavActive('协作开发');
    document.dispatchEvent(new CustomEvent('lingee:collab-nav',{detail:{tab:'tasks'}}));
  }
}
function applyModeSilent(mode){
  modeItems.forEach(function(m){ m.classList.toggle('checked', m.getAttribute('data-val')===mode); });
  input.focus();
}

/* ---------- Logo 点击回首页 ---------- */
var brandEl=$('.brand');

export function initViewSwitch() {
  // 清空输入时恢复空提示占位符
  input.addEventListener('input',function(){
    var text=this.textContent||'';
    if(text.trim()===''){ this.innerHTML=''; }
  });
  navItems.forEach(function(n){ navByName[navText(n)]=n; });
  modeItems.forEach(function(item){
    item.addEventListener('click',function(){
      applyMode(item.getAttribute('data-val'),true);
    });
  });
}

export function initSidebarNav() {
  /* ---------- sidebar nav ---------- */
  navItems.forEach(function(n){
    if(n.dataset.platformNav)n.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();n.click();}});
    n.addEventListener('click',function(){
      var name=navText(n);
      if(n.dataset.navView){ setNavActiveByView(n.dataset.navView); showView(n.dataset.navView); return; }
      setNavActive(name);
      if(name==='开发资产'||name==='应用开发'||name==='苍穹应用'){
        showView(lastDevAssetView||'apps');
      }else if(name==='技能开发'){
        showView('skills');
      }else if(name==='智能体开发'){
        showView('agents');
      }else if(name==='协作开发'){
        showView('collab');
        /* 协作开发自己监听：初始化并切到任务页签（collab/index.js），再通知其他订阅方 */
        document.dispatchEvent(new CustomEvent('lingee:collab-nav'));
        document.dispatchEvent(new CustomEvent('lingee:collab-menu-open'));
      }else if(name==='任务'){
        document.dispatchEvent(new Event('lingee:project-tasks-leave'));
        showView('tasks');
      }else if(n.dataset.platformNav){
        viewPlatform.dataset.platformMode=n.dataset.platformNav;
        showView('platform');
      }else if(name==='新任务'||name==='新会话'){
        showView('newtask');
        input.setAttribute('data-placeholder','布置开发任务，输入 / 调用技能或命令');
        appDd.classList.add('hidden');
        modeItems.forEach(function(m){m.classList.remove('checked')});
      }
    });
  });

  /* ---------- 右键"协作开发"：平铺任务菜单 ---------- */
  var navCtxMenu=$('#navCtxMenu');
  var collabNav=Array.prototype.find.call(navItems,function(n){return navText(n)==='协作开发';});
  if(collabNav && navCtxMenu){
    collabNav.addEventListener('contextmenu',function(e){
      e.preventDefault();
      var tasksNav=$('.sb-scroll .nav-item[data-nav="tasks"]');
      var item=navCtxMenu.querySelector('[data-nav-ctx]');
      if(item) item.textContent=tasksNav&&!tasksNav.hidden?'隐藏菜单':'显示菜单';
      navCtxMenu.style.left=Math.min(e.clientX,document.documentElement.clientWidth-220)+'px';
      navCtxMenu.style.top=Math.min(e.clientY,document.documentElement.clientHeight-60)+'px';
      navCtxMenu.classList.add('show');
    });
    navCtxMenu.addEventListener('click',function(e){
      var item=e.target.closest('[data-nav-ctx]');
      if(!item) return;
      if(item.getAttribute('data-nav-ctx')==='pin-tasks'){
        var tasksNav=$('.sb-scroll .nav-item[data-nav="tasks"]');
        if(tasksNav) tasksNav.hidden=!tasksNav.hidden;
      }
      navCtxMenu.classList.remove('show');
    });
    document.addEventListener('click',function(e){
      if(e.target.closest('#navCtxMenu')||e.target.closest('[data-nav="tasks"]')) return;
      if(navCtxMenu.classList.contains('show')) navCtxMenu.classList.remove('show');
    });
  }
}

export function initHomeCards() {
  /* ---------- 首页导航卡片 ---------- */
  $$('#view-home .home-card').forEach(function(c){
    c.addEventListener('click',function(e){
      var view=c.getAttribute('data-view');
      var mode=c.getAttribute('data-mode');
      if(!view) return;
      e.preventDefault();
      if(view==='newtask'){
        showView('newtask');
        document.dispatchEvent(new Event('lingee:new-session'));
        if(mode){
          setNavActive(mode);
          applyMode(mode,false);
        }else{
          setNavActive('新会话');
          input.setAttribute('data-placeholder','布置开发任务，输入 / 调用技能或命令');
          appDd.classList.add('hidden');
          modeItems.forEach(function(m){m.classList.remove('checked')});
        }
      }else if(view==='apps'){
        showView('apps');
        setNavActive('苍穹应用');
      }
    });
  });
  if(brandEl){
    brandEl.style.cursor='pointer';
    brandEl.addEventListener('click',function(){
      showView('newtask');
      setNavActive('新任务');
      input.setAttribute('data-placeholder','布置开发任务，输入 / 调用技能或命令');
      appDd.classList.add('hidden');
      modeItems.forEach(function(m){m.classList.remove('checked')});
      input.focus();
    });
  }
  $$('.da-tab[data-da-tab]').forEach(function(tab){
    tab.addEventListener('click',function(){
      var target=tab.getAttribute('data-da-tab');
      if(!target) return;
      setNavActive('开发资产');
      showView(target);
    });
  });
}

export { applyMode, brandEl, input, isTasksEmbedded, modeItems, navItems, setNavActive, setNavActiveByView, setTasksEmbedded, setTasksInProject, setUrlState, showView, viewChat, viewDesign, viewTasks };
