import { $ } from '../../core/dom.js';
import { viewChat } from '../../core/view.js';
import { syncTogglePreviewBtn } from '../chat.js';
import { renderExpertChips } from '../expert/chips.js';
import { procurementRequirementsDocument } from './cosmic-team-requirements.js';
import { closeChatDocViewer, openChatArtifactViewer } from './doc-viewer.js';
import { appendAssistantMessage, appendUserMessage, createArtifactCard, createFinalResult, scrollChatBottom } from './messages.js';
import { requirementsDevelopmentPrompt } from './predicted-prompt.js';
import { closePurchaseDevelopmentPreview, openPurchaseDevelopmentPreview } from './preview.js';
import { openChatSession } from './session-open.js';
import { chatSessions, createChatSession, isMyChatSession, renderChatSessions, saveChatSessions } from './sessions.js';
import { renderMarkdown } from './stream.js';
import { appendTurnProcess } from './turn-process.js';

const title = '需求分析 · 采购申请单';
const skill = '苍穹需求分析';
const dialogue = [
  {
    prompt:'帮我梳理采购管理里的采购申请单需求。各部门现在用表格报需求，希望能在线申请和审批。',
    process:[{ say:'我会用苍穹需求分析技能，对照已有的需求规格示例，先澄清交付范围。', tools:[
      { kind:'skill', text:skill },
      { kind:'search', text:'查阅采购申请单需求规格示例与验收编号。' },
    ] }],
    response:'这一期先做采购申请本身，还是也要从申请单生成采购订单？申请人需要查询本人申请和审批意见吗？',
  },
  {
    prompt:'这一期只做采购申请。申请人可以暂存、提交和查询本人申请，审批人可以审核或驳回。驳回后修改并重提，保留每次审批意见。采购订单另做。',
    process:[{ say:'我已整理草稿、待审批、已审核和已驳回四个状态，接下来核对提交校验与可见范围。', tools:[
      { kind:'think', text:'区分保存草稿与提交审批的校验，记录跨组织访问的验收条件。' },
    ] }],
    response:'请确认三个口径：申请单号是否先手工录入、同组织内唯一？数量和到货日期在提交时怎么校验？审批人是否只看授权组织内分派给自己的申请？',
  },
  {
    prompt:'单号先手工填，同组织内唯一。草稿可以留空部分字段，提交至少有一行明细，数量大于零，到货日期不早于申请日。审批人只看授权组织内分派给自己的单据。部门是否默认带入、审批人具体怎么分派，先列为待确认。',
    process:[{ say:'我会把确认的内容写入标准需求规格，把待确认项和验收条件单独列出。', tools:[
      { kind:'edit', text:'生成采购申请单模拟需求规格，关联 REQ-01 至 REQ-04 与 AC-01 至 AC-04。' },
    ] }],
    response:'已生成 **采购申请单需求规格说明书**，包含字段、操作、状态、数据权限和四项验收标准。部门默认值与审批分派规则已列入待确认事项。',
  },
];

const devTitle = '开发实现 · 采购申请单';
const devSkill = '苍穹开发实现';
const devDialogue = [
  {
    prompt:'按采购申请单需求规格开始开发，先出表单、列表和状态流转。',
    process:[{ say:'我会用苍穹开发实现技能，先读取需求规格里的字段、状态与验收编号。', tools:[
      { kind:'skill', text:devSkill },
      { kind:'search', text:'读取采购申请单需求规格 REQ-01 至 REQ-04 与 AC-01 至 AC-04。' },
    ] }],
    response:'已定位需求：申请单号、申请部门、申请人、到货日期与明细表格，状态为草稿、待审批、已审核和已驳回。单号手工录入同组织唯一，提交时校验明细、数量和到货日期，按需求文档实现后确认即可继续生成插件。',
  },
  {
    prompt:'确认。插件里保存校验单号唯一，提交校验明细不为空、数量大于零、到货日期不早于申请日；驳回后可修改重提并保留审批意见。',
    process:[{ say:'已在保存与提交动作上挂校验插件，接下来补审批意见留痕与列表权限过滤。', tools:[
      { kind:'think', text:'对齐 REQ-02 校验口径，按 AC-04 过滤授权组织与分派审批人。' },
    ] }],
    response:'表单、列表和插件已生成：保存动作校验单号唯一，提交动作校验明细与到货日期，驳回重提保留历次审批意见，列表按授权组织与分派审批人过滤。',
  },
  {
    prompt:'继续把表单布局和插件配置整理成可预览的样子。',
    process:[{ say:'我正在汇总实体字段、列表视图与插件配置，生成开发预览。', tools:[
      { kind:'edit', text:'生成采购申请单开发预览，覆盖表单、列表、实体与插件配置。' },
    ] }],
    response:'开发实现完成，可在开发预览中查看采购申请单的表单、列表视图、实体字段和插件配置。',
  },
];

