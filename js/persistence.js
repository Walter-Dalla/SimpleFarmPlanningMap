// ── SEÇÕES DO DOCUMENTO ──
// Partes do documento além das cinco listas e do satélite. Cada seção diz como
// salvar, carregar, entrar no desfazer, encolher no autosave e sair do hash:
// { key, save, load, undo, snapshot, restore, slim, strip, hasContent }
const docSections = [];
function registerDocSection(section) { docSections.push(section); }

// Quem precisa se atualizar quando o documento muda (chamados pelo autosave)
const docChangeListeners = [];
function onDocChange(fn) { docChangeListeners.push(fn); }

// Arquivo base (chacara.json): só os objetos sem projeto; os de projeto vão
// para o arquivo de cada projeto (buildProjectData, em projects.js)
function buildSaveData() {
  const base = o => o.projectId == null;
  const data = {
    version: 2,
    gridCols: state.gridCols,
    gridRows: state.gridRows,
    polygons: state.polygons.filter(base),
    circles: state.circles.filter(base),
    rulers: state.rulers.filter(base),
    doors: state.doors.filter(base),
    utilities: state.utilities.filter(base),
    satellite: { dataUrl: state.satellite.dataUrl, opacity: state.satellite.opacity, visible: state.satellite.visible }
  };
  docSections.forEach(s => {
    const v = s.save ? s.save() : undefined;
    if (v !== undefined) data[s.key] = v;
  });
  data.savedAt = new Date().toISOString();
  return data;
}

// Falta saber se o dono tem satélite: o mapa voltou sem ele de um autosave sem a garantia
// de satelliteKept, sem a pasta para completar. Acaba quando um mapa base é carregado
// de arquivo ou quando há um satélite na memória.
let _satelliteUnknown = false;

// Toda imagem citada (fotos dos marcadores, galerias dos projetos carregados) está na memória
function allImagesPresent() {
  const tem = e => typeof state.images[e.imageId] === 'string';
  return state.photos.every(m => m.photos.every(tem))
    && state.projects.every(p => !isProjectLoaded(p) || projectGallery(p).every(tem));
}

// O que o autosave grava no localStorage: o base e, em projectFiles, o arquivo
// de cada projeto carregado (unsaved: true no que tem alteração não salva)
function buildAutosaveData() {
  const data = buildSaveData();
  data.projectFiles = state.projects.filter(isProjectLoaded).map(p => {
    const arq = buildProjectData(p.id);
    if (projectChanged(p.id)) arq.unsaved = true;
    return arq;
  });
  // só no localStorage. satelliteReduced: false = o satélite é o do dono (ou ele não tem);
  // reduced: false = além disso, tem toda imagem citada. O que voltou incompleto de um
  // autosave reduzido continua marcado como reduzido
  data.satelliteReduced = _satelliteUnknown;
  data.reduced = _satelliteUnknown || !allImagesPresent();
  return data;
}

// Volta do autosave: cada projeto por cima do base; o que vinha com alteração
// não salva continua alterado
function applyAutosaveProjectFiles(list) {
  if (!Array.isArray(list)) return;
  list.forEach(arq => {
    if (applyProjectData(arq, { silent: true, replace: true }) === 'loaded' && arq.unsaved === true) {
      forgetProjectSaved(arq.project.id);
    }
  });
}

// Versão menor para quando o localStorage não comporta tudo
function slimAutosaveData(data) {
  const slim = {
    ...data,
    // só perde o satélite se havia um
    satelliteReduced: data.satelliteReduced !== false || !!(data.satellite && data.satellite.dataUrl),
    reduced: true
  };
  if (data.satellite) slim.satellite = { ...data.satellite, dataUrl: null };
  // as fotos das galerias também ficam de fora
  if (Array.isArray(data.projectFiles)) slim.projectFiles = data.projectFiles.map(f => ({ ...f, images: {} }));
  docSections.forEach(s => { if (s.slim) s.slim(slim); });
  return slim;
}

// Chrome/Edge (File System Access API): um handle por nome de arquivo, pedido
// no primeiro salvamento daquele nome; o autosave regrava os que já têm handle
const _fileHandles = {};

function hasFilePicker() {
  return typeof window.showSaveFilePicker === 'function';
}

