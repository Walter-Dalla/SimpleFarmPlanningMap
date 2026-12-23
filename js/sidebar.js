// Marca a pílula do grupo cujo data-value é value e desmarca as outras (null desmarca todas)
function markPills(groupId, value) {
  document.querySelectorAll('#' + groupId + ' .pill').forEach(b => {
    const on = value != null && b.dataset.value === value;
    b.classList.toggle('is-on', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
}

// Partes extras do painel lateral: cada uma roda depois dos formulários, a cada renderSidebar
const sidebarParts = [];

function registerSidebarPart(fn) {
  sidebarParts.push(fn);
}

function renderSidebar() {
  renderSidebarForms();
  sidebarParts.forEach(fn => fn());
}

function renderSidebarForms() {
  const form = document.getElementById('sb-form');
  const rulerForm = document.getElementById('sb-ruler-form');
  const doorForm = document.getElementById('sb-door-form');
  const utilForm = document.getElementById('sb-utility-form');
  const multiForm = document.getElementById('sb-multi-form');
  const empty = document.getElementById('sb-empty');
  const hideAll = () => {
    form.style.display = 'none'; rulerForm.style.display = 'none';
    doorForm.style.display = 'none'; utilForm.style.display = 'none';
    multiForm.style.display = 'none'; empty.style.display = '';
  };
  const title = document.getElementById('sb-title');
  title.textContent = 'Elemento selecionado';
  if (!state.selectedId) { hideAll(); return; }

  if (state.selectedIds.length > 1) { // várias formas: ações em lote
    hideAll();
    empty.style.display = 'none';
    multiForm.style.display = '';
    title.textContent = selectionSummary() + ' selecionadas';
    // a camada só aparece marcada quando todos os elementos com camada estão nela
    const comCamada = selectedShapes().filter(s => s.type === 'polygon' || s.type === 'circle' || s.type === 'door' || s.type === 'utility');
    const camadas = [...new Set(comCamada.map(s => s.shape.tab || 'atual'))];
    markPills('sb-multi-tab', camadas.length === 1 ? camadas[0] : null);
    return;
  }

  const sel = findSelected();
  if (!sel) { hideAll(); return; }
  multiForm.style.display = 'none';
  const shape = sel.shape;

  if (sel.type === 'utility') {
    form.style.display = 'none'; rulerForm.style.display = 'none';
    doorForm.style.display = 'none'; empty.style.display = 'none';
    utilForm.style.display = '';
    document.getElementById('sb-utility-kind').value = shape.kind || 'agua';
    document.getElementById('sb-utility-label').value = shape.label || '';
    document.getElementById('sb-utility-gauge').value = shape.gauge || '';
    document.getElementById('sb-utility-color').value = shape.color || utilityKindInfo(shape.kind).color;
    document.getElementById('sb-utility-description').value = shape.description || '';
    document.getElementById('sb-utility-length').textContent = `Comprimento: ${formatMeters(utilityLengthM(shape))}`;
    markPills('sb-utility-tab', shape.tab || 'atual');
    return;
  }

  utilForm.style.display = 'none';

  if (sel.type === 'door') {
    form.style.display = 'none'; rulerForm.style.display = 'none';
    empty.style.display = 'none'; doorForm.style.display = '';
    document.getElementById('sb-door-color').value = shape.color || DOOR_COLOR;
    document.getElementById('sb-door-description').value = shape.description || '';
    syncDoorFields(shape);
    return;
  }

  doorForm.style.display = 'none';

  if (sel.type === 'ruler') {
    form.style.display = 'none'; empty.style.display = 'none'; rulerForm.style.display = '';
    document.getElementById('sb-ruler-label').value = shape.label || '';
    document.getElementById('sb-ruler-color').value = shape.color || RULER_COLOR;
    document.getElementById('sb-ruler-description').value = shape.description || '';
    document.getElementById('sb-ruler-length').textContent = `Comprimento: ${formatMeters(rulerLengthM(shape))}`;
    return;
  }

  rulerForm.style.display = 'none';
  form.style.display = ''; empty.style.display = 'none';
  document.getElementById('sb-label').value = shape.label || '';
  document.getElementById('sb-category').value = shape.category || 'plantio';
  markPills('sb-tab', shape.tab || 'atual');
  document.getElementById('sb-color').value = shape.color || CATEGORY_DEFAULTS[shape.category] || '#4CAF50';
  document.getElementById('sb-description').value = shape.description || '';
  const measBtn = document.getElementById('btn-measures');
  if (measBtn) {
    const on = !!shape.showMeasures;
    measBtn.classList.toggle('is-on', on);
    measBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
  }
  const measHint = document.getElementById('sb-measure-hint');
  if (measHint) measHint.textContent = measureSummary(sel);

  renderWallControls(sel);

  const mergeBtn = document.getElementById('sb-merge-btn');
  const mergeHint = document.getElementById('sb-merge-hint');
  if (mergeBtn) {
    mergeBtn.textContent = state.mergeMode ? 'Cancelar fusão' : 'Fundir';
    mergeBtn.onclick = state.mergeMode ? cancelMergeMode : enterMergeMode;
  }
  if (mergeHint) mergeHint.style.display = state.mergeMode ? '' : 'none';

  const radiusRow = document.getElementById('sb-circle-radius-row');
  if (radiusRow) {
    radiusRow.style.display = sel.type === 'circle' ? '' : 'none';
    if (sel.type === 'circle') {
      const meters = (shape.radius * CELL_M).toFixed(2);
      document.getElementById('sb-radius').value = meters;
      document.getElementById('sb-diameter-hint').textContent = `diâmetro: ${(shape.radius * 2 * CELL_M).toFixed(2)}m`;
    }
  }
}

function updateLegend() {
  const allShapes = [...state.polygons, ...state.circles];
  const cats = [...new Set(allShapes.map(p => p.category))];
  const el = document.getElementById('legend-list');
  // Uma linha por item; a cor da amostra é dado, por isso fica inline
  const linha = (amostra, nome, qtd) => `<div class="cat"><span class="cat-swatch" style="${amostra}"></span><span class="cat-name">${nome}</span><span class="muted small">${qtd}</span></div>`;
  let html = cats.map(c => {
    const cnt = allShapes.filter(p => p.category === c).length;
    return linha(`background:${CATEGORY_DEFAULTS[c]}`, CATEGORY_LABELS[c], `(${cnt})`);
  }).join('');
  UTILITY_ORDER.forEach(k => {
    const lista = state.utilities.filter(u => u.kind === k);
    if (!lista.length) return;
    const total = lista.reduce((s, u) => s + utilityLengthM(u), 0);
    const info = UTILITY_KINDS[k];
    html += linha(`height:0;border-radius:0;border-top:3px ${info.dash.length ? 'dashed' : 'solid'} ${info.color}`, info.label, `(${lista.length} · ${formatMeters(total)})`);
  });
  if (state.doors.length) {
    html += linha(`border-radius:0;border-left:3px solid ${DOOR_COLOR};border-right:3px solid ${DOOR_COLOR}`, 'Portas', `(${state.doors.length})`);
  }
  if (state.rulers.length) {
    const total = state.rulers.reduce((s, r) => s + rulerLengthM(r), 0);
    html += linha(`height:3px;background:${RULER_COLOR}`, 'Réguas', `(${state.rulers.length} · ${formatMeters(total)})`);
  }
  el.innerHTML = html || '<span class="muted small">Nenhuma forma ainda</span>';

  // Contagens de Mostrar no mapa
  const porCategoria = (...cs) => allShapes.filter(p => cs.includes(p.category)).length;
  document.getElementById('count-construcao').textContent = porCategoria('construcao');
  document.getElementById('count-arvores').textContent = porCategoria('arvore', 'arvore_frutifera');
  document.getElementById('count-reguas').textContent = state.rulers.length;
  document.getElementById('count-instalacoes').textContent = state.utilities.length;
  document.getElementById('count-portas').textContent = state.doors.length;
}

// Colunas ou linhas dentro dos limites da grade; o que não é número vira fallback
function gridSizeValue(raw, fallback) {
  const n = parseInt(raw, 10);
  return Number.isFinite(n) ? clamp(n, GRID_MIN, GRID_MAX) : fallback;
}

// O tamanho que os campos dariam ao aplicar
function gridSizeFromFields() {
  return {
    cols: gridSizeValue(document.getElementById('grid-cols').value, state.gridCols),
    rows: gridSizeValue(document.getElementById('grid-rows').value, state.gridRows)
  };
}

function updateGridHint() {
  const { cols, rows } = gridSizeFromFields();
  const w = (cols * CELL_M).toFixed(1), h = (rows * CELL_M).toFixed(1), a = Math.round(cols * rows * CELL_M * CELL_M);
  document.getElementById('grid-size-hint').textContent = `${w}m × ${h}m ≈ ${a}m²`;
}

function applyGridSize() {
  const { cols, rows } = gridSizeFromFields();
  document.getElementById('grid-cols').value = cols;
  document.getElementById('grid-rows').value = rows;
  if (cols === state.gridCols && rows === state.gridRows) { updateGridHint(); return; }
  pushHistory(null);
  state.gridCols = cols;
  state.gridRows = rows;
  state.dirty = true;
  scheduleAutosave();
  updateGridHint();
  updateCoordDisplay(); // o rodapé mostra o tamanho do terreno
  scheduleRender();
}
