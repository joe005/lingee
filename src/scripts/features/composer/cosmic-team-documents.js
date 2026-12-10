import { procurementRequirementsDocument } from './cosmic-team-requirements.js';

const table = (head, rows) => ({ table:{ head, rows } });

export const cosmicTeamStages = [
  {
    id:'requirements', name:'需求文档', type:'PRD',
    description:'范围、字段取值、权限与验收条件',
    process:[
      { say:'本次演示使用采购申请单。我先整理单据主流程和需要业务方确认的规则。', tools:[{ kind:'search', text:'查阅需求规格示例：产品概述、业务流程、用户故事与验收' }] },
      { say:'我会把操作、状态和数据范围对应到可验收的业务场景。', tools:[{ kind:'think', text:'未明确的默认值和权限范围列为待确认项。' }, { kind:'edit', text:'准备 requirements.md 模拟预览' }] },
    ],
  },
  {
    id:'design', name:'架构设计', type:'SPEC', title:'架构设计文档',
    description:'业务对象、字段映射、扩展边界与依赖',
    process:[
      { say:'需求文档已确认，我先核对对象关系和现有配置的复用边界。', tools:[{ kind:'search', text:'实施设计示例：元数据、行为及集成' }] },
      { say:'我会记录单据状态流转与权限边界，再列出实现和验收的依赖。', tools:[{ kind:'think', text:'区分状态和权限约束、可配置规则与需要扩展的插件。' }, { kind:'edit', text:'准备 design.md 模拟预览' }] },
    ],
    sections:[
      { heading:'设计输入与实现顺序', blocks:[{ p:'以上一阶段确认的 PRD 为准。对象、字段及操作标识在实施前从目标环境核对，文档中的候选设计需与回读结果对照。' }, table(['工作项','依赖与边界'], [
        ['元数据和页面','先确认宿主应用、对象身份、字段类型与表单布局。'],
        ['业务行为','按 PRD 配置状态、权限和业务校验。自定义校验通过合适的操作插件承接。'],
        ['数据与验收','核对字段来源、失败行为及保存一致性，再按验收条目验证。'],
      ])] },
    ],
    example:[
      { heading:'单据模型与页面结构', blocks:[table(['对象或页面','设计','依赖'], [
        ['申请单头与申请分录','单头保存申请人、部门、日期、事由与状态。分录通过父单关联，保存物料、单位、数量及期望到货日期。','核对应用、部门和物料引用。'],
        ['申请列表与编辑页','列表按单号、部门、日期和状态筛选。详情展示表头、明细和审批记录。','复用单据列表及标准单据控件。'],
        ['审批记录','一张单据保留多次处理记录，展示处理人、时间、结果和意见。','优先使用审批历史的现成能力。'],
      ])] },
      { heading:'状态、校验与权限', blocks:[table(['需求','设计','失败处理'], [
        ['REQ-01 草稿保存','组织与单号联合判重。表头和分录一并保存，可重开继续编辑。','重复单号或保存失败时保留录入数据。'],
        ['REQ-02 提交校验','提交时校验部门、事由、明细有效性和到货日期。通过后才转待审批。','标出字段和行号，保留原状态。'],
        ['REQ-03 审批流转','待审批单据只读，审批人可审核或填写意见驳回。申请人可修改已驳回单据并重提。','校验当前状态，阻止重复审批。'],
        ['REQ-04 数据权限','列表、详情和操作统一验证组织、申请人及审批分派。','拒绝越权访问且不返回业务数据。'],
      ])] },
      { heading:'开发依赖与验收映射', blocks:[{ ol:['先核对应用与基础资料，配置单据、列表及草稿保存（AC-01）。','配置提交校验和审批流转，分别验证缺失字段、驳回重提和审批记录（AC-02、AC-03）。','绑定角色与组织范围，验证跨组织访问及未分配审批人操作（AC-04）。'] }] },
    ],
  },
  {
    id:'implementation', name:'开发实现', type:'开发预览', title:'开发预览',
    description:'查看采购申请单的表单、列表与开发配置',
    process:[
      { say:'我先按已确认的设计生成采购申请单的表头和明细布局。', tools:[{ kind:'search', text:'App Build 参考：单据表单、分录与操作栏' }] },
      { say:'我会打开表单示例，供你检查字段位置、明细布局和单据操作。', tools:[{ kind:'tool', name:'模拟配置检查', text:'核对表头字段、明细列与操作栏' }, { kind:'edit', text:'生成采购申请单表单预览' }] },
    ],
  },
  {
    id:'verification', name:'测试验证', type:'验收报告', title:'测试验收报告',
    description:'验收矩阵、取证要求与结论',
    process:[
      { say:'我根据已确认需求和实现清单整理端到端、边界和权限用例。', tools:[{ kind:'search', text:'苍穹端到端验收参考：验收条件、检查点与证据' }] },
      { say:'我会分开列出预期结果和实际证据，未执行的用例保留状态。', tools:[{ kind:'tool', name:'模拟用例核对', text:'检查主流程、重复操作和组织权限覆盖' }, { kind:'edit', text:'准备 verification.md 模拟预览' }] },
    ],
    sections:[
      { heading:'验收执行口径', blocks:[{ ul:['按同一记录走通主流程，记录起始状态、关键操作、结果和重开后的回读值。','边界测试只改变一个触发条件，按授权和未授权角色分别取证。','当前会话仅整理演示用例。真实目标环境、执行时间、证据和验收结论待补。'] }] },
    ],
    example:[
      { heading:'演示数据与覆盖', blocks:[{ p:'使用组织 A 的申请单 PR-DEMO-001，申请日期 12 月 8 日，分录物料 M001、申请数量 10、期望到货日期 12 月 15 日。准备申请人、获分派的审批人、未获分派的审批人和组织 B 对照账号。计划 4 项，已执行 0 项。' }] },
      { heading:'验收矩阵', blocks:[table(['编号','步骤与预期','应保留的证据','状态'], [
        ['AC-01', '留空部门保存草稿，从列表重开核对明细。再次使用相同单号保存应被拦截。','申请单号、重开后的明细、重复单号提示。','未执行'],
        ['AC-02', '部门为空且数量为 0 时提交应失败。补齐部门与有效数量后提交，状态转待审批，申请人只读。','字段和行级提示、状态和操作可用性。','未执行'],
        ['AC-03', '审批人填写意见后驳回，申请人修改并重提，再由审批人审核。重开确认已审核且审批记录完整。','驳回意见、历次状态、审批人和时间。','未执行'],
        ['AC-04', '切换组织 B 账号查询及打开组织 A 的单据，再以未获分派的审批人尝试审核。','角色、列表结果、详情与操作拒绝反馈。','未执行'],
      ])] },
      { heading:'验收结论', blocks:[{ note:'本阶段输出模拟验收报告。测试计划可以确认，业务验收须在目标环境执行后另行确认。' }] },
    ],
  },
];

