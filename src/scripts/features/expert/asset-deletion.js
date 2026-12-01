/* 仅检查仍有效的配置；历史版本和已结束任务保留快照，不阻止清理。 */
export function assetDeleteReferences({asset, meta, versions, reviews, capabilities, tasks, spaces = []}) {
  const references = [];
  const add = (type, id, name) => {
    if (!references.some(row => row.type === type && row.id === id)) references.push({type, id, name});
  };
  const uses = data => !!data && (
    data.expertId === asset.id || data.id === asset.id || data.key === 'expert:' + asset.id ||
    (data.members || []).includes(asset.id) || (data.expertIds || []).includes(asset.id) ||
    (data.experts || []).some(row => row.id === asset.id) ||
    Object.values(data.stageMembers || {}).some(ids => ids.includes(asset.id)) ||
    Object.hasOwn(data.expertDefinitions || {}, asset.id)
  );
  for (const [key, item] of Object.entries(meta)) {
    if (item.kind !== 'team' || item.status === 'deleted') continue;
    const rows = versions[key] || [];
    const current = rows.filter(row => row.version === item.activeVersion || row.version === item.pendingVersion);
    if (current.some(row => uses(row.data))) add('智能体团队', key, current.at(-1)?.data.name || item.id);
  }
  for (const review of reviews) {
    if (review.status !== 'pending') continue;
    if ((review.bundle || []).some(row => uses(row.data))) add('待审核资产', review.id, review.name || review.id);
  }
  for (const [key, config] of Object.entries(capabilities)) {
    if (!(config.entries || []).some(uses) && config.defaultKey !== 'expert:' + asset.id) continue;
    const ids = JSON.parse(key);
    const names = ids.filter(Boolean).map(id => spaces.find(space => space.id === id)?.name || id);
    add('空间', key, names.join(' / '));
  }
  for (const task of tasks) {
    if (['done', 'cancelled'].includes(task.status)) continue;
    const team = meta['team:' + task.teamId];
    const teamRows = versions['team:' + task.teamId] || [];
    const teamData = teamRows.find(row => row.version === team?.activeVersion)?.data;
    if (uses(task) || uses(task.executorSnapshot) || uses(teamData) ||
      (task.executionPlan || []).some(stage => uses(stage) || uses(stage.executorSnapshot))) {
      add('未结束任务', task.id, [task.code, task.title].filter(Boolean).join(' '));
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
