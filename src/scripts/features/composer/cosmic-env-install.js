import '../../../styles/parts/cosmic-env-install.css';
import { $, $$, focusAtEnd } from '../../core/dom.js';
import { toast } from '../../core/toast.js';
import { input, viewChat } from '../../core/view.js';
import { selectApp } from '../attach-app.js';
import { syncTogglePreviewBtn } from '../chat.js';
import { registerSimulatedCosmicEnv } from '../env.js';
import { localEnvironmentTemplate } from '../cosmic-capabilities.js';
import { clearPick } from '../expert/store.js';
import { renderExpertChips, renderModeTag } from '../expert/chips.js';
import { appendAssistantMessage, appendUserMessage, escapeHtml, messagesList, refreshSend, scrollChatBottom } from './messages.js';
import { hideAskQuestion, showAskQuestion } from './ask-question.js';
import { completedInstallProcess, createInstallRun, getInstallPollDelay, installProgressHtml, pollInstallRun, restoreInstallRun } from './cosmic-env-install-progress.js';
import { openChatSession } from './session-open.js';
import { activeSessionId, chatSessions, createChatSession, isMyChatSession, renderChatSessions, saveChatSessions } from './sessions.js';
import { appendTurnProcess } from './turn-process.js';

const environmentName = '本地环境';
const environmentUrl = 'http://localhost:8888/ierp';
const managementUrl = 'http://localhost:8999';
const legacyEnvironmentUrl = 'http://localhost:8080/ierp';
const portSummary = '应用服务 8888 · 管理中心 8999 · ZooKeeper 2188';
const installDir = '~/Kingdee/CosmicDev';
const localDatabase = '127.0.0.1:5432';
const remoteDatabase = '192.0.2.18:5432';
const samplePhone = '138****0000';
const guide = 'https://vip.kingdee.com/knowledge/903751127332822016';
const initializationGuides = [
  ['临时许可申请与导入', 'https://vip.kingdee.com/link/s/Z2MG1'],
  ['账号及权限分配', 'https://vip.kingdee.com/link/s/c7IqQ'],
  ['开发商标识申请与上传', 'https://vip.kingdee.com/link/s/ZPmMd'],
];
const defaultPrompt = localEnvironmentTemplate.prompt;
const actionsByPhase = {
  database: [['local', '使用本机数据库'], ['remote', '使用远程数据库'], ['cancel', '跳过']],
  connection: [['default', '使用默认连接'], ['cancel', '跳过']],
  directory: [['default', '使用默认安装目录'], ['cancel', '跳过']],
  administrator: [['default', '使用默认手机号'], ['cancel', '跳过']],
  confirm: [['confirm', '确认安装'], ['database', '修改配置'], ['cancel', '跳过']],
  done: [['use', '使用此环境']],
  cancelled: [['retry', '重新开始']],
};
const questions = {
  database: '使用哪个 PostgreSQL 数据库？',
  connection: '远程 PostgreSQL 使用哪个地址？',
  directory: '苍穹环境安装到哪个目录？',
  administrator: '使用哪个手机号初始化管理员？',
  confirm: '确认创建环境并开始在线安装？',
};
const optionDescriptions = {
  local: '使用这台 Mac 上已经运行的 PostgreSQL。',
  remote: '使用其他机器上已有的 PostgreSQL。',
  confirm: '按上方配置创建环境，并在线下载和安装所需组件。',
  database: '返回配置，从数据库选择重新开始。',
};
const pendingProcessText = {
  checking:'正在检查 Mac 的硬件、服务端口和本地苍穹环境。',
  preflight:'正在验证 PostgreSQL 连接与服务端口，并检查环境创建配置。',
  installing:'正在调用定制开发工具箱，创建环境、安装组件并验证开发连接。',
};
const timers = new Map();

function activeInstallSession() {
  return chatSessions.find(session => session.id === activeSessionId && session.cosmicEnvInstall && isMyChatSession(session));
}

function addText(state, text) {
  state.blocks.push({ text });
}

function addTool(state, title, text) {
  state.blocks.push({ title, text });
}