// Download de um arquivo JSON (navegadores sem a API de arquivos)
function downloadJSON(name, data) {
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}

// Depois de gravar um alvo: o projeto fica marcado como salvo; o base não tem marca
function saveTargetWritten(target) {
  if (target.projectId) projectWritten(target.projectId, target.name);
}

// Grava um alvo { name, data, projectId }. Devolve 'written' (pelo handle),
// 'downloaded' (baixado) ou 'cancel' (o dono fechou a janela de salvar).
// opts.download pula a janela e baixa direto.
async function writeSaveTarget(target, opts) {
  if (hasFilePicker() && !(opts && opts.download)) {
    let handle = _fileHandles[target.name];
    if (!handle) {
      try {
        handle = await window.showSaveFilePicker({
          suggestedName: target.name,
          types: [{ description: 'JSON', accept: { 'application/json': ['.json'] } }]
        });
        _fileHandles[target.name] = handle;
      } catch (e) {
        if (e && e.name === 'AbortError') return 'cancel';
        handle = null; // sem a janela (ex.: falta o clique do dono): baixa o arquivo
      }
    }
    if (handle) {
      try {
        const w = await handle.createWritable();
        await w.write(JSON.stringify(target.data, null, 2)); await w.close();
        saveTargetWritten(target);
        return 'written';
      } catch (e) { delete _fileHandles[target.name]; }
    }
  }
  downloadJSON(target.name, target.data);
  saveTargetWritten(target);
  return 'downloaded';
}

let _saveToastAnswer = null; // resolve do aviso "Salvar vai baixar" aberto

// Sem a API de arquivos, mais de um arquivo = vários downloads: pergunta antes
function askSaveDownloads(targets) {
  const k = targets.filter(t => t.projectId).length;
  if (_saveToastAnswer) _saveToastAnswer(false);
  return new Promise(resolve => {
    _saveToastAnswer = resolve;
    const responder = v => { if (_saveToastAnswer === resolve) _saveToastAnswer = null; resolve(v); };
    showToast({
      id: 'save',
      title: 'Salvar vai baixar ' + targets.length + ' arquivos',
      text: (k === 1 ? 'O mapa base e 1 projeto alterado.' : 'O mapa base e ' + k + ' projetos alterados.')
        + ' Se o navegador perguntar, permita vários downloads.',
      actions: [
        { label: 'Cancelar', onClick: () => responder(false) },
        { label: 'Salvar tudo', primary: true, onClick: () => responder(true) }
      ]
    });
  });
}

// Salvar: os projetos alterados e chacara.json (último nos downloads). Resolve
// quando gravou tudo ou o dono desistiu.
async function saveToJSON() {
  const targets = saveTargets();
  if (!hasFilePicker() && targets.length > 1 && !(await askSaveDownloads(targets))) return;
  // Com a janela de arquivos, o base vai primeiro: só a primeira janela tem
  // garantido o clique do dono. Se uma janela falha, o resto é baixado.
  const ordem = hasFilePicker() ? [targets[targets.length - 1], ...targets.slice(0, -1)] : targets;
  let baixar = false;
  for (const t of ordem) {
    const r = await writeSaveTarget(t, { download: baixar });
    if (r === 'cancel') break;
    if (r === 'downloaded') baixar = true;
  }
  renderSidebar();
}

function triggerLoad() { document.getElementById('file-load').click(); }

async function loadFromJSON(input) {
  const file = input.files[0]; if (!file) return;
  const reader = new FileReader();
  reader.onload = async e => {
    try { await replaceBaseMap(JSON.parse(e.target.result)); }
    catch (err) { alert('Erro ao carregar: ' + err.message); }
  };
  reader.readAsText(file);
  input.value = '';
}

// Página servida por HTTP: os arquivos ao lado de chacara.json podem ser lidos
function servedOverHttp() {
  return location.protocol === 'http:' || location.protocol === 'https:';
}

function discardProjectsText(n) {
  return (n === 1 ? '1 projeto tem alterações não salvas.' : n + ' projetos têm alterações não salvas.')
    + ' Carregar o arquivo agora descarta essas alterações.';
}

