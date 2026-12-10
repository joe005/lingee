const ORDER_KEY = 'lingeeDevAssetTabOrder';
const TAB_SELECTOR = '.da-tab[data-da-tab]';

function readOrder() {
  try {
    const order = JSON.parse(localStorage.getItem(ORDER_KEY));
    return Array.isArray(order) ? order : [];
  } catch {
    return [];
  }
}

export function initDevAssetTabs() {
  const tabLists = [...document.querySelectorAll('.da-tabs')]
    .map(nav => ({ nav, tabs: [...nav.querySelectorAll(TAB_SELECTOR)] }))
    .filter(({ tabs }) => tabs.length > 0);
  const defaultOrder = tabLists[0]?.tabs.map(tab => tab.dataset.daTab) ?? [];
  let order = [...new Set([...readOrder(), ...defaultOrder])]
    .filter(id => defaultOrder.includes(id));

  function applyOrder(sourceNav) {
    for (const { nav, tabs } of tabLists) {
      if (nav === sourceNav) continue;
      const byId = new Map(tabs.map(tab => [tab.dataset.daTab, tab]));
      for (const id of order) nav.append(byId.get(id));
    }
  }

  function moveTab(nav, tab, before) {
    const focused = document.activeElement === tab;
    nav.insertBefore(tab, before);
    order = [...nav.children].map(item => item.dataset.daTab);
    applyOrder(nav);
    if (focused) tab.focus({ preventScroll: true });
    try {
      localStorage.setItem(ORDER_KEY, JSON.stringify(order));
    } catch {
      // The new order still applies for this visit if storage is unavailable.
    }
  }

  applyOrder();
  for (const { nav, tabs } of tabLists) {
    let draggedTab = null;
    let marker = null;
    function clearMarker() {
      marker?.removeAttribute('data-da-drop');
      marker = null;
    }
    function endDrag() {
      clearMarker();
      draggedTab?.classList.remove('is-dragging');
      draggedTab = null;
    }
    function getDropTarget(clientX) {
      const siblings = [...nav.children].filter(tab => tab !== draggedTab);
      const before = siblings.find(tab => {
        const bounds = tab.getBoundingClientRect();
        return clientX < bounds.left + bounds.width / 2;
      }) ?? null;
      return { before, markerTab: before ?? siblings.at(-1) };
    }

    for (const tab of tabs) {
      tab.draggable = true;
      tab.setAttribute('aria-keyshortcuts', 'Alt+Shift+ArrowLeft Alt+Shift+ArrowRight');
      tab.addEventListener('dragstart', event => {
        draggedTab = tab;
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', tab.textContent.trim());
        tab.classList.add('is-dragging');
      });
      tab.addEventListener('dragend', endDrag);
      tab.addEventListener('keydown', event => {
        if (!event.altKey || !event.shiftKey || event.ctrlKey || event.metaKey) return;
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        const left = event.key === 'ArrowLeft';
        const neighbor = left ? tab.previousElementSibling : tab.nextElementSibling;
        if (neighbor) moveTab(nav, tab, left ? neighbor : neighbor.nextElementSibling);
      });
    }

    nav.addEventListener('dragover', event => {
      if (!draggedTab) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = 'move';
      clearMarker();
      const { before, markerTab } = getDropTarget(event.clientX);
      if (before === draggedTab.nextElementSibling) return;
      marker = markerTab;
      marker.dataset.daDrop = before ? 'before' : 'after';
    });
    nav.addEventListener('dragleave', event => {
      if (!nav.contains(event.relatedTarget)) clearMarker();
    });
    nav.addEventListener('drop', event => {
      if (!draggedTab) return;
      event.preventDefault();
      const tab = draggedTab;
      const { before } = getDropTarget(event.clientX);
      endDrag();
      if (before !== tab.nextElementSibling) moveTab(nav, tab, before);
    });
  }
}
