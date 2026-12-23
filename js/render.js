function render() {
  rafPending = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.translate(state.panX, state.panY);
  ctx.scale(state.zoom, state.zoom);

  drawBackground();
  drawSatellite();
  drawGridLines();
  drawBorderLabels();
  drawPolygons();
  drawCircles();
  drawUtilities();
  drawDoors();
  drawRulers();
  drawProjectTags();
  drawPhotoMarkers();
  drawDrawingPreview();
  drawMarquee();

  ctx.restore();
  drawScaleIndicator();
  updateCoordDisplay();
}

function satelliteShown() {
  return !!(state.satellite.visible && state.satellite.image && state.satellite.opacity > 0);
}

function drawSatellite() {
  if (!satelliteShown()) return;
  ctx.globalAlpha = state.satellite.opacity;
  ctx.drawImage(state.satellite.image, 0, 0, state.gridCols * CELL_PX, state.gridRows * CELL_PX);
  ctx.globalAlpha = 1;
}

function drawBackground() {
  ctx.fillStyle = '#d4edda';
  ctx.fillRect(0, 0, state.gridCols * CELL_PX, state.gridRows * CELL_PX);
}

function drawGridLines() {
  const gW = state.gridCols * CELL_PX, gH = state.gridRows * CELL_PX;
  const screenCell = CELL_PX * state.zoom; // pixels por célula de 10cm
  let step = 1;                            // 10cm
  if (screenCell < 1) step = 50;           // 5m
  else if (screenCell < 2) step = 10;      // 1m
  else if (screenCell < 4) step = 5;       // 50cm

  const wrap = document.getElementById('canvas-wrap');
  const cx0 = clamp(Math.floor(-state.panX / state.zoom / CELL_PX) - 1, 0, state.gridCols);
  const cy0 = clamp(Math.floor(-state.panY / state.zoom / CELL_PX) - 1, 0, state.gridRows);
  const cx1 = clamp(Math.ceil((wrap.clientWidth * dpr - state.panX) / state.zoom / CELL_PX) + 1, 0, state.gridCols);
  const cy1 = clamp(Math.ceil((wrap.clientHeight * dpr - state.panY) / state.zoom / CELL_PX) + 1, 0, state.gridRows);

  // Minor grid
  ctx.beginPath();
  ctx.strokeStyle = '#b7d9c2';
  ctx.lineWidth = 0.5 / state.zoom;
  for (let x = Math.floor(cx0 / step) * step; x <= cx1; x += step) {
    ctx.moveTo(x * CELL_PX, cy0 * CELL_PX);
    ctx.lineTo(x * CELL_PX, cy1 * CELL_PX);
  }
  for (let y = Math.floor(cy0 / step) * step; y <= cy1; y += step) {
    ctx.moveTo(cx0 * CELL_PX, y * CELL_PX);
    ctx.lineTo(cx1 * CELL_PX, y * CELL_PX);
  }
  ctx.stroke();

  // Linhas reforçadas: a cada 1m e a cada 10m
  const majorLines = (cells, color, width) => {
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = width / state.zoom;
    for (let x = Math.floor(cx0 / cells) * cells; x <= cx1; x += cells) {
      ctx.moveTo(x * CELL_PX, cy0 * CELL_PX);
      ctx.lineTo(x * CELL_PX, cy1 * CELL_PX);
    }
    for (let y = Math.floor(cy0 / cells) * cells; y <= cy1; y += cells) {
      ctx.moveTo(cx0 * CELL_PX, y * CELL_PX);
      ctx.lineTo(cx1 * CELL_PX, y * CELL_PX);
    }
    ctx.stroke();
  };
  if (screenCell * CELLS_PER_M >= 8) majorLines(CELLS_PER_M, '#9ec9b0', 1);
  majorLines(CELLS_PER_M * 10, '#7fb894', 1.4);

  // Border
  ctx.strokeStyle = '#3a7a4a';
  ctx.lineWidth = 2 / state.zoom;
  ctx.setLineDash([]);
  ctx.strokeRect(0, 0, gW, gH);
}

// Metros com vírgula decimal e sem ",0" (40, 40,5)
function metersLabel(v) {
  return String(Math.round(v * 10) / 10).replace('.', ',');
}

