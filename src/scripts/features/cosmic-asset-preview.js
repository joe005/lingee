import { fileTypeIcon } from '../core/file-type-icon.js';

const prototypeUrl = 'https://feature.kingdee.com:1026/feature_vb/?formId=pc_devportal_main';

function esc(value) {
  const span = document.createElement('span');
  span.textContent = value;
  return span.innerHTML;
}

function docInline(text) {
  return esc(text)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');
}

function renderDocMarkup(doc) {
  const raw = String(doc.content || '');
  const title = String(doc.title || '');
  if (/\.(js|ts|java|json|sql|xml|css|ks|kws|kwp|py)$/i.test(title)) {
    return '<pre class="ca-file-pre">' + esc(raw) + '</pre>';
  }
  const out = [];
  let list = '';
  const closeList = function () {
    if (list) { out.push('</' + list + '>'); list = ''; }
  };
  raw.split(/\r?\n/).forEach(function (line) {
    const text = line.trim();
    if (!text) { closeList(); return; }
    const head = text.match(/^(#{1,6})\s+(.+)$/);
    if (head) {
      closeList();
      const lvl = head[1].length;
      const tag = lvl === 1 ? 'h3' : 'h4';
      out.push('<' + tag + ' class="ca-file-h' + (lvl === 1 ? ' ca-file-h1' : '') + '">' + docInline(head[2]) + '</' + tag + '>');
      return;
    }
    const bullet = text.match(/^[-*]\s+(.+)$/);
    if (bullet) {
      if (list !== 'ul') { closeList(); list = 'ul'; out.push('<ul>'); }
      out.push('<li>' + docInline(bullet[1]) + '</li>');
      return;
    }
    const ordered = text.match(/^\d+[.)]\s+(.+)$/);
    if (ordered) {
      if (list !== 'ol') { closeList(); list = 'ol'; out.push('<ol>'); }
      out.push('<li>' + docInline(ordered[1]) + '</li>');
      return;
    }
    closeList();
    out.push('<p>' + docInline(text) + '</p>');
  });
  closeList();
  return out.join('') || '<p class="ca-file-empty">该文件暂无内容</p>';
}

// 预览独立于详情列表，退出时原列表的滚动、排序和勾选保持不变。
export function openAssetPreview(docs, id) {
  const dialog = document.getElementById('caAssetPreview').content.firstElementChild.cloneNode(true);
  const find = selector => dialog.querySelector(selector);
  const outline = find('#caOutline');
  const scroll = find('.ca-reader-scroll');
  const article = find('article');
  const web = find('.ca-reader-web');
  const narrow = window.matchMedia('(max-width: 900px)');
  let index = docs.findIndex(doc => doc.id === id);
  let zoom = 100;
  let showOutline = !narrow.matches;

  function sizeFrame() {
    const frame = web.firstElementChild;
    if (!frame || web.hidden || !web.clientWidth) return;
    // 用实际像素确定缩放后的视口，窄屏保留桌面布局和横向滚动。
    frame.style.width = Math.max(1280, Math.floor(web.clientWidth * 100 / zoom)) + 'px';
    frame.style.height = Math.floor(web.clientHeight * 100 / zoom) + 'px';
  }
  const observer = new ResizeObserver(sizeFrame);

  function setZoom(value) {
    zoom = Math.min(200, Math.max(25, value));
    web.style.setProperty('--scale', String(zoom / 100));
    sizeFrame();
    find('[data-reset]').textContent = zoom + '%';
    find('[data-minus]').disabled = zoom === 25;
    find('[data-plus]').disabled = zoom === 200;
  }

  function display(page) {
    web.hidden = !page;
    if (page) sizeFrame();
    scroll.hidden = page;
    find('.ca-reader-scale').hidden = !page;
    find('[data-page]').setAttribute('aria-pressed', String(page));
    find('[data-notes]').setAttribute('aria-pressed', String(!page));
    const hideOutline = page || outline.childElementCount < 2;
    find('[data-outline]').hidden = hideOutline;
    outline.hidden = hideOutline || !showOutline;
    find('[data-outline]').setAttribute('aria-expanded', String(!outline.hidden));
  }

  function render() {
    const doc = docs[index];
    const html = /\.html?$/i.test(doc.title);
    const prototype = !html && doc.type === '原型设计' && /\.md$/i.test(doc.title);
    const page = prototype || (html && !!doc.content?.trim());
    const title = find('strong');
    title.textContent = title.title = doc.title;
    title.title += ' · ' + [doc.type, doc.updatedAt].filter(Boolean).join(' · ');
    find('img').src = fileTypeIcon(doc.title);
    find('.ca-reader-pager span').textContent = (index + 1) + ' / ' + docs.length;
    find('[data-prev]').disabled = index === 0;
    find('[data-next]').disabled = index === docs.length - 1;
    find('.ca-reader-switch').hidden = !prototype;
    find('[data-portal]').hidden = !prototype;
    web.replaceChildren();
    if (page) {
      const frame = document.createElement('iframe');
      frame.title = doc.title;
      if (prototype) {
        frame.src = prototypeUrl;
      } else {
        frame.setAttribute('sandbox', 'allow-scripts');
        frame.srcdoc = doc.content;
      }
      web.append(frame);
      setZoom(100);
      web.scrollTo(0, 0);
    }
    article.innerHTML = html && page ? '' : renderDocMarkup(doc);
    scroll.scrollTop = 0;
    outline.replaceChildren();
    article.querySelectorAll('.ca-file-h').forEach(heading => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = heading.textContent;
      button.onclick = () => {
        if (narrow.matches) {
          showOutline = false;
          display(false);
        }
        heading.scrollIntoView({ block: 'start' });
        scroll.focus({ preventScroll: true });
      };
      outline.append(button);
    });
    outline.scrollTop = 0;
    showOutline = !narrow.matches;
    display(page);
  }

  find('[data-portal]').onclick = () => window.open(prototypeUrl, '_blank', 'noopener,noreferrer');
  find('[data-reader-back]').onclick = () => dialog.close();
  find('[data-prev]').onclick = () => { index--; render(); };
  find('[data-next]').onclick = () => { index++; render(); };
  find('[data-page]').onclick = () => display(true);
  find('[data-notes]').onclick = () => display(false);
  find('[data-outline]').onclick = () => { showOutline = !showOutline; display(false); };
  find('[data-minus]').onclick = () => setZoom(zoom - 25);
  find('[data-plus]').onclick = () => setZoom(zoom + 25);
  find('[data-reset]').onclick = () => setZoom(100);
  dialog.addEventListener('close', () => {
    observer.disconnect();
    dialog.remove();
  }, { once: true });
  render();
  document.body.append(dialog);
  dialog.showModal();
  observer.observe(web);
  return dialog;
}
