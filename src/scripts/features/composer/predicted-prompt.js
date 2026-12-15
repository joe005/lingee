import { focusAtEnd } from '../../core/dom.js';

export const requirementsDevelopmentPrompt = '开发采购申请单';

const dismissedTurns = new WeakSet();

function nextPrompt(session, turn) {
  const candidates = [];
  if (session.cosmicRequirementsDemo) {
    if (!session.exchanges.some(exchange => exchange.developmentPreview)) candidates.push(requirementsDevelopmentPrompt);
  } else {
    if (turn.attachments?.length) candidates.push('按附件开发并预览');
    if (/需求|规格|PRD/i.test(turn.prompt)) candidates.push('按需求开发并预览');
    if (/测试|验收/.test(turn.prompt)) candidates.push('修复问题并复测');
    if (/开发|实现|单据|表单|字段/.test(turn.prompt)) candidates.push('继续开发并预览');
  }
  return candidates.find(prompt => !session.exchanges.some(exchange => exchange.prompt === prompt));
}

export function clearPredictedPrompt(editor) {
  delete editor.dataset.predictedPrompt;
  editor.removeAttribute('aria-description');
}

export function updatePredictedPrompt(editor, session) {
  clearPredictedPrompt(editor);
  if (!session || !editor.isContentEditable || editor.textContent.trim() || session.draftAttachments?.length) return;
  if (session.taskId || session.demoState || session.taskCreate || session.assetCreate || session.assetEdit
      || session.cosmicTeamDev || session.cosmicCodeRule || session.cosmicEnvInstall || session.localEnv
      || session.gitInstall || session.previewRepair || session.cosmicRouteDemo) return;
  const turn = session.exchanges.at(-1);
  if (!turn?.done || turn.waiting || turn.failure || dismissedTurns.has(turn)) return;
  const prompt = nextPrompt(session, turn);
  if (!prompt) return;
  editor.dataset.predictedPrompt = prompt;
  editor.setAttribute('aria-description', '预测消息：' + prompt + ' 按 Tab 接受，按 Esc 关闭。');
}

export function handlePredictedPromptKey(event, editor, session) {
  const prompt = editor.dataset.predictedPrompt;
  if (!prompt || event.defaultPrevented || event.isComposing || event.keyCode === 229
      || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return false;
  if (event.key !== 'Tab' && event.key !== 'Escape') return false;
  event.preventDefault();
  event.stopPropagation();
  if (event.key === 'Escape') {
    const turn = session?.exchanges.at(-1);
    if (turn) dismissedTurns.add(turn);
    clearPredictedPrompt(editor);
    return true;
  }
  editor.textContent = prompt;
  clearPredictedPrompt(editor);
  focusAtEnd(editor);
  editor.dispatchEvent(new Event('input', { bubbles:true }));
  return true;
}
