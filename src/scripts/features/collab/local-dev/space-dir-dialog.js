import { $ } from '../../../core/dom.js';
import { toast } from '../../../core/toast.js';
import { requestDeleteConfirmation } from '../../../core/delete-confirm.js';
import { tkProjectById } from '../../tasks-v2/data.js';
import { wsById } from '../../../core/workspace-tree.js';
import { ldBindSpaceDir, ldCheckSpaceDir, ldDefaultSpaceDir, ldDirPlaceholder, ldEsc, ldHide, ldNormalizeDirPath, ldSameDirPath, ldSampleCustomDirs, ldShow, ldSpaceDir, ldSpaceLocalActiveCount, ldVisible } from './core.js';

/* 本地开发 · 独立的「更换本机目录」轻量弹窗（#ldSpaceDirOverlay，2026-12-29 BG-2026-247049）。
   统一用于无仓、仅附仓、主仓与多仓空间；不套用「空间设置」大弹窗，不带必填 Git 账号校验。
   保留三项保护：
   1. 本机有进行中执行时二次确认（确认后允许更换，进行中执行在原目录完成、后续使用新目录）；
   2. 目录已被其他空间占用时提示占用空间名并阻止保存；
   3. 更换后在绑定记录中保留旧目录历史（previousDirs）供老任务产物预览。 */
var form = null;
var returnFocus = null;

function spaceName(spaceId, wsId) {
  var project = tkProjectById(spaceId);
  var ws = project && wsId ? wsById(project, wsId) : null;
  return ws?.name || project?.name || '空间';
}
export function ldOpenSpaceDirDialog(spaceId, wsId, onDone) {
  var current = ldSpaceDir(spaceId, wsId);
  var name = spaceName(spaceId, wsId), defaultPath = ldDefaultSpaceDir(name);
  var activePath = current?.path || defaultPath;
  var custom = !ldSameDirPath(activePath, defaultPath);
  returnFocus = document.activeElement;
  form = { spaceId:spaceId, wsId:wsId || '', name:name, defaultPath:defaultPath, current:current, activePath:activePath,
    mode:custom ? 'custom' : 'default', customPath:custom ? activePath : '', pickerOpen:false,
    error:'', onDone:onDone || null };
  $('#ldSpaceDirTitle').textContent = '更换本机目录';
  $('#ldSpaceDirDone').textContent = '保存';
  render();
  ldShow('#ldSpaceDirOverlay');
  $('#ldSpaceDirOverlay').querySelector('input:checked')?.focus();
}
function selectedPath() { return form.mode === 'custom' ? ldNormalizeDirPath(form.customPath) : form.defaultPath; }
function sampleDirs() { return ldSampleCustomDirs(form.name); }
function isUnchanged() {
  return !!(form.current && ldSameDirPath(form.current.path, selectedPath()) && !form.current.legacy)
    || (!form.current && ldSameDirPath(form.defaultPath, selectedPath()));
}
function card(value, title, desc) {
  return '<label class="ld-dir-card"><input type="radio" name="ldSpaceDirMode" data-ld-spacedir-mode value="' + value + '"' + (form.mode === value ? ' checked' : '') + '>'
    + '<span class="ld-dir-card-radio" aria-hidden="true"></span><span class="ld-dir-card-body"><strong>' + title + '</strong>'
    + (desc ? '<span class="ld-dir-card-desc" title="' + ldEsc(desc) + '">' + ldEsc(desc) + '</span>' : '') + '</span></label>';
}
function render() {
  if (!form) return;
  var customDesc = ldNormalizeDirPath(form.customPath) || '输入或选择已有项目目录';
  $('#ldSpaceDirBody').innerHTML = '<div class="ld-form-field"><label class="ld-form-label">本机目录</label><div class="ld-dir-cards" role="radiogroup" aria-label="本机目录">'
    + card('default', '默认目录', form.defaultPath) + card('custom', '自定义目录', customDesc) + '</div>'
    + (form.mode === 'custom'
      ? '<div class="ld-dir-custom-row">'
        + '<input type="text" class="ld-input ld-dir-path-input" id="ldSpaceDirPath" aria-label="自定义目录路径" placeholder="' + ldEsc(ldDirPlaceholder()) + '" value="' + ldEsc(form.customPath) + '" spellcheck="false" autocomplete="off"' + (form.error ? ' aria-invalid="true"' : '') + '>'
        + '<button type="button" class="ld-btn ld-dir-browse-btn" data-ld-spacedir-browse aria-expanded="' + (form.pickerOpen ? 'true' : 'false') + '">选择文件夹</button>'
        + '</div>'
        + (form.pickerOpen
          ? '<div class="ld-dir-picker-panel" role="group" aria-label="可选演示文件夹">'
            + sampleDirs().map(function (path, index) {
              return '<button type="button" class="ld-btn" data-ld-spacedir-folder="' + index + '" title="' + ldEsc(path) + '"'
                + (ldSameDirPath(path, form.customPath) ? ' disabled' : '') + '>' + ldEsc(path) + '</button>';
            }).join('') + '</div>'
          : '')
      : '')
    + '</div>'
    + (form.error ? '<p class="ld-form-error" role="alert">' + ldEsc(form.error) + '</p>' : '');
  $('#ldSpaceDirDone').disabled = !selectedPath() || isUnchanged();
}
function close() {
  form = null;
  ldHide('#ldSpaceDirOverlay');
  if (returnFocus?.isConnected) returnFocus.focus();
  returnFocus = null;
}
async function submit() {
  if (!form) return;
  var path = selectedPath();
  var checkError = ldCheckSpaceDir(form.spaceId, form.wsId, path);
  if (checkError) { form.error = checkError; render(); return; }
  var activeCount = !ldSameDirPath(form.activePath, path) ? ldSpaceLocalActiveCount(form.spaceId, form.wsId) : 0;
  if (activeCount > 0) {
    var ok = await requestDeleteConfirmation(
      '当前空间本机有 ' + activeCount + ' 个进行中的执行，更换后正在进行的执行将在原目录完成，后续任务使用新目录，旧目录历史会保留供老任务产物预览。',
      { title:'确认更换本机目录', confirmLabel:'继续更换', tone:'warning' }
    );
    if (!ok || !form) return;
  }
  var err = ldBindSpaceDir(form.spaceId, form.wsId, path, form.mode === 'custom' ? 'existing' : 'auto', !!form.current?.autoCleanWorktree);
  if (err) { form.error = err; render(); return; }
  var done = form.onDone;
  close();
  toast('本机目录已更换', 'success');
  if (done) done();
}