function drawBorderLabels() {
  if (pixelsPerMeter() < 5) return;
  const largura = metersLabel(state.gridCols * CELL_M), altura = metersLabel(state.gridRows * CELL_M);
  const gW = state.gridCols * CELL_PX, gH = state.gridRows * CELL_PX;
  const fs = clamp(10 / state.zoom, 5, 18);
  ctx.save();
  ctx.font = `${fs}px system-ui`;
  ctx.fillStyle = '#2a5a2a';

  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText(`Rua Adolfo Germano Rogge — frente (${largura}m)`, gW / 2, -4 / state.zoom);

  ctx.textBaseline = 'top';
  ctx.fillText(`Vizinho Campo de Futebol — fundo (${largura}m)`, gW / 2, gH + 4 / state.zoom);

  ctx.save();
  ctx.translate(-10 / state.zoom, gH / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText(`Rua Nalim Sobrinho (${altura}m)`, 0, 0);
  ctx.restore();

  ctx.save();
  ctx.translate(gW + 10 / state.zoom, gH / 2);
  ctx.rotate(Math.PI / 2);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText(`Vizinho Chiquinho (${altura}m)`, 0, 0);
  ctx.restore();

  ctx.restore();
}

// Uma forma aparece quando a sua camada (Atual/Futuro) está ligada E o seu grupo
// (Construção, Árvores) também; categorias sem grupo dependem só da camada.
// O olho do projeto (ou do mapa base) desligado esconde a forma de qualquer jeito.
function layerVisible(s) {
  if (objectHiddenByProject(s)) return false;
  const L = state.activeLayers;
  if (!((s.tab || 'atual') === 'futuro' ? L.futuro : L.atual)) return false;
  const grupo = categoryGroupKey(s.category);
  return !grupo || L[grupo];
}

// Grupo de "Mostrar no mapa" de uma categoria; null se ela não tem (Plantio)
function categoryGroupKey(cat) {
  if (cat === 'construcao') return 'construcao';
  return cat === 'arvore' || cat === 'arvore_frutifera' ? 'arvores' : null;
}

function getVisiblePolygons() {
  return state.polygons.filter(layerVisible);
}

function drawPolygons() {
  const vis = getVisiblePolygons();
  vis.filter(p => !isSelected(p.id)).forEach(p => drawPolygon(p, false));
  vis.filter(p => isSelected(p.id)).forEach(p => drawPolygon(p, true));
}

function drawPolygon(poly, isSelected) {
  if (poly.vertices.length < 2) return;
  const isFuturo = poly.tab === 'futuro';
  const color = poly.color || CATEGORY_DEFAULTS[poly.category] || '#4a8a5a';

  ctx.beginPath();
  const f = cellToWorld(poly.vertices[0].x, poly.vertices[0].y);
  ctx.moveTo(f.x, f.y);
  for (let i = 1; i < poly.vertices.length; i++) {
    const p = cellToWorld(poly.vertices[i].x, poly.vertices[i].y);
    ctx.lineTo(p.x, p.y);
  }
  ctx.closePath();

  ctx.globalAlpha = isFuturo ? 0.28 : 0.52;
  ctx.fillStyle = color;
  ctx.fill();
  ctx.globalAlpha = 1;

  // Traço cheio no que existe hoje, tracejado no que é da camada Futuro
  ctx.lineWidth = (isSelected ? 2.5 : 1.5) / state.zoom;
  ctx.strokeStyle = isSelected ? '#FFD700' : color;
  ctx.setLineDash(isFuturo ? [8 / state.zoom, 4 / state.zoom] : []);
  ctx.stroke();
  ctx.setLineDash([]);

  // Selection glow ring
  if (isSelected) {
    ctx.lineWidth = 4 / state.zoom;
    ctx.strokeStyle = 'rgba(255,215,0,0.35)';
    ctx.stroke();
  }

  drawPolygonWalls(poly);

  // Label (only if zoom large enough)
  if (poly.label && pixelsPerMeter() >= 13) {
    const cx = poly.vertices.reduce((s, v) => s + v.x, 0) / poly.vertices.length * CELL_PX;
    const cy = poly.vertices.reduce((s, v) => s + v.y, 0) / poly.vertices.length * CELL_PX;
    const fs = clamp(10 / state.zoom, 4, 16);
    ctx.font = `bold ${fs}px system-ui`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const tw = ctx.measureText(poly.label).width;
    const pad = 3 / state.zoom;
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillRect(cx - tw / 2 - pad, cy - fs / 2 - pad * 0.5, tw + pad * 2, fs + pad);
    ctx.fillStyle = '#1a3a1a';
    ctx.fillText(poly.label, cx, cy);
  }

  if (poly.showMeasures) drawPolygonMeasures(poly);

  if (isSelected && selecaoUnica() && poly.wall && poly.wall.enabled) drawSideNumbers(poly);

  if (isSelected && selecaoUnica()) {
    const HANDLE_R = 5 / state.zoom;
    poly.vertices.forEach((v, i) => {
      const w = cellToWorld(v.x, v.y);
      ctx.beginPath();
      ctx.arc(w.x, w.y, HANDLE_R, 0, Math.PI * 2);
      const isDragging = state.vertexDrag.active && state.vertexDrag.vertexIndex === i;
      ctx.fillStyle = isDragging ? '#FF4500' : '#FFD700';
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5 / state.zoom;
      ctx.fill();
      ctx.stroke();
    });
  }
}

function getVisibleCircles() {
  return state.circles.filter(layerVisible);
}

function drawCircles() {
  const vis = getVisibleCircles();
  vis.filter(c => !isSelected(c.id)).forEach(c => drawCircle(c, false));
  vis.filter(c => isSelected(c.id)).forEach(c => drawCircle(c, true));
}

function drawCircle(circle, isSelected) {
  const cw = cellToWorld(circle.center.x, circle.center.y);
  const r = circle.radius * CELL_PX;
  if (r < 0.5) return;
  const isFuturo = circle.tab === 'futuro';
  const color = circle.color || CATEGORY_DEFAULTS[circle.category] || '#4a8a5a';

  ctx.beginPath();
  ctx.arc(cw.x, cw.y, r, 0, Math.PI * 2);
  ctx.globalAlpha = isFuturo ? 0.28 : 0.52;
  ctx.fillStyle = color;
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.lineWidth = (isSelected ? 2.5 : 1.5) / state.zoom;
  ctx.strokeStyle = isSelected ? '#FFD700' : color;
  ctx.setLineDash(isFuturo ? [8 / state.zoom, 4 / state.zoom] : []);
  ctx.beginPath();
  ctx.arc(cw.x, cw.y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  if (isSelected) {
    ctx.beginPath();
    ctx.arc(cw.x, cw.y, r, 0, Math.PI * 2);
    ctx.lineWidth = 4 / state.zoom;
    ctx.strokeStyle = 'rgba(255,215,0,0.35)';
    ctx.stroke();

    const HANDLE_R = 5 / state.zoom;
    if (selecaoUnica()) [[1,0],[-1,0],[0,1],[0,-1]].forEach(([dx, dy]) => {
      ctx.beginPath();
      ctx.arc(cw.x + dx * r, cw.y + dy * r, HANDLE_R, 0, Math.PI * 2);
      ctx.fillStyle = state.radiusDrag.active && state.radiusDrag.circleId === circle.id ? '#FF4500' : '#FFD700';
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5 / state.zoom;
      ctx.fill();
      ctx.stroke();
    });
  }

  drawCircleWall(circle);

  if (circle.label && pixelsPerMeter() >= 13) {
    const fs = clamp(10 / state.zoom, 4, 16);
    ctx.font = `bold ${fs}px system-ui`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const tw = ctx.measureText(circle.label).width;
    const pad = 3 / state.zoom;
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillRect(cw.x - tw / 2 - pad, cw.y - fs / 2 - pad * 0.5, tw + pad * 2, fs + pad);
    ctx.fillStyle = '#1a3a1a';
    ctx.fillText(circle.label, cw.x, cw.y);
  }

  if (circle.showMeasures) drawCircleMeasures(circle);
}

// ── MEDIDAS SOBRE A FORMA ──
// Comprimento de cada lado (m) ao longo da aresta + área total (m²) no centro.
function drawPolygonMeasures(poly) {
  if (poly.vertices.length < 2 || pixelsPerMeter() < 10) return;
  const n = poly.vertices.length;
  const fs = clamp(9 / state.zoom, 4, 14);
  const cx = poly.vertices.reduce((s, v) => s + v.x, 0) / n * CELL_PX;
  const cy = poly.vertices.reduce((s, v) => s + v.y, 0) / n * CELL_PX;

  ctx.save();
  ctx.font = `${fs}px system-ui`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let i = 0; i < n; i++) {
    const a = poly.vertices[i], b = poly.vertices[(i + 1) % n];
    const lenM = Math.hypot(b.x - a.x, b.y - a.y) * CELL_M;
    if (lenM < 0.05) continue;
    const A = cellToWorld(a.x, a.y), B = cellToWorld(b.x, b.y);
    const txt = formatMeters(lenM);
    // Skip labels that would not fit along their own edge
    if (ctx.measureText(txt).width > Math.hypot(B.x - A.x, B.y - A.y) * 0.95) continue;

    let ang = Math.atan2(B.y - A.y, B.x - A.x);
    if (ang > Math.PI / 2 || ang < -Math.PI / 2) ang += Math.PI; // keep text upright
    // Perpendicular offset, pushed away from the centroid (outside the shape)
    const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2;
    const len = Math.hypot(B.x - A.x, B.y - A.y) || 1;
    let nx = -(B.y - A.y) / len, ny = (B.x - A.x) / len;
    if ((mx - cx) * nx + (my - cy) * ny < 0) { nx = -nx; ny = -ny; }
    const off = fs * 0.8;
    drawMeasureText(txt, mx + nx * off, my + ny * off, fs, ang);
  }

  const hasLabel = poly.label && pixelsPerMeter() >= 13;
  drawMeasureText(formatArea(polygonAreaM2(poly.vertices)), cx, hasLabel ? cy + fs * 1.6 : cy, fs, 0);
  ctx.restore();
}

function drawCircleMeasures(circle) {
  if (pixelsPerMeter() < 10) return;
  const cw = cellToWorld(circle.center.x, circle.center.y);
  const fs = clamp(9 / state.zoom, 4, 14);
  ctx.save();
  ctx.font = `${fs}px system-ui`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const hasLabel = circle.label && pixelsPerMeter() >= 13;
  const base = hasLabel ? cw.y + fs * 1.6 : cw.y - fs * 0.7;
  drawMeasureText(`Ø ${formatMeters(circle.radius * 2 * CELL_M)}`, cw.x, base, fs, 0);
  drawMeasureText(formatArea(circleAreaM2(circle.radius)), cw.x, base + fs * 1.4, fs, 0);
  ctx.restore();
}

function drawMeasureText(txt, x, y, fs, angle, textColor) {
  ctx.save();
  ctx.translate(x, y);
  if (angle) ctx.rotate(angle);
  const tw = ctx.measureText(txt).width;
  const pad = 2.5 / state.zoom;
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(-tw / 2 - pad, -fs / 2 - pad * 0.5, tw + pad * 2, fs + pad);
  ctx.fillStyle = textColor || '#1a3a1a';
  ctx.fillText(txt, 0, 0);
  ctx.restore();
}

// ── PAREDES ──
// Um quadrilátero por lado, deslocado para dentro. Em cantos de 90° os
// quadriláteros se sobrepõem e formam o canto certo.
function drawPolygonWalls(poly) {
  const w = poly.wall;
  if (!w || !w.enabled || !(w.thickness > 0) || poly.vertices.length < 2) return;
  const modes = wallSidesFor(poly);
  const n = poly.vertices.length;
  ctx.save();
  ctx.globalAlpha = 1;
  ctx.fillStyle = wallColor(poly);
  for (let i = 0; i < n; i++) {
    const mode = modes[i];
    if (mode === 'none') continue;
    const t = w.thickness * (mode === 'half' ? 0.5 : 1);
    if (!(t > 0)) continue;
    const a = poly.vertices[i], b = poly.vertices[(i + 1) % n];
    const dx = b.x - a.x, dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    if (len < 1e-6) continue;
    // normal para dentro da forma
    let nx = -dy / len, ny = dx / len;
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    if (!pointInPolygon(mx + nx * 0.01, my + ny * 0.01, poly.vertices)) { nx = -nx; ny = -ny; }
    const A = cellToWorld(a.x, a.y), B = cellToWorld(b.x, b.y);
    const ox = nx * t * CELL_PX, oy = ny * t * CELL_PX;
    ctx.beginPath();
    ctx.moveTo(A.x, A.y);
    ctx.lineTo(B.x, B.y);
    ctx.lineTo(B.x + ox, B.y + oy);
    ctx.lineTo(A.x + ox, A.y + oy);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawCircleWall(circle) {
  const w = circle.wall;
  if (!w || !w.enabled || !(w.thickness > 0)) return;
  const r = circle.radius * CELL_PX;
  const t = Math.min(w.thickness * CELL_PX, r);
  if (r <= 0 || t <= 0) return;
  const cw = cellToWorld(circle.center.x, circle.center.y);
  ctx.save();
  ctx.globalAlpha = 1;
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(cw.x, cw.y, r - t / 2, 0, Math.PI * 2);
  ctx.lineWidth = t;
  ctx.strokeStyle = wallColor(circle);
  ctx.stroke();
  ctx.restore();
}

// Numera os lados da forma selecionada para casar com a lista da barra lateral
function drawSideNumbers(poly) {
  if (pixelsPerMeter() < 10) return;
  const n = poly.vertices.length;
  const cx = poly.vertices.reduce((s, v) => s + v.x, 0) / n;
  const cy = poly.vertices.reduce((s, v) => s + v.y, 0) / n;
  const fs = clamp(9 / state.zoom, 4, 14);
  ctx.save();
  ctx.font = `bold ${fs}px system-ui`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < n; i++) {
    const a = poly.vertices[i], b = poly.vertices[(i + 1) % n];
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    const ux = cx - mx, uy = cy - my;
    const ul = Math.hypot(ux, uy) || 1;
    const p = cellToWorld(mx + (ux / ul) * 2.5, my + (uy / ul) * 2.5);
    drawMeasureText(String(i + 1), p.x, p.y, fs, 0, '#b45309');
  }
  ctx.restore();
}

// Opacidade das portas e instalações da camada Futuro
const FUTURE_OBJECT_ALPHA = 0.7;

// Contorno claro das portas enquanto a foto de satélite aparece; a largura extra é em pixels de tela
const DOOR_HALO_COLOR = 'rgba(255,255,255,0.9)';
const DOOR_HALO_PX = 3;

// ── INSTALAÇÕES ──
function drawUtilities() {
  const vis = getVisibleUtilities();
  vis.filter(u => !isSelected(u.id)).forEach(u => drawUtility(u, false));
  vis.filter(u => isSelected(u.id)).forEach(u => drawUtility(u, true));
}

// Copia a polilinha deslocada para um dos lados; nos cantos usa a bissetriz
// para a borda acompanhar a curva sem se estreitar.
function offsetPolyline(pts, d) {
  const n = pts.length;
  const normais = [];
  for (let i = 1; i < n; i++) {
    const dx = pts[i].x - pts[i - 1].x, dy = pts[i].y - pts[i - 1].y;
    const l = Math.hypot(dx, dy) || 1;
    normais.push({ x: -dy / l, y: dx / l });
  }
  if (!normais.length) return pts.map(p => ({ x: p.x, y: p.y }));
  return pts.map((p, i) => {
    let nx, ny, escala = 1;
    if (i === 0) { nx = normais[0].x; ny = normais[0].y; }
    else if (i === n - 1) { nx = normais[n - 2].x; ny = normais[n - 2].y; }
    else {
      const a = normais[i - 1], b = normais[i];
      nx = a.x + b.x; ny = a.y + b.y;
      const l = Math.hypot(nx, ny);
      if (l < 1e-6) { nx = b.x; ny = b.y; }
      else {
        nx /= l; ny /= l;
        const cos = Math.sqrt(Math.max(0.16, (1 + (a.x * b.x + a.y * b.y)) / 2));
        escala = Math.min(2.5, 1 / cos);
      }
    }
    return { x: p.x + nx * d * escala, y: p.y + ny * d * escala };
  });
}

function drawUtility(util, isSelected) {
  const pts = util.points;
  if (!pts || pts.length < 2) return;
  const info = utilityKindInfo(util.kind);
  const color = util.color || info.color;
  const w = pts.map(p => cellToWorld(p.x, p.y));

  ctx.save();
  if (util.tab === 'futuro') ctx.globalAlpha = FUTURE_OBJECT_ALPHA;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Seleção: borda dos dois lados do conduíte, deixando o traço (cor e tipo) à mostra
  if (isSelected) {
    const afast = 3.2 / state.zoom;
    ctx.setLineDash([]);
    ctx.strokeStyle = '#2a7a3a';
    ctx.lineWidth = 1.2 / state.zoom;
    [afast, -afast].forEach(off => {
      const lado = offsetPolyline(w, off);
      ctx.beginPath();
      ctx.moveTo(lado[0].x, lado[0].y);
      for (let i = 1; i < lado.length; i++) ctx.lineTo(lado[i].x, lado[i].y);
      ctx.stroke();
    });
  }

  ctx.beginPath();
  ctx.moveTo(w[0].x, w[0].y);
  for (let i = 1; i < w.length; i++) ctx.lineTo(w[i].x, w[i].y);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.2 / state.zoom;
  ctx.setLineDash(info.dash.map(v => v / state.zoom));
  ctx.stroke();
  ctx.setLineDash([]);

  // pontas do traçado
  [w[0], w[w.length - 1]].forEach(p => {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.6 / state.zoom, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  });

  if (isSelected && selecaoUnica()) {
    const HANDLE_R = 4.5 / state.zoom;
    w.forEach((p, i) => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, HANDLE_R, 0, Math.PI * 2);
      const arrastando = state.utilDrag.active && state.utilDrag.id === util.id && state.utilDrag.vertexIndex === i;
      ctx.fillStyle = arrastando ? '#FF4500' : '#FFD700';
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5 / state.zoom;
      ctx.fill();
      ctx.stroke();
    });
  }

  // nome/bitola sobre o trecho mais longo, opaco também em Futuro
  ctx.globalAlpha = 1;
  const texto = [util.label, util.gauge].filter(Boolean).join(' · ');
  if (texto && pixelsPerMeter() >= 7) {
    let melhor = 0, melhorLen = -1;
    for (let i = 1; i < w.length; i++) {
      const l = Math.hypot(w[i].x - w[i - 1].x, w[i].y - w[i - 1].y);
      if (l > melhorLen) { melhorLen = l; melhor = i; }
    }
    const A = w[melhor - 1], B = w[melhor];
    const fs = clamp(9 / state.zoom, 4, 14);
    ctx.font = `${fs}px system-ui`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (ctx.measureText(texto).width <= melhorLen * 1.1) {
      let ang = Math.atan2(B.y - A.y, B.x - A.x);
      if (ang > Math.PI / 2 || ang < -Math.PI / 2) ang += Math.PI;
      const upx = Math.sin(ang), upy = -Math.cos(ang);
      drawMeasureText(texto, (A.x + B.x) / 2 + upx * fs, (A.y + B.y) / 2 + upy * fs, fs, ang, color);
    }
  }
  ctx.restore();
}

