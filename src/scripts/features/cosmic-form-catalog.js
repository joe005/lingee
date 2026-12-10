import tokensCss from '../../styles/tokens.css?raw';
import { $, $$ } from '../core/dom.js';
import { toast } from '../core/toast.js';
import { switchPreviewTab } from './composer/preview.js';

/* 苍穹常见表单样例库与动态预览渲染器：
   覆盖 8 类高频企业单据 + 自定义单据名自动生成，供新会话、苍穹开发资产和运行态预览共用。 */

const FORM_STYLES = ''
  + '*{box-sizing:border-box;margin:0;padding:0}'
  + 'html,body{height:100%}'
  + 'html{background:#e2e7ef}'
  + 'body{font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Segoe UI","Microsoft YaHei",sans-serif;font-size:12px;color:#333;background:#e2e7ef;display:flex;flex-direction:column;overflow:hidden;-webkit-font-smoothing:antialiased;font-variant-numeric:tabular-nums;font-feature-settings:"tnum" 1}'
  + '.kd-toolbar{background:#fff;padding:10px 18px;border-bottom:1px solid #e5e5e5;display:flex;align-items:center;gap:10px;flex-wrap:nowrap;flex:none}'
  + '.kd-btn{min-width:60px;height:28px;padding:0 14px;border:none;border-radius:2px;background:#5582f3;color:#fff;font-size:12px;font-weight:400;line-height:1;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:0;white-space:nowrap;flex:none;transition:background .12s}'
  + '.kd-btn:hover{background:#375bca}'
  + '.kd-btn:active{background:#1f3ba1}'
  + '.kd-btn.split{padding:0}'
  + '.kd-btn.split .kd-btn-main{padding:0 12px;height:100%;display:inline-flex;align-items:center}'
  + '.kd-btn.split .kd-btn-drop{width:22px;height:100%;display:inline-flex;align-items:center;justify-content:center;border-left:1px solid rgba(255,255,255,.28)}'
  + '.kd-btn svg{width:10px;height:10px;opacity:.95}'
  + '.kd-overflow{position:relative;flex:none}'
  + '.kd-overflow[hidden]{display:none}'
  + '.kd-overflow-btn{width:28px;height:28px;padding:0;border:none;border-radius:2px;background:transparent;color:#333;cursor:pointer;display:inline-flex;align-items:center;justify-content:center}'
  + '.kd-overflow-btn:hover{background:#f2f8ff;color:#333}'
  + '.kd-overflow-btn svg{width:14px;height:14px}'
  + '.kd-overflow-menu{display:none;position:absolute;top:calc(100% + 4px);right:0;z-index:30;min-width:132px;padding:4px 0;background:#fff;border:1px solid #e5e5e5;border-radius:4px;box-shadow:0 6px 20px rgba(0,0,0,.12)}'
  + '.kd-overflow.open .kd-overflow-menu{display:block}'
  + '.kd-overflow-item{display:block;width:100%;height:28px;padding:0 14px;border:none;background:#fff;color:#333;font:inherit;font-size:12px;line-height:28px;text-align:left;white-space:nowrap;cursor:pointer}'
  + '.kd-overflow-item:hover{background:#f2f8ff;color:#0e5fd8}'
  + '.kd-canvas{flex:1;min-height:0;overflow:auto;padding:10px 12px 18px;display:flex;flex-direction:column;gap:10px}'
  + '.kd-sec{background:#fff;border-radius:2px;border:1px solid #e5e5e5;overflow:hidden;flex:none}'
  + '.kd-sec-hd{display:flex;align-items:center;justify-content:space-between;padding:10px 18px;cursor:pointer;user-select:none}'
  + '.kd-sec-title{display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:600;color:#212121}'
  + '.kd-sec-arrow{width:10px;height:10px;color:#333;transition:transform .15s}'
  + '.kd-sec.collapsed .kd-sec-arrow{transform:rotate(-90deg)}'
  + '.kd-sec.collapsed .kd-sec-bd{display:none}'
  + '.kd-sec-actions{display:inline-flex;align-items:center;gap:16px}'
  + '.kd-link-btn{border:none;background:none;color:#0e5fd8;font-size:12px;cursor:pointer;padding:2px 4px;border-radius:2px}'
  + '.kd-link-btn:hover{color:#3a87ec;background:#f2f8ff}'
  + '.kd-sec-bd{padding:4px 18px 18px}'
  + '.kd-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px 32px}'
  + '@media(max-width:760px){.kd-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}'
  + '@media(max-width:600px){.kd-grid{grid-template-columns:minmax(0,1fr)}}'
  + '.kd-field{display:flex;flex-direction:column;gap:3px;min-width:0}'
  + '.kd-field.wide{grid-column:1 / -1}'
  + '.kd-label{font-size:12px;color:#666;line-height:18px;display:flex;align-items:center;gap:2px}'
  + '.kd-req{color:#fb2323;font-weight:600}'
  + '.kd-input-wrap{display:flex;align-items:center;gap:6px;height:28px;border-bottom:1px solid #d9d9d9;transition:border-color .15s}'
  + '.kd-input-wrap:focus-within{border-bottom-color:#5582f3}'
  + '.kd-input-wrap.readonly{border-bottom-color:#ececec}'
  + '.kd-input{flex:1;min-width:0;border:none;outline:none;background:transparent;font:inherit;font-size:12px;color:#333;height:100%}'
  + '.kd-input::placeholder{color:#b2b2b2}'
  + '.kd-input[readonly]{color:#333;cursor:default}'
  + '.kd-val{font-size:12px;color:#333;line-height:28px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
  + '.kd-val.muted{color:#999}'
  + '.kd-val.money{font-weight:600;color:#212121}'
  + '.kd-ic{width:14px;height:14px;color:#666;flex:none}'
  + '.kd-entry-wrap{overflow-x:auto;border:1px solid #e5e5e5}'
  + '.kd-entry{width:100%;min-width:640px;border-collapse:collapse;font-size:12px}'
  + '.kd-entry th{background:#f4f4f4;color:#333;font-weight:500;text-align:left;padding:0 10px;height:32px;border-bottom:1px solid #d9d9d9;white-space:nowrap}'
  + '.kd-entry td{padding:0 10px;height:40px;color:#333;border-bottom:1px solid #e8e8e8;white-space:nowrap}'
  + '.kd-entry tbody tr:hover td{background:#f5f5f5}'
  + '.kd-entry tbody tr.selected td{background:#f2f8ff}'
  + '.kd-entry tfoot td{background:#f4f4f4;font-weight:600;border-top:1px solid #d9d9d9;border-bottom:none;height:34px}'
  + '.kd-entry .cb{width:36px;text-align:center}'
  + '.kd-entry .idx{width:36px;text-align:center;color:#666}'
  + '.kd-entry .r{text-align:right}'
  + '.kd-entry input[type=checkbox]{width:13px;height:13px;accent-color:#5582f3;vertical-align:middle;cursor:pointer}'
  + '.kd-entry .cell-input{width:100%;border:none;outline:none;background:transparent;font:inherit;color:inherit}'
  + '.kd-attach-bar{display:flex;align-items:center;gap:12px;margin-bottom:10px}'
  + '.kd-upload-btn{height:28px;padding:0 12px;border:1px solid #dcdfe6;border-radius:4px;background:#fff;color:#1f2329;font-size:12px;cursor:pointer;display:inline-flex;align-items:center;gap:6px}'
  + '.kd-upload-btn:hover{border-color:#276ff5;color:#276ff5}'
  + '.kd-upload-btn svg{width:13px;height:13px}'
  + '.kd-attach-hint{font-size:12px;color:#8f959e}'
  + '.kd-dropzone{border:1px dashed #dcdfe6;border-radius:4px;background:#fafbfc;height:72px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;color:#8f959e;font-size:12px;cursor:pointer;transition:border-color .15s,background .15s}'
  + '.kd-dropzone:hover{border-color:#276ff5;background:#f5f8ff;color:#276ff5}'
  + '.kd-dropzone-plus{font-size:18px;line-height:1;font-weight:300}';

const ICONS = {
  date: '<svg class="kd-ic" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3"><rect x="2.2" y="3" width="11.6" height="10.8" rx="1.5"/><path d="M5 1.8v2.4M11 1.8v2.4M2.2 6.2h11.6"/></svg>',
  search: '<svg class="kd-ic" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3"><circle cx="7" cy="7" r="4.5"/><path d="m10.5 10.5 3 3"/></svg>',
  select: '<svg class="kd-ic" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M4 6l4 4 4-4"/></svg>'
};

