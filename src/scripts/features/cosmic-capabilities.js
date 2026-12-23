import { deliveryExamples, designExamples, implementationExamples, kingScriptExample, releaseExamples, validationExamples } from './cosmic-lifecycle-examples.js';
import { integrationConnectionExample, integrationExamples } from './cosmic-integration-examples.js';

export const localEnvironmentTemplate = {
  id:'install-local-environment',
  label:'环境准备',
  title:'安装、升级本地环境',
  prompt:'请帮我安装苍穹本地开发环境',
};

/* 苍穹新会话与演示回执共用同一组能力示例。 */
const starterExamples = [
  {
    id:'form', label:'单据与表单',
    title:'创建采购申请单', output:'表单结构、字段清单和列表配置',
    prompt:'创建采购申请单。表头包含申请部门、申请日期，明细包含物料、数量和金额。请给出表单布局、字段清单和列表预览。',
    process:'梳理表头和明细结构，校验字段类型并生成列表配置。',
    sections:[
      { heading:'表单结构', blocks:[{ table:{ head:['区域','字段','规则'], rows:[
        ['表头','申请部门','组织，必填'], ['表头','申请日期','日期，必填'],
        ['明细','物料','基础资料，必填'], ['明细','数量','小数，大于 0'], ['明细','金额','金额，保留两位小数'],
      ] } }] },
      { heading:'列表与验证', blocks:[{ ul:['列表列出单据编号、申请部门、申请日期和金额，支持按部门和日期筛选。','演示验收：有明细的有效申请可预览，缺少部门或数量为 0 时提示校验。'] }] },
    ],
  },
  {
    id:'flow', label:'规则与流程',
    title:'采购申请转采购订单', output:'单据转换规则、字段映射和验证用例',
    prompt:'为采购申请到采购订单配置单据转换（BOTP），映射供应商、物料和数量。只转换已审核且尚未下推的明细，并给出验证用例。',
    process:'读取源单与目标单结构，检查映射和准入条件。',
    sections:[
      { heading:'采购申请 → 采购订单', blocks:[{ table:{ head:['采购申请','采购订单','映射方式'], rows:[
        ['建议供应商','供应商','按供应商分单'], ['物料','物料','明细逐行复制'], ['申请数量','采购数量','带入未下推数量'],
      ] } }] },
      { heading:'验证用例', blocks:[{ table:{ head:['输入','预期'], rows:[
        ['已审核、未下推，数量 5','生成采购订单明细，采购数量为 5'],
        ['申请未审核','不允许下推'],
        ['明细已全部下推','不重复生成目标明细'],
      ] } }] },
    ],
  },
  {
    id:'plugin', label:'操作插件',
    title:'提交时校验采购数量', output:'插件挂载点、校验逻辑和测试用例',
    prompt:'给采购申请单增加提交校验。明细数量必须大于零，失败时提示具体行号。给出插件挂载点和验证用例。',
    process:'确认提交事件的挂载点，拟定逐行校验逻辑。',
    sections:[
      { heading:'提交操作插件', blocks:[{ p:'在提交前逐行检查明细数量。数量为空、为零或小于零时阻止提交，并返回首条异常的行号。' }] },
      { heading:'验证用例', blocks:[{ ul:['数量为 1：提交校验通过。','第 2 行数量为 0：提示“第 2 行：采购数量必须大于零”。'] }] },
    ],
  },
  {
    id:'page', label:'自定义页面',
    title:'开发供应商跟进看板', output:'KWC 页面结构、组件和控制器说明',
    prompt:'开发一个 KWC 供应商跟进页面，支持按负责人筛选并打开对应单据。先给出页面结构与控制器方案。',
    process:'拆分页头筛选、数据列表和单据跳转事件。',
    sections:[
      { heading:'KWC 页面结构', blocks:[{ ul:['筛选区：负责人、跟进状态。','列表区：供应商、负责人、最近跟进时间、状态。','行操作：点击查看并打开关联单据。'] }] },
      { heading:'控制器', blocks:[{ p:'筛选条件变化时重置分页。点击行操作时，将选中的单据标识传给跳转逻辑。' }] },
    ],
  },
  {
    id:'report', label:'报表与查询',
    title:'汇总待收货订单', output:'查询条件、汇总口径和明细样例',
    prompt:'按供应商汇总已审核未收货的采购订单，支持按组织和日期筛选，点击汇总结果可查看对应订单明细。',
    process:'梳理待收货口径，校验分组和下钻条件。',
    sections:[
      { heading:'待收货统计', blocks:[
        { p:'统计已审核订单，以采购数量减已收货数量作为待收货数量，仅保留待收货数量大于 0 的明细。' },
        { table:{ head:['供应商','订单数','待收货数量'], rows:[['示例供应商 A','2','25'],['示例供应商 B','1','8']] } },
      ] },
      { heading:'明细下钻', blocks:[{ p:'沿用组织和日期条件，并追加当前供应商作为过滤条件。' }] },
    ],
  },
  {
    id:'api', label:'开放接口',
    title:'生成采购申请查询接口', output:'接口定义及请求、响应样例',
    prompt:'为采购申请单生成只读查询 API，支持按单号和申请日期分页查询，并提供请求和响应样例。',
    process:'确认允许查询的字段和分页参数，生成请求与响应样例。',
    sections:[
      { heading:'接口定义', blocks:[{ table:{ head:['请求参数','用途'], rows:[
        ['billNo','按单号查询'], ['requestDate','按申请日期筛选'], ['page / pageSize','分页，默认第 1 页，每页 20 条'],
      ] } }, { note:'以下路径与返回数据仅为演示示例。' }] },
      { heading:'请求示例', blocks:[{ code:'GET /demo/purchase-requests?billNo=PR-DEMO-001&page=1&pageSize=20' }] },
      { heading:'响应示例', blocks:[{ code:JSON.stringify({ total:1, items:[{ billNo:'PR-DEMO-001', department:'采购部', requestDate:'2026-12-08' }] }, null, 2) }] },
    ],
  },
];

