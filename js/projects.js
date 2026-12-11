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
  state.activeProjectId = alvo;
  projectsChanged();
  return true;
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
  load: value => { state.projects = sanitizeProjects(value); },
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
