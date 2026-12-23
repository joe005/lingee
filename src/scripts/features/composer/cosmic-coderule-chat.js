import { $ } from '../../core/dom.js';
import { toast } from '../../core/toast.js';
import { viewChat } from '../../core/view.js';
import { findCosmicCapabilityExample } from '../cosmic-capabilities.js';
import { hideAskQuestion, showAskQuestion } from './ask-question.js';
import { openChatArtifactViewer } from './doc-viewer.js';
import { appendAssistantMessage, appendUserMessage, createArtifactCard, escapeHtml, messagesList, scrollChatBottom } from './messages.js';
import { activeSessionId, chatSessions, createChatSession, isMyChatSession, renderChatSessions, saveChatSessions } from './sessions.js';
import { openChatSession } from './session-open.js';
import { appendTurnProcess } from './turn-process.js';
/* 编码规则会话：对齐 coderule-config 技能的真实执行顺序
   搜索业务对象 → 匹配单据头字段 → 拆分与默认值确认 → 校验预览 → 保存前完整配置预览 → 保存 → 启用。
   演示数据为模拟返回，不写入真实编码规则；同一会话只新建一条规则，再次新建时提示新开会话。 */

const TEMPLATE_ID = 'numbering';
const SESSION_TITLE = '配置采购订单编码规则';
const APP_NAME = '采购管理';
const RULE_NAME = '采购订单标准编码';
const RULE_NUMBER = 'CR000128';
const SAMPLE = 'PO20261027-0001';
const TOOL = {
  search:'bamp_cts_post_v2_cts_coderule_agent_searchbizobjects',
  fields:'bamp_cts_post_v2_cts_coderule_agent_querybizobjec_b92f8',
  match:'bamp_cts_post_v2_cts_coderule_agent_matchfields',
  validate:'bamp_cts_post_v2_cts_coderule_agent_validate',
  preview:'bamp_cts_post_v2_cts_coderule_agent_preview',
  save:'bamp_cts_post_v2_cts_coderule_agent_save',
  query:'bamp_cts_post_v2_cts_coderule_agent_query',
  setstatus:'bamp_cts_post_v2_cts_coderule_agent_setstatus',
};

const bizCandidates = [
  { name:'采购订单', id:'pur_purchaseorder', desc:'供应链云 · 单据 · 支持编码规则', rec:true },
  { name:'采购订单变更单', id:'pur_purchaseorder_change', desc:'供应链云 · 单据 · 支持编码规则' },
];
const questions = {
  bizobject: { title:'共搜索到 2 个符合项，请选择业务对象', cancel:'跳过' },
  split: { title:'按此拆分和默认配置继续，还是需要修改拆分或配置其他选项？', cancel:'稍后再定' },
  save: { title:'确认以禁用状态保存编码规则吗？保存成功后，将继续询问是否启用。', cancel:'取消保存' },
  enable: { title:'保存成功，当前规则为禁用状态。是否启用当前规则？', cancel:'保持禁用' },
};
const splitOptions = [
  { label:'按此拆分和默认配置继续', desc:'常量 PO + 系统日期 yyyyMMdd + 4 位流水号，示例 PO20261027-0001', rec:true },
  { label:'流水号改为 6 位', desc:'示例改为 PO20261027-000001，其余保持默认' },
  { label:'配置其他选项', desc:'逐项确认段间分隔符、编号行为与码段参数' },
];
const saveOptions = [
  { label:'以禁用状态保存', desc:'规则先以禁用写入，不校验启用冲突', rec:true },
  { label:'暂不保存', desc:'保留当前配置，不写入编码规则' },
];
const enableOptions = [
  { label:'启用当前规则', desc:'启用后按此规则为新建采购订单取号', rec:true },
  { label:'保持禁用', desc:'规则已保存，暂不参与取号' },
];
const timers = new Map();

function systemDate(){
  const now = new Date();
  return String(now.getFullYear())
    + String(now.getMonth() + 1).padStart(2, '0')
    + String(now.getDate()).padStart(2, '0');
}
function sampleCode(state){
  return 'PO' + systemDate() + '-' + String(1).padStart(state.serialLength, '0');
}
function code(text){
  return '<code>' + escapeHtml(text) + '</code>';
}
function tableHtml(head, rows){
  return '<table><thead><tr>' + head.map(cell => '<th>' + escapeHtml(cell) + '</th>').join('') + '</tr></thead><tbody>'
    + rows.map(row => '<tr>' + row.map(cell => '<td>' + escapeHtml(cell) + '</td>').join('') + '</tr>').join('')
    + '</tbody></table>';
}
function paragraph(html){
  return '<p>' + html + '</p>';
}
function bullets(items){
  return '<ul>' + items.map(item => '<li>' + item + '</li>').join('') + '</ul>';
}