// ── PORTAS ──
// Duas linhas serifadas ("II"): uma haste em cada batente, com serifas nas
// pontas; o vão entre as hastes é a largura da porta.
function drawDoors() {
  const vis = getVisibleDoors();
  vis.filter(d => !isSelected(d.id)).forEach(d => drawDoor(d, false));
  vis.filter(d => isSelected(d.id)).forEach(d => drawDoor(d, true));
}

function drawDoor(door, isSelected) {
  const A = cellToWorld(door.a.x, door.a.y), B = cellToWorld(door.b.x, door.b.y);
  const len = Math.hypot(B.x - A.x, B.y - A.y);
  if (len < 0.5) return;
  const ux = (B.x - A.x) / len, uy = (B.y - A.y) / len;
  const nx = -uy, ny = ux;
  const jamb = clamp(len * 0.3, 1.5 * CELL_PX, 5 * CELL_PX); // haste de 15cm a 50cm
  const serif = jamb * 0.5;

  // relativo ao alfa de quem chama: a prévia da ferramenta Porta já chega translúcida
  const base = ctx.globalAlpha * (door.tab === 'futuro' ? FUTURE_OBJECT_ALPHA : 1);
  ctx.save();
  ctx.globalAlpha = base;
  ctx.setLineDash([]);
  ctx.lineCap = 'butt';

  if (isSelected) { // marca o vão da porta selecionada
    ctx.beginPath();
    ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y);
    ctx.strokeStyle = 'rgba(255,215,0,0.6)';
    ctx.lineWidth = 3 / state.zoom;
    ctx.stroke();
  }

  const sw = doorSwingGeometry({ a: door.a, b: door.b, hinge: door.hinge, swing: door.swing });
  const strokeDoor = (color, extra) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = (isSelected ? 2.4 : 1.8) / state.zoom + extra;
    ctx.beginPath();
    [A, B].forEach(P => {
      const x0 = P.x + nx * jamb / 2, y0 = P.y + ny * jamb / 2;
      const x1 = P.x - nx * jamb / 2, y1 = P.y - ny * jamb / 2;
      ctx.moveTo(x0, y0); ctx.lineTo(x1, y1);
      ctx.moveTo(x0 - ux * serif / 2, y0 - uy * serif / 2);
      ctx.lineTo(x0 + ux * serif / 2, y0 + uy * serif / 2);
      ctx.moveTo(x1 - ux * serif / 2, y1 - uy * serif / 2);
      ctx.lineTo(x1 + ux * serif / 2, y1 + uy * serif / 2);
    });
    ctx.stroke();

    // Arco de abertura: folha a 90° e o quarto de círculo do vão
    if (!sw) return;
    const H = cellToWorld(sw.dobradica.x, sw.dobradica.y);
    const F = cellToWorld(sw.aberta.x, sw.aberta.y);
    const raio = sw.raio * CELL_PX;
    ctx.globalAlpha = 0.6 * base;
    ctx.lineWidth = 1.2 / state.zoom + extra;
    ctx.beginPath();
    ctx.arc(H.x, H.y, raio, sw.anguloFechada, sw.anguloAberta, sw.lado < 0);
    ctx.stroke();
    ctx.beginPath();          // a folha da porta
    ctx.moveTo(H.x, H.y);
    ctx.lineTo(F.x, F.y);
    ctx.stroke();
    ctx.globalAlpha = base;
  };
  if (satelliteShown()) strokeDoor(DOOR_HALO_COLOR, DOOR_HALO_PX / state.zoom);
  strokeDoor(door.color || DOOR_COLOR, 0);

  if (isSelected && selecaoUnica()) {
    const HANDLE_R = 5 / state.zoom;
    [A, B].forEach(P => {
      ctx.beginPath();
      ctx.arc(P.x, P.y, HANDLE_R, 0, Math.PI * 2);
      ctx.fillStyle = '#FFD700';
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5 / state.zoom;
      ctx.fill();
      ctx.stroke();
    });
  }
  ctx.restore();
}