function renderDeliveryReport(state) {
  const usesLocalDatabase = state.database !== 'remote';
  const databaseSource = usesLocalDatabase ? '本机' : '远程';
  const databaseNote = usesLocalDatabase
    ? '本次沿用本机已有的 PostgreSQL 12.18。连接检查确认最大连接数满足至少 1000 的要求，原数据库配置保持不变。'
    : '本次沿用配置中指定的远程 PostgreSQL，连接验证通过，原数据库配置保持不变。';
  const appUrl = state.environmentUrl === environmentUrl ? environmentUrl : legacyEnvironmentUrl;
  const reportLink = (url, label = url) => '<a href="' + url + '" target="_blank" rel="noopener noreferrer">' + label + '</a>';
  const rows = [
    ['环境名称', environmentName],
    ['版本', '<code>R202610.001</code>'],
    ['安装目录', '<code>' + escapeHtml(state.config.directory) + '</code>'],
    ['管理中心（MC）', state.environmentUrl ? '运行中 · ' + reportLink(managementUrl) : '运行中'],
    ['AI 套件服务', '运行中 · ' + reportLink(appUrl)],
    ['数据库', '连接正常 · ' + databaseSource + ' PostgreSQL · <code>' + escapeHtml(state.config.database) + '</code>'
      + (usesLocalDatabase ? '（<code>kd_local_4_mc</code>）' : '')],
    ['数据中心', '蓝海集团测试数据中心'],
    ['开发连接', '应用访问、数据中心与开发 API 验证通过'],
  ];
  return '<section class="cosmic-env-delivery markdown-content" aria-labelledby="cosmicEnvDeliveryTitle">'
    + '<h2 id="cosmicEnvDeliveryTitle">安装交付报告</h2>'
    + '<dl class="cosmic-env-summary">'
    + rows.map(([label, value]) => '<div><dt>' + label + '</dt><dd>' + value + '</dd></div>').join('')
    + '</dl>'
    + '<p>' + databaseNote + '</p>'
    + '<h3>默认登录账号</h3>'
    + '<ol>'
    + '<li><strong>管理中心（MC）</strong>　账号 <code>admin</code>，初始密码 <code>Kdadmin001</code>。</li>'
    + '<li><strong>AI 套件</strong>：管理员账号 <code>administrator</code>，初始密码 <code>123456</code>。首次登录需通过手机号接收短信来重置密码，接收短信的手机号就是本次填写的管理员手机号。</li>'
    + '</ol>'
    + '<h3>登录后需手动完成的初始化</h3>'
    + '<ol>' + initializationGuides.map(([label, url]) => '<li>' + reportLink(url, label) + '</li>').join('') + '</ol>'
    + '<p>请按顺序完成初始化，再开始应用开发。</p>'
    + '</section>';
}

// 兼容此前保存的会话记录，仅替换原型生成的旧状态文案。
function formatSavedInstallMessage(text) {
  return text
    .replace('这次会话使用模拟数据。', '')
    .replace(/^模拟设备：/u, '检测到设备：')
    .replace(' 模拟连通。', ' 连接正常。')
    .replace('已取得模拟创建票据', '已取得创建票据')
    .replace('已通过模拟验证', '已通过验证');
}

