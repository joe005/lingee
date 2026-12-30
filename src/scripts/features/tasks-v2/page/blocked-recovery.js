import blockedRecoveryTemplate from '../../../../modals/tasks/blocked-recovery.html?raw';
import { toast } from '../../../core/toast.js';
import { tkCurrentStageHandlerId, tkGetPerson, tkGetTasks, tkIsProjectOwner, tkUpdateTask } from '../data.js';
import { returnableStages } from '../stage-return.js';
import { render } from './layout.js';
import { retryBlockedTask } from './utils.js';

const RESET_REASON_MAX = 500;

/* 阻塞任务恢复弹窗（BG-2026-247775 / BG-2026-247776 定稿）：
   入口由 lingee:task-blocked-recovery 自定义事件触发（detail: { taskId, mode: 'menu' | 'reason', trigger }）。
   精简 4 项：重置本阶段 / 强制重试 / 退回 / 取消任务（编辑、转交留在外层 ··· 菜单与详情抽屉）。 */
export function initBlockedRecovery() {
  const host = document.createElement('div');
  host.innerHTML = blockedRecoveryTemplate;
  const dialogs = {
    menu: host.querySelector('#tkRecoveryMenuDialog'),
    cancel: host.querySelector('#tkRecoveryCancelDialog'),
    forceRetry: host.querySelector('#tkRecoveryForceRetryDialog'),
    reset: host.querySelector('#tkRecoveryResetDialog'),
    reason: host.querySelector('#tkRecoveryReasonDialog'),
  };
  Object.values(dialogs).forEach(dialog => document.body.appendChild(dialog));

  let activeTaskId = null;
  let opener = null;
  let probing = false;
  let copyValues = { repo: '', path: '' };

  const taskOf = () => tkGetTasks().find(row => row.id === activeTaskId);
  const subtitleOf = task => [task?.code, task?.title].filter(Boolean).join(' · ');
  const closeAll = () => {
    Object.values(dialogs).forEach(dialog => { if (dialog.open) dialog.close(); });
  };
  const showDialog = (dialog, focusEl) => {
    closeAll();
    dialog.showModal();
    if (focusEl) focusEl.focus();
  };

  Object.values(dialogs).forEach(dialog => {
    dialog.querySelectorAll('[data-recovery-close]').forEach(btn => {
      btn.addEventListener('click', () => dialog.close());
    });
    dialog.addEventListener('close', () => {
      const anyOpen = Object.values(dialogs).some(item => item.open);
      if (!anyOpen && opener?.isConnected) opener.focus();
    });
  });

  function openMenu(task) {
    dialogs.menu.querySelector('[data-recovery-subtitle]').textContent = subtitleOf(task);
    const returnBtn = dialogs.menu.querySelector('[data-recovery-action="return"]');
    const returnHint = dialogs.menu.querySelector('[data-return-hint]');
    const hasReturnTarget = returnableStages(task).length > 0;
    returnBtn.disabled = !hasReturnTarget;
    returnHint.hidden = hasReturnTarget;
    returnBtn.querySelector('.tk-recovery-row-chev').classList.toggle('is-pushed', hasReturnTarget);

    const isOwner = tkIsProjectOwner(task.project, task.workspaceId);
    const cancelBtn = dialogs.menu.querySelector('[data-recovery-action="cancel"]');
    const cancelCard = dialogs.menu.querySelector('[data-cancel-card]');
    const cancelHint = dialogs.menu.querySelector('[data-cancel-hint]');
    cancelBtn.disabled = !isOwner;
    cancelCard.classList.toggle('is-disabled', !isOwner);
    cancelHint.textContent = isOwner ? '不可撤销' : '仅负责人可操作';
    cancelHint.classList.toggle('tk-recovery-row-hint--danger', isOwner);

    const forceHint = dialogs.menu.querySelector('[data-force-retry-hint]');
    forceHint.textContent = probing ? '检查会话中…' : '中止旧会话';
    dialogs.menu.querySelector('[data-recovery-action="forceRetry"]').disabled = probing;

    showDialog(dialogs.menu);
  }

  function openCancel(task) {
    dialogs.cancel.querySelector('[data-cancel-lead]').textContent = '确定取消「' + (task.code || task.title) + '」吗？';
    dialogs.cancel.querySelector('[data-cancel-desc]').textContent = (task.title ? task.title + ' ' : '') + '将标记为「已取消」并从看板移除，未完成的阶段一并取消，该操作不可撤销。';
    showDialog(dialogs.cancel, dialogs.cancel.querySelector('[data-recovery-default-focus]'));
  }

  function openForceRetry(task) {
    dialogs.forceRetry.querySelector('[data-force-lead]').textContent = '确定强制重试「' + (task.code || task.title) + '」吗？';
    dialogs.forceRetry.querySelector('[data-force-desc]').textContent = (task.title ? task.title + ' ' : '') + '的上次会话可能仍在运行但无响应。继续将中止该会话并重跑本阶段，未保存的进度可能丢失。';
    showDialog(dialogs.forceRetry, dialogs.forceRetry.querySelector('[data-recovery-default-focus]'));
  }

  const resetTextarea = dialogs.reset.querySelector('#tkRecoveryResetReason');
  const resetCount = dialogs.reset.querySelector('[data-reset-count]');
  const resetError = dialogs.reset.querySelector('[data-reset-error]');
  const resetSubmit = dialogs.reset.querySelector('[data-reset-submit]');
  const syncResetCount = () => {
    const len = Array.from(resetTextarea.value).length;
    const over = len > RESET_REASON_MAX;
    resetCount.textContent = len + '/' + RESET_REASON_MAX;
    resetCount.classList.toggle('is-over', over);
    resetTextarea.classList.toggle('is-error', over);
    resetError.hidden = !over;
    resetSubmit.disabled = over;
  };
  resetTextarea.addEventListener('input', syncResetCount);

  function openReset(task) {
    dialogs.reset.querySelector('[data-reset-subtitle]').textContent = subtitleOf(task);
    resetTextarea.value = '';
    syncResetCount();
    showDialog(dialogs.reset, resetTextarea);
  }

  function openReason(task) {
    const stageName = task.blockedRun?.stageName || task.executionStageId || '当前阶段';
    const reasonText = task.blockedRun?.reason || '会话已结束，但本任务要求的阶段尚未全部完成。';
    const handlerId = tkCurrentStageHandlerId(task) || task.assignee;
    const handler = handlerId ? tkGetPerson(handlerId) : null;
    const repoUrl = task.repoUrl || 'https://git.kingdee.com/feature_planning/build-test';
    const repoShort = repoUrl.replace(/^https?:\/\/[^/]+\//, '');
    const localPath = task.localDir || '~/lingeebuild/workspaces/…/' + (task.project || 'default');
    copyValues = { repo: repoUrl, path: localPath };
    dialogs.reason.querySelector('[data-reason-stage]').textContent = '执行已停止 · ' + stageName;
    dialogs.reason.querySelector('[data-reason-text]').textContent = reasonText;
    dialogs.reason.querySelector('[data-reason-handler]').textContent = handler?.name || '—';
    const repoEl = dialogs.reason.querySelector('[data-reason-repo]');
    repoEl.textContent = repoShort;
    repoEl.title = repoUrl;
    const pathEl = dialogs.reason.querySelector('[data-reason-path]');
    pathEl.textContent = localPath;
    pathEl.title = localPath;
    showDialog(dialogs.reason);
  }

  dialogs.menu.querySelector('[data-recovery-action="reset"]').addEventListener('click', () => {
    const task = taskOf();
    if (task) openReset(task);
  });

  dialogs.menu.querySelector('[data-recovery-action="forceRetry"]').addEventListener('click', () => {
    const task = taskOf();
    if (!task || probing) return;
    probing = true;
    const forceBtn = dialogs.menu.querySelector('[data-recovery-action="forceRetry"]');
    const forceHint = dialogs.menu.querySelector('[data-force-retry-hint]');
    forceBtn.disabled = true;
    forceHint.textContent = '检查会话中…';
    setTimeout(() => {
      probing = false;
      forceBtn.disabled = false;
      forceHint.textContent = '中止旧会话';
      const current = taskOf();
      if (current && dialogs.menu.open) openForceRetry(current);
    }, 350);
  });

  dialogs.menu.querySelector('[data-recovery-action="return"]').addEventListener('click', () => {
    const task = taskOf();
    if (!task || !returnableStages(task).length) return;
    closeAll();
    const existing = document.querySelector('[data-task-stage-return="' + task.id + '"]');
    if (existing) { existing.click(); return; }
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.hidden = true;
    trigger.dataset.taskStageReturn = String(task.id);
    document.body.appendChild(trigger);
    trigger.click();
    trigger.remove();
  });

  dialogs.menu.querySelector('[data-recovery-action="cancel"]').addEventListener('click', () => {
    const task = taskOf();
    if (task && tkIsProjectOwner(task.project, task.workspaceId)) openCancel(task);
  });

  dialogs.cancel.querySelector('[data-recovery-confirm-cancel]').addEventListener('click', () => {
    const task = taskOf();
    if (!task) return;
    tkUpdateTask(task.id, { status: 'canceled' });
    closeAll();
    render();
    toast('任务已取消', 'success');
  });

  dialogs.forceRetry.querySelector('[data-recovery-confirm-force]').addEventListener('click', () => {
    const task = taskOf();
    if (!task) return;
    closeAll();
    retryBlockedTask(task);
    toast('已发起强制重试', 'success');
  });

  dialogs.reset.querySelector('[data-reset-form]').addEventListener('submit', event => {
    event.preventDefault();
    const task = taskOf();
    if (!task) return;
    if (Array.from(resetTextarea.value).length > RESET_REASON_MAX) {
      syncResetCount();
      return;
    }
    tkUpdateTask(task.id, { status: 'backlog' });
    closeAll();
    render();
    toast('已重置，本阶段回到待开始', 'success');
  });

  dialogs.reason.querySelectorAll('[data-copy-field]').forEach(btn => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.copyField;
      const value = copyValues[key] || '';
      if (value) navigator.clipboard?.writeText(value).catch(() => {});
      toast(key === 'repo' ? '已复制完整仓库地址' : '已复制完整目录路径', 'success');
    });
  });

  dialogs.reason.querySelector('[data-reason-open-menu]').addEventListener('click', () => {
    const task = taskOf();
    if (task) openMenu(task);
  });

  dialogs.reason.querySelector('[data-reason-retry]').addEventListener('click', () => {
    const task = taskOf();
    if (!task) return;
    closeAll();
    retryBlockedTask(task);
  });

  document.addEventListener('lingee:task-blocked-recovery', event => {
    const taskId = Number(event.detail?.taskId);
    const task = tkGetTasks().find(row => row.id === taskId);
    if (!task || task.status !== 'blocked') return;
    activeTaskId = task.id;
    opener = event.detail?.trigger || null;
    if (event.detail?.mode === 'reason') openReason(task);
    else openMenu(task);
  });
}
