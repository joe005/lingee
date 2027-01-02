import { tkCurrentUserId } from './tasks-v2/data.js';

function recordKey(key) {
  return 'lingee.assets.' + key + '.' + (tkCurrentUserId() || 'guest');
}

// 本地仅记录变动，刷新时与原型内置数据合并。
export function readAppChanges(key) {
  const records = JSON.parse(localStorage.getItem(recordKey(key)) || '[]');
  return new Map(records);
}

export function saveAppChange(key, id, value) {
  try {
    const changes = readAppChanges(key);
    changes.set(id, value);
    localStorage.setItem(recordKey(key), JSON.stringify([...changes]));
    return true;
  } catch {
    return false;
  }
}
