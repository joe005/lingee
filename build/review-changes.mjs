#!/usr/bin/env node
/* 本地与 CI 通用自动化代码审查脚本（零依赖）。
   用法：
     npm run review                      # 审查当前工作区改动（含未跟踪文件）
     npm run review:staged               # 仅审查已暂存改动（pre-commit 自动调用）
     node build/review-changes.mjs --base origin/main  # 审查相对分支的改动
*/
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const isStaged = args.includes('--staged');
const skipChecks = args.includes('--no-check');
const baseIdx = args.indexOf('--base');
const baseRef = baseIdx >= 0 ? args[baseIdx + 1] : null;

const DEPRECATED_PREFIXES = [
  'src/views/backup/',
  'src/modals/backup/',
  'src/styles/parts/collab/backup/',
];
const DEPRECATED_EXACT = new Set([
  'src/views/collab/tasks-legacy.html',
  'src/scripts/features/collab/task-board.js',
  'src/styles/parts/collab/12-workbench-detail.css',
]);

const SHARED_PREFIXES = [
  'src/scripts/features/tasks-v2/data/',
  'src/scripts/features/collab/data/',
];
const SHARED_EXACT = new Set([
  'src/scripts/main.js',
  'src/styles/app.css',
  'src/views/sidebar.html',
  'src/styles/tokens.css',
  'src/scripts/features/manager/data.js',
]);

const CHANGELOG_DIR = 'src/scripts/features/changelog-entries';
const REQUIRED_CL_FIELDS = ['id', 'date', 'iconBg', 'iconColor', 'type', 'module', 'author', 'body'];

function git(cmdArgs) {
  return execFileSync('git', cmdArgs, { cwd: ROOT, encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 });
}

function getChangedFiles() {
  const statusMap = new Map();
  let diffCmd;
  if (isStaged) {
    diffCmd = ['diff', '--cached', '--name-status', '--diff-filter=ACMR'];
  } else if (baseRef) {
    diffCmd = ['diff', '--name-status', '--diff-filter=ACMR', `${baseRef}...HEAD`];
  } else {
    diffCmd = ['diff', '--name-status', '--diff-filter=ACMR', 'HEAD'];
  }
  const out = git(diffCmd).trim();
  if (out) {
    for (const line of out.split('\n')) {
      const parts = line.split('\t');
      const status = parts[0][0];
      const file = parts[parts.length - 1];
      statusMap.set(file, status);
    }
  }
  if (!isStaged && !baseRef) {
    const untracked = git(['ls-files', '--others', '--exclude-standard']).trim();
    if (untracked) {
      for (const f of untracked.split('\n')) {
        if (f) statusMap.set(f, '?');
      }
    }
  }
  return statusMap;
}

function getAddedLines(file, status) {
  if (status === '?') {
    const full = path.join(ROOT, file);
    if (!fs.existsSync(full) || fs.statSync(full).isDirectory()) return [];
    const text = fs.readFileSync(full, 'utf8');
    return text.split('\n').map((textLine, i) => ({ line: i + 1, text: textLine }));
  }
  const diffArgs = isStaged
    ? ['diff', '--cached', '-U0', '--', file]
    : baseRef
      ? ['diff', '-U0', `${baseRef}...HEAD`, '--', file]
      : ['diff', '-U0', 'HEAD', '--', file];
  const patch = git(diffArgs);
  const added = [];
  let lineNo = 0;
  for (const row of patch.split('\n')) {
    if (row.startsWith('@@')) {
      const m = row.match(/\+(\d+)/);
      lineNo = m ? Number(m[1]) : 0;
    } else if (row.startsWith('+') && !row.startsWith('+++')) {
      added.push({ line: lineNo++, text: row.slice(1) });
    }
  }
  return added;
}

function isDeprecated(file) {
  return DEPRECATED_EXACT.has(file) || DEPRECATED_PREFIXES.some((p) => file.startsWith(p));
}

function isShared(file) {
  return SHARED_EXACT.has(file) || SHARED_PREFIXES.some((p) => file.startsWith(p));
}

function isUiOrBehavior(file) {
  if (file.startsWith('src/views/') || file.startsWith('src/modals/')) return true;
  if (file.startsWith('src/scripts/features/')) {
    if (file.includes('/data/') || file.startsWith(`${CHANGELOG_DIR}/`)) return false;
    return file.endsWith('.js');
  }
  return false;
}

const errors = [];
const warnings = [];
const changed = getChangedFiles();
const files = [...changed.keys()].sort();

/* 1. 复用现有模块自检与设计令牌自检 */
if (!skipChecks) {
  for (const script of ['build/check-modules.mjs', 'build/check-design.mjs']) {
    try {
      execFileSync(process.execPath, [path.join(ROOT, script)], { cwd: ROOT, stdio: 'pipe', encoding: 'utf8' });
    } catch (err) {
      const msg = (err.stderr || err.stdout || err.message || '').trim().split('\n')[0];
      errors.push(`[基础门禁] ${script} 未通过：${msg}（请单独运行 npm run check 查看详情）`);
    }
  }
}

/* 2. 废弃文件保护 & 共享文件提醒 & 同步检查 */
const touchedDocs = files.some((f) => f.startsWith('docs/') && f.endsWith('.md'));
const touchedDesignMd = files.includes('DESIGN.md');
const touchedTokens = files.includes('src/styles/tokens.css');
const touchedChangelogMd = files.includes('CHANGELOG.md');
const touchedChangelogEntries = files.some((f) => f.startsWith(`${CHANGELOG_DIR}/`) && f.endsWith('.js'));
const touchedUi = files.filter((f) => isUiOrBehavior(f) && !isDeprecated(f));