/* 保存前的完整配置预览：按参数指南的分组与顺序组装，聊天与产物预览共用 */
function basicInfoRows(state){
  return [
    ['业务对象', '采购订单 / pur_purchaseorder（用户）'],
    ['规则编码', state.ruleNumber ? state.ruleNumber + '（服务端生成）' : '保存后由服务端生成（默认）'],
    ['规则名称', RULE_NAME + '（用户）'],
    ['使用状态', state.status === 'ENABLE' ? '已启用（启用操作）' : (state.ruleNumber ? '禁用（保存默认）' : '禁用（默认）')],
  ];
}
function behaviorRows(){
  return [
    ['新增显示', '开启（默认）', '新建单据时立即显示系统生成的编号；不需要显示时改为关闭'],
    ['允许修改', '关闭（默认）', '编号生成后能否手工改动；需要人工调整编号时开启'],
    ['校验编码格式', '关闭（默认）', '开启后校验单据修改、导入与系统生成的编码格式是否一致'],
    ['修改时重新编码', '关闭（默认）', '修改作为编码来源的字段后是否重新取号；需要重取时开启'],
    ['更新最大号', '导入单据、下推单据（默认）', '导入或下推的编码匹配本规则时据此更新最大号；勾选修改编码会默认开启允许修改'],
  ];
}
function constantRows(){
  return [['设置值', 'PO（样例）', '每份单据固定显示的前缀；需要换前缀时修改此处']];
}
function dateRows(){
  return [
    ['段间分隔符', '无（样例）', '这一段和上一段之间的符号；日期紧跟常量时不设置'],
    ['显示格式', 'yyyyMMdd（样例）', '2026 年 10 月 27 日显示为 20261027；需要连字符时改为 yyyy-MM-dd'],
    ['流水号依据', '非依据（默认）', '需要按日期分段流水时改为设为依据；需要区分但不显示时改为设为依据但不显示'],
  ];
}
function serialRows(state){
  return [
    ['段间分隔符', '-（样例）', '流水号与日期之间显示 -；不需要连接符号时留空'],
    ['长度', state.serialLength + '（' + (state.serialLength === 6 ? '用户' : '样例') + '）', '流水号最多使用的位数，可设置 1～25 位；编号可能超过当前长度时提前加长'],
    ['起始值', '1（默认）', '第一个流水号从多少开始；需要避开历史编号时可从 1000 开始'],
    ['步长', '1（默认）', '每次编号增加多少；通常保持 1，需要隔号递增时才修改'],
    ['用0补位', '开启（默认）', '流水号不足位数时前面补 0；希望显示为 1 而不补位时关闭'],
    ['超过设置长度时自动升位', '关闭（默认）', '位数用完后是否自动加长；必须固定位数时保持关闭'],
    ['断号补偿', '禁用（默认）', '需要尽量保持编码连续性时启用；启用后需再确认消耗断号与不回收大于最大号的断号'],
  ];
}
function scopeRows(){
  return [
    ['受控组织', '全部组织（默认）', '不设置表示全部组织可用；仅深圳公司使用时只选该公司'],
    ['启动条件', '不限制（默认）', '不设置表示所有单据均可取号；只在特定状态取号时设置条件'],
  ];
}
function structureText(state){
  return '常量 PO｜系统日期 yyyyMMdd｜' + state.serialLength + ' 位流水号';
}