// Texto do alerta de um arquivo que não é mapa base; null quando é
function baseMapError(data) {
  if (data && data.kind === 'project') return 'Este arquivo é um projeto. Use Carregar projeto.';
  if (!data || (data.version !== 1 && data.version !== 2)) return 'Formato de arquivo inválido.';
  return null;
}

// Troca o mapa base pelo de um arquivo escolhido. Com projeto alterado, pergunta
// antes de descartar. Projeto carregado e salvo continua carregado (igual ao
// arquivo dele); por HTTP os arquivos da lista são lidos de novo. Resolve true
// quando trocou, false quando o dono desistiu ou o arquivo não serve.
async function replaceBaseMap(data) {
  const erro = baseMapError(data);
  if (erro) { alert(erro); return false; }
  const n = changedProjectCount();
  const descartou = n > 0;
  if (descartou) {
    const ok = await askConfirm({
      title: 'Descartar alterações não salvas?',
      text: discardProjectsText(n),
      ok: 'Carregar e descartar',
      danger: true
    });
    if (!ok) return false;
  }
  const guardados = new Map();
  state.projects.forEach(p => {
    if (isProjectLoaded(p) && !projectChanged(p.id)) guardados.set(p.id, buildProjectData(p.id));
  });
  deserializeState(data);
  if (servedOverHttp()) await loadListedProjectFiles({ skipAutosave: descartou });
  state.projects.slice().forEach(p => {
    const guardado = guardados.get(p.id);
    if (!isProjectLoaded(p) && guardado) applyProjectData(guardado, { silent: true });
  });
  resetHistory();
  renderSidebar();
  return true;
}

// Mapas salvos na grade antiga (células de 30cm) são convertidos para 10cm.
function migrateLegacyGrid(data) {
  if (!data || data.version !== 1) return data;
  const k = Math.round(0.3 / CELL_M); // 3 células de 10cm por célula antiga
  (data.polygons || []).forEach(p => {
    p.vertices = (p.vertices || []).map(v => ({ x: v.x * k, y: v.y * k }));
  });
  (data.circles || []).forEach(c => {
    if (c.center) c.center = { x: c.center.x * k, y: c.center.y * k };
    c.radius = c.radius * k;
  });
  [...(data.polygons || []), ...(data.circles || [])].forEach(s => {
    if (s.wall && s.wall.thickness) s.wall.thickness *= k;
  });
  [...(data.rulers || []), ...(data.doors || [])].forEach(seg => {
    if (seg.a) seg.a = { x: seg.a.x * k, y: seg.a.y * k };
    if (seg.b) seg.b = { x: seg.b.x * k, y: seg.b.y * k };
  });
  (data.utilities || []).forEach(u => {
    u.points = (u.points || []).map(p => ({ x: p.x * k, y: p.y * k }));
  });
  // A grade antiga de 30cm não fechava em metros redondos (133×167 = 39.9×50.1m);
  // ao converter, arredonda para metros inteiros — o terreno padrão volta a ser 40×50m.
  const emMetros = n => Math.max(CELLS_PER_M, Math.round(n * k / CELLS_PER_M) * CELLS_PER_M);
  data.gridCols = emMetros(data.gridCols || 133);
  data.gridRows = emMetros(data.gridRows || 167);
  data.version = 2;
  return data;
}

function deserializeState(data) {
  const erro = baseMapError(data);
  if (erro) { alert(erro); return; }
  migrateLegacyGrid(data);
  _satelliteUnknown = false;
  state.baseVisible = true;
  state.polygons = (data.polygons || []).map(p => Object.assign(createPolygon(p.vertices, p), p));
  state.circles = (data.circles || []).map(c => Object.assign({ showMeasures: false, wall: defaultWall() }, c));
  state.rulers = (data.rulers || []).map(r => createRuler(r.a, r.b, r));
  state.doors = (data.doors || []).map(d => createDoor(d.a, d.b, d));
  state.utilities = (data.utilities || []).map(u => createUtility(u.points || [], u));
  state.gridCols = gridSizeValue(data.gridCols, DEFAULT_COLS);
  state.gridRows = gridSizeValue(data.gridRows, DEFAULT_ROWS);
  document.getElementById('grid-cols').value = state.gridCols;
  document.getElementById('grid-rows').value = state.gridRows;
  updateGridHint();

  if (data.satellite) {
    state.satellite.opacity = data.satellite.opacity ?? 0.5;
    state.satellite.visible = data.satellite.visible ?? false;
    document.getElementById('sat-visible').checked = state.satellite.visible;
    document.getElementById('sat-opacity').value = state.satellite.opacity;
    if (data.satellite.dataUrl) {
      state.satellite.dataUrl = data.satellite.dataUrl;
      const img = new Image();
      img.onload = () => {
        state.satellite.image = img;
        document.getElementById('sat-remove').style.display = '';
        scheduleRender();
      };
      img.src = data.satellite.dataUrl;
    } else {
      state.satellite.dataUrl = null;
      state.satellite.image = null;
      document.getElementById('sat-remove').style.display = 'none';
    }
  }

  // Seções: a chave ausente chega como undefined e a seção volta ao vazio
  docSections.forEach(s => { if (s.load) s.load(data[s.key], data); });
  applyAutosaveProjectFiles(data.projectFiles);

  clearSelection();
  resetHistory();
  renderSidebar(); updateLegend(); scheduleRender();
}