for (const file of files) {
  if (isDeprecated(file)) {
    errors.push(`[废弃归档] ${file} 属于旧版归档快照，禁止顺手修改；如用户明确要求维护请使用 --no-verify 或确认范围`);
  }
  if (isShared(file)) {
    warnings.push(`[共享文件] ${file} 为跨页共享文件，建议单独提交并在群里同步同事`);
  }
  if (changed.get(file) === '?' && /^[^/]+\.html$/.test(file)) {
    warnings.push(`[根目录 HTML] ${file} 是未跟踪快照，确认是否误留（构建产物应只在 dist/）`);
  }

  /* 仅扫描代码/样式/HTML 的新增行，避免误报旧代码或 Markdown 文档 */
  if (!/\.(js|mjs|cjs|css|html)$/.test(file)) continue;
  if (file.startsWith('build/')) continue;
  const added = getAddedLines(file, changed.get(file));
  for (const { line, text } of added) {
    if (/^(<<<<<<<|>>>>>>>|=======\s*$)/.test(text)) {
      errors.push(`[冲突标记] ${file}:${line} 含 Git 合并冲突标记`);
    }
    if (/\.(js|mjs|cjs)$/.test(file) && /(?:^|[;\s])debugger\s*;?/.test(text)) {
      errors.push(`[调试断点] ${file}:${line} 残留 debugger 语句，请移除后再提交`);
    }
    if (/\.(js|mjs|cjs)$/.test(file) && /\bconsole\.log\s*\(/.test(text)) {
      warnings.push(`[调试日志] ${file}:${line} 新增 console.log，确认发布前是否需要清理`);
    }
    if (
      file.endsWith('.css') &&
      file !== 'src/styles/tokens.css' &&
      !text.trim().startsWith('/*') &&
      !text.trim().startsWith('*') &&
      /:\s*[^;]*#[0-9a-fA-F]{3,8}\b/.test(text)
    ) {
      warnings.push(`[硬编码色值] ${file}:${line} 新增 #hex 色值，优先改用 tokens.css 变量`);
    }
    if (/\b(?:TODO|FIXME|HACK)\b|临时(?:修复|兼容|补丁)/.test(text)) {
      warnings.push(`[可疑补丁] ${file}:${line} 含 TODO/FIXME/HACK/临时标记，请确认是否应修根因`);
    }
  }
}

if (touchedTokens && !touchedDesignMd) {
  warnings.push('[规范同步] 修改了 src/styles/tokens.css，但未同步 DESIGN.md');
}
if (touchedUi.length > 0 && !touchedDocs) {
  warnings.push(`[文档同步] 改了 ${touchedUi.length} 个界面/交互文件，但未改 docs/*.md（无交互变化请在提交说明注明“文档无需更新”）`);
}
if (touchedChangelogMd !== touchedChangelogEntries) {
  warnings.push('[变更记录] CHANGELOG.md 与 src/scripts/features/changelog-entries/ 应仅在推送时成对更新');
}

/* 3. changelog-entries 全目录编号查重 + 改动条目格式校验 */
const clAbs = path.join(ROOT, CHANGELOG_DIR);
if (fs.existsSync(clAbs)) {
  const seenIds = new Map();
  for (const name of fs.readdirSync(clAbs).sort()) {
    if (!name.endsWith('.js')) continue;
    const rel = `${CHANGELOG_DIR}/${name}`;
    const touched = changed.has(rel);
    if (touched && !/^\d{3,}\.js$/.test(name)) {
      errors.push(`[日志命名] ${rel} 应使用三位补零数字命名（如 139.js）`);
    }
    const content = fs.readFileSync(path.join(clAbs, name), 'utf8');
    const idMatch = content.match(/["']?id["']?\s*:\s*["']?(\d+)["']?/);
    if (idMatch) {
      const id = idMatch[1];
      if (seenIds.has(id)) {
        errors.push(`[日志重号] ${rel} 与 ${seenIds.get(id)} 使用了相同 id=${id}，请递增修改`);
      } else {
        seenIds.set(id, rel);
      }
    } else if (touched) {
      errors.push(`[日志格式] ${rel} 缺少 id 字段`);
    }
    if (touched) {
      for (const field of REQUIRED_CL_FIELDS) {
        if (!new RegExp(`["']?${field}["']?\\s*:`).test(content)) {
          errors.push(`[日志字段] ${rel} 缺少必需字段 ${field}`);
        }
      }
    }
  }
}

/* 输出审查报告（限制警告显示条数，避免刷屏） */
const modeLabel = isStaged ? '已暂存改动' : baseRef ? `相对 ${baseRef}` : '当前工作区改动';
console.log(`=== 自动代码审查（${modeLabel}，共 ${files.length} 个文件）===`);

if (errors.length) {
  console.log(`\n[阻断] ${errors.length} 个必须修复的问题：`);
  for (const e of errors) console.log(`  ✗ ${e}`);
}
if (warnings.length) {
  const limit = 25;
  console.log(`\n[提醒] ${warnings.length} 条建议核查项（不阻断提交）：`);
  for (const w of warnings.slice(0, limit)) console.log(`  ! ${w}`);
  if (warnings.length > limit) {
    console.log(`  ... 其余 ${warnings.length - limit} 条已折叠`);
  }
}

if (!errors.length && !warnings.length) {
  console.log('✓ 全部通过，未发现阻断问题或风险提醒。');
} else if (!errors.length) {
  console.log('\n✓ 无阻断问题（请按需确认上述提醒）。');
}

process.exit(errors.length ? 1 : 0);
