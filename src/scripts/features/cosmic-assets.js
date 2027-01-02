import { readAppChanges, saveAppChange } from './app-records.js';
import { showTaskConfirm } from './tasks-v2/confirm.js';
import { openAssetPreview } from './cosmic-asset-preview.js';
import { initCosmicDirectory, initObjectActions } from './cosmic-directory.js';
import { $, $$, focusAtEnd } from '../core/dom.js';
import { fileTypeIcon } from '../core/file-type-icon.js';
import { toast } from '../core/toast.js';
import { setNavActive, showView } from '../core/view.js';
import { selectChatApp } from './attach-app.js';
import { getEnvOptions } from './env.js';
import { addSessionExchange, appendAssistantMessage, appendUserMessage, createArtifactCard, createChatSession, finishSessionExchange, messagesList, resetChatForStandalone } from './composer.js';
import { activeSessionId, chatSessions, isMyChatSession, saveChatSessions } from './composer/sessions.js';
import { openChatSession, openChatWithAttachments } from './composer/session-open.js';
import { syncTogglePreviewBtn } from './chat.js';
import { applyCosmicPreviewTemplate, buildDynamicTemplate, resolveCosmicFormTemplate } from './cosmic-form-catalog.js';
import { teamById } from './expert/store.js';
import { cvPersonName } from './collab/data/people.js';
import { tkAddTask, tkCanViewTask, tkGetTasks } from './tasks-v2/data.js';

/* 苍穹开发资产（以业务对象为单位的列表视图）+ 聚合文档弹窗 + 会话顶部轻量流程条 */

