/* 协作开发空间「加入审核」记录：
   与企业资产的整体数据审核（上架审核）分离。
   - 新加入（action: 'join'）：作者提交到尚未添加它的空间时生成，空间管理员通过后加入；企业管理员新增范围直接加入，不生成申请；
   - 新版本发布不生成待审项：已添加空间由发布流程自动覆盖更新固定版本（见 platform-admin 的 autoUpgradeRecruitedAssets）。 */
export const SPACE_JOIN_REVIEW_KEY = 'lingee.space-join-reviews.v1';

const clone = value => JSON.parse(JSON.stringify(value));
const nowText = () => new Date().toLocaleString('zh-CN', { hour12: false });

export function readSpaceJoinReviews() {
  try {
    const rows = JSON.parse(localStorage.getItem(SPACE_JOIN_REVIEW_KEY) || '[]');
    return Array.isArray(rows) ? rows : [];
  } catch (_) {
    return [];
  }
}

function writeSpaceJoinReviews(rows) {
  try {
    localStorage.setItem(SPACE_JOIN_REVIEW_KEY, JSON.stringify(rows));
    document.dispatchEvent(new Event('lingee:space-join-reviews-changed'));
    return true;
  } catch (_) {
    return false;
  }
}

/* 为指定空间生成待审核申请：
   - spaceVersion(spaceKey, assetKey) 返回当前空间已固定的版本号（未添加时返回 ''）；
   - 未添加：生成/更新 action='join' 申请；
   - 已添加：跳过，不生成申请，由发布流程自动覆盖更新。 */
export function enqueueSpaceJoinReviews({
  assetKey,
  kind,
  assetId,
  assetName,
  version = '',
  spaces = [],
  submitter = '',
  note = '',
  spaceVersion = () => '',
}) {
  if (!assetKey || !Array.isArray(spaces) || !spaces.length) return true;
  const rows = readSpaceJoinReviews();
  const at = nowText();
  const stamp = Date.now();
  let changed = false;
  spaces.forEach((spaceKey, index) => {
    if (!spaceKey) return;
    const currentVer = spaceVersion(spaceKey, assetKey) || '';
    if (currentVer) return;
    const existing = rows.findLast(row => row.spaceKey === spaceKey && row.assetKey === assetKey && row.status === 'pending');
    if (existing) {
      existing.action = 'join';
      existing.fromVersion = '';
      existing.version = version || existing.version;
      existing.assetName = assetName || existing.assetName;
      existing.submitter = submitter || existing.submitter;
      existing.note = note || existing.note;
      existing.at = at;
      changed = true;
      return;
    }
    rows.push({
      id: `sjr-${stamp}-${encodeURIComponent(assetKey)}-${index}`,
      spaceKey,
      assetKey,
      kind,
      assetId,
      assetName: assetName || assetId,
      action: 'join',
      fromVersion: '',
      version,
      submitter,
      note,
      status: 'pending',
      at,
      reviewedAt: '',
      reviewer: '',
    });
    changed = true;
  });
  return changed ? writeSpaceJoinReviews(rows) : true;
}

/* 资产修改指定空间或改为全员可见后，移除不再包含空间的待审核申请 */
export function syncSpaceJoinReviewsForAsset(assetKey, allowedSpaces = null) {
  if (!assetKey) return true;
  const rows = readSpaceJoinReviews();
  const allowed = Array.isArray(allowedSpaces) ? new Set(allowedSpaces) : null;
  const next = rows.filter(row => !(row.assetKey === assetKey && row.status === 'pending' && (!allowed || !allowed.has(row.spaceKey))));
  return next.length === rows.length ? true : writeSpaceJoinReviews(next);
}

/* 资产下架或删除时，清理所有关联的待审核加入/更新申请 */
export function clearSpaceJoinReviewsForAsset(assetKey) {
  return syncSpaceJoinReviewsForAsset(assetKey, []);
}

/* 空间手动通过「添加」弹窗加入某资产后，自动消解该空间对应的新加入待审核申请 */
export function autoResolvePendingJoinForSpace(spaceKey, assetKeys = [], reviewer = '') {
  if (!spaceKey || !assetKeys.length) return true;
  const keySet = new Set(assetKeys);
  const rows = readSpaceJoinReviews();
  const at = nowText();
  let changed = false;
  for (const row of rows) {
    if (row.spaceKey === spaceKey && row.status === 'pending' && keySet.has(row.assetKey)) {
      row.status = 'approved';
      row.reviewedAt = at;
      row.reviewer = reviewer;
      changed = true;
    }
  }
  return changed ? writeSpaceJoinReviews(rows) : true;
}

export function pendingSpaceJoinReviews(spaceKey) {
  if (!spaceKey) return [];
  const seen = new Set();
  return readSpaceJoinReviews()
    .filter(row => row.spaceKey === spaceKey && row.status === 'pending')
    .map(clone)
    .reverse()
    .filter(row=>{if(seen.has(row.assetKey))return false;seen.add(row.assetKey);return true;});
}

export function resolveSpaceJoinReview(reviewId, decision, reviewer = '') {
  if (!['approved', 'rejected'].includes(decision)) return false;
  const rows = readSpaceJoinReviews();
  const target = rows.find(row => row.id === reviewId && row.status === 'pending');
  if (!target) return false;
  const at = nowText();
  for (const row of rows) {
    if (row.spaceKey !== target.spaceKey || row.assetKey !== target.assetKey || row.status !== 'pending') continue;
    row.status = decision;
    row.reviewedAt = at;
    row.reviewer = reviewer;
  }
  return writeSpaceJoinReviews(rows);
}
