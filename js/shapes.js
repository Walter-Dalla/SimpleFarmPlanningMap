function newId() {
  return (typeof crypto !== 'undefined' && crypto.randomUUID)
    ? crypto.randomUUID()
    : Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function createPolygon(vertices, overrides) {
  const cat = (overrides && overrides.category) || 'plantio';
  return Object.assign({
    id: newId(),
    vertices: vertices.map(v => ({ x: v.x, y: v.y })),
    label: '', description: '',
    category: cat,
    status: 'existe',
    color: CATEGORY_DEFAULTS[cat],
    tab: 'atual',
    showMeasures: false,
    wall: defaultWall(),
    createdAt: Date.now()
  }, overrides || {});
}

function addPolygon(p) {
  pushHistory(null);
  state.polygons.push(p);
  state.dirty = true;
  scheduleAutosave();
  scheduleRender();
  updateLegend();
}

function updatePolygon(id, patch) {
  const p = state.polygons.find(q => q.id === id);
  if (!p) return;
  pushHistory('edit:' + id);
  Object.assign(p, patch);
  state.dirty = true;
  scheduleAutosave();
  scheduleRender();
}

function deletePolygon(id) {
  const idx = state.polygons.findIndex(p => p.id === id);
  if (idx === -1) return;
  pushHistory(null);
  state.polygons.splice(idx, 1);
  if (state.selectedId === id) { state.selectedId = null; renderSidebar(); }
  state.dirty = true;
  scheduleAutosave();
  scheduleRender();
  updateLegend();
}

function createCircle(center, radius, overrides) {
  const cat = (overrides && overrides.category) || 'plantio';
  return Object.assign({
    id: newId(),
    type: 'circle',
    center: { x: center.x, y: center.y },
    radius: radius,
    label: '', description: '',
    category: cat,
    status: 'existe',
    color: CATEGORY_DEFAULTS[cat],
    tab: 'atual',
    showMeasures: false,
    wall: defaultWall(),
    createdAt: Date.now()
  }, overrides || {});
}

function addCircle(c) {
  pushHistory(null);
  state.circles.push(c);
  state.dirty = true;
  scheduleAutosave();
  scheduleRender();
  updateLegend();
}

function updateCircle(id, patch) {
  const c = state.circles.find(q => q.id === id);
  if (!c) return;
  pushHistory('edit:' + id);
  Object.assign(c, patch);
  state.dirty = true;
  scheduleAutosave();
  scheduleRender();
}

function deleteCircle(id) {
  const idx = state.circles.findIndex(c => c.id === id);
  if (idx === -1) return;
  pushHistory(null);
  state.circles.splice(idx, 1);
  if (state.selectedId === id) { state.selectedId = null; renderSidebar(); }
  state.dirty = true;
  scheduleAutosave();
  scheduleRender();
  updateLegend();
}

function deleteSelected() {
  const sel = findSelected();
  if (!sel) return;
  if (sel.type === 'polygon') deletePolygon(sel.shape.id);
  else if (sel.type === 'circle') deleteCircle(sel.shape.id);
  else if (sel.type === 'door') deleteDoor(sel.shape.id);
  else if (sel.type === 'utility') deleteUtility(sel.shape.id);
  else deleteRuler(sel.shape.id);
}

function updateSelected(field, value) {
  const sel = findSelected();
  if (!sel) return;
  const patch = { [field]: value };
  if (sel.type === 'polygon') updatePolygon(sel.shape.id, patch);
  else if (sel.type === 'circle') updateCircle(sel.shape.id, patch);
  else if (sel.type === 'door') updateDoor(sel.shape.id, patch);
  else if (sel.type === 'utility') updateUtility(sel.shape.id, patch);
  else updateRuler(sel.shape.id, patch);
}

function updateCircleRadius(metersStr) {
  const meters = parseFloat(metersStr);
  if (!isNaN(meters) && meters > 0.05) {
    updateSelected('radius', meters / CELL_M);
    document.getElementById('sb-diameter-hint').textContent = `diâmetro: ${(meters * 2).toFixed(2)}m`;
  }
}

function applyDefaultColor() {
  if (!state.selectedId) return;
  const sel = findSelected();
  if (!sel) return;
  const def = CATEGORY_DEFAULTS[sel.shape.category] || '#4CAF50';
  if (sel.type === 'polygon') updatePolygon(sel.shape.id, { color: def });
  else updateCircle(sel.shape.id, { color: def });
  document.getElementById('sb-color').value = def;
}

// ── MEDIDAS (lado em m / área em m²) ──
// 1 célula = CELL_M (10cm) de lado → CELL_M² de área.
function formatMeters(m) {
  return `${m >= 10 ? m.toFixed(1) : m.toFixed(2)}m`;
}

function formatArea(a) {
  return `${a >= 100 ? Math.round(a) : a.toFixed(1)}m²`;
}

function polygonAreaM2(verts) {
  if (!verts || verts.length < 3) return 0;
  return Math.abs(signedArea2(verts)) / 2 * CELL_M * CELL_M;
}

function polygonPerimeterM(verts) {
  if (!verts || verts.length < 2) return 0;
  let s = 0;
  for (let i = 0; i < verts.length; i++) {
    const a = verts[i], b = verts[(i + 1) % verts.length];
    s += Math.hypot(b.x - a.x, b.y - a.y) * CELL_M;
  }
  return s;
}

function circleAreaM2(radius) {
  return Math.PI * Math.pow(radius * CELL_M, 2);
}

function measureSummary(sel) {
  if (!sel) return '';
  if (sel.type === 'circle') {
    return `${formatArea(circleAreaM2(sel.shape.radius))} · Ø ${formatMeters(sel.shape.radius * 2 * CELL_M)}`;
  }
  const v = sel.shape.vertices;
  return `${formatArea(polygonAreaM2(v))} · perímetro ${formatMeters(polygonPerimeterM(v))}`;
}

function toggleMeasures() {
  const sel = findSelected();
  if (!sel) return;
  updateSelected('showMeasures', !sel.shape.showMeasures);
  renderSidebar();
}
