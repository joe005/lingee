import '../../styles/parts/env-picker.css';
import { $, $$ } from '../core/dom.js';
import { showView } from '../core/view.js';
import { closeAll } from './dropdown.js';
import { getEnvOptions } from './env.js';

/* 新会话和会话读取设置页的同一份 ERP 环境，授权及启用操作由 env.js 处理。 */
const authorization = {
  expired: ['授权已失效', '重新授权'],
  revoked: ['已断开连接', '重新授权'],
  none: ['未授权', '去授权'],
};
const checkIcon = '<svg class="env-pick-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';

function emit(action, id) {
  document.dispatchEvent(new CustomEvent('lingee:env-' + action, { detail: { id } }));
}

export function initEnvPicker() {
  const roots = $$('[data-env-picker]');
  let options = [];

  function refresh() {
    options = getEnvOptions();
    const enabled = options.find(env => env.enabled);
    roots.forEach(root => {
      const chip = $('[data-chip]', root);
      const emptyMenu = $('.env-pick-empty', root);
      const fallback = emptyMenu ? '选择环境' : (options.length ? '未启用环境' : '配置环境');
      const label = enabled?.name || fallback;
      const reason = enabled?.pending ? authorization[enabled.pending][0] : '';
      root.classList.toggle('is-empty', !options.length);
      root.classList.toggle('is-warn', !enabled || !!reason);
      if (chip) {
        $('.chip-label', chip).textContent = label;
        $('.env-pick-warn', chip).textContent = reason;
        chip.setAttribute('aria-label', 'ERP 环境：' + label + (reason ? '，' + reason : ''));
        if (options.length) chip.setAttribute('aria-haspopup', 'listbox');
        else {
          chip.removeAttribute('aria-haspopup');
          if (!emptyMenu) root.classList.remove('open');
        }
        if (emptyMenu) {
          emptyMenu.hidden = !!options.length;
          $('.env-pick-foot', root).hidden = !options.length;
        }
      } else {
        $('[data-env-state]', root).textContent = enabled?.name || (options.length ? '未启用' : '');
        $('[data-env-toggle]', root).setAttribute('aria-expanded', String(root.classList.contains('expanded') && !!options.length));
      }

      const list = $('.env-pick-list', root);
      const focusedId = list.contains(document.activeElement) ? document.activeElement.dataset.envId : '';
      list.replaceChildren(...options.map(env => {
        const item = document.createElement('div');
        item.className = 'app-item env-pick-item' + (env.enabled ? ' checked' : '');
        item.role = 'option';
        item.tabIndex = -1;
        item.dataset.envId = env.id;
        item.setAttribute('aria-selected', String(env.enabled));
        item.title = env.url;
        item.innerHTML = '<div class="app-item-info"><span class="env-pick-name-text"></span><span class="env-pick-meta"></span>' + checkIcon + '</div>';
        $('.env-pick-name-text', item).textContent = env.name;
        $('.env-pick-meta', item).textContent = env.pending ? authorization[env.pending][1] : '';
        return item;
      }));
      if (focusedId) {
        const option = $('.env-pick-item[data-env-id="' + focusedId + '"]', list);
        (option || chip || $('[data-env-toggle]', root)).focus();
      }
    });
  }

  function choose(id) {
    const target = options.find(env => env.id === id);
    if (!target) return;
    if (target.pending) {
      emit('reauth', id);
      return;
    }
    if (!target.enabled) emit('enable', id);
  }

  roots.forEach(root => {
    const chip = $('[data-chip]', root);
    const list = $('.env-pick-list', root);
    const toggle = $('[data-env-toggle]', root);
    const emptyMenu = $('.env-pick-empty', root);
    const trigger = chip || toggle;
    function focusOption(step) {
      const items = options.length
        ? [...$$('.env-pick-item', list), ...(emptyMenu ? $$('.env-pick-foot button', root) : [])]
        : $$('button', emptyMenu);
      const current = items.indexOf(document.activeElement);
      const next = current < 0 ? (step > 0 ? 0 : items.length - 1) : (current + step + items.length) % items.length;
      items[next]?.focus();
    }
    function selectOption(item) {
      closeAll(null);
      trigger.focus();
      choose(item.dataset.envId);
    }

    if (chip) {
      chip.addEventListener('click', () => {
        const open = root.classList.contains('open');
        closeAll(null);
        if (!options.length && !emptyMenu) emit('create');
        else if (!open) root.classList.add('open');
      });
      $('.env-pick-menu', root).addEventListener('click', event => {
        const action = event.target.closest('[data-env-act]')?.dataset.envAct;
        if (!action) return;
        closeAll(null);
        if (action === 'create') {
          chip.focus();
          emit('create');
        } else if (action === 'install') {
          document.dispatchEvent(new Event('lingee:cosmic-env-install'));
        }
      });
      new MutationObserver(() => {
        chip.setAttribute('aria-expanded', String(root.classList.contains('open')));
      }).observe(root, { attributes: true, attributeFilter: ['class'] });
    } else {
      function toggleGroup() {
        if (!options.length) return;
        root.classList.toggle('expanded');
        toggle.setAttribute('aria-expanded', String(root.classList.contains('expanded')));
      }
      toggle.addEventListener('click', event => {
        event.stopPropagation();
        if (!event.target.closest('[data-env-act]')) toggleGroup();
      });
      toggle.addEventListener('keydown', event => {
        if (event.target === toggle && ['Enter', ' '].includes(event.key)) {
          event.preventDefault();
          toggleGroup();
        }
      });
      $('[data-env-act="create"]', root).addEventListener('click', event => {
        event.stopPropagation();
        closeAll(null);
        emit('create');
      });
    }
    list.addEventListener('click', event => {
      event.stopPropagation();
      const item = event.target.closest('.env-pick-item');
      if (item) selectOption(item);
    });
    root.addEventListener('keydown', event => {
      const open = root.classList.contains(chip ? 'open' : 'expanded');
      if (event.key === 'Escape' && open) {
        event.stopPropagation();
        closeAll(null);
        trigger.focus();
      } else if ((options.length || emptyMenu) && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
        event.preventDefault();
        if (!open) trigger.click();
        focusOption(event.key === 'ArrowDown' ? 1 : -1);
      } else if (open && event.key === 'Enter' && event.target.matches('.env-pick-item')) {
        event.preventDefault();
        selectOption(event.target);
      }
    });
    $('.env-pick-foot .env-pick-manage:not([data-env-act])', root)?.addEventListener('click', () => {
      showView('settings');
      $$('.nav-item').forEach(item => item.classList.remove('active'));
    });
  });

  document.addEventListener('lingee:envs-changed', refresh);
  document.addEventListener('lingee:env-select', event => {
    refresh();
    choose(event.detail.id);
  });
  document.addEventListener('lingee:env-authorized', event => {
    refresh();
    choose(event.detail.id);
  });
  refresh();
}