function configNode(state){
  const wrap = document.createElement('section');
  wrap.className = 'markdown-content';
  wrap.innerHTML = '<h2>基础配置 · 基本信息</h2>' + tableHtml(['配置项', '当前设置（来源）'], basicInfoRows(state))
    + '<h2>基础配置 · 编号行为</h2>' + tableHtml(['配置项', '当前设置（来源）', '说明与修改建议'], behaviorRows())
    + '<h2>编码设置</h2>'
    + paragraph('<strong>编码结构</strong>：' + escapeHtml(structureText(state)))
    + paragraph('<strong>编码示例</strong>：' + escapeHtml(sampleCode(state)))
    + '<h3>编码一段（常量）</h3>' + tableHtml(['配置项', '当前设置（来源）', '说明与修改建议'], constantRows())
    + '<h3>编码二段（系统日期）</h3>' + tableHtml(['配置项', '当前设置（来源）', '说明与修改建议'], dateRows())
    + '<h3>编码三段（流水号）</h3>' + tableHtml(['配置项', '当前设置（来源）', '说明与修改建议'], serialRows(state))
    + '<h2>受控组织与启动条件</h2>' + tableHtml(['配置项', '当前设置（来源）', '说明与修改建议'], scopeRows())
    + '<h2>常见场景提示</h2>' + bullets([
      '需要编码连续性：开启断号补偿。',
      '需要编码唯一性：编码规则和本 Skill 均不能保证编码唯一性，需在设计器中为保存、提交操作增加校验。',
    ]);
  return wrap;
}

function reportNode(state, kind){
  const rows = [
    ['规则名称', RULE_NAME],
    ['规则编码', RULE_NUMBER],
    ['使用状态', kind === 'enabled' ? '已启用' : '禁用'],
    ['示例编号', sampleCode(state)],
  ];
  if (kind === 'enabled') rows.push(['启用结果', '启用成功；同业务对象未查询到其他启用规则']);
  const wrap = document.createElement('section');
  wrap.className = 'markdown-content';
  wrap.innerHTML = '<h2>保存结果</h2>' + tableHtml(['配置项', '结果'], rows);
  return wrap;
}

function artifactSections(state){
  return [
    { heading:'基本信息', blocks:[{ table:{ head:['配置项', '当前设置（来源）'], rows:basicInfoRows(state) } }] },
    { heading:'编号行为', blocks:[{ table:{ head:['配置项', '当前设置（来源）', '说明与修改建议'], rows:behaviorRows() } }] },
    { heading:'编码结构', blocks:[{ p:structureText(state) }, { p:'编码示例：' + sampleCode(state) }] },
    { heading:'编码一段（常量）', blocks:[{ table:{ head:['配置项', '当前设置（来源）', '说明与修改建议'], rows:constantRows() } }] },
    { heading:'编码二段（系统日期）', blocks:[{ table:{ head:['配置项', '当前设置（来源）', '说明与修改建议'], rows:dateRows() } }] },
    { heading:'编码三段（流水号）', blocks:[{ table:{ head:['配置项', '当前设置（来源）', '说明与修改建议'], rows:serialRows(state) } }] },
    { heading:'受控组织与启动条件', blocks:[{ table:{ head:['配置项', '当前设置（来源）', '说明与修改建议'], rows:scopeRows() } }] },
    { heading:'保存与启用', blocks:[
      { table:{ head:['结果', '说明'], rows:[
        ['保存', '新增「' + RULE_NAME + '」（' + RULE_NUMBER + '），以禁用状态写入。'],
        ['启用', state.status === 'ENABLE' ? '启用成功，示例编号 ' + sampleCode(state) + '。' : '按用户选择保持禁用。'],
        ['冲突处理', '启用前查询同业务对象启用规则 0 条，未处理冲突规则。'],
      ] } },
      { note:'原型演示：工具返回为模拟数据，未写入真实编码规则。' },
    ] },
  ];
}

function finalText(state){
  return '<h2>配置结果</h2>'
    + paragraph('已为「采购订单」新增编码规则「' + RULE_NAME + '」，示例编号 ' + code(sampleCode(state)) + '。')
    + bullets([
      '保存：新增成功，以禁用状态写入。',
      state.status === 'ENABLE'
        ? '启用：已启用；启用前查询同业务对象启用规则 0 条，未处理冲突规则。'
        : '启用：按你的选择保持禁用，规则已保存但不参与取号。',
      '提示：需要编码连续性可开启断号补偿；编码唯一性需在设计器中为保存、提交操作增加校验，编码规则本身不保证唯一。',
    ])
    + paragraph('本会话为原型演示，工具返回为模拟数据。');
}