export function initCosmicRequirementsDemo() {
  $('[data-session="cosmic-requirements-demo"]')?.addEventListener('click', () => {
    let session = chatSessions.find(row => row.cosmicRequirementsDemo && isMyChatSession(row));
    if (!session) {
      session = createChatSession(title, null, '采购管理');
      session.cosmicRequirementsDemo = true;
      session.executionPick = { kind:'expert', id:'cosmic-product-manager', auto:false };
      session.executionLocked = true;
      session.teamId = '';
      session.exchanges = dialogue.map(({ prompt, response }) => ({ prompt, response, done:true }));
      saveChatSessions();
    }
    openChatSession(session.id);
  });
  $('[data-session="cosmic-dev-demo"]')?.addEventListener('click', () => {
    let session = chatSessions.find(row => row.cosmicDevDemo && isMyChatSession(row));
    if (!session) {
      session = createChatSession(devTitle, null, '采购管理');
      session.cosmicDevDemo = true;
      session.executionPick = { kind:'expert', id:'cosmic-app-development-expert', auto:false };
      session.executionLocked = true;
      session.teamId = '';
      session.exchanges = devDialogue.map(({ prompt, response }) => ({ prompt, response, done:true }));
      saveChatSessions();
    }
    openChatSession(session.id);
  });
}

function appendDevFollowUp(turn) {
  appendUserMessage(turn.prompt, turn.skill ? { skill:turn.skill } : null);
  appendRequirementsReply(turn.response);
}

export function openCosmicDevDemo(session) {
  viewChat.classList.remove('preview-open');
  syncTogglePreviewBtn();
  renderExpertChips();
  const input = $('#chatInput');
  input.textContent = '';
  input.contentEditable = 'true';
  input.setAttribute('data-placeholder', '布置开发任务，输入 / 调用技能或命令');

  let finalResponse;
  devDialogue.forEach((turn, index) => {
    appendUserMessage(turn.prompt, index === 0 ? { skill:devSkill, app:session.cosmicAppName } : null);
    finalResponse = appendRequirementsReply(turn.response, turn.process, index);
  });
  appendPreviewCard(finalResponse, {
    title:'采购申请单 · 开发预览',
    variant:'app',
    onOpen:openDevelopmentPreview,
  });
  session.exchanges.slice(devDialogue.length).forEach(appendDevFollowUp);
  openDevelopmentPreview();
  input.dispatchEvent(new Event('input', { bubbles:true }));
  input.focus({ preventScroll:true });
  renderChatSessions();
  scrollChatBottom();
}

export function addCosmicDevFollowUp(session, prompt, skill) {
  let reply = '这条演示可继续补充插件校验、调整表单布局或整理部署清单。';
  if (/部署|发布/.test(prompt)) {
    reply = '已生成 **部署清单**：表单、列表、状态流与校验插件随应用包发布，插件部署状态可在开发预览中查看。';
  } else if (/校验|规则/.test(prompt)) {
    reply = '当前校验覆盖三条：保存时单号同组织唯一，提交时明细不为空且数量大于零，提交时到货日期不早于申请日。需要新增规则可以直接说。';
  } else if (/用例|测试|验收/.test(prompt)) {
    reply = '## 采购申请单开发自测\n\n1. **单号重复**：同组织重复单号保存应被拦截。\n2. **零数量提交**：提交应失败并定位到明细行。\n3. **驳回重提**：驳回后修改重提，历次审批意见保留。\n4. **权限**：跨组织账号查不到单据，未分派审批人无法审核。';
  }
  const turn = { prompt, response:reply, done:true, skill };
  session.exchanges.push(turn);
  saveChatSessions();
  appendDevFollowUp(turn);
  renderChatSessions();
  scrollChatBottom();
}

function appendRequirementsReply(text, process, index) {
  const response = appendAssistantMessage();
  if (process) appendTurnProcess(response, process, { instant:true, durationMs:4000 + index * 1000 });
  const result = createFinalResult(false);
  result.querySelector('.markdown-content').innerHTML = renderMarkdown(text);
  response.append(result);
  return response;
}

