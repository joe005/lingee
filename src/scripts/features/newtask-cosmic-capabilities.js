import { $, focusAtEnd } from '../core/dom.js';
import { cosmicTemplateBatches, findCosmicCapabilityExample, localEnvironmentTemplate } from './cosmic-capabilities.js';
import { getEnvOptions } from './env.js';

function findTemplate(text) {
  const prompt = localEnvironmentTemplate.prompt;
  if (text === prompt || text.endsWith('\n\n' + prompt)) return localEnvironmentTemplate;
  return findCosmicCapabilityExample(text);
}

export function initNewtaskCosmicCapabilities(grid) {
  const input = $('#composerInput');
  let offset = 0;
  let displayedExamples;

  const pageSize = 3;
  const templates = cosmicTemplateBatches.flat();
  const emptyEnvTemplates = [localEnvironmentTemplate, ...templates];
  const buttons = Array.from({ length:pageSize }, (_, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'nt-template-card nt-capability-card';
    button.addEventListener('click', () => insertExample(displayedExamples[index]));
    return button;
  });
  function syncSelection() {
    const selected = findTemplate(input.textContent);
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(button.dataset.cosmicCapability === selected?.id));
    }
  }

  function renderBatch(advance = 0) {
    const rows = getEnvOptions().length ? templates : emptyEnvTemplates;
    offset = (offset + advance) % rows.length;
    displayedExamples = Array.from({ length:Math.min(pageSize, rows.length) },
      (_, index) => rows[(offset + index) % rows.length]);
    for (const [index, button] of buttons.entries()) {
      const example = displayedExamples[index];
      if (!example) {
        button.remove();
        continue;
      }
      button.dataset.cosmicCapability = example.id;
      button.dataset.templatePrompt = example.prompt;
      button.textContent = example.title;
      button.setAttribute('aria-label', example.title + '，' + example.label);
      if (button.parentNode !== grid) grid.append(button);
    }
    syncSelection();
  }

  function insertExample(example) {
    const trailingText = input.lastChild;
    const previous = trailingText?.nodeType === Node.TEXT_NODE && findTemplate(trailingText.data);
    if (previous && trailingText.data.endsWith(previous.prompt)) {
      trailingText.data = trailingText.data.slice(0, -previous.prompt.length) + example.prompt;
    } else if (input.textContent.trim()) {
      input.append(document.createTextNode('\n\n' + example.prompt));
    } else {
      input.textContent = example.prompt;
    }
    input.dispatchEvent(new Event('input', { bubbles:true }));
    syncSelection();
    focusAtEnd(input);
  }

  new MutationObserver(syncSelection).observe(input, { childList:true, subtree:true, characterData:true });
  document.addEventListener('lingee:envs-changed', () => renderBatch());
  renderBatch();
  return function refresh() {
    renderBatch(pageSize);
  };
}