function render(session) {
  const state = session.cosmicEnvInstall;
  const focused = messagesList.contains(document.activeElement)
    || $('#ldAskPanel')?.contains(document.activeElement);
  messagesList.replaceChildren();
  let response;
  let tools = [];
  for (const [index, block] of state.blocks.entries()) {
    if (block.user) {
      appendUserMessage(block.user.replace(/^(使用管理员手机号 \d{3}\*{4}\d{4})（示例）$/u, '$1'), block.skill ? { skill:block.skill } : null);
      response = null;
      continue;
    }
    response ||= appendAssistantMessage(null);
    if (block.title) {
      tools.push({ kind:'tool', name:block.title, text:'　' + formatSavedInstallMessage(block.text) });
      if (!state.blocks[index + 1]?.title) {
        appendTurnProcess(response, [{ tools }], { instant:true, durationMs:1000 });
        tools = [];
      }
    } else {
      const paragraph = document.createElement('p');
      paragraph.className = 'ld-msg-text';
      paragraph.textContent = formatSavedInstallMessage(block.text);
      response.append(paragraph);
    }
  }
  response ||= appendAssistantMessage(null);
  if (pendingProcessText[state.phase]) {
    appendTurnProcess(response, [{ say:pendingProcessText[state.phase] }], { pending:true });
  } else if (state.phase === 'done') {
    const process = completedInstallProcess(state.run);
    if (process) appendTurnProcess(response, process.steps, { instant:true, durationMs:process.durationMs });
  }
  const progressContent = state.run && ['installing', 'done'].includes(state.phase) && installProgressHtml(state.run, state.phase);
  if (progressContent) {
    const progress = document.createElement('section');
    progress.id = 'cosmicInstallProgress';
    progress.className = 'cosmic-install-progress';
    progress.setAttribute('aria-label', '环境安装进度');
    progress.innerHTML = progressContent;
    response.append(progress);
  }
  if (state.phase === 'confirm') {
    const rows = [
      ['环境名称', environmentName], ['类型与产品', '开发环境 · 金蝶 AI 套件'], ['安装方式', '在线安装 · 自动下载管理中心与金蝶 AI 套件'],
      ['安装目录', state.config.directory], ['数据库', (state.database === 'remote' ? '远程' : '本机') + ' PostgreSQL · ' + state.config.database + '（连接检查通过）'],
      ['服务端口', portSummary], ['管理员手机号', defaultConfigValue(state, 'administrator')],
    ];
    response.insertAdjacentHTML('beforeend', '<dl class="cosmic-env-summary">'
      + rows.map(([name, value]) => '<div><dt>' + escapeHtml(name) + '</dt><dd>' + escapeHtml(value) + '</dd></div>').join('')
      + '</dl>');
  } else if (state.phase === 'done') {
    response.insertAdjacentHTML('beforeend', renderDeliveryReport(state));
  }
  const actions = actionsByPhase[state.phase] || [];
  const guideLink = state.phase === 'done'
    ? '<a class="ld-btn cosmic-env-guide" href="' + guide + '" target="_blank" rel="noopener noreferrer">安装指南</a>' : '';
  if (actions.length && !questions[state.phase]) {
    response.insertAdjacentHTML('beforeend', '<div class="ld-msg-actions">'
      + actions.map(([action, label], index) => '<button type="button" class="ld-btn' + (index === 0 ? ' ld-btn--primary' : '')
        + '" data-cosmic-env-action="' + action + '">' + label + '</button>').join('')
      + guideLink + '</div>');
  }
  const panel = renderInstallQuestion(session, actions);
  if (focused && !panel) ($('[data-cosmic-env-action]', response) || $('#chatInput')).focus();
  scrollChatBottom();
  return panel;
}

function renderInstallQuestion(session, actions) {
  const phase = session.cosmicEnvInstall.phase;
  if (!questions[phase]) {
    hideAskQuestion(session.id);
    return null;
  }
  const choices = actions.filter(([action]) => action !== 'cancel');
  return showAskQuestion(session.id, {
    key:phase,
    title:questions[phase],
    submitOnSelect:phase !== 'confirm',
    defaultIndex:phase === 'confirm' ? 0 : undefined,
    options:choices.map(([action, label]) => ({
      label:action === 'confirm' ? '开始安装' : label,
      desc:action === 'default' ? defaultConfigValue(session.cosmicEnvInstall, phase) : optionDescriptions[action],
      rec:action === 'local' || action === 'default',
    })),
    cancelLabel:'跳过',
    onAnswer:index => afterAction(session, choices[index][0]),
    onCancel:() => afterAction(session, 'cancel'),
    onCustom:text => {
      if (['connection', 'directory', 'administrator'].includes(phase)) return applyConfigAnswer(session, text);
      if (!afterAction(session, installAction(text), text)) {
        return phase === 'database'
          ? '请输入「本机」或「远程」，也可以直接选择上方选项。'
          : '请输入「确认安装」或「修改配置」，也可以直接选择上方选项。';
      }
    },
  });
}

function update(session, progressOnly = false) {
  const state = session.cosmicEnvInstall;
  const opening = session.exchanges[0];
  opening.waiting = !!questions[state.phase];
  opening.done = ['done', 'cancelled'].includes(state.phase);
  saveChatSessions();
  if (!progressOnly) renderChatSessions();
  if (session.id === activeSessionId && !viewChat.classList.contains('hidden')) {
    const progress = progressOnly && $('#cosmicInstallProgress');
    if (progress) progress.innerHTML = installProgressHtml(state.run, state.phase);
    else render(session);
  }
  advance(session);
}