let _autosaveTimer = null;
// Na partida, até o dono escolher entre as alterações locais e os arquivos da
// pasta: nada é gravado, senão o autosave guardado se perderia
let _autosaveHeld = false;
function scheduleAutosave() {
  if (state.satellite.dataUrl) _satelliteUnknown = false;
  docChangeListeners.forEach(fn => {
    try { fn(); } catch (e) { console.error(e); }
  });
  if (_autosaveHeld) return;
  clearTimeout(_autosaveTimer);
  _autosaveTimer = setTimeout(async () => {
    // 1. Regrava cada alvo do Salvar que já tem handle (projetos alterados e o base)
    for (const t of saveTargets()) {
      const h = _fileHandles[t.name];
      if (!h) continue;
      try {
        const w = await h.createWritable();
        await w.write(JSON.stringify(t.data, null, 2));
        await w.close();
        saveTargetWritten(t);
      } catch (e) { delete _fileHandles[t.name]; }
    }
    // 2. Save to localStorage — try with satellite image, fall back without if quota exceeded
    try {
      const data = buildAutosaveData();
      localStorage.setItem('chacara_autosave', JSON.stringify(data));
      localStorage.setItem('chacara_autosave_ts', new Date().toISOString());
    } catch (e) {
      try {
        const slim = slimAutosaveData(buildAutosaveData());
        localStorage.setItem('chacara_autosave', JSON.stringify(slim));
        localStorage.setItem('chacara_autosave_ts', new Date().toISOString());
      } catch (e2) { /* quota even without satellite */ }
    }
  }, 800);
}

function simpleHash(str) {
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = (((h << 5) + h) ^ str.charCodeAt(i)) | 0;
  return (h >>> 0).toString(16);
}

// Stringify with sorted keys at every level — eliminates key-order differences
// caused by createPolygon rebuilding objects with a different insertion order.
function sortedStringify(obj) {
  if (Array.isArray(obj)) return '[' + obj.map(sortedStringify).join(',') + ']';
  if (obj !== null && typeof obj === 'object') {
    return '{' + Object.keys(obj).sort().map(k => JSON.stringify(k) + ':' + sortedStringify(obj[k])).join(',') + '}';
  }
  return JSON.stringify(obj);
}

// Instalação salva antes de existir a camada conta como Atual (só nas cópias comparadas)
function fillUtilityLayer(list) {
  if (Array.isArray(list)) list.forEach(u => { if (u && !u.tab) u.tab = 'atual'; });
}

// Chave vazia (null, '' ou []) conta como ausente, em todos os níveis: um arquivo
// antigo não tem as chaves que o app passou a gravar. Só nas cópias comparadas.
function dropEmptyKeys(v) {
  if (v === null || typeof v !== 'object') return v;
  if (!Array.isArray(v)) {
    Object.keys(v).forEach(k => {
      if (v[k] === null || v[k] === '' || (Array.isArray(v[k]) && !v[k].length)) delete v[k];
    });
  }
  Object.values(v).forEach(dropEmptyKeys);
  return v;
}

