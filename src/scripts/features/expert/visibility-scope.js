/* 纯可见范围规则：空间配置与发布交互共用，不依赖界面或资产种子。 */
export function spaceKeyOf(p, ws) {
  if (!p) return '';
  const wsId = typeof ws === 'string' ? ws : (ws?.id || '');
  return `${p.id}:${wsId}`;
}

export function normalizeVisibility(value) {
  const scope = value?.scope === 'workspace' ? 'workspace' : 'tenant';
  if (scope !== 'workspace') return { scope: 'tenant', spaces: [] };
  const spaces = Array.isArray(value?.spaces)
    ? [...new Set(value.spaces.filter(item => typeof item === 'string' && item.trim()))]
    : [];
  return { scope: 'workspace', spaces };
}

export function visibilityVisibleInSpace(value, spaceKey) {
  const v = normalizeVisibility(value);
  if (v.scope === 'tenant') return true;
  if (!v.spaces.length) return false; /* 未分配空间的资产不对任何空间可见，需管理员分配空间 */
  return !!spaceKey && v.spaces.includes(spaceKey);
}