export const COSMIC_FORM_TEMPLATES = [
  {
    id: 'office-apply',
    keywords: ['办公用品', '领用', '文具', '行政领用', '消耗品'],
    title: '办公用品领用单',
    app: '行政办公管理',
    appCode: 'kdtest_oa_ext',
    code: 'kdtest_oa_office_apply',
    entryCode: 'kdtest_oa_office_entry',
    pluginName: 'OfficeApplyBillPlugin',
    pluginPath: 'app/kdtest_oa_ext/src/main/java/kdtest/oa/formplugin/OfficeApplyBillPlugin.java',
    pluginDesc: '提交前校验行政仓库可用库存，自动汇总领用金额，超部门月度预算时触发行政主管复核',
    sectionTitle: '领用信息',
    entryTitle: '领用明细',
    fields: [
      { key: 'applydate', label: '申请日期', type: '日期 (DateField)', required: true, value: '2026-12-09', icon: 'date' },
      { key: 'applydept', label: '领用部门', type: '基础资料 (Basedata)', required: true, value: '产品研发一部', icon: 'search' },
      { key: 'applicant', label: '领用人', type: '基础资料 (Basedata)', required: true, value: '林晓雯', icon: 'search' },
      { key: 'applytype', label: '领用类型', type: '下拉列表 (ComboField)', required: true, value: '日常领用', icon: 'select' },
      { key: 'costcenter', label: '成本中心', type: '基础资料 (Basedata)', required: true, value: 'CC-RD-01 研发中心', icon: 'search' },
      { key: 'expectdate', label: '期望领用日期', type: '日期 (DateField)', required: true, value: '2026-12-10', icon: 'date' },
      { key: 'purpose', label: '领用用途与说明', type: '文本 (TextField)', required: true, wide: true, value: '新入职 4 位研发同学工位配置及 Q4 评审会议资料打印耗材补充' },
      { key: 'billno', label: '单据编号', type: '单据编号 (BillNoField)', required: true, readonly: true, value: 'OA-LY-2026-0018' },
      { key: 'billstatus', label: '单据状态', type: '单据状态 (BillStatus)', required: true, readonly: true, value: '待审核' },
      { key: 'warehouse', label: '发放仓库', type: '基础资料 (Basedata)', readonly: true, value: '总部 A 栋行政物料仓' },
      { key: 'totalqty', label: '申请总数量', type: '数量 (QtyField)', readonly: true, value: '32' },
      { key: 'totalamount', label: '预计总金额', type: '金额 (AmountField)', readonly: true, money: true, value: '¥ 1,864.00' },
      { key: 'approver', label: '审批人', type: '用户 (UserField)', readonly: true, muted: true, value: '陈志明' }
    ],
    entryColumns: [
      { label: '物品编码', required: true },
      { label: '物品名称', required: true },
      { label: '规格型号' },
      { label: '单位' },
      { label: '申请数量', required: true, align: 'r' },
      { label: '参考单价', align: 'r' },
      { label: '金额', align: 'r' },
      { label: '当前库存', align: 'r' }
    ],
    entryRows: [
      ['OA-0101', 'A4 复印纸（70g）', '500张/包 · 8包/箱', '箱', '4', '148.00', '592.00', '28'],
      ['OA-0205', '无线静音键鼠套装', 'MK295 黑色', '套', '4', '189.00', '756.00', '15'],
      ['OA-0312', '中性笔（0.5mm 黑）', '12支/盒', '盒', '10', '18.00', '180.00', '96'],
      ['OA-0408', '白板笔与磁性板擦套装', '四色装', '套', '6', '26.00', '156.00', '42'],
      ['OA-0519', '双层文件夹（A4）', '蓝色 10个/包', '包', '8', '22.50', '180.00', '64']
    ],
    entryTotal: { colspan: 6, cells: [{ align: 'r', val: '32' }, { align: 'r', val: '' }, { align: 'r', val: '1,864.00' }, { align: 'r', val: '' }] },
    listCols: ['单据编号', '单据状态', '申请日期', '领用部门', '领用类型', '领用人', '预计金额'],
    listRows: [
      ['OA-LY-2026-0018', '待审核', '2026-12-09', '产品研发一部', '日常领用', '林晓雯', '1,864.00'],
      ['OA-LY-2026-0017', '已发放', '2026-12-07', '市场营销部', '活动专领', '周思涵', '3,420.00'],
      ['OA-LY-2026-0016', '已审核', '2026-12-05', '客户成功部', '日常领用', '吴宇航', '695.00'],
      ['OA-LY-2026-0015', '已发放', '2026-12-03', '人力资源部', '新员工入职', '赵佳宁', '2,180.00'],
      ['OA-LY-2026-0014', '暂存', '2026-12-02', '财务共享中心', '日常领用', '孙丽娜', '512.00']
    ],
    extraNotes: [
      '审批流默认走「部门主管 → 行政库管发放」，单笔超过 ¥2,000 自动增加行政总监复核',
      '提交时自动校验行政仓库存，库存不足行会高亮提示并阻止超领'
    ]
  },
  {
    id: 'leave-bill',
    keywords: ['请假', '销假', '休假', '年假', '病假', '调休', '假勤'],
    title: '请假申请单',
    app: '假勤管理',
    appCode: 'kdtest_hr_ext',
    code: 'kdtest_hr_leave_bill',
    entryCode: 'kdtest_hr_leave_entry',
    pluginName: 'LeaveBillQuotaPlugin',
    pluginPath: 'app/kdtest_hr_ext/src/main/java/kdtest/hr/formplugin/LeaveBillQuotaPlugin.java',
    pluginDesc: '自动剔除法定节假日折算请假天数，校验可用年假/调休余额，审批通过自动扣减台账额度',
    sectionTitle: '请假信息',
    entryTitle: '每日请假明细',
    fields: [
      { key: 'applicant', label: '申请人', type: '基础资料 (Basedata)', required: true, value: '周明远', icon: 'search' },
      { key: 'dept', label: '所属部门', type: '基础资料 (Basedata)', required: true, value: '供应链产品部', icon: 'search' },
      { key: 'leavetype', label: '假期类型', type: '下拉列表 (ComboField)', required: true, value: '年休假', icon: 'select' },
      { key: 'startdate', label: '开始时间', type: '日期时间 (DateTime)', required: true, value: '2026-12-14 上午', icon: 'date' },
      { key: 'enddate', label: '结束时间', type: '日期时间 (DateTime)', required: true, value: '2026-12-16 下午', icon: 'date' },
      { key: 'handover', label: '工作交接人', type: '基础资料 (Basedata)', required: true, value: '陈嘉豪', icon: 'search' },
      { key: 'reason', label: '请假事由', type: '文本 (TextField)', required: true, wide: true, value: '个人家庭事务安排，休年假 3 天；在途需求评审已交接给陈嘉豪跟进。' },
      { key: 'billno', label: '单据编号', type: '单据编号 (BillNoField)', required: true, readonly: true, value: 'HR-QJ-2026-0142' },
      { key: 'billstatus', label: '单据状态', type: '单据状态 (BillStatus)', required: true, readonly: true, value: '审批中' },
      { key: 'leavedays', label: '请假天数', type: '数值 (DecimalField)', readonly: true, money: true, value: '3.0 天' },
      { key: 'remainquota', label: '当前可用余额', type: '数值 (DecimalField)', readonly: true, value: '7.5 天' },
      { key: 'afterquota', label: '预计剩余余额', type: '数值 (DecimalField)', readonly: true, value: '4.5 天' },
      { key: 'approver', label: '直属审批人', type: '用户 (UserField)', readonly: true, muted: true, value: '许文博' }
    ],
    entryColumns: [
      { label: '请假日期', required: true },
      { label: '星期' },
      { label: '请假时段', required: true },
      { label: '折算天数', required: true, align: 'r' },
      { label: '扣减额度类型' },
      { label: '备注' }
    ],
    entryRows: [
      ['2026-12-14', '星期一', '全天（09:00-18:00）', '1.0', '2026 年休假', '正常工作日'],
      ['2026-12-15', '星期二', '全天（09:00-18:00）', '1.0', '2026 年休假', '正常工作日'],
      ['2026-12-16', '星期三', '全天（09:00-18:00）', '1.0', '2026 年休假', '正常工作日']
    ],
    entryTotal: { colspan: 5, cells: [{ align: 'r', val: '3.0 天' }, { align: 'l', val: '' }, { align: 'l', val: '' }] },
    listCols: ['单据编号', '单据状态', '申请日期', '申请人', '所属部门', '假期类型', '天数'],
    listRows: [
      ['HR-QJ-2026-0142', '审批中', '2026-12-09', '周明远', '供应链产品部', '年休假', '3.0'],
      ['HR-QJ-2026-0141', '已审核', '2026-12-08', '李思琪', '用户体验组', '调休假', '1.5'],
      ['HR-QJ-2026-0140', '已审核', '2026-12-06', '王俊杰', '平台架构部', '病假', '1.0'],
      ['HR-QJ-2026-0139', '已销假', '2026-12-03', '何雨桐', '客户成功部', '事假', '0.5']
    ],
    extraNotes: [
      '请假超过 3 天自动追加部门总监审批节点',
      '关联「销假单」审核通过后自动回补对应假期台账余额'
    ]
  },
  {
    id: 'expense-bill',
    keywords: ['报销', '差旅', '费用', '借款', '付款申请'],
    title: '费用报销单',
    app: '费用管理',
    appCode: 'fin_expense_ext',
    code: 'fin_expense_bill',
    entryCode: 'fin_expense_entry',
    pluginName: 'ExpenseBillAuditPlugin',
    pluginPath: 'app/fin_expense_ext/src/main/java/kdtest/fin/formplugin/ExpenseBillAuditPlugin.java',
    pluginDesc: '自动校验发票税额与差旅城市住宿标准，汇总含税与核定金额，超标明细自动标记预警',
    sectionTitle: '报销信息',
    entryTitle: '费用明细',
    fields: [
      { key: 'bizdate', label: '报销日期', type: '日期 (DateField)', required: true, value: '2026-12-08', icon: 'date' },
      { key: 'applier', label: '报销人', type: '基础资料 (Basedata)', required: true, value: '刘嘉诚', icon: 'search' },
      { key: 'costdept', label: '费用承担部门', type: '基础资料 (Basedata)', required: true, value: '华东交付中心', icon: 'search' },
      { key: 'project', label: '所属项目', type: '基础资料 (Basedata)', required: true, value: 'PRJ-2026-08 智慧工厂二期', icon: 'search' },
      { key: 'expensetype', label: '报销类型', type: '下拉列表 (ComboField)', required: true, value: '差旅费报销', icon: 'select' },
      { key: 'payaccount', label: '收款银行账号', type: '基础资料 (Basedata)', required: true, value: '招商银行 **** 8921', icon: 'search' },
      { key: 'reason', label: '报销事由', type: '文本 (TextField)', required: true, wide: true, value: '赴上海客户现场进行苍穹二期蓝图调研与方案汇报（12/03-12/06）' },
      { key: 'billno', label: '单据编号', type: '单据编号 (BillNoField)', required: true, readonly: true, value: 'FIN-BX-2026-0389' },
      { key: 'billstatus', label: '单据状态', type: '单据状态 (BillStatus)', required: true, readonly: true, value: '已审核' },
      { key: 'currency', label: '结算币别', type: '基础资料 (Basedata)', readonly: true, value: '人民币 CNY' },
      { key: 'totalamount', label: '报销总金额', type: '金额 (AmountField)', readonly: true, money: true, value: '¥ 4,826.50' },
      { key: 'approvedamt', label: '核定金额', type: '金额 (AmountField)', readonly: true, money: true, value: '¥ 4,826.50' },
      { key: 'auditor', label: '财务复核人', type: '用户 (UserField)', readonly: true, muted: true, value: '唐雪梅' }
    ],
    entryColumns: [
      { label: '费用项目', required: true },
      { label: '发生日期', required: true },
      { label: '发生城市' },
      { label: '发票类型' },
      { label: '未税金额', align: 'r' },
      { label: '税额', align: 'r' },
      { label: '报销金额', required: true, align: 'r' },
      { label: '合规校验' }
    ],
    entryRows: [
      ['往返机票', '2026-12-03', '深圳-上海', '航空电子行程单', '1,706.42', '153.58', '1,860.00', '符合标准'],
      ['酒店住宿费（3晚）', '2026-12-06', '上海市', '增值税专票 6%', '1,867.92', '112.08', '1,980.00', '符合标准'],
      ['市内交通费', '2026-12-05', '上海市', '电子普票', '386.50', '0.00', '386.50', '符合标准'],
      ['出差伙食补贴', '2026-12-06', '上海市', '定额补贴', '600.00', '0.00', '600.00', '符合标准']
    ],
    entryTotal: { colspan: 6, cells: [{ align: 'r', val: '4,560.84' }, { align: 'r', val: '265.66' }, { align: 'r', val: '4,826.50' }, { align: 'l', val: '全部合规' }] },
    listCols: ['单据编号', '单据状态', '报销日期', '报销人', '所属项目', '报销类型', '报销金额'],
    listRows: [
      ['FIN-BX-2026-0389', '已审核', '2026-12-08', '刘嘉诚', '智慧工厂二期', '差旅费报销', '4,826.50'],
      ['FIN-BX-2026-0388', '待支付', '2026-12-07', '杨子轩', '供应链升级', '业务招待费', '1,640.00'],
      ['FIN-BX-2026-0387', '审批中', '2026-12-05', '徐梦琪', '华南渠道峰会', '会议差旅费', '6,290.00'],
      ['FIN-BX-2026-0386', '已支付', '2026-12-02', '郑伟杰', '内部研发专项', '日常办公费', '920.00']
    ],
    extraNotes: [
      '列表与表单均已支持按「所属项目」筛选与维度归集',
      '一线城市住宿标准上限 ¥700/晚，超标时自动要求补充说明'
    ]
  },
  {
    id: 'eqp-repair',
    keywords: ['设备', '维修', '巡检', '报修', '故障', '维保'],
    title: '设备维修记录单',
    app: '设备巡检维修系统',
    appCode: 'kd_eqp_ext',
    code: 'kd_eqp_repair_bill',
    entryCode: 'kd_eqp_repair_entry',
    pluginName: 'EqpRepairBillPlugin',
    pluginPath: 'app/kd_eqp_ext/src/main/java/kdtest/eqp/formplugin/EqpRepairBillPlugin.java',
    pluginDesc: '自动计算停机时长与备件费用，维修验收通过后回写设备运行台账并归档维修履历',
    sectionTitle: '报修与故障信息',
    entryTitle: '备件领用与工时明细',
    fields: [
      { key: 'reportdate', label: '报修时间', type: '日期时间 (DateTime)', required: true, value: '2026-12-06 09:20', icon: 'date' },
      { key: 'eqpname', label: '设备名称', type: '基础资料 (Basedata)', required: true, value: 'CNC 五轴加工中心 #03', icon: 'search' },
      { key: 'workshop', label: '所属车间', type: '基础资料 (Basedata)', required: true, value: '精密制造二车间', icon: 'search' },
      { key: 'faultlevel', label: '故障等级', type: '下拉列表 (ComboField)', required: true, value: '紧急（停线）', icon: 'select' },
      { key: 'reporter', label: '报修人', type: '基础资料 (Basedata)', required: true, value: '马建国', icon: 'search' },
      { key: 'repairer', label: '维修负责人', type: '基础资料 (Basedata)', required: true, value: '黄志强', icon: 'search' },
      { key: 'faultdesc', label: '故障现象与处理措施', type: '文本 (TextField)', required: true, wide: true, value: '主轴冷却液压力报警导致停机；排查为压力传感器老化及过滤网堵塞，更换备件后试机 30 分钟运行正常。' },
      { key: 'billno', label: '维修单号', type: '单据编号 (BillNoField)', required: true, readonly: true, value: 'EQP-WX-2026-0056' },
      { key: 'billstatus', label: '单据状态', type: '单据状态 (BillStatus)', required: true, readonly: true, value: '已验收' },
      { key: 'eqpcode', label: '设备编码', type: '文本 (TextField)', readonly: true, value: 'EQP-CNC-003' },
      { key: 'downtime', label: '停机时长', type: '数值 (DecimalField)', readonly: true, value: '2.5 小时' },
      { key: 'totalcost', label: '维修总费用', type: '金额 (AmountField)', readonly: true, money: true, value: '¥ 1,540.00' },
      { key: 'verifier', label: '车间验收人', type: '用户 (UserField)', readonly: true, muted: true, value: '宋志远' }
    ],
    entryColumns: [
      { label: '备件编码', required: true },
      { label: '备件名称', required: true },
      { label: '规格型号' },
      { label: '单位' },
      { label: '耗用数量', required: true, align: 'r' },
      { label: '单价', align: 'r' },
      { label: '费用小计', align: 'r' },
      { label: '更换部位' }
    ],
    entryRows: [
      ['SP-2081', '高精度压力传感器', 'PT-24V/10Bar', '只', '1', '980.00', '980.00', '主轴冷却回路'],
      ['SP-1044', '高压不锈钢滤芯', 'DN25-80目', '套', '2', '130.00', '260.00', '水箱回流口'],
      ['SVC-001', '紧急维修工时费', '工程师二级', '小时', '2.5', '120.00', '300.00', '现场抢修']
    ],
    entryTotal: { colspan: 6, cells: [{ align: 'r', val: '5.5' }, { align: 'r', val: '' }, { align: 'r', val: '1,540.00' }, { align: 'l', val: '' }] },
    listCols: ['维修单号', '单据状态', '报修日期', '设备名称', '故障等级', '维修负责人', '维修费用'],
    listRows: [
      ['EQP-WX-2026-0056', '已验收', '2026-12-06', 'CNC 五轴加工中心 #03', '紧急（停线）', '黄志强', '1,540.00'],
      ['EQP-WX-2026-0055', '维修中', '2026-12-05', '自动激光打标机 #01', '一般', '刘德华', '420.00'],
      ['EQP-WX-2026-0054', '已验收', '2026-12-03', '注塑成型机 #08', '重要', '黄志强', '2,860.00']
    ],
    extraNotes: [
      '已开放设备维修记录只读 MCP 服务，支持巡检助手实时查询历史故障',
      '单据验收通过后自动把设备状态从「维修中」恢复为「运行中」'
    ]
  },
  {
    id: 'mkt-stock',
    keywords: ['营销', '库存', '台账', '出库', '入库', '核销', '仓库'],
    title: '营销库存台账单',
    app: '营销库存应用',
    appCode: 'kdtest_mkt_ext',
    code: 'kdtest_mkt_stock_bill',
    entryCode: 'kdtest_mkt_stock_entry',
    pluginName: 'MktStockLedgerPlugin',
    pluginPath: 'app/kdtest_mkt_ext/src/main/java/kdtest/mkt/formplugin/MktStockLedgerPlugin.java',
    pluginDesc: '自动计算剩余数量（上市量 - 已销数量），校验同部门同日期唯一已审核台账记录',
    sectionTitle: '台账基本信息',
    entryTitle: '区域商品余量明细',
    fields: [
      { key: 'bizdate', label: '台账日期', type: '日期 (DateField)', required: true, value: '2026-12-09', icon: 'date' },
      { key: 'servicedept', label: '服务部门', type: '基础资料 (Basedata)', required: true, value: '华南直营营销部', icon: 'search' },
      { key: 'region', label: '所属大区', type: '下拉列表 (ComboField)', required: true, value: '华南大区', icon: 'select' },
      { key: 'owner', label: '台账负责人', type: '基础资料 (Basedata)', required: true, value: '陈婉清', icon: 'search' },
      { key: 'warehouse', label: '营销前置仓', type: '基础资料 (Basedata)', required: true, value: '广州白云配送仓', icon: 'search' },
      { key: 'period', label: '活动期次', type: '下拉列表 (ComboField)', required: true, value: '2026 双十二大促', icon: 'select' },
      { key: 'remark', label: '台账备注', type: '文本 (TextField)', wide: true, value: '每日 18:00 前完成当日上市量与核销量核对，低安全库存商品自动触发补货提醒。' },
      { key: 'billno', label: '单据编号', type: '单据编号 (BillNoField)', required: true, readonly: true, value: 'MKT-KC-2026-0092' },
      { key: 'billstatus', label: '单据状态', type: '单据状态 (BillStatus)', required: true, readonly: true, value: '暂存' },
      { key: 'totallisted', label: '总上市量', type: '数量 (QtyField)', readonly: true, value: '2,400' },
      { key: 'totalsold', label: '总已销数量', type: '数量 (QtyField)', readonly: true, value: '1,685' },
      { key: 'totalremain', label: '总剩余数量', type: '数量 (QtyField)', readonly: true, money: true, value: '715' },
      { key: 'auditor', label: '审核人', type: '用户 (UserField)', readonly: true, muted: true, value: '待审核' }
    ],
    entryColumns: [
      { label: '商品编码', required: true },
      { label: '商品名称', required: true },
      { label: '规格' },
      { label: '单位' },
      { label: '上市量', required: true, align: 'r' },
      { label: '已销数量', required: true, align: 'r' },
      { label: '剩余数量（只读）', align: 'r' },
      { label: '安全库存', align: 'r' }
    ],
    entryRows: [
      ['SKU-8801', '限量礼盒装 A 款', '600g/盒', '盒', '1,000', '740', '260', '200'],
      ['SKU-8802', '冬季联名保温杯', '450ml 雾霾蓝', '个', '800', '625', '175', '150'],
      ['SKU-8805', '定制周边帆布袋', '加厚款', '个', '600', '320', '280', '100']
    ],
    entryTotal: { colspan: 6, cells: [{ align: 'r', val: '2,400' }, { align: 'r', val: '1,685' }, { align: 'r', val: '715' }, { align: 'r', val: '450' }] },
    listCols: ['单据编号', '单据状态', '台账日期', '服务部门', '所属大区', '负责人', '总剩余量'],
    listRows: [
      ['MKT-KC-2026-0092', '暂存', '2026-12-09', '华南直营营销部', '华南大区', '陈婉清', '715'],
      ['MKT-KC-2026-0091', '已审核', '2026-12-08', '华东直营营销部', '华东大区', '沈佳宜', '1,120'],
      ['MKT-KC-2026-0090', '已审核', '2026-12-07', '华北渠道运营部', '华北大区', '高明轩', '845']
    ],
    extraNotes: [
      '剩余数量字段设为只读，由上市量与已销数量实时联动重算',
      '同一服务部门同一日期仅允许存在一条已审核台账单'
    ]
  },
  {
    id: 'crm-contract',
    keywords: ['合同', '签约', '收款', '客户', '销售合同', '商机'],
    title: '客户合同审批单',
    app: '合同收款应用',
    appCode: 'kdtest_crm_ext',
    code: 'kdtest_crm_contract_bill',
    entryCode: 'kdtest_crm_milestone_entry',
    pluginName: 'ContractMilestonePlugin',
    pluginPath: 'app/kdtest_crm_ext/src/main/java/kdtest/crm/formplugin/ContractMilestonePlugin.java',
    pluginDesc: '校验收款里程碑比例之和等于 100%，审批通过后自动生成应收计划与回款预警',
    sectionTitle: '合同基本信息',
    entryTitle: '收款里程碑计划',
    fields: [
      { key: 'signdate', label: '签约日期', type: '日期 (DateField)', required: true, value: '2026-12-09', icon: 'date' },
      { key: 'customer', label: '签约客户', type: '基础资料 (Basedata)', required: true, value: '星辰智能制造有限公司', icon: 'search' },
      { key: 'salesdept', label: '销售部门', type: '基础资料 (Basedata)', required: true, value: '华南大客户部', icon: 'search' },
      { key: 'salesman', label: '销售负责人', type: '基础资料 (Basedata)', required: true, value: '陆景深', icon: 'search' },
      { key: 'contracttype', label: '合同类型', type: '下拉列表 (ComboField)', required: true, value: '软件实施与年度订阅', icon: 'select' },
      { key: 'validrange', label: '合同有效期', type: '文本 (TextField)', required: true, value: '2026-12-15 至 2027-12-14' },
      { key: 'summary', label: '标的与核心条款摘要', type: '文本 (TextField)', required: true, wide: true, value: '提供苍穹 ERP 定制开发与年度云订阅服务，分三期按里程碑验收付款，质保期 12 个月。' },
      { key: 'billno', label: '合同编号', type: '单据编号 (BillNoField)', required: true, readonly: true, value: 'CRM-HT-2026-0215' },
      { key: 'billstatus', label: '单据状态', type: '单据状态 (BillStatus)', required: true, readonly: true, value: '法务审批中' },
      { key: 'currency', label: '币别', type: '基础资料 (Basedata)', readonly: true, value: '人民币 CNY' },
      { key: 'totalamount', label: '合同总金额', type: '金额 (AmountField)', readonly: true, money: true, value: '¥ 680,000.00' },
      { key: 'receivedamt', label: '累计已收款', type: '金额 (AmountField)', readonly: true, value: '¥ 0.00' },
      { key: 'legalreviewer', label: '法务审核人', type: '用户 (UserField)', readonly: true, muted: true, value: '方正律师' }
    ],
    entryColumns: [
      { label: '收款期次', required: true },
      { label: '款项名称', required: true },
      { label: '约定比例(%)', required: true, align: 'r' },
      { label: '应收金额', align: 'r' },
      { label: '预计收款日', required: true },
      { label: '收款触发条件' }
    ],
    entryRows: [
      ['第 1 期', '合同预付款', '30%', '204,000.00', '2026-12-20', '合同双章生效后 5 个工作日内'],
      ['第 2 期', '系统上线验收款', '50%', '340,000.00', '2027-04-30', '签署 UAT 验收报告后 10 个工作日内'],
      ['第 3 期', '质保尾款', '20%', '136,000.00', '2027-12-14', '稳定运行满 12 个月无遗留缺陷']
    ],
    entryTotal: { colspan: 4, cells: [{ align: 'r', val: '100%' }, { align: 'r', val: '680,000.00' }, { align: 'l', val: '' }, { align: 'l', val: '' }] },
    listCols: ['合同编号', '单据状态', '签约日期', '签约客户', '合同类型', '负责人', '合同金额'],
    listRows: [
      ['CRM-HT-2026-0215', '法务审批中', '2026-12-09', '星辰智能制造有限公司', '软件实施与订阅', '陆景深', '680,000.00'],
      ['CRM-HT-2026-0214', '已生效', '2026-12-04', '远景新能源科技', '年度运维服务', '顾明川', '240,000.00'],
      ['CRM-HT-2026-0213', '已生效', '2026-11-29', '蓝海生物医药集团', '二期增购协议', '陆景深', '520,000.00']
    ],
    extraNotes: [
      '保存与提交时自动校验各期比例汇总必须等于 100%',
      '审批通过后自动下推生成 3 期应收账款计划'
    ]
  },
  {
    id: 'it-ticket',
    keywords: ['工单', 'IT', '运维', '权限申请', '帮助台', '报障', '服务台'],
    title: 'IT 服务工单',
    app: '帮助台工单系统',
    appCode: 'kdtest_it_ext',
    code: 'kdtest_it_ticket_bill',
    entryCode: 'kdtest_it_ticket_log',
    pluginName: 'TicketSlaPlugin',
    pluginPath: 'app/kdtest_it_ext/src/main/java/kdtest/it/formplugin/TicketSlaPlugin.java',
    pluginDesc: '按服务分类与优先级自动分派支持组，实时计算 SLA 截止时间并在即将超时前提醒处理人',
    sectionTitle: '工单信息',
    entryTitle: '处理流转记录',
    fields: [
      { key: 'submitdate', label: '提交时间', type: '日期时间 (DateTime)', required: true, value: '2026-12-09 10:15', icon: 'date' },
      { key: 'requester', label: '提单人', type: '基础资料 (Basedata)', required: true, value: '何思远', icon: 'search' },
      { key: 'dept', label: '所属部门', type: '基础资料 (Basedata)', required: true, value: '财务核算部', icon: 'search' },
      { key: 'category', label: '服务分类', type: '下拉列表 (ComboField)', required: true, value: 'ERP 权限与账号', icon: 'select' },
      { key: 'priority', label: '优先级', type: '下拉列表 (ComboField)', required: true, value: 'P2 · 高优（4h 响应）', icon: 'select' },
      { key: 'assignee', label: '当前处理人', type: '基础资料 (Basedata)', required: true, value: 'IT 运维组 · 宋超', icon: 'search' },
      { key: 'detail', label: '问题 / 需求详细描述', type: '文本 (TextField)', required: true, wide: true, value: '需要开通 scm-uat 测试环境的费用报销单审批查询权限，用于月底对账演练。' },
      { key: 'billno', label: '工单编号', type: '单据编号 (BillNoField)', required: true, readonly: true, value: 'IT-GD-2026-0611' },
      { key: 'billstatus', label: '工单状态', type: '单据状态 (BillStatus)', required: true, readonly: true, value: '处理中' },
      { key: 'sladeadline', label: 'SLA 截止时间', type: '日期时间 (DateTime)', readonly: true, value: '2026-12-09 14:15' },
      { key: 'slastatus', label: 'SLA 状态', type: '文本 (TextField)', readonly: true, value: '正常（剩余 2.5h）' },
      { key: 'channel', label: '来源渠道', type: '下拉列表 (ComboField)', readonly: true, value: '云之家工作台' },
      { key: 'satisfaction', label: '满意度评价', type: '文本 (TextField)', readonly: true, muted: true, value: '待关单评价' }
    ],
    entryColumns: [
      { label: '处理节点', required: true },
      { label: '处理人', required: true },
      { label: '处理时间' },
      { label: '动作' },
      { label: '耗时(分)', align: 'r' },
      { label: '处理说明' }
    ],
    entryRows: [
      ['自动分派', '工单路由引擎', '2026-12-09 10:15', '分派支持组', '1', '按「ERP 权限」分类自动指派给 IT 运维组'],
      ['主管确认', '财务部 · 王敏', '2026-12-09 10:28', '同意授权', '13', '确认业务需要，同意开通只读查询角色'],
      ['权限配置', '宋超', '2026-12-09 10:42', '处理中', '14', '正在配置 scm-uat 环境角色权限并复核']
    ],
    entryTotal: { colspan: 6, cells: [{ align: 'r', val: '28 分钟' }, { align: 'l', val: '' }] },
    listCols: ['工单编号', '工单状态', '提交时间', '提单人', '服务分类', '当前处理人', '优先级'],
    listRows: [
      ['IT-GD-2026-0611', '处理中', '2026-12-09', '何思远', 'ERP 权限与账号', '宋超', 'P2'],
      ['IT-GD-2026-0610', '已解决', '2026-12-08', '程琳', 'VPN 与网络接入', '张涛', 'P1'],
      ['IT-GD-2026-0609', '已关闭', '2026-12-07', '吴磊', '办公电脑故障', '李辉', 'P3']
    ],
    extraNotes: [
      'P1/P2 工单超时前 30 分钟自动通过 IM 消息催办处理人',
      '关单后自动推送满意度评分卡片'
    ]
  },
  {
    id: 'purchase-order',
    keywords: ['采购订单', '采购', '供应商', '订货'],
    title: '采购订单',
    app: '采购管理',
    appCode: 'kdtest_scm_po_ext',
    code: 'kdtest_scm_purorder',
    entryCode: 'kdtest_po_entry',
    pluginName: 'PurOrderBillPlugin',
    pluginPath: 'app/kdtest_scm_po_ext/src/main/java/kdtest/scm/formplugin/PurOrderBillPlugin.java',
    pluginDesc: '数量或单价变化时重算含税金额、税额与表头总金额；供应商变化时带出付款条件和币别',
    sectionTitle: '申请信息',
    entryTitle: '采购明细',
    fields: [
      { key: 'orderdate', label: '订单日期', type: '日期 (DateField)', required: true, value: '2026-07-28', icon: 'date' },
      { key: 'supplier', label: '供应商', type: '基础资料 (Basedata)', required: true, value: '深圳恒达科技有限公司', icon: 'search' },
      { key: 'org', label: '采购组织', type: '基础资料 (Basedata)', required: true, value: '采购一部', icon: 'select' },
      { key: 'delivery_date', label: '交货日期', type: '日期 (DateField)', required: true, value: '2026-08-15', icon: 'date' },
      { key: 'buyer', label: '采购员', type: '基础资料 (Basedata)', required: true, value: '张伟', icon: 'search' },
      { key: 'payterm', label: '付款条件', type: '下拉列表 (ComboField)', required: true, value: '30 天账期 · 银行转账', icon: 'select' },
      { key: 'address', label: '交货地址与备注', type: '文本 (TextField)', required: true, wide: true, value: '广东省深圳市南山区科技园南区 A 栋 3 层收货口（加急订单，到货前一天联系收货人）' },
      { key: 'billno', label: '单据编号', type: '单据编号 (BillNoField)', required: true, readonly: true, value: 'PO-2026-0001' },
      { key: 'billstatus', label: '单据状态', type: '单据状态 (BillStatus)', required: true, readonly: true, value: '已审核' },
      { key: 'creator', label: '创建人', type: '用户 (UserField)', readonly: true, value: '张伟' },
      { key: 'currency', label: '币别 / 税率', type: '基础资料 (Basedata)', readonly: true, value: '人民币 CNY · 13%' },
      { key: 'amount', label: '含税总金额', type: '金额 (AmountField)', readonly: true, money: true, value: '¥ 145,205.00' },
      { key: 'auditor', label: '审核人', type: '用户 (UserField)', readonly: true, muted: true, value: '李敏' }
    ],
    entryColumns: [
      { label: '物料编码', required: true },
      { label: '物料名称', required: true },
      { label: '规格型号' },
      { label: '单位' },
      { label: '数量', required: true, align: 'r' },
      { label: '单价', required: true, align: 'r' },
      { label: '含税金额', align: 'r' },
      { label: '交货日期' }
    ],
    entryRows: [
      ['MAT-001', '工业传感器 XC-200', 'XC-200/24V', '个', '50', '860.00', '48,590.00', '2026-08-15'],
      ['MAT-002', 'PLC 控制器', 'PLC-3000', '台', '10', '3,200.00', '36,160.00', '2026-08-15'],
      ['MAT-003', '信号转换模块', 'SCM-100', '个', '30', '450.00', '15,255.00', '2026-08-12'],
      ['MAT-007', '温度传感器', 'TS-100', '个', '40', '620.00', '28,024.00', '2026-08-15']
    ],
    entryTotal: { colspan: 6, cells: [{ align: 'r', val: '130' }, { align: 'r', val: '' }, { align: 'r', val: '145,205.00' }, { align: 'l', val: '' }] },
    listCols: ['单据编号', '单据状态', '订单日期', '供应商', '采购组织', '采购员', '总金额'],
    listRows: [
      ['PO-2026-0001', '已审核', '2026-07-28', '深圳恒达科技有限公司', '采购一部', '张伟', '145,205.00'],
      ['PO-2026-0002', '已审核', '2026-07-25', '上海博远电子有限公司', '采购二部', '李敏', '89,350.00'],
      ['PO-2026-0003', '已审核', '2026-07-22', '广州华信科技有限公司', '采购一部', '张伟', '216,800.00'],
      ['PO-2026-0004', '待审核', '2026-07-20', '北京天元科技有限公司', '采购三部', '王强', '56,320.00'],
      ['PO-2026-0005', '暂存', '2026-07-15', '成都鼎盛科技有限公司', '采购二部', '李敏', '178,430.00']
    ],
    extraNotes: [
      '审批流沿用平台默认的单据审核，未单独配置多级审批',
      '汇率默认取「基础汇率」，币别为人民币时固定为 1.0000'
    ]
  }
];

