function panelBounds(view, panel, divider) {
  const style = getComputedStyle(view);
  const conversationMin = parseFloat(style.getPropertyValue('--chat-pane-min'));
  const compactMin = parseFloat(style.getPropertyValue('--chat-preview-min'));
  const documentMin = parseFloat(style.getPropertyValue('--chat-document-min'));
  const max = Math.max(0, view.clientWidth - conversationMin - (divider?.offsetWidth || 0));
  const min = panel.id === 'chatDocViewer' && max >= documentMin ? documentMin : compactMin;
  return { min:Math.min(min, max), max };
}

export function setChatSplitWidth(view, panel, width, divider) {
  const { min, max } = panelBounds(view, panel, divider);
  const value = Math.round(Math.min(max, Math.max(min, width)));
  panel.style.width = value + 'px';
  return value;
}

export function initChatSplitResize(view, panel, handle, { divider, onResizeEnd } = {}) {
  const panelWidth = () => panel.getBoundingClientRect().width;
  const resize = width => setChatSplitWidth(view, panel, width, divider);

  handle.addEventListener('pointerdown', event => {
    if (event.button !== 0 || handle.hasPointerCapture(event.pointerId)) return;
    event.preventDefault();
    const { pointerId, clientX } = event;
    const startWidth = panelWidth();
    handle.setPointerCapture(pointerId);
    handle.classList.add('dragging');
    panel.classList.add('resizing');
    view.classList.add('resizing');

    function move(next) {
      if (next.pointerId === pointerId) resize(startWidth + clientX - next.clientX);
    }
    function end(next) {
      if (next.pointerId !== pointerId) return;
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('lostpointercapture', end);
      handle.classList.remove('dragging');
      panel.classList.remove('resizing');
      view.classList.remove('resizing');
      onResizeEnd?.();
    }
    handle.addEventListener('pointermove', move);
    handle.addEventListener('lostpointercapture', end);
  });

  handle.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    resize(panelWidth() + (event.key === 'ArrowLeft' ? 24 : -24));
    onResizeEnd?.();
  });
}
