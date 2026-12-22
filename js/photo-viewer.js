// ── VISUALIZADOR DE FOTOS ──
// Cartão à direita do mapa (js/ui/palco-visualizador.js). Não é modal: o mapa
// continua usável. showViewer(spec) é a entrada genérica:
// { title (texto ou função que devolve o texto), titleReadOnly, onTitle(text),
//   entries() → [{ imageId, caption, date }] ou null quando o dono sumiu (fecha),
//   index, onCaption(entry, text), onDate(entry, iso), onAdd(dataUrl) → entrada nova,
//   onReplace(entry, dataUrl) ou null, onRemove(entry), onRemoveAll() ou null, emptyText }
// A cada renderSidebar o visualizador relê entries(): segue o desfazer.

let _viewer = null;     // { spec, index, imageId, count, loading, badDate }
let _viewerToken = 0;   // muda ao abrir e ao fechar: leitura que termina depois não anexa nada

function photoViewerOpen() { return !!_viewer; }

function showViewer(spec) {
  _viewerToken++;
  _viewer = { spec, index: Math.max(0, spec.index || 0), imageId: null, count: null, loading: false, badDate: null };
  openPhotoMarkerId = spec.markerId || null;
  hideViewerError();
  document.getElementById('photo-viewer').style.display = '';
  refreshViewer();
  scheduleRender();
  return true;
}

// Visualizador de um marcador do mapa; false para marcador desconhecido
function openPhotoViewer(markerId, index) {
  if (!photoMarkerById(markerId)) return false;
  const marker = () => photoMarkerById(markerId);
  showViewer({
    markerId,
    title: () => (marker() ? marker().label : ''),
    titleReadOnly: false,
    onTitle: text => updatePhotoMarker(markerId, { label: text }),
    entries: () => (marker() ? marker().photos : null),
    index: index || 0,
    onCaption: (entry, text) => updateMarkerPhoto(markerId, entry.imageId, { caption: text }),
    onDate: (entry, iso) => updateMarkerPhoto(markerId, entry.imageId, { date: iso }),
    onAdd: dataUrl => {
      const id = addImageData(dataUrl);
      return id ? addMarkerPhoto(markerId, id, {}) : null;
    },
    onReplace: (entry, dataUrl) => {
      const id = addImageData(dataUrl);
      if (id) replaceMarkerPhoto(markerId, entry.imageId, id);
    },
    onRemove: entry => removeMarkerPhoto(markerId, entry.imageId),
    onRemoveAll: () => deletePhotoMarker(markerId),
    emptyText: 'Nenhuma foto neste marcador.'
  });
  return true;
}

function closePhotoViewer() {
  _viewerToken++;
  _viewer = null;
  openPhotoMarkerId = null;
  hideViewerError();
  document.getElementById('photo-viewer').style.display = 'none';
  scheduleRender();
}

function showViewerError(text) {
  const el = document.getElementById('photo-viewer-alert');
  el.textContent = text || '';
  el.style.display = '';
}

function hideViewerError() {
  document.getElementById('photo-viewer-alert').style.display = 'none';
}

function viewerEntries() {
  return _viewer ? _viewer.spec.entries() : null;
}

function viewerEntry() {
  const list = viewerEntries();
  return list && _viewer ? list[_viewer.index] || null : null;
}

// Valor de um campo, sem atrapalhar quem está digitando nele
function setViewerField(el, v) {
  if (el.value !== v && document.activeElement !== el) el.value = v;
}

function showEl(id, on) {
  document.getElementById(id).style.display = on ? '' : 'none';
}

