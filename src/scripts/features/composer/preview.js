import purchasePreviewTemplate from '../../../artifacts/cosmic-team-purchase-preview.html?raw';
import tokensCss from '../../../styles/tokens.css?raw';
import { $, $$, focusAtEnd } from '../../core/dom.js';
import { ensureBuilderSkill, formEditPrompt } from './cosmic-skill-picker.js';
import { composerText } from './messages.js';
import { activeSessionId, chatSessions } from './sessions.js';
import { clearPredictedPrompt } from './predicted-prompt.js';
import { renderMcpList } from './mcp-list.js';
import { syncTogglePreviewBtn } from '../chat.js';
/* 对话：产物预览页签、MCP 列表、预览视口（拆自 composer.js） */

/* 预览面板关闭按钮 */
var chatPreviewCloseBtn=$('#chatPreviewClose');
/* 预览面板页签切换 */
function switchPreviewTab(target){
  var purchasePreview = $('#chatPreviewSide').hasAttribute('data-purchase-preview');
  $$('.preview-tab').forEach(function(t){t.classList.toggle('active',t.getAttribute('data-tab')===target)});
  var bodies={preview:$('#previewBodyPreview'),list:$('#previewBodyList'),entity:$('#previewBodyEntity'),plugin:$('#previewBodyPlugin')};
  Object.keys(bodies).forEach(function(k){
    if(bodies[k]){bodies[k].classList.toggle('hidden',k!==target||(purchasePreview&&k!=='preview'))}
  });
  $$('[data-purchase-tab]').forEach(function(panel){
    panel.classList.toggle('hidden', !purchasePreview || panel.dataset.purchaseTab !== target);
  });
  updateCapabilityEmptyState(target);
  var nav=$('#previewNav');
  if(nav){nav.classList.toggle('hidden',target!=='preview'&&(purchasePreview||target!=='list'))}
  var urlInput=$('#previewUrlText');
  if(urlInput&&!purchasePreview){
    var cur=urlInput.value||'';
    if(target==='list'&&cur.indexOf('formId=bos_list')===-1){
      urlInput.dataset.formUrl=cur;
      urlInput.value='https://feature.kingdee.com:1026/feature_vb/?formId=bos_list&type=list&billFormId=kdtest_po_apply&aiv=da19e548';
    }else if(target==='preview'&&urlInput.dataset.formUrl){
      urlInput.value=urlInput.dataset.formUrl;
    }
  }
  if(!purchasePreview) try{localStorage.setItem('chatPreviewTab',target)}catch(e){}
}

let previousPreviewControls;

