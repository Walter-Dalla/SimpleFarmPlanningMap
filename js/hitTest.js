function pointInPolygon(px, py, verts) {
  let inside = false;
  const n = verts.length;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = verts[i].x, yi = verts[i].y, xj = verts[j].x, yj = verts[j].y;
    if (((yi > py) !== (yj > py)) && px < ((xj - xi) * (py - yi) / (yj - yi) + xi)) inside = !inside;
  }
  return inside;
}

// Tolerância de clique convertida de pixels de tela para células
function cellTolerance(px) {
  return Math.max(0.6, px * dpr / (state.zoom * CELL_PX));
}

function distPointToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const l2 = dx * dx + dy * dy;
  if (l2 === 0) return Math.hypot(px - ax, py - ay);
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / l2, 0, 1);
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

// Distância até a borda da forma — é o que torna clicável uma forma achatada
// (lado de 0cm, ou seja, área zero), onde o teste de "ponto dentro" nunca acerta.
function distToPolygonEdges(px, py, verts) {
  if (!verts || !verts.length) return Infinity;
  if (verts.length === 1) return Math.hypot(px - verts[0].x, py - verts[0].y);
  let best = Infinity;
  for (let i = 0; i < verts.length; i++) {
    const a = verts[i], b = verts[(i + 1) % verts.length];
    best = Math.min(best, distPointToSegment(px, py, a.x, a.y, b.x, b.y));
  }
  return best;
}

function polygonHitTest(cx, cy) {
  const vis = getVisiblePolygons();
  for (let i = vis.length - 1; i >= 0; i--) {
    const p = vis[i];
    if (p.vertices.length >= 3 && pointInPolygon(cx, cy, p.vertices)) return p;
  }
  // Nenhuma área preenchida sob o cursor: aceita o clique na borda
  const tol = cellTolerance(6);
  for (let i = vis.length - 1; i >= 0; i--) {
    if (distToPolygonEdges(cx, cy, vis[i].vertices) <= tol) return vis[i];
  }
  return null;
}

function circleHitTest(cx, cy) {
  const L = state.activeLayers;
  const vis = state.circles.filter(c => {
    if (L.atual && c.tab === 'atual') return true;
    if (L.futuro && c.tab === 'futuro') return true;
    if (L.construcao && c.category === 'construcao') return true;
    if (L.arvores && (c.category === 'arvore' || c.category === 'arvore_frutifera')) return true;
    return false;
  });
  for (let i = vis.length - 1; i >= 0; i--) {
    const c = vis[i];
    if (Math.hypot(cx - c.center.x, cy - c.center.y) <= c.radius + cellTolerance(6)) return c;
  }
  return null;
}

function findShapeById(id) {
  if (!id) return null;
  const poly = state.polygons.find(p => p.id === id);
  if (poly) return { type: 'polygon', shape: poly };
  const circ = state.circles.find(c => c.id === id);
  if (circ) return { type: 'circle', shape: circ };
  const rul = state.rulers.find(r => r.id === id);
  if (rul) return { type: 'ruler', shape: rul };
  const porta = state.doors.find(d => d.id === id);
  if (porta) return { type: 'door', shape: porta };
  const inst = state.utilities.find(u => u.id === id);
  if (inst) return { type: 'utility', shape: inst };
  return null;
}

function findSelected() { return findShapeById(state.selectedId); }