const COSMIC_OBJECTS = [
  {
    id: 'obj-kwc-receiving',
    createdAt: Date.parse('2026-12-10T02:00:00Z'),
    name: '采购收货工作台',
    code: 'kdtest_kwc_receiving',
    kind: 'KWC',
    app: '采购管理',
    env: 'scm-dev',
    createdByMe: true,
    recent: true,
    updatedAt: '今天 14:30',
    tier: 'small',
    evidence: { config: true, smoke: true, uat: false, released: false },
    docs: [
      { id: 'd-kwc-receiving', title: '采购收货工作台-需求文档-v1.0.md', type: '需求文档', source: '本地会话', scope: 'local', updatedAt: '12-10 14:30', version: 'v1.0', canContinue: true, content: '# 采购收货工作台\n\n按供应商、仓库和预计到货日期筛选待收货订单。点击订单查看物料明细，勾选到货行生成收料单。部分收货后仅保留未收数量。' }
    ]
  },
  {
    id: 'obj-bd-unit',
    createdAt: Date.parse('2026-12-09T05:00:00Z'),
    name: '计量单位',
    code: 'kdtest_bd_unit',
    kind: '基础资料',
    app: '基础数据',
    env: 'scm-dev',
    createdByMe: true,
    recent: true,
    updatedAt: '今天 10:15',
    tier: 'small',
    evidence: { config: true, smoke: true, uat: true, released: false },
    docs: [
      { id: 'd-bd-unit', title: '计量单位-需求文档-v1.0.md', type: '需求文档', source: '本地会话', scope: 'local', updatedAt: '12-09 10:15', version: 'v1.0', canContinue: true, content: '# 计量单位\n\n维护单位编码、名称、单位组和换算率。每组仅允许一个基准单位，换算率必须大于零。停用后保留历史单据中的单位名称。' }
    ]
  },
  {
    id: 'obj-po',
    createdAt: Date.parse('2026-12-07'),
    name: '采购订单',
    code: 'kdtest_scm_purorder',
    kind: '单据',
    app: '采购管理',
    env: 'scm-dev',
    createdByMe: true,
    recent: true,
    updatedAt: '今天 14:20',
    tier: 'large',
    evidence: { config: true, smoke: true, uat: false, released: false },
    docs: [
      { id: 'd1', title: '采购订单-需求文档-v1.3.md', type: '需求文档', source: '协作 · 供应链空间', scope: 'collab', updatedAt: '12-09 09:20', version: 'v1.3', canContinue: true, content: '# 采购订单需求规格说明\n\n## 1. 业务目标\n支撑采购业务从请购到下单的标准流程，保证订单数据可追溯到供应商、价格与合同条款。\n\n## 2. 单据结构\n- 单据头：单据编号、供应商、采购组织、采购员、币别、付款条件、交货日期、备注\n- 明细分录：行号、物料编码、规格型号、计量单位、数量、单价、税率、含税金额\n- 财务信息：结算方式、付款账期、开票要求\n\n## 3. 关键规则\n1. 数量或单价变化时重算行含税金额与表头总金额，合计不允许手工改写\n2. 审核按金额分级：10 万以下采购经理审批，10 万至 50 万增加财务复核，50 万以上走总经理审批\n3. 已审核订单禁止直接改金额，需通过订单变更单处理\n4. 供应商停用或超出准入有效期时禁止下单\n\n## 4. 字段校验\n- 物料须为启用状态，且未被标记停用\n- 交货日期不得早于单据日期\n- 含税金额保留两位小数，税率取自物料税务档案\n\n## 5. 验收要点\n- 三级审批流转正确，审批意见与操作记录可追溯\n- 订单下推入库单后回写已入库数量' },
      { id: 'd2', title: '采购订单-原型设计-v1.1.md', type: '原型设计', source: '本地会话', scope: 'local', updatedAt: '12-09 11:45', version: 'v1.1', canContinue: true, content: '# 采购订单交互原型说明\n\n## 1. 页面结构\n- 主表采用双栏布局：左侧基础信息，右侧金额汇总与审批状态\n- 明细分录固定表头，支持行内编辑、插入行、删除行\n- 底部合计栏常驻显示不含税金额、税额、价税合计\n\n## 2. 交互约定\n- 修改数量或单价后行金额实时重算，合计栏同步刷新\n- 必填字段校验在失焦时触发，错误提示显示在字段下方\n- 删除已下推过入库单的行时给出阻断提示\n\n## 3. 状态表现\n- 待审核：单据头显示黄色提示条与提交审批按钮\n- 审核中：金额字段只读，操作区仅保留催办\n- 已审核：页面顶部出现「变更」「下推入库单」入口\n\n## 4. 待确认项\n- 分批交货是否需要在明细行维护交货计划\n- 多币种订单的汇率取值时点（单据日期或审核日期）' },
      { id: 'd3', title: '采购订单-架构设计-v1.0.md', type: '架构设计', source: '协作 · 供应链空间', scope: 'collab', updatedAt: '12-08 14:10', version: 'v1.0', canContinue: false, content: '# 采购订单插件实现说明\n\n## 1. 交付内容\n- 插件类：kdtest.scm.formplugin.PurOrderBillPlugin\n- 扩展点：单据保存前校验、金额重算、下推数据准备\n- 部署环境：scm-dev，已部署并生效\n\n## 2. 关键实现\n1. afterFieldChanged 中监听数量与单价，调用 recalcAmount 重算行金额\n2. beforeSave 校验供应商准入状态与物料启停状态，异常时抛出业务异常\n3. 下推入库单前组装行数据，校验未入库数量，超出时截断并提示\n\n## 3. 质量校验\n- DCS 静态扫描：0 阻断项\n- 回读校验：单据保存后金额字段与预期一致\n- 冒烟用例：新建 3 单（含多行、多币种）全部通过\n\n## 4. 遗留事项\n- 分批交货场景未覆盖，待需求确认后补做\n- 金额四舍五入规则需与财务口径再确认一次' },
      {
        id: 'd-demo-po-acceptance', title: '采购订单-测试报告-v1.0.csv', type: '测试报告',
        source: '协作 · 供应链空间', scope: 'collab', updatedAt: '12-10 10:40', version: 'v1.0', canContinue: true,
        content: "用例,操作,预期,结果\nPO-01,提交18万元采购订单,增加财务复核,通过\nPO-02,选用已停用供应商,阻断提交并提示更换,通过\nPO-03,分两次下推入库,分别回写已入库数量,待复测"
      }
    ]
  },
  {
    id: 'obj-leave',
    createdAt: Date.parse('2026-12-09T03:00:00Z'),
    name: '请假单',
    code: 'kdtest_hr_leave_bill',
    kind: '单据',
    app: '假勤管理',
    env: 'scm-dev',
    createdByMe: true,
    recent: true,
    updatedAt: '今天 11:05',
    tier: 'large',
    evidence: { config: true, smoke: true, uat: false, released: false },
    docs: [
      { id: 'd4', title: '请假单-需求文档-v2.0.md', type: '需求文档', source: '协作 · 人力空间', scope: 'collab', updatedAt: '12-08 16:35', version: 'v2.0', canContinue: true, content: '# 请假单需求规格说明\n\n## 1. 业务目标\n统一员工请假申请入口，请假额度扣减与审批结果实时联动，避免超额申请。\n\n## 2. 单据结构\n- 单据头：申请单号、申请人、所属部门、请假类型、开始时间、结束时间、请假天数、事由\n- 关联信息：假期额度记录、代理人、附件（病假证明等）\n\n## 3. 关键规则\n1. 提交时按请假类型查询可用额度，申请天数超过余额时拦截并提示剩余天数\n2. 请假天数按工作日计算，跨节假日自动扣减\n3. 半天假按 0.5 天计，时间区间必须落在上午或下午\n4. 病假超过 3 天必须上传证明材料\n5. 审批通过后扣减额度；驳回或撤单不扣减\n\n## 4. 字段校验\n- 开始时间不得早于当前时间，结束时间必须晚于开始时间\n- 请假类型为年假时校验证件有效期内的年假余额\n- 代理人不能是申请人本人\n\n## 5. 验收要点\n- 超额申请被正确拦截\n- 审批通过后额度记录出现对应扣减流水' },
      { id: 'd22', title: '请假单-原型设计-v1.0.md', type: '原型设计', source: '协作 · 人力空间', scope: 'collab', updatedAt: '12-06 15:30', version: 'v1.0', canContinue: false, content: "# 请假单原型设计\n\n## 页面结构\n- 列表按申请人、请假类型、时间和状态筛选。\n- 新建页包含请假信息、额度提示和附件区。审批记录在详情页底部。\n\n## 操作与状态\n- 选年假时显示剩余额度；不足时保留用户录入的草稿并提示差额。\n- 病假超过三天时显示证明上传项。驳回后可修改并重新提交。"
      },
      { id: 'd5', title: '请假单-架构设计-v1.2.md', type: '架构设计', source: '协作 · 人力空间', scope: 'collab', updatedAt: '12-07 09:20', version: 'v1.2', canContinue: true, content: '# 请假销假状态流实施设计\n\n## 1. 对象关系\n- 请假单审核通过后，允许生成销假单并回写原单\n- 销假单必须引用已审核的请假单，且销假天数不超过原请假天数\n- 假期额度由额度记录对象统一维护，扣减与回补通过事务保证一致\n\n## 2. 状态流转\n1. 请假单：暂存 → 待审核 → 已审核 → 已销假（可选终止）\n2. 销假单：暂存 → 待审核 → 已审核（触发额度回补）\n3. 任一环节驳回回到暂存，允许修改后重新提交\n\n## 3. 实施顺序\n1. 先建假期额度基础资料与请假、销假单据元数据\n2. 编写额度扣减插件，绑定请假单审核事件\n3. 编写额度回补插件，绑定销假单审核事件并回写原请假单实际请假天数\n4. 最后由上游单据回读放行下游，验证跨对象数据一致\n\n## 4. 异常处理\n- 额度扣减失败时整体回滚，不允许出现单据已审核但额度未扣减\n- 回补金额或天数超出原单时记录异常日志并阻断审核' },
      {
        id: 'd-demo-leave-tests', title: '请假单-测试报告-v1.0.md', type: '测试报告',
        source: '协作 · 人力空间', scope: 'collab', updatedAt: '12-09 17:30', version: 'v1.0', canContinue: true,
        content: "# 请假单回归记录\n\n## 已通过\n- 可用年假 1.5 天时，申请 2 天被拦截，提示剩余额度。\n- 周五下午到周一上午共扣 1 天，周末不计入。\n\n## 待复测\n- 病假证明上传后，移动端返回草稿应保留附件。"
      }
    ]
  },
  {
    id: 'obj-eqp',
    createdAt: Date.parse('2026-12-03'),
    name: '设备维修记录',
    code: 'kd_eqp_repair_bill',
    kind: '单据',
    app: '设备巡检维修系统',
    env: 'scm-dev',
    releasedTo: ['scm-uat', 'prod'],
    createdByMe: false,
    recent: true,
    updatedAt: '12-06',
    tier: 'large',
    evidence: { config: true, smoke: true, uat: true, released: true },
    docs: [
      {
        id: 'd-demo-eqp-release', title: '设备维修记录-需求文档-v1.0.md', type: '需求文档',
        source: '协作 · 设备运维空间', scope: 'collab', updatedAt: '12-06 16:25', version: 'v1.0', canContinue: true,
        content: "# 设备维修记录需求\n\n- 维修人员记录故障设备、维修工序、更换备件、复机时间和费用。\n- 审核通过后，记录归入设备履历。运维人员能按设备编码查询并打开历史附件。\n- 优先支持维修记录和履历回查。备件采购与自动派工另行评审。"
      },
      {
        id: 'd-demo-eqp-fields', title: '设备维修记录-原型设计-v1.0.md', type: '原型设计',
        source: '本地会话', scope: 'local', updatedAt: '12-04 14:15', version: 'v1.0', canContinue: true,
        content: "# 设备维修记录原型设计\n\n- 列表按设备、维修日期和状态筛选，提供故障分类和停机时长。\n- 详情分为故障信息、维修工序、备件明细和设备履历。\n- 未填写恢复时间时显示“停机中”。审核后表单只读，可跳转设备履历。"
      },
      { id: 'd25', title: '设备维修记录-架构设计-v1.1.md', type: '架构设计', source: '协作 · 设备运维空间', scope: 'collab', updatedAt: '12-04 09:30', version: 'v1.1', canContinue: true, content: '# 设备履历归档规则说明\n\n## 1. 归档触发\n维修记录审核通过后，按设备编号写入设备履历对象。\n\n## 2. 归档内容\n- 维修单号、设备编号、故障类型、维修方式、维修费用、维修人\n- 关联的巡检异常单号与更换备件清单\n\n## 3. 规则细节\n1. 同一维修单只归档一次，重复审核不重复写入\n2. 维修费用为 0 的保养记录仍归档，标注为保养类\n3. 设备报废后履历只读保留，不再新增记录\n\n## 4. 异常处理\n- 设备编号不存在时阻断归档并记录错误日志\n- 归档失败不阻断维修单审核，由补偿任务定时重试' },
      { id: 'd7', title: '设备维修记录-测试报告-v1.0.md', type: '测试报告', source: '协作 · 设备运维空间', scope: 'collab', updatedAt: '12-05 11:45', version: 'v1.0', canContinue: false, content: '# 设备维修记录验收报告\n\n## 1. 验收范围\n维修记录单、设备履历归档、只读 MCP 服务开放。\n\n## 2. 验收结果\n- 业务用例 42 条全部通过\n- 维修记录审核后自动归入设备履历，履历查询可追溯全部维修历史\n- 只读 MCP 服务返回字段与权限校验符合预期\n\n## 3. 数据核对\n- 抽样 50 台设备，履历条数与维修记录一致\n- 维修费用汇总与财务台账差异为 0\n\n## 4. 结论\n验收通过，可发布至 UAT 环境。' }
    ]
  },
  {
    id: 'obj-po-inbound',
    createdAt: Date.parse('2026-12-09T04:00:00Z'),
    name: '采购入库单',
    code: 'kdtest_scm_inbound',
    kind: '单据',
    app: '采购管理',
    env: 'scm-dev',
    createdByMe: false,
    recent: true,
    updatedAt: '今天 13:40',
    tier: 'large',
    evidence: { config: true, smoke: true, uat: false, released: false },
    collab: { project: '供应链升级项目', taskId: 'TK-1205', owner: '李工', active: true },
    docs: [
      { id: 'd11', title: '采购入库单-需求文档-v1.2.md', type: '需求文档', source: '协作 · 供应链空间', scope: 'collab', updatedAt: '12-04 14:10', version: 'v1.2', canContinue: false, content: '# 采购入库单需求规格说明\n\n## 1. 业务目标\n承接采购订单到货入库，控制实收数量与质检结果，保证库存与订单数据一致。\n\n## 2. 单据结构\n- 单据头：入库单号、供应商、采购组织、仓库、入库日期、来源订单\n- 明细分录：物料编码、订单数量、实收数量、批次、质检状态\n\n## 3. 关键规则\n1. 入库单必须由已审核采购订单下推生成，不允许手工新建\n2. 实收数量不得超过未入库数量，超出部分截断并提示\n3. 质检不合格行自动转退货待办\n4. 入库审核后回写订单已入库数量并增加库存\n\n## 4. 字段校验\n- 仓库须为启用状态且允许收货\n- 批次管理物料必须录入批次号\n\n## 5. 验收要点\n- 多次入库的累计数量不超订单数量\n- 审核后库存台账与入库单一致' },
      {
        id: 'd-demo-inbound-plugin', title: '采购入库单-原型设计-v1.0.md', type: '原型设计',
        source: '本地会话', scope: 'local', updatedAt: '12-08 13:20', version: 'v1.0', canContinue: true,
        content: "# 采购入库单原型设计\n\n- 从已审核的采购订单下推入库，表头显示来源单号、仓库和到货日期。\n- 分录对照订单量、已入库量和本次实收量，可拆分批次。\n- 超过未入库量时高亮异常分录；质检不合格的分录单独标注并可查看退货待办。"
      },
      { id: 'd26', title: '采购入库单-架构设计-v1.0.md', type: '架构设计', source: '协作 · 供应链空间', scope: 'collab', updatedAt: '12-03 16:20', version: 'v1.0', canContinue: true, content: '# 采购入库单下推与联查实施设计\n\n## 1. 下推规则\n- 从采购订单按行下推，默认带出未入库数量\n- 支持整单下推与选中行下推两种方式\n\n## 2. 联查设计\n- 入库单可反查来源订单与后续退货单\n- 订单可正向查看全部入库单及累计入库数量\n\n## 3. 数量控制\n1. 下推时按「订单数量 - 已入库数量」计算可入库数\n2. 保存与审核双重校验，防止并发超收\n3. 超收时按可入库数截断并写入提示日志\n\n## 4. 验收要点\n- 双向联查数据一致\n- 并发下推同一订单不产生超收' },
      {
        id: 'd-demo-inbound-tests', title: '采购入库单-测试报告-v1.0.csv', type: '测试报告',
        source: '协作 · 供应链空间', scope: 'collab', updatedAt: '12-09 11:05', version: 'v1.0', canContinue: true,
        content: "用例,输入,预期,结果\nIN-01,应收100件且实收80件,订单剩余20件,通过\nIN-02,未入库20件但实收21件,阻断审核,通过\nIN-03,抽检发现5件不合格,不合格数量转退货待办,待复测"
      }
    ]
  },
  {
    id: 'obj-supplier-entry',
    createdAt: Date.parse('2026-12-08'),
    name: '供应商准入申请',
    code: 'kdtest_supplier_entry',
    kind: '动态表单',
    app: '供应商管理',
    env: 'scm-dev',
    createdByMe: true,
    recent: true,
    updatedAt: '12-08',
    tier: 'large',
    evidence: { config: true, smoke: true, uat: false, released: false },
    docs: [
      {
        id: 'd-demo-supplier-prd', title: '供应商准入申请-需求文档-v1.0.md', type: '需求文档',
        source: '协作 · 采购协作空间', scope: 'collab', updatedAt: '12-08 09:10', version: 'v1.0', canContinue: true,
        content: "# 供应商准入申请需求\n\n## 表单范围\n- 采购专员填写供应商名称、统一社会信用代码、经营类别及证照。\n- 生产类供应商补充生产许可和质量体系证明。\n\n## 审批结果\n- 通过后生成供应商档案草稿，待主数据管理员确认。\n- 驳回后原申请可补齐材料并重新提交。"
      },
      { id: 'd-supplier-entry', title: '供应商准入申请-原型设计-v1.0.md', type: '原型设计', source: '本地会话', scope: 'local', updatedAt: '12-08 10:30', version: 'v1.0', canContinue: true, content: "# 供应商准入申请原型设计\n\n- 申请页按基本资料、业务类别和资质证明分组。\n- 选择生产类供应商时展开生产许可证和质量体系证明。\n- 已上传证照显示有效期，过期项高亮，驳回后显示审批意见并保留原资料。"
      },
      {
        id: 'd-demo-supplier-rules', title: '供应商准入申请-架构设计-v1.0.json', type: '架构设计',
        source: '本地会话', scope: 'local', updatedAt: '12-08 14:05', version: 'v1.0', canContinue: true,
        content: "{\n  \"uniqueKey\": \"creditCode\",\n  \"requiredDocuments\": {\n    \"default\": [\"营业执照\"],\n    \"manufacturer\": [\"营业执照\", \"生产许可证\"]\n  },\n  \"duplicateDraftAction\": \"提示打开原申请\"\n}"
      },
      {
        id: 'd-demo-supplier-tests', title: '供应商准入申请-测试报告-v1.0.csv', type: '测试报告',
        source: '协作 · 采购协作空间', scope: 'collab', updatedAt: '12-09 09:40', version: 'v1.0', canContinue: true,
        content: "用例,场景,预期,结果\nSUP-01,信用代码重复,提示打开已有申请,通过\nSUP-02,生产许可证已过期,突出对应证照项,通过\nSUP-03,驳回后补传有效证照,沿用原申请编号,待复测"
      }
    ]
  },
  {
    id: 'obj-inv-turnover',
    createdAt: Date.parse('2026-12-06'),
    name: '库存周转分析报表',
    code: 'kdtest_inv_turnover',
    kind: '报表',
    app: '库存管理',
    env: 'scm-dev',
    createdByMe: false,
    recent: false,
    updatedAt: '12-06',
    tier: 'large',
    evidence: { config: true, smoke: true, uat: true, released: false },
    docs: [
      {
        id: 'd-demo-turnover-prd', title: '库存周转分析报表-需求文档-v1.0.md', type: '需求文档',
        source: '协作 · 供应链空间', scope: 'collab', updatedAt: '12-04 16:10', version: 'v1.0', canContinue: true,
        content: "# 库存周转报表需求\n\n- 支持按月查看库存周转率和周转天数。\n- 汇总行可按库存组织钻取到物料分类和物料明细。\n- 结果仅包含当前用户有权限的组织，导出与页面口径一致。"
      },
      {
        id: 'd-demo-turnover-sample', title: '库存周转分析报表-原型设计-v1.0.md', type: '原型设计',
        source: '本地会话', scope: 'local', updatedAt: '12-07 14:20', version: 'v1.0', canContinue: true,
        content: "# 库存周转分析报表原型设计\n\n- 顶栏支持选择月份、库存组织和物料分类，提供查询和导出。\n- 结果区显示库存成本、出库成本、周转率和周转天数。\n- 点击组织汇总行展开物料明细。平均库存为零时，周转率显示“不适用”。"
      },
      { id: 'd-inv-turnover', title: '库存周转分析报表-架构设计-v1.0.md', type: '架构设计', source: '本地会话', scope: 'local', updatedAt: '12-06 15:00', version: 'v1.0', canContinue: true, content: '# 库存周转报表指标口径\n\n- 按期间、库存组织和物料分类筛选。\n- 周转率按出库成本除以平均库存成本计算。\n- 缺少期初或期末数据时标注「数据不完整」。' },
      {
        id: 'd-demo-turnover-acceptance', title: '库存周转分析报表-测试报告-v1.0.md', type: '测试报告',
        source: '协作 · 供应链空间', scope: 'collab', updatedAt: '12-08 15:45', version: 'v1.0', canContinue: true,
        content: "# 库存周转报表测试报告\n\n- 华东中心仓：平均库存成本 400,000，出库成本 800,000，周转率 2.00，与台账一致。\n- 华南分拨仓：平均库存成本 300,000，出库成本 450,000，周转率 1.50，与台账一致。\n- 新品备货仓：平均库存为零，页面和导出均显示“不适用”。\n- 待确认跨月退货的成本归属，确认后补测。"
      }
    ]
  },
  {
    id: 'obj-bd-material',
    createdAt: Date.parse('2026-12-05'),
    name: '物料基础资料',
    code: 'kdtest_bd_material',
    kind: '基础资料',
    app: '基础数据',
    env: 'scm-dev',
    createdByMe: false,
    recent: false,
    updatedAt: '12-05',
    tier: 'small',
    evidence: { config: true, smoke: true, uat: true, released: false },
    docs: [
      { id: 'd-bd-material', title: '物料基础资料-需求文档-v1.0.md', type: '需求文档', source: '本地会话', scope: 'local', updatedAt: '12-05 11:00', version: 'v1.0', canContinue: true, content: '# 物料基础资料\n\n- 维护物料编码、名称、规格、分类和计量单位。\n- 同一组织内校验物料编码唯一。\n- 停用物料仍可在历史单据中查看。' },
      {
        id: 'd-demo-material-import', title: '物料基础资料-原型设计-v1.0.md', type: '原型设计',
        source: '本地会话', scope: 'local', updatedAt: '12-06 09:20', version: 'v1.0', canContinue: true,
        content: "# 物料基础资料原型设计\n\n- 列表支持按物料编码、分类、组织和启停状态筛选。\n- 编辑页展示基本信息、规格和计量单位；停用前提示对新单据选料的影响。\n- 导入预览标出重复编码、缺失单位等错误，并显示对应数据行。"
      },
      {
        id: 'd-demo-material-fields', title: '物料基础资料-架构设计-v1.0.json', type: '架构设计',
        source: '本地会话', scope: 'local', updatedAt: '12-05 14:20', version: 'v1.0', canContinue: true,
        content: "{\n  \"materialCode\": {\"required\": true, \"uniqueWithin\": \"orgCode\"},\n  \"materialName\": {\"required\": true},\n  \"baseUnit\": {\"required\": true, \"example\": \"件\"},\n  \"enabled\": {\"default\": true}\n}"
      },
      {
        id: 'd-demo-material-tests', title: '物料基础资料-测试报告-v1.0.md', type: '测试报告',
        source: '协作 · 主数据空间', scope: 'collab', updatedAt: '12-07 16:35', version: 'v1.0', canContinue: true,
        content: "# 物料基础资料回归记录\n\n- 同组织重复编码被拦截，提示已存在的物料。\n- 跨组织同编码可以分别维护。\n- 停用物料继续出现在历史单据，新单据的候选列表过滤该物料。"
      }
    ]
  }
];

