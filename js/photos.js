// ── FOTOS NO MAPA ──
// Marcadores de foto (state.photos) e as imagens que eles mostram (state.images).
// Um marcador não é forma: não tem camada Atual/Futuro, nem projeto, e não entra
// na seleção. Coordenadas em células, como as formas.

const PHOTO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// Data de hoje no fuso local, aaaa-mm-dd
function todayISO() {
  const d = new Date();
  const dois = n => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + dois(d.getMonth() + 1) + '-' + dois(d.getDate());
}

// aaaa-mm-dd → dd/mm/aaaa; '' para data vazia ou inválida
function formatPhotoDate(iso) {
  if (typeof iso !== 'string' || !PHOTO_DATE_RE.test(iso)) return '';
  const [a, m, d] = iso.split('-');
  if (+m < 1 || +m > 12 || +d < 1 || +d > 31) return '';
  return d + '/' + m + '/' + a;
}

// dd/mm/aaaa digitado (dia e mês com um ou dois dígitos) → aaaa-mm-dd;
// '' para campo vazio; null para o que não é uma data assim
function parsePhotoDate(text) {
  const t = String(text ?? '').trim();
  if (!t) return '';
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(t);
  if (!m) return null;
  const d = +m[1], mes = +m[2];
  if (mes < 1 || mes > 12) return null;
  const diasNoMes = new Date(+m[3], mes, 0).getDate();
  if (d < 1 || d > diasNoMes) return null;
  const dois = n => String(n).padStart(2, '0');
  return m[3] + '-' + dois(mes) + '-' + dois(d);
}

function validPhotoDate(v) {
  return typeof v === 'string' && PHOTO_DATE_RE.test(v) ? v : '';
}

// Uma foto do marcador vinda de fora: sem imageId em texto, não é foto
function sanitizePhotoEntry(e) {
  if (!e || typeof e !== 'object' || typeof e.imageId !== 'string') return null;
  return {
    imageId: e.imageId,
    caption: typeof e.caption === 'string' ? e.caption : '',
    date: validPhotoDate(e.date)
  };
}

function createPhotoMarker(cell, opts) {
  const o = opts || {};
  return {
    id: newId(),
    x: cell.x,
    y: cell.y,
    label: typeof o.label === 'string' ? o.label : '',
    photos: (Array.isArray(o.photos) ? o.photos : []).map(sanitizePhotoEntry).filter(Boolean)
  };
}

function photoMarkerById(id) {
  return state.photos.find(m => m.id === id) || null;
}

// Depois de cada mudança nos marcadores: autosave, mapa e painéis
function photosChanged() {
  state.dirty = true;
  scheduleAutosave();
  scheduleRender();
  renderSidebar();
}

// O marcador novo precisa aparecer: liga a camada Fotos se estava desligada
function addPhotoMarker(marker) {
  pushHistory(null);
  state.photos.push(marker);
  if (!state.activeLayers.fotos) toggleLayer('fotos');
  showPhotoHint(false);
  photosChanged();
  return marker;
}

// Altera nome e posição. Digitar o nome vira um passo só de desfazer.
function updatePhotoMarker(id, patch) {
  const m = photoMarkerById(id);
  if (!m) return false;
  const p = patch || {};
  const novos = {};
  if (typeof p.label === 'string') novos.label = p.label;
  if (Number.isFinite(p.x)) novos.x = p.x;
  if (Number.isFinite(p.y)) novos.y = p.y;
  if (!Object.keys(novos).some(k => m[k] !== novos[k])) return true;
  pushHistory('photo:' + id);
  Object.assign(m, novos);
  photosChanged();
  return true;
}

// Apaga o marcador; as imagens dele saem quando nada mais (nem o desfazer) as alcança
function deletePhotoMarker(id) {
  const idx = state.photos.findIndex(m => m.id === id);
  if (idx === -1) return false;
  pushHistory(null);
  state.photos.splice(idx, 1);
  photosChanged();
  pruneImages();
  return true;
}

// Guarda uma imagem e devolve o id novo dela
function addImageData(dataUrl) {
  if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) return null;
  const id = newId();
  state.images[id] = dataUrl;
  return id;
}

function addMarkerPhoto(markerId, imageId, opts) {
  const m = photoMarkerById(markerId);
  if (!m || typeof imageId !== 'string') return null;
  const o = opts || {};
  const entry = {
    imageId,
    caption: typeof o.caption === 'string' ? o.caption : '',
    date: o.date === undefined ? todayISO() : validPhotoDate(o.date)
  };
  pushHistory(null);
  m.photos.push(entry);
  photosChanged();
  return entry;
}