export function cosmicTeamDocument(workflow, stage, index) {
  if (stage.id === 'requirements') {
    const document = procurementRequirementsDocument({
      revisions:workflow.reviews[0],
      confirmed:workflow.confirmed > 0,
      application:'采购管理（演示名称，编码待回读）',
      source:'采购申请单演示场景',
    });
    return { id:stage.id, type:stage.type, ...document };
  }
  if (stage.id === 'implementation') {
    return { id:stage.id, type:stage.type, docTitle:'采购申请单 · ' + stage.title };
  }
  const revisions = workflow.reviews[index];
  const priorNotes = cosmicTeamStages.slice(0, index).flatMap((earlier, earlierIndex) =>
    workflow.reviews[earlierIndex].map(note => earlier.name + '：' + note));
  const sections = [
    { heading:'演示范围', blocks:[{ p:'采购申请单从新建、保存草稿到提交、审核及驳回重提，包含列表查询和数据权限。' }] },
    ...stage.sections,
    ...stage.example,
  ];
  if (priorNotes.length) sections.push({ heading:'前序确认意见', blocks:[{ ul:priorNotes }] });
  if (revisions.length) sections.push({ heading:'本阶段修改意见', blocks:[{ ul:revisions }] });
  sections.push({ heading:'文档确认状态', blocks:[{ p:index < workflow.confirmed ? '已确认' : '待确认 · 第 ' + (revisions.length + 1) + ' 版' }] });
  return { id:stage.id, type:stage.type, docTitle:'采购申请单 · ' + stage.title, sections };
}
