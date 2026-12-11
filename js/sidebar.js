function renderSidebar() {
  // Com algo selecionado a lateral fica só com a edição (e a legenda)
  const temSelecao = !!state.selectedId;
  ['sb-section-satelite', 'sb-section-grade'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = temSelecao ? 'none' : '';
  });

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
  if (!state.selectedId) { hideAll(); return; }

  if (state.selectedIds.length > 1) { // várias formas: ações em lote
    hideAll();
    empty.style.display = 'none';
    multiForm.style.display = '';
    document.getElementById('sb-multi-count').textContent = selectionSummary();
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
  document.getElementById('sb-tab').value = shape.tab || 'atual';
  document.getElementById('sb-color').value = shape.color || CATEGORY_DEFAULTS[shape.category] || '#4CAF50';
  document.getElementById('sb-description').value = shape.description || '';
  const measBtn = document.getElementById('btn-measures');
  if (measBtn) {
    const on = !!shape.showMeasures;
    measBtn.classList.toggle('active', on);
    measBtn.textContent = on ? '📏 Medidas: ligadas' : '📏 Medidas: desligadas';
  }
  const measHint = document.getElementById('sb-measure-hint');
  if (measHint) measHint.textContent = measureSummary(sel);

  renderWallControls(sel);

  const mergeBtn = document.getElementById('sb-merge-btn');
  const mergeHint = document.getElementById('sb-merge-hint');
  if (mergeBtn) { mergeBtn.textContent = '⊕ Fundir com outra forma'; mergeBtn.onclick = enterMergeMode; }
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
  let html = cats.map(c => {
    const cnt = allShapes.filter(p => p.category === c).length;
    return `<div class="sb-row-inline" style="margin-bottom:5px">
      <div style="width:13px;height:13px;background:${CATEGORY_DEFAULTS[c]};border-radius:2px;flex-shrink:0"></div>
      <span style="font-size:12px">${CATEGORY_LABELS[c]} <span style="color:#8aaa8a">(${cnt})</span></span>
    </div>`;
  }).join('');
  UTILITY_ORDER.forEach(k => {
    const lista = state.utilities.filter(u => u.kind === k);
    if (!lista.length) return;
    const total = lista.reduce((s, u) => s + utilityLengthM(u), 0);
    const info = UTILITY_KINDS[k];
    html += `<div class="sb-row-inline" style="margin-bottom:5px">
      <div style="width:13px;height:0;border-top:3px ${info.dash.length ? 'dashed' : 'solid'} ${info.color};flex-shrink:0"></div>
      <span style="font-size:12px">${info.label} <span style="color:#8aaa8a">(${lista.length} · ${formatMeters(total)})</span></span>
    </div>`;
  });
  if (state.doors.length) {
    html += `<div class="sb-row-inline" style="margin-bottom:5px">
      <div style="width:13px;height:13px;border-left:3px solid ${DOOR_COLOR};border-right:3px solid ${DOOR_COLOR};flex-shrink:0"></div>
      <span style="font-size:12px">Portas <span style="color:#8aaa8a">(${state.doors.length})</span></span>
    </div>`;
  }
  if (state.rulers.length) {
    const total = state.rulers.reduce((s, r) => s + rulerLengthM(r), 0);
    html += `<div class="sb-row-inline" style="margin-bottom:5px">
      <div style="width:13px;height:3px;background:${RULER_COLOR};flex-shrink:0"></div>
      <span style="font-size:12px">Réguas <span style="color:#8aaa8a">(${state.rulers.length} · ${formatMeters(total)})</span></span>
    </div>`;
  }
  el.innerHTML = html || '<div class="sb-empty">Nenhuma forma ainda</div>';
}

function updateGridHint() {
  const cols = parseInt(document.getElementById('grid-cols').value) || DEFAULT_COLS;
  const rows = parseInt(document.getElementById('grid-rows').value) || DEFAULT_ROWS;
  const w = (cols * CELL_M).toFixed(1), h = (rows * CELL_M).toFixed(1), a = Math.round(cols * rows * CELL_M * CELL_M);
  document.getElementById('grid-size-hint').textContent = `${w}m × ${h}m ≈ ${a}m²`;
}

function applyGridSize() {
  pushHistory(null);
  state.gridCols = parseInt(document.getElementById('grid-cols').value) || DEFAULT_COLS;
  state.gridRows = parseInt(document.getElementById('grid-rows').value) || DEFAULT_ROWS;
  updateGridHint();
  scheduleRender();
}
