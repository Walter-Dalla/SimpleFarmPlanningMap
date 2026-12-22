// ── ESPÉCIES ──
// Catálogo de espécies: os dados de uma planta (nome popular, nome científico,
// família, tipo e notas) são digitados uma vez e valem para todas as plantas
// da espécie. state.species guarda { id, popular, scientific, family, kind, notes };
// a forma aponta para a espécie pelo campo speciesId.

const SPECIES_FIELDS = ['popular', 'scientific', 'family', 'kind', 'notes'];
const PLANT_CATEGORIES = ['arvore', 'arvore_frutifera', 'plantio'];

// A espécie acompanha a forma ao duplicar e ao fundir
SHAPE_EXTRA_FIELDS.push('speciesId');

// Planta = forma ou círculo de categoria Árvore, Árvore frutífera ou Plantio
function isPlantShape(shape) {
  return !!shape && PLANT_CATEGORIES.indexOf(shape.category) !== -1;
}

// Mesma regra de nomes dos projetos: ignora maiúsculas, acentos e espaços nas pontas
function speciesNameKey(name) {
  return projectNameKey(name);
}

function speciesById(id) {
  if (id === null || id === undefined) return null;
  return state.species.find(s => s.id === id) || null;
}

function speciesByName(name) {
  const k = speciesNameKey(name ?? '');
  if (!k) return null;
  return state.species.find(s => speciesNameKey(s.popular) === k) || null;
}

// Formas e círculos que apontam para a espécie
function speciesShapes(id) {
  return [...state.polygons, ...state.circles].filter(s => s.speciesId === id);
}

function speciesCount(id) {
  return speciesShapes(id).length;
}

// Toda mudança do catálogo termina aqui: painéis e diálogos se atualizam no renderSidebar
function speciesChanged() {
  state.dirty = true;
  scheduleAutosave();
  scheduleRender();
  renderSidebar();
}

// Cria a espécie (campos aparados, ausentes viram ''). Nome popular vazio = null;
// nome que já existe devolve a espécie existente. Um passo de desfazer.
function createSpecies(fields) {
  const f = fields || {};
  const nova = { id: newId() };
  SPECIES_FIELDS.forEach(k => { nova[k] = typeof f[k] === 'string' ? f[k].trim() : ''; });
  if (!nova.popular) return null;
  const existente = speciesByName(nova.popular);
  if (existente) return existente;
  pushHistory(null);
  state.species.push(nova);
  speciesChanged();
  return nova;
}

// Altera os campos dados. Falso para nome popular vazio ou de outra espécie.
function updateSpecies(id, patch) {
  const s = speciesById(id);
  if (!s) return false;
  const p = patch || {};
  const novos = {};
  SPECIES_FIELDS.forEach(k => {
    if (typeof p[k] === 'string') novos[k] = p[k].trim();
  });
  if ('popular' in novos) {
    if (!novos.popular) return false;
    const outra = speciesByName(novos.popular);
    if (outra && outra !== s) return false;
  }
  const muda = Object.keys(novos).some(k => s[k] !== novos[k]);
  if (!muda) return true;
  pushHistory('species:' + id);
  Object.assign(s, novos);
  speciesChanged();
  return true;
}

// Remove a espécie; as plantas dela continuam no mapa, sem espécie. Um passo de desfazer.
function deleteSpecies(id) {
  const s = speciesById(id);
  if (!s) return false;
  pushHistory(null);
  speciesShapes(id).forEach(shape => { delete shape.speciesId; });
  state.species = state.species.filter(q => q !== s);
  speciesChanged();
  return true;
}

// Lista vinda de arquivo: descarta o que tem tipo errado em vez de falhar
function sanitizeSpecies(value) {
  if (!Array.isArray(value)) return [];
  const vistos = new Set();
  const lista = [];
  value.forEach(s => {
    if (!s || typeof s.id !== 'string' || typeof s.popular !== 'string' || !s.popular.trim()) return;
    if (vistos.has(s.id)) return;
    vistos.add(s.id);
    const limpa = { id: s.id };
    SPECIES_FIELDS.forEach(k => { limpa[k] = typeof s[k] === 'string' ? s[k].trim() : ''; });
    lista.push(limpa);
  });
  return lista;
}

// speciesId que não aponta para espécie some da forma
function dropOrphanSpeciesIds() {
  [...state.polygons, ...state.circles].forEach(shape => {
    if (shape.speciesId !== undefined && !speciesById(shape.speciesId)) delete shape.speciesId;
  });
}

// Fichas completas das espécies para as quais as formas apontam (vão no arquivo do projeto)
function speciesOfShapes(shapes) {
  const ids = new Set(shapes.map(s => s.speciesId).filter(id => id != null));
  return state.species.filter(s => ids.has(s.id)).map(s => ({ ...s }));
}

// Espécies vindas do arquivo de um projeto, sem passo de desfazer. O catálogo
// ganha: mesmo id fica como está; senão a de mesmo nome é usada e as formas do
// projeto passam a apontar para ela; senão a espécie entra no catálogo. Forma
// cuja espécie não existe no fim perde o speciesId.
function mergeProjectSpecies(value, shapes) {
  const troca = new Map();
  sanitizeSpecies(value).forEach(s => {
    if (speciesById(s.id)) return;
    const mesma = speciesByName(s.popular);
    if (mesma) troca.set(s.id, mesma.id);
    else state.species.push(s);
  });
  shapes.forEach(shape => {
    if (shape.speciesId === undefined) return;
    if (troca.has(shape.speciesId)) shape.speciesId = troca.get(shape.speciesId);
    if (!speciesById(shape.speciesId)) delete shape.speciesId;
  });
}

function loadSpecies(value) {
  state.species = sanitizeSpecies(value);
  dropOrphanSpeciesIds();
}

registerDocSection({
  key: 'species',
  save: () => state.species,
  load: loadSpecies,
  undo: true,
  restore: loadSpecies,
  hasContent: data => Array.isArray(data.species) && data.species.length > 0
});