// ── RÉGUAS ──
function drawRulers() {
  if (!state.activeLayers.reguas) return;
  const vis = state.rulers.filter(r => !objectHiddenByProject(r));
  vis.filter(r => !isSelected(r.id)).forEach(r => drawRuler(r, false));
  vis.filter(r => isSelected(r.id)).forEach(r => drawRuler(r, true));
}

function drawRuler(r, isSelected) {
  const A = cellToWorld(r.a.x, r.a.y), B = cellToWorld(r.b.x, r.b.y);
  const len = Math.hypot(B.x - A.x, B.y - A.y);
  if (len < 0.5) return;
  const color = r.color || RULER_COLOR;
  const ux = (B.x - A.x) / len, uy = (B.y - A.y) / len;   // direção
  const nx = -uy, ny = ux;                                 // normal

  ctx.save();
  ctx.setLineDash([]);
  ctx.strokeStyle = color;
  ctx.lineWidth = (isSelected ? 2.5 : 1.8) / state.zoom;

  // Linha + travessões nas pontas
  const cap = 5 / state.zoom;
  ctx.beginPath();
  ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y);
  ctx.moveTo(A.x + nx * cap, A.y + ny * cap); ctx.lineTo(A.x - nx * cap, A.y - ny * cap);
  ctx.moveTo(B.x + nx * cap, B.y + ny * cap); ctx.lineTo(B.x - nx * cap, B.y - ny * cap);
  ctx.stroke();

  // Marcas de 1 metro, quando há espaço na tela
  const meterPx = pixelsPerMeter();
  if (meterPx >= 9) {
    const stepW = CELL_PX * CELLS_PER_M;
    const tick = 3.5 / state.zoom;
    ctx.lineWidth = 1 / state.zoom;
    ctx.beginPath();
    for (let d = stepW; d < len - 0.01; d += stepW) {
      const px = A.x + ux * d, py = A.y + uy * d;
      ctx.moveTo(px, py); ctx.lineTo(px + nx * tick, py + ny * tick);
    }
    ctx.stroke();
  }

  if (isSelected && selecaoUnica()) {
    const HANDLE_R = 5 / state.zoom;
    [A, B].forEach(p => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, HANDLE_R, 0, Math.PI * 2);
      ctx.fillStyle = '#FFD700';
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5 / state.zoom;
      ctx.fill();
      ctx.stroke();
    });
  }

  // Nome + distância sobre a linha
  if (pixelsPerMeter() >= 7) {
    const fs = clamp(9 / state.zoom, 4, 14);
    ctx.font = `${fs}px system-ui`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const dist = formatMeters(rulerLengthM(r));
    const txt = r.label ? `${r.label}: ${dist}` : dist;
    let ang = Math.atan2(B.y - A.y, B.x - A.x);
    if (ang > Math.PI / 2 || ang < -Math.PI / 2) ang += Math.PI; // texto sempre legível
    const upx = Math.sin(ang), upy = -Math.cos(ang);
    const off = fs;
    drawMeasureText(txt, (A.x + B.x) / 2 + upx * off, (A.y + B.y) / 2 + upy * off, fs, ang, color);
  }
  ctx.restore();
}

