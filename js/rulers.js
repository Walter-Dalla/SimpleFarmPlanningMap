// ── RÉGUAS ──
// Linha de medição em camada própria ("Réguas"), com nome e comprimento em metros.
const RULER_COLOR = '#c2410c';

function createRuler(a, b, overrides) {
  return Object.assign({
    id: newId(),
    type: 'ruler',
    a: { x: a.x, y: a.y },
    b: { x: b.x, y: b.y },
    label: '', description: '',
    color: RULER_COLOR,
    createdAt: Date.now()
  }, overrides || {});
}

function addRuler(r) {
  pushHistory(null);
  state.rulers.push(r);
  // A régua nasce visível mesmo que a camada esteja escondida
  if (!state.activeLayers.reguas) toggleLayer('reguas');
  state.dirty = true;
  scheduleAutosave();
  scheduleRender();
  updateLegend();
}

function updateRuler(id, patch) {
  const r = state.rulers.find(q => q.id === id);
  if (!r) return;
  pushHistory('edit:' + id);
  Object.assign(r, patch);
  state.dirty = true;
  scheduleAutosave();
  scheduleRender();
}

function deleteRuler(id) {
  const idx = state.rulers.findIndex(r => r.id === id);
  if (idx === -1) return;
  pushHistory(null);
  state.rulers.splice(idx, 1);
  if (state.selectedId === id) { state.selectedId = null; renderSidebar(); }
  state.dirty = true;
  scheduleAutosave();
  scheduleRender();
  updateLegend();
}

function rulerLengthM(r) {
  return Math.hypot(r.b.x - r.a.x, r.b.y - r.a.y) * CELL_M;
}

function rulerHitTest(cx, cy) {
  if (!state.activeLayers.reguas) return null;
  const tol = cellTolerance(7);
  for (let i = state.rulers.length - 1; i >= 0; i--) {
    const r = state.rulers[i];
    if (distPointToSegment(cx, cy, r.a.x, r.a.y, r.b.x, r.b.y) <= tol) return r;
  }
  return null;
}

function rulerEndpointHit(r, cx, cy) {
  const tol = cellTolerance(9);
  if (Math.hypot(cx - r.a.x, cy - r.a.y) <= tol) return 'a';
  if (Math.hypot(cx - r.b.x, cy - r.b.y) <= tol) return 'b';
  return null;
}