function normalizeForHash(data) {
  const d = migrateLegacyGrid(JSON.parse(JSON.stringify(data)));
  delete d.savedAt;
  delete d.projectFiles; // compara só o base com o base
  delete d.reduced;
  delete d.satelliteReduced;
  // vista, não conteúdo: o projeto ativo e o olho de cada projeto
  delete d.activeProjectId;
  if (Array.isArray(d.projects)) d.projects.forEach(p => { if (p) delete p.visible; });
  if (d.satellite) d.satellite.dataUrl = null;
  if (d.polygons) d.polygons.sort((a, b) => a.id.localeCompare(b.id));
  if (d.circles) d.circles.sort((a, b) => a.id.localeCompare(b.id));
  if (d.rulers) d.rulers.sort((a, b) => a.id.localeCompare(b.id));
  if (d.doors) d.doors.sort((a, b) => a.id.localeCompare(b.id));
  if (d.utilities) d.utilities.sort((a, b) => a.id.localeCompare(b.id));
  fillUtilityLayer(d.utilities);
  docSections.forEach(s => { if (s.strip) s.strip(d); });
  return sortedStringify(dropEmptyKeys(d));
}

function reloadFromJSONFile(input) {
  const file = input.files[0]; if (!file) return;
  const reader = new FileReader();
  reader.onload = async e => {
    try {
      const jsonData = JSON.parse(e.target.result);

      // Com projeto alterado, a pergunta de replaceBaseMap fica no lugar desta
      const lsRaw = changedProjectCount() > 0 ? null : localStorage.getItem('chacara_autosave');
      if (lsRaw) {
        const lsData = JSON.parse(lsRaw);
        const lsNorm = normalizeForHash(lsData);
        const jsonNorm = normalizeForHash(jsonData);
        console.log('[hash] localStorage normalizado:', lsNorm);
        console.log('[hash] JSON arquivo normalizado:', jsonNorm);
        const lsHash = simpleHash(lsNorm);
        const jsonHash = simpleHash(jsonNorm);

        if (lsHash !== jsonHash) {
          const ok = confirm(
            'Diferença detectada entre o JSON selecionado e dados locais.\n\n' +
            'Hash JSON:         ' + jsonHash + '\n' +
            'Hash localStorage: ' + lsHash + '\n\n' +
            'Carregar JSON e descartar alterações locais?'
          );
          if (!ok) { input.value = ''; return; }
        }
      }

      await replaceBaseMap(jsonData);
    } catch (err) {
      alert('Erro ao carregar JSON: ' + err.message);
    }
    input.value = '';
  };
  reader.readAsText(file);
}

// Enquanto a pasta é lida na partida nada pode ser editado: a carga troca o documento
// e o que fosse desenhado nesse meio se perderia. O cartão só aparece se a leitura demora.
let _blockTimer = null;
function blockEditing(on) {
  const el = document.getElementById('loading');
  const card = document.getElementById('loading-card');
  clearTimeout(_blockTimer);
  card.style.display = 'none';
  el.classList.add('is-quiet');
  el.style.display = on ? '' : 'none';
  document.querySelector('.shell').inert = on;
  if (on) _blockTimer = setTimeout(() => { el.classList.remove('is-quiet'); card.style.display = ''; }, 1000);
}

// Partida: lê a pasta com a edição bloqueada. Lida, com falha ou sem arquivo, o mapa é liberado.
async function tryLoadDefaultFile() {
  blockEditing(true);
  try { return await loadDefaultFile(); }
  finally { blockEditing(false); }
}

// Try to load chacara.json from same directory (works on HTTP servers; blocked on file:// in Chrome)
// Depois do base, abre ao lado dele o arquivo de cada projeto da lista, em ordem.
// Se o navegador guardou alterações mais novas que a pasta, pergunta antes de aplicar.
async function loadDefaultFile() {
  const local = readStoredAutosave();
  _autosaveHeld = true;
  clearTimeout(_autosaveTimer);
  let data, escolha;
  try {
    const res = await fetch('./chacara.json');
    if (!res.ok) return false;
    data = await res.json();
    if (baseMapError(data)) return false;
    escolha = await askLocalOrFolder(local, data);
  } catch (e) { /* file:// CORS block or file not found */
    return false;
  } finally {
    // já escolhido (ou sem pasta): as edições do dono voltam a ser gravadas
    _autosaveHeld = false;
  }
  try {
    if (escolha && !escolha.viewOnly) await applyLocalAutosave(local.data, data, escolha);
    else {
      // a migração feita pela carga da pasta (Sem projeto) não é alteração do dono: fica fora do autosave
      _autosaveHeld = true;
      try { deserializeState(data); } finally { _autosaveHeld = false; }
      await loadListedProjectFiles();
      if (escolha) applyLocalView(local.data);
    }
    return true;
  } catch (e) { return false; }
}