function esc(v) {
  return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
  });
}

function extractCustomFormTitle(prompt) {
  const raw = String(prompt || '').trim();
  /* 局部字段/属性修改指令不能被当作新建单据名称 */
  if (/(字段|表头|表体|分录|列宽|按钮|必填|只读|隐藏|校验|报错|bug|缺陷|微调)/i.test(raw)
    && !/(?:新建|开发|创建|做一个|做个)(?:一个|一张|一份)?[^\s，。]{2,12}(?:单|表|台账|记录|工单|合同|申请)/.test(raw)) {
    return '';
  }
  const clean = raw
    .replace(/^(?:帮我|请帮我|请|需要|想要|我想)?(?:开发|新建|创建|设计|做一个|做个|生成|搭建|实现|新增)(?:一个|一张|一份|一套)?/i, '')
    .replace(/[，。！？,.!?].*$/, '')
    .trim();
  if (!clean || clean.length < 2) return '';
  return clean.slice(0, 20);
}

export function buildDynamicTemplate(title, appName) {
  const safeTitle = title || '业务申请单';
  return {
    id: 'custom-bill',
    keywords: [],
    title: safeTitle,
    app: appName || '自定义业务应用',
    appCode: 'kdtest_biz_ext',
    code: 'kdtest_custom_bill',
    entryCode: 'kdtest_custom_entry',
    pluginName: 'CustomBizBillPlugin',
    pluginPath: 'app/kdtest_biz_ext/src/main/java/kdtest/biz/formplugin/CustomBizBillPlugin.java',
    pluginDesc: '自动校验必填项与明细行合计金额，支持提交审批与审核状态联动',
    sectionTitle: '基本信息',
    entryTitle: safeTitle + '明细',
    fields: [
      { key: 'bizdate', label: '申请日期', type: '日期 (DateField)', required: true, value: '2026-12-09', icon: 'date' },
      { key: 'dept', label: '申请部门', type: '基础资料 (Basedata)', required: true, value: '业务运营部', icon: 'search' },
      { key: 'applicant', label: '申请人', type: '基础资料 (Basedata)', required: true, value: '张明', icon: 'search' },
      { key: 'biztype', label: '业务类型', type: '下拉列表 (ComboField)', required: true, value: '标准流程', icon: 'select' },
      { key: 'expectdate', label: '期望完成日', type: '日期 (DateField)', required: true, value: '2026-12-15', icon: 'date' },
      { key: 'owner', label: '处理负责人', type: '基础资料 (Basedata)', value: '李婷', icon: 'search' },
      { key: 'remark', label: '申请说明与备注', type: '文本 (TextField)', required: true, wide: true, value: '围绕「' + safeTitle + '」业务场景提交的线上标准单据申请。' },
      { key: 'billno', label: '单据编号', type: '单据编号 (BillNoField)', required: true, readonly: true, value: 'BIZ-2026-0001' },
      { key: 'billstatus', label: '单据状态', type: '单据状态 (BillStatus)', required: true, readonly: true, value: '暂存' },
      { key: 'totalqty', label: '合计数量', type: '数量 (QtyField)', readonly: true, value: '12' },
      { key: 'totalamount', label: '合计金额', type: '金额 (AmountField)', readonly: true, money: true, value: '¥ 8,600.00' },
      { key: 'approver', label: '审批人', type: '用户 (UserField)', readonly: true, muted: true, value: '王总监' }
    ],
    entryColumns: [
      { label: '事项编码', required: true },
      { label: '事项 / 物品名称', required: true },
      { label: '规格说明' },
      { label: '单位' },
      { label: '数量', required: true, align: 'r' },
      { label: '单价', align: 'r' },
      { label: '小计金额', align: 'r' }
    ],
    entryRows: [
      ['ITEM-001', safeTitle + '标准项 A', '标准配置', '项', '5', '960.00', '4,800.00'],
      ['ITEM-002', safeTitle + '标准项 B', '增强配置', '项', '7', '542.86', '3,800.00']
    ],
    entryTotal: { colspan: 6, cells: [{ align: 'r', val: '12' }, { align: 'r', val: '' }, { align: 'r', val: '8,600.00' }] },
    listCols: ['单据编号', '单据状态', '申请日期', '申请部门', '业务类型', '申请人', '合计金额'],
    listRows: [
      ['BIZ-2026-0001', '暂存', '2026-12-09', '业务运营部', '标准流程', '张明', '8,600.00'],
      ['BIZ-2026-0002', '已审核', '2026-12-07', '华南业务部', '加急流程', '陈晨', '12,400.00'],
      ['BIZ-2026-0003', '审批中', '2026-12-05', '综合管理部', '标准流程', '赵强', '3,250.00']
    ],
    extraNotes: [
      '已按标准单据规范生成主表与明细分录，并启用默认审批状态流转',
      '可在右侧预览区点选任意控件直接调整设计器属性，或进入苍穹设计器拖拽布局'
    ]
  };
}

