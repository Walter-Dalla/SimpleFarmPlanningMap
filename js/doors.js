// ── PORTAS ──
// Símbolo de duas linhas serifadas ("II"): cada batente é uma haste com
// serifas nas pontas, e o vão entre elas é a largura da porta.
const DOOR_COLOR = '#1f2937';
const DOOR_DEFAULT_M = 1;

function createDoor(a, b, overrides) {
  return Object.assign({
    id: newId(),
    type: 'door',
    a: { x: a.x, y: a.y },
    b: { x: b.x, y: b.y },
    description: '',
    color: DOOR_COLOR,
    createdAt: Date.now()
  }, overrides || {});
}

// Porta de 1m deitada, centrada no ponto clicado
function doorAtCell(cell) {
  const meio = (DOOR_DEFAULT_M / CELL_M) / 2;
  return createDoor({ x: cell.x - meio, y: cell.y }, { x: cell.x + meio, y: cell.y });
}

function addDoor(d) {
  pushHistory(null);
  state.doors.push(d);
  state.dirty = true;
  scheduleAutosave();
  scheduleRender();
  updateLegend();
}

function updateDoor(id, patch) {
  const d = state.doors.find(q => q.id === id);
  if (!d) return;
  pushHistory('edit:' + id);
  Object.assign(d, patch);
  state.dirty = true;
  scheduleAutosave();
  scheduleRender();
}

function deleteDoor(id) {
  const idx = state.doors.findIndex(d => d.id === id);
  if (idx === -1) return;
  pushHistory(null);
  state.doors.splice(idx, 1);
  if (state.selectedId === id) { state.selectedId = null; renderSidebar(); }
  state.dirty = true;
  scheduleAutosave();
  scheduleRender();
  updateLegend();
}

function doorWidthM(d) {
  return Math.hypot(d.b.x - d.a.x, d.b.y - d.a.y) * CELL_M;
}

function doorAngleDeg(d) {
  return Math.atan2(d.b.y - d.a.y, d.b.x - d.a.x) * 180 / Math.PI;
}

function doorCenter(d) {
  return { x: (d.a.x + d.b.x) / 2, y: (d.a.y + d.b.y) / 2 };
}

// Reconstrói as pontas a partir do centro, mantendo o que não mudou
function setDoorGeometry(id, larguraM, anguloGraus) {
  const d = state.doors.find(q => q.id === id);
  if (!d) return;
  const c = doorCenter(d);
  const meio = Math.max(0.1, larguraM / CELL_M) / 2;
  const rad = anguloGraus * Math.PI / 180;
  updateDoor(id, {
    a: { x: c.x - Math.cos(rad) * meio, y: c.y - Math.sin(rad) * meio },
    b: { x: c.x + Math.cos(rad) * meio, y: c.y + Math.sin(rad) * meio }
  });
}

function updateDoorWidth(metrosStr) {
  const m = parseFloat(metrosStr);
  const sel = findSelected();
  if (!sel || sel.type !== 'door' || isNaN(m) || m < 0.1) return;
  setDoorGeometry(sel.shape.id, m, doorAngleDeg(sel.shape));
}

function updateDoorAngle(grausStr) {
  const g = parseFloat(grausStr);
  const sel = findSelected();
  if (!sel || sel.type !== 'door' || isNaN(g)) return;
  setDoorGeometry(sel.shape.id, doorWidthM(sel.shape), g);
}

function doorHitTest(cx, cy) {
  const tol = cellTolerance(7);
  for (let i = state.doors.length - 1; i >= 0; i--) {
    const d = state.doors[i];
    if (distPointToSegment(cx, cy, d.a.x, d.a.y, d.b.x, d.b.y) <= tol) return d;
  }
  return null;
}

function doorEndpointHit(d, cx, cy) {
  const tol = cellTolerance(9);
  if (Math.hypot(cx - d.a.x, cy - d.a.y) <= tol) return 'a';
  if (Math.hypot(cx - d.b.x, cy - d.b.y) <= tol) return 'b';
  return null;
}

function syncDoorFields(d) {
  const w = document.getElementById('sb-door-width');
  const a = document.getElementById('sb-door-angle');
  if (w) w.value = doorWidthM(d).toFixed(2);
  if (a) a.value = Math.round(doorAngleDeg(d));
}
