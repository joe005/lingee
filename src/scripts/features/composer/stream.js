import { tkGetTasks } from '../tasks-v2/data.js';
import { openIssueCount, requirementPoints } from '../tasks-v2/artifact-docs.js';
import { submitTaskStage, taskExecutionStages } from '../tasks-v2/task-execution.js';
import { appendTaskArtifact, createArtifactCard, createFinalResult, escapeHtml, scrollChatBottom, stageSemantic } from './messages.js';
import { activeResponseRun, activeSessionId, chatSessions, renderChatSessions, saveChatSessions } from './sessions.js';
import { switchPreviewTab } from './preview.js';
import { appendTurnFooter } from './turn-footer.js';
import { appendTurnProcess } from './turn-process.js';
import { renderChatNextPrompts } from './next-prompts.js';
import { applyCosmicPreviewTemplate, buildCosmicFollowUpProcess, buildCosmicFollowUpReply, buildCosmicProcess, buildCosmicReply, classifyCosmicDevPrompt, getActiveCosmicTemplate, resolveCosmicFollowUp, resolveCosmicFormTemplate } from '../cosmic-form-catalog.js';
import { findCosmicCapabilityExample } from '../cosmic-capabilities.js';
import { openChatArtifactViewer } from './doc-viewer.js';
import { syncTogglePreviewBtn } from '../chat.js';
/* 对话：Markdown 渲染、流式输出、模拟 AI 回复（拆自 composer.js） */

/* 苍穹应用开发会话的演示脚本，按客户端真实会话的节奏编排：先过程（叙述 + 工具汇总），再给收尾汇总和产物卡片 */
var COSMIC_PROCESS=[
  {tools:[{kind:'skill',text:'cosmic-app-builder'}]},
  {say:'我先确认宿主应用和已有单据，读取采购订单相关的建模约定。',tools:[
    {kind:'search',text:'采购订单 单据模型'},
    {kind:'shell',text:'探测并绑定 Python 命令'},
    {kind:'tool',name:'memory_search',text:' 采购订单 字段 基线确认'}]},
  {say:'上下文绑定完成（应用 kdtest_scm_po_ext，归属已验证）。接下来查询编译器契约并加载命中的专题参考。',tools:[
    {kind:'search',text:'compiler contract BILL_FORM'},
    {kind:'think',text:'需求只给出主表和明细字段，审批流沿用平台默认的单据审核即可。'},
    {kind:'search',text:'分录字段类型目录'},
    {kind:'shell',text:'初始化苍穹应用上下文绑定'}]},
  {say:'需求已明确：新建「采购订单」单据，主表 + 明细分录。先确认价格、数量、金额字段的类型。',tools:[
    {kind:'shell',text:'查询字段类型目录（PriceField / QtyField / AmountField）'},
    {kind:'shell',text:'解析基础资料目标：供应商、物料、币别'}]},
  {say:'字段类型已确认。现在编写 authoring 输入文件。',tools:[
    {kind:'edit',text:'authoring/kdtest_scm_purorder.yaml'}]},
  {say:'执行编译器生成批次工件。',tools:[
    {kind:'shell',text:'编译单据模型并生成批次'}]},
  {say:'编译成功（实体 kdtest_scm_purorder，24 个业务字段）。执行 runBatch 创建到线上并验证。',tools:[
    {kind:'shell',text:'runBatch 创建单据与布局'},
    {kind:'think',text:'布局写入完成，还需要回读确认必填和分区。'},
    {kind:'shell',text:'回读线上表单状态'}]},
  {say:'布局写入验证通过。补上金额联动插件，并跑一遍质量门禁。',tools:[
    {kind:'edit',text:'app/kdtest_scm_po_ext/src/main/java/kdtest/scm/formplugin/PurOrderBillPlugin.java'},
    {kind:'shell',text:'DCS 全模块扫描'},
    {kind:'tool',name:'register_plugin',text:' PurOrderBillPlugin → kdtest_scm_purorder'}]}
];
var COSMIC_REPLY='开发收尾完成。汇总如下：\n\n## 本轮完成\n\n**1. 采购订单单据（主表 + 明细分录）**\n- `kdtest_scm_purorder`（BILL_FORM），24 个业务字段：供应商、采购组织、采购员、币别、付款条件、交货日期等\n- 明细分录 `kdtest_po_entry`：物料编码、规格型号、数量、单价、税率、含税金额\n\n**2. Java 插件 ×1（`app/kdtest_scm_po_ext/src/main/java/kdtest/scm/formplugin/`）**\n- `PurOrderBillPlugin`：数量或单价变化时重算含税金额、税额与表头总金额；供应商变化时带出付款条件和币别\n\n**3. 质量门禁**\n- DCS 全模块扫描：`findingCount=0`\n- 插件注册：1/1 成功并回读验证（`verifiedHere=true`）\n\n## 需你知悉的决策与边界\n- 审批流沿用平台默认的单据审核，未单独配置多级审批\n- 汇率默认取「基础汇率」，币别为人民币时固定为 `1.0000`\n- 与入库单的上下游联查不在本轮范围\n\n如需运行态验收（新增单据、金额计算、审核流转），告诉我即可继续。';
/* 历史回复的耗时：与过程区标题、回复尾一致 */
/* 正文逐字输出：每 30ms 出 3 个字 */
var COSMIC_STREAM_PACE={chunkSize:3,interval:30};
var COSMIC_HISTORY_MS=14*60000+22000;

