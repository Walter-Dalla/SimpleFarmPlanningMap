function setTool(t) {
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
  state.tool = t;
  document.querySelectorAll('.tb-btn[id^="btn-"]').forEach(b => b.classList.remove('active'));
  const btn = document.getElementById('btn-' + t);
  if (btn) btn.classList.add('active');
  canvas.style.cursor = t === 'pan' ? 'grab' : (t === 'draw' || t === 'drawCircle' || t === 'ruler' || t === 'door' || t === 'utility') ? 'crosshair' : 'default';
  scheduleRender();
}

function toggleLayer(v) {
  state.activeLayers[v] = !state.activeLayers[v];
  document.getElementById('tab-' + v).classList.toggle('active', state.activeLayers[v]);
  scheduleRender();
}

// Modo das camadas: 'ambos', 'atual' ou 'futuro'
function setLayerMode(m) {
  state.activeLayers.atual = m !== 'futuro';
  state.activeLayers.futuro = m !== 'atual';
  document.getElementById('tab-atual').classList.toggle('active', state.activeLayers.atual);
  document.getElementById('tab-futuro').classList.toggle('active', state.activeLayers.futuro);
  scheduleRender();
}
