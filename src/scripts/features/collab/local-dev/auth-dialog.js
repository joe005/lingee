import { $ } from '../../../core/dom.js';
import { toast } from '../../../core/toast.js';
import { ldPlatformLogo } from './ui.js';
import { ldAuthFor, ldAuthUser, ldEsc, ldFindLocalCred, ldHide, ldHostPlatform, ldMine, ldRecordChecks, ldRefresh, ldSaveAuthEntry, ldShow, ldTokenPage, ldVisible } from './core.js';

/* 本地开发 · 登录 / 添加 Git 账号弹窗（#ldAuthOverlay）。设置页、空间表单与任务对话共用。
   一期只用访问令牌（浏览器登录待平台授权应用就绪后接入）。
   从空间或账号行打开时平台已知；host 为空时是「添加账号」：选金蝶 GitLab / GitHub / Gitee / 其他 GitLab，其他 GitLab 填写平台地址。
   任何位置带 data-ld-auth-open="<主机>" 的按钮都由这里打开，data-ld-auth-add 打开添加账号。 */
var authHost = '';
var authOnSaved = null;
var authCustom = false;
var authPlatform = 'KDGitLab';
var authRun = 0;
var LD_KD_GITLAB = 'git.kingdee.com';
var LD_KD_GITLAB_CODE = 'code.kingdee.com/gitlab';
var LD_KD_GITLAB_LEGACY = 'gitlab.kingdee.com';
var LD_KD_GITLAB_HOSTS = [LD_KD_GITLAB, LD_KD_GITLAB_CODE, LD_KD_GITLAB_LEGACY];
var LD_HOST_SCHEMES = {
  'git.kingdee.com':'https',
  'code.kingdee.com/gitlab':'http',
  'gitlab.kingdee.com':'https',
  'github.com':'https',
  'gitee.com':'https',
};
var authKdHost = LD_KD_GITLAB;
/* 获取访问令牌的步骤：先点「去平台创建」打开已预填名称和权限的令牌页，按平台显示；常显在令牌输入框下方 */
var LD_TOKEN_GUIDE = {
  GitHub:['点上方「去平台创建」，在打开的 GitHub 页面登录', '权限已自动勾选好（repo），直接点页面底部的「Generate token」', '如果你的仓库属于公司组织，还要在新令牌旁点「Configure SSO」并授权该组织，否则代码推送不上去', '复制生成的令牌（离开页面后就看不到了），粘贴到上方输入框'],
  GitLab:['点上方「去平台创建」，在打开的 {host} 页面登录', '名称和权限已自动填好（read_user、read_repository、write_repository），选一个到期时间后点「Create personal access token」', '复制生成的令牌（离开页面后就看不到了），粘贴到上方输入框'],
  Gitee:['点上方「去平台创建」，在打开的 Gitee 私人令牌页登录', '点「生成新令牌」，勾选 user_info、projects 后提交', '复制生成的令牌（离开页面后就看不到了），粘贴到上方输入框'],
};
var LD_PLATFORM_LABELS = { KDGitLab:'金蝶 GitLab', GitHub:'GitHub', Gitee:'Gitee', GitLab:'其他 GitLab' };
var LD_PLATFORM_HOSTS = { GitHub:'github.com', Gitee:'gitee.com' };
var LD_HOST_RE = /^[a-z0-9-]+(\.[a-z0-9-]+)+(:\d+)?(\/[a-z0-9._-]+)*$/i;
function isKdGitLabHost(host) { return LD_KD_GITLAB_HOSTS.includes(String(host || '').toLowerCase()); }
function normalizeCustomHost(raw) {
  return String(raw || '').trim()
    .replace(/^https?:\/\//i, '')
    .replace(/[?#].*$/, '')
    .replace(/\.git\/?$/i, '')
    .replace(/\/+$/, '')
    .toLowerCase();
}
function ldHostScheme(host) {
  if (authCustom && authPlatform === 'GitLab') return /^http:\/\//i.test(String($('#ldAuthHost')?.value || '').trim()) ? 'http' : 'https';
  return LD_HOST_SCHEMES[String(host || '').toLowerCase()] || 'https';
}
function ldFullHostUrl(host) { return host ? ldHostScheme(host) + '://' + host : ''; }
function ldAuthHostValue() {
  if (!authCustom) return authHost;
  if (authPlatform === 'KDGitLab') return authKdHost;
  if (LD_PLATFORM_HOSTS[authPlatform]) return LD_PLATFORM_HOSTS[authPlatform];
  return normalizeCustomHost($('#ldAuthHost').value);
}
function ldAuthPlatformValue() { return authCustom ? (authPlatform === 'KDGitLab' ? 'GitLab' : authPlatform) : ldHostPlatform(authHost); }
/* 已知平台（从账号卡片、空间进入）时平台下拉按主机带出并锁定 */
function ldPlatformOption(host) {
  if (isKdGitLabHost(host)) return 'KDGitLab';
  var platform = ldHostPlatform(host);
  return platform === 'GitHub' || platform === 'Gitee' ? platform : 'GitLab';
}
export function ldOpenAuth(host, onSaved) {
  authHost = host || '';
  authCustom = !host;
  authPlatform = authCustom ? 'KDGitLab' : ldPlatformOption(host);
  authKdHost = isKdGitLabHost(host) ? String(host).toLowerCase() : LD_KD_GITLAB;
  authRun++;
  authOnSaved = onSaved || null;
  $('#ldAuthToken').value = '';
  $('#ldAuthTitle').textContent = authCustom ? '添加 Git 账号' : '登录 Git 账号';
  $('#ldAuthPlatform').disabled = !authCustom;
  toggleAuthPlatformMenu(false);
  renderAuthPlatform();
  setAuthError('');
  setAuthBusy(false);
  ldShow('#ldAuthOverlay');
  setTimeout(function () { (authCustom ? $('#ldAuthPlatform') : $('#ldAuthToken')).focus(); }, 0);
}
/* 「平台域名」一栏：金蝶 GitLab 在 git.kingdee.com、code.kingdee.com/gitlab、gitlab.kingdee.com 间切换（不可自由输入）；
   GitHub/Gitee 与锁定态只读显示主机地址；其他 GitLab 可填写平台地址（支持子路径） */
function renderKdPresets(show) {
  var wrap = $('#ldAuthKdPresets');
  if (!wrap) return;
  wrap.hidden = !show;
  if (!show) return;
  wrap.innerHTML = LD_KD_GITLAB_HOSTS.map(function (host) {
    var on = host === authKdHost;
    var url = ldFullHostUrl(host);
    return '<button type="button" class="ld-host-chip' + (on ? ' is-on' : '') + '" role="radio" aria-checked="' + on + '" data-ld-auth-kd-host="' + ldEsc(host) + '">'
      + '<span class="ld-host-chip-text" title="' + ldEsc(url) + '">' + ldEsc(url) + '</span>'
      + '<span class="ld-host-chip-dot" aria-hidden="true"></span></button>';
  }).join('');
}
function renderAuthPlatform() {
  var editable = authCustom && authPlatform === 'GitLab';
  var showPresets = authCustom && authPlatform === 'KDGitLab';
  $('#ldAuthPlatformText').textContent = LD_PLATFORM_LABELS[authPlatform];
  $('#ldAuthPlatformLogo').innerHTML = ldPlatformLogo(authPlatform, 20);
  renderKdPresets(showPresets);
  var host = $('#ldAuthHost');
  host.hidden = showPresets;
  host.readOnly = !editable;
  if (showPresets) host.value = ldFullHostUrl(authKdHost);
  else if (!editable) host.value = ldFullHostUrl(ldAuthHostValue());
  else if (LD_HOST_SCHEMES[normalizeCustomHost(host.value)] || / · /.test(host.value)) host.value = '';
  host.placeholder = editable ? '填写平台地址，如 https://git.example.com' : '';
  renderAuthHint();
  renderAuthGuide();
}
/* 令牌登录后写入系统 Git 凭据库（git credential approve），终端和智能体里的 Git 操作都能用；
   系统里这个主机已有凭据（本机原有的或之前登录的）会被新令牌覆盖，提前说明 */
function renderAuthHint() {
  var host = ldAuthHostValue();
  var known = LD_HOST_RE.test(host) ? ldAuthFor(host) : null;
  var local = LD_HOST_RE.test(host) ? ldFindLocalCred(host) : null;
  var text = '登录后令牌会写入系统 Git 凭据库，终端和智能体里的 Git 操作都能使用';
  if (known || local) text += '；系统里已有 ' + host + ' 的凭据' + (known ? '（' + ldAuthUser(known) + '）' : '') + '，登录后会被这个令牌覆盖';
  $('#ldAuthHint').textContent = text;
}
/* 平台下拉：与空间表单里的 Git 账号下拉同一套样式，当前项打勾 */
function toggleAuthPlatformMenu(open) {
  var menu = $('#ldAuthPlatformMenu');
  if (!menu) return;
  if (open) {
    menu.innerHTML = Object.keys(LD_PLATFORM_LABELS).map(function (key) {
      var on = key === authPlatform;
      return '<button type="button" class="ld-select-item' + (on ? ' is-on' : '') + '" role="option" aria-selected="' + on + '" data-ld-auth-platform="' + key + '"><span class="ld-select-opt">' + ldPlatformLogo(key, 20) + '<span>' + LD_PLATFORM_LABELS[key] + '</span></span>'
        + (on ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>' : '') + '</button>';
    }).join('');
  }
  menu.hidden = !open;
  $('#ldAuthPlatform').setAttribute('aria-expanded', String(!!open));
}
function renderAuthGuide() {
  var rawHost = ldAuthHostValue();
  var guideHost = rawHost ? ldFullHostUrl(rawHost) : '平台地址';
  $('#ldAuthGuideSteps').innerHTML = (LD_TOKEN_GUIDE[ldAuthPlatformValue()] || LD_TOKEN_GUIDE.GitLab).map(function (step) {
    return '<li>' + ldEsc(step.replace('{host}', guideHost)) + '</li>';
  }).join('');
}
function setAuthError(text) {
  var el = $('#ldAuthError');
  el.textContent = text;
  el.hidden = !text;
  $('#ldAuthToken').setAttribute('aria-invalid', text ? 'true' : 'false');
}
function setAuthBusy(busy) {
  var btn = $('#ldAuthSubmit');
  btn.disabled = busy;
  btn.textContent = busy ? '验证中…' : '验证并登录';
}
function submitAuth() {
  var host = ldAuthHostValue();
  var token = $('#ldAuthToken').value.trim();
  if (authCustom && !LD_HOST_RE.test(host)) { setAuthError('请填写正确的平台地址，如 git.kingdee.com'); $('#ldAuthHost').focus(); return; }
  if (!token) { setAuthError('请填写访问令牌'); $('#ldAuthToken').focus(); return; }
  if (ldMine().gitMissing) { setAuthError('本机没有安装 Git，无法把令牌写入系统凭据库，请先安装 Git 后再登录'); return; }
  setAuthError('');
  setAuthBusy(true);
  var run = ++authRun;
  setTimeout(function () {
    if (run !== authRun || !ldVisible('#ldAuthOverlay')) return;
    setAuthBusy(false);
    /* 演示校验：过短视为格式错误；含 expired / bad 视为无效；含 readonly / norole / sso（GitHub）的令牌能保存，
       推送校验（push --dry-run）时才发现问题 */
    if (token.length < 8) { setAuthError('令牌格式不正确'); return; }
    if (/expired|bad/i.test(token)) { setAuthError('令牌无效或已过期，请重新创建'); return; }
    var pushIssue = /readonly/i.test(token) ? 'scope' : /norole/i.test(token) ? 'role' : /sso/i.test(token) && ldAuthPlatformValue() === 'GitHub' ? 'sso' : '';
    saveAuth(host, { platform:ldAuthPlatformValue(), source:'token', pushIssue:pushIssue });
  }, 700);
}
function saveAuth(host, entry) {
  var rechecked = ldSaveAuthEntry(host, entry);
  var done = authOnSaved;
  ldHide('#ldAuthOverlay');
  authOnSaved = null;
  /* 登录后只重新检测这个平台及其空间 */
  ldRecordChecks(host);
  toast('登录成功' + (rechecked ? '，已重新校验 ' + rechecked + ' 个空间的推送权限' : ''), 'success');
  ldRefresh();
  if (done) done();
}

function closeAuth() { ldHide('#ldAuthOverlay'); authOnSaved = null; }
export function initAuthDialog() {
  if (!$('#ldAuthOverlay')) return;
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!(t instanceof Element)) return;
    if (t.closest('[data-ld-auth-close]') || t.id === 'ldAuthOverlay') { closeAuth(); return; }
    if (t.closest('#ldAuthPlatform')) { if (authCustom) toggleAuthPlatformMenu($('#ldAuthPlatformMenu').hidden); return; }
    var kdPick = t.closest('[data-ld-auth-kd-host]');
    if (kdPick) {
      authKdHost = kdPick.getAttribute('data-ld-auth-kd-host');
      setAuthError('');
      renderAuthPlatform();
      $('#ldAuthKdPresets [data-ld-auth-kd-host="' + authKdHost + '"]')?.focus();
      return;
    }
    var platformPick = t.closest('[data-ld-auth-platform]');
    if (platformPick) {
      authPlatform = platformPick.getAttribute('data-ld-auth-platform');
      toggleAuthPlatformMenu(false);
      setAuthError('');
      renderAuthPlatform();
      $('#ldAuthPlatform').focus();
      if (authPlatform === 'GitLab') $('#ldAuthHost').focus();
      return;
    }
    if (!t.closest('#ldAuthPlatformWrap') && !$('#ldAuthPlatformMenu').hidden) toggleAuthPlatformMenu(false);
    if (t.closest('#ldAuthSubmit')) { submitAuth(); return; }
    if (t.closest('#ldAuthCreate') && !LD_HOST_RE.test(ldAuthHostValue())) { setAuthError('请先填写正确的平台地址，如 git.kingdee.com'); $('#ldAuthHost').focus(); return; }
    if (t.closest('#ldAuthCreate')) {
      /* 原型在新标签页打开真实的令牌创建页；桌面客户端里用系统浏览器打开 */
      var tokenPlatform = ldAuthPlatformValue();
      var tokenHost = ldAuthHostValue();
      window.open(ldTokenPage(tokenPlatform, tokenHost, ldHostScheme(tokenHost)), '_blank', 'noopener');
      toast(tokenPlatform === 'Gitee' ? '已打开 Gitee 令牌页，请勾选 user_info、projects 后生成' : '已打开令牌创建页，名称和权限已预填');
      return;
    }
    var authOpen = t.closest('[data-ld-auth-open]');
    if (authOpen) { ldOpenAuth(authOpen.getAttribute('data-ld-auth-open'), null); return; }
    if (t.closest('[data-ld-auth-add]')) ldOpenAuth('', null);
  });
  document.addEventListener('input', function (e) {
    if (e.target instanceof HTMLElement && (e.target.id === 'ldAuthHost' || e.target.id === 'ldAuthToken')) setAuthError('');
    if (e.target instanceof HTMLElement && e.target.id === 'ldAuthHost') { renderAuthHint(); renderAuthGuide(); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target instanceof HTMLElement && e.target.id === 'ldAuthHost') { e.preventDefault(); $('#ldAuthToken').focus(); return; }
    if (e.key === 'Enter' && e.target instanceof HTMLElement && e.target.id === 'ldAuthToken') { e.preventDefault(); submitAuth(); return; }
    if (e.key === 'Escape' && ldVisible('#ldAuthOverlay')) {
      e.stopPropagation();
      if (!$('#ldAuthPlatformMenu').hidden) { toggleAuthPlatformMenu(false); $('#ldAuthPlatform').focus(); return; }
      closeAuth();
    }
  }, true);
}
