// ── PORTAS ──
// Símbolo de duas linhas serifadas ("II"): cada batente é uma haste com
// serifas nas pontas, e o vão entre elas é a largura da porta.
const DOOR_COLOR = '#1f2937';
const DOOR_DEFAULT_M = 1;
const DOOR_MAX_M = 10; // maior vão digitado no painel; arrastar a ponta não tem limite

function createDoor(a, b, overrides) {
  return Object.assign({
    id: newId(),
    type: 'door',
    a: { x: a.x, y: a.y },
    b: { x: b.x, y: b.y },
    description: '',
    tab: 'atual',
    hinge: 'a',   // ponta onde fica a dobradiça
    swing: 1,     // lado para onde a folha abre
    color: DOOR_COLOR,
    createdAt: Date.now()
  }, overrides || {});
}

// Pontas de uma porta de 1m centrada na célula, na orientação atual da
// ferramenta (0°, 90°, 180° ou 270° — sempre em valores exatos na grade)
function doorEndpointsAt(cell) {
  const meio = (DOOR_DEFAULT_M / CELL_M) / 2;
  const passos = ((Math.round((state.doorAngle || 0) / 90) % 4) + 4) % 4;
  const [ux, uy] = [[1, 0], [0, 1], [-1, 0], [0, -1]][passos];
  return {
    a: { x: cell.x - ux * meio, y: cell.y - uy * meio },
    b: { x: cell.x + ux * meio, y: cell.y + uy * meio }
  };
}

function doorAtCell(cell) {
  const e = doorEndpointsAt(cell);
  return createDoor(e.a, e.b);
}

// Geometria da abertura: dobradiça, folha aberta a 90° e o arco entre as duas
function doorSwingGeometry(d) {
  const len = Math.hypot(d.b.x - d.a.x, d.b.y - d.a.y);
  if (len < 1e-6) return null;
  const dobradica = d.hinge === 'b' ? d.b : d.a;
  const outra = d.hinge === 'b' ? d.a : d.b;
  const ux = (outra.x - dobradica.x) / len, uy = (outra.y - dobradica.y) / len;
  const lado = d.swing === -1 ? -1 : 1;
  const nx = -uy * lado, ny = ux * lado;
  return {
    dobradica, raio: len, lado,
    aberta: { x: dobradica.x + nx * len, y: dobradica.y + ny * len },
    anguloFechada: Math.atan2(uy, ux),
    anguloAberta: Math.atan2(ny, nx)
  };
}

function toggleDoorHinge() {
  const sel = findSelected();
  if (!sel || sel.type !== 'door') return;
  historyGroup(null, () => updateDoor(sel.shape.id, { hinge: sel.shape.hinge === 'b' ? 'a' : 'b' }));
  renderSidebar();
}

function toggleDoorSwing() {
  const sel = findSelected();
  if (!sel || sel.type !== 'door') return;
  historyGroup(null, () => updateDoor(sel.shape.id, { swing: sel.shape.swing === -1 ? 1 : -1 }));
  renderSidebar();
}

// Gira a porta que ainda vai ser colocada
function rotateDoorTool(dir) {
  state.doorAngle = ((state.doorAngle + dir * 90) % 360 + 360) % 360;
  scheduleRender();
}

function addDoor(d) {
  pushHistory(null);
  state.doors.push(d);
  // A porta nasce visível mesmo que o grupo esteja escondido
  if (!state.activeLayers.portas) toggleLayer('portas');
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
  forgetSelection(id);
  state.dirty = true;
  scheduleAutosave();
  scheduleRender();
  updateLegend();
}

// A porta segue o grupo Portas e a sua própria camada (Atual ou Futuro); o olho do projeto vale por cima
function doorIsVisible(d) {
  if (!state.activeLayers.portas) return false;
  if (objectHiddenByProject(d)) return false;
  return (d.tab || 'atual') === 'futuro' ? !!state.activeLayers.futuro : !!state.activeLayers.atual;
}

function getVisibleDoors() {
  return state.doors.filter(doorIsVisible);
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
  setDoorGeometry(sel.shape.id, Math.min(m, DOOR_MAX_M), doorAngleDeg(sel.shape));
}

function updateDoorAngle(grausStr) {
  const g = parseFloat(grausStr);
  const sel = findSelected();
  if (!sel || sel.type !== 'door' || isNaN(g)) return;
  setDoorGeometry(sel.shape.id, doorWidthM(sel.shape), g);
}

function doorHitTest(cx, cy) {
  const tol = cellTolerance(7);
  const vis = getVisibleDoors();
  for (let i = vis.length - 1; i >= 0; i--) {
    const d = vis[i];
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
  markPills('sb-door-tab', d.tab || 'atual');
  const w = document.getElementById('sb-door-width');
  const a = document.getElementById('sb-door-angle');
  if (w) w.value = doorWidthM(d).toFixed(2);
  if (a) a.value = Math.round(doorAngleDeg(d));
}