function markerPhoto(markerId, imageId) {
  const m = photoMarkerById(markerId);
  return m ? m.photos.find(p => p.imageId === imageId) || null : null;
}

// Legenda e data de uma foto. Digitar vira um passo só de desfazer.
function updateMarkerPhoto(markerId, imageId, patch) {
  const e = markerPhoto(markerId, imageId);
  if (!e) return false;
  const p = patch || {};
  const novos = {};
  if (typeof p.caption === 'string') novos.caption = p.caption;
  if (p.date !== undefined) novos.date = validPhotoDate(p.date);
  if (!Object.keys(novos).some(k => e[k] !== novos[k])) return true;
  pushHistory('photo:' + markerId + ':' + imageId);
  Object.assign(e, novos);
  photosChanged();
  return true;
}

// Troca a imagem de uma foto, mantendo legenda e data
function replaceMarkerPhoto(markerId, oldImageId, newImageId) {
  const e = markerPhoto(markerId, oldImageId);
  if (!e || typeof newImageId !== 'string') return false;
  pushHistory(null);
  e.imageId = newImageId;
  photosChanged();
  pruneImages();
  return true;
}

function removeMarkerPhoto(markerId, imageId) {
  const m = photoMarkerById(markerId);
  if (!m || !m.photos.some(p => p.imageId === imageId)) return false;
  pushHistory(null);
  m.photos = m.photos.filter(p => p.imageId !== imageId);
  photosChanged();
  pruneImages();
  return true;
}

// ── NO MAPA ──
const PHOTO_MARKER_PX = 9;  // raio do marcador na tela
const PHOTO_PICK_PX = 12;   // alcance do clique no marcador, na tela
let photoHoverId = null;    // marcador sob o ponteiro
let openPhotoMarkerId = null; // marcador que o visualizador mostra

function photoHasImage(marker) {
  return marker.photos.some(p => typeof state.images[p.imageId] === 'string');
}

// Aparência, nesta precedência: dragging, open, noimg, hover, normal
function photoMarkerLook(marker) {
  const pd = state.photoDrag;
  if (pd.active && pd.moved && !pd.pan && pd.id === marker.id) return 'dragging';
  if (openPhotoMarkerId === marker.id) return 'open';
  if (!photoHasImage(marker)) return 'noimg';
  if (photoHoverId === marker.id) return 'hover';
  return 'normal';
}

// Marcador de cima dentro do alcance do ponto (células fracionárias)
function photoHitTest(fx, fy) {
  if (!state.activeLayers.fotos) return null;
  const tol = cellTolerance(PHOTO_PICK_PX);
  for (let i = state.photos.length - 1; i >= 0; i--) {
    const m = state.photos[i];
    if (Math.hypot(fx - m.x, fy - m.y) <= tol) return m;
  }
  return null;
}

// Dica "Nenhuma foto no mapa ainda": só ao ligar a camada sem marcadores
function showPhotoHint(on) {
  document.getElementById('photo-hint').style.display = on ? '' : 'none';
}

function photoLayerToggled() {
  showPhotoHint(state.activeLayers.fotos && state.photos.length === 0);
}

registerSidebarPart(() => {
  document.getElementById('count-fotos').textContent = state.photos.length;
});

// Ponteiro sobre um marcador (Selecionar e Mover): aparência hover e cursor de mão
function setPhotoHover(id) {
  if (photoHoverId === id) return;
  photoHoverId = id;
  canvas.style.cursor = id ? 'pointer' : toolCursor(state.tool);
  scheduleRender();
}

// ── FERRAMENTA FOTO E ARRASTE ──
// Clique no mapa com a ferramenta Foto: guarda a célula e pede o arquivo
function startPhotoPlacement(cell) {
  const alvo = { x: cell.x, y: cell.y };
  const erro = err => showToast({ id: 'photo-error', warn: true, dismiss: true, title: photoErrorText(err) });
  pickPhotoFile({
    onData: (dataUrl, file) => { placePhotoAt(alvo, dataUrl).catch(() => erro({ code: 'read', name: file.name })); },
    onError: erro
  });
}