const alternateExamples = [
  {
    label:'基础资料扩展',
    title:'扩展供应商档案',
    prompt:'扩展供应商档案，增加合作等级和最近评估日期，在列表中显示并支持按等级筛选。请给出表单字段、列表配置和验证用例。',
    process:'检查供应商档案的扩展字段，整理列表展示和筛选配置。',
    sections:[
      { heading:'扩展字段', blocks:[{ table:{ head:['字段','类型'], rows:[['合作等级','枚举，A/B/C'],['最近评估日期','日期']] } }] },
      { heading:'列表与验证', blocks:[{ p:'列表显示新增字段。按 B 级筛选时，仅返回合作等级为 B 的供应商。' }] },
    ],
  },
  {
    title:'采购订单转收货单',
    prompt:'配置采购订单到收货单的单据转换（BOTP），带入供应商、物料和未收货数量，只处理已审核订单，并给出验证用例。',
    process:'核对采购订单与收货单的字段映射和收货数量口径。',
    sections:[
      { heading:'采购订单 → 收货单', blocks:[{ p:'带入供应商，逐行映射物料，以采购数量减已收货数量作为本次可收数量。' }] },
      { heading:'验证用例', blocks:[{ ul:['已审核订单数量 10，已收货 4：可带入数量 6。','未审核或已全部收货：不生成收货明细。'] }] },
    ],
  },
  {
    title:'提交时校验报价有效期',
    prompt:'给销售报价单增加提交校验，报价有效期不得早于报价日期。给出插件挂载点、失败提示和验证用例。',
    process:'定位提交前事件，检查报价日期和有效期字段。',
    sections:[
      { heading:'提交操作插件', blocks:[{ p:'提交前检查有效期是否早于报价日期。不通过时提示“有效期不得早于报价日期”。' }] },
      { heading:'验证用例', blocks:[{ ul:['有效期等于报价日期：通过。','有效期早于报价日期：阻止提交。'] }] },
    ],
  },
  {
    title:'开发待收货工作台',
    prompt:'开发一个 KWC 待收货工作台，按供应商和到货日期筛选，并可打开采购订单。给出页面结构、组件与控制器说明。',
    process:'拆分筛选组件、订单列表和单据跳转动作。',
    sections:[
      { heading:'KWC 页面结构', blocks:[{ ul:['筛选区：供应商、预计到货日期。','列表区：采购订单号、物料和未收货数量。'] }] },
      { heading:'控制器', blocks:[{ p:'加载已审核且仍有待收货数量的订单；点击订单号打开关联单据。' }] },
    ],
  },
  {
    title:'汇总费用报销金额',
    prompt:'按费用类型汇总已审核的报销金额，支持按组织和日期筛选，并可下钻到报销明细。',
    process:'确定已审核报销的统计范围与按费用类型下钻的条件。',
    sections:[
      { heading:'报销汇总', blocks:[{ table:{ head:['费用类型','报销明细数','金额'], rows:[['交通费','3','180.00'],['差旅费','2','640.00']] } }] },
      { heading:'明细下钻', blocks:[{ p:'沿用组织和日期的筛选条件，并传入所选费用类型。' }] },
    ],
  },
  {
    title:'生成供应商档案查询接口',
    prompt:'给供应商档案生成只读查询 API，支持按编码和名称分页查询，并提供请求与响应样例。',
    process:'核对供应商可返回字段与查询参数，生成接口样例。',
    sections:[
      { heading:'接口定义', blocks:[{ p:'只读查询，支持 code、name、page、pageSize。以下路径和数据仅为演示示例。' }] },
      { heading:'请求示例', blocks:[{ code:'GET /demo/suppliers?code=SUP-DEMO&page=1&pageSize=20' }] },
      { heading:'响应示例', blocks:[{ code:JSON.stringify({ total:1, items:[{ code:'SUP-DEMO', name:'示例供应商' }] }, null, 2) }] },
    ],
  },
].map((example, index) => ({
  ...starterExamples[index],
  ...example,
  id:starterExamples[index].id + '-alternate',
}));