/* simple markdown → HTML renderer (支持标题、列表、行内代码与客户端风格表格) */
function splitTableRow(line){
  var s=line.trim();
  if(s.charAt(0)==='|') s=s.slice(1);
  if(s.charAt(s.length-1)==='|') s=s.slice(0,-1);
  return s.split('|').map(function(c){return c.trim();});
}
function isTableSep(line){
  var cells=splitTableRow(line);
  return cells.length>=2&&cells.every(function(c){return c.length>=2&&c.indexOf('-')>=0&&c.replace(/[-:]/g,'')==='';});
}
function renderMarkdown(text, {fileLinks=true}={}){
  var html=escapeHtml(text);
  html=html.replace(/^### (.+)$/gm,'<h3>$1</h3>');
  html=html.replace(/^## (.+)$/gm,'<h2>$1</h2>');
  html=html.replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>');
  html=html.replace(/`([^`]+)`/g,function(_,code){
    var isFilePath=code.indexOf(' ')===-1&&(code.indexOf('/')>-1||/\.(java|ts|tsx|js|jsx|json|xml|html|css|md|yml|yaml)$/i.test(code))&&!code.startsWith('http');
    if(fileLinks && isFilePath) return '<a class="file-link" href="javascript:void(0)" data-file-path="'+code+'">'+code+'</a>';
    return '<code>'+code+'</code>';
  });
  var lines=html.split('\n');
  var out=[];
  var inUl=false,inOl=false;
  function closeLists(){
    if(inUl){out.push('</ul>');inUl=false;}
    if(inOl){out.push('</ol>');inOl=false;}
  }
  for(var i=0;i<lines.length;i++){
    var line=lines[i];
    if(line.trim().startsWith('|')&&i+1<lines.length&&isTableSep(lines[i+1])){
      closeLists();
      var headers=splitTableRow(line);
      var rows=[];
      i+=2;
      while(i<lines.length&&lines[i].trim().startsWith('|')){
        rows.push(splitTableRow(lines[i]));
        i++;
      }
      i--;
      out.push('<table><thead><tr>'+headers.map(function(h){return '<th>'+h+'</th>';}).join('')+'</tr></thead><tbody>'
        +rows.map(function(r){return '<tr>'+r.map(function(c){return '<td>'+c+'</td>';}).join('')+'</tr>';}).join('')
        +'</tbody></table>');
      continue;
    }
    if(/^\- (.+)$/.test(line)){
      if(inOl){out.push('</ol>');inOl=false;}
      if(!inUl){out.push('<ul>');inUl=true;}
      out.push('<li>'+line.replace(/^\- /,'')+'</li>');
    } else if(/^\d+\. (.+)$/.test(line)){
      if(inUl){out.push('</ul>');inUl=false;}
      if(!inOl){out.push('<ol>');inOl=true;}
      out.push('<li>'+line.replace(/^\d+\. /,'')+'</li>');
    } else {
      closeLists();
      if(line.trim()===''){out.push('');}
      else if(/^<(h[23]|ul|ol|li|table)/.test(line)){out.push(line);}
      else out.push('<p>'+line+'</p>');
    }
  }
  closeLists();
  return out.join('\n');
}

/* 任务会话正文流式节奏：平滑逐字吐字，避免整块跳出 */
var TASK_STREAM_PACE={chunkSize:4,interval:55};
function taskDisplayDurationMs(task){
  if(!task) return COSMIC_HISTORY_MS;
  var stages=taskExecutionStages(task);
  var stage=stages.find(function(s){return s.id===task.executionStageId;})||stages[0]||{};
  var sem=stageSemantic(stage.name)||stage.id||'requirements';
  if(sem==='requirements') return 2*60000+18000;
  if(sem==='implementation') return 6*60000+42000;
  if(sem==='verification') return 3*60000+15000;
  return 2*60000+45000;
}
/* 流式输出时边出字边排版：未闭合的粗体、行内代码临时补齐，避免露出 Markdown 原始符号 */
function renderPartialMarkdown(text){
  var bold=(text.match(/\*\*/g)||[]).length;
  if(bold%2) text+='**';
  else if(/\*$/.test(text)) text=text.slice(0,-1);
  var ticks=(text.match(/`/g)||[]).length;
  if(ticks%2) text+='`';
  text=text.replace(/(^|\n)(#{1,3}|-|\d+\.)$/,'$1');
  return renderMarkdown(text);
}
function streamText(targetEl,text,onDone,pace){
  var idx=0;
  var chunkSize=pace&&pace.chunkSize?Math.max(1,pace.chunkSize):0;
  var interval=(pace&&pace.interval)||60;
  var cursor=document.createElement('span');
  cursor.className='cursor-blink';
  cursor.textContent='▌';
  var timer=null,done=false;
  function paint(){
    targetEl.innerHTML=renderPartialMarkdown(text.slice(0,idx));
    var last=targetEl.lastElementChild;
    while(last&&last.lastElementChild&&/^(UL|OL|LI)$/.test(last.tagName)) last=last.lastElementChild;
    (last||targetEl).appendChild(cursor);
  }
  function finish(){
    if(done) return;
    done=true;
    clearTimeout(timer);
    cursor.remove();
    targetEl.innerHTML=renderMarkdown(text);
    if(onDone) onDone();
  }
  function typeNext(){
    if(done) return;
    if(!targetEl.isConnected){done=true;return;}
    if(idx<text.length){
      var step=chunkSize||Math.max(2,Math.ceil(text.length/16));
      idx=Math.min(text.length,idx+step);
      paint();
      scrollChatBottom();
      timer=setTimeout(typeNext,interval);
    }else{
      finish();
    }
  }
  typeNext();
  return function(){done=true;clearTimeout(timer);};
}

/* 预览区开关状态：以 localStorage 为唯一来源，默认收起 */
function syncPreviewOpen(artifact){
  var apply=function(){
    var v=document.getElementById('view-chat');
    if(!v)return;
    if(localStorage.getItem('chatPreviewOpen')==='1'){
      if(!v.classList.contains('preview-open')&&artifact&&artifact._openPreview) artifact._openPreview();
      /* 恢复预览页签选择 */
      var savedTab='preview';
      try{savedTab=localStorage.getItem('chatPreviewTab')||'preview'}catch(e){}
      switchPreviewTab(savedTab);
    }else{
      v.classList.remove('preview-open');
      var ps=document.getElementById('chatPreviewSide');
      if(ps){ps.style.width='';ps.style.maxWidth='';}
    }
  };
  apply();
  /* 初始化中若有其它逻辑改动了面板，再以存储值校正一次 */
  requestAnimationFrame(apply);
}
/* 任务会话多步思考与工具链过程：对齐真实客户端 turn-process 样式，按阶段与业务域动态生成 */
function buildTaskProcessSteps(task){
  var stages=taskExecutionStages(task);
  var stage=stages.find(function(s){return s.id===task.executionStageId;})||stages[0]||{};
  var sem=stageSemantic(stage.name)||stage.id||'requirements';
  var isFinance=/报销|预算|财务|费用|凭证|发票/.test((task.title||'')+(task.desc||''));
  if(sem==='requirements'){
    return isFinance ? [
      {tools:[{kind:'skill',text:'cosmic-requirements-spec'}]},
      {say:'先读取空间企业上下文与财务内控制度，核对差旅费标、部门预算口径与分级审批矩阵。',tools:[
        {kind:'search',text:'企业上下文 · 2026差旅费标与费用报销审批矩阵'},
        {kind:'tool',name:'cosmic_meta_query',text:' 查询 ERP 组织、成本中心、会计科目与预算项目基础资料'}]},
      {say:'已完成财务制度与 ERP 基础资料对齐，正在拆解单据字段、硬校验规则与凭证映射口径。',tools:[
        {kind:'think',text:'差旅住宿按城市等级自动校验超标拦截；提交实时冻结部门预算，驳回自动释放；金额 <5000 部门经理+财务复核，≥5000 财务总监双审。'},
        {kind:'edit',text:'docs/requirements/'+task.title+'-需求规格说明书.md'}]}
    ] : [
      {tools:[{kind:'skill',text:'cosmic-requirements-spec'}]},
      {say:'读取「'+task.title+'」任务描述与空间上下文，核对业务目标、角色边界和上游依赖。',tools:[
        {kind:'search',text:task.title+' 业务规则与验收口径'},
        {kind:'tool',name:'cosmic_meta_query',text:' 解析 ERP 基础资料与权限模型'}]},
      {say:'已完成需求拆解与验收条件对齐，正在写入需求规格说明书。',tools:[
        {kind:'think',text:'明确 P0 主流程与边界校验，确保每条功能需求均附可验证验收条件。'},
        {kind:'edit',text:'docs/requirements/'+task.title+'-需求规格说明书.md'}]}
    ];
  }
  if(sem==='implementation'){
    return isFinance ? [
      {tools:[{kind:'skill',text:'cosmic-app-builder'}]},
      {say:'已承接上游《'+task.title+'》需求规格书，开始构建苍穹业务实体、标准单据表单与费控插件。',tools:[
        {kind:'search',text:'compiler contract BILL_FORM & 预算台账建模规范'},
        {kind:'edit',text:'authoring/fin_expense_bill.yaml'},
        {kind:'shell',text:'编译苍穹元数据模型（fin_expense_bill / fin_budget_ledger）并生成批次'}]},
      {say:'实体与标准表单已写入苍穹开发环境，正在编写费标校验、预算实时占用与自动生成总账凭证插件。',tools:[
        {kind:'edit',text:'app/kd_fin_exp/src/main/java/kd/fin/exp/ExpenseStdCheckPlugin.java'},
        {kind:'edit',text:'app/kd_fin_exp/src/main/java/kd/fin/exp/BudgetOccupyPlugin.java'},
        {kind:'shell',text:'DCS 全模块质量门禁扫描（findingCount=0）并回读验证'},
        {kind:'tool',name:'register_plugin',text:' ExpenseStdCheckPlugin / BudgetOccupyPlugin / AutoVoucherPlugin → fin_expense_bill'}]}
    ] : [
      {tools:[{kind:'skill',text:'cosmic-app-builder'}]},
      {say:'已读取上游规格文档，开始建模苍穹业务实体、表单布局与业务插件。',tools:[
        {kind:'search',text:'compiler contract BILL_FORM'},
        {kind:'edit',text:'authoring/'+task.code.toLowerCase()+'.yaml'},
        {kind:'shell',text:'编译单据模型并推送至苍穹开发环境'}]},
      {say:'单据与布局写入验证通过，正在执行插件注册与 DCS 质量门禁扫描。',tools:[
        {kind:'shell',text:'DCS 全模块扫描（findingCount=0）'},
        {kind:'tool',name:'register_plugin',text:' 校验表单与操作插件注册状态'}]}
    ];
  }
  if(sem==='verification'){
    return isFinance ? [
      {tools:[{kind:'skill',text:'cosmic-e2e-test'}]},
      {say:'已承接苍穹元数据清单与 42 条验收条件（AC-01 ~ AC-42），在测试环境执行全链路财务规则回归。',tools:[
        {kind:'shell',text:'执行差旅超标拦截与电子发票查重验真用例（TC-001 ~ TC-022）'},
        {kind:'shell',text:'验证部门预算实时扣减、驳回释放与分级审批路由（TC-023 ~ TC-035）'}]},
      {say:'前 35 条规则用例全部通过，继续校验终审自动生成总账凭证借贷平衡与 ERP 跨部门权限隔离。',tools:[
        {kind:'think',text:'终审触发 AutoVoucherPlugin 生成记账凭证并反写凭证号；跨部门访问返回 403，符合财务内控要求。'},
        {kind:'shell',text:'回归凭证平衡与组织权限隔离（TC-036 ~ TC-042）→ 42/42 PASSED'},
        {kind:'edit',text:'docs/qa/'+task.title+'-系统测试报告.md'}]}
    ] : [
      {tools:[{kind:'skill',text:'cosmic-e2e-test'}]},
      {say:'已承接开发产物与验收条件，在测试环境执行主流程与异常边界回归测试。',tools:[
        {kind:'shell',text:'执行自动化回归用例集（42 条用例）'},
        {kind:'think',text:'核心业务流、必填校验与 ERP 权限隔离全部通过，无阻塞缺陷。'},
        {kind:'edit',text:'docs/qa/'+task.title+'-系统测试报告.md'}]}
    ];
  }
  return [
    {tools:[{kind:'skill',text:'cosmic-delivery-coordination'}]},
    {say:'读取「'+task.title+'」上游交付产物，按「'+(stage.name||'当前阶段')+'」目标执行校验与整理。',tools:[
      {kind:'search',text:task.title+' 上游产物与依赖清单'},
      {kind:'shell',text:'校验阶段产物完整性与门禁指标'}]}
  ];
}

/* 任务会话结果汇报：对齐真实客户端结构化 Markdown 表格与交付汇总样式 */
function buildTaskResultText(task){
  var stages=taskExecutionStages(task);
  var stage=stages.find(function(s){return s.id===task.executionStageId;})||stages[0]||{};
  var sem=stageSemantic(stage.name)||stage.id||'requirements';
  var isFinance=/报销|预算|财务|费用|凭证|发票/.test((task.title||'')+(task.desc||''));
  if(isFinance&&sem==='requirements'){
    return '需求规格梳理完成，已结合企业财务制度与 ERP 基础资料生成《'+task.title+'》需求规格说明书：\n\n'
      +'| 编号 | 核心规则 | 业务口径与 ERP 复用 |\n'
      +'| --- | --- | --- |\n'
      +'| `FR-01` | 差旅费标校验 | 按城市等级与职级实时拦截超标住宿/交通 |\n'
      +'| `FR-02` | 部门预算占用 | 提交即时冻结成本中心预算，驳回自动释放 |\n'
      +'| `FR-03` | 电子发票查重 | OCR 验真提取税额，同发票号阻断重复报销 |\n'
      +'| `FR-04` | 分级审批与凭证 | `<5000` 部门+财务，`≥5000` 总监双审，终审自动生凭证 |\n\n'
      +'请审核右侧需求规格书，确认后自动交接给苍穹元数据开发智能体：';
  }
  if(isFinance&&sem==='implementation'){
    return '苍穹元数据建模、标准表单、开放 API 与费控插件已部署至开发环境，DCS 质量门禁 `findingCount=0`：\n\n'
      +'| 类型 | 元数据 / 插件标识 | 说明 |\n'
      +'| --- | --- | --- |\n'
      +'| 实体 | `fin_expense_bill` | 费用报销单主表 + 费用明细分录（28 字段） |\n'
      +'| 实体 | `fin_budget_ledger` | 部门预算台账（可用/占用/已执行实时联动） |\n'
      +'| 插件 | `ExpenseStdCheckPlugin` | 差旅费标实时校验与电子发票查重拦截 |\n'
      +'| 插件 | `BudgetOccupyPlugin` | 提交冻结部门预算，驳回自动释放额度 |\n'
      +'| 插件 | `AutoVoucherPlugin` | 终审按会计政策自动生成借贷平衡总账凭证 |\n\n'
      +'点击下方卡片可在右侧查看表单、列表、实体、插件与 API 完整配置结果：';
  }
  if(isFinance&&sem==='verification'){
    return '全链路财务规则自动化回归完成，**42 / 42 条用例全部通过（100%，0 阻塞缺陷）**：\n\n'
      +'| 用例 | 核心财务验证点 | 结果 |\n'
      +'| --- | --- | --- |\n'
      +'| `TC-001` | 差旅住宿超标自动拦截并强制说明原因 | 通过 |\n'
      +'| `TC-008` | 提交实时扣减部门预算，驳回自动释放 | 通过 |\n'
      +'| `TC-022` | 电子发票查重验真，重复报销阻断 | 通过 |\n'
      +'| `TC-031` | 终审自动生成借贷平衡总账凭证并反写凭证号 | 通过 |\n'
      +'| `TC-040` | 组织与角色权限继承 ERP，跨部门数据隔离 | 通过 |\n\n'
      +'测试报告已归档至空间知识库，请验收确认完成交付：';
  }
  var points=requirementPoints(task);
  var core=String(task.desc||'').split(/[。；;\n]/)[0].trim()||('完成「'+task.title+'」主流程');
  var details={
    requirements:['明确业务目标、使用角色与验收边界','拆分 '+points.length+' 条功能需求，并标记优先级与验收条件','登记 '+openIssueCount(task)+' 个待确认问题，供项目负责人核对'],
    design:['确定页面、业务服务、数据访问和外部集成的职责边界','梳理关键字段、状态流转与接口依赖','记录并发修改和外部接口联调风险'],
    planning:['把交付范围拆为可验收的工作项','安排依赖、负责人和阶段里程碑','预留联调、回归与发布检查时间'],
    implementation:['按已确认方案实现页面交互与业务接口','补齐输入校验、状态反馈和异常处理','记录关键接口与组件的实现说明'],
    verification:['验证主流程、边界条件与权限场景','复测异常输入和失败恢复路径','汇总缺陷、回归结果与验收结论'],
    delivery:['核对交付文件、部署配置和接口清单','整理上线验证步骤与回滚说明','汇总已知限制和后续维护事项'],
  }[sem] || ['核对当前阶段的目标与交付边界','按任务描述完成执行和自检','整理可审核的阶段产物'];
  if (task.stageNotes?.[stage.id]) details=task.stageNotes[stage.id];
  return '已完成「'+(stage.name||'当前阶段')+'」执行。'+(core ? '围绕「'+core+'」整理交付要点如下：' : '')+'\n\n'
    +details.map(function (item) { return '- '+item; }).join('\n')
    +'\n\n「'+(stage.name||'当前阶段')+'」产物已就绪，请核对并确认：';
}

function appendTaskReadingSummary(responseEl, task) {
  var thinking = document.createElement('details');
  thinking.className = 'chat-task-thinking';
  thinking.open = true;
  thinking.innerHTML = '<summary><span class="chat-task-thinking-mark" aria-hidden="true">✧</span><span>思考了 1 秒</span><span class="chat-task-thinking-toggle">收起</span></summary>'
    + '<div class="chat-task-thinking-content"><strong>✧ 读取附件</strong><p>已读取「' + escapeHtml(task.title) + '」的任务描述与当前阶段资料，正在核对交付范围、依赖和验收要求。</p></div>';
  thinking.addEventListener('toggle', function () { thinking.querySelector('.chat-task-thinking-toggle').textContent = thinking.open ? '收起' : '展开'; });
  responseEl.appendChild(thinking);
}

function simulateAIResponse(responseEl,instant,task,prompt,onDone,attachments = []){
  var run = activeResponseRun;
  var session = !task && chatSessions.find(row => row.id === activeSessionId);
  var example = session ? findCosmicCapabilityExample(prompt) : null;
  var exampleArtifact = example && (example.buildArtifact?.(session.cosmicAppName || '采购管理') || {
    id:example.id, type:example.label, docTitle:example.title, sections:example.sections, render:example.render,
  });
  var exampleSteps = example && (example.processSteps || [
    { say:'确认目标应用和示例的交付范围。', tools:[{kind:'skill',text:'cosmic-app-builder'}] },
    { say:example.process },
  ]);
  if (example) {
    document.getElementById('view-chat').classList.remove('preview-open');
    syncTogglePreviewBtn();
  }
  /* 所有会话直接流式输出结果，不展示打钩进度。 */
  var taskResultText=task ? buildTaskResultText(task) : '';
  var timeline=document.createElement('div');
  timeline.className='work-steps';
  responseEl.appendChild(timeline);
  /* 统一走客户端多步处理过程（正在思考... → 逐步流式工具调用 → 处理完成 · 耗时），结束后再流式输出正文 */
  var process=null;
  var completed=false;
  var cancelStream=null;
  var watchdog=null;
  /* 回复尾：使用与真实工程节奏一致的展示耗时，避免演示中出现“2秒完成”的失真感 */
  var displayMs = task ? taskDisplayDurationMs(task) : example ? 3000 : COSMIC_HISTORY_MS;
  function appendFooter(text){
    var identity=responseEl.parentElement && responseEl.parentElement.querySelector('.chat-agent-identity strong');
    appendTurnFooter(responseEl,{
      text:text,
      durationMs:displayMs,
      agentName:identity ? identity.textContent : '',
      onRegenerate:task ? null : function(){
        responseEl.replaceChildren();
        simulateAIResponse(responseEl,false,null,prompt,undefined,attachments);
      }
    });
  }
  function finishRun(){
    if(completed)return;
    completed=true;
    clearTimeout(watchdog);
    if(onDone)onDone();
    var currentTask = !instant && task && tkGetTasks().find(function (row) { return row.id === task.id; });
    var submitted = currentTask?.status === 'in_progress' ? submitTaskStage(currentTask) : null;
    if(submitted?.ok) document.dispatchEvent(new CustomEvent('lingee:task-stage-submitted', {detail:{taskId:task.id}}));
    var runningSession = chatSessions.find(function (session) { return session.id === activeSessionId; });
    if (submitted?.ok && runningSession?.demoState === 'running') {
      runningSession.demoState = submitted.autoReviewed ? (submitted.done ? 'confirmed' : 'ended') : 'review';
      runningSession.demoArtifact = true;
      if (runningSession.exchanges.at(-1)) runningSession.exchanges.at(-1).response = taskResultText;
      saveChatSessions();
      renderChatSessions();
    }
    renderChatNextPrompts();
  }
  var viewChatEl = document.getElementById('view-chat');
  var isCosmicMode = !!(viewChatEl && viewChatEl.classList.contains('cosmic-app-session'));
  var devIntent = (task || example || (attachments.length && !prompt)) ? { isDev: false } : classifyCosmicDevPrompt(prompt, isCosmicMode);
  var isPureQa = !task && !example && !devIntent.isDev;
  var curSession = chatSessions.find(function (row) { return row.id === activeSessionId; });
  var isMultiTurn = !!(curSession && curSession.exchanges && curSession.exchanges.length > 1);
  var followUp = (!task && !example && !isPureQa && isMultiTurn) ? resolveCosmicFollowUp(prompt, getActiveCosmicTemplate()) : null;
  var cosmicTpl = followUp
    ? followUp.template
    : ((!task && !example && !isPureQa) ? resolveCosmicFormTemplate(prompt) : null);
  var cosmicProcess = followUp
    ? buildCosmicFollowUpProcess(cosmicTpl, followUp.actionSummary)
    : (cosmicTpl ? buildCosmicProcess(cosmicTpl) : (isPureQa ? [{ say: '检索苍穹开发规范与接口文档，整理回答。', tools: [{ kind: 'search', text: String(prompt || '').slice(0, 28) }] }] : COSMIC_PROCESS));
  var cosmicReply = followUp
    ? buildCosmicFollowUpReply(cosmicTpl, followUp.actionSummary)
    : (cosmicTpl
      ? buildCosmicReply(cosmicTpl)
      : (isPureQa
        ? '这是一个只读查询/问答诉求，未触发开发变更流程。\n\n- **说明**：针对「' + String(prompt || '当前问题').slice(0, 40) + '」，可以直接参考苍穹开发文档或现有单据元数据配置，不会改动当前环境中的表单与插件。\n- **如需直接开发**：告诉我具体要新建的单据名称或需要修改的字段规则（例如「开发一个办公用品领用单」或「给费用报销单增加项目字段」），我将自动开启开发流程并同步实时预览。'
        : COSMIC_REPLY));
  var cosmicAssetDelivered = false;
  if (!task && !example && !isPureQa && cosmicTpl) {
    document.dispatchEvent(new CustomEvent('lingee:cosmic-flow-start', {
      detail: {
        template: cosmicTpl,
        tier: followUp ? 'small' : (devIntent.tier || 'large'),
        stageIdx: instant ? 2 : 1
      }
    }));
  } else if (!task) {
    document.dispatchEvent(new CustomEvent('lingee:cosmic-flow-hide'));
  }
  function notifyCosmicAssetDelivered(){
    if (task || example || isPureQa || !cosmicTpl || cosmicAssetDelivered) return;
    cosmicAssetDelivered = true;
    var appChipLabel = document.querySelector('#chatAppDropdown .chip-label');
    var selectedApp = appChipLabel ? appChipLabel.textContent.trim() : '';
    if (!selectedApp || selectedApp === '关联应用') selectedApp = cosmicTpl.app;
    document.dispatchEvent(new CustomEvent('lingee:cosmic-asset-delivered', {
      detail: { template: cosmicTpl, app: selectedApp, prompt: prompt || '' }
    }));
  }

  var finalText = task ? taskResultText : example
    ? (example.reply || '已为「' + example.title + '」生成模拟产物。\n\n可查看' + example.output + '。')
    : cosmicReply;
  const processSteps = task ? buildTaskProcessSteps(task) : example ? exampleSteps : cosmicProcess;
  let steps = processSteps;
  if (attachments.length) {
    const received = '已收到 ' + attachments.length + ' 个附件。';
    const attachmentStep = { say:received, tools:[{ kind:'tool', name:'会话附件', text:attachments.map(file => file.title).join('、') }] };
    steps = prompt ? [attachmentStep, ...processSteps] : [attachmentStep];
    finalText = received + (prompt ? '\n\n' + finalText : '你希望我根据这些文件做什么？');
  }
  function appendResultArtifact(result) {
    if (task) { appendTaskArtifact(result, task, true); return; }
    if (!example) {
      if (isPureQa) return;
      const card = createCosmicArtifactCard(cosmicTpl);
      result.appendChild(card);
      card._openPreview();
      notifyCosmicAssetDelivered();
      return;
    }
    const isRequirementsDocument = exampleArtifact.type === 'PRD';
    const card = createArtifactCard({
      title:exampleArtifact.docTitle,
      desc:example.output,
      variant:isRequirementsDocument ? undefined : 'app',
      onOpen:() => openChatArtifactViewer('session:' + session.id, exampleArtifact, isRequirementsDocument),
    });
    card.setAttribute('role', 'button');
    card.tabIndex = 0;
    card.addEventListener('keydown', event => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      card.click();
    });
    result.appendChild(card);
    if (!instant && isRequirementsDocument) card._openPreview();
  }
  function showCompletedResult(){
    if(completed || run !== activeResponseRun || !responseEl.isConnected)return;
    if(cancelStream)cancelStream();
    if(process)process.finish();
    timeline.replaceChildren();
    var result=createFinalResult(false);
    timeline.appendChild(result);
    result.querySelector('.markdown-content').innerHTML=renderMarkdown(finalText);
    appendResultArtifact(result);
    appendFooter(finalText);
    scrollChatBottom();
    finishRun();
  }

  if(instant){
    process=appendTurnProcess(responseEl,steps,{instant:true,durationMs:displayMs,displayDurationMs:displayMs,before:timeline});
    showCompletedResult();
    return;
  }
  watchdog=setTimeout(showCompletedResult,90000);

  function beginStream(){
    if (run !== activeResponseRun || !responseEl.isConnected) return;
    if (completed) return;
    var result=createFinalResult(false);
    timeline.appendChild(result);
    var mc=result.querySelector('.markdown-content');
    cancelStream=streamText(mc,finalText,function(){
      if (completed || run !== activeResponseRun || !responseEl.isConnected) return;
      appendResultArtifact(result);
      appendFooter(finalText);
      scrollChatBottom();
      finishRun();
    }, task ? TASK_STREAM_PACE : COSMIC_STREAM_PACE);
  }
  process=appendTurnProcess(responseEl,steps,{before:timeline,displayDurationMs:displayMs,onDone:beginStream});
}
/* 苍穹应用产物卡片：与客户端一致，标题 + 「查看实体、插件、页面等配置结果」，点击打开右侧对应单据预览 */
function createCosmicArtifactCard(tpl){
  var activeTpl = tpl || resolveCosmicFormTemplate('');
  return createArtifactCard({
    title: activeTpl.title,
    desc: '查看实体、插件、页面等配置结果',
    variant: 'app',
    onAccept: function () {
      document.dispatchEvent(new CustomEvent('lingee:cosmic-asset-accepted', {
        detail: { template: activeTpl, code: activeTpl.code, title: activeTpl.title }
      }));
    },
    onOpen: function () {
      var view = document.getElementById('view-chat');
      var side = document.getElementById('chatPreviewSide');
      if (side) side.classList.remove('is-browser');
      applyCosmicPreviewTemplate(activeTpl);
      if (view) view.classList.add('preview-open');
      try { localStorage.setItem('chatPreviewOpen', '1'); } catch (e) {}
      var savedW = localStorage.getItem('chatPreviewWidth');
      if (savedW && side) side.style.width = savedW;
      document.dispatchEvent(new CustomEvent('lingee:cosmic-preview-ready', { detail: { template: activeTpl } }));
    }
  });
}

export { streamText, TASK_STREAM_PACE, appendTaskReadingSummary, renderMarkdown, simulateAIResponse };