/* 任务标题未带完整对象名称时，用种子任务编号声明关联。 */
const OBJECT_TASK_CODES = {
  'obj-po': ['T1000001', 'T1000005', 'T1000009', 'T1001205'],
  'obj-eqp': ['T1001503'],
  'obj-po-inbound': ['T1000017', 'T1000020'],
  'obj-supplier-entry': ['T1000010']
};

const OBJECT_TASK_EXAMPLES = {
  'obj-po': ['采购订单分批下推与数量回写复测', '核对分批下推采购入库单后已收和待收数量，确认超量下推会被拦截。'],
  'obj-leave': ['请假单审批流与额度校验', '验证保存草稿、提交审批和驳回重提，覆盖半天假及跨节假日的额度扣减。'],
  'obj-eqp': ['设备履历归档字段联调', '审核维修单后按设备编号归档故障类型、换件与费用，重复审核时保持单条维修履历。'],
  'obj-po-inbound': ['采购入库反审核数量回退', '验证反审核时回退订单累计入库数量，已关联付款单时拦截操作并保留库存状态。'],
  'obj-supplier-entry': ['供应商准入申请补件复测', '验证驳回后原申请可补件重提，历史审批意见和历次上传资料可追溯。'],
  'obj-inv-turnover': ['库存周转分析报表样本对账', '按库存组织和会计期间核对月度样本，验证缺少期初库存时标记数据不完整。'],
  'obj-bd-material': ['物料基础资料组织内编码校验', '验证同组织重复编码会被拦截，跨组织可用相同编码，停用后历史单据仍能回显。']
};

function seedObjectTaskExamples() {
  const project = 'cosmic-app-dev';
  const key = 'lingee_cosmic_asset_task_examples_v1';
  if (!tkCanViewTask({ project })) return;
  try { if (localStorage.getItem(key)) return; } catch (e) { /* 使用任务关联去重 */ }
  for (const [objectId, [title, desc]] of Object.entries(OBJECT_TASK_EXAMPLES)) {
    if (tkGetTasks().some(t => t.cosmicAssetObjectId === objectId && t.project === project)) continue;
    tkAddTask({ project, title, desc, cosmicAssetObjectId:objectId, status:'backlog', priority:'medium', labels:['需求'] });
  }
  try { localStorage.setItem(key, '1'); } catch (e) { /* 本地存储不可用时保留现有任务 */ }
}

const ENV_EXISTING_CATALOG = [
  { code: 'sal_saleorder', name: '销售订单', kind: '单据', app: '销售管理', env: 'scm-dev', createdAt: Date.parse('2026-11-21') },
  { code: 'bd_material', name: '物料基础资料', kind: '基础资料', app: '基础数据', env: 'scm-dev', createdAt: Date.parse('2026-11-12') },
  { code: 'bd_supplier', name: '供应商档案', kind: '基础资料', app: '基础数据', env: 'scm-dev', createdAt: Date.parse('2026-11-14') },
  { code: 'ap_payapply', name: '付款申请单', kind: '单据', app: '应付管理', env: 'scm-dev', createdAt: Date.parse('2026-11-26') },
  { code: 'qm_inspect_bill', name: '来料质检单', kind: '单据', app: '质量管理', env: 'scm-dev', createdAt: Date.parse('2026-11-24') },
  { code: 'im_purinbill', name: '采购收料通知单', kind: '单据', app: '采购管理', env: 'scm-dev', createdAt: Date.parse('2026-11-25') },
  { code: 'hr_emp_archive', name: '员工花名册', kind: '基础资料', app: '假勤管理', env: 'hr-sit', createdAt: Date.parse('2026-11-13') },
  { code: 'hr_overtime_bill', name: '加班申请单', kind: '单据', app: '假勤管理', env: 'hr-sit', createdAt: Date.parse('2026-11-20') },
  { code: 'sal_return_bill', name: '销售退货申请单', kind: '单据', app: '销售管理', env: 'scm-dev', createdAt: Date.parse('2026-11-22') },
  { code: 'rpt_pur_price_trend', name: '采购价格趋势报表', kind: '报表', app: '采购管理', env: 'scm-dev', createdAt: Date.parse('2026-11-19') },
  { code: 'rpt_inv_stock_aging', name: '库龄分析报表', kind: '报表', app: '库存管理', env: 'scm-dev', createdAt: Date.parse('2026-11-18') },
  { code: 'bd_supplier_entry', name: '供应商准入申请', kind: '动态表单', app: '基础数据', env: 'scm-dev', createdAt: Date.parse('2026-11-16') },
  { code: 'eqp_inspect_form', name: '设备巡检登记', kind: '动态表单', app: '设备运维', env: 'scm-dev', createdAt: Date.parse('2026-11-15') },
  { code: 'bd_warehouse', name: '仓库档案', kind: '基础资料', app: '基础数据', env: 'scm-dev', createdAt: Date.parse('2026-11-11') },
  { code: 'bd_customer', name: '客户档案', kind: '基础资料', app: '客户管理', env: 'scm-dev', createdAt: Date.parse('2026-11-10') }
];

const TIER_META = {
  small: {
    label: '快速修改',
    desc: '微调字段、修复缺陷，确认后直接修改',
    stages: ['确认改动', '开发修改', '验证']
  },
  large: {
    label: '标准开发',
    desc: '需求确认 → 开发实现 → 验收',
    stages: ['需求确认', '开发实现', '验收'],
    lockedLast: true
  },
  xlarge: {
    label: '完整研发',
    desc: '多表单协同：需求 → 设计 → 分批开发 → 验收',
    stages: ['需求规格', '方案设计', '分批开发', '验收'],
    lockedLast: true
  }
};

let currentMainTab = 'cosmic';
const unknownEnv = '未知';
const allEnvs = '全部环境';
let selectedEnvId = allEnvs;
const originalObjects = COSMIC_OBJECTS.slice();
const envBindings = new WeakMap();

function restoreObjects() {
  const changes = readAppChanges('cosmic');
  const records = new Map(originalObjects.map(o => [o.id, o]));
  const current = new Map(COSMIC_OBJECTS.map(o => [o.id, o]));
  for (const [id, value] of changes) {
    if (!value) {
      records.delete(id);
      continue;
    }
    const existing = current.get(id);
    if (existing && envBindings.has(existing)) envBindings.set(value, envBindings.get(existing));
    records.set(id, value);
  }
  COSMIC_OBJECTS.splice(0, COSMIC_OBJECTS.length, ...records.values());
}

function objectEnv(obj, envs = resolveEnvList()) {
  if (!obj.env && !obj.envAddress) return;
  if (!envBindings.has(obj)) {
    // 设置页的选项 ID 只在当前页面有效。已保存的地址优先于示例名称。
    const matches = envs.filter(e => obj.envAddress ? e.url === obj.envAddress : e.name === obj.env);
    envBindings.set(obj, matches.length === 1 ? matches[0].id : null);
  }
  const match = envs.find(e => e.id === envBindings.get(obj));
  if (match) {
    obj.env = match.name;
    obj.envAddress = match.url;
  }
  return match;
}

function envLabel(obj, environments) {
  const env = objectEnv(obj, environments);
  if (!env) return (obj.env || '—') + '（未关联）';
  const name = environments.some(e => e.id !== env.id && e.name === env.name) ? env.name + ' · ' + env.url : env.name;
  return name + (env.pending ? '（需重新授权）' : '');
}

let activeWorkItem = null;
let modeMenuDismissBound = false;

function esc(v) {
  return String(v || '').replace(/[&<>"]/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
  });
}

function resolveEnvList() {
  const all = getEnvOptions();
  /* 开发资产只挂在开发环境；测试 / 生产环境只作为发布去向出现在状态里 */
  return all.filter(e => !/(uat|prod|生产|正式)/i.test(e.name));
}

function getActiveEnv() {
  return resolveEnvList().find(e => e.enabled && !e.pending);
}

function ensureWorkItemBar() {
  let bar = $('#cosmicWorkItemBar');
  if (bar) return bar;
  const stageEl = $('#chatCurrentStage');
  if (!stageEl || !stageEl.parentNode) return null;
  bar = document.createElement('section');
  bar.id = 'cosmicWorkItemBar';
  bar.className = 'cw-bar';
  bar.hidden = true;
  stageEl.parentNode.insertBefore(bar, stageEl.nextSibling);
  if (!modeMenuDismissBound) {
    modeMenuDismissBound = true;
    document.addEventListener('click', function (e) {
      const m = $('#cwModeMenu');
      if (m && !m.hidden && !e.target.closest('.cw-mode-wrap')) {
        m.hidden = true;
        const trigger = $('#cwModeBtn');
        if (trigger) trigger.setAttribute('aria-expanded', 'false');
      }
    });
  }
  return bar;
}

