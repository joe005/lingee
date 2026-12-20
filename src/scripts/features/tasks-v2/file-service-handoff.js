/* 阶段产物文件服务交接（US-2026-027753 / 并入 US-2026-043988 最小版）与版本管理对比（US-2026-043989） */
import { toast } from '../../core/toast.js';
import { tkAddTask, tkCurrentStageHandlerId, tkCurrentUserId, tkGetPerson, tkGetTaskArtifacts, tkGetTasks, tkSyncPeople, tkUpdateTask } from './data.js';
import { externalProjects, tkSetExternalProjects } from './data/external-projects.js';
import { artifactFileName, artifactFormat } from './page/artifacts.js';

const initialFileServiceDemo = new URLSearchParams(location.search).get('fileServiceDemo');

const BLACKLIST_EXTS = new Set(['exe', 'war', 'jar', 'sh', 'bat', 'py', 'php', 'jsp', 'asp']);
const NON_PREVIEW_EXTS = new Set(['doc', 'xls', 'ppt', 'rtf', 'zip', 'rar', '7z']);
const IMAGE_EXTS = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg']);
const TEXT_DIFF_EXTS = new Set(['md', 'markdown', 'txt', 'json', 'yaml', 'yml', 'csv', 'xml']);

function fileExt(artifact) {
  const name = artifact?.fileName || artifact?.name || artifact?.path || '';
  return name.includes('.') ? name.split('.').pop().toLowerCase() : '';
}

export function isCodeArtifact(artifact) {
  if (!artifact) return false;
  if (artifact.deliveryKind === 'code') return true;
  if (artifact.deliveryKind === 'file_service') return false;
  return artifact.type === '代码改动' || artifact.format === 'code';
}

export function isImageArtifact(artifact) {
  return IMAGE_EXTS.has(fileExt(artifact)) || artifact?.format === 'image';
}

export function isTextDiffArtifact(artifact) {
  if (!artifact || isCodeArtifact(artifact) || isImageArtifact(artifact)) return false;
  const ext = fileExt(artifact);
  return TEXT_DIFF_EXTS.has(ext) || artifactFormat(artifact) === 'md';
}

/* 区分应用运行预览（带 url 或 implementation-preview）与普通文件服务文档；
   老式二进制 Office、压缩包及出于同源安全限制的 .html 文档不可在线预览，仅提供下载。 */
export function artifactPreviewBlockReason(artifact) {
  if (!artifact || isCodeArtifact(artifact)) return '';
  if (artifact.url || artifact.id === 'implementation-preview') return '';
  const ext = fileExt(artifact);
  if (BLACKLIST_EXTS.has(ext)) return '受限格式（.' + ext + '），不支持保存到文件服务与在线预览';
  if (ext === 'html' || ext === 'htm') return '出于同源安全限制，HTML 文档暂不支持内嵌预览，请下载后在本地打开';
  if (['doc', 'xls', 'ppt', 'rtf'].includes(ext)) return '老式二进制 Office 格式（.' + ext + '）暂不支持在线预览，请下载后查看或转存为新版格式';
  if (NON_PREVIEW_EXTS.has(ext)) return '归档文件（.' + ext + '）暂不支持在线预览，请下载后解压查看';
  return '';
}

export function formatArtifactSize(bytes) {
  const n = Number(bytes);
  if (!Number.isFinite(n) || n <= 0) return '';
  if (n < 1024) return n + ' B';
  if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
  return (n / (1024 * 1024)).toFixed(1) + ' MB';
}

export function isArtifactSaveFailed(artifact) {
  return artifact?.saveStatus === 'failed';
}

export function isArtifactBlacklisted(artifact) {
  return BLACKLIST_EXTS.has(fileExt(artifact));
}

/* 收集指定阶段所有保存失败的文档产物 */
export function stageFailedArtifacts(task, stageId) {
  if (!task) return [];
  const targetStage = stageId || task.executionStageId;
  return tkGetTaskArtifacts(task).filter(a => (!targetStage || a.stageId === targetStage) && isArtifactSaveFailed(a));
}

export function taskHasFailedStageArtifacts(task, stageId) {
  return stageFailedArtifacts(task, stageId).length > 0;
}

/* 评审通过前阻断检查：存在保存失败文档时不允许向下流转 */
export function taskFileServiceApprovalError(task) {
  const failed = stageFailedArtifacts(task, task?.executionStageId);
  if (!failed.length) return '';
  return '尚有 ' + failed.length + ' 个阶段文档未保存到文件服务，待产出方重试补传后方可验收通过';
}

