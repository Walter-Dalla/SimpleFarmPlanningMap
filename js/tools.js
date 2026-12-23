function setTool(t) {
  // Com o Espaço segurado, o Mover temporário acaba aqui e a ferramenta escolhida fica
  if (_spacePan) { _spacePan = false; state.tool = state.pan.prevTool || 'select'; }
  if (algumArrasteAtivo()) finishPointerAction(); // nunca troca de ferramenta com arraste pendente
  if (state.tool === 'draw' && t !== 'draw') {
    state.drawing.active = false;
    state.drawing.vertices = [];
  }
  if (state.tool === 'drawCircle' && t !== 'drawCircle') {
    state.drawing.circleStart = null;
  }
  if (state.tool === 'ruler' && t !== 'ruler') {
    state.drawing.rulerStart = null;
  }
  if (state.tool === 'utility' && t !== 'utility') {
    state.drawing.utilityPoints = [];
  }
  state.vertexDrag = { active: false, vertexIndex: null, startCell: null, startVertex: null, pushed: false };
  showPhotoHint(false);
  state.tool = t;
  document.querySelectorAll('.tool').forEach(b => {
    const on = b.id === 'btn-' + t;
    b.classList.toggle('is-on', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  document.getElementById('utility-kind-card').style.display = t === 'utility' ? '' : 'none';
  canvas.style.cursor = toolCursor(t);
  scheduleRender();
}

// Cursor do mapa com a ferramenta t, sem nada sob o ponteiro
function toolCursor(t) {
  return t === 'pan' ? 'grab'
    : (t === 'draw' || t === 'drawCircle' || t === 'ruler' || t === 'door' || t === 'utility' || t === 'photo') ? 'crosshair'
      : 'default';
}

function toggleLayer(v) {
  state.activeLayers[v] = !state.activeLayers[v];
  const btn = document.getElementById('tab-' + v);
  btn.classList.toggle('is-off', !state.activeLayers[v]);
  btn.setAttribute('aria-pressed', state.activeLayers[v] ? 'true' : 'false');
  if (v === 'fotos') photoLayerToggled();
  scheduleRender();
  renderSidebar(); // o aviso de elemento oculto aparece ou some na hora
}

// Modo das camadas: 'ambos', 'atual' ou 'futuro'
function setLayerMode(m) {
  state.activeLayers.atual = m !== 'futuro';
  state.activeLayers.futuro = m !== 'atual';
  [['seg-ambos', 'ambos'], ['tab-atual', 'atual'], ['tab-futuro', 'futuro']].forEach(([id, modo]) => {
    const b = document.getElementById(id);
    b.classList.toggle('is-on', modo === m);
    b.setAttribute('aria-pressed', modo === m ? 'true' : 'false');
  });
  scheduleRender();
  renderSidebar(); // o aviso de elemento oculto aparece ou some na hora
}

// Diálogo "Todos os atalhos"
function openShortcuts() {
  document.getElementById('shortcuts').style.display = '';
  document.getElementById('btn-shortcuts-close').focus();
}

function closeShortcuts() {
  document.getElementById('shortcuts').style.display = 'none';
}

function shortcutsOpen() {
  return document.getElementById('shortcuts').style.display !== 'none';
}