const examplesById = Object.fromEntries(starterExamples.concat(alternateExamples).map(example => [example.id, example]));

const apiMcpExample = {
  id:'api-mcp', label:'API 与 MCP',
  title:'生成采购申请查询 API 与 MCP 工具', output:'API 接口定义、MCP 工具定义及调用样例',
  prompt:'为采购申请单生成只读查询 API 和 MCP 工具，支持按单号和申请日期分页查询。请给出 API 请求与响应、MCP 工具定义及调用样例。',
  process:'梳理采购申请的查询字段和权限，整理 API 契约与 MCP 工具参数。',
  sections:[
    ...examplesById.api.sections.map(section => ({ ...section, heading:'API ' + section.heading })),
    { heading:'MCP 工具定义', blocks:[
      { p:'query_purchase_requests 调用同一个只读查询 API，沿用当前用户的数据权限，并返回 total 和 items。' },
      { code:JSON.stringify({
        name:'query_purchase_requests',
        description:'按单号和申请日期分页查询采购申请单',
        inputSchema:{
          type:'object',
          properties:{
            billNo:{ type:'string' },
            requestDate:{ type:'string', format:'date' },
            page:{ type:'integer', minimum:1, default:1 },
            pageSize:{ type:'integer', minimum:1, default:20 },
          },
        },
        annotations:{ readOnlyHint:true },
      }, null, 2) },
    ] },
    { heading:'MCP 调用示例', blocks:[
      { code:JSON.stringify({ name:'query_purchase_requests', arguments:{ billNo:'PR-DEMO-001', page:1, pageSize:20 } }, null, 2) },
      { note:'工具定义和调用参数为模拟产物。' },
    ] },
  ],
};

const [requirementsExample, architectureExample] = designExamples;
const [, numberingExample, approvalExample, printExample] = implementationExamples;

export const cosmicImplementationTemplates = [
  { ...numberingExample, label:'编码规则' },
  { ...approvalExample, label:'工作流' },
  { ...printExample, title:'配置采购申请打印模板' },
  integrationConnectionExample,
];

