/* 协作开发空间「加入审核」记录：
   与企业资产的整体数据审核（上架审核）分离。当开发智能体或团队设置为「指定空间可见」时，
   会在每个被指定且尚未添加该资产的空间下生成一条待审核的加入申请；
   空间管理员在「设置 › 智能体/智能体团队 › 待审核」中点「通过」即自动添加到当前空间，
   点「拒绝」则不添加（该资产仍保留在当前空间的「添加」列表中，可后续手动添加）。 */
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

/* 为指定空间生成待审核的加入申请；已添加或已有待审核申请的空间不重复生成。 */
export function enqueueSpaceJoinReviews({
  assetKey,
  kind,
  assetId,
  assetName,
  version = '',
  spaces = [],
  submitter = '',
  note = '',
  isAlreadyInSpace = () => false,
}) {
  if (!assetKey || !Array.isArray(spaces) || !spaces.length) return true;
  const rows = readSpaceJoinReviews();
  const at = nowText();
  const stamp = Date.now();
  let changed = false;
  spaces.forEach((spaceKey, index) => {
    if (!spaceKey) return;
    if (isAlreadyInSpace(spaceKey, assetKey)) return;
    const existing = rows.find(row => row.spaceKey === spaceKey && row.assetKey === assetKey && row.status === 'pending');
    if (existing) {
      if (version && existing.version !== version) {
        existing.version = version;
        existing.assetName = assetName || existing.assetName;
        existing.submitter = submitter || existing.submitter;
        existing.note = note || existing.note;
        existing.at = at;
        changed = true;
      }
      return;
    }
    rows.push({
      id: `sjr-${stamp}-${index}`,
      spaceKey,
      assetKey,
      kind,
      assetId,
      assetName: assetName || assetId,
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

/* 资产下架或删除时，清理所有关联的待审核加入申请 */
export function clearSpaceJoinReviewsForAsset(assetKey) {
  return syncSpaceJoinReviewsForAsset(assetKey, []);
}

/* 空间手动通过「添加」弹窗加入某资产后，自动消解该空间对应的待审核申请 */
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
  return readSpaceJoinReviews()
    .filter(row => row.spaceKey === spaceKey && row.status === 'pending')
    .map(clone)
    .reverse();
}

export function resolveSpaceJoinReview(reviewId, decision, reviewer = '') {
  if (!['approved', 'rejected'].includes(decision)) return false;
  const rows = readSpaceJoinReviews();
  const target = rows.find(row => row.id === reviewId && row.status === 'pending');
  if (!target) return false;
  target.status = decision;
  target.reviewedAt = nowText();
  target.reviewer = reviewer;
  return writeSpaceJoinReviews(rows);
}
