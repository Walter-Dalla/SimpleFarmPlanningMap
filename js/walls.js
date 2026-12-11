// ── PAREDES ──
// Parede desenhada para DENTRO da forma. Cada lado do polígono pode ser
// "parede" (espessura cheia), "meia parede" (metade da espessura) ou nenhum.
// Meia parede é oferecida só em formas de 4 lados; círculos têm anel único.
const WALL_DEFAULT_M = 0.15; // 15cm
const WALL_MIN_M = 0.02;

function defaultWall() {
  return { enabled: false, thickness: WALL_DEFAULT_M / CELL_M, sides: null };
}

function shapeWall(shape) {
  return shape.wall || defaultWall();
}

function cloneWall(w) {
  return { enabled: !!w.enabled, thickness: w.thickness, sides: w.sides ? w.sides.slice() : null };
}

// Modo de cada lado, sempre com o tamanho certo para os vértices atuais
function wallSidesFor(poly) {
  const n = poly.vertices.length;
  const w = shapeWall(poly);
  const out = [];
  for (let i = 0; i < n; i++) out.push((w.sides && w.sides[i]) || 'full');
  return out;
}

function allowsHalfWall(shape) {
  return !!shape.vertices && shape.vertices.length === 4;
}

function sideName(poly, i) {
  if (poly.vertices.length !== 4) return `Lado ${i + 1}`;
  const n = poly.vertices.length;
  const a = poly.vertices[i], b = poly.vertices[(i + 1) % n];
  const cx = poly.vertices.reduce((s, v) => s + v.x, 0) / n;
  const cy = poly.vertices.reduce((s, v) => s + v.y, 0) / n;
  const dx = (a.x + b.x) / 2 - cx, dy = (a.y + b.y) / 2 - cy;
  const dir = Math.abs(dx) > Math.abs(dy)
    ? (dx > 0 ? 'direito' : 'esquerdo')
    : (dy > 0 ? 'inferior' : 'superior');
  return `Lado ${i + 1} (${dir})`;
}

function darkenHex(hex, f) {
  const m = /^#?([0-9a-fA-F]{6})$/.exec(hex || '');
  if (!m) return '#4a4a4a';
  const v = parseInt(m[1], 16);
  const c = i => Math.round(((v >> i) & 255) * (1 - f));
  return `rgb(${c(16)},${c(8)},${c(0)})`;
}

function wallColor(shape) {
  return darkenHex(shape.color || CATEGORY_DEFAULTS[shape.category] || '#4a8a5a', 0.45);
}

// ── Alterações vindas da barra lateral ──
function patchWall(patch) {
  const sel = findSelected();
  if (!sel || sel.type === 'ruler') return null;
  const w = Object.assign(cloneWall(shapeWall(sel.shape)), patch);
  updateSelected('wall', w);
  return sel;
}

function toggleWall(on) {
  const sel = findSelected();
  if (!sel || sel.type === 'ruler') return;
  const w = cloneWall(shapeWall(sel.shape));
  w.enabled = !!on;
  if (w.enabled && sel.type === 'polygon' && !w.sides) w.sides = sel.shape.vertices.map(() => 'full');
  updateSelected('wall', w);
  renderSidebar();
}

function updateWallThickness(metrosStr) {
  const metros = parseFloat(metrosStr);
  if (isNaN(metros) || metros < WALL_MIN_M) return;
  patchWall({ thickness: metros / CELL_M });
}

function setWallSide(i, mode) {
  const sel = findSelected();
  if (!sel || sel.type !== 'polygon') return;
  const sides = wallSidesFor(sel.shape);
  sides[i] = mode;
  patchWall({ sides });
}

function setAllWallSides(mode) {
  const sel = findSelected();
  if (!sel || sel.type !== 'polygon') return;
  patchWall({ sides: sel.shape.vertices.map(() => mode) });
  renderSidebar();
}

function renderWallControls(sel) {
  const chk = document.getElementById('sb-wall-on');
  const box = document.getElementById('sb-wall-box');
  const w = shapeWall(sel.shape);
  chk.setAttribute('aria-checked', w.enabled ? 'true' : 'false');
  chk.classList.toggle('is-on', !!w.enabled);
  box.style.display = w.enabled ? '' : 'none';
  document.getElementById('sb-wall-thickness').value = (w.thickness * CELL_M).toFixed(2);

  const sidesRow = document.getElementById('sb-wall-sides-row');
  if (sel.type !== 'polygon') { sidesRow.style.display = 'none'; return; }
  sidesRow.style.display = '';

  const modes = wallSidesFor(sel.shape);
  const meia = allowsHalfWall(sel.shape);
  const opt = (v, m, txt) => `<option value="${v}"${m === v ? ' selected' : ''}>${txt}</option>`;
  document.getElementById('sb-wall-sides').innerHTML = modes.map((m, i) => `
    <div class="row wall-side">
      <span class="muted small">${sideName(sel.shape, i)}</span>
      <select class="input" onchange="setWallSide(${i}, this.value)">
        ${opt('full', m, 'Parede')}
        ${meia ? opt('half', m, 'Meia parede') : ''}
        ${opt('none', m, 'Sem parede')}
      </select>
    </div>`).join('');
  document.getElementById('sb-wall-half-hint').style.display = meia ? 'none' : '';
}