/* 识别输入是否为苍穹开发写任务（过滤纯问答咨询），并自动匹配快速修改 / 标准开发 / 完整研发 */
export function classifyCosmicDevPrompt(prompt, isCosmicMode) {
  const raw = String(prompt || '').trim();
  if (!raw) return { isDev: !!isCosmicMode, tier: 'large' };
  const hasWriteIntent = /(开发|新建|创建|新增|增加|添加|修改|改一下|改个|调整|扩展|修复|修一下|搭建|生成|做一个|做个|实现|设计一个|加一个|加个|补一个|重构|删掉|隐藏|设为必填|只读|bug|缺陷)/i.test(raw);
  const isPureQuestion = /(怎么|如何|什么|为什么|请问|帮我查|查询|查看|介绍|解释|有哪些|区别|原理|\?|？$)/.test(raw) && !hasWriteIntent;
  if (isPureQuestion) {
    return { isDev: false, tier: 'small', isQuestion: true };
  }
  const hasCosmicDomain = /(苍穹|单据|表单|字段|分录|插件|领用单|请假|销假|报销|采购|维修|台账|合同|工单|审批|基础资料)/.test(raw);
  if (!isCosmicMode && !hasWriteIntent && !hasCosmicDomain) {
    return { isDev: false, tier: 'small', isQuestion: true };
  }
  if (/(多表单|多对象|业务包|整套|全套|销假|上下游|多个单据|跨对象)/.test(raw)) {
    return { isDev: true, tier: 'xlarge' };
  }
  if (/(加字段|新增字段|加个字段|加一个字段|微调|修改字段|改字段|缺陷|bug|报错|隐藏|必填|只读|列表显示|列表新增|调整列宽)/i.test(raw)) {
    return { isDev: true, tier: 'small' };
  }
  return { isDev: true, tier: 'large' };
}

