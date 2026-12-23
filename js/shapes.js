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
  forgetSelection(id);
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
  forgetSelection(id);
  state.dirty = true;
  scheduleAutosave();
  scheduleRender();
  updateLegend();
}

function deleteSelected() {
  deleteSelection(); // vale para uma ou várias formas
}

function updateSelected(field, value) {
  const sel = findSelected();
  if (!sel) return;
  const patch = { [field]: value };
  const aplica = () => {
    if (sel.type === 'polygon') updatePolygon(sel.shape.id, patch);
    else if (sel.type === 'circle') updateCircle(sel.shape.id, patch);
    else if (sel.type === 'door') updateDoor(sel.shape.id, patch);
    else if (sel.type === 'utility') updateUtility(sel.shape.id, patch);
    else updateRuler(sel.shape.id, patch);
  };
  // Virar Futuro sem projeto: ganha um projeto no mesmo passo de desfazer
  if (field === 'tab' && value === 'futuro' && !projectById(sel.shape.projectId)) {
    historyGroup(null, () => {
      patch.projectId = ensureProjectFor('futuro');
      aplica();
    });
  } else {
    aplica();
  }
  if (field === 'category') updateLegend(); // contagens dos grupos e legenda
}

// Campos extras que acompanham a forma ao duplicar e ao fundir
const SHAPE_EXTRA_FIELDS = ['projectId'];

function copyShapeExtras(shape) {
  const extras = {};
  SHAPE_EXTRA_FIELDS.forEach(k => { if (shape[k] !== undefined) extras[k] = shape[k]; });
  return extras;
}

// Gira a seleção em 90° (dir = 1 para a direita, -1 para a esquerda), em volta
// do centro do conjunto. O giro é exato e o grupo é deslocado de volta para a
// grade, então nada se deforma nem muda de tamanho.
function rotateSelected(dir) {
  const alvos = selectedShapes();
  if (!alvos.length) return;
  const bbs = alvos.map(shapeBBox);
  const cx = (Math.min(...bbs.map(b => b.x0)) + Math.max(...bbs.map(b => b.x1))) / 2;
  const cy = (Math.min(...bbs.map(b => b.y0)) + Math.max(...bbs.map(b => b.y1))) / 2;
  const gira = p => {
    const dx = p.x - cx, dy = p.y - cy;
    return dir > 0 ? { x: cx - dy, y: cy + dx } : { x: cx + dy, y: cy - dx };
  };
  const girados = alvos.map(sel => shapePoints(sel).map(gira));
  const ref = girados[0][0];
  const ax = Math.round(ref.x) - ref.x, ay = Math.round(ref.y) - ref.y;

  historyGroup(null, () => { // um passo de desfazer por giro
    alvos.forEach((sel, i) => {
      const pts = girados[i].map(p => ({ x: p.x + ax, y: p.y + ay }));
      if (sel.type === 'polygon') updatePolygon(sel.shape.id, { vertices: pts });
      else if (sel.type === 'utility') updateUtility(sel.shape.id, { points: pts });
      else if (sel.type === 'circle') updateCircle(sel.shape.id, { center: pts[0] });
      else if (sel.type === 'door') updateDoor(sel.shape.id, { a: pts[0], b: pts[1] });
      else updateRuler(sel.shape.id, { a: pts[0], b: pts[1] });
    });
  });
  renderSidebar();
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