/* 将阶段所有文档产物导出单文件或模拟打包下载 */
export function serializeArtifactText(artifact) {
  if (!artifact) return '';
  if (typeof artifact.content === 'string') return artifact.content;
  const parts = ['# ' + (artifact.docTitle || artifact.fileName || artifact.type || '文档')];
  if (artifact.summary) parts.push('', artifact.summary);
  (artifact.sections || []).forEach(sec => {
    parts.push('', '## ' + sec.heading);
    (sec.blocks || []).forEach(b => {
      if (b.p) parts.push('', b.p);
      if (Array.isArray(b.ul)) parts.push(...b.ul.map(line => '- ' + line));
      if (Array.isArray(b.ol)) parts.push(...b.ol.map((line, i) => (i + 1) + '. ' + line));
      if (b.table?.rows) parts.push(...[b.table.head, ...b.table.rows].filter(Array.isArray).map(row => row.join(' | ')));
    });
  });
  return parts.join('\n');
}

function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function gitDocumentError(artifact) {
  if (artifact?.deliveryKind !== 'git-document') return '';
  if (artifact.gitError === 'denied') return '无权查看该文档，请向原仓库管理员申请权限。';
  if (artifact.gitError === 'offline') return '原仓库不可达，请检查仓库连接。';
  if (artifact.gitError === 'missing') return '原提交或文件已不存在，无法查看历史版本。';
  if (!artifact.repoName || !artifact.commit || !artifact.path) return '缺少原仓库、提交或文件路径，无法定位历史版本。';
  return '';
}

export function downloadSingleArtifact(artifact) {
  const error = gitDocumentError(artifact);
  if (error) { toast(error, 'warning'); return; }
  if (!artifact) return;
  if (isArtifactSaveFailed(artifact)) {
    toast('该文档尚未保存到文件服务，请先重试上传', 'warning');
    return;
  }
  const filename = artifact.fileName || artifactFileName(artifact, 'artifact');
  if (artifact.svgData) {
    triggerBlobDownload(new Blob([artifact.svgData], { type: 'image/svg+xml;charset=utf-8' }), filename);
  } else {
    triggerBlobDownload(new Blob([serializeArtifactText(artifact)], { type: 'text/plain;charset=utf-8' }), filename);
  }
  toast('已开始下载「' + filename + '」', 'success');
}

export function downloadStageArtifactsZip(task, stageName, artifacts) {
  const docs = (artifacts || []).filter(a => a.deliveryKind !== 'git-document' && !isCodeArtifact(a) && !isArtifactSaveFailed(a));
  if (!docs.length) {
    toast('当前阶段没有可打包下载的已保存文档', 'warning');
    return;
  }
  const manifest = [
    '# 阶段文档打包清单（原型模拟 ZIP 包）',
    '任务：' + (task?.code || '') + ' ' + (task?.title || ''),
    '阶段：' + (stageName || ''),
    '文件数：' + docs.length,
    '',
    ...docs.map(d => '- ' + (d.path || d.fileName || d.docTitle) + (d.size ? ' (' + formatArtifactSize(d.size) + ')' : '')),
  ].join('\n');
  const zipName = (task?.code || 'task') + '-' + (stageName || 'stage') + '-artifacts.zip';
  triggerBlobDownload(new Blob([manifest], { type: 'application/zip' }), zipName);
  toast('已打包下载 ' + docs.length + ' 个阶段文档（' + zipName + '）', 'success');
}

/* 失败文件重试上传 / 跨设备手动补传 */
export function retryStageArtifactUpload(taskId, artifactId, manualFile, rescan = false) {
  const task = tkGetTasks().find(row => row.id === Number(taskId));
  if (!task) return { ok: false, message: '任务不存在' };
  const list = (task.executionArtifacts || []).slice();
  const idx = list.findIndex(a => a.id === artifactId);
  if (idx < 0) return { ok: false, message: '未找到对应产物记录' };
  const target = list[idx];
  if (!isArtifactSaveFailed(target) || task.executionStageId !== target.stageId ||
      tkCurrentStageHandlerId(task) !== tkCurrentUserId() || !['blocked', 'in_review'].includes(task.status)) {
    return { ok: false, message: '仅当前处理人可处理本阶段失败项' };
  }
  if (rescan && !(target.demoRemoved && isArtifactBlacklisted(target))) {
    return { ok: false, message: '请先移出受限文件' };
  }
  if (manualFile && isArtifactBlacklisted(target)) return { ok: false, message: '请移出受限文件并重新扫描' };
  if (manualFile && (!manualFile.size || manualFile.size > 50 * 1024 * 1024)) {
    return { ok: false, message: '请选择非空且不超过 50 MB 的文件' };
  }
  if (manualFile && BLACKLIST_EXTS.has((manualFile.name.split('.').pop() || '').toLowerCase())) {
    return { ok: false, message: '所选文件命中受限扩展名黑名单，禁止上传到文件服务' };
  }
  if (!rescan && !manualFile && isArtifactBlacklisted(target)) {
    return { ok: false, message: '受限格式（.' + fileExt(target) + '）无法保存到文件服务，请改选合规文档或移至代码仓库走 Git' };
  }
  const nextName = manualFile?.name || target.fileName || target.docTitle;
  const nextSize = manualFile?.size || target.size || 245760;
  const nextSha = 'sha256:' + String(Date.now()).slice(-8) + 'a9c4';
  const nextFileRef = '19423182736458' + String(Date.now()).slice(-5) + '.' + (nextName.split('.').pop() || 'md');
  if (rescan) list.splice(idx, 1);
  else list[idx] = {
    ...target,
    fileName: nextName,
    docTitle: manualFile ? nextName : target.docTitle,
    size: nextSize,
    sha256: nextSha,
    fileRef: nextFileRef,
    saveStatus: 'stored',
    saveError: '',
    status: '待评审',
  };
  /* 同步更新最新交付批次中对应文件的状态 */
  const deliveries = task.stageDeliveries ? { ...task.stageDeliveries } : null;
  if (deliveries && Array.isArray(deliveries[target.stageId])) {
    deliveries[target.stageId] = deliveries[target.stageId].map((ver, i, arr) => {
      if (i !== arr.length - 1) return ver;
      const nextFiles = (ver.artifacts || []).filter(f => !rescan || f.id !== artifactId).map(f => f.id === artifactId ? { ...f, ...list[idx] } : f);
      const stillFailed = nextFiles.some(isArtifactSaveFailed);
      return { ...ver, status: stillFailed ? 'failed' : 'pending_review', artifacts: nextFiles };
    });
  }
  const ready = !list.some(a => a.stageId === target.stageId && isArtifactSaveFailed(a));
  tkUpdateTask(task.id, {
    ...(ready && task.status === 'blocked' ? {
      status: 'in_review',
      executionPlan: task.executionPlan.map(st => st.id === target.stageId ? { ...st, status: 'review' } : st),
    } : {}),
    executionArtifacts: list,
    ...(deliveries ? { stageDeliveries: deliveries } : {}),
  });
  const remaining = stageFailedArtifacts(tkGetTasks().find(r => r.id === task.id), target.stageId).length;
  return { ok: true, remaining, fileName: nextName };
}

