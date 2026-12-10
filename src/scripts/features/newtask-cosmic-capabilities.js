import { $, focusAtEnd } from '../core/dom.js';
import { cosmicTemplateBatches, findCosmicCapabilityExample, localEnvironmentTemplate } from './cosmic-capabilities.js';
import { getEnvOptions } from './env.js';

const documentIcon = '<path d="M6 3h8l4 4v14H6zM14 3v5h4M9 12h6m-6 4h6"/>';
const templateIcons = {
  'install-local-environment': '<rect x="3" y="4" width="18" height="6" rx="2"/><rect x="3" y="14" width="18" height="6" rx="2"/><path d="M7 7h.01M7 17h.01"/>',
  requirements: documentIcon,
  architecture: '<rect x="9" y="3" width="6" height="5" rx="1"/><rect x="3" y="16" width="6" height="5" rx="1"/><rect x="15" y="16" width="6" height="5" rx="1"/><path d="M12 8v4m-6 4v-4h12v4"/>',
  form: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7h8M8 11h3m3 0h2M8 15h3m3 0h2"/>',
  flow: '<path d="M4 8h15m-4-4 4 4-4 4M20 16H5m4-4-4 4 4 4"/>',
  'form-ui-rebuild': '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M9 9v11"/>',
  'purchase-form-extension': '<path d="M12 20H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v6M8 8h8m-8 4h4m5 1v8m-4-4h8"/>',
  'amount-script': '<path d="m8 6-5 6 5 6m8-12 5 6-5 6m-2-15-4 18"/>',
  'production-dashboard': '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 15v1m5-6v6m5-8v8"/>',
  'api-mcp': '<path d="M5 6h5m4 0h5M12 8v3m-5 4v-2h10v2"/><circle cx="12" cy="6" r="2"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>',
  numbering: '<path d="m10 3-4 18M18 3l-4 18M4 9h17M3 15h17"/>',
  approval: '<circle cx="5" cy="5" r="2"/><circle cx="19" cy="8" r="2"/><circle cx="5" cy="19" r="2"/><path d="M5 7v10m14-7c0 5-6 7-12 7"/>',
  print: '<path d="M7 8V3h10v5M7 17H4V8h16v9h-3M7 13h10v8H7zM16 11h.01"/>',
  'integration-connection': '<path d="m10 14 4-4m-6 7-1 1a3.5 3.5 0 0 1-5-5l4-4a3.5 3.5 0 0 1 5 0m2 6a3.5 3.5 0 0 0 5 0l4-4a3.5 3.5 0 0 0-5-5l-1 1"/>',
  'purchase-validation': '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2m6 2V2m-6 11 2 2 4-5"/>',
  'purchase-build-deploy': '<path d="M20 13v5l-8 4-8-4v-5l8-4 8 4Zm-16 0 8 4 8-4m-8 4v5m0-14V2M9 5l3-3 3 3"/>',
  'purchase-operations': '<path d="M3 12h4l3-7 4 14 3-7h4"/>',
};

function findTemplate(text) {
  const prompt = localEnvironmentTemplate.prompt;
  if (text === prompt || text.endsWith('\n\n' + prompt)) return localEnvironmentTemplate;
  return findCosmicCapabilityExample(text);
}

export function initNewtaskCosmicCapabilities(grid) {
  const input = $('#composerInput');
  let offset = 0;
  let displayedExamples;

  const pageSize = 6;
  const templates = cosmicTemplateBatches.flat();
  const emptyEnvTemplates = [localEnvironmentTemplate, ...templates];
  const buttons = Array.from({ length:pageSize }, (_, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'nt-template-card nt-capability-card';
    button.innerHTML = '<span class="nt-template-type"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"></svg><span></span></span>'
      + '<span class="nt-template-title"></span>';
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
      $('.nt-template-type > svg', button).innerHTML = templateIcons[example.id] || documentIcon;
      $('.nt-template-type > span', button).textContent = example.label;
      $('.nt-template-title', button).textContent = example.title;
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
