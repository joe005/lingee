export function assetReferences(asset, data, kind = data?.kind) {
  if (!data) return false;
  const direct = data.key === asset.kind + ':' + asset.id || kind === asset.kind && data.id === asset.id;
  if (asset.kind === 'team') return direct || data.teamId === asset.id;
  return direct || data.expertId === asset.id || (data.members || []).includes(asset.id) ||
    (data.expertIds || []).includes(asset.id) ||
    (data.experts || []).some(row => row.id === asset.id) ||
    Object.values(data.stageMembers || {}).some(ids => ids.includes(asset.id)) ||
    Object.hasOwn(data.expertDefinitions || {}, asset.id);
}

/* 删除时同步清理空间选用与默认执行方，不改团队定义、任务快照或个人安装记录。 */
export function removeAssetSpaceReferences(asset, capabilities, spaces = []) {
  const next = structuredClone(capabilities), affected = [];
  for (const [key, config] of Object.entries(next)) {
    const removed = (config.entries || []).filter(entry => assetReferences(asset, entry, entry.kind));
    const directDefault = config.defaultKey === asset.kind + ':' + asset.id;
    if (!removed.length && !directDefault) continue;
    const removedKeys = new Set(removed.map(entry => entry.key));
    config.entries = (config.entries || []).filter(entry => !removed.includes(entry));
    if (directDefault || removedKeys.has(config.defaultKey)) config.defaultKey = '';
    const ids = JSON.parse(key);
    const name = ids.filter(Boolean).map(id => spaces.find(space => space.id === id)?.name || id).join(' / ');
    affected.push({id:key, name, count:removed.length});
  }
  return {capabilities:next, affected};
}

/* 仅检查阻塞引用：未删除团队、待审核资产包、已启动未结束任务；空间选用在删除时同步清理，未启动与已结束任务不阻止。 */
export function assetDeleteReferences({asset, meta, versions, reviews, tasks}) {
  const references = [];
  const add = (type, id, name) => {
    if (!references.some(row => row.type === type && row.id === id)) references.push({type, id, name});
  };
  const uses = (data, kind) => assetReferences(asset, data, kind);
  const teamStatusLabel = item => item.pendingVersion && item.reviewSubmitted ? '待审核' : item.status === 'offline' ? '已下架' : item.status === 'draft' ? '草稿' : '已上架';
  for (const [key, item] of Object.entries(meta)) {
    if (asset.kind !== 'expert' || item.kind !== 'team' || item.status === 'deleted') continue;
    const rows = versions[key] || [];
    const current = rows.filter(row => row.version === item.activeVersion || row.version === item.pendingVersion);
    if (current.some(row => uses(row.data, item.kind))) {
      const name = current.at(-1)?.data.name || item.id;
      add('智能体团队', key, `${name}（${teamStatusLabel(item)}）`);
    }
  }
  for (const review of reviews) {
    if (review.status !== 'pending') continue;
    if ((review.bundle || []).some(row => uses(row.data, row.kind))) add('待审核资产', review.id, review.name || review.id);
  }
  for (const task of tasks) {
    if (!['in_progress', 'in_review', 'blocked'].includes(task.status)) continue;
    const team = meta['team:' + task.teamId];
    const teamRows = versions['team:' + task.teamId] || [];
    const teamData = teamRows.find(row => row.version === team?.activeVersion)?.data;
    if (uses(task) || uses(task.executorSnapshot) || uses(teamData) ||
      (task.executionPlan || []).some(stage => uses(stage) || uses(stage.executorSnapshot))) {
      add('已启动未结束任务', task.id, [task.code, task.title].filter(Boolean).join(' '));
    }
  }
  return references;
}

/* 业务编码可重新使用，旧的内部标识与版本保留给历史和本地副本。 */
export function nextAssetIdentity(kind, code, meta, newId = () => crypto.randomUUID()) {
  const exact = meta[kind + ':' + code];
  if (exact && exact.status !== 'deleted') return {id: exact.id, code: exact.code || code};
  const live = Object.values(meta).find(item => item.kind === kind && (item.code || item.id) === code && item.status !== 'deleted');
  if (live) return {id: live.id, code};
  return {id: meta[kind + ':' + code] ? code + '-' + newId() : code, code};
}