function appendArtifactCard(response, session){
  const state = session.cosmicCodeRule;
  const card = createArtifactCard({
    title:RULE_NAME,
    desc:'查看编码结构、码段参数与保存结果',
    variant:'app',
    onOpen:() => openChatArtifactViewer('session:' + session.id, {
      id:'coderule-' + RULE_NUMBER,
      type:'编码规则',
      docTitle:RULE_NAME,
      sections:artifactSections(state),
    }),
  });
  card.setAttribute('role', 'button');
  card.tabIndex = 0;
  card.addEventListener('keydown', event => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    card.click();
  });
  response.append(card);
}

function render(session){
  const state = session.cosmicCodeRule;
  const focused = messagesList.contains(document.activeElement) || $('#ldAskPanel')?.contains(document.activeElement);
  messagesList.replaceChildren();
  let response = null;
  let tools = [];
  function flushTools(){
    if (!tools.length || !response) return;
    appendTurnProcess(response, [{ tools }], { instant:true, durationMs:2000 });
    tools = [];
  }
  for (const block of state.blocks){
    if (block.user){
      flushTools();
      appendUserMessage(block.user, block.skill ? { skill:block.skill } : null);
      response = null;
      continue;
    }
    response ||= appendAssistantMessage(null);
    if (block.tool){ tools.push({ kind:'tool', name:block.tool.name, text:'　' + block.tool.text }); continue; }
    if (block.html){
      flushTools();
      const section = document.createElement('section');
      section.className = 'markdown-content';
      section.innerHTML = block.html;
      response.append(section);
      continue;
    }
    if (block.config){ flushTools(); response.append(configNode(state)); continue; }
    if (block.result){ flushTools(); response.append(reportNode(state, block.result)); continue; }
  }
  flushTools();
  response ||= appendAssistantMessage(null);
  if (state.pending) appendTurnProcess(response, [{ say:state.pending }], { pending:true });
  if (state.phase === 'done') appendArtifactCard(response, session);
  const panel = renderQuestion(session);
  if (focused && !panel) $('#chatInput')?.focus();
  scrollChatBottom();
  return panel;
}

function renderQuestion(session){
  const state = session.cosmicCodeRule;
  const question = questions[state.phase];
  if (!question){
    hideAskQuestion(session.id);
    return null;
  }
  const options = state.phase === 'bizobject' ? bizCandidates
    : state.phase === 'split' ? splitOptions
      : state.phase === 'save' ? saveOptions : enableOptions;
  return showAskQuestion(session.id, {
    key:state.phase,
    title:question.title,
    submitOnSelect:true,
    options,
    cancelLabel:question.cancel,
    onAnswer:index => answer(session, index),
    onCancel:() => cancel(session),
    onCustom:text => {
      const result = answerByText(session, text);
      return result === 'invalid' ? '请输入上方选项之一，或说明要修改的配置。' : '';
    },
  });
}

function update(session){
  const state = session.cosmicCodeRule;
  const opening = session.exchanges[0];
  if (opening){
    opening.waiting = !!questions[state.phase] && !state.pending;
    opening.done = state.phase === 'done';
  }
  saveChatSessions();
  renderChatSessions();
  if (session.id === activeSessionId && !viewChat.classList.contains('hidden')) render(session);
}

function advance(session, next, delay = 900){
  const state = session.cosmicCodeRule;
  if (timers.has(session.id)) return;
  const timer = setTimeout(() => {
    timers.delete(session.id);
    if (!chatSessions.includes(session) || session.cosmicCodeRule !== state) return;
    next();
    state.pending = '';
    update(session);
  }, delay);
  timers.set(session.id, timer);
}

