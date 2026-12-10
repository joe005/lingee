/* 采购申请单 A4 打印预览：打印模板类产物在右侧按 A4 纸张尺寸渲染，数据为演示用模拟单据。
   页面按 210mm × 297mm 排版，宽度不足时用 zoom 等比缩放到预览区宽度。 */

var PRINT_ROWS = [
  ['1', 'MAT-001', '工业传感器 XC-200', 'XC-200/24V', '个', '50', '860.00', '43,000.00', '2026-12-20'],
  ['2', 'MAT-002', 'PLC 控制器', 'PLC-3000', '台', '10', '3,200.00', '32,000.00', '2026-12-20'],
  ['3', 'MAT-003', 'Profinet 转 Modbus TCP 协议转换模块（含配置服务）', 'SCM-100', '个', '30', '450.00', '13,500.00', '2026-12-18'],
  ['4', 'MAT-005', '工业电缆 5m', 'CBL-5M', '根', '100', '85.00', '8,500.00', '2026-12-18'],
  ['5', 'MAT-007', '温度传感器', 'TS-100', '个', '40', '620.00', '24,800.00', '2026-12-22']
];

function printPageHtml() {
  var rows = PRINT_ROWS.map(function (row) {
    return '<tr><td class="is-center">' + row[0] + '</td>'
      + '<td>' + row[1] + '</td>'
      + '<td class="is-name">' + row[2] + '</td>'
      + '<td>' + row[3] + '</td>'
      + '<td class="is-center">' + row[4] + '</td>'
      + '<td class="is-num">' + row[5] + '</td>'
      + '<td class="is-num">' + row[6] + '</td>'
      + '<td class="is-num">' + row[7] + '</td>'
      + '<td class="is-center">' + row[8] + '</td></tr>';
  }).join('');
  return '<article class="cosmic-print-page" aria-label="采购申请单打印预览">'
    + '<header class="cp-head">'
    +   '<div class="cp-org">深圳恒达科技有限公司</div>'
    +   '<h1 class="cp-title">采购申请单</h1>'
    +   '<div class="cp-no">单号：PR2026120001</div>'
    + '</header>'
    + '<table class="cp-meta"><tbody>'
    +   '<tr><th>申请部门</th><td>采购管理部</td><th>申请日期</th><td>2026-12-08</td><th>申请人</th><td>张伟</td></tr>'
    +   '<tr><th>单据状态</th><td>审批中</td><th>币别</th><td>人民币 CNY</td><th>期望到货日期</th><td>2026-12-20</td></tr>'
    + '</tbody></table>'
    + '<table class="cp-table">'
    +   '<colgroup><col style="width:40px"><col style="width:74px"><col><col style="width:104px">'
    +   '<col style="width:44px"><col style="width:52px"><col style="width:72px"><col style="width:86px"><col style="width:92px"></colgroup>'
    +   '<thead><tr><th class="is-center">序号</th><th>物料编码</th><th>物料名称</th><th>规格型号</th>'
    +   '<th class="is-center">单位</th><th class="is-num">数量</th><th class="is-num">单价（元）</th><th class="is-num">金额（元）</th>'
    +   '<th class="is-center">期望到货日期</th></tr></thead>'
    +   '<tbody>' + rows + '</tbody>'
    +   '<tfoot><tr><td colspan="4">合计</td><td class="is-center">—</td><td class="is-num">230</td>'
    +   '<td class="is-num"></td><td class="is-num">121,800.00</td><td></td></tr></tfoot>'
    + '</table>'
    + '<div class="cp-caption">金额大写：壹拾贰万壹仟捌佰元整</div>'
    + '<div class="cp-field"><span class="cp-label">申请事由</span><span class="cp-value">产线 B 区设备改造所需的传感器与控制器备件采购，保障 12 月产能爬坡与备件安全库存。</span></div>'
    + '<div class="cp-field"><span class="cp-label">备注</span><span class="cp-value">分两批到货，第一批须在 2026-12-18 前送达仓库 A 区收货口。</span></div>'
    + '<div class="cp-sign"><span>申请人：张伟</span><span>部门负责人：李敏</span><span>审批状态：审批中</span></div>'
    + '<footer class="cp-foot"><span>制单人：张伟</span><span>打印时间：2026-12-10 10:24</span><span>第 1 页 / 共 1 页</span></footer>'
    + '</article>';
}

var observedBody = null;
var printObserver = null;

function fitPrintPage(body) {
  var wrap = body.querySelector('.cosmic-print-wrap');
  var page = body.querySelector('.cosmic-print-page');
  if (!wrap || !page) return;
  page.style.zoom = '1';
  var cs = getComputedStyle(wrap);
  var avail = wrap.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  var natural = page.offsetWidth;
  if (!natural || avail <= 0) return;
  var scale = Math.min(1, avail / natural);
  page.style.zoom = scale < 0.999 ? String(Math.floor(scale * 1000) / 1000) : '';
}

/* 预览区宽度变化（拖拽分隔条、窗口缩放）时重新等比缩放纸张 */
function ensureObserver(body) {
  if (observedBody === body || typeof ResizeObserver !== 'function') return;
  if (printObserver) printObserver.disconnect();
  observedBody = body;
  printObserver = new ResizeObserver(function () { fitPrintPage(body); });
  printObserver.observe(body);
}

export function renderCosmicPrintPreview(body) {
  body.innerHTML = '<div class="cosmic-print-wrap">' + printPageHtml() + '</div>';
  ensureObserver(body);
  fitPrintPage(body);
}