// O autosave do navegador como dado: { data, ts }; null se não há ou não é um mapa
function readStoredAutosave() {
  try {
    const data = JSON.parse(localStorage.getItem('chacara_autosave'));
    if (baseMapError(data)) return null;
    return { data, ts: localStorage.getItem('chacara_autosave_ts') };
  } catch (e) { return null; }
}

function autosaveHasContent(data) {
  return !!((data.polygons || []).length || (data.circles || []).length
    || (data.rulers || []).length || (data.doors || []).length || (data.utilities || []).length
    || docSections.some(s => s.hasContent && s.hasContent(data))
    || (Array.isArray(data.projectFiles) && data.projectFiles.length > 0));
}

// Compara o autosave com os arquivos da pasta, sem aplicar nada, e pergunta qual
// usar quando ele é mais novo e diferente. null = arquivos da pasta; { viewOnly: true }
// = arquivos da pasta com a vista do navegador (mais novo e sem diferença); senão
// { files, changed }: os arquivos de projeto lidos e os ids que diferem deles.
async function askLocalOrFolder(local, data) {
  if (!local || !autosaveHasContent(local.data)) return null;
  // data ausente ou inválida vira NaN e a comparação dá false
  if (!(Date.parse(local.ts) > Date.parse(data.savedAt))) return null;
  const files = await fetchProjectFilesData(data);
  const changed = locallyChangedProjects(local.data, files);
  if (!changed.length && sameBaseMap(local.data, data) && sameSatelliteImage(local.data, data)) return { viewOnly: true };
  const quando = d => new Date(d).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  blockEditing(false); // a pergunta já é modal
  const usarLocal = await askConfirm({
    title: 'Usar as alterações locais?',
    text: 'O navegador guardou alterações de ' + quando(local.ts)
      + ' que não estão nos arquivos da pasta (chacara.json salvo em ' + quando(data.savedAt) + ').',
    ok: 'Usar alterações locais',
    cancel: 'Usar arquivos da pasta'
  });
  blockEditing(true);
  return usarLocal ? { files, changed } : null;
}

// Comparação que falha (arquivo escrito à mão, formas sem id) conta como diferente: o dono decide
function sameBaseMap(a, b) {
  try { return normalizeForHash(a) === normalizeForHash(b); }
  catch (e) { return false; }
}

// O satélite do autosave (ou a falta dele) é o do dono: só o false literal garante.
// Um autosave de antes de satelliteReduced só tem a marca reduced.
function satelliteKept(autosave) {
  return autosave.satelliteReduced === false || autosave.reduced === false;
}

// A foto de satélite também conta, a não ser que o autosave possa não a ter guardado
function sameSatelliteImage(autosave, data) {
  if (!satelliteKept(autosave)) return true;
  const url = d => (d.satellite && d.satellite.dataUrl) || null;
  return url(autosave) === url(data);
}

// Arquivos dos projetos listados no mapa base, só lidos (id → dado); o que não abre fica de fora
async function fetchProjectFilesData(data) {
  const lidos = new Map();
  for (const [id, name] of projectFileMap(sanitizeProjects(data.projects))) {
    try {
      const res = await fetch('./' + encodeURIComponent(name));
      const arq = res.ok ? await res.json() : null;
      if (arq && arq.project && arq.project.id === id) lidos.set(id, arq);
    } catch (e) { /* arquivo ausente ou ilegível */ }
  }
  return lidos;
}

// Ids dos projetos do autosave diferentes do arquivo da pasta; sem arquivo lido,
// os que têm alteração não salva
function locallyChangedProjects(autosave, files) {
  const conteudo = arq => {
    const d = JSON.parse(JSON.stringify(arq));
    delete d.savedAt; delete d.images; delete d.unsaved;
    fillUtilityLayer(d.utilities);
    return sortedStringify(dropEmptyKeys(d));
  };
  return (Array.isArray(autosave.projectFiles) ? autosave.projectFiles : [])
    .filter(f => f && f.project && (files.has(f.project.id)
      ? conteudo(f) !== conteudo(files.get(f.project.id))
      : f.unsaved === true))
    .map(f => f.project.id);
}