function answer(session, index){
  const state = session.cosmicCodeRule;
  if (state.pending) return;
  if (state.phase === 'bizobject'){
    const candidate = bizCandidates[index];
    if (!candidate) return;
    state.bizObject = candidate.name;
    state.bizObjectId = candidate.id;
    state.blocks.push({ user:candidate.name });
    state.pending = '解析样例 PO20261027-0001，匹配单据头日期字段。';
    update(session);
    advance(session, () => {
      state.blocks.push({ tool:{ name:TOOL.match, text:'单据日期 → billdate（表头字段，匹配度最高）' } });
      state.blocks.push({ tool:{ name:TOOL.fields, text:'已过滤单据编号 isBillNo=true 字段，不作为编码来源与启动条件' } });
      state.blocks.push({ html:
        paragraph('样例 ' + code(SAMPLE) + ' 拆为 3 段：')
        + bullets([
          '编码一段（常量）：' + code('PO') + '，第一段无分隔符',
          '编码二段（系统日期）：' + code('20261027') + '，显示格式 ' + code('yyyyMMdd') + '，段前无分隔符',
          '编码三段（流水号）：' + code('0001') + '，长度 4、起始值 1、步长 1、用0补位开启，段前分隔符 ' + code('-'),
        ])
        + paragraph('全部段间分隔符：' + code('-') + '（仅第三段前使用）。'),
      });
      state.blocks.push({ html:paragraph('关键默认值：新增显示开启、允许修改关闭、校验编码格式关闭、修改时重新编码关闭；更新最大号默认为导入单据与下推单据；受控组织全部组织；启动条件不限制。') });
      state.phase = 'split';
    });
    return;
  }
  if (state.phase === 'split'){
    const option = splitOptions[index];
    if (!option) return;
    const custom = index === 2;
    if (index === 1) state.serialLength = 6;
    state.blocks.push({ user:option.label });
    if (index === 1) state.blocks.push({ html:paragraph('流水号长度已改为 6 位，示例编码相应改为 ' + code(sampleCode(state)) + '。') });
    if (custom) state.blocks.push({ html:paragraph('已按默认配置确认：段间分隔符 ' + code('-') + '、新增显示开启、允许修改关闭、校验编码格式关闭、修改时重新编码关闭、更新最大号 导入单据与下推单据；断号补偿未开启，因此不涉及消耗断号与不回收大于最大号的断号。') });
    state.pending = '提交完整配置做服务端校验，并生成示例编码。';
    update(session);
    advance(session, () => {
      state.blocks.push({ tool:{ name:TOOL.validate, text:'VAL-01～14 自检通过，服务端校验通过，未返回校验问题' } });
      state.blocks.push({ tool:{ name:TOOL.preview, text:sampleCode(state) } });
      state.blocks.push({ html:paragraph('校验通过，示例编码 ' + code(sampleCode(state)) + '。保存前请核对以下完整配置：') });
      state.blocks.push({ config:true });
      state.phase = 'save';
    });
    return;
  }
  if (state.phase === 'save'){
    if (index !== 0) return;
    state.blocks.push({ user:saveOptions[0].label });
    state.pending = '写入编码规则，保存默认为禁用状态。';
    update(session);
    advance(session, () => {
      state.ruleNumber = RULE_NUMBER;
      state.blocks.push({ tool:{ name:TOOL.save, text:'新增成功 · 规则编码 ' + RULE_NUMBER + ' · 使用状态 禁用' } });
      state.blocks.push({ result:'saved' });
      state.phase = 'enable';
    });
    return;
  }
  if (state.phase === 'enable'){
    if (index === 0){
      state.blocks.push({ user:enableOptions[0].label });
      state.pending = '查询同业务对象的启用规则，确认无冲突后启用。';
      update(session);
      advance(session, () => {
        state.blocks.push({ tool:{ name:TOOL.query, text:'status=ENABLE · 同业务对象已启用规则 0 条，未发现冲突' } });
        state.blocks.push({ tool:{ name:TOOL.setstatus, text:'status=ENABLE · 启用成功' } });
        state.status = 'ENABLE';
        state.blocks.push({ result:'enabled' });
        state.blocks.push({ html:finalText(state) });
        state.phase = 'done';
      });
      return;
    }
    state.blocks.push({ user:enableOptions[1].label });
    state.blocks.push({ result:'kept' });
    state.blocks.push({ html:finalText(state) });
    state.phase = 'done';
    update(session);
  }
}

function cancel(session){
  const state = session.cosmicCodeRule;
  if (state.pending) return;
  if (state.phase === 'enable'){
    answer(session, 1);
    return;
  }
  if (state.phase === 'save'){
    state.blocks.push({ html:paragraph('操作已取消，配置未写入。需要时可以让我重新校验或保存。') });
    state.phase = 'done';
    update(session);
    return;
  }
  state.blocks.push({ html:paragraph('已停在当前步骤，需要继续时可以直接选择上方选项。') });
  update(session);
}