// Relê as fotos e redesenha o cartão. Foto que saiu: fica na anterior.
function refreshViewer() {
  if (!_viewer) return;
  const v = _viewer, spec = v.spec;
  const list = spec.entries();
  if (!list) { closePhotoViewer(); return; }
  let i = v.index;
  if (v.imageId) {
    const j = list.findIndex(e => e.imageId === v.imageId);
    if (j >= 0) i = j;
    else if (v.count !== null && list.length < v.count) i = v.index - 1;
  }
  i = Math.max(0, Math.min(i, list.length - 1));
  const entry = list[i] || null;
  v.index = entry ? i : 0;
  v.imageId = entry ? entry.imageId : null;
  v.count = list.length;

  const loading = v.loading;
  const src = entry ? state.images[entry.imageId] : undefined;
  const hasImg = typeof src === 'string';
  const title = typeof spec.title === 'function' ? spec.title() : spec.title;
  const nameEl = document.getElementById('photo-viewer-name');
  setViewerField(nameEl, title || '');
  nameEl.readOnly = !!spec.titleReadOnly || !spec.onTitle;

  const stage = document.getElementById('photo-viewer-stage');
  stage.classList.toggle('is-missing', !loading && !!entry && !hasImg);
  stage.classList.toggle('is-empty', !loading && !entry);
  const img = document.getElementById('photo-viewer-img');
  if (hasImg && !loading) {
    if (img.getAttribute('src') !== src) img.setAttribute('src', src);
    img.style.display = '';
  } else {
    img.style.display = 'none';
  }
  showEl('photo-viewer-spinner', loading);
  const msg = loading ? 'Carregando foto…'
    : !entry ? (spec.emptyText || '')
      : !hasImg ? 'Foto não disponível: recarregue o JSON.' : '';
  document.getElementById('photo-viewer-msg').textContent = msg;
  showEl('photo-viewer-msg', !!msg);
  showEl('photo-viewer-add-first', !loading && !entry && !!spec.onAdd);

  const varias = !loading && list.length > 1;
  showEl('photo-viewer-prev', varias);
  showEl('photo-viewer-next', varias);
  showEl('photo-viewer-count', varias);
  document.getElementById('photo-viewer-prev').disabled = v.index === 0;
  document.getElementById('photo-viewer-next').disabled = v.index >= list.length - 1;
  document.getElementById('photo-viewer-count').textContent = varias ? (v.index + 1) + ' / ' + list.length : '';

  const comFoto = !loading && !!entry;
  const dateEl = document.getElementById('photo-viewer-date');
  showEl('photo-viewer-date', comFoto);
  // data recusada continua no campo enquanto a foto é a mesma
  const dataRuim = !!entry && v.badDate === entry.imageId;
  if (!dataRuim) {
    v.badDate = null;
    setViewerField(dateEl, entry ? formatPhotoDate(entry.date) : '');
  }
  dateEl.classList.toggle('is-invalid', dataRuim);
  dateEl.readOnly = !spec.onDate;
  const capEl = document.getElementById('photo-viewer-caption');
  showEl('photo-viewer-caption', comFoto);
  setViewerField(capEl, entry ? entry.caption || '' : '');
  capEl.readOnly = !spec.onCaption;

  showEl('photo-viewer-add', comFoto && hasImg && !!spec.onAdd);
  showEl('photo-viewer-replace', comFoto && !!spec.onReplace);
  showEl('photo-viewer-del', comFoto && hasImg && !!spec.onRemove);
  showEl('photo-viewer-del-marker', !!spec.onRemoveAll);
}

function viewerGo(delta) {
  if (!_viewer) return;
  hideViewerError();
  const list = viewerEntries() || [];
  const i = Math.max(0, Math.min(_viewer.index + delta, list.length - 1));
  if (list[i]) { _viewer.index = i; _viewer.imageId = list[i].imageId; }
  refreshViewer();
}

function viewerNext() { viewerGo(1); }
function viewerPrev() { viewerGo(-1); }

function viewerTitleInput(text) {
  if (_viewer && _viewer.spec.onTitle && !_viewer.spec.titleReadOnly) _viewer.spec.onTitle(text);
}

function viewerCaptionInput(text) {
  const e = viewerEntry();
  if (e && _viewer.spec.onCaption) _viewer.spec.onCaption(e, text);
}

// Data digitada como dd/mm/aaaa, gravada ao sair do campo. A que não é data
// marca o campo e não apaga a data guardada.
function viewerDateChange(el) {
  const e = viewerEntry();
  if (!e || !_viewer.spec.onDate || el.readOnly) return;
  const iso = parsePhotoDate(el.value);
  if (iso === null) {
    _viewer.badDate = e.imageId;
    el.classList.add('is-invalid');
    return;
  }
  _viewer.badDate = null;
  el.classList.remove('is-invalid');
  _viewer.spec.onDate(e, iso);
  el.value = formatPhotoDate(iso);
}

// Escolhe o arquivo e, se o visualizador ainda mostra o mesmo dono, faz a ação
function viewerPickFile(action) {
  if (!_viewer) return;
  const token = _viewerToken;
  const vivo = () => _viewer && token === _viewerToken;
  pickPhotoFile({
    onStart: () => { if (vivo()) { _viewer.loading = true; hideViewerError(); refreshViewer(); } },
    onData: dataUrl => {
      if (!vivo()) return;
      _viewer.loading = false;
      action(dataUrl);
      if (_viewer) { hideViewerError(); refreshViewer(); }
    },
    onError: err => {
      if (!vivo()) return;
      _viewer.loading = false;
      refreshViewer();
      showViewerError(photoErrorText(err));
    }
  });
}

function viewerPickAdd() {
  if (!_viewer || !_viewer.spec.onAdd) return;
  const spec = _viewer.spec;
  viewerPickFile(dataUrl => {
    const nova = spec.onAdd(dataUrl);
    if (nova && _viewer) { _viewer.imageId = nova.imageId; _viewer.count = null; }
  });
}

function viewerPickReplace() {
  const e = viewerEntry();
  if (!e || !_viewer.spec.onReplace) return;
  const spec = _viewer.spec;
  viewerPickFile(dataUrl => spec.onReplace(e, dataUrl));
}

function viewerRemovePhoto() {
  const e = viewerEntry();
  if (!e || !_viewer.spec.onRemove) return;
  hideViewerError();
  _viewer.spec.onRemove(e);
  refreshViewer();
}

function viewerRemoveAll() {
  if (!_viewer || !_viewer.spec.onRemoveAll) return;
  const spec = _viewer.spec;
  closePhotoViewer();
  spec.onRemoveAll();
}

registerSidebarPart(refreshViewer);
// Com um diálogo modal ou um menu aberto por cima, o Esc é dele
registerEscape(() => photoViewerOpen() && !overlayOpen() && !projectMenuOpen() && !targetMenuOpen(), closePhotoViewer);