/* ---------- 下游执行前自动拉取上游已通过文档（并入 US-2026-043988 最小版） ---------- */
export function upstreamApprovedDocArtifacts(task, currentStageId) {
  if (!task) return [];
  const plan = task.executionPlan || [];
  const curIdx = plan.findIndex(s => s.id === currentStageId);
  if (curIdx <= 0) return [];
  const upstreamStages = plan.slice(0, curIdx).filter(s => s.status === 'done');
  const docs = [];
  upstreamStages.forEach(st => {
    const deliveries = stageDeliveries(task, st.id);
    const approved = deliveries.slice().reverse().find(v => v.status === 'approved' || v.status === 'auto_approved');
    const source = approved?.artifacts || [];
    source.filter(a => a.deliveryKind !== 'git-document' && !isCodeArtifact(a) && !isArtifactSaveFailed(a)).forEach(a => docs.push({ ...a, inputDeliveryId: approved.deliveryId, inputVersion: approved.version, restoredPath: st.id + '/' + (a.path || a.fileName) }));
  });
  return docs;
}

export function prepareUpstreamArtifactsForStage(task, stageId) {
  if (!task) return { ok: true, count: 0 };
  const docs = upstreamApprovedDocArtifacts(task, stageId);
  if (!docs.length) return { ok: true, count: 0 };
  if (task.upstreamPullFailure && !task.upstreamPullFailure.resolved && task.upstreamPullFailure.stageId === stageId) {
    return {
      ok: false,
      failedFile: task.upstreamPullFailure.fileName,
      reason: task.upstreamPullFailure.reason,
      message: '拉取上游文档「' + task.upstreamPullFailure.fileName + '」失败（' + task.upstreamPullFailure.reason + '），已阻断启动',
    };
  }
  return {
    ok: true,
    count: docs.length,
    inputs: [...new Set(docs.map(a => a.inputDeliveryId))],
    paths: docs.map(a => a.restoredPath),
    targetDir: 'docs/wi-' + (task.code || task.id) + '/',
  };
}

export function retryUpstreamPullForStage(taskId) {
  const task = tkGetTasks().find(row => row.id === Number(taskId));
  if (!task?.upstreamPullFailure) return { ok: false };
  tkUpdateTask(task.id, {
    upstreamPullFailure: { ...task.upstreamPullFailure, resolved: true },
  });
  return { ok: true };
}