/* 自然语言回答：与上方选项等价，返回 handled / invalid */
function answerByText(session, text){
  const state = session.cosmicCodeRule;
  const value = String(text || '').trim();
  if (!value) return 'invalid';
  if (state.pending) return 'handled';
  if (state.phase === 'done'){
    if (state.status === 'ENABLE' && /启用/.test(value)){
      state.blocks.push({ user:value });
      state.blocks.push({ html:paragraph('当前规则已启用，无需重复启用。') });
      update(session);
      return 'handled';
    }
    if (/^启用/.test(value) || /启用(?:这条|当前)?规则/.test(value)){
      state.status = 'DISABLE';
      state.blocks.push({ user:value });
      state.pending = '查询同业务对象的启用规则，确认无冲突后启用。';
      update(session);
      advance(session, () => {
        state.blocks.push({ tool:{ name:TOOL.query, text:'status=ENABLE · 同业务对象已启用规则 0 条，未发现冲突' } });
        state.blocks.push({ tool:{ name:TOOL.setstatus, text:'status=ENABLE · 启用成功' } });
        state.status = 'ENABLE';
        state.blocks.push({ result:'enabled' });
        state.blocks.push({ html:finalText(state) });
      });
      return 'handled';
    }
    if (findCosmicCapabilityExample(value)?.id === TEMPLATE_ID){
      state.blocks.push({ user:value });
      state.blocks.push({ html:paragraph('为避免混淆，请新开会话后再新建或修改其他编码规则。本会话已新增「' + RULE_NAME + '」，不能再新建第二条。') });
      update(session);
      return 'handled';
    }
    return 'invalid';
  }
  if (state.phase === 'bizobject'){
    if (/变更单/.test(value)) answer(session, 1);
    else if (/采购订单/.test(value)) answer(session, 0);
    else return 'invalid';
    return 'handled';
  }
  if (state.phase === 'split'){
    if (/6\s*位|六位|000001/.test(value)) answer(session, 1);
    else if (/其他|更多配置|修改配置|配置其他/.test(value)) answer(session, 2);
    else if (/按此|继续|默认|可以|好的|确认/.test(value)) answer(session, 0);
    else return 'invalid';
    return 'handled';
  }
  if (state.phase === 'save'){
    if (/取消|暂不|不要/.test(value)) cancel(session);
    else if (/保存|确认|可以|好的|是/.test(value)) answer(session, 0);
    else return 'invalid';
    return 'handled';
  }
  if (state.phase === 'enable'){
    if (/保持禁用|不用|不启用|否|暂不/.test(value)) answer(session, 1);
    else if (/启用|可以|好的|是/.test(value)) answer(session, 0);
    else return 'invalid';
    return 'handled';
  }
  return 'invalid';
}

function activeRuleSession(){
  return chatSessions.find(session => session.id === activeSessionId && session.cosmicCodeRule && isMyChatSession(session));
}

export function isCodeRulePrompt(text){
  return findCosmicCapabilityExample(text)?.id === TEMPLATE_ID;
}

export function openCodeRuleSession(session){
  const state = session.cosmicCodeRule;
  state.pending ??= '';
  if (state.pending){
    /* 刷新或切回会话时推进定时器已丢失：撤回未完成的回答，重新显示当前步骤的询问 */
    state.pending = '';
    if (state.blocks[state.blocks.length - 1]?.user) state.blocks.pop();
  }
  session.teamId = '';
  render(session);
  renderChatSessions();
}

export function startCodeRuleSession(prompt, skill){
  const example = findCosmicCapabilityExample(prompt);
  const session = createChatSession(SESSION_TITLE, null, APP_NAME);
  session.projectId = 'cosmic-app-dev';
  session.exchanges.push({ prompt:prompt || example?.prompt || SAMPLE, done:false });
  session.cosmicCodeRule = {
    phase:'bizobject',
    serialLength:4,
    status:'DISABLE',
    ruleNumber:'',
    bizObject:'',
    bizObjectId:'',
    pending:'',
    blocks:[
      { user:prompt || example?.prompt || SAMPLE, skill },
      { tool:{ name:TOOL.search, text:'keyword=采购订单 · limit=20 · 共搜索到 2 个符合项' } },
      { html:paragraph('先确认业务对象。同一业务对象可存在多条编码规则，请选择要配置的对象。') },
    ],
  };
  saveChatSessions();
  openChatSession(session.id);
}

export function handleCodeRuleSend(text){
  const session = activeRuleSession();
  if (!session) return false;
  if (answerByText(session, text) !== 'handled') toast('请选择会话中的选项，或说明要修改的编码规则配置。');
  return true;
}