function renderWorkItemBar() {
  const bar = ensureWorkItemBar();
  if (!bar) return;
  if (!activeWorkItem) {
    bar.hidden = true;
    return;
  }
  const wi = activeWorkItem;
  const meta = TIER_META[wi.tier] || TIER_META.large;
  const lockIcon = '<svg class="cw-stage-lock" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="7" width="9" height="6.5" rx="1.5"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"/></svg>';
  const caretIcon = '<svg class="cw-mode-caret" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4.5 6.5 3.5 3.5 3.5-3.5"/></svg>';

  const stagesHtml = meta.stages.map(function (st, idx) {
    let cls = 'cw-stage-chip';
    let prefix = '';
    let suffix = '';
    let title = '';
    if (wi.skippedFirst && idx === 0) {
      cls += ' skipped';
      prefix = '✓ ';
      title = '已沿用关联文档，跳过该步骤';
    } else if (idx < wi.stageIdx) {
      cls += ' done';
      prefix = '✓ ';
    } else if (idx === wi.stageIdx) {
      cls += ' active';
      prefix = '● ';
    }
    if (meta.lockedLast && idx === meta.stages.length - 1) {
      suffix = lockIcon;
      title = '企业规范：交付前需完成验收';
    }
    return '<span class="' + cls + '"' + (title ? ' title="' + esc(title) + '"' : '') + '>' + prefix + esc(st) + suffix + '</span>';
  }).join('<span class="cw-stage-sep" aria-hidden="true">›</span>');

  const subHtml = (wi.hasInterrupt && wi.subObjects) ? wi.subObjects.map(function (so) {
    const isStopped = so.status.indexOf('中断') > -1 || so.status.indexOf('待续做') > -1;
    return '<div class="cw-subobj-row">'
      + '<span><strong>' + esc(so.name) + '</strong> <span class="ca-obj-code">' + esc(so.code) + '</span></span>'
      + '<span class="ca-tag ' + (isStopped ? 'ca-tag-warning' : 'ca-tag-success') + '">' + esc(so.status) + '</span>'
      + '</div>';
  }).join('') : '';

  const modeOptsHtml = ['small', 'large', 'xlarge'].map(function (k) {
    const item = TIER_META[k];
    return '<button type="button" class="cw-mode-opt' + (wi.tier === k ? ' active' : '') + '" data-cw-tier="' + k + '">'
      + '<span class="cw-mode-opt-title">' + esc(item.label) + '</span>'
      + '<span class="cw-mode-opt-desc">' + esc(item.desc) + '</span>'
      + '</button>';
  }).join('');

  bar.hidden = false;
  bar.innerHTML = ''
    + '<div class="cw-row">'
    +   '<div class="cw-left">'
    +     '<div class="cw-mode-wrap">'
    +       '<button type="button" class="cw-mode-btn" id="cwModeBtn" aria-haspopup="menu" aria-expanded="false">'
    +         '<span>' + esc(meta.label) + '</span>' + caretIcon
    +       '</button>'
    +       '<div class="cw-mode-menu" id="cwModeMenu" role="menu" hidden>' + modeOptsHtml + '</div>'
    +     '</div>'
    +     '<div class="cw-stages" aria-label="当前开发步骤">' + stagesHtml + '</div>'
    +   '</div>'
    +   '<div class="cw-right">'
    +     '<span class="cw-env-pill" title="当前关联的苍穹环境"><span class="ca-env-dot" aria-hidden="true"></span>' + esc(wi.env) + '</span>'
    +     (wi.hasInterrupt ? '<button type="button" class="ca-act-btn is-primary" data-cw-act="reconcile">继续未完成项</button>' : '')
    +     '<button type="button" class="ca-act-btn" data-cw-act="collab">转协作开发</button>'
    +   '</div>'
    + '</div>'
    + (subHtml ? '<div class="cw-details">' + subHtml + '</div>' : '');

  const modeBtn = $('#cwModeBtn', bar);
  const modeMenu = $('#cwModeMenu', bar);
  if (modeBtn && modeMenu) {
    modeBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      const willOpen = modeMenu.hidden;
      modeMenu.hidden = !willOpen;
      modeBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    });
  }

  $$('[data-cw-tier]', bar).forEach(function (btn) {
    btn.addEventListener('click', function () {
      wi.tier = btn.getAttribute('data-cw-tier');
      wi.stageIdx = wi.skippedFirst ? 1 : 0;
      renderWorkItemBar();
      toast('已切换为「' + TIER_META[wi.tier].label + '」');
    });
  });

  const reconBtn = $('[data-cw-act="reconcile"]', bar);
  if (reconBtn) {
    reconBtn.addEventListener('click', function () {
      wi.hasInterrupt = false;
      if (wi.subObjects) {
        wi.subObjects.forEach(function (s) { s.status = '已完成'; });
      }
      wi.stageIdx = Math.max(0, (TIER_META[wi.tier]?.stages.length || 3) - 1);
      wi.evidence.config = true;
      wi.evidence.smoke = true;
      renderWorkItemBar();
      const resp = appendAssistantMessage(teamById('cosmic-app-dev'));
      resp.innerHTML = '<div class="work-steps"><div class="work-step done final-step bare"><div class="markdown-content">'
        + '<p>已核对当前环境中的进度：请假单、销假单结构完好无需重做，已直接补齐「假期额度扣减与回补插件」并同步完成，可以进入验收。</p>'
        + '</div></div></div>';
      toast('已补齐未完成项，未重复建表');
    });
  }

  const collabBtn = $('[data-cw-act="collab"]', bar);
  if (collabBtn) {
    collabBtn.addEventListener('click', function () {
      showView('collab');
      setNavActive('协作开发');
      document.dispatchEvent(new CustomEvent('lingee:collab-nav', { detail: { tab: 'tasks' } }));
      toast('已转入协作开发，已将当前本地文档上传并关联至业务对象', 'success');
    });
  }
}

export function launchCosmicWorkItem(obj, opts) {
  const options = opts || {};
  const env = COSMIC_OBJECTS.includes(obj) || obj.env ? objectEnv(obj) : getActiveEnv();
  if (!env || env.pending) return toast('请先关联并授权开发环境', 'warning');
  const activeEnvName = env.name;
  resetChatForStandalone();
  showView('chat', { cosmicApp: true });
  setNavActive('新会话');
  const titleEl = $('#chatTitle');
  if (titleEl) titleEl.textContent = options.title || obj.name;
  const emptyEl = $('#chatEmpty');
  if (emptyEl) emptyEl.remove();
  messagesList.replaceChildren();
  selectChatApp(obj.app);

  const tier = obj.tier || 'large';
  const tierInfo = TIER_META[tier] || TIER_META.large;
  const isAccepted = !!(obj.evidence && (obj.evidence.uat || obj.evidence.released));
  const isPendingAccept = !!(obj.evidence && obj.evidence.config && !isAccepted);
  const initialStageIdx = options.fromDoc
    ? 1
    : isAccepted
      ? tierInfo.stages.length
      : isPendingAccept
        ? Math.max(0, tierInfo.stages.length - 1)
        : 1;

  activeWorkItem = {
    id: obj.id,
    env: activeEnvName,
    tier: tier,
    stageIdx: initialStageIdx,
    skippedFirst: !!options.fromDoc,
    hasInterrupt: false,
    subObjects: null,
    evidence: { ...obj.evidence }
  };
  renderWorkItemBar();

  const userPrompt = options.fromDoc
    ? '基于「' + options.fromDoc.title + '」继续开发「' + obj.name + '」'
    : options.forPreview
      ? '预览「' + obj.name + '」（' + obj.code + '）'
      : isPendingAccept
        ? '打开「' + obj.name + '」（' + obj.code + '）进行验收'
        : '继续开发「' + obj.name + '」（' + obj.code + '）';
  const session = createChatSession(options.title || obj.name, null, obj.app);
  rememberObjectSession(obj, session?.id);
  const exIdx = addSessionExchange(userPrompt);
  if (session && exIdx != null) finishSessionExchange(session.id, exIdx);
  appendUserMessage(userPrompt);

  const resp = appendAssistantMessage(teamById('cosmic-app-dev'));
  const reconText = options.fromDoc
    ? '<p>已载入「' + esc(options.fromDoc.title) + '」（' + esc(options.fromDoc.version) + '），跳过「' + esc(tierInfo.stages[0]) + '」，直接进入 <strong>' + esc(tierInfo.stages[1] || '开发实现') + '</strong>。</p>'
    : options.forPreview
      ? '<p>已从 <code>' + esc(activeWorkItem.env) + '</code> 环境加载「' + esc(obj.name) + '」实时预览。如需修改字段或逻辑，直接在下方输入需求即可。</p>'
      : isPendingAccept
        ? '<p>已连接 <code>' + esc(activeWorkItem.env) + '</code> 环境中的「' + esc(obj.name) + '」，当前等待业务验收。确认无误后点击下方「确认验收」；如需继续修改字段或逻辑，直接在输入框说明即可。</p>'
        : '<p>已连接 <code>' + esc(activeWorkItem.env) + '</code> 环境中的「' + esc(obj.name) + '」，上一轮修改已完成验收。直接在下方输入新的修改需求即可发起新一轮迭代。</p>';
  const tpl = objectPreviewTemplate(obj);
  resp.innerHTML = '<div class="work-steps"><div class="work-step done final-step bare"><div class="markdown-content">'
    + reconText
    + '<p>右侧已打开表单实时预览，点工具栏「点选改属性」可直接修改控件属性，需要拖拽调整布局时点「在苍穹设计器中打开」。</p>'
    + '</div></div></div>';
  const stepBox = resp.querySelector('.work-step');
  if (stepBox) {
    stepBox.appendChild(createArtifactCard({
      title: obj.name,
      desc: '查看实体、插件、页面等配置结果',
      variant: 'app',
      accepted: isAccepted,
      onAccept: function () {
        document.dispatchEvent(new CustomEvent('lingee:cosmic-asset-accepted', {
          detail: { template: tpl, code: obj.code, title: obj.name, objId: obj.id }
        }));
      },
      onOpen: function () {
        const viewEl = $('#view-chat');
        const sideEl = $('#chatPreviewSide');
        if (sideEl) sideEl.classList.remove('is-browser');
        applyCosmicPreviewTemplate(tpl, activeWorkItem.env);
        if (viewEl) viewEl.classList.add('preview-open');
      }
    }));
  }

  /* 打开右侧预览面板并按当前对象加载对应苍穹表单、列表、实体与插件预览 */
  const view = $('#view-chat');
  const side = $('#chatPreviewSide');
  if (side) side.classList.remove('is-browser');
  applyCosmicPreviewTemplate(tpl, activeWorkItem.env);
  if (view) {
    view.classList.add('preview-open');
    document.dispatchEvent(new CustomEvent('lingee:cosmic-preview-ready', { detail: { obj: obj, env: activeWorkItem.env, template: tpl } }));
  }
}

function navigateToTask(task) {
  showView('collab');
  setNavActive('协作开发');
  document.dispatchEvent(new CustomEvent('lingee:collab-nav', { detail: { tab: 'tasks', taskId:task.id } }));
}

/* 预览模板：有元数据模板的对象按编码精确匹配，其余对象用名称生成动态表单，避免标题显示编码 */
function objectPreviewTemplate(obj) {
  if (obj.template) return obj.template;
  const code = obj.code && !obj.code.includes('待生成') ? obj.code : '';
  const tpl = resolveCosmicFormTemplate(code || obj.name, obj.app);
  if (tpl && (code ? tpl.code === code : tpl.title === obj.name)) return tpl;
  const dynamic = buildDynamicTemplate(obj.name, obj.app);
  if (code) dynamic.code = code;
  return dynamic;
}

function findExistingSessionForObject(obj) {
  return objectRelatedSessions(obj).find(s => !s.taskId && !s.assetCreate && !s.assetEdit && !s.taskCreate) || null;
}

function openObjectPreviewInChat(obj, { newSession = false } = {}) {
  const env = objectEnv(obj);
  if (!env || env.pending) return toast('请先关联并授权对象所属环境', 'warning');
  const envName = env.name;
  let session;
  if (newSession) {
    session = createChatSession(obj.name, null, obj.app);
    session.executionPick = { kind: 'team', id: 'cosmic-app-dev', auto: false };
    session.teamId = 'cosmic-app-dev';
    session.cosmicFormEdit = { code: obj.code, env: envName, objectId:obj.id };
    rememberObjectSession(obj, session.id);
  } else {
    session = findExistingSessionForObject(obj);
  }
  const tpl = objectPreviewTemplate(obj);

  if (session) {
    openChatSession(session.id);
    const tier = obj.tier || 'large';
    const tierInfo = TIER_META[tier] || TIER_META.large;
    const isAccepted = !!(obj.evidence && (obj.evidence.uat || obj.evidence.released));
    const isPendingAccept = !!(obj.evidence && obj.evidence.config && !isAccepted);
    activeWorkItem = {
      id: obj.id,
      env: envName,
      tier: tier,
      stageIdx: isAccepted ? tierInfo.stages.length : (isPendingAccept ? Math.max(0, tierInfo.stages.length - 1) : 1),
      skippedFirst: false,
      hasInterrupt: false,
      subObjects: null,
      evidence: { ...obj.evidence }
    };
    renderWorkItemBar();
    const view = $('#view-chat');
    const side = $('#chatPreviewSide');
    if (side) {
      side.classList.remove('is-browser');
      if (newSession) side.style.removeProperty('width');
    }
    applyCosmicPreviewTemplate(tpl, envName);
    if (view) view.classList.add('preview-open');
    syncTogglePreviewBtn();
    if (newSession) focusAtEnd($('#chatInput'));
    else toast('已进入「' + obj.name + '」关联会话并打开预览');
    return;
  }

  launchCosmicWorkItem(obj, { forPreview: true });
}

/* 对象详情弹窗：会话 / 任务 / 资产 三个页签 */
const DETAIL_TASK_STATUS = { planned: '待规划', backlog: '待开始', in_progress: '执行中', in_review: '待审核', blocked: '已阻塞', done: '已完成' };

function detailStatusTag(status) {
  const label = DETAIL_TASK_STATUS[status] || '待开始';
  let cls = 'ca-tag ca-tag-gray';
  if (status === 'done') cls = 'ca-tag ca-tag-success';
  else if (status === 'in_review') cls = 'ca-tag ca-tag-review';
  else if (status === 'blocked') cls = 'ca-tag ca-tag-warning';
  else if (status === 'in_progress') cls = 'ca-tag ca-tag-brand';
  return '<span class="' + cls + '">' + label + '</span>';
}

function rememberObjectSession(obj, sessionId) {
  const session = chatSessions.find(s => s.id === sessionId && isMyChatSession(s));
  if (!session || !obj.code || session.cosmicObjectCodes?.includes(obj.code)) return;
  session.cosmicObjectCodes = [...(session.cosmicObjectCodes || []), obj.code];
  saveChatSessions();
}

function titleMatchesObject(title, obj) {
  return !!title && title.includes(obj.name) && !COSMIC_OBJECTS.some(other =>
    other.id !== obj.id && other.name.length > obj.name.length && other.name.includes(obj.name) && title.includes(other.name)
  );
}

