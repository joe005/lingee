import { $ } from '../../../core/dom.js';
import { toast } from '../../../core/toast.js';
import { tkProjectById } from '../../tasks-v2/data.js';
import { wsById } from '../../../core/workspace-tree.js';
import { ldBindSpaceDir, ldCheckSpaceDir, ldDefaultSpaceDir, ldDirPlaceholder, ldEnvironmentId, ldEsc, ldHide, ldNormalizeDirPath, ldRepoPermission, ldSameDirPath, ldSampleCustomDirs, ldShow, ldSpaceDir, ldSpaceDirChangeError, ldVisible } from './core.js';
import { buildOrderedRepos, buildRepoList } from '../repository-config.js';

/* 本地开发 · 空间本机目录弹窗（#ldSpaceDirOverlay）。
   一个空间一个本机目录，默认 <本机根目录>/<空间名>，可自定义；各仓库的缓存和任务工作树都放在这个目录下，
   仓库卡片上只做「检测」，不再逐个仓库选目录。空间还有进行中的任务时不能更改。 */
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
  var custom = current && current.path !== defaultPath;
  returnFocus = document.activeElement;
  var busy = current ? ldSpaceDirChangeError(spaceId, wsId) : '';
  form = { spaceId:spaceId, wsId:wsId || '', name:name, defaultPath:defaultPath, current:current, dirBusy:busy,
    mode:custom ? 'custom' : 'default', customPath:custom ? current.path : '', pickerOpen:false,
    autoCleanWorktree:!!current?.autoCleanWorktree, error:'', onDone:onDone || null };
  $('#ldSpaceDirTitle').textContent = current ? '空间设置' : '初始化空间';
  $('#ldSpaceDirDone').textContent = current ? '保存' : '初始化';
  render();
  ldShow('#ldSpaceDirOverlay');
  $('#ldSpaceDirOverlay').querySelector('input:checked')?.focus();
}
function selectedPath() { return form.mode === 'custom' ? ldNormalizeDirPath(form.customPath) : form.defaultPath; }
function sampleDirs() { return ldSampleCustomDirs(form.name); }
function isUnchanged() {
  return !!(form.current && ldSameDirPath(form.current.path, selectedPath()) && !!form.current.autoCleanWorktree === !!form.autoCleanWorktree && !form.current.legacy);
}
function card(value, title, desc, disabled) {
  return '<label class="ld-dir-card' + (disabled ? ' is-disabled' : '') + '"><input type="radio" name="ldSpaceDirMode" data-ld-spacedir-mode value="' + value + '"' + (form.mode === value ? ' checked' : '') + (disabled ? ' disabled' : '') + '>'
    + '<span class="ld-dir-card-radio" aria-hidden="true"></span><span class="ld-dir-card-body"><strong>' + title + '</strong>'
    + (desc ? '<span class="ld-dir-card-desc" title="' + ldEsc(desc) + '">' + ldEsc(desc) + '</span>' : '') + '</span></label>';
}
function renderSpaceRepos() {
  var project = tkProjectById(form.spaceId);
  if (!project) return '';
  var list = buildRepoList(project, form.wsId || '');
  var rows = buildOrderedRepos(list);
  if (!rows.length) return '';
  return '<div class="ld-form-field"><label class="ld-form-label">代码仓库（' + rows.length + '）</label><div class="ld-spacedir-repos">'
    + rows.map(function (r) {
      var primary = r.key === list.defaultRepo || rows.length === 1;
      var target = ldEnvironmentId({ repo: r.repo, baseBranch: r.baseBranch, name: r.name, spaceId: form.spaceId, workspaceId: form.wsId || '' });
      var perm = ldRepoPermission(target);
      var stateCls = perm.ready ? 'is-ready' : perm.key === 'unchecked' ? 'is-pending' : 'is-warn';
      return '<div class="ld-spacedir-repo-row">'
        + '<div class="ld-spacedir-repo-main">'
        + '<div class="ld-spacedir-repo-head"><strong>' + ldEsc(r.name || r.repo) + '</strong>'
        + (primary ? '<span class="ld-spacedir-primary">主仓库</span>' : '')
        + '<span class="ld-spacedir-branch">' + ldEsc(r.baseBranch || 'main') + '</span></div>'
        + '<div class="ld-spacedir-repo-url" title="' + ldEsc(r.repo) + '">' + ldEsc(r.repo) + '</div>'
        + '</div>'
        + '<span class="ld-spacedir-repo-state ' + stateCls + '">' + ldEsc(perm.label) + '</span>'
        + '</div>';
    }).join('')
    + '</div></div>';
}
function render() {
  if (!form) return;
  var dirLocked = !!form.dirBusy;
  var customDesc = ldNormalizeDirPath(form.customPath) || '输入或选择已有项目目录';
  $('#ldSpaceDirBody').innerHTML = renderSpaceRepos()
    + '<div class="ld-form-field"><label class="ld-form-label">本机代码目录</label><div class="ld-dir-cards" role="radiogroup" aria-label="本机目录">'
    + card('default', '默认目录', form.defaultPath, dirLocked) + card('custom', '自定义目录', customDesc, dirLocked) + '</div>'
    + (form.mode === 'custom'
      ? '<div class="ld-dir-custom-row">'
        + '<input type="text" class="ld-input ld-dir-path-input" id="ldSpaceDirPath" aria-label="自定义目录路径" placeholder="' + ldEsc(ldDirPlaceholder()) + '" value="' + ldEsc(form.customPath) + '" spellcheck="false" autocomplete="off"' + (form.error ? ' aria-invalid="true"' : '') + (dirLocked ? ' disabled' : '') + '>'
        + '<button type="button" class="ld-btn ld-dir-browse-btn" data-ld-spacedir-browse aria-expanded="' + (form.pickerOpen ? 'true' : 'false') + '"' + (dirLocked ? ' disabled' : '') + '>选择文件夹</button>'
        + '</div>'
        + (form.pickerOpen && !dirLocked
          ? '<div class="ld-dir-picker-panel" role="group" aria-label="可选演示文件夹">'
            + sampleDirs().map(function (path, index) {
              return '<button type="button" class="ld-btn" data-ld-spacedir-folder="' + index + '" title="' + ldEsc(path) + '"'
                + (ldSameDirPath(path, form.customPath) ? ' disabled' : '') + '>' + ldEsc(path) + '</button>';
            }).join('') + '</div>'
          : '')
      : '')
    + (dirLocked ? '<p class="ld-form-hint">' + ldEsc(form.dirBusy) + '（仍可调整下方自动清理开关）</p>' : '')
    + '</div>'
    + '<div class="ld-spacedir-cleanup-row">'
    + '<div class="ld-spacedir-cleanup-meta"><strong>任务完成或取消后自动清理本机 worktree</strong><span>仅清理干净工作区，有未提交改动或被占用时不强删；仅对当前设备生效</span></div>'
    + '<button type="button" role="switch" aria-checked="' + (form.autoCleanWorktree ? 'true' : 'false') + '" aria-label="任务完成或取消后自动清理本机 worktree" class="ld-spacedir-switch' + (form.autoCleanWorktree ? ' is-on' : '') + '" data-ld-spacedir-autoclean><span class="ld-spacedir-switch-thumb" aria-hidden="true"></span></button>'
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
function submit() {
  var path = selectedPath(), error = ldCheckSpaceDir(form.spaceId, form.wsId, path) || ldBindSpaceDir(form.spaceId, form.wsId, path, form.mode === 'custom' ? 'existing' : 'auto', form.autoCleanWorktree);
  if (error) { form.error = error; render(); return; }
  var done = form.onDone, changed = !!form.current;
  close();
  toast(changed ? '本机设置已保存' : '空间已初始化', 'success');
  if (done) done();
}

export function initSpaceDirDialog() {
  var overlay = $('#ldSpaceDirOverlay');
  if (!overlay) return;
  overlay.addEventListener('click', function (e) {
    var t = e.target;
    if (!(t instanceof Element) || !form) return;
    if (t === overlay || t.closest('[data-ld-spacedir-close]')) { close(); return; }
    if (t.closest('[data-ld-spacedir-browse]') && !form.dirBusy) { form.pickerOpen = !form.pickerOpen; render(); return; }
    var folder = t.closest('[data-ld-spacedir-folder]');
    if (folder && !form.dirBusy) {
      var picked = sampleDirs()[folder.dataset.ldSpacedirFolder];
      if (!picked) return;
      form.customPath = picked; form.pickerOpen = false; form.error = '';
      render();
      $('#ldSpaceDirPath')?.focus();
      return;
    }
    if (t.closest('[data-ld-spacedir-autoclean]')) { form.autoCleanWorktree = !form.autoCleanWorktree; render(); return; }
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