function appendPreviewCard(response, options) {
  const card = createArtifactCard(options);
  card.setAttribute('role', 'button');
  card.tabIndex = 0;
  card.addEventListener('keydown', event => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    card.click();
  });
  response.append(card);
}

function openDevelopmentPreview() {
  closeChatDocViewer(true);
  openPurchaseDevelopmentPreview();
}

function appendFollowUp(turn) {
  appendUserMessage(turn.prompt, turn.skill ? { skill:turn.skill } : null);
  const response = appendRequirementsReply(turn.response);
  if (turn.developmentPreview) {
    appendPreviewCard(response, {
      title:'采购申请单 · 开发预览',
      variant:'app',
      onOpen:openDevelopmentPreview,
    });
  }
}

export function addCosmicRequirementsFollowUp(session, prompt, skill) {
  const developmentPreview = prompt === requirementsDevelopmentPrompt
    || /^(?:请|帮我)?(?:按[^。！？]*?)?(?:开始|继续)?(?:开发|实现)/u.test(prompt);
  let reply = '这条演示可根据需求文档继续开发采购申请单，也可整理评审清单或验收用例。';
  if (developmentPreview) {
    reply = '已根据需求文档生成 **采购申请单开发预览**。可查看表单、列表、实体和插件配置。部门默认值与审批分派规则继续保留在文档的待确认事项中。';
  } else if (/用例|测试|验收/.test(prompt)) {
    reply = '## 采购申请单验收用例\n\n1. **AC-01 草稿**：留空部门保存，重开后核对明细，同组织重复单号应被拦截。\n2. **AC-02 提交**：以零数量提交应失败，修正明细后进入待审批。\n3. **AC-03 审批**：驳回后修改并重提，审核通过后保留历次审批意见。\n4. **AC-04 权限**：跨组织账号查不到单据，未分派的审批人无法审核。';
  } else if (/评审|确认/.test(prompt)) {
    reply = '## 采购申请单评审清单\n\n1. **申请部门默认值**：确认是否从申请人档案带入，以及用户能否切换授权范围内的部门。\n2. **审批人分派**：确认按部门负责人还是固定角色分派，以及未配置审批人时的处理方式。\n\n以上两项仍待业务确认，待评审的需求文档保留原记录。';
  }
  const turn = { prompt, response:reply, done:true, developmentPreview, skill };
  session.exchanges.push(turn);
  saveChatSessions();
  appendFollowUp(turn);
  if (developmentPreview) openDevelopmentPreview();
  renderChatSessions();
  scrollChatBottom();
}

export function openCosmicRequirementsDemo(session) {
  viewChat.classList.remove('preview-open');
  syncTogglePreviewBtn();
  renderExpertChips();
  const input = $('#chatInput');
  input.textContent = '';
  input.contentEditable = 'true';
  input.setAttribute('data-placeholder', '布置开发任务，输入 / 调用技能或命令');

  let finalResponse;
  dialogue.forEach((turn, index) => {
    appendUserMessage(turn.prompt, index === 0 ? { skill, app:session.cosmicAppName } : null);
    finalResponse = appendRequirementsReply(turn.response, turn.process, index);
  });

  const artifact = {
    id:'purchase-request-requirements',
    type:'需求文档',
    ...procurementRequirementsDocument({
      source:'苍穹开发场景 · 需求分析会话',
      clarifications:[
        ['Q-03', '本期覆盖采购申请、审批和驳回重提，采购订单另行开发。', '功能范围、REQ-03', '已确认'],
        ['Q-04', '手工单号同组织唯一，草稿允许暂存未录完整的数据，提交时校验明细、数量和到货日期。', 'REQ-01、REQ-02', '已确认'],
        ['Q-05', '审批人只查看授权组织内分派给自己的申请。', 'REQ-04', '已确认'],
      ],
    }),
  };
  const openPreview = () => {
    closePurchaseDevelopmentPreview();
    openChatArtifactViewer('session:' + session.id, artifact, true);
  };
  appendPreviewCard(finalResponse, {
    title:artifact.docTitle,
    variant:'app',
    onOpen:openPreview,
  });
  session.exchanges.slice(dialogue.length).forEach(appendFollowUp);
  openPreview();
  input.dispatchEvent(new Event('input', { bubbles:true }));
  input.focus({ preventScroll:true });
  renderChatSessions();
  scrollChatBottom();
}