function objectRelatedSessions(obj) {
  return chatSessions.filter(s => {
    if (s.cosmicFormEdit && s.cosmicFormEdit.env !== obj.env) return false;
    if (s.cosmicEnvInstall || !s.title || !isMyChatSession(s)) return false;
    return s.cosmicObjectCodes?.length
      ? s.cosmicObjectCodes.includes(obj.code)
      : titleMatchesObject(s.title, obj);
  });
}

function matchesCollabTaskId(task, id) {
  if (!id) return false;
  return task.code === id || String(task.id) === String(id).replace(/^TK-/, '');
}

function objectRelatedTasks(obj) {
  const codes = OBJECT_TASK_CODES[obj.id] || [];
  return tkGetTasks().filter(t => tkCanViewTask(t)
    && (t.cosmicAssetObjectId ? t.cosmicAssetObjectId === obj.id
      : codes.includes(t.code) || matchesCollabTaskId(t, obj.collab?.taskId) || titleMatchesObject(t.title, obj)));
}

const objectIcons = new Map([
  ['单据', '<path d="M6 2h8l6 6v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2ZM14 2v6h6M8 12h8m-8 4h5"/>'],
  ['动态表单', '<rect x="2" y="3" width="20" height="18" rx="2"/><path d="M2 8h20M7 8v13m4-9h7m-7 4h4"/>'],
  ['报表', '<path d="M3 3v16q0 2 2 2h17M8 16v-5m6 5V4m6 12V8"/>'],
  ['基础资料', '<ellipse cx="12" cy="6" rx="9" ry="3.5"/><path d="M3 6v12a9 3.5 0 0 0 18 0V6M3 12a9 3.5 0 0 0 18 0"/>'],
  ['KWC', '<path d="M4 6h4a3 3 0 0 1 6 0h3q1 0 1 1v4a3 3 0 0 1 0 6v3q0 1-1 1H4q-1 0-1-1V7q0-1 1-1Z"/>']
]);

function objectIcon(kind) {
  const shape = objectIcons.get(kind) || objectIcons.get('单据');
  return `<svg class="ca-object-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shape}</svg>`;
}

function docFileIcon(title) {
  return '<img class="ca-doc-icon" src="' + fileTypeIcon(title) + '" alt="">';
}

function docSizeBytes(doc) {
  const text = String(doc.content || '');
  try { return new TextEncoder().encode(text).length; } catch (e) { return text.length * 2; }
}

function docSizeText(doc) {
  const bytes = docSizeBytes(doc);
  return bytes < 1024 ? bytes + ' B' : (bytes / 1024).toFixed(1) + ' KB';
}

function docTimeRank(text) {
  const hit = String(text || '').match(/^(\d{2})-(\d{2})\s+(\d{2}):(\d{2})/);
  if (!hit) return 0;
  return Number(hit[1]) * 1000000 + Number(hit[2]) * 10000 + Number(hit[3]) * 100 + Number(hit[4]);
}

const SORT_HINT_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M6 15l6-6 6 6"/></svg><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg>';