function advance(session) {
  const state = session.cosmicEnvInstall;
  if (timers.has(session.id) || !['checking', 'preflight', 'installing'].includes(state.phase)) return;
  const delay = state.phase === 'installing' ? getInstallPollDelay(state.run) : 1000;
  const timer = setTimeout(() => {
    timers.delete(session.id);
    if (!chatSessions.includes(session)) return;
    if (state.phase === 'checking') {
      addTool(state, '定制开发工具箱 MCP · 本机预检', '检测到设备：MacBook Pro · Apple M4 · macOS。已检查内存、磁盘、启动阻塞项和现有环境。未发现运行中的苍穹环境。');
      addText(state, '本机预检已完成，可以创建开发环境。先选择用于初始化环境的 PostgreSQL。');
      state.phase = 'database';
      update(session);
      return;
    }
    if (state.phase === 'preflight') {
      const databaseCheck = state.database === 'remote' ? '' : '本机 PostgreSQL 12.18 的最大连接数满足至少 1000 的要求。';
      addTool(state, '验证数据库与服务端口', 'PostgreSQL ' + state.config.database + ' 连接正常。' + databaseCheck + portSummary + ' 可用。');
      addTool(state, '创建环境预检', '配置已核对，已取得创建票据，等待最终确认。');
      addText(state, '数据库和端口检查已通过。确认后将先创建环境，再启动在线安装。');
      state.phase = 'confirm';
      update(session);
      return;
    }
    state.phase = pollInstallRun(state.run);
    if (state.phase === 'done') {
      addText(state, '安装已完成，应用服务和开发连接已通过验证。点击「使用此环境」回到新会话，选择要开发的苍穹应用。');
    }
    update(session, state.phase === 'installing');
  }, delay);
  timers.set(session.id, timer);
}

function defaultConfigValue(state, phase) {
  if (phase === 'connection') return state.config.database || remoteDatabase;
  if (phase === 'directory') return state.config.directory || installDir;
  return (state.config.phone || samplePhone).replace(/（示例）$/u, '');
}

function applyConfigAnswer(session, inputValue) {
  const state = session.cosmicEnvInstall;
  const phase = state.phase;
  const value = inputValue || defaultConfigValue(state, phase);
  if (phase === 'connection') {
    const parts = /^([a-z0-9][a-z0-9.-]*):([0-9]{1,5})$/iu.exec(value);
    if (!parts || Number(parts[2]) < 1 || Number(parts[2]) > 65535) return '请输入主机和端口，例如 192.0.2.18:5432。';
    state.config.database = value;
    state.phase = 'directory';
    state.blocks.push({ user:'使用数据库地址 ' + value });
  } else if (phase === 'directory') {
    if (!/^(?:~\/|\/)[^\p{Script=Han}\r\n]+$/u.test(value)) return '请输入不含中文的绝对路径，例如 ~/Kingdee/CosmicDev。';
    state.config.directory = value;
    state.phase = 'administrator';
    state.blocks.push({ user:'安装到 ' + value });
  } else {
    if (inputValue && !/^1\d{10}$/.test(value)) return '请输入 11 位手机号，或选择默认手机号。';
    state.config.phone = inputValue ? value.slice(0, 3) + '****' + value.slice(-4) : value;
    state.phase = 'preflight';
    state.blocks.push({ user:'使用管理员手机号 ' + state.config.phone });
  }
  update(session);
}

function afterAction(session, action, answer) {
  const state = session.cosmicEnvInstall;
  const allowed = actionsByPhase[state.phase]?.find(([value]) => value === action);
  if (!allowed) return false;
  if (action === 'use') {
    const id = registerSimulatedCosmicEnv(environmentName, state.environmentUrl || legacyEnvironmentUrl);
    document.dispatchEvent(new CustomEvent('lingee:newtask-open', { detail:{ mode:'苍穹应用' } }));
    renderModeTag();
    /* 安装完成后回到默认关联的「采购管理」，不重置为未选择 */
    selectApp('采购管理');
    input.textContent = state.draft;
    refreshSend();
    focusAtEnd(input);
    document.dispatchEvent(new CustomEvent('lingee:env-select', { detail:{ id } }));
    return true;
  }
  if (action === 'default') {
    applyConfigAnswer(session);
    return true;
  }
  state.blocks.push({ user:answer || allowed[1] });
  switch (action) {
    case 'local':
    case 'remote':
      if (state.database !== action) state.config.database = action === 'local' ? localDatabase : remoteDatabase;
      state.database = action;
      state.phase = action === 'local' ? 'directory' : 'connection';
      break;
    case 'confirm':
      addText(state, '已确认配置。先提交环境创建操作，创建完成并通过安装预检后，再启动安装任务。');
      state.environmentUrl = environmentUrl;
      state.run = createInstallRun();
      state.phase = 'installing';
      break;
    case 'database':
      state.phase = 'database';
      break;
    case 'cancel':
      addText(state, '已跳过本次安装。需要时可以在这里重新开始。');
      state.phase = 'cancelled';
      break;
    case 'retry':
      addText(state, '我会重新检查本机环境。');
      state.phase = 'checking';
      break;
  }
  update(session);
  return true;
}