// Marcador novo na célula com essa foto (datada de hoje), num passo de desfazer;
// volta para Selecionar e abre o visualizador nele
async function placePhotoAt(cell, dataUrl) {
  const reduzida = await reduceImage(dataUrl);
  let marcador = null;
  historyGroup(null, () => {
    const imageId = addImageData(reduzida);
    marcador = createPhotoMarker(
      { x: Math.round(cell.x), y: Math.round(cell.y) },
      { photos: [{ imageId, caption: '', date: todayISO() }] }
    );
    addPhotoMarker(marcador);
  });
  setTool('select');
  openPhotoViewer(marcador.id, 0);
  return marcador;
}

// Pressionou um marcador. Com Mover, o mapa anda junto (o pan segue normal).
function startPhotoPress(marker, mouse) {
  state.photoDrag = { active: true, id: marker.id, startMouse: mouse, moved: false, pushed: false, pan: state.tool === 'pan' };
  setPhotoHover(null);
}

// Célula inteira sob o ponteiro. A posição do mouse vem em pixels inteiros: o
// ponteiro está no meio do pixel, meio pixel adiante.
function pointerCell(mouse) {
  const w = screenToWorld(mouse.x + 0.5, mouse.y + 0.5);
  return { x: Math.round(w.x / CELL_PX), y: Math.round(w.y / CELL_PX) };
}

// Ponteiro andou com o botão pressionado; true quando o arraste é do marcador,
// que vai para a célula sob o ponteiro
function movePhotoPress(mouse) {
  const pd = state.photoDrag;
  if (!pd.moved && Math.hypot(mouse.x - pd.startMouse.x, mouse.y - pd.startMouse.y) >= 3) pd.moved = true;
  if (pd.pan) return false;
  const m = photoMarkerById(pd.id);
  const c = pointerCell(mouse);
  if (pd.moved && m && (m.x !== c.x || m.y !== c.y)) {
    if (!pd.pushed) { pushHistory(null); pd.pushed = true; }
    m.x = c.x;
    m.y = c.y;
    canvas.style.cursor = 'grabbing';
  }
  scheduleRender();
  return true;
}

// Soltou: sem mover abre o visualizador (só no mouseup, não no blur); depois
// do arraste grava a posição
function finishPhotoPress(e) {
  const pd = state.photoDrag;
  state.photoDrag = { active: false, id: null, startMouse: null, moved: false, pushed: false, pan: false };
  canvas.style.cursor = toolCursor(state.tool);
  if (!pd.moved) {
    if (e && e.type === 'mouseup') openPhotoViewer(pd.id, 0);
  } else if (pd.pushed) {
    photosChanged();
  }
  scheduleRender();
}

// ── IMAGENS ──
// Texto do documento fora das imagens: as fotos e qualquer outra seção que
// aponte para uma imagem (as imagens só são achadas pelo id dentro dele)
function imageReferenceText() {
  return docSections
    .filter(s => s.key !== 'images' && s.save)
    .map(s => JSON.stringify(s.save()) || '')
    .join('\n');
}

// Só as imagens que o documento usa: é o que vai para o arquivo
function referencedImages() {
  const texto = imageReferenceText();
  const usadas = {};
  Object.keys(state.images).forEach(id => {
    if (texto.includes(JSON.stringify(id))) usadas[id] = state.images[id];
  });
  return usadas;
}

// Esquece a imagem que nem o documento (as galerias dos projetos incluídas) nem
// o desfazer/refazer alcançam mais
function pruneImages() {
  const galerias = JSON.stringify(state.projects.map(p => p.gallery || []));
  const texto = [imageReferenceText(), galerias, ...editHistory.undo, ...editHistory.redo].join('\n');
  Object.keys(state.images).forEach(id => {
    if (!texto.includes(JSON.stringify(id))) delete state.images[id];
  });
}

// ── LER E REDUZIR O ARQUIVO DA FOTO ──
const PHOTO_MAX_PX = 1600; // maior lado da foto guardada
const PHOTO_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

function decodeImage(dataUrl) {
  return new Promise((resolve, reject) => {
    if (typeof dataUrl !== 'string') { reject(new Error('sem imagem')); return; }
    const img = new Image();
    img.onload = () => (img.naturalWidth && img.naturalHeight ? resolve(img) : reject(new Error('imagem vazia')));
    img.onerror = () => reject(new Error('não é imagem'));
    img.src = dataUrl;
  });
}