// ── ETIQUETAS DE PROJETO ──
// Pílula com o nome do projeto acima do canto de cima à esquerda da primeira
// forma dele; tamanho constante na tela. Verde no projeto ativo, ocre nos outros.
function drawProjectTags() {
  const alvos = projectTagTargets();
  if (!alvos.length) return;
  const fs = 10 / state.zoom, h = 15 / state.zoom, pad = 6 / state.zoom, gap = 2 / state.zoom;
  ctx.save();
  ctx.setLineDash([]);
  ctx.font = `bold ${fs}px system-ui`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 1 / state.zoom;
  alvos.forEach(({ shape, name, alt }) => {
    const type = Array.isArray(shape.vertices) ? 'polygon' : 'circle';
    const b = shapeBBox({ type, shape });
    const p = cellToWorld(b.x0, b.y0);
    const w = ctx.measureText(name).width + pad * 2;
    const x = p.x, y = p.y - gap - h;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, h / 2);
    else ctx.rect(x, y, w, h);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.strokeStyle = alt ? '#8A5A00' : '#1F6B3A';
    ctx.stroke();
    ctx.fillStyle = alt ? '#6A4400' : '#1F6B3A';
    ctx.fillText(name, x + pad, y + h / 2);
  });
  ctx.restore();
}

