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
  const p = { id: newId(), name: nome, visible: true };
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
  const doProjeto = o => o.projectId === id;
  projectObjects(id).forEach(o => forgetSelection(o.shape.id));
  state.polygons = state.polygons.filter(o => !doProjeto(o));
  state.circles = state.circles.filter(o => !doProjeto(o));
  state.rulers = state.rulers.filter(o => !doProjeto(o));
  state.doors = state.doors.filter(o => !doProjeto(o));
  state.utilities = state.utilities.filter(o => !doProjeto(o));
  state.projects = state.projects.filter(q => q !== p);
  if (state.activeProjectId === id) state.activeProjectId = null;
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
  if (alvo !== null && !projectById(alvo)) return false;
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
  if (projectById(state.activeProjectId)) return state.activeProjectId;
  if (state.projects.length) {
    setActiveProject(state.projects[0].id);
    return state.projects[0].id;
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
  const ativo = projectById(state.activeProjectId);
  let tab;
  if (L.futuro && !L.atual) tab = 'futuro';
  else if (L.atual && !L.futuro) tab = 'atual';
  else tab = ativo ? 'futuro' : 'atual';
  const projectId = ativo ? ativo.id : ensureProjectFor(tab);
  if (kind === 'ruler' || kind === 'utility') return { projectId };
  return { tab, projectId };
}

// Um objeto Futuro não pode ficar sem projeto; id desconhecido também é recusado
function projectAccepts(shape, id) {
  if (id === null) return shape.tab !== 'futuro';
  return !!projectById(id);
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
    destino = { id: newId(), name: 'Sem projeto', visible: true };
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
    lista.push({ id: p.id, name: p.name.trim(), visible: typeof p.visible === 'boolean' ? p.visible : true });
  });
  return lista;
}

function sanitizeActiveProjectId(value) {
  return typeof value === 'string' && projectById(value) ? value : null;
}

registerDocSection({
  key: 'projects',
  save: () => state.projects,
  load: value => {
    state.projects = sanitizeProjects(value);
    adoptOrphanObjects();
  },
  undo: true,
  restore: value => { state.projects = sanitizeProjects(value); },
  hasContent: data => Array.isArray(data.projects) && data.projects.length > 0
});

// Depois de 'projects': a validação procura o projeto na lista já carregada
registerDocSection({
  key: 'activeProjectId',
  save: () => state.activeProjectId,
  load: value => { state.activeProjectId = sanitizeActiveProjectId(value); },
  undo: true
});