export function openCosmicEnvInstallSession(session) {
  const state = session.cosmicEnvInstall;
  state.config ??= { database:state.database === 'remote' ? remoteDatabase : localDatabase, directory:installDir, phone:samplePhone };
  if (state.phase === 'installing' || state.phase === 'failed') {
    state.run = restoreInstallRun(state.run);
    state.environmentUrl ??= environmentUrl;
    state.phase = 'installing';
  }
  clearPick();
  renderExpertChips();
  viewChat.classList.remove('preview-open');
  syncTogglePreviewBtn();
  $('#chatTaskQuestionPanel')?.remove();
  const chatInput = $('#chatInput');
  chatInput.textContent = '';
  $('#chatSendBtn').classList.remove('active');
  chatInput.contentEditable = 'true';
  chatInput.setAttribute('data-placeholder', '输入安装指令…');
  const panel = render(session);
  renderChatSessions();
  advance(session);
  if (!panel) chatInput.focus();
}

export function readCosmicInstallRequest(text) {
  const separator = text.lastIndexOf('\n\n');
  const prompt = separator < 0 ? text : text.slice(separator + 2).trim();
  if (!/^(?:请(?:帮我)?|帮我)?(?:安装|创建|搭建)(?:一个)?(?:苍穹)?(?:本地)?(?:开发)?环境[。！!]?$/u.test(prompt)) return null;
  return { prompt, draft:separator < 0 ? '' : text.slice(0, separator) };
}

export function startCosmicEnvInstall(prompt, draft = prompt ? '' : input.textContent, skill) {
  let session = chatSessions.find(row => row.cosmicEnvInstall && isMyChatSession(row)
    && !['done', 'cancelled'].includes(row.cosmicEnvInstall.phase));
  if (!session) {
    clearPick();
    session = createChatSession('安装本地环境', null);
    session.projectId = 'cosmic-app-dev';
    session.exchanges.push({ prompt:prompt || defaultPrompt, done:false });
    session.cosmicEnvInstall = {
      phase:'checking', config:{ database:localDatabase, directory:installDir, phone:samplePhone },
      draft,
      blocks:[{ user:prompt || defaultPrompt, skill }, { text:'我先通过定制开发工具箱检查这台 Mac 的机器条件、启动阻塞项和已有环境。' }],
    };
  } else if (draft.trim()) {
    session.cosmicEnvInstall.draft = draft;
  }
  saveChatSessions();
  openChatSession(session.id);
}

function installAction(text) {
  const answer = text.trim().replace(/[。！？!?]+$/u, '');
  if (/^(?:我想|我想要|请)?(?:使用|用|选|选择)?(?:本机|本地)(?:的)?(?:数据库|PostgreSQL)?$/iu.test(answer)) return 'local';
  if (/^(?:我想|我想要|请)?(?:使用|用|选|选择)?远程(?:的)?(?:数据库|PostgreSQL)?$/iu.test(answer)) return 'remote';
  const actions = {
    '确认':'confirm', '确认安装':'confirm', '开始安装':'confirm', '使用此环境':'use',
    '跳过':'cancel', '暂不安装':'cancel', '取消':'cancel', '修改配置':'database', '重新开始':'retry',
  };
  return Object.hasOwn(actions, answer) ? actions[answer] : '';
}

export function handleCosmicEnvInstallSend(text) {
  const session = activeInstallSession();
  if (!session) return false;
  if (!afterAction(session, installAction(text))) toast('请使用会话中当前可用的操作。');
  return true;
}

export function initCosmicEnvInstallChat() {
  document.addEventListener('lingee:cosmic-env-install', () => startCosmicEnvInstall());
  $$('.sub-item[data-session="cosmic-env-install"]').forEach(item => {
    item.addEventListener('click', event => {
      if (event.target.closest('.sub-more')) return;
      startCosmicEnvInstall('安装本地环境');
    });
  });
  viewChat.addEventListener('click', event => {
    const action = event.target.closest('[data-cosmic-env-action]')?.dataset.cosmicEnvAction;
    const session = action && activeInstallSession();
    if (session) afterAction(session, action);
  });
}