export function initSpaceDirDialog() {
  var overlay = $('#ldSpaceDirOverlay');
  if (!overlay) return;
  overlay.addEventListener('click', function (e) {
    var t = e.target;
    if (!(t instanceof Element) || !form) return;
    if (t === overlay || t.closest('[data-ld-spacedir-close]')) { close(); return; }
    if (t.closest('[data-ld-spacedir-browse]')) { form.pickerOpen = !form.pickerOpen; render(); return; }
    var folder = t.closest('[data-ld-spacedir-folder]');
    if (folder) {
      var picked = sampleDirs()[folder.dataset.ldSpacedirFolder];
      if (!picked) return;
      form.customPath = picked; form.pickerOpen = false; form.error = '';
      render();
      $('#ldSpaceDirPath')?.focus();
      return;
    }
    if (t.closest('#ldSpaceDirDone')) submit();
  });
  overlay.addEventListener('change', function (e) {
    if (!form || !e.target.matches('[data-ld-spacedir-mode]')) return;
    form.mode = e.target.value;
    if (form.mode !== 'custom') form.pickerOpen = false;
    form.error = '';
    render();
    if (form.mode === 'custom') $('#ldSpaceDirPath')?.focus();
  });
  function syncLive() {
    $('#ldSpaceDirDone').disabled = !selectedPath() || isUnchanged();
    var customCardDesc = overlay.querySelector('.ld-dir-card:nth-child(2) .ld-dir-card-desc');
    if (customCardDesc) { var txt = selectedPath() || '输入或选择已有项目目录'; customCardDesc.textContent = txt; customCardDesc.title = txt; }
    $('#ldSpaceDirPath')?.removeAttribute('aria-invalid');
    overlay.querySelector('.ld-form-error')?.remove();
  }
  overlay.addEventListener('input', function (e) {
    if (!form || e.target.id !== 'ldSpaceDirPath') return;
    form.customPath = e.target.value; form.error = '';
    syncLive();
  });
  overlay.addEventListener('paste', function (e) {
    if (!form || e.target.id !== 'ldSpaceDirPath') return;
    setTimeout(function () {
      var input = $('#ldSpaceDirPath');
      if (!form || !input) return;
      var normalized = ldNormalizeDirPath(input.value);
      if (normalized !== input.value) input.value = normalized;
      form.customPath = normalized; form.error = '';
      syncLive();
    }, 0);
  });
  overlay.addEventListener('focusout', function (e) {
    if (!form || e.target.id !== 'ldSpaceDirPath') return;
    var normalized = ldNormalizeDirPath(e.target.value);
    if (normalized !== e.target.value) e.target.value = normalized;
    form.customPath = normalized;
    syncLive();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || !ldVisible('#ldSpaceDirOverlay')) return;
    e.stopPropagation();
    close();
  }, true);
}
