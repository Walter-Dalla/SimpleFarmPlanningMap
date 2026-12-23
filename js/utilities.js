// ── INSTALAÇÕES (cabos e tubulação) ──
// Traçados de vários trechos para água, energia e ar comprimido.
const UTILITY_KINDS = {
  agua:    { label: 'Água',    color: '#0284c7', dash: [] },
  energia: { label: 'Energia', color: '#ca8a04', dash: [7, 4] },
  ar:      { label: 'Ar',      color: '#0d9488', dash: [10, 4, 2, 4] }
};
const UTILITY_ORDER = ['agua', 'energia', 'ar'];

function utilityKindInfo(kind) {
  return UTILITY_KINDS[kind] || UTILITY_KINDS.agua;
}

function createUtility(points, overrides) {
  const kind = (overrides && overrides.kind) || 'agua';
  return Object.assign({
    id: newId(),
    type: 'utility',
    kind: kind,
    points: points.map(p => ({ x: p.x, y: p.y })),
    label: '', gauge: '', description: '',
    tab: 'atual',
    color: utilityKindInfo(kind).color,
    createdAt: Date.now()
  }, overrides || {});
}

function addUtility(u) {
  pushHistory(null);
  state.utilities.push(u);
  if (!state.activeLayers.instalacoes) toggleLayer('instalacoes');
  state.dirty = true;
  scheduleAutosave();
  scheduleRender();
  updateLegend();
}

function updateUtility(id, patch) {
  const u = state.utilities.find(q => q.id === id);
  if (!u) return;
  pushHistory('edit:' + id);
  Object.assign(u, patch);
  state.dirty = true;
  scheduleAutosave();
  scheduleRender();
  updateLegend();
}

function deleteUtility(id) {
  const idx = state.utilities.findIndex(u => u.id === id);
  if (idx === -1) return;
  pushHistory(null);
  state.utilities.splice(idx, 1);
  forgetSelection(id);
  state.dirty = true;
  scheduleAutosave();
  scheduleRender();
  updateLegend();
}

function utilityLengthM(u) {
  let s = 0;
  for (let i = 1; i < u.points.length; i++) {
    s += Math.hypot(u.points[i].x - u.points[i - 1].x, u.points[i].y - u.points[i - 1].y) * CELL_M;
  }
  return s;
}

// A instalação segue o grupo Instalações e a sua própria camada (Atual ou Futuro); o olho do projeto vale por cima
function utilityIsVisible(u) {
  if (!state.activeLayers.instalacoes) return false;
  if (objectHiddenByProject(u)) return false;
  return (u.tab || 'atual') === 'futuro' ? !!state.activeLayers.futuro : !!state.activeLayers.atual;
}

function getVisibleUtilities() {
  return state.utilities.filter(utilityIsVisible);
}

function utilityHitTest(cx, cy) {
  const vis = getVisibleUtilities();
  const tol = cellTolerance(7);
  for (let i = vis.length - 1; i >= 0; i--) {
    const u = vis[i];
    for (let j = 1; j < u.points.length; j++) {
      const a = u.points[j - 1], b = u.points[j];
      if (distPointToSegment(cx, cy, a.x, a.y, b.x, b.y) <= tol) return u;
    }
  }
  return null;
}

function utilityVertexHit(u, cx, cy) {
  const tol = cellTolerance(9);
  for (let i = 0; i < u.points.length; i++) {
    if (Math.hypot(cx - u.points[i].x, cy - u.points[i].y) <= tol) return i;
  }
  return null;
}

// Tipo escolhido na barra de ferramentas para os próximos traçados
function setUtilityToolKind(kind) {
  state.utilityKind = UTILITY_KINDS[kind] ? kind : 'agua';
  scheduleRender();
}

// Trocar o tipo leva junto a cor padrão, a menos que o usuário tenha escolhido uma
function setUtilityKind(kind) {
  const sel = findSelected();
  if (!sel || sel.type !== 'utility' || !UTILITY_KINDS[kind]) return;
  const patch = { kind };
  if (sel.shape.color === utilityKindInfo(sel.shape.kind).color) patch.color = utilityKindInfo(kind).color;
  updateUtility(sel.shape.id, patch);
  renderSidebar();
}

function utilitySummary(u) {
  return `${utilityKindInfo(u.kind).label} · ${formatMeters(utilityLengthM(u))}`;
}
