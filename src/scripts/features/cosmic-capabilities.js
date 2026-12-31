import { deliveryExamples, designExamples, implementationExamples, kingScriptExample, releaseExamples, validationExamples } from './cosmic-lifecycle-examples.js';
import { integrationConnectionExample, integrationExamples } from './cosmic-integration-examples.js';

export const localEnvironmentTemplate = {
  id:'install-local-environment',
  label:'环境准备',
  title:'安装苍穹本地开发环境',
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
    title:'生成采购订单查询接口', output:'接口定义及请求、响应样例',
    prompt:'为采购申请单生成只读查询 API，支持按单号和申请日期分页查询，并提供请求和响应样例。',
    process:'确认允许查询的字段和分页参数，生成请求与响应样例。',
    sections:[
      { heading:'接口定义', blocks:[{ table:{ head:['请求参数','用途'], rows:[
        ['billNo','按单号查询'], ['orderDate','按下单日期筛选'], ['page / pageSize','分页，默认第 1 页，每页 20 条'],
      ] } }, { note:'以下路径与返回数据仅为演示示例。' }] },
      { heading:'请求示例', blocks:[{ code:'GET /demo/purchase-orders?billNo=PO-DEMO-001&page=1&pageSize=20' }] },
      { heading:'响应示例', blocks:[{ code:JSON.stringify({ total:1, items:[{ billNo:'PO-DEMO-001', department:'采购部', orderDate:'2026-12-08' }] }, null, 2) }] },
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
  title:'生成采购订单查询 API 与 MCP 工具', output:'API 接口定义、MCP 工具定义及调用样例',
  prompt:'为采购申请单生成只读查询 API 和 MCP 工具，支持按单号和申请日期分页查询。请给出 API 请求与响应、MCP 工具定义及调用样例。',
  process:'梳理采购订单的查询字段和权限，整理 API 契约与 MCP 工具参数。',
  sections:[
    ...examplesById.api.sections.map(section => ({ ...section, heading:'API ' + section.heading })),
    { heading:'MCP 工具定义', blocks:[
      { p:'query_purchase_orders 调用同一个只读查询 API，沿用当前用户的数据权限，并返回 total 和 items。' },
      { code:JSON.stringify({
        name:'query_purchase_orders',
        description:'按单号和下单日期分页查询采购订单单',
        inputSchema:{
          type:'object',
          properties:{
            billNo:{ type:'string' },
            orderDate:{ type:'string', format:'date' },
            page:{ type:'integer', minimum:1, default:1 },
            pageSize:{ type:'integer', minimum:1, default:20 },
          },
        },
        annotations:{ readOnlyHint:true },
      }, null, 2) },
    ] },
    { heading:'MCP 调用示例', blocks:[
      { code:JSON.stringify({ name:'query_purchase_orders', arguments:{ billNo:'PO-DEMO-001', page:1, pageSize:20 } }, null, 2) },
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
const originalBatches = [
  [
    { ...requirementsExample, title:'按需求模板梳理字段、取值、操作、规则、权限等PRD文档' },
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
    architectureExample,
    {
      ...examplesById.form, label:'表单开发', title:'单据、报表、动态表单、基础资料',
      prompt:'创建采购申请单。表头包含申请部门、申请日期，明细包含物料、数量和金额。',
    },
    { ...examplesById.flow, label:'单据转换', title:'配置采购申请下推采购订单' },
    {
      id:'purchase-form-extension', label:'扩展开发', title:'扩展采购订单单',
      prompt:'扩展采购申请单，单头增加财务组织字段',
      output:'表单扩展配置、字段绑定和验证清单',
      process:'梳理采购订单表头的财务组织字段与显示位置。',
      sections:[
        { heading:'表单扩展', blocks:[{ p:'在采购订单表头新增「财务组织」，绑定财务组织基础资料。设为必填，支持从组织列表选择。' }] },
        { heading:'验证', blocks:[{ ul:['未选财务组织时阻止保存并提示补填。选择后保存，重新打开时保留原值。','检查现有单据打开和原有采购审批是否正常。'] }] },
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
      process:'按供应商和物料汇总采购订单明细金额。',
      sections:[
        { heading:'看板布局', blocks:[{ ul:['使用蚂蚁组件库的下拉框筛选供应商和物料。','用统计卡展示采购总额，表格按供应商和物料展示采购金额。'] }] },
        { heading:'汇总规则', blocks:[{ p:'将同一供应商、同一物料的订单行金额相加，按币别分别汇总。' }] },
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

// 只替换新会话建议，保留原提示词用于识别历史会话。
const suggestions = {
  'requirements': { title:'整理采购申请单的需求说明书', prompt:'帮我整理采购申请单的需求说明书，写清必填字段和审批流程。', legacyPrompt:'为采购申请流程编写需求说明书。按申请、审批和下推订单三个环节，列出操作角色、字段来源、必填规则和状态变化。补充异常处理、验收标准和待确认事项。' },
  'form-ui-rebuild': { title:'根据设计稿还原采购申请单', prompt:'按我上传的设计稿还原采购申请单，保留表头和明细的布局。', legacyPrompt:'根据我提供的设计稿还原苍穹采购申请单，按原图排列工具栏、表头和明细，保持字段对齐和分组间距。展示必填提示、只读状态和窄屏效果，提供可对照的预览。未附设计稿时先请我上传。' },
  'architecture': { title:'设计采购申请转订单的技术方案', prompt:'帮我设计采购申请转订单的技术方案，列出两张单据的字段对应关系。', legacyPrompt:'为采购申请单下推采购订单编写技术方案。说明单据关系和字段映射，区分标准配置与需要开发的插件，列出实现顺序、依赖和验证方法。' },
  'form': { title:'创建一个采购申请单', prompt:'创建一个采购申请单，表头填写申请部门，明细录入物料、数量和金额。', legacyPrompt:'创建采购申请单。表头填写申请部门和申请日期，明细录入物料、数量和金额。申请部门必填，数量必须大于零。支持保存后在列表中按部门和日期查询。' },
  'flow': { title:'将采购申请单转换为采购订单', prompt:'把已审核的采购申请单转成采购订单，自动带出供应商、物料和数量。', legacyPrompt:'配置采购申请单下推采购订单的转换规则。只允许选择已审核且未下推的明细，带入供应商、物料和数量。给出正常转换和重复下推的验证用例。' },
  'purchase-form-extension': { title:'扩展采购订单，新增财务组织字段', prompt:'扩展现有采购订单，在表头增加必填的财务组织字段', previousSuggestion:'给采购申请单表头增加必填的财务组织字段，并在列表中显示。', legacyPrompt:'在采购申请单表头增加必填的财务组织字段，支持从组织列表选择。保存时校验是否已填写，并在采购申请列表展示财务组织。' },
  'amount-script': { title:'用 KingScript脚本 开发采购订单金额计算', prompt:'用 KingScript 脚本开发采购订单金额计算，修改数量或单价时自动更新行金额和订单合计', previousSuggestion:'修改采购申请单的数量或单价时，自动更新行金额和整单合计。', legacyPrompt:'用 KingScript 实现采购申请单金额联动。修改数量或单价时，按数量乘以单价重算行金额，同步更新整单合计。说明金额精度和舍入规则，并给出验证用例。' },
  'production-dashboard': { title:'用 KWC开发采购看板工作台', prompt:'用 KWC开发采购看板工作台，按供应商、物料、金额维度统计。（使用蚂蚁组件库）', previousSuggestion:'用 KWC 搭建生产看板，按产线查看工单进度和每日产量。', legacyPrompt:'用 KWC 和蚂蚁组件库搭建生产看板，支持按日期和产线筛选。用进度条展示工单完成进度，汇总每日产量和生产效率，下方列出对应工单明细。' },
  'api-mcp': { title:'创建采购订单查询 API 和 MCP 工具', prompt:'创建采购订单查询 API，并将它注册为 MCP 工具，支持按订单号或下单日期查询', previousSuggestion:'为采购申请单生成查询 API 和 MCP 工具，支持按单号和日期查询。', legacyPrompt:'为采购申请单创建只读查询 API 和对应的 MCP 工具。支持按单号和申请日期分页查询，沿用当前用户的数据权限。提供请求参数、返回结果和调用示例。' },
  'numbering': { title:'给采购订单设置每日流水号', prompt:'给采购订单设置自动编号，格式为 PO 加日期和四位流水号，每天从 0001 开始。', legacyPrompt:'创建“采购订单标准编码”规则。采购订单号由 PO、八位年月日和四位流水号组成，每天从 0001 开始递增。展示同日连续开单和次日首单的编号。' },
  'approval': { title:'按申请金额设置采购审批流程', prompt:'配置采购申请审批流程，满 5 万元时增加采购负责人复核。', legacyPrompt:'配置采购申请审批流程。金额低于 5 万元时由部门审批，达到或超过 5 万元时增加采购负责人复核。说明驳回后如何修改和重提，并验证金额恰好为 5 万元的情况。' },
  'print': { title:'设计采购申请单的分页打印模板', prompt:'设计采购申请单打印模板，明细跨页时重复打印表头。', legacyPrompt:'设计采购申请单打印模板，列出表头和明细的字段映射，明确跨页表头、金额格式和页尾合计规则。用长物料名称、空备注和多页明细验证打印效果。' },
  'integration-connection': { title:'配置并测试外部 ERP 连接', prompt:'帮我配置外部 ERP 测试连接，并检查能否连通。', legacyPrompt:'在苍穹集成服务云配置外部 ERP 测试连接。列出连接类型、服务地址和认证方式，用占位符表示凭据。说明连通性验证步骤，以及如何区分网络、认证和许可问题。' },
  'purchase-validation': { title:'编写采购申请转订单的验收用例', prompt:'帮我写采购申请转订单的验收用例，重点检查分批下推和重复下推。', legacyPrompt:'为采购申请到采购订单编写验收用例，覆盖不同角色的操作权限、申请审批、分批下推、重复下推及查询 API 异常。逐项列出测试数据、操作步骤、预期结果和验收凭证。' },
  'purchase-build-deploy': { title:'构建指定版本并部署到采购沙箱', prompt:'用 DCS 构建指定的 Git 版本，确认后部署到采购沙箱。', legacyPrompt:'用 DCS 构建采购应用并部署到沙箱。先确认 Git 分支、提交版本和目标沙箱，让我选择全量或部分变更。展示构建日志、制品版本和部署结果，失败时说明原因和重试步骤。' },
  'purchase-operations': { title:'排查采购申请下推失败的原因', prompt:'帮我排查采购申请下推失败的原因，并告诉我怎么验证问题已解决。', legacyPrompt:'为采购申请下推订单设置成功率、失败量和耗时监控。用模拟日志演示如何定位供应商映射错误，列出修复步骤、恢复验证方法和复盘事项。' },
};

const priorityIds = ['amount-script', 'api-mcp', 'production-dashboard', 'purchase-form-extension'];
const orderedExamples = originalBatches.flat().map(example => ({ ...example, ...suggestions[example.id] }));
export const cosmicTemplateBatches = [
  priorityIds.map(id => orderedExamples.find(example => example.id === id)),
  orderedExamples.filter(example => !priorityIds.includes(example.id)),
];

// 已有会话仍按原提示词恢复产物，即使原模板已从轮换中调整。
const cosmicExamples = [...new Set([
  ...cosmicTemplateBatches.flat(),
  { ...kingScriptExample, prompt:'用 KingScript 自动计算采购订单金额，修改数量或单价时自动更新行金额和订单合计' },
  ...cosmicTemplateBatches.flat().map(example => ({ ...example, prompt:example.legacyPrompt })),
  ...orderedExamples.filter(example => example.previousSuggestion).map(example => ({ ...example, prompt:example.previousSuggestion })),
  ...originalBatches.flat(), ...starterExamples, ...alternateExamples,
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