/* ---------- 阶段产物版本管理与两版对比（US-2026-043989） ---------- */
export function stageDeliveries(task, stageId) {
  if (!task || !stageId) return [];
  const explicit = task.stageDeliveries?.[stageId];
  if (Array.isArray(explicit) && explicit.length) return explicit;
  const stageArtifacts = (task.fileServiceDemoKey ? task.executionArtifacts || [] : tkGetTaskArtifacts(task)).filter(a => a.stageId === stageId);
  if (!stageArtifacts.length) return [];
  const plan = task.executionPlan?.find(s => s.id === stageId);
  const hasFailed = stageArtifacts.some(isArtifactSaveFailed);
  const status = hasFailed ? 'failed'
    : plan?.status === 'done' ? (plan?.requiresConfirmation === false ? 'auto_approved' : 'approved')
    : 'pending_review';
  const latest = {
    deliveryId: stageId + '-v1',
    version: 'V1',
    trigger: '首次提交',
    status,
    submittedBy: stageArtifacts[0]?.author || '执行智能体',
    submittedAt: stageArtifacts[0]?.date || '2026-12-06 16:00',
    reviewComment: '',
    artifacts: stageArtifacts,
  };
  // 已完成的客服工单示例按需生成旧稿，兼容已缓存的演示任务。
  const prd = task.demoCompletedExample && stageArtifacts.find(a => a.id === 'requirements' && a.version === 'v1.2');
  if (!prd || hasFailed) return [latest];
  const revisions = ['v1.0', 'v1.1'].map((version, i) => {
    const doc = structuredClone(prd);
    doc.version = version;
    doc.status = '已打回';
    doc.date = prd.date.split(' ')[0] + (i ? ' 09:10' : ' 08:30');
    doc.sections[0].blocks[0].p = i ? '客服可按工单编号查询，并按处理状态筛选。' : '客服可按工单编号查询详情。';
    doc.sections[2].blocks[0].table.rows = [['FR-01', '按工单编号查询详情', 'P0']];
    if (i) doc.sections[2].blocks[0].table.rows.push(['FR-02', '按处理状态筛选工单', 'P0']);
    doc.sections[4].blocks[0].ol = i ? ['按状态筛选后，列表与工单详情状态一致。'] : ['输入有效工单编号后可查看详情。'];
    return { ...latest, deliveryId: stageId + '-' + version, version, status: 'rejected',
      submittedAt: doc.date, trigger: i ? '评审打回重提' : '首次提交',
      reviewComment: i ? '补充性能及验收要求。' : '请补充按工单状态筛选。',
      artifacts: stageArtifacts.map(a => a === prd ? doc : a) };
  });
  return [...revisions, { ...latest, deliveryId: stageId + '-v1.2', version: prd.version, trigger: '评审打回重提' }];
}

// 预览读取最新一次提交；执行输入仍由 upstreamApprovedDocArtifacts 独立选择。
export function stageCardDelivery(task, stageId) {
  const handler = task.executionStageId === stageId && tkCurrentStageHandlerId(task) === tkCurrentUserId();
  return stageDeliveries(task, stageId).filter(d => d.status !== 'uploading' && (handler || d.status !== 'failed')).at(-1);
}

export function previewDeliveries(task, stageId) {
  return stageDeliveries(task, stageId).filter(d => !['failed', 'uploading'].includes(d.status));
}

export function artifactVersionKey(artifact) {
  return (artifact?.path || artifact?.fileName || artifact?.docTitle || artifact?.id || '').replace(/^\.\//, '');
}

export function deliveryStatusLabel(status) {
  if (status === 'approved') return '已通过';
  if (status === 'auto_approved') return '自动通过';
  if (status === 'rejected') return '已打回';
  if (status === 'failed') return '待补齐';
  return '待评审';
}

/* 文本类逐行 diff（LCS 简化实现，满足原型并排与行内对比） */
export function computeLineDiff(leftText, rightText) {
  const a = String(leftText || '').split('\n');
  const b = String(rightText || '').split('\n');
  const m = a.length, n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const rows = [];
  let i = 0, j = 0, lnA = 1, lnB = 1;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      rows.push({ kind: 'same', leftNo: lnA++, rightNo: lnB++, left: a[i], right: b[j] });
      i++; j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      rows.push({ kind: 'del', leftNo: lnA++, rightNo: '', left: a[i], right: '' });
      i++;
    } else {
      rows.push({ kind: 'add', leftNo: '', rightNo: lnB++, left: '', right: b[j] });
      j++;
    }
  }
  while (i < m) { rows.push({ kind: 'del', leftNo: lnA++, rightNo: '', left: a[i++], right: '' }); }
  while (j < n) { rows.push({ kind: 'add', leftNo: '', rightNo: lnB++, left: '', right: b[j++] }); }
  return rows;
}

/* 按规范化相对路径 path 与 sha256 计算两版文件级差异 */
export function diffStageDeliveries(baseDelivery, targetDelivery) {
  const baseMap = new Map((baseDelivery?.artifacts || []).map(a => [artifactVersionKey(a), a]));
  const targetMap = new Map((targetDelivery?.artifacts || []).map(a => [artifactVersionKey(a), a]));
  const allKeys = Array.from(new Set([...targetMap.keys(), ...baseMap.keys()]));
  return allKeys.map(key => {
    const left = baseMap.get(key) || null;
    const right = targetMap.get(key) || null;
    let change = 'unchanged';
    if (!left && right) change = 'added';
    else if (left && !right) change = 'deleted';
    else if ((left.sha256 && right.sha256 && left.sha256 !== right.sha256) || serializeArtifactText(left) !== serializeArtifactText(right)) change = 'modified';
    return { key, left, right, change };
  });
}

