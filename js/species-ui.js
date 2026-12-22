// ── ESPÉCIES: TELAS ──
// Aba Planta do painel direito, seletor de espécie com busca e o rascunho de
// espécie nova. A marcação mora em js/ui/painel-abas.js, js/ui/painel-planta.js
// e js/ui/especies-dialogos.js; os dados, em js/species.js.

const SPECIES_HELP_EDIT = 'O que você muda aqui vale para todas as plantas desta espécie.';
const SPECIES_HELP_NONE = 'Escolha uma espécie para ver e editar os dados desta planta. Os dados são digitados uma vez e valem para todas as plantas da espécie.';
const CHEVRON_DOWN = 'M6 9l6 6 6-6';
const CHEVRON_UP = 'M6 15l6-6 6 6';

// Espécie nova ainda não salva: { shapeId, popular, scientific, family, kind, notes }
let speciesDraft = null;

// Busca do seletor: ignora maiúsculas e acentos
function speciesSearchKey(text) {
  return String(text ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

// Espécies cujo nome popular ou científico contém a busca, em ordem de nome popular
function speciesMatches(query) {
  const q = speciesSearchKey(query).trim();
  return state.species
    .filter(s => !q || speciesSearchKey(s.popular).includes(q) || speciesSearchKey(s.scientific).includes(q))
    .sort((a, b) => a.popular.localeCompare(b.popular, 'pt-BR'));
}

// A planta que o painel mostra: exatamente um objeto selecionado, de categoria de planta
function selectedPlantShape() {
  if (state.selectedIds.length !== 1) return null;
  const sel = findSelected();
  if (!sel || (sel.type !== 'polygon' && sel.type !== 'circle')) return null;
  return isPlantShape(sel.shape) ? sel.shape : null;
}

function selectedPlantShapes() {
  return selectedShapes()
    .filter(sel => (sel.type === 'polygon' || sel.type === 'circle') && isPlantShape(sel.shape))
    .map(sel => sel.shape);
}

function setPlantTab(on) {
  state.plantTab = !!on;
  renderSidebar();
}

// Dá a espécie (null tira) a cada planta selecionada, num passo de desfazer
function setSelectionSpecies(id) {
  const alvo = id ?? null;
  if (alvo !== null && !speciesById(alvo)) return false;
  speciesDraft = null;
  // só as que mudam: escolher a espécie que já têm não cria passo de desfazer
  const plantas = selectedPlantShapes().filter(shape => (shape.speciesId ?? null) !== alvo);
  if (plantas.length) {
    pushHistory(null);
    plantas.forEach(shape => {
      if (alvo === null) delete shape.speciesId;
      else shape.speciesId = alvo;
    });
    state.dirty = true;
    scheduleAutosave();
    scheduleRender();
  }
  renderSidebar();
  return true;
}

// ── Aba Planta ──
function renderPlantPanel() {
  const tabs = document.getElementById('sb-tabs');
  const plant = document.getElementById('sb-plant');
  const title = document.getElementById('sb-title');
  // o título some junto com o cabeçalho quando ele não tem mais nada
  const head = title.parentElement && title.parentElement.children.length === 1 ? title.parentElement : title;
  const shape = selectedPlantShape();
  if (!shape || (speciesDraft && speciesDraft.shapeId !== shape.id)) speciesDraft = null;
  if (!shape) {
    tabs.style.display = 'none';
    plant.style.display = 'none';
    head.style.display = '';
    return;
  }
  tabs.style.display = '';
  head.style.display = 'none';
  [['sb-tab-elemento', !state.plantTab], ['sb-tab-planta', state.plantTab]].forEach(([id, on]) => {
    const b = document.getElementById(id);
    b.classList.toggle('is-on', on);
    b.setAttribute('aria-selected', on ? 'true' : 'false');
  });
  if (!state.plantTab) { plant.style.display = 'none'; return; }
  document.getElementById('sb-form').style.display = 'none';
  plant.style.display = '';
  fillPlantPanel(shape);
}

// Campo com foco não é reescrito: o texto que o dono digita fica como está
function setFieldValue(id, value) {
  const el = document.getElementById(id);
  if (document.activeElement !== el) el.value = value;
}

function fillPlantPanel(shape) {
  const combo = document.getElementById('sb-species-combo');
  const comboText = document.getElementById('sb-species-combo-text');
  const fields = document.getElementById('sb-species-fields');
  const count = document.getElementById('sb-species-count');
  const all = document.getElementById('sb-species-all');
  const help = document.getElementById('sb-species-help');
  const popular = document.getElementById('sb-species-popular');
  const sp = speciesById(shape.speciesId);

  if (speciesDraft) {
    comboText.textContent = 'Nova espécie';
    combo.classList.remove('is-placeholder');
    fields.style.display = '';
    SPECIES_FIELDS.forEach(k => setFieldValue('sb-species-' + k, speciesDraft[k]));
    count.textContent = 'Ainda não salva';
    all.style.display = 'none';
    help.textContent = SPECIES_HELP_EDIT;
    return;
  }

  showSpeciesError(null);
  if (!sp) {
    comboText.textContent = 'Sem espécie';
    combo.classList.add('is-placeholder');
    fields.style.display = 'none';
    popular.classList.remove('is-invalid');
    help.textContent = SPECIES_HELP_NONE;
    return;
  }
  comboText.textContent = sp.popular;
  combo.classList.remove('is-placeholder');
  fields.style.display = '';
  SPECIES_FIELDS.forEach(k => setFieldValue('sb-species-' + k, sp[k]));
  // nome recusado continua marcado enquanto o dono não o corrige
  const recusado = document.activeElement === popular && speciesNameKey(popular.value) !== speciesNameKey(sp.popular);
  popular.classList.toggle('is-invalid', recusado);
  const n = speciesCount(sp.id);
  count.textContent = n === 1 ? '1 planta desta espécie' : n + ' plantas desta espécie';
  all.style.display = n > 1 ? '' : 'none';
  help.textContent = SPECIES_HELP_EDIT;
}

// Erro do nome popular; existing = a espécie que já tem o nome (null esconde)
function showSpeciesError(existing) {
  const err = document.getElementById('sb-species-error');
  const popular = document.getElementById('sb-species-popular');
  err.textContent = '';
  if (!existing) { err.style.display = 'none'; return; }
  err.append('Já existe uma espécie chamada “' + existing.popular + '”. ');
  const usar = document.createElement('button');
  usar.className = 'link';
  usar.id = 'sb-species-use';
  usar.type = 'button';
  usar.textContent = 'Usar a existente';
  usar.addEventListener('click', e => {
    e.preventDefault(); // dentro de um label: não devolve o clique ao campo
    setSelectionSpecies(existing.id);
  });
  err.append(usar);
  err.style.display = '';
  popular.classList.add('is-invalid');
}

// Digitação num campo da aba Planta: no rascunho fica guardada; numa espécie, vale para ela
function plantSpeciesInput(field, value) {
  const popular = document.getElementById('sb-species-popular');
  if (speciesDraft) {
    speciesDraft[field] = value;
    if (field === 'popular') { popular.classList.remove('is-invalid'); showSpeciesError(null); }
    return;
  }
  const shape = selectedPlantShape();
  const sp = shape && speciesById(shape.speciesId);
  if (!sp) return;
  const ok = updateSpecies(sp.id, { [field]: value });
  if (field === 'popular') popular.classList.toggle('is-invalid', !ok);
}

// Rascunho: ao confirmar o nome popular, cria a espécie e a dá à planta, num passo
function plantSpeciesPopularChange(value) {
  if (!speciesDraft) {
    // numa espécie: nome recusado (vazio ou de outra) volta ao nome guardado ao sair do campo
    const shape = selectedPlantShape();
    const sp = shape && speciesById(shape.speciesId);
    const popular = document.getElementById('sb-species-popular');
    if (sp) { popular.value = sp.popular; popular.classList.remove('is-invalid'); }
    return;
  }
  const nome = String(value ?? '').trim();
  if (!nome) return;
  const existente = speciesByName(nome);
  if (existente) { showSpeciesError(existente); return; }
  const campos = Object.assign({}, speciesDraft, { popular: nome });
  historyGroup(null, () => {
    const nova = createSpecies(campos);
    if (nova) setSelectionSpecies(nova.id);
  });
}

function startSpeciesDraft() {
  const shape = selectedPlantShape();
  if (!shape) return;
  closeSpeciesCombo(false);
  speciesDraft = { shapeId: shape.id, popular: '', scientific: '', family: '', kind: '', notes: '' };
  state.plantTab = true;
  renderSidebar();
  document.getElementById('sb-species-popular').focus();
}

function selectPlantSpeciesShapes() {
  const shape = selectedPlantShape();
  if (shape && speciesById(shape.speciesId)) selectSpeciesShapes(shape.speciesId);
}

// ── Seletor de espécie ──
// { buttonId, onPick, allowNew, currentId } do seletor aberto
let speciesCombo = null;

function speciesComboOpen() {
  return document.getElementById('species-pop').style.display !== 'none';
}

function setComboChevron(button, open) {
  const path = button && button.querySelector('svg path');
  if (path) path.setAttribute('d', open ? CHEVRON_UP : CHEVRON_DOWN);
}

// Abre o seletor sob o botão; onPick(id) recebe a espécie escolhida
function openSpeciesCombo(buttonId, onPick, allowNew, currentId) {
  if (speciesComboOpen()) closeSpeciesCombo(false);
  const button = document.getElementById(buttonId);
  const pop = document.getElementById('species-pop');
  const search = document.getElementById('species-search');
  speciesCombo = { buttonId, onPick, allowNew: !!allowNew, currentId: currentId ?? null };
  button.classList.add('is-open');
  button.setAttribute('aria-expanded', 'true');
  setComboChevron(button, true);
  const r = button.getBoundingClientRect();
  pop.style.left = r.left + 'px';
  pop.style.top = (r.bottom + 4) + 'px';
  pop.style.width = Math.max(r.width, 240) + 'px';
  pop.style.display = '';
  search.value = '';
  renderSpeciesItems();
  document.getElementById('species-new').style.display = speciesCombo.allowNew ? '' : 'none';
  search.focus();
}

function closeSpeciesCombo(refocus) {
  const pop = document.getElementById('species-pop');
  if (pop.style.display === 'none') return;
  pop.style.display = 'none';
  const button = speciesCombo && document.getElementById(speciesCombo.buttonId);
  if (button) {
    button.classList.remove('is-open');
    button.setAttribute('aria-expanded', 'false');
    setComboChevron(button, false);
    if (refocus) button.focus();
  }
  speciesCombo = null;
}

function renderSpeciesItems() {
  const box = document.getElementById('species-items');
  const query = document.getElementById('species-search').value;
  const atual = speciesCombo ? speciesCombo.currentId : null;
  box.textContent = '';
  speciesMatches(query).forEach(s => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'combo-item' + (s.id === atual ? ' is-current' : '');
    b.setAttribute('role', 'option');
    b.setAttribute('aria-selected', s.id === atual ? 'true' : 'false');
    const nome = document.createElement('span');
    nome.textContent = s.popular;
    b.append(nome);
    if (s.scientific) {
      const sci = document.createElement('span');
      sci.className = 'sci muted small';
      sci.textContent = s.scientific;
      b.append(sci);
    }
    b.addEventListener('click', () => pickSpecies(s.id));
    box.append(b);
  });
}

function pickSpecies(id) {
  const onPick = speciesCombo && speciesCombo.onPick;
  closeSpeciesCombo(true);
  if (onPick) onPick(id);
}

function pickNewSpecies() {
  closeSpeciesCombo(false);
  startSpeciesDraft();
}

function openPlantSpeciesCombo() {
  if (speciesComboOpen() && speciesCombo && speciesCombo.buttonId === 'sb-species-combo') {
    closeSpeciesCombo(true);
    return;
  }
  const shape = selectedPlantShape();
  openSpeciesCombo('sb-species-combo', setSelectionSpecies, true, shape ? shape.speciesId : null);
}

// ── Várias plantas de uma vez ──
let speciesApplyId = null; // espécie escolhida no diálogo

// Seleciona todas as plantas da espécie
function selectSpeciesShapes(id) {
  state.selectedIds = speciesShapes(id).map(s => s.id);
  state.selectedId = state.selectedIds[state.selectedIds.length - 1] || null;
  renderSidebar();
  scheduleRender();
}

function renderMultiSpecies() {
  const btn = document.getElementById('sb-multi-species');
  btn.style.display = state.selectedIds.length > 1 && selectedPlantShapes().length ? '' : 'none';
}

function speciesApplyOpen() {
  return document.getElementById('species-apply').style.display !== 'none';
}

function setApplyCombo(id) {
  const sp = speciesById(id);
  speciesApplyId = sp ? sp.id : null;
  const combo = document.getElementById('species-apply-combo');
  document.getElementById('species-apply-combo-text').textContent = sp ? sp.popular : 'Escolher espécie';
  combo.classList.toggle('is-placeholder', !sp);
  document.getElementById('species-apply-ok').disabled = !sp;
}

function openSpeciesApply() {
  const n = selectedPlantShapes().length;
  if (!n) return;
  document.getElementById('species-apply-title').textContent =
    n === 1 ? 'Definir espécie para 1 planta' : 'Definir espécie para ' + n + ' plantas';
  setApplyCombo(null);
  document.getElementById('species-apply').style.display = '';
  document.getElementById('species-apply-combo').focus();
}

function closeSpeciesApply() {
  if (!speciesApplyOpen()) return;
  closeSpeciesCombo(false);
  document.getElementById('species-apply').style.display = 'none';
  speciesApplyId = null;
  const volta = document.getElementById('sb-multi-species');
  if (volta && volta.getClientRects().length) volta.focus();
}

function confirmSpeciesApply() {
  const id = speciesApplyId;
  if (!speciesById(id)) return;
  setSelectionSpecies(id);
  closeSpeciesApply();
}

function openApplySpeciesCombo() {
  if (speciesComboOpen() && speciesCombo && speciesCombo.buttonId === 'species-apply-combo') {
    closeSpeciesCombo(true);
    return;
  }
  openSpeciesCombo('species-apply-combo', setApplyCombo, false, speciesApplyId);
}

document.getElementById('species-apply').addEventListener('click', e => {
  if (e.target === e.currentTarget) closeSpeciesApply();
});

// ── Seção Espécies e catálogo ──
let speciesDeleteId = null; // espécie em uso esperando a confirmação de exclusão
let speciesEditId = null;   // espécie no editor (null = nova)

function renderSpeciesSummary() {
  const n = state.species.length;
  document.getElementById('species-summary').textContent =
    n === 0 ? 'Nenhuma espécie cadastrada' : n === 1 ? '1 espécie cadastrada' : n + ' espécies cadastradas';
}

function speciesInUseText(name, n) {
  return n === 1
    ? '“' + name + '” está em uso por 1 planta. Se excluir, ela continua no mapa, mas fica sem espécie.'
    : '“' + name + '” está em uso por ' + n + ' plantas. Se excluir, elas continuam no mapa, mas ficam sem espécie.';
}

function speciesCatalogOpen() {
  return document.getElementById('species-catalog').style.display !== 'none';
}

function speciesEditorOpen() {
  return document.getElementById('species-editor').style.display !== 'none';
}

function speciesAlertOpen() {
  return document.getElementById('species-alert').style.display !== 'none';
}

// Linhas da tabela, na ordem do seletor; acompanham o catálogo enquanto o diálogo está aberto
function renderSpeciesCatalog() {
  if (!speciesCatalogOpen()) return;
  if (speciesDeleteId && !speciesById(speciesDeleteId)) hideSpeciesAlert();
  const tbody = document.getElementById('species-rows');
  tbody.textContent = '';
  speciesMatches('').forEach(s => {
    const tr = document.createElement('tr');
    tr.dataset.id = s.id;
    if (s.id === speciesDeleteId) tr.classList.add('is-target');
    const th = document.createElement('th');
    th.scope = 'row';
    th.append(s.popular);
    if (s.scientific) {
      const sci = document.createElement('span');
      sci.className = 'sci muted';
      sci.textContent = s.scientific;
      th.append(' ', sci);
    }
    const kind = document.createElement('td');
    kind.className = 'kind';
    if (s.kind) kind.textContent = s.kind;
    else {
      const vazio = document.createElement('span');
      vazio.className = 'muted';
      vazio.textContent = '—';
      kind.append(vazio);
    }
    const num = document.createElement('td');
    num.className = 'num';
    num.textContent = String(speciesCount(s.id));
    const acts = document.createElement('td');
    acts.className = 'acts';
    const row = document.createElement('div');
    row.className = 'acts-row';
    [['edit', 'Editar'], ['delete', 'Excluir']].forEach(([act, label]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'link';
      b.dataset.act = act;
      b.textContent = label;
      row.append(b);
    });
    acts.append(row);
    tr.append(th, kind, num, acts);
    tbody.append(tr);
  });
}

function openSpeciesCatalog() {
  hideSpeciesAlert();
  showSpeciesTable();
  document.getElementById('species-catalog').style.display = '';
  renderSpeciesCatalog();
  document.getElementById('species-catalog-close').focus();
}

function closeSpeciesCatalog() {
  if (!speciesCatalogOpen()) return;
  document.getElementById('species-catalog').style.display = 'none';
  hideSpeciesAlert();
  showSpeciesTable();
  document.getElementById('btn-species-catalog').focus();
}

// Esc: fecha o editor ou o aviso primeiro, depois o diálogo
function escapeSpeciesCatalog() {
  if (speciesEditorOpen()) closeSpeciesEditor();
  else if (speciesAlertOpen()) cancelSpeciesDelete();
  else closeSpeciesCatalog();
}

function hideSpeciesAlert() {
  speciesDeleteId = null;
  document.getElementById('species-alert').style.display = 'none';
  document.querySelectorAll('#species-rows tr.is-target').forEach(tr => tr.classList.remove('is-target'));
}

function askSpeciesDelete(id) {
  const s = speciesById(id);
  if (!s) return;
  const n = speciesCount(id);
  if (!n) { hideSpeciesAlert(); deleteSpecies(id); return; }
  speciesDeleteId = id;
  document.getElementById('species-alert-text').textContent = speciesInUseText(s.popular, n);
  document.getElementById('species-alert').style.display = '';
  renderSpeciesCatalog();
  document.getElementById('species-alert-cancel').focus();
}

function cancelSpeciesDelete() {
  hideSpeciesAlert();
}

function confirmSpeciesDelete() {
  const id = speciesDeleteId;
  hideSpeciesAlert();
  if (id) deleteSpecies(id);
}

// Tabela ou editor: um aparece de cada vez
function showSpeciesTable() {
  document.getElementById('species-editor').style.display = 'none';
  document.getElementById('species-table').style.display = '';
  document.getElementById('species-new-row').style.display = '';
  speciesEditId = null;
}

function setSpeciesEditError(text) {
  const err = document.getElementById('species-edit-error');
  err.textContent = text || '';
  err.style.display = text ? '' : 'none';
}

function openSpeciesEditor(id) {
  const s = speciesById(id);
  hideSpeciesAlert();
  speciesEditId = s ? s.id : null;
  SPECIES_FIELDS.forEach(k => { document.getElementById('species-edit-' + k).value = s ? s[k] : ''; });
  document.getElementById('species-edit-popular').classList.remove('is-invalid');
  setSpeciesEditError('');
  document.getElementById('species-table').style.display = 'none';
  document.getElementById('species-new-row').style.display = 'none';
  document.getElementById('species-editor').style.display = '';
  document.getElementById('species-edit-popular').focus();
}

function closeSpeciesEditor() {
  showSpeciesTable();
  renderSpeciesCatalog();
  document.getElementById('species-new-btn').focus();
}

function saveSpeciesEditor() {
  const campos = {};
  SPECIES_FIELDS.forEach(k => { campos[k] = document.getElementById('species-edit-' + k).value; });
  const popular = document.getElementById('species-edit-popular');
  const nome = campos.popular.trim();
  const outra = nome ? speciesByName(nome) : null;
  if (!nome || (outra && outra.id !== speciesEditId)) {
    popular.classList.add('is-invalid');
    setSpeciesEditError(outra ? 'Já existe uma espécie chamada “' + outra.popular + '”.' : '');
    popular.focus();
    return;
  }
  const ok = speciesEditId ? updateSpecies(speciesEditId, campos) : !!createSpecies(campos);
  if (!ok) { popular.classList.add('is-invalid'); return; }
  closeSpeciesEditor();
}

document.getElementById('species-rows').addEventListener('click', e => {
  const b = e.target.closest('button[data-act]');
  const tr = b && b.closest('tr');
  if (!tr) return;
  if (b.dataset.act === 'edit') openSpeciesEditor(tr.dataset.id);
  else askSpeciesDelete(tr.dataset.id);
});

document.getElementById('species-catalog').addEventListener('click', e => {
  if (e.target === e.currentTarget) closeSpeciesCatalog();
});

document.getElementById('species-edit-popular').addEventListener('input', e => {
  e.target.classList.remove('is-invalid');
  setSpeciesEditError('');
});

// ── Cartão da planta no mapa ──
const HOVER_CARD_DELAY = 400; // ms com o mouse parado
let hoverCardTimer = null;

// { name, rows, none } da planta; null para o que não é planta
function hoverCardData(shape) {
  if (!isPlantShape(shape)) return null;
  const sp = speciesById(shape.speciesId);
  const name = shape.label || (sp && sp.popular) || CATEGORY_LABELS[shape.category] || '';
  const rows = !sp ? [] : [
    ['Popular', sp.popular], ['Científico', sp.scientific], ['Família', sp.family], ['Tipo', sp.kind]
  ].filter(r => r[1]);
  return { name, rows, none: !sp };
}

function hideHoverCard() {
  document.getElementById('hover-card').style.display = 'none';
}

// Planta visível na célula fracionária (fx, fy), ou null. Vale o objeto de cima,
// na mesma ordem do clique de seleção: se ele não é planta, não há cartão.
function plantShapeAt(fx, fy) {
  const alvo = rulerHitTest(fx, fy) || utilityHitTest(fx, fy) || doorHitTest(fx, fy)
    || polygonHitTest(fx, fy) || circleHitTest(fx, fy);
  return isPlantShape(alvo) ? alvo : null;
}

function fillHoverCard(card, data) {
  card.textContent = '';
  const name = document.createElement('span');
  name.className = 'sp-card-name';
  name.textContent = data.name;
  card.append(name, ' ');
  if (data.none) {
    const vazio = document.createElement('span');
    vazio.className = 'muted small';
    vazio.textContent = 'Sem espécie definida';
    card.append(vazio);
    return;
  }
  const dl = document.createElement('dl');
  data.rows.forEach(([rotulo, valor]) => {
    const dt = document.createElement('dt');
    dt.textContent = rotulo;
    const dd = document.createElement('dd');
    if (rotulo === 'Científico') dd.className = 'sci';
    dd.textContent = valor;
    dl.append(dt, ' ', dd, ' ');
  });
  card.append(dl);
}

// Mostra o cartão da planta em (fx, fy) ao lado do ponteiro, dentro do palco; sem planta, esconde
function showHoverCardAt(fx, fy) {
  const card = document.getElementById('hover-card');
  const data = hoverCardData(plantShapeAt(fx, fy));
  if (!data) { hideHoverCard(); return; }
  fillHoverCard(card, data);
  card.style.display = '';
  const wrap = document.getElementById('canvas-wrap');
  const w = cellToWorld(fx, fy);
  const p = worldToScreen(w.x, w.y);
  const gap = 16;
  const W = wrap.clientWidth, H = wrap.clientHeight;
  const cw = card.offsetWidth, ch = card.offsetHeight;
  let x = p.x + gap, y = p.y + gap;
  if (x + cw > W - 8) x = p.x - gap - cw;
  if (y + ch > H - 8) y = p.y - gap - ch;
  card.style.left = clamp(x, 8, Math.max(8, W - cw - 8)) + 'px';
  card.style.top = clamp(y, 8, Math.max(8, H - ch - 8)) + 'px';
}

function stopHoverCard() {
  clearTimeout(hoverCardTimer);
  hoverCardTimer = null;
  hideHoverCard();
}

// Ouvintes próprios no canvas: o cartão não depende do tratamento de mouse do mapa
canvas.addEventListener('mousemove', e => {
  stopHoverCard();
  if (e.buttons !== 0 || (state.tool !== 'select' && state.tool !== 'pan')) return;
  const cp = canvasPos(e);
  hoverCardTimer = setTimeout(() => {
    hoverCardTimer = null;
    const w = screenToWorld(cp.x, cp.y);
    showHoverCardAt(w.x / CELL_PX, w.y / CELL_PX);
  }, HOVER_CARD_DELAY);
});
canvas.addEventListener('mouseleave', stopHoverCard);
canvas.addEventListener('mousedown', stopHoverCard);
canvas.addEventListener('wheel', stopHoverCard, { passive: true });

registerSidebarPart(renderPlantPanel);
registerSidebarPart(renderMultiSpecies);
registerSidebarPart(renderSpeciesSummary);
registerSidebarPart(renderSpeciesCatalog);
registerEscape(speciesCatalogOpen, escapeSpeciesCatalog);
registerEscape(speciesApplyOpen, closeSpeciesApply);

// Clique fora do seletor (e fora do botão que o abriu) fecha
document.addEventListener('mousedown', e => {
  if (!speciesComboOpen()) return;
  const button = speciesCombo && document.getElementById(speciesCombo.buttonId);
  if (document.getElementById('species-pop').contains(e.target)) return;
  if (button && button.contains(e.target)) return;
  closeSpeciesCombo(false);
}, true);

// O seletor fica por cima dos diálogos: registrado por último, o Esc o fecha primeiro
registerEscape(speciesComboOpen, () => closeSpeciesCombo(true));