// ── MARCADORES DE FOTO ──
// Círculo de tamanho constante na tela, acima de tudo do mapa; o nome, quando
// há, numa pílula ao lado (como as etiquetas de projeto).
function drawPhotoMarkers() {
  ctx.save();
  if (state.activeLayers.fotos) state.photos.forEach(m => drawPhotoMarker(m, photoMarkerLook(m)));
  // ferramenta Foto: a prévia do marcador segue o ponteiro
  if (state.tool === 'photo') {
    ctx.globalAlpha = 0.55;
    drawPhotoMarker({ x: state.drawing.mouseCell.x, y: state.drawing.mouseCell.y, label: '' }, 'normal');
  }
  ctx.restore();
}

function drawPhotoMarker(m, look) {
  const k = dpr / state.zoom; // pixels de tela → mundo
  const p = cellToWorld(m.x, m.y);
  const r = (look === 'hover' ? PHOTO_MARKER_PX + 2 : PHOTO_MARKER_PX) * k;
  ctx.save();
  ctx.setLineDash([]);
  if (look === 'dragging') ctx.globalAlpha = 0.5;
  if (look === 'open') { // anel por fora
    ctx.beginPath();
    ctx.arc(p.x, p.y, r + 4 * k, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(138,90,0,0.45)';
    ctx.lineWidth = 3 * k;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  if (look !== 'noimg') {
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 3;
    ctx.shadowOffsetY = 1;
  }
  ctx.fillStyle = look === 'noimg' ? '#fff' : look === 'open' ? '#8A5A00' : '#1F6B3A';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 2 * k;
  if (look === 'noimg') {
    ctx.strokeStyle = '#6B7770';
    ctx.setLineDash([3 * k, 2 * k]);
  } else {
    ctx.strokeStyle = '#fff';
  }
  ctx.stroke();
  ctx.setLineDash([]);
  if (m.label) {
    const fs = 10 * k, h = 15 * k, pad = 6 * k, gap = 4 * k;
    ctx.font = `bold ${fs}px system-ui`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const w = ctx.measureText(m.label).width + pad * 2;
    // rótulo centrado embaixo do pino
    const x = p.x - w / 2, y = p.y + r + gap;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, h / 2);
    else ctx.rect(x, y, w, h);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.lineWidth = 1 * k;
    ctx.strokeStyle = '#1F6B3A';
    ctx.stroke();
    ctx.fillStyle = '#1F6B3A';
    ctx.fillText(m.label, x + pad, y + h / 2);
  }
  ctx.restore();
}

function drawDrawingPreview() {
  const d = state.drawing;
  const snapDot = (cx, cy, color) => {
    const w = cellToWorld(cx, cy);
    ctx.fillStyle = color;
    ctx.fillRect(w.x - 3 / state.zoom, w.y - 3 / state.zoom, 6 / state.zoom, 6 / state.zoom);
  };

  if (state.tool === 'utility') {
    const info = utilityKindInfo(state.utilityKind);
    const pts = d.utilityPoints;
    snapDot(d.mouseCell.x, d.mouseCell.y, info.color);
    if (pts.length) {
      ctx.save();
      ctx.beginPath();
      const f = cellToWorld(pts[0].x, pts[0].y);
      ctx.moveTo(f.x, f.y);
      for (let i = 1; i < pts.length; i++) {
        const p = cellToWorld(pts[i].x, pts[i].y);
        ctx.lineTo(p.x, p.y);
      }
      const m = cellToWorld(d.mouseCell.x, d.mouseCell.y);
      ctx.lineTo(m.x, m.y);
      ctx.strokeStyle = info.color;
      ctx.lineWidth = 2.2 / state.zoom;
      ctx.setLineDash([4 / state.zoom, 3 / state.zoom]);
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.setLineDash([]);
      pts.forEach(p => {
        const q = cellToWorld(p.x, p.y);
        ctx.beginPath();
        ctx.arc(q.x, q.y, 3 / state.zoom, 0, Math.PI * 2);
        ctx.fillStyle = info.color;
        ctx.fill();
      });
      ctx.restore();
    }
    return;
  }

  if (state.tool === 'door') {
    ctx.globalAlpha = 0.55;
    drawDoor(doorEndpointsAt(d.mouseCell), false);
    ctx.globalAlpha = 1;
    return;
  }

  if (state.tool === 'ruler') {
    snapDot(d.mouseCell.x, d.mouseCell.y, d.rulerStart ? 'rgba(194,65,12,0.9)' : 'rgba(194,65,12,0.55)');
    if (d.rulerStart) drawRuler({ a: d.rulerStart, b: d.mouseCell, color: RULER_COLOR }, false);
    return;
  }

  if (state.tool === 'drawCircle') {
    snapDot(d.mouseCell.x, d.mouseCell.y, d.circleStart ? 'rgba(42,122,58,0.85)' : 'rgba(42,122,58,0.55)');
    if (d.circleStart) {
      const A = cellToWorld(d.circleStart.x, d.circleStart.y);
      const B = cellToWorld(d.mouseCell.x, d.mouseCell.y);
      const radius = Math.hypot(d.mouseCell.x - d.circleStart.x, d.mouseCell.y - d.circleStart.y) / 2 * CELL_PX;
      const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2;
      ctx.beginPath();
      ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y);
      ctx.strokeStyle = '#e05020';
      ctx.lineWidth = 1.5 / state.zoom;
      ctx.setLineDash([4 / state.zoom, 3 / state.zoom]);
      ctx.stroke();
      ctx.setLineDash([]);
      if (radius > 0.5) {
        ctx.beginPath();
        ctx.arc(mx, my, radius, 0, Math.PI * 2);
        ctx.globalAlpha = 0.25;
        ctx.fillStyle = '#2a7a3a';
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = '#2a7a3a';
        ctx.lineWidth = 1.5 / state.zoom;
        ctx.setLineDash([4 / state.zoom, 3 / state.zoom]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.beginPath();
      ctx.arc(A.x, A.y, 4 / state.zoom, 0, Math.PI * 2);
      ctx.fillStyle = '#e05020';
      ctx.fill();
    }
    return;
  }

  if (!d.active) {
    if (state.tool === 'draw') snapDot(d.mouseCell.x, d.mouseCell.y, 'rgba(42,122,58,0.55)');
    return;
  }

  if (d.vertices.length > 0) {
    ctx.beginPath();
    const f = cellToWorld(d.vertices[0].x, d.vertices[0].y);
    ctx.moveTo(f.x, f.y);
    for (let i = 1; i < d.vertices.length; i++) {
      const p = cellToWorld(d.vertices[i].x, d.vertices[i].y);
      ctx.lineTo(p.x, p.y);
    }
    const m = cellToWorld(d.mouseCell.x, d.mouseCell.y);
    ctx.lineTo(m.x, m.y);
    ctx.strokeStyle = '#2a7a3a';
    ctx.lineWidth = 1.5 / state.zoom;
    ctx.setLineDash([4 / state.zoom, 3 / state.zoom]);
    ctx.stroke();
    ctx.setLineDash([]);

    d.vertices.forEach((v, i) => {
      const p = cellToWorld(v.x, v.y);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4 / state.zoom, 0, Math.PI * 2);
      ctx.fillStyle = i === 0 ? '#e05020' : '#2a7a3a';
      ctx.fill();
    });

    // Close indicator
    if (d.vertices.length >= 3) {
      const dist = Math.hypot(d.mouseCell.x - d.vertices[0].x, d.mouseCell.y - d.vertices[0].y);
      if (dist <= PICK_CELLS) {
        const p = cellToWorld(d.vertices[0].x, d.vertices[0].y);
        ctx.beginPath();
        ctx.arc(p.x, p.y, 9 / state.zoom, 0, Math.PI * 2);
        ctx.strokeStyle = '#e05020';
        ctx.lineWidth = 1.5 / state.zoom;
        ctx.stroke();
      }
    }
  }

  snapDot(d.mouseCell.x, d.mouseCell.y, 'rgba(42,122,58,0.85)');
}

function drawMarquee() {
  const m = state.marquee;
  if (!m.active) return;
  const A = cellToWorld(m.x0, m.y0), B = cellToWorld(m.x1, m.y1);
  ctx.save();
  ctx.fillStyle = 'rgba(42,122,58,0.12)';
  ctx.fillRect(A.x, A.y, B.x - A.x, B.y - A.y);
  ctx.strokeStyle = '#2a7a3a';
  ctx.lineWidth = 1.2 / state.zoom;
  ctx.setLineDash([5 / state.zoom, 4 / state.zoom]);
  ctx.strokeRect(A.x, A.y, B.x - A.x, B.y - A.y);
  ctx.restore();
}

function drawScaleIndicator() {
  const pixPerMeter = pixelsPerMeter() * dpr;
  const nm = niceNumber(110 / pixPerMeter);
  const barPx = nm * pixPerMeter / dpr;
  const x = 14, y = canvas.height / dpr - 14;

  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.fillRect(x - 5, y - 18, barPx + 10, 22);
  ctx.strokeStyle = '#2a5a2a';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(x, y); ctx.lineTo(x + barPx, y);
  ctx.moveTo(x, y - 6); ctx.lineTo(x, y + 3);
  ctx.moveTo(x + barPx, y - 6); ctx.lineTo(x + barPx, y + 3);
  ctx.stroke();
  ctx.font = '10px system-ui';
  ctx.fillStyle = '#2a5a2a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  const lbl = nm >= 1 ? `${nm}m` : `${Math.round(nm * 100)}cm`;
  ctx.fillText(lbl, x + barPx / 2, y - 1);
}

function niceNumber(v) {
  for (const n of [0.1, 0.2, 0.5, 1, 2, 3, 5, 10, 15, 20, 30, 50, 100, 200]) if (n >= v) return n;
  return 200;
}

let _lastMouse = { x: 0, y: 0 };
function updateCoordDisplay() {
  const w = screenToWorld(_lastMouse.x, _lastMouse.y);
  const c = snapToGrid(w.x, w.y);
  const mx = (c.x * CELL_M).toFixed(1), my = (c.y * CELL_M).toFixed(1);
  document.getElementById('coord-display').textContent = `x:${mx}m y:${my}m | ${state.zoom.toFixed(1)}×`;
  document.getElementById('zoom-val').textContent = Math.round(state.zoom * 100) + '%';
  document.getElementById('terrain-hint').textContent =
    `Terreno ${metersLabel(state.gridCols * CELL_M)} × ${metersLabel(state.gridRows * CELL_M)} m · grade de ${Math.round(CELL_M * 100)} cm`;
}