function openObjectDetailModal(obj) {
  const existing = $('.ca-doc-overlay');
  if (existing) existing.remove();
  let activeTab = 'sessions';
  const checkedDocs = new Set();
  let docSortKey = '';
  let docSortDir = 'asc';
  let reader = null;

  const overlay = document.createElement('div');
  overlay.className = 'ca-doc-overlay';
  overlay.innerHTML = ''
    + '<section class="ca-doc-modal ca-detail-modal" role="dialog" aria-modal="true" aria-label="对象详情">'
    +   '<header class="ca-doc-head ca-detail-head">'
    +     '<nav class="da-tabs ca-detail-tabs" role="tablist" aria-label="详情分类">'
    +       '<button type="button" class="da-tab active" role="tab" aria-selected="true" data-ca-detail-tab="sessions">会话</button>'
    +       '<button type="button" class="da-tab" role="tab" aria-selected="false" data-ca-detail-tab="tasks">任务</button>'
    +       '<button type="button" class="da-tab" role="tab" aria-selected="false" data-ca-detail-tab="assets">资产</button>'
    +     '</nav>'
    +     '<button type="button" class="app-detail-close" data-ca-detail-close aria-label="关闭">✕</button>'
    +   '</header>'
    +   '<div class="ca-detail-body" id="caDetailBody"></div>'
    +   '<footer class="ca-doc-foot ca-detail-foot" id="caDetailFoot" hidden>'
    +     '<button type="button" class="ca-act-btn is-primary" id="caDetailAddToChat" hidden>'
    +       '<svg class="ca-act-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7.5L4 20.5V5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2z"/><path d="M12 8v5"/><path d="M9.5 10.5h5"/></svg>'
    +       '<span>添加到会话</span>'
    +     '</button>'
    +   '</footer>'
    + '</section>';

  const bodyEl = $('#caDetailBody', overlay);
  const addBtn = $('#caDetailAddToChat', overlay);
  const footEl = $('#caDetailFoot', overlay);

  const docMenu = document.createElement('div');
  docMenu.className = 'ca-doc-menu';
  docMenu.hidden = true;
  docMenu.innerHTML = '<button type="button" class="ca-doc-menu-item" data-doc-act="add">添加到会话</button>'
    + '<button type="button" class="ca-doc-menu-item" data-doc-act="rename">重命名</button>'
    + '<button type="button" class="ca-doc-menu-item is-danger" data-doc-act="delete">删除</button>';
  overlay.appendChild(docMenu);
  let menuDocId = '';

  function renderSessions() {
    const rows = objectRelatedSessions(obj);
    if (!rows.length) { bodyEl.innerHTML = '<div class="ca-empty">暂无相关会话</div>'; return; }
    bodyEl.innerHTML = '<div class="ca-detail-docs">'
      + '<table class="ca-table ca-detail-table ca-session-table">'
      +   '<thead><tr><th>会话名称</th><th>最近更新</th></tr></thead>'
      +   '<tbody>' + rows.map(function (session) {
            const when = session.updatedAt || '—';
            return '<tr class="ca-detail-row">'
              + '<td><button type="button" class="ca-row-link" data-detail-session="' + esc(session.id) + '">' + esc(session.title) + '</button></td>'
              + '<td class="ca-num-col">' + esc(when) + '</td>'
              + '</tr>';
          }).join('') + '</tbody>'
      + '</table>'
      + '</div>';
    bindRowActivation();
    $$('[data-detail-session]', bodyEl).forEach(function (btn) {
      btn.addEventListener('click', function () {
        const id = btn.getAttribute('data-detail-session');
        if (!objectRelatedSessions(obj).some(s => s.id === id)) { renderSessions(); return; }
        close();
        openChatSession(id);
      });
    });
  }

  function renderTasks() {
    const rows = objectRelatedTasks(obj);
    if (!rows.length) { bodyEl.innerHTML = '<div class="ca-empty">暂无相关协作任务</div>'; return; }
    bodyEl.innerHTML = '<div class="ca-detail-docs">'
      + '<table class="ca-table ca-detail-table ca-task-table">'
      +   '<thead><tr><th>任务编号</th><th>任务名称</th><th>状态</th><th>负责人</th></tr></thead>'
      +   '<tbody>' + rows.map(function (t) {
            const owner = t.assignee ? cvPersonName(t.assignee) : '';
            return '<tr class="ca-detail-row">'
              + '<td class="ca-num-col">' + (t.code ? esc(t.code) : '—') + '</td>'
              + '<td><button type="button" class="ca-row-link" data-detail-task="' + esc(t.id) + '">' + esc(t.title) + '</button></td>'
              + '<td>' + detailStatusTag(t.status) + '</td>'
              + '<td>' + esc(owner || '—') + '</td>'
              + '</tr>';
          }).join('') + '</tbody>'
      + '</table>'
      + '</div>';
    bindRowActivation();
    $$('[data-detail-task]', bodyEl).forEach(function (btn) {
      btn.addEventListener('click', function () {
        const id = Number(btn.getAttribute('data-detail-task'));
        const task = objectRelatedTasks(obj).find(t => t.id === id);
        if (!task) { renderTasks(); return; }
        close();
        navigateToTask(task);
      });
    });
  }

  function bindRowActivation() {
    $$('.ca-detail-row', bodyEl).forEach(function (row) {
      row.addEventListener('click', function (e) {
        if (e.target.closest('button')) return;
        const btn = row.querySelector('.ca-row-link');
        if (btn) btn.click();
      });
    });
  }

  function docSortValue(doc, key) {
    if (key === 'name') return String(doc.title || '');
    if (key === 'type') return doc.type;
    if (key === 'updatedAt') return docTimeRank(doc.updatedAt);
    if (key === 'size') return docSizeBytes(doc);
    return '';
  }

  function sortHead(key, label) {
    const on = docSortKey === key;
    const mark = on
      ? '<span class="ca-sort-arrow" aria-hidden="true">' + (docSortDir === 'asc' ? '↑' : '↓') + '</span>'
      : '<span class="ca-sort-hint" aria-hidden="true">' + SORT_HINT_SVG + '</span>';
    return '<th data-doc-sort="' + key + '"' + (on ? ' class="sorted"' : '') + '>' + label + mark + '</th>';
  }

  function renderAssets() {
    const rawDocs = obj.docs || [];
    if (!rawDocs.length) { bodyEl.innerHTML = '<div class="ca-empty">暂无会话产出资产</div>'; updateAssetActions(); return; }
    const docs = docSortKey
      ? rawDocs.slice().sort(function (a, b) {
          const av = docSortValue(a, docSortKey);
          const bv = docSortValue(b, docSortKey);
          const cmp = typeof av === 'number' ? av - bv : String(av).localeCompare(String(bv), 'zh');
          return docSortDir === 'asc' ? cmp : -cmp;
        })
      : rawDocs;
    bodyEl.innerHTML = ''
      + '<div class="ca-detail-docs">'
      +   '<table class="ca-table ca-doc-table ca-detail-table">'
      +     '<thead><tr>'
      +       '<th class="ca-doc-check-col"></th>'
      +       sortHead('name', '名称') + sortHead('type', '类型') + sortHead('updatedAt', '更新时间') + sortHead('size', '大小')
      +       '<th class="ca-doc-op-col"></th>'
      +     '</tr></thead>'
      +     '<tbody>' + docs.map(function (d) {
            const on = checkedDocs.has(d.id);
            return '<tr class="ca-doc-row' + (on ? ' is-checked' : '') + '" data-doc-row="' + esc(d.id) + '">'
              + '<td class="ca-doc-check-col"><input type="checkbox" class="ca-doc-check" data-doc-check="' + esc(d.id) + '"'
              +   (on ? ' checked' : '') + ' aria-label="选择 ' + esc(d.title) + '"></td>'
              + '<td><button type="button" class="ca-detail-docname ca-doc-name" data-doc-open="' + esc(d.id) + '" title="' + esc(d.title) + '">' + docFileIcon(d.title) + '<span>' + esc(d.title) + '</span></button></td>'
              + '<td>' + esc(d.type) + '</td>'
              + '<td>' + esc(d.updatedAt || '') + '</td>'
              + '<td>' + esc(docSizeText(d)) + '</td>'
              + '<td class="ca-doc-op-col"><button type="button" class="ca-doc-more" data-doc-more="' + esc(d.id) + '" data-tooltip="更多操作" aria-label="更多操作" aria-haspopup="menu">'
              +   '<svg class="ic" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3.667 7c.552 0 1 .448 1 1s-.448 1-1 1a1 1 0 0 1 0-2Z" fill="currentColor"/><path d="M8 7c.552 0 1 .448 1 1s-.448 1-1 1a1 1 0 0 1 0-2Z" fill="currentColor"/><path d="M12.333 7c.552 0 1 .448 1 1s-.448 1-1 1a1 1 0 0 1 0-2Z" fill="currentColor"/></svg>'
              + '</button></td>'
              + '</tr>';
          }).join('') + '</tbody>'
      +   '</table>'
      + '</div>';

    $$('[data-doc-sort]', bodyEl).forEach(function (th) {
      th.addEventListener('click', function () {
        const key = th.getAttribute('data-doc-sort');
        if (docSortKey === key) docSortDir = docSortDir === 'asc' ? 'desc' : 'asc';
        else { docSortKey = key; docSortDir = 'asc'; }
        renderAssets();
      });
    });
    $$('[data-doc-check]', bodyEl).forEach(function (cb) {
      cb.addEventListener('click', function (e) { e.stopPropagation(); });
      cb.addEventListener('change', function () { toggleDocCheck(cb.getAttribute('data-doc-check'), cb.checked); });
    });
    $$('.ca-doc-row', bodyEl).forEach(function (row) {
      row.addEventListener('click', function (e) {
        if (e.target.closest('.ca-doc-more') || e.target.closest('.ca-doc-check') || e.target.closest('.ca-doc-rename') || e.target.closest('.ca-doc-name')) return;
        toggleDocCheck(row.getAttribute('data-doc-row'));
      });
    });
    $$('[data-doc-more]', bodyEl).forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        const rect = btn.getBoundingClientRect();
        const width = 148;
        const height = 116;
        menuDocId = btn.getAttribute('data-doc-more');
        docMenu.hidden = false;
        docMenu.style.left = Math.max(8, Math.min(rect.right - width, window.innerWidth - width - 8)) + 'px';
        docMenu.style.top = (rect.bottom + 6 + height > window.innerHeight ? rect.top - height - 6 : rect.bottom + 6) + 'px';
      });
    });
    $$('[data-doc-open]', bodyEl).forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        docMenu.hidden = true;
        reader = openAssetPreview(docs, btn.dataset.docOpen);
        reader.addEventListener('close', () => {
          reader = null;
          btn.focus({ preventScroll: true });
        }, { once: true });
      });
    });
    updateAssetActions();
  }

  function toggleDocCheck(id, force) {
    const on = typeof force === 'boolean' ? force : !checkedDocs.has(id);
    if (on) checkedDocs.add(id); else checkedDocs.delete(id);
    renderAssets();
  }

  function updateAssetActions() {
    const docs = obj.docs || [];
    const checked = docs.filter(function (d) { return checkedDocs.has(d.id); });
    const showAdd = activeTab === 'assets' && checked.length > 0;
    if (addBtn) addBtn.hidden = !showAdd;
    if (footEl) footEl.hidden = !showAdd;
    bodyEl.classList.toggle('has-float', showAdd);
  }

  function startDocRename(doc) {
    const row = $('[data-doc-row="' + doc.id + '"]', bodyEl);
    if (!row) return;
    const cell = row.children[1];
    cell.innerHTML = '<input type="text" class="ca-doc-rename" value="' + esc(doc.title) + '" aria-label="文件名">';
    const input = $('.ca-doc-rename', cell);
    if (!input) return;
    input.focus();
    input.select();
    let settled = false;
    function commit() {
      if (settled) return;
      settled = true;
      const val = input.value.trim();
      if (val && val !== doc.title) { doc.title = val; toast('已重命名为「' + val + '」'); }
      renderAssets();
    }
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); commit(); }
      else if (e.key === 'Escape') { settled = true; renderAssets(); }
    });
    input.addEventListener('blur', commit);
  }

  docMenu.addEventListener('click', function (e) {
    const item = e.target.closest('[data-doc-act]');
    if (!item) return;
    const act = item.getAttribute('data-doc-act');
    const doc = (obj.docs || []).find(function (d) { return d.id === menuDocId; });
    docMenu.hidden = true;
    if (!doc) return;
    if (act === 'add') {
      const docs = checkedDocs.has(doc.id) && checkedDocs.size > 1
        ? (obj.docs || []).filter(function (d) { return checkedDocs.has(d.id); })
        : [doc];
      close();
      openChatWithAttachments(obj, docs);
      return;
    }
    if (act === 'rename') { startDocRename(doc); return; }
    if (act === 'delete') {
      obj.docs = (obj.docs || []).filter(function (d) { return d.id !== doc.id; });
      checkedDocs.delete(doc.id);
      renderAssets();
      toast('已删除「' + doc.title + '」');
    }
  });

  if (addBtn) {
    addBtn.addEventListener('click', function () {
      const docs = (obj.docs || []).filter(function (d) { return checkedDocs.has(d.id); });
      if (!docs.length) return;
      close();
      openChatWithAttachments(obj, docs);
    });
  }

  function renderBody() {
    bodyEl.scrollTop = 0;
    updateAssetActions();
    if (activeTab === 'sessions') renderSessions();
    else if (activeTab === 'tasks') renderTasks();
    else renderAssets();
  }

  function close() {
    overlay.remove();
    document.removeEventListener('keydown', onEsc, true);
  }
  function onEsc(e) {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    if (reader?.open) { reader.close(); return; }
    close();
  }

  overlay.addEventListener('click', function (e) {
    if (e.target.closest('.ca-doc-menu')) return;
    if (!e.target.closest('[data-doc-more]')) docMenu.hidden = true;
    if (e.target === overlay || e.target.closest('[data-ca-detail-close]')) { close(); return; }
    const tabBtn = e.target.closest('[data-ca-detail-tab]');
    if (tabBtn) {
      activeTab = tabBtn.getAttribute('data-ca-detail-tab');
      checkedDocs.clear();
      docMenu.hidden = true;
      $$('[data-ca-detail-tab]', overlay).forEach(function (b) {
        const on = b === tabBtn;
        b.classList.toggle('active', on);
        b.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      renderBody();
      return;
    }
  });

  renderBody();
  document.addEventListener('keydown', onEsc, true);
  document.body.appendChild(overlay);
}

export function initCosmicAssets() {
  const viewApps = $('#view-apps');
  const panel = $('#cosmicAssetsPanel');
  const grid = $('#view-apps .apps-grid');
  if (!viewApps || !panel || !grid) return;
  seedObjectTaskExamples();
  document.addEventListener('lingee:auth-changed', () => {
    selectedEnvId = allEnvs;
    refreshObjects();
    seedObjectTaskExamples();
  });

  const envBtn = $('#caEnvBtn');
  const envMenu = $('#caEnvMenu');
  const envAlert = $('#caEnvAlert');
  const tbody = $('#caObjectTbody');
  const searchInput = $('#view-apps .apps-search input');

  const envColumn = $('.ca-table [data-env-column]', panel);
  function renderEnvSelector() {
    const environments = resolveEnvList();
    const linked = new Set(COSMIC_OBJECTS.filter(o => !o.isDraft).map(o => objectEnv(o, environments)));
    const envs = environments.filter(env => linked.has(env));
    const names = new Set();
    const duplicates = new Set();
    for (const env of envs) {
      if (names.has(env.name)) duplicates.add(env.name);
      names.add(env.name);
    }
    const optionName = env => duplicates.has(env.name) ? env.name + ' · ' + env.url : env.name;
    const options = [{ id:allEnvs, name:allEnvs }, ...envs];
    if (linked.size) options.push({ id:unknownEnv, name:unknownEnv });
    const active = options.find(e => e.id === selectedEnvId) || options[0];
    selectedEnvId = active.id;
    const selectedName = optionName(active);
    const isWarn = !!active.pending || !environments.length;

    if (envBtn) {
      envBtn.classList.toggle('is-warn', isWarn);
      $('#caEnvLabel').textContent = selectedName || '未配置环境';
    }
    if (envAlert) {
      envAlert.hidden = !isWarn;
    }
    if (envMenu) {
      envMenu.innerHTML = options.map(function (e) {
        const isActive = e.id === active.id;
        const meta = e.pending ? '<span class="ca-env-opt-meta">需重新授权</span>' : '';
        return '<button type="button" class="ca-env-opt' + (isActive ? ' active' : '') + '" data-ca-env="' + esc(e.id) + '">'
          + '<span>' + esc(optionName(e)) + '</span>' + meta + '</button>';
      }).join('')
        + '<div class="ca-env-foot"><button type="button" class="ca-env-opt" data-ca-env-manage>管理环境</button></div>';

      $$('[data-ca-env]', envMenu).forEach(function (opt) {
        opt.addEventListener('click', function () {
          selectedEnvId = opt.getAttribute('data-ca-env');
          setEnvMenuOpen(false);
          renderEnvSelector();
          renderTable();
        });
      });
      const manageBtn = $('[data-ca-env-manage]', envMenu);
      if (manageBtn) {
        manageBtn.addEventListener('click', function () {
          setEnvMenuOpen(false);
          showView('settings');
          toast('已打开环境配置');
        });
      }
    }
  }

  let objSortKey = '';
  let objSortDir = 'asc';

  function updatedRank(object) {
    if (object.updatedAtMs) return object.updatedAtMs;
    const str = String(object.updatedAt || '');
    if (str === '刚刚') return Date.now();
    const time = str.match(/(\d{1,2}):(\d{2})/);
    const date = new Date();
    date.setHours(Number(time?.[1] || 0), Number(time?.[2] || 0), 0, 0);
    if (str.startsWith('今天')) return date.getTime();
    if (str.startsWith('昨天')) return date.setDate(date.getDate() - 1);
    const day = str.match(/^(\d{1,2})-(\d{1,2})/);
    if (!day) return 0;
    const month = Number(day[1]) - 1;
    const dayOfMonth = Number(day[2]);
    const previousYear = month > date.getMonth() || (month === date.getMonth() && dayOfMonth > date.getDate());
    return date.setFullYear(date.getFullYear() - Number(previousYear), month, dayOfMonth);
  }

  function getObjectSort() {
    if (objSortKey) return { key:objSortKey, direction:objSortDir };
    return { key:'updatedAt', direction:'desc' };
  }

  function updateObjSortArrows() {
    $$('#view-apps .ca-table th[data-sort]').forEach(function (th) {
      if (th.dataset.sort === objSortKey) {
        th.setAttribute('aria-sort', objSortDir === 'asc' ? 'ascending' : 'descending');
      } else {
        th.removeAttribute('aria-sort');
      }
    });
  }

  const objectGrid = $('.ca-object-grid', panel);
  const closeCardActions = initObjectActions(objectGrid);
  const deleteIcon = '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M6.66667 6.66667C7.03486 6.66667 7.33333 6.96514 7.33333 7.33333V11C7.33333 11.3682 7.03486 11.6667 6.66667 11.6667C6.29848 11.6667 6 11.3682 6 11V7.33333C6 6.96514 6.29848 6.66667 6.66667 6.66667Z"/><path d="M9.33333 6.66667C9.70152 6.66667 10 6.96514 10 7.33333V11C10 11.3682 9.70152 11.6667 9.33333 11.6667C8.96514 11.6667 8.66667 11.3682 8.66667 11V7.33333C8.66667 6.96514 8.96514 6.66667 9.33333 6.66667Z"/><path fill-rule="evenodd" clip-rule="evenodd" d="M8.43815 0.666667C9.6618 0.666667 10.7286 1.49974 11.0254 2.68685L11.1868 3.33333H14C14.3682 3.33333 14.6667 3.63181 14.6667 4C14.6667 4.36819 14.3682 4.66667 14 4.66667H13.5885L12.5469 12.9974C12.3801 14.3319 11.2459 15.3333 9.90104 15.3333H6.09896C4.7541 15.3333 3.61994 14.3319 3.45312 12.9974L2.41146 4.66667H2C1.63181 4.66667 1.33333 4.36819 1.33333 4C1.33333 3.63181 1.63181 3.33333 2 3.33333H4.81315L4.97461 2.68685C5.27139 1.49974 6.3382 0.666667 7.56185 0.666667H8.43815ZM4.77604 12.832C4.85945 13.4993 5.42653 14 6.09896 14H9.90104C10.5735 14 11.1405 13.4993 11.224 12.832L12.2448 4.66667H3.75521L4.77604 12.832ZM7.56185 2C6.9501 2 6.4167 2.41633 6.26823 3.00977L6.1875 3.33333H9.8125L9.73177 3.00977C9.5833 2.41633 9.0499 2 8.43815 2H7.56185Z"/></svg>';
  panel.addEventListener('click', function (event) {
    const remove = event.target.closest('[data-obj-delete]');
    if (remove) {
      const object = COSMIC_OBJECTS.find(item => item.id === remove.dataset.objDelete);
      if (!object) return;
      closeCardActions();
      showTaskConfirm('确定删除「' + object.name + '」吗？删除后无法恢复该开发资产，关联会话和任务仍会保留。', () => {
        const index = COSMIC_OBJECTS.indexOf(object);
        if (index < 0) return;
        if (!saveAppChange('cosmic', object.id, null)) return toast('删除失败，请检查本地存储', 'error');
        COSMIC_OBJECTS.splice(index, 1);
        renderEnvSelector();
        renderTable();
        toast('删除成功', 'success');
      }, '删除开发资产');
      return;
    }
    const edit = event.target.closest('[data-obj-edit]');
    if (edit) {
      closeCardActions();
      const obj = COSMIC_OBJECTS.find(item => item.id === edit.dataset.objEdit);
      if (obj) openObjectPreviewInChat(obj, { newSession: true });
    }
  });
  objectGrid.addEventListener('click', function (event) {
    const card = event.target.closest('.ca-object-card');
    if (!card || event.target.closest('button') || window.getSelection()?.toString()) return;
    $('[data-obj-detail]', card).click();
  });
  const tableCard = $('.ca-table-card', panel);
  function updateFrozenColumnShadow() {
    const remaining = tableCard.scrollWidth - tableCard.clientWidth - tableCard.scrollLeft;
    tableCard.classList.toggle('has-more-right', remaining > 1);
  }
  tableCard.addEventListener('scroll', updateFrozenColumnShadow, { passive: true });
  const tableObserver = new ResizeObserver(updateFrozenColumnShadow);
  tableObserver.observe(tableCard);
  tableObserver.observe($('.ca-table', tableCard));

  const layoutKey = 'lingee.apps.layout';
  let layout = {};
  try {
    const saved = JSON.parse(sessionStorage.getItem(layoutKey));
    if (saved && typeof saved === 'object' && !Array.isArray(saved)) layout = saved;
  } catch { /* 使用默认视图 */ }
  function rememberLayout(key, value) {
    layout[key] = value;
    try { sessionStorage.setItem(layoutKey, JSON.stringify(layout)); } catch { /* 仅本次生效 */ }
  }
  const cosmicSwitch = $('.ca-layout-switch', viewApps);
  const viewButtons = $$('[data-ca-view]', cosmicSwitch);
  viewButtons.forEach(function (button) {
    button.addEventListener('click', function () {
      const cards = button.dataset.caView === 'cards';
      if (cards === tableCard.hidden) return;
      rememberLayout('cosmic', button.dataset.caView);
      tableCard.hidden = cards;
      objectGrid.hidden = !cards;
      viewButtons.forEach(function (item) {
        item.classList.toggle('active', item === button);
        item.setAttribute('aria-pressed', String(item === button));
      });
      renderTable();
    });
  });

  // 通用应用复用视图控件，独立保留当前布局和搜索结果。
  const generalSwitch = cosmicSwitch.cloneNode(true);
  generalSwitch.setAttribute('aria-label', '通用应用视图');
  cosmicSwitch.after(generalSwitch);
  const generalButtons = $$('[data-ca-view]', generalSwitch);
  function setGeneralView(mode) {
    grid.classList.toggle('is-list', mode === 'list');
    generalButtons.forEach(function (item) {
      const selected = item.dataset.caView === mode;
      item.classList.toggle('active', selected);
      item.setAttribute('aria-pressed', String(selected));
    });
  }
  generalButtons.forEach(function (button) {
    button.addEventListener('click', function () {
      rememberLayout('general', button.dataset.caView);
      setGeneralView(button.dataset.caView);
    });
  });
  setGeneralView(layout.general === 'list' ? 'list' : 'cards');

  const directory = $('.ca-directory', panel);
  const renderDirectory = initCosmicDirectory(directory, esc, openObjectDetailModal, renderTable);
  const grouping = $('#caGroups', directory);
  const preferencesKey = 'lingee.cosmic.apps.preferences';
  try {
    const saved = JSON.parse(localStorage.getItem(preferencesKey));
    grouping.checked = saved?.grouping === true;
  } catch { /* 存储不可用时保留页面默认值。 */ }

  function savePreferences() {
    try {
      localStorage.setItem(preferencesKey, JSON.stringify({ grouping: grouping.checked }));
    } catch { /* 仍允许当前页面切换分组。 */ }
  }

  grouping.addEventListener('change', savePreferences);

  function renderTable() {
    if (!tbody) return;
    const q = searchInput.value.trim().toLowerCase();
    const showEnv = selectedEnvId === allEnvs || selectedEnvId === unknownEnv;
    envColumn.hidden = !showEnv;
    const environments = resolveEnvList();
    const objects = COSMIC_OBJECTS.filter(o => {
      const env = objectEnv(o, environments);
      return !o.isDraft && (selectedEnvId === allEnvs || (env?.id ?? unknownEnv) === selectedEnvId);
    });
    const labels = new Map(objects.map(o => [o, envLabel(o, environments)]));
    const scope = renderDirectory(objects, selectedEnvId, showEnv ? o => labels.get(o) : null);
    const scopedApp = !scope.all;
    $('.ca-table th[data-sort="app"]', panel).hidden = !!scopedApp;
    const sort = getObjectSort();

    const rows = objects.filter(function (o) {
      if (!scope.matches(o)) return false;
      if (q) {
        const hay = (o.name + ' ' + o.code + ' ' + o.app + ' ' + o.kind).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    }).sort(function (a, b) {
      const av = sort.key === 'updatedAt' ? updatedRank(a) : String(a[sort.key] || '');
      const bv = sort.key === 'updatedAt' ? updatedRank(b) : String(b[sort.key] || '');
      if (sort.key === 'updatedAt' && (!av || !bv)) return Number(!av) - Number(!bv);
      const cmp = typeof av === 'number' ? av - bv : av.localeCompare(bv, 'zh');
      return sort.direction === 'asc' ? cmp : -cmp;
    });

    const cards = !objectGrid.hidden;
    const container = cards ? objectGrid : tbody;
    if (!rows.length) {
      const message = !environments.length && !objects.length && selectedEnvId === allEnvs
        ? '未配置环境' : selectedEnvId === unknownEnv && !objects.length
          ? '暂无未知环境的对象' : '当前筛选条件下暂无匹配的苍穹业务对象';
      container.innerHTML = cards
        ? '<div class="ca-empty">' + message + '</div>'
        : '<tr><td colspan="' + (6 + Number(showEnv) - Number(scopedApp)) + '" class="ca-empty">' + message + '</td></tr>';
      updateObjSortArrows();
      return;
    }

    function renderObject(o) {
      const linkedEnv = objectEnv(o, environments);
      const unavailable = !linkedEnv || linkedEnv.pending;
      const editState = unavailable ? 'aria-disabled="true" data-tooltip="请先关联并授权所属环境"' : 'data-tooltip="编辑"';
      if (cards) {
        return '<article class="ca-object-card">'
          + `<header><button type="button" class="ca-card-title" data-obj-detail="${esc(o.id)}" aria-label="查看详情 · ${esc(o.name)}">${objectIcon(o.kind)}<span>${esc(o.name)}</span></button>
              <button type="button" class="ca-card-more" popovertarget="caEdit-${esc(o.id)}" aria-label="${esc(o.name)}更多操作" title="更多操作">
                <svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><circle cx="4" cy="10" r="1.5"/><circle cx="10" cy="10" r="1.5"/><circle cx="16" cy="10" r="1.5"/></svg>
              </button>
              <div class="cad-actions ca-env-menu" popover="auto" id="caEdit-${esc(o.id)}">
                <button type="button" class="ca-env-opt" data-obj-edit="${esc(o.id)}" ${editState}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="m3 21 5-1 13-13-4-4L4 16zM14 6l4 4"/></svg>编辑
                </button>
                <button type="button" class="ca-env-opt" data-obj-delete="${esc(o.id)}">
                  ${deleteIcon}删除
                </button>
              </div></header>`
          + '<span class="ca-card-code">' + esc(o.code) + '</span>'
          + '<footer><span>' + esc(o.kind) + (showEnv ? ' · ' + esc(labels.get(o)) : '') + '</span>'
          + '<span class="ca-obj-time" title="更新时间">' + esc(o.updatedAt) + '</span></footer>'
          + '</article>';
      }
      const code = '<button type="button" class="ca-obj-code-btn" data-obj-detail="' + esc(o.id) + '">' + esc(o.code) + '</button>';
      return '<tr>'
        + '<td><button type="button" class="ca-obj-name" data-obj-detail="' + esc(o.id) + '" aria-label="查看详情 · ' + esc(o.name) + '">' + objectIcon(o.kind) + '<span>' + esc(o.name) + '</span></button></td>'
        + '<td>' + code + '</td>'
        + '<td class="ca-obj-meta">' + esc(o.kind) + '</td>'
        + (scopedApp ? '' : '<td>' + esc(o.app) + '</td>')
        + (showEnv ? '<td class="ca-obj-meta">' + esc(labels.get(o)) + '</td>' : '')
        + '<td class="ca-obj-meta ca-obj-time">' + esc(o.updatedAt) + '</td>'
        + '<td><div class="ca-actions">'
        + '<button type="button" class="ca-row-action" data-obj-edit="' + esc(o.id) + '" ' + editState + ' aria-label="编辑 · ' + esc(o.name) + '">'
        + '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 17l1-5L15 2a3 3 0 0 1 4 4L9 16zM4 21h16"/></svg></button>'
        + '<button type="button" class="ca-row-action" data-obj-delete="' + esc(o.id) + '" data-tooltip="删除" aria-label="删除 · ' + esc(o.name) + '">'
        + deleteIcon + '</button>'
        + '</div></td>'

        + '</tr>';
    }
    container.innerHTML = rows.map(renderObject).join('');

    $$('[data-obj-detail]', container).forEach(function (btn) {
      btn.addEventListener('click', function () {
        const obj = COSMIC_OBJECTS.find(x => x.id === btn.getAttribute('data-obj-detail'));
        if (obj) openObjectDetailModal(obj);
      });
    });

    updateObjSortArrows();
  }

  $$('#view-apps .ca-table th[data-sort]').forEach(function (th) {
    $('.ca-sort-label', th).addEventListener('click', function () {
      const key = th.getAttribute('data-sort');
      if (objSortKey !== key) {
        objSortKey = key;
        objSortDir = 'asc';
      } else if (objSortDir === 'asc') {
        objSortDir = 'desc';
      } else {
        objSortKey = '';
      }
      renderTable();
    });
  });

  function applyMainTab(tab) {
    rememberLayout('tab', tab);
    currentMainTab = tab;
    $$('.apps-segment-btn', viewApps).forEach(function (b) {
      b.classList.toggle('active', b.dataset.appsSeg === tab);
      b.setAttribute('aria-selected', String(b.dataset.appsSeg === tab));
    });
    panel.hidden = tab !== 'cosmic';
    grid.hidden = tab !== 'general';
    generalSwitch.hidden = grid.hidden;
    envBtn.parentElement.hidden = tab !== 'cosmic';
    if (tab !== 'cosmic') setEnvMenuOpen(false);
    cosmicSwitch.hidden = panel.hidden;
    searchInput.placeholder = grid.hidden ? '搜索表单/编码' : '搜索';
    searchInput.setAttribute('aria-label', grid.hidden ? '搜索表单/编码' : '搜索应用名称或说明');
    if (grid.hidden) {
      renderEnvSelector();
      renderTable();
    }
    else grid.dispatchEvent(new Event('lingee:apps-changed'));
  }

  $$('.apps-segment-btn', viewApps).forEach(function (btn) {
    btn.addEventListener('click', function () {
      applyMainTab(btn.getAttribute('data-apps-seg'));
    });
  });

  function setEnvMenuOpen(open) {
    const expanded = open && currentMainTab === 'cosmic';
    envMenu.hidden = !expanded;
    envBtn.setAttribute('aria-expanded', String(expanded));
  }

  if (envBtn && envMenu) {
    envBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      setEnvMenuOpen(envMenu.hidden);
    });
    document.addEventListener('click', function (e) {
      if (!envMenu.hidden && !e.target.closest('.ca-env-wrap')) setEnvMenuOpen(false);
    });
  }


  const alertFix = $('#caEnvAlertFix');
  if (alertFix) {
    alertFix.addEventListener('click', function () {
      showView('settings');
      toast('已跳转至环境配置进行授权修复');
    });
  }

  if (searchInput) {
    // 独立搜索表单，避免密码管理器把未聚焦的搜索框识别为账号。
    searchInput.form.addEventListener('submit', event => event.preventDefault());
    searchInput.addEventListener('focus', () => { searchInput.readOnly = false; });
    searchInput.addEventListener('blur', () => { searchInput.readOnly = true; });
    let query = '';
    searchInput.addEventListener('input', function () {
      if (searchInput.matches(':is(:autofill, :-webkit-autofill)')) {
        searchInput.value = query;
      } else {
        query = searchInput.value;
      }
    }, true);
    searchInput.addEventListener('input', function () {
      if (currentMainTab === 'cosmic') renderTable();
    });
  }

  function persistObject(object) {
    objectEnv(object);
    if (!saveAppChange('cosmic', object.id, object)) toast('本地保存失败，刷新后可能丢失本次修改', 'error');
  }

  let deliveredSeq = 0;
  document.addEventListener('lingee:cosmic-asset-delivered', function (event) {
    const detail = event.detail || {};
    const tpl = detail.template;
    if (!tpl) return;
    const activeEnv = getActiveEnv();
    const editContext = chatSessions.find(s => s.id === activeSessionId)?.cosmicFormEdit;
    const envName = editContext?.env || detail.env || activeEnv?.name;
    if (!envName) return toast('未找到交付环境', 'warning');
    if (editContext?.objectId && !COSMIC_OBJECTS.some(o => o.id === editContext.objectId)) {
      return toast('该对象已从本地移除，请重新关联后再交付', 'warning');
    }
    const isCustom = tpl.id === 'custom-bill';
    const existingIdx = COSMIC_OBJECTS.findIndex(function (o) {
      if (editContext?.objectId) return o.id === editContext.objectId;
      if (editContext) return o.env === envName && o.code === editContext.code;
      if (o.env !== envName) return false;
      return isCustom ? o.name === tpl.title : (o.code === tpl.code || o.name === tpl.title);
    });
    const headFields = (tpl.fields || []).slice(0, 6).map(f => f.label).join('、');
    const entryCols = (tpl.entryColumns || []).map(c => c.label).join('、');
    const summaryDoc = {
      id: 'd-gen-' + crypto.randomUUID(),
      title: tpl.title + '-架构设计-开发实现-v1.0.md',
      type: '架构设计',
      source: '本地会话',
      scope: 'local',
      updatedAt: '12-01 11:45', version: 'v1.0',
      canContinue: true,
      content: '# ' + tpl.title + '开发实现说明' + '\n\n## 1. 交付内容' + '\n- 所属应用：' + (detail.app || tpl.app) + '\n- 主表字段：' + headFields + '等（共 ' + (tpl.fields || []).length + ' 项）\n- ' + (tpl.entryTitle || '单据明细') + '：' + entryCols + '\n- 业务插件：' + tpl.pluginName + '（' + tpl.pluginDesc + '）' + '\n\n## 2. 质量校验' + '\n- DCS 静态扫描：0 阻断项\n- 插件注册与回读验证：通过\n- 冒烟用例：新增、修改、审核主流程通过' + '\n\n## 3. 后续建议' + '\n1. 在运行态完成新增、审核与金额计算验收\n2. 如需多级审批，按金额分级配置审批流\n3. 上下游单据联查按业务需要补充'
    };

    if (existingIdx > -1) {
      const hit = COSMIC_OBJECTS[existingIdx];
      hit.app = detail.app || hit.app;
      if (!editContext) hit.env = envName;
      hit.recent = true;
      hit.isDraft = false;
      hit.updatedAt = '刚刚';
      hit.updatedAtMs = Date.now();
      hit.evidence = { ...hit.evidence, config: true, smoke: true };
      hit.template = tpl;
      if (!hit.docs.some(d => d.title === summaryDoc.title)) {
        hit.docs.unshift(summaryDoc);
      }
      rememberObjectSession(hit, activeSessionId);
      persistObject(hit);
    } else {
      let code = tpl.code;
      if (isCustom) {
        do {
          code = 'kdtest_biz_' + String(++deliveredSeq).padStart(2, '0');
        } while (COSMIC_OBJECTS.some(o => o.env === envName && o.code === code));
      }
      const newObj = {
        id: 'obj-gen-' + crypto.randomUUID(),
        createdAt: Date.now(),
        name: tpl.title,
        code: code,
        kind: '单据',
        app: detail.app || tpl.app,
        env: envName,
        createdByMe: true,
        recent: true,
        updatedAt: '刚刚',
        updatedAtMs: Date.now(),
        tier: 'large',
        evidence: { config: true, smoke: true, uat: false, released: false },
        template: { ...tpl, code: code },
        docs: [summaryDoc]
      };
      COSMIC_OBJECTS.unshift(newObj);
      rememberObjectSession(newObj, activeSessionId);
      persistObject(newObj);
    }
    renderEnvSelector();
    renderTable();
    if (activeWorkItem) {
      const stages = (TIER_META[activeWorkItem.tier] || TIER_META.large).stages;
      activeWorkItem.stageIdx = Math.max(0, stages.length - 1);
      activeWorkItem.evidence = { ...activeWorkItem.evidence, config: true, smoke: true };
      renderWorkItemBar();
    }
  });

  document.addEventListener('lingee:cosmic-asset-accepted', function (event) {
    const detail = event.detail || {};
    const hit = COSMIC_OBJECTS.find(function (o) {
      if (detail.objId) return o.id === detail.objId;
      if (o.env !== (detail.env || activeWorkItem?.env || getActiveEnv()?.name)) return false;
      return detail.code ? o.code === detail.code : detail.title && o.name === detail.title;
    });
    if (hit) {
      hit.evidence = { ...hit.evidence, config: true, smoke: true, uat: true };
      hit.updatedAt = '刚刚';
      hit.updatedAtMs = Date.now();
      persistObject(hit);
      renderTable();
    }
    if (activeWorkItem) {
      const stages = (TIER_META[activeWorkItem.tier] || TIER_META.large).stages;
      activeWorkItem.stageIdx = stages.length;
      activeWorkItem.evidence = { ...activeWorkItem.evidence, config: true, smoke: true, uat: true };
      renderWorkItemBar();
    }
    toast('已确认验收「' + (detail.title || (hit && hit.name) || '当前单据') + '」');
  });

  function openImportCosmicModal() {
    if (selectedEnvId === unknownEnv) return toast('请先选择已关联的开发环境', 'warning');
    const activeEnv = resolveEnvList().find(e => e.id === selectedEnvId) || getActiveEnv();
    if (!activeEnv || activeEnv.pending) return toast('请先配置并授权开发环境', 'warning');
    const envName = activeEnv.name;
    const existingCodes = new Set(COSMIC_OBJECTS.filter(o => o.env === envName).map(o => o.code));
    const candidates = ENV_EXISTING_CATALOG.filter(item => item.env === envName);
    const selected = new Set();

    const overlay = document.createElement('div');
    overlay.className = 'ca-doc-overlay';
    overlay.innerHTML = ''
      + '<section class="ca-doc-modal ca-import-modal" role="dialog" aria-modal="true" aria-labelledby="caImportTitle">'
      + '<header class="ca-doc-head">'
      + '<div class="ca-doc-head-title"><h3 id="caImportTitle">引入已有苍穹对象</h3>'
      + '<p>从当前开发环境（' + esc(envName) + '）选择历史对象纳入开发资产，便于直接发起二次开发</p></div>'
      + '<button type="button" class="ca-doc-close" data-import-close aria-label="关闭">✕</button>'
      + '</header>'
      + '<div class="ca-import-body">'
      + '<div class="ca-import-search"><input type="search" id="caImportSearch" placeholder="搜索名称、编码或所属应用" autocomplete="off"></div>'
      + '<div class="ca-import-list" id="caImportList"></div>'
      + '</div>'
      + '<footer class="ca-doc-foot ca-import-foot">'
      + '<span class="ca-import-hint">列表默认仅展示 Lingee 创建、修改或已引入的对象</span>'
      + '<div class="ca-import-actions">'
      + '<button type="button" class="ca-act-btn" data-import-close>取消</button>'
      + '<button type="button" class="ca-act-btn is-primary" id="caImportConfirm" disabled>确认引入</button>'
      + '</div></footer></section>';

    const listEl = overlay.querySelector('#caImportList');
    const searchEl = overlay.querySelector('#caImportSearch');
    const confirmBtn = overlay.querySelector('#caImportConfirm');

    function updateConfirmBtn() {
      confirmBtn.disabled = selected.size === 0;
      confirmBtn.textContent = selected.size ? ('确认引入（' + selected.size + '）') : '确认引入';
    }

    function renderCandidates() {
      const q = (searchEl.value || '').trim().toLowerCase();
      const rows = candidates.filter(function (c) {
        if (!q) return true;
        return (c.name + ' ' + c.code + ' ' + c.app + ' ' + c.kind).toLowerCase().indexOf(q) > -1;
      });
      if (!rows.length) {
        listEl.innerHTML = '<div class="ca-empty">未找到匹配的已有对象</div>';
        return;
      }
      listEl.innerHTML = rows.map(function (c) {
        const imported = existingCodes.has(c.code);
        const checked = selected.has(c.code);
        return '<label class="ca-import-row' + (imported ? ' is-imported' : checked ? ' is-selected' : '') + '">'
          + '<input type="checkbox" data-import-code="' + esc(c.code) + '"' + (imported ? ' disabled checked' : checked ? ' checked' : '') + '>'
          + '<div class="ca-import-main">'
          + '<div class="ca-import-name"><strong>' + esc(c.name) + '</strong><span class="ca-tag ca-tag-gray">' + esc(c.kind) + '</span></div>'
          + '<div class="ca-import-sub"><code>' + esc(c.code) + '</code><span>·</span><span>' + esc(c.app) + '</span></div>'
          + '</div>'
          + (imported ? '<span class="ca-tag ca-tag-success">已引入</span>' : '')
          + '</label>';
      }).join('');
    }

    function close() {
      overlay.remove();
      document.removeEventListener('keydown', onEsc, true);
    }
    function onEsc(e) {
      if (e.key === 'Escape') { e.preventDefault(); close(); }
    }

    searchEl.addEventListener('input', renderCandidates);
    listEl.addEventListener('change', function (e) {
      const cb = e.target.closest('input[data-import-code]');
      if (!cb) return;
      const code = cb.getAttribute('data-import-code');
      if (cb.checked) selected.add(code);
      else selected.delete(code);
      updateConfirmBtn();
      renderCandidates();
    });

    confirmBtn.addEventListener('click', function () {
      let added = 0;
      candidates.forEach(function (c) {
        if (!selected.has(c.code) || existingCodes.has(c.code)) return;
        added++;
        COSMIC_OBJECTS.unshift({
          id: 'obj-imp-' + envName + '-' + c.code,
          createdAt: c.createdAt,
          name: c.name,
          code: c.code,
          kind: c.kind,
          app: c.app,
          env: envName,
          createdByMe: false,
          recent: true,
          updatedAt: '刚刚',
          updatedAtMs: Date.now(),
          tier: 'small',
          evidence: { config: true, smoke: true, uat: true, released: false },
          docs: [
            {
              id: 'd-imp-' + c.code,
              title: c.name + '-架构设计-环境基线-v1.0.md',
              type: '架构设计',
              source: '环境基线',
              scope: 'local',
              updatedAt: '12-01 14:10', version: 'v1.0',
              canContinue: true,
              content: '# ' + c.name + '（' + c.code + '）\n\n- 来源环境：' + envName + '\n- 所属应用：' + c.app + '\n- 说明：从开发环境引入的历史存量对象，可直接点「开发」发起字段调整、插件扩展或逻辑改造。'
            }
          ]
        });
      });
      COSMIC_OBJECTS.slice(0, added).forEach(persistObject);
      close();
      renderEnvSelector();
      applyMainTab('cosmic');
      renderTable();
      toast('已引入 ' + added + ' 个苍穹对象，可点击「开发」进行二次开发', 'success');
    });

    overlay.addEventListener('click', function (e) {
      if (e.target === overlay || e.target.closest('[data-import-close]')) close();
    });
    document.addEventListener('keydown', onEsc, true);
    renderCandidates();
    document.body.appendChild(overlay);
    searchEl.focus();
  }


  document.addEventListener('lingee:cosmic-flow-hide', function () {
    activeWorkItem = null;
    renderWorkItemBar();
  });

  document.addEventListener('lingee:cosmic-flow-start', function (event) {
    const stageEl = $('#chatCurrentStage');
    if (stageEl && !stageEl.hidden) return;
    const detail = event.detail || {};
    const tpl = detail.template;
    const activeEnv = getActiveEnv();
    const tier = detail.tier && TIER_META[detail.tier] ? detail.tier : 'large';
    activeWorkItem = {
      id: tpl ? tpl.code : 'cosmic-live',
      env: activeEnv ? activeEnv.name : 'scm-dev',
      tier: tier,
      stageIdx: typeof detail.stageIdx === 'number' ? detail.stageIdx : 1,
      skippedFirst: false,
      hasInterrupt: false,
      subObjects: null,
      evidence: { config: false, smoke: false, uat: false, released: false }
    };
    renderWorkItemBar();
  });

  document.addEventListener('lingee:envs-changed', function () {
    renderEnvSelector();
    renderTable();
  });

  function refreshObjects() {
    try {
      restoreObjects();
      renderEnvSelector();
      renderTable();
      return true;
    } catch {
      toast('无法读取本地开发资产，请重试', 'error');
      return false;
    }
  }
  $('.apps-refresh', viewApps).addEventListener('click', () => {
    const refreshed = grid.hidden ? refreshObjects()
      : grid.dispatchEvent(new Event('lingee:refresh-general', { cancelable:true }));
    if (refreshed) toast('已刷新', 'success');
  });
  try { restoreObjects(); } catch { toast('读取本地资产失败', 'error'); }
  if (layout.cosmic === 'cards') {
    viewButtons.find(button => button.dataset.caView === 'cards').click();
  }
  applyMainTab(layout.tab === 'general' ? 'general' : 'cosmic');
  viewApps.dataset.layoutReady = 'true';
  /* 环境设置初始化后重新读取可关联的开发环境。 */
  Promise.resolve().then(function () {
    renderEnvSelector();
    renderTable();
  });
}