// Foto maior que o limite volta em JPEG com o maior lado no limite; a menor
// volta como veio. Rejeita quando os dados não são uma imagem.
function reduceImage(dataUrl) {
  return decodeImage(dataUrl).then(img => {
    const w = img.naturalWidth, h = img.naturalHeight;
    const maior = Math.max(w, h);
    if (maior <= PHOTO_MAX_PX) return dataUrl;
    const k = PHOTO_MAX_PX / maior;
    const c = document.createElement('canvas');
    c.width = w >= h ? PHOTO_MAX_PX : Math.round(w * k);
    c.height = h > w ? PHOTO_MAX_PX : Math.round(h * k);
    const g = c.getContext('2d');
    g.fillStyle = '#fff'; // JPEG não tem transparência: o fundo transparente fica branco, não preto
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.8);
  });
}

// Arquivo escolhido pelo dono → data URL já reduzida. Erros: { code, name }
function readPhotoFile(file) {
  const name = file && typeof file.name === 'string' ? file.name : '';
  return new Promise((resolve, reject) => {
    if (!file || !PHOTO_TYPES.includes(file.type)) { reject({ code: 'unsupported', name }); return; }
    const reader = new FileReader();
    reader.onerror = () => reject({ code: 'read', name });
    reader.onload = e => {
      reduceImage(e.target.result).then(resolve, () => reject({ code: 'read', name }));
    };
    reader.readAsDataURL(file);
  });
}

// Um seletor de arquivo (input#file-photo) para todos: quem abre diz o que fazer
// com o resultado. { onStart(), onData(dataUrl, file), onError(err) }
let _photoPick = null;

function pickPhotoFile(handlers) {
  _photoPick = handlers || null;
  document.getElementById('file-photo').click();
}

function photoFileChosen(input) {
  const file = input.files[0];
  input.value = '';
  const h = _photoPick;
  _photoPick = null;
  if (!file || !h) return;
  if (h.onStart) h.onStart();
  readPhotoFile(file).then(
    dataUrl => { if (h.onData) h.onData(dataUrl, file); },
    err => { if (h.onError) h.onError(err); }
  );
}

function photoErrorText(err) {
  const name = err && typeof err.name === 'string' ? err.name : '';
  if (err && err.code === 'unsupported') return '“' + name + '” não é um formato suportado. Use PNG, JPG ou WEBP.';
  return 'Não foi possível ler “' + name + '”. Tente escolher o arquivo de novo.';
}

// ── ARQUIVO ──
// Lista vinda de arquivo: descarta o que tem tipo errado em vez de falhar
function sanitizePhotos(value) {
  if (!Array.isArray(value)) return [];
  const vistos = new Set();
  const lista = [];
  value.forEach(m => {
    if (!m || typeof m !== 'object' || typeof m.id !== 'string') return;
    if (!Number.isFinite(m.x) || !Number.isFinite(m.y)) return;
    if (vistos.has(m.id)) return;
    vistos.add(m.id);
    lista.push({
      id: m.id,
      x: m.x,
      y: m.y,
      label: typeof m.label === 'string' ? m.label : '',
      photos: (Array.isArray(m.photos) ? m.photos : []).map(sanitizePhotoEntry).filter(Boolean)
    });
  });
  return lista;
}

function sanitizeImages(value) {
  const limpas = {};
  if (!value || typeof value !== 'object' || Array.isArray(value)) return limpas;
  Object.keys(value).forEach(id => {
    const v = value[id];
    if (typeof v === 'string' && v.startsWith('data:image/')) limpas[id] = v;
  });
  return limpas;
}

function loadPhotos(value) {
  state.photos = sanitizePhotos(value);
  photoHoverId = null;
  showPhotoHint(false);
  if (photoViewerOpen()) closePhotoViewer();
}

function restorePhotos(value) {
  state.photos = sanitizePhotos(value);
}

registerDocSection({
  key: 'photos',
  save: () => state.photos,
  load: loadPhotos,
  undo: true,
  restore: restorePhotos,
  hasContent: data => Array.isArray(data.photos) && data.photos.length > 0
});

// Imagens: fora do desfazer (um passo nunca perde imagem); o autosave sem
// espaço as deixa de fora; a comparação de arquivos as ignora
registerDocSection({
  key: 'images',
  save: referencedImages,
  load: value => { state.images = sanitizeImages(value); },
  undo: false,
  slim: data => { data.images = {}; },
  strip: data => { delete data.images; },
  hasContent: data => !!data.images && typeof data.images === 'object' && Object.keys(data.images).length > 0
});