// 与维护表的「标题」「描述」「提示词」对应，沿用已有会话产物。
export const cosmicTemplateBatches = [
  [
    { ...requirementsExample, title:'按需求模板梳理字段、取值、操作、规则、权限等PRD文档' },
    architectureExample,
    {
      ...examplesById.form, label:'表单开发', title:'单据、报表、动态表单、基础资料',
      prompt:'创建采购申请单。表头包含申请部门、申请日期，明细包含物料、数量和金额。',
    },
    { ...examplesById.flow, label:'单据转换', title:'配置采购申请下推采购订单' },
    {
      id:'form-ui-rebuild', label:'UI 还原', title:'根据视觉稿还原表单 UI 布局',
      prompt:'根据我提供的视觉稿，还原苍穹采购申请表单的 UI 布局。拆分工具栏、表头和明细区域，映射苍穹表单控件，配置字段对齐、间距和窄窗口布局，并给出预览与验收清单。若缺少视觉稿，先说明需要补充的内容。',
      output:'表单布局示意、控件映射与对照验收清单',
      process:'按页面区域拆分视觉稿，整理控件映射、布局约束和对照检查项。',
      sections:[
        { heading:'视觉稿所需信息', blocks:[{ p:'请提供表单全页视觉稿、参考宽度及必填提示、只读状态等关键状态稿。以下以采购申请表单示范还原方式。' }] },
        { heading:'表单布局示意', blocks:[{ code:'采购申请                         保存  提交\n\n基本信息\n申请部门 [基础资料]     申请日期 [日期]\n备注     [多行文本，通栏]\n\n采购明细\n物料         数量        单价        金额\n[基础资料]   [数字]      [金额]      [只读金额]' }] },
        { heading:'控件映射与验收', blocks:[{ table:{ head:['区域','设计还原','验收点'], rows:[
          ['工具栏','复用表单操作栏，使保存、提交的位置与视觉稿一致','检查默认、悬停和禁用状态'],
          ['表头','使用分组容器、双列表单和通栏备注','对齐标签、字段宽度、必填提示与间距，窄窗口改为单列'],
          ['采购明细','复用分录表格，金额字段设为只读','核对列顺序、数字对齐、空表格及横向滚动'],
        ] } }] },
      ],
    },
    {
      id:'purchase-form-extension', label:'扩展开发', title:'扩展采购申请单',
      prompt:'扩展采购申请单，单头增加财务组织字段',
      output:'表单扩展配置、字段绑定和验证清单',
      process:'梳理采购申请单头的财务组织字段与显示位置。',
      sections:[
        { heading:'表单扩展', blocks:[{ p:'在采购申请单头新增「财务组织」，绑定财务组织基础资料。必填规则和默认值由业务方确认。' }] },
        { heading:'验证', blocks:[{ ul:['选择财务组织后保存，重新打开时字段仍显示原值。','检查现有单据打开和原有采购审批是否正常。'] }] },
      ],
    },
  ],
  [
    {
      ...kingScriptExample, label:'插件与脚本', title:'编写Java插件与KingScript脚本',
      prompt:'用 KingScript脚本 实现采购申请明细的金额联动。数量或单价变化时重算行金额与单据合计，并写明取整口径和验证用例。',
    },
    {
      id:'production-dashboard', label:'自定义页面', title:'开发生产看板工作台',
      prompt:'用KWC开发一个生产看板工作台，使用蚂蚁组件库，可以查看生产进度、每日产量、生产效率等信息。',
      output:'KWC 页面结构、指标口径和交互说明',
      process:'梳理生产进度、产量和效率的展示与筛选。',
      sections:[
        { heading:'看板布局', blocks:[{ ul:['使用蚂蚁组件库的日期选择和下拉组件筛选日期及产线。','以进度条展示生产进度，展示每日产量与生产效率，并用表格列出工单明细。'] }] },
        { heading:'示例指标', blocks:[{ table:{ head:['指标','示例口径'], rows:[['生产进度','已完工数量 ÷ 计划数量'], ['每日产量','按完工日期汇总完工数量'], ['生产效率','实际单位工时产出 ÷ 标准单位工时产出']] } }] },
      ],
    },
    {
      ...apiMcpExample, label:'开放能力', title:'生成 API 与 MCP 工具',
      prompt:'为采购申请单生成只读查询 API 和 MCP 工具，支持按单号和申请日期分页查询。',
    },
  ],
  cosmicImplementationTemplates,
  deliveryExamples,
];

// 已有会话仍按原提示词恢复产物，即使原模板已从轮换中调整。
const cosmicExamples = [...new Set([
  ...cosmicTemplateBatches.flat(), ...starterExamples, ...alternateExamples,
  ...designExamples, kingScriptExample, apiMcpExample, ...integrationExamples,
  ...validationExamples, ...implementationExamples, ...releaseExamples,
  ...deliveryExamples.filter(example => example.previousPrompt).map(example => ({ ...example, prompt:example.previousPrompt })),
])];

export function findCosmicCapabilityExample(prompt) {
  if (!prompt) return null;
  let match = null;
  let index = -1;
  for (const capability of cosmicExamples) {
    const position = prompt.lastIndexOf(capability.prompt);
    if (position < 0 || position < index) continue;
    if (position === index && capability.prompt.length <= match.prompt.length) continue;
    index = position;
    match = capability;
  }
  return match;
}