/* Markdown 中相对路径图片映射（不修改原字节，预览时动态替换同批次图片产物） */
export function resolveMarkdownRelativeImage(src, sameDeliveryArtifacts, documentPath = '') {
  if (!src) return null;
  let path;
  try { path = decodeURIComponent(src.split(/[?#]/)[0]); } catch { return null; }
  if (/^(?:[a-z]+:|\/)|\\/i.test(path)) return null;
  const parts = documentPath.split('/').slice(0, -1);
  for (const part of path.split('/')) {
    if (!part || part === '.') continue;
    if (part === '..') {
      if (!parts.length) return null;
      parts.pop();
    } else parts.push(part);
  }
  return (sameDeliveryArtifacts || []).find(a => (a.path || a.fileName || '').replace(/^\.\//, '') === parts.join('/')) || null;
}

/* ---------- 专项体验链接：?fileServiceDemo=handoff|versions|failed|pullfail|norepo|legacy ---------- */
const DEMO_FLOW_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 220" width="640" height="220"><rect width="640" height="220" rx="12" fill="#f7f7fa"/><rect x="28" y="72" width="136" height="68" rx="10" fill="#eef3ff" stroke="#495dff" stroke-width="1.5"/><text x="96" y="102" text-anchor="middle" font-size="13" font-weight="600" fill="#2d2d2d">阶段提交 Sidecar</text><text x="96" y="122" text-anchor="middle" font-size="11" fill="#767676">docs/wi-任务/ 直传</text><line x1="164" y1="106" x2="232" y2="106" stroke="#495dff" stroke-width="1.5"/><polygon points="232,101 242,106 232,111" fill="#495dff"/><rect x="242" y="72" width="156" height="68" rx="10" fill="#ffffff" stroke="#e0e0e0" stroke-width="1.5"/><text x="320" y="102" text-anchor="middle" font-size="13" font-weight="600" fill="#2d2d2d">Build 文件服务代理</text><text x="320" y="122" text-anchor="middle" font-size="11" fill="#767676">全空间成员免 Git 查阅</text><line x1="398" y1="106" x2="466" y2="106" stroke="#08a040" stroke-width="1.5"/><polygon points="466,101 476,106 466,111" fill="#08a040"/><rect x="476" y="72" width="136" height="68" rx="10" fill="#e8faef" stroke="#08a040" stroke-width="1.5"/><text x="544" y="102" text-anchor="middle" font-size="13" font-weight="600" fill="#2d2d2d">下游自动拉取</text><text x="544" y="122" text-anchor="middle" font-size="11" fill="#767676">SHA-256 校验还原</text></svg>';

export function initFileServiceDemo(onDemoReady) {
  const mode = initialFileServiceDemo;
  const requested = ['handoff', 'versions', 'failed', 'pullfail', 'norepo', 'legacy'].includes(mode);
  const registered = new Set();

  function load() {
    const me = tkCurrentUserId();
    if (!me) return;
    const projectId = 'file-service-demo-' + me;
    if (!requested && !tkGetTasks().some(t => t.project === projectId && t.fileServiceDemoKey)) return;
    const myName = tkGetPerson(me).name;
    if (!registered.has(projectId)) {
      const previous = externalProjects;
      const project = {
        id: projectId,
        name: '文件服务交接体验（模拟）',
        repo: 'https://example.invalid/file-service-demo.git',
        baseBranch: 'develop',
        members: [me],
        owner: myName,
        containsRd: true,
      };
      tkSetExternalProjects(() => previous().concat(project));
      registered.add(projectId);
    }

    function ensureDemoTask(kind) {
      const key = projectId + '-' + kind + (kind === 'failed' ? '-rescan' : '');
      const existing = tkGetTasks().find(t => t.fileServiceDemoKey === key);
      if (existing) return existing;

      if (kind === 'legacy') {
        const artifacts = [
          ['需求说明.md', ''], ['权限说明.md', 'denied'], ['接口设计.md', 'offline'],
          ['测试报告.md', 'missing'], ['原型说明.md', 'unknown'],
        ].map(([name, gitError], i) => ({
          id: key + '-' + i, stageId: 'requirements', deliveryKind: 'git-document',
          fileName: name, docTitle: name, format: 'md', type: '历史文档', status: '已通过',
          gitError, ...(!gitError || gitError === 'missing' || gitError === 'offline' ? {
            repoName: 'order-center', commit: '8a4f21c', path: 'docs/order/' + name,
          } : {}),
          ...(!gitError ? { content: '# 订单查询需求说明\n\n订单列表支持按客户和下单日期筛选。\n\n原仓库 order-center · 提交 8a4f21c · docs/order/需求说明.md' } : {}),
        }));
        return tkAddTask({
          title: '历史 Git 文档查看', desc: '上线前已启动的存量 Git 任务，继续保留原仓库的交付版本。',
          fileServiceDemoKey: key, handoffMode: 'git', project: projectId, assignee: me, createdBy: me,
          issueType: '需求', priority: 'high', labels: ['历史任务'], status: 'done',
          planStatus: 'confirmed', executionStageId: 'requirements', executionArtifacts: artifacts,
          executionPlan: [{ id: 'requirements', title: '需求分析', workType: '需求分析', assigneeId: me, status: 'done', requiresConfirmation: true }],
          stageDeliveries: { requirements: [{ deliveryId: key + '-v1', version: 'V1', status: 'approved', submittedBy: myName, submittedAt: '2026-10-16 10:00', artifacts }] },
        });
      }

      if (kind === 'failed') {
        const failedArtifacts = [
          {
            id: key + '-prd', stageId: 'requirements', deliveryKind: 'file_service',
            path: 'prd.md', fileName: '文件服务交接需求说明.md', docTitle: '文件服务交接需求说明.md',
            type: '需求文档', format: 'md', size: 18420, sha256: 'sha256:81af02c1', saveStatus: 'stored',
            status: '待评审', author: myName, date: '2026-12-07 14:20',
            content: '# 文件服务交接需求说明\n\n## 核心目标\n\n- 阶段文档自动保存至文件服务\n- 全空间成员免 Git 预览与下载\n- 任一文档保存失败阻断向下流转\n',
          },
          {
            id: key + '-sheet', stageId: 'requirements', deliveryKind: 'file_service',
            path: '接口映射表.xlsx', fileName: '接口映射表.xlsx', docTitle: '接口映射表.xlsx',
            type: '数据表格', format: 'xlsx', size: 2457600, sha256: '', saveStatus: 'failed',
            saveError: '文件服务临时不可用（503），请重试上传',
            status: '保存失败', author: myName, date: '2026-12-07 14:20',
          },
          {
            id: key + '-script', stageId: 'requirements', deliveryKind: 'file_service',
            demoRemoved: true, path: 'check-env.sh', fileName: 'check-env.sh', docTitle: 'check-env.sh',
            type: '受限文件', format: 'sh', size: 1024, sha256: '', saveStatus: 'failed',
            saveError: '命中黑名单扩展名（.sh），移出脚本后重新扫描',
            status: '保存失败', author: myName, date: '2026-12-07 14:20',
          },
        ];
        return tkAddTask({
          title: '文件服务体验：保存失败阻断验收与重试补传',
          desc: '脚本已移出交付目录，请重新扫描并确认清单。表格上传失败，重试成功后进入评审。',
          fileServiceDemoKey: key, project: projectId, assignee: me, createdBy: me,
          issueType: '需求', priority: 'high', labels: ['文件服务'], status: 'blocked',
          planStatus: 'confirmed', executionStageId: 'requirements',
          executionPlan: [
            { id: 'requirements', title: '需求分析', workType: '需求分析', assigneeId: me, status: 'blocked', requiresConfirmation: true },
            { id: 'implementation', title: '开发实现', workType: '开发实现', assigneeId: me, status: 'pending', requiresConfirmation: true },
          ],
          executionArtifacts: failedArtifacts,
          stageDeliveries: {
            requirements: [{
              deliveryId: key + '-v1', version: 'V1', trigger: '首次提交', status: 'failed',
              submittedBy: myName, submittedAt: '2026-12-07 14:20', reviewComment: '',
              artifacts: failedArtifacts,
            }],
          },
        });
      }

      if (kind === 'pullfail') {
        const reqDocs = [{
          id: key + '-req-prd', stageId: 'requirements', deliveryKind: 'file_service',
          path: 'prd.md', fileName: '上游已通过需求说明.md', docTitle: '上游已通过需求说明.md',
          type: '需求文档', format: 'md', size: 12800, sha256: 'sha256:92bc11e0', saveStatus: 'stored',
          status: '已通过', author: myName, date: '2026-12-07 10:15',
          content: '# 上游已通过需求说明\n\n- 下游阶段启动前自动拉取本文件至默认工作仓 `docs/wi-任务/` 并排除 Git 入库\n',
        }];
        return tkAddTask({
          title: '文件服务体验：下游启动自动拉取失败阻断与重试',
          desc: '演示下游「开发实现」启动前自动拉取上游已通过文档失败阻断场景：点击「AI 执行」会提示校验失败并阻断启动，在阶段卡片点击「重试拉取」后即可恢复启动。',
          fileServiceDemoKey: key, project: projectId, assignee: me, createdBy: me,
          issueType: '需求', priority: 'high', labels: ['文件服务'], status: 'backlog',
          planStatus: 'confirmed', executionStageId: 'implementation',
          executionPlan: [
            { id: 'requirements', title: '需求分析', workType: '需求分析', assigneeId: me, status: 'done', requiresConfirmation: true },
            { id: 'implementation', title: '开发实现', workType: '开发实现', assigneeId: me, status: 'pending', requiresConfirmation: true },
          ],
          executionArtifacts: reqDocs,
          upstreamPullFailure: {
            stageId: 'implementation',
            fileName: '上游已通过需求说明.md',
            reason: 'SHA-256 校验不一致（网络传输中断）',
            resolved: false,
          },
        });
      }

      /* 默认 handoff / versions：多版本对比 + PRD 内联图片 + 不可预览格式 + 代码/文档分流 + 上游更新提示 */
      const v1Artifacts = [
        {
          id: key + '-req-v1-prd', stageId: 'requirements', deliveryKind: 'file_service',
          path: 'prd.md', fileName: '协作文件交接需求.md', docTitle: '协作文件交接需求.md',
          type: '需求文档', format: 'md', size: 9640, sha256: 'sha256:1001v1', saveStatus: 'stored',
          status: '已打回', author: myName, date: '2026-12-06 11:20',
          content: '# 协作开发文件服务交接需求（V1）\n\n## 1. 权限范围\n\n- 仅当前任务处理人可查看阶段产物。\n\n## 2. 异常处理\n\n- 文档保存失败时继续流转，稍后补传。\n\n## 3. 流程图\n\n![交接架构图](./images/handoff-flow.svg)\n',
        },
        {
          id: key + '-req-v1-img', stageId: 'requirements', deliveryKind: 'file_service',
          path: 'images/handoff-flow.svg', fileName: 'handoff-flow.svg', docTitle: 'handoff-flow.svg',
          type: '配图', format: 'image', size: 4210, sha256: 'sha256:img01', saveStatus: 'stored',
          svgData: DEMO_FLOW_SVG, status: '已打回', author: myName, date: '2026-12-06 11:20',
        },
        {
          id: key + '-req-v1-legacy', stageId: 'requirements', deliveryKind: 'file_service',
          path: '旧版附件包.zip', fileName: '旧版附件包.zip', docTitle: '旧版附件包.zip',
          type: '压缩包', format: 'zip', size: 1548200, sha256: 'sha256:zip01', saveStatus: 'stored',
          status: '已打回', author: myName, date: '2026-12-06 11:20',
        },
      ];
      const v2Artifacts = [
        {
          id: key + '-req-v2-prd', stageId: 'requirements', deliveryKind: 'file_service',
          path: 'prd.md', fileName: '协作文件交接需求.md', docTitle: '协作文件交接需求.md',
          type: '需求文档', format: 'md', size: 12480, sha256: 'sha256:2002v2', saveStatus: 'stored',
          status: '已通过', author: myName, date: '2026-12-07 15:10',
          content: '# 协作开发文件服务交接需求（V2）\n\n## 1. 权限范围\n\n- 当前空间所有有效成员均可查看与下载阶段产物。\n- 原上传人离职或移出空间不影响已有产物读取。\n\n## 2. 异常处理\n\n- 任一文档保存失败阻断阶段向下流转（禁止验收通过），支持定向重试补传。\n- 下游阶段启动前自动拉取上游最新已通过文档并校验 SHA-256。\n\n## 3. 流程图\n\n![交接架构图](./images/handoff-flow.svg)\n',
        },
        {
          id: key + '-req-v2-img', stageId: 'requirements', deliveryKind: 'file_service',
          path: 'images/handoff-flow.svg', fileName: 'handoff-flow.svg', docTitle: 'handoff-flow.svg',
          type: '配图', format: 'image', size: 4210, sha256: 'sha256:img01', saveStatus: 'stored',
          svgData: DEMO_FLOW_SVG, status: '已通过', author: myName, date: '2026-12-07 15:10',
        },
        {
          id: key + '-req-v2-html', stageId: 'requirements', deliveryKind: 'file_service',
          path: '原型静态稿.html', fileName: '原型静态稿.html', docTitle: '原型静态稿.html',
          type: 'HTML 文档', format: 'html', size: 86400, sha256: 'sha256:html02', saveStatus: 'stored',
          status: '已通过', author: myName, date: '2026-12-07 15:10',
          content: '<!doctype html><html><body><h1>原型静态稿</h1></body></html>',
        },
      ];
      if (kind === 'norepo') {
        return tkAddTask({
          title: '无仓库交接需求与原型', desc: '产品已在本机任务目录完成需求和原型（跳过 Git 检查）。开发接手后可在同一任务目录补充关联仓库，沿用已通过的文档。',
          fileServiceDemoKey: key, project: projectId, assignee: me, createdBy: me,
          issueType: '需求', priority: 'high', labels: ['文件服务'], status: 'backlog',
          handoffMode: 'file-service', demoRepoStep: 'none', planStatus: 'confirmed',
          executionStageId: 'implementation', executionArtifacts: v2Artifacts,
          executionPlan: [
            { id: 'requirements', title: '需求分析', workType: '需求分析', assigneeId: me, status: 'done', requiresConfirmation: true },
            { id: 'implementation', title: '开发实现', workType: '开发实现', assigneeId: me, status: 'pending', requiresConfirmation: true },
          ],
          stageDeliveries: { requirements: [
            { deliveryId: key + '-v1', version: 'V1', status: 'rejected', artifacts: v1Artifacts, submittedBy: myName, submittedAt: '2026-12-06 11:20', trigger: '首次提交' },
            { deliveryId: key + '-v2', version: 'V2', status: 'approved', artifacts: v2Artifacts, submittedBy: myName, submittedAt: '2026-12-07 15:10', trigger: '评审打回重提' },
          ] },
        });
      }
      const devArtifacts = [
        {
          id: key + '-dev-doc', stageId: 'implementation', deliveryKind: 'file_service',
          path: 'api-contract.md', fileName: '接口变更说明.md', docTitle: '接口变更说明.md',
          type: '接口文档', format: 'md', size: 7320, sha256: 'sha256:dev01', saveStatus: 'stored',
          status: '待评审', author: myName, date: '2026-12-07 16:00',
          content: '# 接口变更说明\n\n- 新增 `POST /issue-task/:id/deliveries/init` 创建上传批次\n- 新增 `GET /issue-task/:id/upstream-artifacts` 供下游自动拉取\n- 新增 `GET /project/:pid/issue/:iid/delivery/:did/archive.zip` 打包下载\n',
        },
        {
          id: key + '-dev-code', stageId: 'implementation', deliveryKind: 'code',
          fileName: 'lingee-build（develop ← kteam/fs/T-DEMO）', docTitle: 'lingee-build 代码提交',
          type: '代码改动', format: 'code', status: '待评审', author: myName, date: '2026-12-07 16:00',
          repoName: 'lingee-build', branch: 'kteam/file-service-demo/T-DEMO', commit: '8a4f21c',
          content: '// packages/kcode-backend/src/modules/collab/artifact-proxy.ts\nexport async function proxyArtifactContent(ctx) {\n  await assertSpaceMember(ctx.userId, ctx.projectId);\n  await assertArtifactBelongsToIssue(ctx.artifactId, ctx.issueId, ctx.projectId);\n  return streamFromFileService(ctx.storageOwnerId, ctx.fileRef);\n}\n',
        },
      ];
      return tkAddTask({
        title: '文件服务体验：免 Git 交接、PRD 配图与多版本对比',
        desc: '演示阶段文档免 Git 预览（含 Markdown 相对路径配图解析、不可预览 HTML 提示、单文件与 ZIP 打包下载）、代码/文档分流，以及需求分析阶段 V1→V2 版本切换与两版逐行对比。',
        fileServiceDemoKey: key, project: projectId, assignee: me, createdBy: me,
        issueType: '需求', priority: 'high', labels: ['文件服务'], status: 'in_review',
        planStatus: 'confirmed', executionStageId: 'implementation',
        executionPlan: [
          { id: 'requirements', title: '需求分析', workType: '需求分析', assigneeId: me, status: 'done', requiresConfirmation: true },
          { id: 'implementation', title: '开发实现', workType: '开发实现', assigneeId: me, status: 'review', requiresConfirmation: true, upstreamUpdated: { stageId: 'requirements', fromVersion: 'V1', toVersion: 'V2' } },
          { id: 'verification', title: '测试验证', workType: '测试验证', assigneeId: me, status: 'pending', requiresConfirmation: false },
        ],
        executionArtifacts: v2Artifacts.concat(devArtifacts),
        stageDeliveries: {
          requirements: [
            {
              deliveryId: key + '-req-v1', version: 'V1', trigger: '首次提交', status: 'rejected',
              submittedBy: myName, submittedAt: '2026-12-06 11:20',
              reviewComment: '1. 权限应面向全空间成员开放；2. 保存失败必须阻断向下流转；3. 补充下游自动拉取。',
              artifacts: v1Artifacts,
            },
            {
              deliveryId: key + '-req-v2', version: 'V2', trigger: '评审打回重提', status: 'approved',
              submittedBy: myName, submittedAt: '2026-12-07 15:10',
              reviewComment: '已按打回意见补全全空间查看权限、保存失败阻断和下游自动拉取，评审通过。',
              artifacts: v2Artifacts,
            },
          ],
          implementation: [
            {
              deliveryId: key + '-dev-v1', version: 'V1', trigger: '首次提交', status: 'pending_review',
              submittedBy: myName, submittedAt: '2026-12-07 16:00', reviewComment: '',
              artifacts: devArtifacts,
            },
          ],
        },
      });
    }

    const handoffTask = ensureDemoTask('handoff');
    const failedTask = ensureDemoTask('failed');
    const pullFailTask = ensureDemoTask('pullfail');
    tkSyncPeople();

    if (requested) {
      const picked = ['legacy', 'norepo'].includes(mode) ? ensureDemoTask(mode) : mode === 'failed' ? failedTask : mode === 'pullfail' ? pullFailTask : handoffTask;
      setTimeout(() => onDemoReady(picked, mode), 0);
    }
  }

  load();
  document.addEventListener('lingee:auth-changed', load);
}
