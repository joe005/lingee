import { $ } from '../../core/dom.js';
import { fileExtension, fileTypeIcon } from '../../core/file-type-icon.js';
import { openChatArtifactViewer } from './doc-viewer.js';
import { activeSessionId, saveChatSessions } from './sessions.js';

export function renderAttachmentCards(container, files, onRemove) {
  for (const file of files) {
    const card = document.createElement('div');
    card.className = 'chat-file-card';
    const open = document.createElement('button');
    open.type = 'button';
    open.className = 'chat-file-open';
    open.title = file.title;

    const icon = document.createElement('img');
    icon.src = fileTypeIcon(file.title);
    icon.alt = '';
    const detail = document.createElement('span');
    const name = document.createElement('strong');
    name.textContent = file.title;
    const type = document.createElement('small');
    type.textContent = fileExtension(file.title).toUpperCase() || '文件';
    detail.append(name, type);
    open.append(icon, detail);
    open.addEventListener('click', () => openChatArtifactViewer('session:' + activeSessionId, {
      id:file.id, type:file.type || '附件', docTitle:file.title, content:file.content,
    }));
    card.append(open);

    if (onRemove) {
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'chat-file-remove';
      remove.setAttribute('aria-label', '移除 ' + file.title);
      remove.textContent = '×';
      remove.addEventListener('click', () => onRemove(file.id));
      card.append(remove);
    }
    container.append(card);
  }
}

export function renderDraftAttachments(session) {
  const list = $('#chatDraftAttachments');
  const files = session?.draftAttachments || [];
  list.replaceChildren();
  list.hidden = !files.length;
  renderAttachmentCards(list, files, id => {
    session.draftAttachments = session.draftAttachments.filter(file => file.id !== id);
    saveChatSessions();
    renderDraftAttachments(session);
    const input = $('#chatInput');
    input.dispatchEvent(new Event('input', { bubbles:true }));
    input.focus();
  });
}
