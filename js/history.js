// ── HISTÓRICO (Ctrl+Z / Ctrl+Y) ──
// Guarda fotografias do documento inteiro: simples e imune a como cada
// ferramenta altera o estado (arrastes mexem nos vértices direto).
const HISTORY_LIMIT = 50;
const editHistory = { undo: [], redo: [], lastTag: null, lastAt: 0, paused: false };

function snapshotDoc() {
  // Seções com undo entram na fotografia (registerDocSection, em persistence.js)
  const sections = {};
  docSections.forEach(s => {
    if (!s.undo) return;
    sections[s.key] = s.snapshot ? s.snapshot() : (s.save ? s.save() : undefined);
  });
  return JSON.stringify({
    polygons: state.polygons,
    circles: state.circles,
    rulers: state.rulers,
    doors: state.doors,
    utilities: state.utilities,
    gridCols: state.gridCols,
    gridRows: state.gridRows,
    sections
  });
}

// tag = null força um passo novo; tags iguais em sequência (digitar um nome)
// viram um passo só.
function pushHistory(tag) {
  if (editHistory.paused) return;
  const now = Date.now();
  if (tag && tag === editHistory.lastTag && now - editHistory.lastAt < 800) {
    editHistory.lastAt = now;
    return;
  }
  editHistory.undo.push(snapshotDoc());
  if (editHistory.undo.length > HISTORY_LIMIT) editHistory.undo.shift();
  editHistory.redo.length = 0;
  editHistory.lastTag = tag || null;
  editHistory.lastAt = now;
}

// Operações compostas (fundir = apagar + apagar + criar) contam como um passo
function historyGroup(tag, fn) {
  pushHistory(tag);
  editHistory.paused = true;
  try { fn(); } finally { editHistory.paused = false; }
}

function applySnapshot(snap) {
  const d = JSON.parse(snap);
  state.polygons = d.polygons;
  state.circles = d.circles;
  state.rulers = d.rulers;
  state.doors = d.doors || [];
  state.utilities = d.utilities || [];
  state.gridCols = d.gridCols;
  state.gridRows = d.gridRows;
  const sections = d.sections || {};
  docSections.forEach(s => {
    if (!s.undo) return;
    if (s.restore) s.restore(sections[s.key]);
    else if (s.load) s.load(sections[s.key], d);
  });
  document.getElementById('grid-cols').value = state.gridCols;
  document.getElementById('grid-rows').value = state.gridRows;
  updateGridHint();
  state.selectedIds = state.selectedIds.filter(id => findShapeById(id));
  if (state.selectedId && !findShapeById(state.selectedId)) {
    state.selectedId = state.selectedIds[state.selectedIds.length - 1] || null;
  }
  state.mergeMode = false;
  state.dirty = true;
  scheduleAutosave();
  scheduleRender();
  updateLegend();
  renderSidebar();
}

function undoEdit() {
  if (!editHistory.undo.length) return;
  editHistory.redo.push(snapshotDoc());
  applySnapshot(editHistory.undo.pop());
  editHistory.lastTag = null;
}

function redoEdit() {
  if (!editHistory.redo.length) return;
  editHistory.undo.push(snapshotDoc());
  applySnapshot(editHistory.redo.pop());
  editHistory.lastTag = null;
}

function resetHistory() {
  editHistory.undo.length = 0;
  editHistory.redo.length = 0;
  editHistory.lastTag = null;
}

// ── DUPLICAR (Ctrl+C) ──
function duplicateSelected() {
  const alvos = selectedShapes();
  if (!alvos.length) return;
  if (alvos.length > 1) { // duplica o conjunto inteiro num passo só
    const copias = [];
    historyGroup(null, () => alvos.forEach(sel => { duplicateShape(sel); copias.push(state.selectedId); }));
    state.selectedIds = copias.filter(Boolean);
    state.selectedId = state.selectedIds[state.selectedIds.length - 1] || null;
    renderSidebar();
    return;
  }
  duplicateShape(alvos[0]);
}

function duplicateShape(sel) {
  const s = sel.shape;
  const off = Math.round(0.5 / CELL_M); // 50cm, para a cópia não ficar escondida embaixo
  let copia;
  if (sel.type === 'polygon') {
    copia = createPolygon(s.vertices.map(v => ({ x: v.x + off, y: v.y + off })), {
      label: s.label, description: s.description, category: s.category,
      color: s.color, tab: s.tab, showMeasures: !!s.showMeasures,
      wall: cloneWall(shapeWall(s)),
      ...copyShapeExtras(s)
    });
    addPolygon(copia);
  } else if (sel.type === 'circle') {
    copia = createCircle({ x: s.center.x + off, y: s.center.y + off }, s.radius, {
      label: s.label, description: s.description, category: s.category,
      color: s.color, tab: s.tab, showMeasures: !!s.showMeasures,
      wall: cloneWall(shapeWall(s)),
      ...copyShapeExtras(s)
    });
    addCircle(copia);
  } else if (sel.type === 'utility') {
    copia = createUtility(s.points.map(p => ({ x: p.x + off, y: p.y + off })), {
      kind: s.kind, label: s.label, gauge: s.gauge, description: s.description, color: s.color, tab: s.tab,
      ...copyShapeExtras(s)
    });
    addUtility(copia);
  } else if (sel.type === 'door') {
    copia = createDoor(
      { x: s.a.x + off, y: s.a.y + off },
      { x: s.b.x + off, y: s.b.y + off },
      { description: s.description, color: s.color, tab: s.tab, hinge: s.hinge, swing: s.swing, ...copyShapeExtras(s) }
    );
    addDoor(copia);
  } else {
    copia = createRuler(
      { x: s.a.x + off, y: s.a.y + off },
      { x: s.b.x + off, y: s.b.y + off },
      { label: s.label, description: s.description, color: s.color, ...copyShapeExtras(s) }
    );
    addRuler(copia);
  }
  selectOnly(copia.id);
  renderSidebar();
}