// Aplica o autosave no lugar dos arquivos da pasta. O que ele pode não ter guardado
// vem deles: o satélite sem a garantia de satelliteKept, as imagens sem reduced: false.
async function applyLocalAutosave(autosave, data, { files, changed }) {
  const guardados = (Array.isArray(autosave.projectFiles) ? autosave.projectFiles : []).filter(f => f && f.project);
  if (!satelliteKept(autosave) && data.satellite && data.satellite.dataUrl
      && !(autosave.satellite && autosave.satellite.dataUrl)) {
    autosave.satellite = { ...(autosave.satellite || data.satellite), dataUrl: data.satellite.dataUrl };
  }
  if (autosave.reduced !== false) {
    autosave.images = { ...data.images, ...autosave.images };
    guardados.forEach(f => {
      const arq = files.get(f.project.id);
      if (arq) f.images = { ...arq.images, ...f.images };
    });
  }
  deserializeState(autosave);
  await loadListedProjectFiles();
  // sem arquivo na pasta o projeto também fica alterado, para o Salvar gravá-lo
  const semArquivo = guardados.map(f => f.project.id).filter(id => !files.has(id));
  [...changed, ...semArquivo].forEach(forgetProjectSaved);
  renderSidebar();
}

// Olhos dos projetos e projeto ativo guardados no navegador, por cima dos arquivos da pasta
function applyLocalView(autosave) {
  sanitizeProjects(autosave.projects).forEach(q => {
    const p = projectById(q.id);
    if (p) p.visible = q.visible;
  });
  const ativo = sanitizeActiveProjectId(autosave.activeProjectId);
  if (ativo === null || isProjectLoaded(projectById(ativo))) state.activeProjectId = ativo;
  renderSidebar();
  scheduleRender();
}

// Arquivos de projeto guardados no autosave (projectFiles); [] se não há ou não é JSON
function autosaveProjectFiles() {
  try {
    const raw = localStorage.getItem('chacara_autosave');
    const data = raw ? JSON.parse(raw) : null;
    return data && Array.isArray(data.projectFiles) ? data.projectFiles : [];
  } catch (e) { return []; }
}

// Sem diálogo nem alerta na partida: arquivo que não abre ou não é projeto = faltando.
// Projeto cujo arquivo não abre volta do autosave, se ele o tem, e fica alterado
// (o Salvar grava o arquivo). opts.skipAutosave: o dono acabou de descartar as alterações.
async function loadListedProjectFiles(opts) {
  const arquivos = projectFileMap();
  const guardados = opts && opts.skipAutosave ? [] : autosaveProjectFiles();
  for (const p of state.projects.slice()) {
    if (isProjectLoaded(p)) continue;
    let r = 'invalid';
    try {
      const res = await fetch('./' + encodeURIComponent(arquivos.get(p.id)));
      const data = res.ok ? await res.json() : null;
      // arquivo de outro projeto (id diferente) também conta como faltando
      if (data && data.project && data.project.id === p.id) r = applyProjectData(data, { silent: true });
    } catch (e) { /* arquivo ausente ou ilegível */ }
    if (r !== 'loaded') {
      const doAutosave = guardados.find(f => f && f.project && f.project.id === p.id);
      if (doAutosave && applyProjectData(doAutosave, { silent: true }) === 'loaded') {
        forgetProjectSaved(p.id);
        r = 'loaded';
      }
    }
    if (r !== 'loaded') { p.missing = true; p.loaded = false; }
  }
  resetHistory();
  renderSidebar();
}

// Silently restore from localStorage if data exists and no default file loaded
function restoreFromLocalStorage() {
  try {
    const raw = localStorage.getItem('chacara_autosave');
    if (!raw) return false;
    const data = JSON.parse(raw);
    if (!data || !autosaveHasContent(data)) return false;
    deserializeState(data);
    _satelliteUnknown = !satelliteKept(data) && !state.satellite.dataUrl;
    return true;
  } catch (e) { return false; }
}