/* 开发预览：地址栏与返回按钮按演示态处理，设计器入口保持可用 */
export function openPurchaseDevelopmentPreview(){
  const side = $('#chatPreviewSide');
  if(!previousPreviewControls){
    const address = $('#previewUrlText');
    const back = $('#previewBack');
    previousPreviewControls = { address:address.value, backDisabled:Boolean(back?.disabled) };
    address.value = '采购申请单';
    address.readOnly = true;
    if(back) back.disabled = true;
  }
  const edit = $('#previewEdit');
  if(edit){ edit.classList.remove('on'); edit.setAttribute('aria-pressed','false'); }
  side.setAttribute('data-purchase-preview', '');
  side.classList.remove('is-browser');
  $('#chatPreviewFrame').srcdoc = purchasePreviewTemplate
    .replace('/* 令牌由 tokens.css 注入 */', tokensCss.replace(/\/\*[\s\S]*?\*\//g, '').trim())
    .replace('<span class="bill-title">采购订单</span>', '<span class="bill-title">采购申请单</span>');
  $('#view-chat').classList.add('preview-open');
  switchPreviewTab('preview');
  syncTogglePreviewBtn();
}

/* 从开发预览进入苍穹设计器：只退出演示态，预览面板保持打开 */
function leavePurchasePreviewForDesigner(){
  if(!previousPreviewControls) return;
  $('#chatPreviewSide').removeAttribute('data-purchase-preview');
  $('#chatPreviewFrame').removeAttribute('srcdoc');
  const address = $('#previewUrlText');
  address.readOnly = false;
  const back = $('#previewBack');
  if(back) back.disabled = previousPreviewControls.backDisabled;
  previousPreviewControls = null;
}

export function initPurchasePreviewDesigner(){
  document.addEventListener('click', event => {
    if(!event.target.closest || !event.target.closest('#previewEdit')) return;
    if(!$('#chatPreviewSide')?.hasAttribute('data-purchase-preview')) return;
    leavePurchasePreviewForDesigner();
  }, true);
}

export function closePurchaseDevelopmentPreview(){
  if(!previousPreviewControls) return;
  $('#chatPreviewSide').removeAttribute('data-purchase-preview');
  $('#chatPreviewFrame').removeAttribute('srcdoc');
  $('#view-chat').classList.remove('preview-open');
  const address = $('#previewUrlText');
  address.value = previousPreviewControls.address;
  address.readOnly = false;
  const back = $('#previewBack');
  if(back) back.disabled = previousPreviewControls.backDisabled;
  const edit = $('#previewEdit');
  if(edit){ edit.classList.remove('on'); edit.setAttribute('aria-pressed','false'); }
  previousPreviewControls = null;
  try{switchPreviewTab(localStorage.getItem('chatPreviewTab') || 'preview')}catch(e){switchPreviewTab('preview')}
  syncTogglePreviewBtn();
}
const capabilityEmptyCopy = new Map([
  ['api', {
    title: '暂无 API',
    description: '通过标准化接口开放业务数据和功能，供其他应用集成与调用',
    label: '创建 API',
    hint: '描述需要开放的接口能力',
  }],
  ['mcp', {
    title: '暂无 MCP 工具',
    description: '将业务功能封装为标准化工具，供支持 MCP 协议的应用调用',
    label: '创建 MCP 工具',
    hint: '描述希望技能或智能体调用的能力',
  }],
]);

function updateCapabilityEmptyState(tab) {
  const panel = $('#previewCapabilityEmpty');
  if (!panel) return;
  const tools = $('#previewBodyMcp');
  const hasTools = tab === 'mcp' && !!tools?.querySelector('#mcpList');
  tools?.classList.toggle('hidden', !hasTools);
  const copy = !hasTools && capabilityEmptyCopy.get(tab);
  panel.classList.toggle('hidden', !copy);
  if (!copy) return;
  $$('[data-capability-illustration]', panel).forEach(illustration => {
    illustration.toggleAttribute('hidden', illustration.dataset.capabilityIllustration !== tab);
  });
  $('[data-capability-learn]', panel).hidden = tab !== 'mcp';
  $('[data-capability-title]', panel).textContent = copy.title;
  $('[data-capability-description]', panel).textContent = copy.description;
  const action = $('[data-capability-create]', panel);
  $('span', action).textContent = copy.label;
  action.dataset.capability = tab;
}

export function initCapabilityEmptyState() {
  renderMcpList();
  const editor = $('#chatInput');
  let preset;
  function dismissHint() {
    delete editor.dataset.capabilityHint;
    preset = null;
  }
  editor.addEventListener('compositionstart', dismissHint);
  editor.addEventListener('input', dismissHint);
  new MutationObserver(() => {
    if (preset && (!editor.contains(preset.node) || preset.node.data !== preset.text)) dismissHint();
  }).observe(editor, { childList: true, characterData: true, subtree: true });

  $('[data-capability-create]')?.addEventListener('click', function () {
    if (!editor.isContentEditable) return;
    const session = chatSessions.find(row => row.id === activeSessionId);
    const edit = session?.cosmicFormEdit;
    const address = $('#previewUrlText');
    const url = new URL(address.dataset.formUrl || address.value, location.href);
    const code = $('#chatPreviewSide').hasAttribute('data-purchase-preview')
      ? 'kdtest_po_apply' : edit?.code || url.searchParams.get('billFormId') || url.searchParams.get('formId');
    const copy = capabilityEmptyCopy.get(this.dataset.capability);
    const text = '为' + (code ? '【' + code + '】' : '当前表单') + copy.label + '：';
    const draft = composerText(editor);
    clearPredictedPrompt(editor);
    ensureBuilderSkill(editor, edit?.env, session?.cosmicAppName);
    editor.querySelector('[data-cosmic-skill]').classList.add('capability-skill');
    let node = preset?.node;
    if (!node && (!draft || draft === formEditPrompt(code) || draft === text)) {
      for (const child of [...editor.childNodes]) {
        if (!child.matches?.('[data-skill-mention]')) child.remove();
      }
    } else if (!node && editor.innerText.split('\n').some(line => line.includes(text))) {
      focusAtEnd(editor);
      return;
    } else if (!node) editor.append('\n');
    if (!node) {
      node = document.createTextNode(text);
      editor.append(node);
    } else node.data = text;
    editor.dispatchEvent(new Event('input', { bubbles: true }));
    preset = { node, text };
    editor.dataset.capabilityHint = copy.hint;
    if (getComputedStyle(editor).visibility === 'hidden') chatPreviewCloseBtn?.click();
    focusAtEnd(editor);
  });
}

var listBodyEl=$('#listBody');
var listCheckAll=$('#listCheckAll');
/* 列表点击表头排序 */
var sortState={col:-1,dir:''};
var sortTypeMap={1:'text',2:'text',3:'date',4:'text',5:'text',6:'text',7:'num'};
/* 预览尺寸切换：桌面 / 移动 */
var previewVp=$('#previewViewport');
/* 顶部网址可编辑 */
var previewUrlInput=$('#previewUrlText');
/* 预览面板刷新按钮 */
var previewRefreshBtn=$('#previewRefresh');
/* 分栏拖拽 + localStorage 缓存 */
var chatResizer=$('#chatResizer');

export { chatPreviewCloseBtn, chatResizer, listBodyEl, listCheckAll, previewRefreshBtn, previewUrlInput, previewVp, sortState, sortTypeMap, switchPreviewTab };
