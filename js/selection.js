// ── SELEÇÃO (simples e múltipla) ──
// state.selectedIds guarda tudo que está selecionado; state.selectedId é o
// principal (o que a barra lateral edita quando há só um).
function isSelected(id) {
  return state.selectedIds.indexOf(id) !== -1;
}

function selecaoUnica() {
  return state.selectedIds.length === 1;
}

function selectOnly(id) {
  state.selectedIds = id ? [id] : [];
  state.selectedId = id || null;
}

function toggleSelection(id) {
  const i = state.selectedIds.indexOf(id);
  if (i === -1) {
    state.selectedIds.push(id);
    state.selectedId = id;
  } else {
    state.selectedIds.splice(i, 1);
    if (state.selectedId === id) state.selectedId = state.selectedIds[state.selectedIds.length - 1] || null;
  }
}

function clearSelection() {
  state.selectedIds = [];
  state.selectedId = null;
}

// Tira uma forma apagada da seleção, promovendo outra a principal
function forgetSelection(id) {
  const i = state.selectedIds.indexOf(id);
  if (i !== -1) state.selectedIds.splice(i, 1);
  if (state.selectedId === id) {
    state.selectedId = state.selectedIds[state.selectedIds.length - 1] || null;
    renderSidebar();
  }
}

function selectedShapes() {
  return state.selectedIds.map(findShapeById).filter(Boolean);
}

// Pontos que definem a posição de cada tipo — base para mover, girar e enquadrar
function shapePoints(sel) {
  const s = sel.shape;
  if (sel.type === 'polygon') return s.vertices;
  if (sel.type === 'utility') return s.points;
  if (sel.type === 'circle') return [s.center];
  return [s.a, s.b]; // régua e porta
}

function setShapePoints(sel, pts) {
  const s = sel.shape;
  if (sel.type === 'polygon') s.vertices = pts;
  else if (sel.type === 'utility') s.points = pts;
  else if (sel.type === 'circle') s.center = pts[0];
  else { s.a = pts[0]; s.b = pts[1]; }
}

function shapeBBox(sel) {
  const pts = shapePoints(sel);
  const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
  const raio = sel.type === 'circle' ? sel.shape.radius : 0;
  return {
    x0: Math.min(...xs) - raio, y0: Math.min(...ys) - raio,
    x1: Math.max(...xs) + raio, y1: Math.max(...ys) + raio
  };
}

function shapeIsVisible(sel) {
  if (sel.type === 'polygon') return getVisiblePolygons().indexOf(sel.shape) !== -1;
  if (sel.type === 'circle') return getVisibleCircles().indexOf(sel.shape) !== -1;
  if (sel.type === 'ruler') return !!state.activeLayers.reguas && !objectHiddenByProject(sel.shape);
  if (sel.type === 'door') return doorIsVisible(sel.shape);
  return utilityIsVisible(sel.shape);
}

function todasAsFormas() {
  return [
    ...state.polygons.map(s => ({ type: 'polygon', shape: s })),
    ...state.circles.map(s => ({ type: 'circle', shape: s })),
    ...state.utilities.map(s => ({ type: 'utility', shape: s })),
    ...state.doors.map(s => ({ type: 'door', shape: s })),
    ...state.rulers.map(s => ({ type: 'ruler', shape: s }))
  ];
}

// Laço de seleção: pega tudo que é visível e encosta no retângulo
function selectInRect(x0, y0, x1, y1, adicionando) {
  const r = { x0: Math.min(x0, x1), y0: Math.min(y0, y1), x1: Math.max(x0, x1), y1: Math.max(y0, y1) };
  if (!adicionando) clearSelection();
  todasAsFormas().forEach(sel => {
    if (!shapeIsVisible(sel)) return;
    const b = shapeBBox(sel);
    if (b.x1 < r.x0 || b.x0 > r.x1 || b.y1 < r.y0 || b.y0 > r.y1) return;
    if (!isSelected(sel.shape.id)) {
      state.selectedIds.push(sel.shape.id);
      state.selectedId = sel.shape.id;
    }
  });
}

// ── Ações em lote ──
function selectionSnapshot() {
  return selectedShapes().map(sel => ({ sel, pts: shapePoints(sel).map(p => ({ x: p.x, y: p.y })) }));
}

function applyGroupDelta(snap, dx, dy) {
  snap.forEach(({ sel, pts }) => setShapePoints(sel, pts.map(p => ({ x: p.x + dx, y: p.y + dy }))));
}

function applyLayerToSelection(tab) {
  const alvos = selectedShapes().filter(s => s.type === 'polygon' || s.type === 'circle' || s.type === 'door' || s.type === 'utility');
  if (!alvos.length) return;
  historyGroup(null, () => alvos.forEach(sel => {
    const patch = { tab };
    // Virar Futuro sem projeto: ganha um; virar Atual mantém o projeto
    if (tab === 'futuro' && !projectById(sel.shape.projectId)) patch.projectId = ensureProjectFor('futuro');
    if (sel.type === 'polygon') updatePolygon(sel.shape.id, patch);
    else if (sel.type === 'circle') updateCircle(sel.shape.id, patch);
    else if (sel.type === 'utility') updateUtility(sel.shape.id, patch);
    else updateDoor(sel.shape.id, patch);
  }));
  renderSidebar();
}

// Troca a categoria de formas e círculos. A cor só acompanha se ainda era a
// cor padrão da categoria anterior — cores escolhidas à mão são preservadas.
function applyCategoryToSelection(cat) {
  if (!CATEGORY_DEFAULTS[cat]) return;
  const alvos = selectedShapes().filter(s => s.type === 'polygon' || s.type === 'circle');
  if (!alvos.length) return;
  historyGroup(null, () => alvos.forEach(sel => {
    const patch = { category: cat };
    if (sel.shape.color === CATEGORY_DEFAULTS[sel.shape.category]) patch.color = CATEGORY_DEFAULTS[cat];
    if (sel.type === 'polygon') updatePolygon(sel.shape.id, patch);
    else updateCircle(sel.shape.id, patch);
  }));
  renderSidebar();
  updateLegend();
}

function deleteSelection() {
  const alvos = selectedShapes();
  if (!alvos.length) return;
  historyGroup(null, () => alvos.forEach(sel => {
    if (sel.type === 'polygon') deletePolygon(sel.shape.id);
    else if (sel.type === 'circle') deleteCircle(sel.shape.id);
    else if (sel.type === 'door') deleteDoor(sel.shape.id);
    else if (sel.type === 'utility') deleteUtility(sel.shape.id);
    else deleteRuler(sel.shape.id);
  }));
  clearSelection();
  renderSidebar();
  updateLegend();
  scheduleRender();
}

function selectionSummary() {
  const contas = {};
  const nomes = { polygon: 'forma', circle: 'círculo', door: 'porta', ruler: 'régua', utility: 'instalação' };
  const plural = { polygon: 'formas', circle: 'círculos', door: 'portas', ruler: 'réguas', utility: 'instalações' };
  selectedShapes().forEach(s => { contas[s.type] = (contas[s.type] || 0) + 1; });
  return Object.keys(contas).map(k => `${contas[k]} ${contas[k] > 1 ? plural[k] : nomes[k]}`).join(', ');
}
