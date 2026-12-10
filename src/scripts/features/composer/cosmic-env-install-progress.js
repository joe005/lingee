import { escapeHtml } from './messages.js';

const runVersion = 2;
const stages = [
  { title:'创建环境', events:[
    [650, 0, '创建操作已受理，正在查询结果。'],
    [750, 0, '已创建「本地环境」，状态为待安装。安装预检通过，开始在线安装。'],
  ] },
  { title:'下载组件', events:[
    [650, 3, '安装任务开始下载管理中心和金蝶 AI 套件。'],
    [850, 5, '两个组件均在下载。'],
    [950, 9, '管理中心与金蝶 AI 套件持续下载，安装任务仍在运行。'],
    [950, 15, '管理中心首个资源包已完成，其他资源继续下载。'],
    [950, 22, '已有资源开始解压，其余组件仍在下载。'],
    [1050, 42, '组件下载完成，开始校验安装资源。'],
  ] },
  { title:'校验与解压', events:[
    [750, 54, '组件校验通过，继续解压至安装目录。'],
    [950, 65, '管理中心和金蝶 AI 套件解压完成。'],
  ] },
  { title:'初始化环境', events:[
    [850, 74, '正在写入服务配置，初始化 PostgreSQL 数据。'],
    [1050, 83, '初始化完成，已注册数据中心与管理员。'],
  ] },
  { title:'启动服务', events:[
    [850, 90, '正在启动管理中心和应用服务。'],
    [1000, 95, '服务已启动，等待本地访问检查。'],
  ] },
  { title:'验证开发连接', events:[
    [800, 98, '应用访问地址可达，数据中心加载正常。'],
    [900, 100, '开发 API 连通性检查通过，环境可以使用。'],
  ] },
];

export function createInstallRun() {
  return { version:runVersion, stage:0, event:0, progress:0, log:'正在提交环境创建操作。' };
}

export function restoreInstallRun(run) {
  return run?.version === runVersion ? run : createInstallRun();
}

export function getInstallPollDelay(run) {
  return stages[run.stage].events[run.event][0];
}

export function pollInstallRun(run) {
  const events = stages[run.stage].events;
  const [, progress, log] = events[run.event];
  run.progress = progress;
  run.log = log;
  run.event += 1;
  if (run.event === events.length) {
    run.stage += 1;
    run.event = 0;
  }
  return run.stage === stages.length ? 'done' : 'installing';
}

export function completedInstallProcess(run) {
  if (run?.version !== runVersion) return null;
  const completed = stages.slice(0, run.stage);
  return {
    steps: completed.map(({ title, events }) => ({
      tools: [{ kind:'tool', name:'工具箱 MCP · ' + title, text:'　' + events.at(-1)[2] }],
    })),
    durationMs: completed.reduce((total, { events }) =>
      total + events.reduce((duration, [delay]) => duration + delay, 0), 0),
  };
}

export function installProgressHtml(run, phase) {
  if (run.version !== runVersion) return '';
  const heading = phase === 'done' ? '安装验证完成' : stages[run.stage].title;
  const rows = stages.map((stage, index) => {
    const status = index < run.stage ? 'done' : index > run.stage ? 'queued' : 'installing';
    const labels = { done:'已完成', queued:'待执行', installing:'进行中' };
    return '<li data-status="' + status + '"' + (index === run.stage ? ' aria-current="step"' : '') + '>'
      + '<span>' + stage.title + '</span><span>' + labels[status] + '</span></li>';
  }).join('');
  const progress = '<div class="cosmic-install-meter"><span id="cosmicInstallMeterLabel">安装任务进度 '
    + run.progress + '%</span><progress aria-labelledby="cosmicInstallMeterLabel" max="100" value="'
    + run.progress + '"></progress></div>';
  return '<div class="cosmic-install-head"><strong>' + heading + '</strong></div>'
    + '<ol class="cosmic-install-steps">' + rows + '</ol>' + progress
    + '<p class="cosmic-install-log" role="status">' + escapeHtml(run.log.replace('演示数据中心', '数据中心')) + '</p>';
}
