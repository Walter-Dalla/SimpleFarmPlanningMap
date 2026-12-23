// ── PROJETOS ──
// Um projeto é um nome que agrupa objetos (formas, círculos, portas, réguas,
// instalações) pelo campo projectId; sem projeto (null) = mapa base.
// state.projects guarda { id, name, visible }; state.activeProjectId é o
// projeto em que os objetos novos entram (null = mapa base).

// Chave de comparação de nomes: ignora maiúsculas, acentos e espaços nas pontas
function projectNameKey(name) {
  return String(name).trim().normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

function projectById(id) {
  if (id === null || id === undefined) return null;
  return state.projects.find(p => p.id === id) || null;
}

function projectByName(name) {
  const k = projectNameKey(name);
  return state.projects.find(p => projectNameKey(p.name) === k) || null;
}

// Objetos do projeto, nas cinco listas: [{ type, shape }]
function projectObjects(id) {
  return todasAsFormas().filter(o => (o.shape.projectId ?? null) === (id ?? null));
}

// Toda mudança de projeto termina aqui: as telas seguintes dependem disso
function projectsChanged() {
  state.dirty = true;
  scheduleAutosave();
  scheduleRender();
  updateLegend();
  renderSidebar();
}

function createProject(name) {
  const nome = String(name ?? '').trim();
  if (!nome) return null;
  const existente = projectByName(nome);
  if (existente) return existente;
  pushHistory(null);
  const p = { id: newId(), name: nome, visible: true, loaded: true, gallery: [] };
  state.projects.push(p);
  state.activeProjectId = p.id;
  projectsChanged();
  return p;
}

function renameProject(id, name) {
  const p = projectById(id);
  if (!p) return false;
  const nome = String(name ?? '').trim();
  if (!nome) return false;
  const outro = projectByName(nome);
  if (outro && outro !== p) return false;
  if (p.name === nome) return true;
  pushHistory('project:' + id);
  p.name = nome;
  projectsChanged();
  return true;
}

// Apaga o projeto e todos os objetos dele, num passo de desfazer
function deleteProject(id) {
  const p = projectById(id);
  if (!p) return false;
  pushHistory(null);
  const antes = galleryImageIds();
  removeProjectObjects(id);
  state.projects = state.projects.filter(q => q !== p);
  if (state.activeProjectId === id) state.activeProjectId = null;
  settleGalleryImages(antes);
  projectsChanged();
  return true;
}

// ── Galeria do projeto ──
// Fotos de um projeto futuro (um render pronto também serve): project.gallery
// guarda [{ imageId, caption, date }], as imagens ficam em state.images como as
// dos marcadores. Vai no arquivo do projeto, nunca na lista do arquivo base.

function projectGallery(p) {
  if (!Array.isArray(p.gallery)) p.gallery = [];
  return p.gallery;
}

// Galeria vinda de arquivo: a mesma validação das fotos dos marcadores
function sanitizeGallery(value) {
  return Array.isArray(value) ? value.map(sanitizePhotoEntry).filter(Boolean) : [];
}

// Imagens das galerias que saíram da memória (projeto removido do mapa, excluído,
// foto apagada) ficam guardadas aqui: o desfazer as traz de volta
const galleryImageStash = new Map();

function galleryImageIds() {
  const ids = new Set();
  state.projects.forEach(p => (p.gallery || []).forEach(e => ids.add(e.imageId)));
  return ids;
}

// Depois de uma mudança nas galerias: imagem que nenhuma galeria usa mais sai de
// state.images (vai para a guarda); imagem de galeria que voltou sai da guarda
function settleGalleryImages(antes) {
  const agora = galleryImageIds();
  const dosMarcadores = new Set();
  state.photos.forEach(m => m.photos.forEach(f => dosMarcadores.add(f.imageId)));
  antes.forEach(id => {
    if (agora.has(id) || dosMarcadores.has(id) || typeof state.images[id] !== 'string') return;
    galleryImageStash.set(id, state.images[id]);
    delete state.images[id];
  });
  agora.forEach(id => {
    if (typeof state.images[id] !== 'string' && galleryImageStash.has(id)) state.images[id] = galleryImageStash.get(id);
  });
}

function projectGalleryEntry(projectId, imageId) {
  const p = projectById(projectId);
  if (!isProjectLoaded(p)) return null;
  return projectGallery(p).find(e => e.imageId === imageId) || null;
}

// Guarda a imagem e a põe na galeria com a data de hoje. Um passo de desfazer.
// null para projeto desconhecido ou não carregado (ou imagem que não é imagem)
function addProjectImage(projectId, dataUrl, caption) {
  const p = projectById(projectId);
  if (!isProjectLoaded(p)) return null;
  const imageId = addImageData(dataUrl);
  if (!imageId) return null;
  pushHistory(null);
  const entry = { imageId, caption: typeof caption === 'string' ? caption : '', date: todayISO() };
  projectGallery(p).push(entry);
  projectsChanged();
  return entry;
}

// Legenda e data de uma foto da galeria. Digitar vira um passo só de desfazer.
function updateProjectImage(projectId, imageId, patch) {
  const e = projectGalleryEntry(projectId, imageId);
  if (!e) return false;
  const p = patch || {};
  const novos = {};
  if (typeof p.caption === 'string') novos.caption = p.caption;
  if (p.date !== undefined) novos.date = validPhotoDate(p.date);
  if (!Object.keys(novos).some(k => e[k] !== novos[k])) return true;
  pushHistory('project-photo:' + projectId + ':' + imageId);
  Object.assign(e, novos);
  projectsChanged();
  return true;
}

function removeProjectImage(projectId, imageId) {
  if (!projectGalleryEntry(projectId, imageId)) return false;
  const p = projectById(projectId);
  pushHistory(null);
  const antes = galleryImageIds();
  p.gallery = p.gallery.filter(e => e.imageId !== imageId);
  settleGalleryImages(antes);
  projectsChanged();
  return true;
}

function setProjectVisible(id, on) {
  const p = projectById(id);
  if (!p) return false;
  const v = !!on;
  if (p.visible === v) return true;
  pushHistory(null);
  p.visible = v;
  projectsChanged();
  return true;
}

// null = mapa base
function setActiveProject(id) {
  const alvo = id ?? null;
  if (alvo !== null && !isProjectLoaded(projectById(alvo))) return false;
  if (state.activeProjectId === alvo) return true;
  // o projeto ativo entra no desfazer, então a troca é um passo próprio
  pushHistory(null);
  state.activeProjectId = alvo;
  projectsChanged();
  return true;
}

// ── Visibilidade por projeto ──
// Objeto escondido pelo olho do projeto dele (ou do mapa base, quando não tem
// projeto). Vale por cima das camadas: escondido não é desenhado nem clicado.
function objectHiddenByProject(shape) {
  const id = shape ? (shape.projectId ?? null) : null;
  if (id === null) return state.baseVisible === false;
  const p = projectById(id);
  return !!p && p.visible === false;
}

// Olho do mapa base: estado de vista, como as camadas (não é salvo nem desfeito)
function setBaseVisible(on) {
  state.baseVisible = !!on;
  scheduleRender();
  renderSidebar();
}

// Etiquetas com o nome do projeto no mapa: uma por projeto carregado e visível
// que tem forma ou círculo à vista, presa à primeira delas. Com menos de dois
// projetos assim, nenhuma (não há o que distinguir).
function projectTagTargets() {
  const formas = [...getVisiblePolygons(), ...getVisibleCircles()];
  const alvos = [];
  state.projects.forEach(p => {
    if (p.visible === false || p.loaded === false) return;
    const shape = formas.find(s => s.projectId === p.id);
    if (!shape) return;
    alvos.push({ shape, name: p.name, alt: p.id !== state.activeProjectId });
  });
  return alvos.length < 2 ? [] : alvos;
}

// ── Regra: tudo que é Futuro fica em um projeto ──
// Projeto para um objeto da camada tab: null fora do Futuro; senão o ativo, o
// primeiro da lista ou um "Projeto N" novo (o nome é pedido num aviso).
function ensureProjectFor(tab) {
  if (tab !== 'futuro') return null;
  if (isProjectLoaded(projectById(state.activeProjectId))) return state.activeProjectId;
  const carregado = state.projects.find(isProjectLoaded);
  if (carregado) {
    setActiveProject(carregado.id);
    return carregado.id;
  }
  let n = 1;
  while (projectByName('Projeto ' + n)) n++;
  const p = createProject('Projeto ' + n);
  askProjectName(p);
  return p.id;
}

function askProjectName(project) {
  showToast({
    id: 'project-name',
    title: 'Criamos o “' + project.name + '” para este elemento',
    text: 'Tudo que é Futuro fica em um projeto. Quer dar um nome a ele?',
    input: project.name,
    actions: [
      { label: 'Agora não' },
      {
        label: 'Salvar nome', primary: true,
        onClick: value => { if (value && value.trim()) renameProject(project.id, value); }
      }
    ]
  });
}

// O que um objeto novo recebe além da geometria. A camada segue a barra de cima;
// em Ambos, Futuro quando há projeto ativo.
function newObjectFields(kind) {
  const L = state.activeLayers;
  const ativo = isProjectLoaded(projectById(state.activeProjectId)) ? projectById(state.activeProjectId) : null;
  let tab;
  if (L.futuro && !L.atual) tab = 'futuro';
  else if (L.atual && !L.futuro) tab = 'atual';
  else tab = ativo ? 'futuro' : 'atual';
  const projectId = ativo ? ativo.id : ensureProjectFor(tab);
  if (kind === 'ruler') return { projectId }; // a régua não tem camada
  return { tab, projectId };
}

// Um objeto Futuro não pode ficar sem projeto; id desconhecido ou projeto fora
// da memória (o objeto não seria salvo) também é recusado
function projectAccepts(shape, id) {
  if (id === null) return shape.tab !== 'futuro';
  return isProjectLoaded(projectById(id));
}

function setSelectedProject(id) {
  const sel = findSelected();
  const alvo = id ?? null;
  if (!sel || !projectAccepts(sel.shape, alvo)) return false;
  if ((sel.shape.projectId ?? null) === alvo) return true;
  pushHistory(null);
  sel.shape.projectId = alvo;
  projectsChanged();
  return true;
}

// Move cada objeto selecionado para o projeto (null = mapa base), num passo;
// os recusados ficam onde estão. Devolve quantos foram aceitos.
function moveSelectionToProject(id) {
  const alvo = id ?? null;
  const aceitos = selectedShapes().filter(sel => projectAccepts(sel.shape, alvo));
  if (!aceitos.length) return 0;
  pushHistory(null);
  aceitos.forEach(sel => { sel.shape.projectId = alvo; });
  projectsChanged();
  return aceitos.length;
}

// Ao carregar: projectId que não aponta para projeto some; objeto Futuro sem
// projeto vai para "Sem projeto" (criado só se preciso). Sem passo de desfazer.
function adoptOrphanObjects() {
  const objetos = todasAsFormas();
  objetos.forEach(o => {
    if (o.shape.projectId != null && !projectById(o.shape.projectId)) o.shape.projectId = null;
  });
  const orfaos = objetos.filter(o => o.shape.tab === 'futuro' && !projectById(o.shape.projectId));
  if (!orfaos.length) { closeToast('orphans'); return; }
  let destino = projectByName('Sem projeto');
  if (!destino) {
    destino = { id: newId(), name: 'Sem projeto', visible: true, loaded: true, gallery: [] };
    state.projects.push(destino);
  }
  orfaos.forEach(o => { o.shape.projectId = destino.id; });
  // grava a migração, senão ela (e o aviso) voltam a cada carga
  state.dirty = true;
  scheduleAutosave();
  const ids = orfaos.map(o => o.shape.id);
  const n = orfaos.length;
  showToast({
    id: 'orphans', warn: true, dismiss: true,
    title: n === 1 ? '1 forma futura foi para Sem projeto' : n + ' formas futuras foram para Sem projeto',
    actions: [{ label: 'Ver formas', onClick: () => selectObjects(ids) }]
  });
}

function selectObjects(ids) {
  state.selectedIds = ids.filter(id => findShapeById(id));
  state.selectedId = state.selectedIds[state.selectedIds.length - 1] || null;
  renderSidebar();
  scheduleRender();
}

// Lista vinda de arquivo: descarta o que tem tipo errado em vez de falhar
function sanitizeProjects(value) {
  if (!Array.isArray(value)) return [];
  const vistos = new Set();
  const lista = [];
  value.forEach(p => {
    if (!p || typeof p.id !== 'string' || typeof p.name !== 'string' || !p.name.trim()) return;
    if (vistos.has(p.id)) return;
    vistos.add(p.id);
    const item = { id: p.id, name: p.name.trim(), visible: typeof p.visible === 'boolean' ? p.visible : true, gallery: [] };
    if (validProjectFile(p.file)) item.file = p.file;
    lista.push(item);
  });
  return lista;
}

// Nome de arquivo aceito da lista: só o nome, sem pasta, terminado em .json
function validProjectFile(file) {
  return typeof file === 'string' && /^[^\\/]+\.json$/i.test(file) && file !== 'chacara.json';
}

// Fotografia do desfazer: a lista com os campos de execução (arquivo, carregado, faltando)
function restoreProjects(value) {
  const lista = sanitizeProjects(value);
  lista.forEach((p, i) => {
    const v = value[i] && value[i].id === p.id ? value[i] : value.find(q => q && q.id === p.id);
    p.loaded = !!(v && v.loaded);
    p.gallery = sanitizeGallery(v && v.gallery);
    if (v && v.missing) p.missing = true;
  });
  return lista;
}

// ── ARQUIVOS DE PROJETO ──
// Cada projeto é salvo em projeto-<nome>.json; chacara.json guarda o mapa base e
// a lista dos projetos (id, nome, arquivo, visível). loaded = os objetos dele
// estão na memória; missing = o arquivo listado não abriu.

function projectSlug(name) {
  return String(name ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

// Arquivo de cada projeto da lista, na ordem: o guardado ou um novo pelo nome;
// dois nomes iguais viram -2, -3… list: outra lista de projetos (a de um arquivo ainda não aplicado)
function projectFileMap(list = state.projects) {
  const usados = new Set(list.filter(p => p.file).map(p => p.file.toLowerCase()));
  const mapa = new Map();
  list.forEach(p => {
    if (p.file) { mapa.set(p.id, p.file); return; }
    const nome = projectFileBase(p);
    let arq = nome + '.json';
    for (let n = 2; usados.has(arq.toLowerCase()); n++) arq = nome + '-' + n + '.json';
    usados.add(arq.toLowerCase());
    mapa.set(p.id, arq);
  });
  return mapa;
}

function projectFileBase(project) {
  const slug = projectSlug(project.name) || String(project.id).slice(0, 8);
  return 'projeto-' + slug;
}

function projectFileName(project) {
  if (!project) return null;
  const mapa = projectFileMap();
  return mapa.get(project.id) || project.file || projectFileBase(project) + '.json';
}

function isProjectLoaded(p) {
  return !!p && p.loaded !== false;
}

// Conteúdo do arquivo de um projeto carregado; null se não há ou não está na memória.
// images leva só as imagens que a galeria dele usa.
function buildProjectData(id) {
  const p = projectById(id);
  if (!isProjectLoaded(p)) return null;
  const doProjeto = o => o.projectId === id;
  const gallery = projectGallery(p).map(e => ({ imageId: e.imageId, caption: e.caption, date: e.date }));
  const images = {};
  gallery.forEach(e => {
    if (typeof state.images[e.imageId] === 'string') images[e.imageId] = state.images[e.imageId];
  });
  const polygons = state.polygons.filter(doProjeto);
  const circles = state.circles.filter(doProjeto);
  return {
    version: 2,
    kind: 'project',
    project: { id: p.id, name: p.name, gallery },
    polygons,
    circles,
    rulers: state.rulers.filter(doProjeto),
    doors: state.doors.filter(doProjeto),
    utilities: state.utilities.filter(doProjeto),
    // as espécies das plantas dele, para o arquivo abrir em outro mapa
    species: speciesOfShapes([...polygons, ...circles]),
    images,
    savedAt: new Date().toISOString()
  };
}

// Conteúdo de cada projeto na última vez que foi salvo ou carregado (id → texto)
const savedProjectContent = new Map();

function projectContentKey(id) {
  const d = buildProjectData(id);
  if (!d) return null;
  delete d.savedAt;
  // a galeria já traz os ids; comparar as imagens custaria caro e não diz nada a mais
  delete d.images;
  return sortedStringify(d);
}

function projectChanged(id) {
  const atual = projectContentKey(id);
  if (atual === null) return false;
  return savedProjectContent.get(id) !== atual;
}

function markProjectSaved(id) {
  const atual = projectContentKey(id);
  if (atual === null) return;
  savedProjectContent.set(id, atual);
}

// O conteúdo atual deixa de contar como salvo (volta do autosave com alteração pendente)
function forgetProjectSaved(id) {
  savedProjectContent.delete(id);
}

function changedProjectCount() {
  return state.projects.filter(p => projectChanged(p.id)).length;
}

// O que "Salvar" grava: um arquivo por projeto alterado e chacara.json por último
function saveTargets() {
  const arquivos = projectFileMap();
  const alvos = state.projects
    .filter(p => projectChanged(p.id))
    .map(p => ({ name: arquivos.get(p.id), data: buildProjectData(p.id), projectId: p.id }));
  alvos.push({ name: 'chacara.json', data: buildSaveData() });
  return alvos;
}

// Depois de gravar o arquivo do projeto: o nome fica guardado e o conteúdo vira o salvo
function projectWritten(id, name) {
  const p = projectById(id);
  if (!p) return;
  p.file = name;
  markProjectSaved(id);
}

// Grava só um projeto (sem aviso); resolve quando terminou ou desistiu
async function saveProject(id) {
  const p = projectById(id);
  if (!isProjectLoaded(p)) return;
  const name = projectFileMap().get(id);
  await writeSaveTarget({ name, data: buildProjectData(id), projectId: id });
  renderSidebar();
}

function sanitizeActiveProjectId(value) {
  return typeof value === 'string' && projectById(value) ? value : null;
}

// ── CARREGAR PROJETO ──
// Lê o arquivo de um projeto por cima do mapa. Devolve 'invalid', 'duplicate'
// ou 'loaded'. opts.replace troca os objetos de um projeto já carregado;
// opts.silent não avisa nem suja o documento (carga automática: partida, autosave).
function applyProjectData(data, opts) {
  const o = opts || {};
  const valido = data && typeof data === 'object' && data.version === 2 && data.kind === 'project'
    && data.project && typeof data.project.id === 'string' && data.project.id;
  if (!valido) {
    if (!o.silent) alert('Este arquivo não é um projeto.');
    return 'invalid';
  }
  const id = data.project.id;
  let p = projectById(id);
  if (p && isProjectLoaded(p) && !o.replace) return 'duplicate';

  const lidos = readProjectObjects(data, id);
  mergeProjectSpecies(data.species, [...lidos.polygons, ...lidos.circles]);
  if (p) {
    if (isProjectLoaded(p)) removeProjectObjects(id);
  } else {
    const nome = typeof data.project.name === 'string' && data.project.name.trim() ? data.project.name.trim() : id;
    p = { id, name: nome, visible: true };
    state.projects.push(p);
  }
  state.polygons.push(...lidos.polygons);
  state.circles.push(...lidos.circles);
  state.rulers.push(...lidos.rulers);
  state.doors.push(...lidos.doors);
  state.utilities.push(...lidos.utilities);
  // galeria e as imagens dela; imagem que não é data:image/ fica de fora
  const antes = galleryImageIds();
  p.gallery = sanitizeGallery(data.project.gallery);
  const imagens = sanitizeImages(data.images);
  p.gallery.forEach(e => { if (imagens[e.imageId]) state.images[e.imageId] = imagens[e.imageId]; });
  settleGalleryImages(antes);
  p.loaded = true;
  p.missing = false;
  markProjectSaved(id);
  resetHistory();
  // sem desfazer, nada mais traz de volta o que a guarda tinha
  galleryImageStash.clear();
  // carga automática (partida, volta do autosave) não suja o documento
  if (!o.silent) {
    state.dirty = true;
    scheduleAutosave();
  }
  scheduleRender();
  updateLegend();
  renderSidebar();
  return 'loaded';
}

// Objetos do arquivo de projeto, refeitos com os construtores da carga normal;
// lista que não é lista é ignorada, objeto sem geometria válida é descartado
function readProjectObjects(data, projectId) {
  const finito = v => typeof v === 'number' && isFinite(v);
  const pontoValido = p => !!p && finito(p.x) && finito(p.y);
  const copia = JSON.parse(JSON.stringify(data));
  const ocupados = new Set(todasAsFormas().filter(o => o.shape.projectId !== projectId).map(o => o.shape.id));
  const lista = (key, ok, build) => (Array.isArray(copia[key]) ? copia[key] : [])
    .filter(x => x && typeof x === 'object' && ok(x))
    .map(x => {
      const obj = build(x);
      if (typeof obj.id !== 'string' || ocupados.has(obj.id)) obj.id = newId();
      ocupados.add(obj.id);
      obj.projectId = projectId;
      return obj;
    });
  return {
    polygons: lista('polygons', x => Array.isArray(x.vertices) && x.vertices.every(pontoValido),
      x => Object.assign(createPolygon(x.vertices, x), x)),
    circles: lista('circles', x => pontoValido(x.center) && finito(x.radius),
      x => Object.assign({ showMeasures: false, wall: defaultWall() }, x)),
    rulers: lista('rulers', x => pontoValido(x.a) && pontoValido(x.b), x => createRuler(x.a, x.b, x)),
    doors: lista('doors', x => pontoValido(x.a) && pontoValido(x.b), x => createDoor(x.a, x.b, x)),
    utilities: lista('utilities', x => Array.isArray(x.points) && x.points.every(pontoValido),
      x => createUtility(x.points, x))
  };
}

// Tira da memória os objetos do projeto (e da seleção)
function removeProjectObjects(id) {
  const doProjeto = o => o.projectId === id;
  projectObjects(id).forEach(o => forgetSelection(o.shape.id));
  state.polygons = state.polygons.filter(o => !doProjeto(o));
  state.circles = state.circles.filter(o => !doProjeto(o));
  state.rulers = state.rulers.filter(o => !doProjeto(o));
  state.doors = state.doors.filter(o => !doProjeto(o));
  state.utilities = state.utilities.filter(o => !doProjeto(o));
}

function replaceProjectText(n) {
  return n === 1
    ? 'Carregar de novo troca o elemento do mapa pelo do arquivo. Alterações não salvas se perdem.'
    : 'Carregar de novo troca os ' + n + ' elementos do mapa pelos do arquivo. Alterações não salvas se perdem.';
}

// O que as telas chamam: carrega e, se o projeto já está no mapa, pergunta antes de trocar
async function loadProjectData(data) {
  const r = applyProjectData(data);
  if (r !== 'duplicate') return r;
  const p = projectById(data.project.id);
  const ok = await askConfirm({
    title: '“' + p.name + '” já está carregado',
    text: replaceProjectText(projectObjects(p.id).length),
    ok: 'Substituir'
  });
  return ok ? applyProjectData(data, { replace: true }) : 'duplicate';
}

// "Remover do mapa": os objetos saem da memória, o projeto fica na lista e o
// arquivo no disco não é tocado. Um passo de desfazer.
function unloadProject(id) {
  const p = projectById(id);
  if (!isProjectLoaded(p)) return false;
  pushHistory(null);
  const antes = galleryImageIds();
  removeProjectObjects(id);
  p.loaded = false;
  p.gallery = [];
  if (state.activeProjectId === id) state.activeProjectId = null;
  settleGalleryImages(antes);
  projectsChanged();
  return true;
}

function triggerLoadProject() { document.getElementById('file-project').click(); }

// Arquivos escolhidos em "Carregar projeto", um depois do outro
async function loadProjectFiles(input) {
  const files = [...(input.files || [])];
  input.value = '';
  for (const file of files) {
    let data;
    try { data = JSON.parse(await file.text()); }
    catch (err) { alert('Erro ao carregar ' + file.name + ': ' + err.message); continue; }
    await loadProjectData(data);
  }
}

registerDocSection({
  key: 'projects',
  // no arquivo base vai só a lista: { id, name, file, visible }
  save: () => {
    const arquivos = projectFileMap();
    return state.projects.map(p => ({ id: p.id, name: p.name, file: arquivos.get(p.id), visible: p.visible }));
  },
  load: value => {
    state.projects = sanitizeProjects(value);
    savedProjectContent.clear();
    galleryImageStash.clear();
    // projeto listado só está carregado se o arquivo base trouxe objetos dele (arquivo antigo, de um arquivo só)
    const comObjetos = new Set(todasAsFormas().map(o => o.shape.projectId).filter(id => id != null));
    state.projects.forEach(p => { p.loaded = comObjetos.has(p.id); });
    adoptOrphanObjects();
  },
  undo: true,
  snapshot: () => state.projects.map(p => ({ ...p })),
  restore: value => {
    const antes = galleryImageIds();
    state.projects = Array.isArray(value) ? restoreProjects(value) : [];
    settleGalleryImages(antes);
  },
  hasContent: data => Array.isArray(data.projects) && data.projects.length > 0
});

// Depois de 'projects': a validação procura o projeto na lista já carregada
registerDocSection({
  key: 'activeProjectId',
  save: () => state.activeProjectId,
  load: value => { state.activeProjectId = sanitizeActiveProjectId(value); },
  undo: true
});