export function resolveCosmicFormTemplate(inputTextOrCode, fallbackApp) {
  const raw = String(inputTextOrCode || '').trim();
  if (!raw) return COSMIC_FORM_TEMPLATES[COSMIC_FORM_TEMPLATES.length - 1];
  const lower = raw.toLowerCase();

  for (let i = 0; i < COSMIC_FORM_TEMPLATES.length; i++) {
    const t = COSMIC_FORM_TEMPLATES[i];
    if (t.id === lower || t.code.toLowerCase() === lower || t.title === raw) return t;
  }
  for (let i = 0; i < COSMIC_FORM_TEMPLATES.length; i++) {
    const t = COSMIC_FORM_TEMPLATES[i];
    if (t.keywords.some(k => raw.indexOf(k) > -1)) return t;
  }
  const customTitle = extractCustomFormTitle(raw);
  if (customTitle && customTitle !== '采购订单' && customTitle.indexOf('待生成') === -1) {
    return buildDynamicTemplate(customTitle, fallbackApp);
  }
  return COSMIC_FORM_TEMPLATES[COSMIC_FORM_TEMPLATES.length - 1];
}

export function renderCosmicFormHtml(tpl) {
  const t = tpl || COSMIC_FORM_TEMPLATES[COSMIC_FORM_TEMPLATES.length - 1];
  const fieldsHtml = t.fields.map(function (f) {
    const cls = 'kd-field' + (f.wide ? ' wide' : '');
    const reqHtml = f.required ? '<span class="kd-req">*</span>' : '';
    const attrs = ' data-field-key="' + esc(f.key) + '"'
      + ' data-field-label="' + esc(f.label) + '"'
      + ' data-field-type="' + esc(f.type || '文本 (TextField)') + '"'
      + ' data-required="' + (f.required ? '1' : '0') + '"'
      + ' data-readonly="' + (f.readonly ? '1' : '0') + '"'
      + ' data-wide="' + (f.wide ? '1' : '0') + '"';
    let bodyHtml;
    if (f.readonly) {
      const valCls = 'kd-val' + (f.money ? ' money' : '') + (f.muted ? ' muted' : '');
      bodyHtml = '<div class="kd-input-wrap readonly"><span class="' + valCls + '">' + esc(f.value) + '</span></div>';
    } else {
      const ic = f.icon && ICONS[f.icon] ? ICONS[f.icon] : '';
      bodyHtml = '<div class="kd-input-wrap"><input class="kd-input" value="' + esc(f.value) + '">' + ic + '</div>';
    }
    return '<div class="' + cls + '"' + attrs + '><span class="kd-label">' + esc(f.label) + reqHtml + '</span>' + bodyHtml + '</div>';
  }).join('');

  const thHtml = '<th class="cb"><input type="checkbox" id="kdCheckAll"></th><th class="idx">#</th>'
    + t.entryColumns.map(function (c) {
      return '<th' + (c.align === 'r' ? ' class="r"' : '') + '>' + (c.required ? '<span class="kd-req">*</span>' : '') + esc(c.label) + '</th>';
    }).join('');

  const rowsHtml = t.entryRows.map(function (row, idx) {
    const tds = row.map(function (cell, ci) {
      const col = t.entryColumns[ci];
      return '<td' + (col && col.align === 'r' ? ' class="r"' : '') + '>' + esc(cell) + '</td>';
    }).join('');
    return '<tr><td class="cb"><input type="checkbox"></td><td class="idx">' + (idx + 1) + '</td>' + tds + '</tr>';
  }).join('');

  const footHtml = t.entryTotal
    ? '<tfoot><tr><td colspan="' + t.entryTotal.colspan + '">合计</td>'
      + t.entryTotal.cells.map(function (c) {
        return '<td' + (c.align === 'r' ? ' class="r"' : '') + '>' + esc(c.val) + '</td>';
      }).join('') + '</tr></tfoot>'
    : '';

  const newRowCells = t.entryColumns.map(function (c, i) {
    if (i < 2) return '<td><input class="cell-input" placeholder="输入' + esc(c.label) + '"></td>';
    return '<td' + (c.align === 'r' ? ' class="r"' : '') + '>' + (c.align === 'r' ? '0' : '-') + '</td>';
  }).join('');

  const cleanTokens = tokensCss.replace(/\/\*[\s\S]*?\*\//g, '').trim();
  const script = ''
    + 'document.querySelectorAll(".kd-sec-hd").forEach(function(hd){'
    +   'hd.addEventListener("click",function(e){if(e.target.closest(".kd-sec-actions"))return;hd.parentElement.classList.toggle("collapsed");});'
    + '});'
    + 'var body=document.getElementById("kdEntryBody"),checkAll=document.getElementById("kdCheckAll");'
    + 'if(checkAll&&body){'
    +   'checkAll.addEventListener("change",function(){body.querySelectorAll("input[type=checkbox]").forEach(function(cb){cb.checked=checkAll.checked;cb.closest("tr").classList.toggle("selected",cb.checked);});});'
    +   'body.addEventListener("change",function(e){if(e.target.type==="checkbox")e.target.closest("tr").classList.toggle("selected",e.target.checked);});'
    + '}'
    + 'var addBtn=document.getElementById("kdAddRow");'
    + 'if(addBtn&&body){addBtn.addEventListener("click",function(){var n=body.children.length+1;var tr=document.createElement("tr");tr.innerHTML=\'<td class="cb"><input type="checkbox"></td><td class="idx">\'+n+\'</td>' + newRowCells.replace(/'/g, "\\'") + '\';body.appendChild(tr);});}'
    + 'var delBtn=document.getElementById("kdDelRow");'
    + 'if(delBtn&&body){delBtn.addEventListener("click",function(){body.querySelectorAll("tr").forEach(function(tr){var cb=tr.querySelector("input[type=checkbox]");if(cb&&cb.checked)tr.remove();});body.querySelectorAll("tr").forEach(function(tr,i){var idx=tr.querySelector(".idx");if(idx)idx.textContent=String(i+1);});});}'
    + 'var bar=document.getElementById("kdToolbar");'
    + 'if(bar&&bar.querySelector(".kd-overflow")){'
    +   'var wrap=bar.querySelector(".kd-overflow"),menu=wrap.querySelector(".kd-overflow-menu"),toggle=wrap.querySelector(".kd-overflow-btn");'
    +   'var items=Array.prototype.slice.call(bar.querySelectorAll(".kd-btn"));'
    +   'var closeMore=function(){wrap.classList.remove("open");toggle.setAttribute("aria-expanded","false");};'
    +   'var layoutToolbar=function(){'
    +     'closeMore();menu.innerHTML="";items.forEach(function(b){b.style.display="";});'
    +     'wrap.hidden=true;'
    +     'var cs=getComputedStyle(bar),gap=parseFloat(cs.columnGap||cs.gap)||10;'
    +     'var avail=bar.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight);'
    +     'var total=items.reduce(function(w,b,i){return w+b.offsetWidth+(i?gap:0);},0);'
    +     'if(total<=avail)return;'
    +     'wrap.hidden=false;'
    +     'var budget=avail-wrap.offsetWidth-gap,used=0,keep=0;'
    +     'for(var i=0;i<items.length;i++){var add=items[i].offsetWidth+(i?gap:0);if(used+add>budget)break;used+=add;keep++;}'
    +     'items.slice(keep).forEach(function(b){b.style.display="none";var mi=document.createElement("button");mi.type="button";mi.className="kd-overflow-item";mi.setAttribute("role","menuitem");mi.textContent=b.textContent.trim();mi.addEventListener("click",function(){closeMore();b.click();});menu.appendChild(mi);});'
    +   '};'
    +   'toggle.addEventListener("click",function(e){e.stopPropagation();var open=!wrap.classList.contains("open");wrap.classList.toggle("open",open);toggle.setAttribute("aria-expanded",String(open));});'
    +   'document.addEventListener("click",function(e){if(!e.target.closest(".kd-overflow"))closeMore();});'
    +   'document.addEventListener("keydown",function(e){if(e.key==="Escape")closeMore();});'
    +   'layoutToolbar();window.addEventListener("resize",layoutToolbar);'
    + '}';

  return '<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
    + '<style>' + cleanTokens + '\n' + FORM_STYLES + '</style></head><body>'
    + '<div class="kd-toolbar" id="kdToolbar">'
    +   '<button class="kd-btn" type="button">保存</button>'
    +   '<button class="kd-btn split" type="button"><span class="kd-btn-main">提交</span><span class="kd-btn-drop"><svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4.5 6 7.5l3-3"/></svg></span></button>'
    +   '<button class="kd-btn" type="button">提交并新增</button>'
    +   '<button class="kd-btn split" type="button"><span class="kd-btn-main">打印</span><span class="kd-btn-drop"><svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4.5 6 7.5l3-3"/></svg></span></button>'
    +   '<button class="kd-btn" type="button">退出</button>'
    +   '<div class="kd-overflow" hidden>'
    +     '<button class="kd-overflow-btn" type="button" aria-label="更多操作" aria-haspopup="true" aria-expanded="false"><svg viewBox="0 0 20 20" fill="currentColor"><circle cx="4" cy="10" r="1.5"/><circle cx="10" cy="10" r="1.5"/><circle cx="16" cy="10" r="1.5"/></svg></button>'
    +     '<div class="kd-overflow-menu" role="menu"></div>'
    +   '</div>'
    + '</div>'
    + '<div class="kd-canvas">'
    +   '<div class="kd-sec">'
    +     '<div class="kd-sec-hd"><span class="kd-sec-title"><svg class="kd-sec-arrow" viewBox="0 0 12 12" fill="currentColor"><path d="M2.5 4h7L6 8.5 2.5 4Z"/></svg>' + esc(t.sectionTitle || '基本信息') + '</span></div>'
    +     '<div class="kd-sec-bd"><div class="kd-grid">' + fieldsHtml + '</div></div>'
    +   '</div>'
    +   '<div class="kd-sec">'
    +     '<div class="kd-sec-hd">'
    +       '<span class="kd-sec-title"><svg class="kd-sec-arrow" viewBox="0 0 12 12" fill="currentColor"><path d="M2.5 4h7L6 8.5 2.5 4Z"/></svg>' + esc(t.entryTitle || '单据明细') + '</span>'
    +       '<div class="kd-sec-actions"><button class="kd-link-btn" type="button" id="kdAddRow">增行</button><button class="kd-link-btn" type="button" id="kdDelRow">删行</button></div>'
    +     '</div>'
    +     '<div class="kd-sec-bd"><div class="kd-entry-wrap"><table class="kd-entry"><thead><tr>' + thHtml + '</tr></thead><tbody id="kdEntryBody">' + rowsHtml + '</tbody>' + footHtml + '</table></div></div>'
    +   '</div>'
    +   '<div class="kd-sec">'
    +     '<div class="kd-sec-hd"><span class="kd-sec-title"><svg class="kd-sec-arrow" viewBox="0 0 12 12" fill="currentColor"><path d="M2.5 4h7L6 8.5 2.5 4Z"/></svg>附件</span></div>'
    +     '<div class="kd-sec-bd">'
    +       '<div class="kd-attach-bar"><button class="kd-upload-btn" type="button"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M8 10.5V3M5 5.5 8 2.5l3 3M2.5 11.5v1.5a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1v-1.5"/></svg>Upload File</button><span class="kd-attach-hint">Supports pasting screenshots with Ctrl+V</span></div>'
    +       '<div class="kd-dropzone"><span class="kd-dropzone-plus">+</span><span>Click or drag and drop to upload</span></div>'
    +     '</div>'
    +   '</div>'
    + '</div>'
    + '<script>' + script + '</script></body></html>';
}

let activePreviewTemplate = null;

export function getActiveCosmicTemplate() {
  return activePreviewTemplate;
}

/* 多轮对话增量修改：若当前已有激活单据且用户输入为改字段/微调，直接修改当前单据而非新建假对象 */
export function resolveCosmicFollowUp(prompt, currentTpl) {
  const base = currentTpl || activePreviewTemplate;
  const raw = String(prompt || '').trim();
  if (!base || !raw) return null;
  /* 若用户明确要求另起炉灶新建另一张不同单据，则不走当前单据增量 */
  const explicitNewBill = /(?:再|另外|重新)?(?:新建|开发|创建|做一个|做个)(?:一个|一张|一份)?([^\s，。]{2,12}(?:单|表|台账|记录|工单|合同|申请))/.exec(raw);
  if (explicitNewBill && base.title.indexOf(explicitNewBill[1]) === -1) return null;

  const isFieldMod = /(加一个|加个|增加|新增|添加|补充|修改|改一下|改个|删掉|删除|隐藏|设为|改成|调整|优化|修复|表头|表体|明细|分录|字段|按钮|校验|必填|只读)/i.test(raw);
  if (!isFieldMod) return null;

  const nextTpl = {
    ...base,
    fields: (base.fields || []).map(f => ({ ...f })),
    entryColumns: (base.entryColumns || []).map(c => ({ ...c })),
    entryRows: (base.entryRows || []).map(r => r.slice())
  };

  /* 尝试解析「加一个 XX 字段」并在实时表单表头里真实插入该字段 */
  const addFieldMatch = /(?:加一个|加个|增加一个|增加|新增一个|新增|添加一个|添加|补充一个|补充)\s*[「“]?([^\s「」“”，。、]{1,12}?)[」”]?\s*字段/.exec(raw)
    || /(?:表头|表单|单头)(?:里|中)?(?:加一个|加个|增加|新增|添加)\s*[「“]?([^\s「」“”，。、]{1,12}?)[」”]?$/.exec(raw);
  if (addFieldMatch && addFieldMatch[1]) {
    const label = addFieldMatch[1].replace(/^(?:一个|个)/, '').trim();
    if (label && !nextTpl.fields.some(f => f.label === label)) {
      const isWide = /(备注|说明|意见|事由|原因|地址|描述)/.test(label);
      const isDate = /(日期|时间)/.test(label);
      const isMoney = /(金额|费用|预算|单价)/.test(label);
      const fieldObj = {
        key: 'kdtest_ext_' + (nextTpl.fields.length + 1),
        label: label,
        type: isDate ? '日期 (DateField)' : isMoney ? '金额 (AmountField)' : '文本 (TextField)',
        required: /必填/.test(raw),
        wide: isWide,
        icon: isDate ? 'date' : undefined,
        value: isDate ? '2026-12-09' : isMoney ? '0.00' : ''
      };
      const billNoIdx = nextTpl.fields.findIndex(f => f.key === 'billno');
      if (billNoIdx > -1) nextTpl.fields.splice(billNoIdx, 0, fieldObj);
      else nextTpl.fields.push(fieldObj);
    }
    return {
      isFollowUp: true,
      template: nextTpl,
      actionSummary: '在「' + base.title + '」表头新增字段「' + label + '」'
    };
  }

  return {
    isFollowUp: true,
    template: nextTpl,
    actionSummary: '调整「' + base.title + '」：' + raw.slice(0, 32)
  };
}

export function buildCosmicFollowUpProcess(tpl, actionSummary) {
  return [
    { tools: [{ kind: 'skill', text: 'cosmic-app-builder' }] },
    {
      say: '已定位当前单据「' + tpl.title + '」（' + tpl.code + '），按快速修改执行增量变更。',
      tools: [
        { kind: 'search', text: tpl.code + ' 当前元数据快照' },
        { kind: 'edit', text: 'authoring/' + tpl.code + '.yaml' }
      ]
    },
    {
      say: '增量变更已同步写入当前环境并完成回读校验：' + actionSummary + '。',
      tools: [
        { kind: 'shell', text: 'runBatch 增量更新布局并回读' }
      ]
    }
  ];
}

export function buildCosmicFollowUpReply(tpl, actionSummary) {
  return '增量修改已完成并同步至当前环境。\n\n## 本轮变更\n\n'
    + '- **目标对象**：`' + tpl.title + '`（`' + tpl.code + '`）\n'
    + '- **变更内容**：' + actionSummary + '\n'
    + '- **校验结果**：元数据回读一致，未影响已有分录与插件逻辑\n\n'
    + '右侧「' + tpl.title + '」实时预览已更新，确认无误后可直接点击卡片上的「确认验收」。';
}

export function getActiveCosmicEntityFieldSets() {
  if (!activePreviewTemplate) return null;
  const t = activePreviewTemplate;
  const head = t.fields.map(function (f) {
    return [f.label, f.key, (f.type || '文本').split(' ')[0], f.required ? 1 : 0];
  });
  const entry = t.entryColumns.map(function (c, i) {
    return [c.label, t.entryCode + '_c' + (i + 1), c.align === 'r' ? '数值' : '文本', c.required ? 1 : 0];
  });
  return [head, entry];
}

/* 同步更新右侧预览区的「表单」「列表」「实体」「插件」内容，确保与当前单据一致 */
export function applyCosmicPreviewTemplate(tpl, envName) {
  const t = tpl || COSMIC_FORM_TEMPLATES[COSMIC_FORM_TEMPLATES.length - 1];
  activePreviewTemplate = t;
  const env = envName || 'scm-dev';
  const frame = $('#chatPreviewFrame');
  const urlInput = $('#previewUrlText');

  switchPreviewTab('preview');
  if (frame) {
    const html = renderCosmicFormHtml(t);
    frame.src = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
  }
  if (urlInput) {
    const formUrl = 'https://' + env + '.kingdee.com/ierp/?formId=' + t.code;
    urlInput.value = formUrl;
    urlInput.dataset.formUrl = formUrl;
  }

  /* 同步更新「列表」页签 */
  const listTitle = $('#previewBodyList .list-title');
  if (listTitle) listTitle.textContent = t.title + '列表';
  const listSearch = $('#listSearchInput');
  if (listSearch) listSearch.placeholder = '搜索单据编号 / ' + (t.listCols[3] || '名称');
  const listThs = $$('#previewBodyList .list-table thead th.sortable');
  listThs.forEach(function (th, idx) {
    if (t.listCols[idx]) {
      th.innerHTML = esc(t.listCols[idx]) + '<span class="sort-arrow"></span>';
    }
  });
  const listBody = $('#listBody');
  if (listBody && t.listRows) {
    listBody.innerHTML = t.listRows.map(function (r, idx) {
      return '<tr data-id="' + esc(r[0]) + '">'
        + '<td class="list-cb"><input type="checkbox"></td>'
        + '<td class="list-idx">' + (idx + 1) + '</td>'
        + '<td class="c-code">' + esc(r[0]) + '</td>'
        + '<td>' + esc(r[1]) + '</td>'
        + '<td>' + esc(r[2]) + '</td>'
        + '<td>' + esc(r[3]) + '</td>'
        + '<td>' + esc(r[4]) + '</td>'
        + '<td>' + esc(r[5]) + '</td>'
        + '<td class="r total">' + esc(r[6]) + '</td>'
        + '</tr>';
    }).join('');
    const cnt = $('#listTotalCount');
    if (cnt) cnt.textContent = '共 ' + t.listRows.length + ' 条';
    const pager = $('#previewBodyList .pager-info');
    if (pager) pager.textContent = '第 1-' + t.listRows.length + ' 条，共 ' + t.listRows.length + ' 条';
  }

  /* 同步更新「实体」页签的主实体与分录字段 */
  const entityItems = $$('#previewBodyEntity .entity-left-item');
  if (entityItems[0]) {
    const nameEl = $('.entity-left-name', entityItems[0]);
    const cntEl = $('.entity-left-count', entityItems[0]);
    if (nameEl) nameEl.textContent = t.title;
    if (cntEl) cntEl.textContent = t.fields.length + '字段';
  }
  if (entityItems[1]) {
    const nameEl = $('.entity-left-name', entityItems[1]);
    const cntEl = $('.entity-left-count', entityItems[1]);
    if (nameEl) nameEl.textContent = t.entryTitle;
    if (cntEl) cntEl.textContent = t.entryColumns.length + '字段';
  }
  const entityBody = $('#entityFieldsBody');
  if (entityBody) {
    entityBody.innerHTML = t.fields.map(function (f) {
      const shortType = (f.type || '文本').split(' ')[0];
      return '<tr><td>' + esc(f.label) + '</td><td class="code">' + esc(f.key) + '</td><td>' + esc(shortType) + '</td><td>'
        + (f.required ? '<span class="entity-req-tag is-req">必填</span>' : '<span class="entity-req-tag is-opt">可选</span>')
        + '</td></tr>';
    }).join('');
  }

  /* 同步更新「插件」页签：合并展示本次开发插件（含部署状态与快捷部署）+ 环境存量插件 */
  renderPreviewPlugins(t, env);
}

const deployedPluginKeys = new Set();
let pluginDeployBound = false;

function ensurePluginDeployBinding() {
  if (pluginDeployBound) return;
  pluginDeployBound = true;
  document.addEventListener('click', function (e) {
    const btn = e.target.closest('[data-plugin-deploy]');
    if (!btn || btn.disabled) return;
    const key = btn.getAttribute('data-plugin-deploy');
    const name = btn.getAttribute('data-plugin-name') || '业务插件';
    const env = btn.getAttribute('data-plugin-env') || 'scm-dev';
    btn.disabled = true;
    btn.textContent = '部署中…';
    setTimeout(function () {
      deployedPluginKeys.add(key);
      if (activePreviewTemplate) {
        renderPreviewPlugins(activePreviewTemplate, env);
      }
      toast('插件「' + name + '」已编译部署至 ' + env + ' 并生效', 'success');
    }, 900);
  });
}

function renderPreviewPlugins(t, env) {
  ensurePluginDeployBinding();
  const tbody = $('#previewPluginTbody') || $('#previewBodyPlugin tbody');
  if (!tbody) return;
  const checkIcon = '<span class="plugin-check"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg></span>';
  const pendingOpName = t.pluginName.replace(/BillPlugin$|Plugin$/, '') + 'SubmitValidatorOp';
  const pendingKey = t.code + '::' + pendingOpName;
  const isOpDeployed = deployedPluginKeys.has(pendingKey);

  const rows = [
    {
      type: '表单插件',
      cls: t.pluginName,
      desc: t.pluginDesc,
      isLocal: true,
      status: 'deployed',
      enabled: true
    },
    {
      type: '操作插件 [submit]',
      cls: pendingOpName,
      desc: '提交前补充业务规则与必填项校验（本地工作区有变更）',
      isLocal: true,
      status: isOpDeployed ? 'deployed' : 'pending',
      deployKey: pendingKey,
      enabled: isOpDeployed
    },
    {
      type: '表单插件',
      cls: 'kd.bos.form.plugin.TemplateBillEditPlugin',
      desc: '表单加载初始化与模板字段联动',
      isLocal: false,
      status: 'env',
      enabled: true
    },
    {
      type: '表单插件',
      cls: 'kd.bos.form.plugin.CodeRulePlugin',
      desc: '单据编号自动编码规则与唯一校验',
      isLocal: false,
      status: 'env',
      enabled: true
    },
    {
      type: '操作插件 [delete]',
      cls: 'kd.bos.coderule.CodeRuleDeleteOp',
      desc: '删除单据时回收断号',
      isLocal: false,
      status: 'env',
      enabled: true
    },
    {
      type: '操作插件 [save]',
      cls: 'kd.bos.business.plugin.CodeRuleOp',
      desc: '保存时自动生成单据编号并校验',
      isLocal: false,
      status: 'env',
      enabled: true
    }
  ];

  tbody.innerHTML = rows.map(function (r) {
    let statusHtml = '<span class="kd-plugin-badge is-env">环境存量</span>';
    if (r.status === 'deployed') {
      statusHtml = '<span class="kd-plugin-badge is-deployed">已部署</span>';
    } else if (r.status === 'pending') {
      statusHtml = '<div class="kd-plugin-deploy">'
        + '<span class="kd-plugin-badge is-pending">待部署</span>'
        + '<button type="button" class="kd-plugin-deploy-btn" data-plugin-deploy="' + esc(r.deployKey) + '" data-plugin-name="' + esc(r.cls) + '" data-plugin-env="' + esc(env) + '">部署</button>'
        + '</div>';
    }
    return '<tr>'
      + '<td class="type">' + esc(r.type) + '</td>'
      + '<td class="code">' + esc(r.cls) + (r.isLocal ? '<span class="kd-plugin-origin">本次开发</span>' : '') + '</td>'
      + '<td>' + esc(r.desc) + '</td>'
      + '<td>' + statusHtml + '</td>'
      + '<td class="center">' + (r.enabled ? checkIcon : '<span class="ca-muted">—</span>') + '</td>'
      + '</tr>';
  }).join('');
}

/* 为新会话流式思考与回复动态生成匹配当前单据的内容 */
export function buildCosmicProcess(tpl) {
  const t = tpl || COSMIC_FORM_TEMPLATES[COSMIC_FORM_TEMPLATES.length - 1];
  const keyLabels = t.fields.slice(0, 4).map(f => f.label).join('、');
  return [
    { tools: [{ kind: 'skill', text: 'cosmic-app-builder' }] },
    {
      say: '我先确认宿主应用和已有单据，读取「' + t.title + '」相关的建模约定。',
      tools: [
        { kind: 'search', text: t.title + ' 单据模型' },
        { kind: 'shell', text: '探测并绑定当前苍穹开发环境' },
        { kind: 'tool', name: 'memory_search', text: ' ' + t.title + ' 字段与业务规则基线' }
      ]
    },
    {
      say: '上下文绑定完成（应用 ' + t.appCode + '，归属已验证）。接下来查询单据规范并规划主表与分录结构。',
      tools: [
        { kind: 'search', text: 'compiler contract BILL_FORM' },
        { kind: 'think', text: '先搭建「' + t.title + '」主表字段（' + keyLabels + '等）及「' + t.entryTitle + '」分录，再补充校验插件。' },
        { kind: 'search', text: '分录字段类型目录' }
      ]
    },
    {
      say: '需求已明确：新建「' + t.title + '」单据（' + t.code + '），包含主表 + ' + t.entryTitle + '。开始编写元数据定义。',
      tools: [
        { kind: 'edit', text: 'authoring/' + t.code + '.yaml' }
      ]
    },
    {
      say: '编译完成（主表 ' + t.fields.length + ' 个字段 + ' + t.entryTitle + ' ' + t.entryColumns.length + ' 列）。同步写入当前环境并回读验证。',
      tools: [
        { kind: 'shell', text: 'runBatch 创建单据与布局' },
        { kind: 'shell', text: '回读线上表单结构与必填校验' }
      ]
    },
    {
      say: '页面写入验证通过。补上业务联动插件 ' + t.pluginName + '，并执行检查。',
      tools: [
        { kind: 'edit', text: t.pluginPath },
        { kind: 'shell', text: 'DCS 静态检查与基础冒烟' },
        { kind: 'tool', name: 'register_plugin', text: ' ' + t.pluginName + ' → ' + t.code }
      ]
    }
  ];
}

export function buildCosmicReply(tpl) {
  const t = tpl || COSMIC_FORM_TEMPLATES[COSMIC_FORM_TEMPLATES.length - 1];
  const headFields = t.fields.slice(0, 6).map(f => f.label).join('、');
  const entryFields = t.entryColumns.map(c => c.label).join('、');
  const notes = (t.extraNotes || []).map(n => '- ' + n).join('\n');
  return '开发完成，已同步至当前环境。汇总如下：\n\n## 本轮完成\n\n'
    + '**1. ' + t.title + '（主表 + ' + t.entryTitle + '）**\n'
    + '- `' + t.code + '`（BILL_FORM），包含 ' + t.fields.length + ' 个主表字段：' + headFields + '等\n'
    + '- ' + t.entryTitle + ' `' + t.entryCode + '`：' + entryFields + '\n\n'
    + '**2. 业务插件 ×1（`' + t.pluginPath + '`）**\n'
    + '- `' + t.pluginName + '`：' + t.pluginDesc + '\n\n'
    + '**3. 自测验证**\n'
    + '- DCS 扫描通过（0 阻断），页面与插件均已完成回读验证\n\n'
    + '## 决策与边界\n' + notes + '\n\n'
    + '右侧已打开「' + t.title + '」实时预览，你可以点工具栏「点选改属性」直接微调字段属性，或点「在苍穹设计器中打开」调整拖拽布局。';
}
