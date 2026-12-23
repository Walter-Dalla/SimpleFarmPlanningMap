let _justDblClicked = false;
let _pressAddedVertex = false; // o último clique acrescentou um vértice ou ponto ao desenho
let _spacePan = false; // Espaço segurado: Mover temporário ligado

canvas.addEventListener('wheel', e => {
  e.preventDefault();
  const cp = canvasPos(e);
  zoomAt(cp.x, cp.y, e.deltaY < 0 ? 1.15 : 1 / 1.15);
}, { passive: false });

canvas.addEventListener('mousemove', e => {
  const cp = canvasPos(e);
  _lastMouse = cp;
  // Sem botão pressionado não existe arraste: se sobrou algum ligado
  // (soltaram o botão fora da janela), encerra antes de mexer em qualquer coisa.
  if (e.buttons === 0 && algumArrasteAtivo()) finishPointerAction();
  const w = screenToWorld(cp.x, cp.y);
  const cell = snapToGrid(w.x, w.y);

  // Fotos: arraste do marcador pressionado e o ponteiro sobre um marcador
  if (state.photoDrag.active && movePhotoPress(cp)) { updateCoordDisplay(); return; }
  const sobreFoto = e.buttons === 0 && (state.tool === 'select' || state.tool === 'pan')
    ? photoHitTest(w.x / CELL_PX, w.y / CELL_PX) : null;
  setPhotoHover(sobreFoto ? sobreFoto.id : null);

  if (state.tool === 'draw' || state.tool === 'drawCircle' || state.tool === 'ruler'
      || state.tool === 'door' || state.tool === 'utility' || state.tool === 'photo' || state.drawing.active) {
    state.drawing.mouseCell = cell;
    scheduleRender();
  }

  if (state.pan.active) {
    state.panX = state.pan.startPan.x + (cp.x - state.pan.startMouse.x) * dpr;
    state.panY = state.pan.startPan.y + (cp.y - state.pan.startMouse.y) * dpr;
    scheduleRender();
    return;
  }

  if (state.radiusDrag.active) {
    const c = state.circles.find(q => q.id === state.radiusDrag.circleId);
    if (c) {
      const wRaw = screenToWorld(cp.x, cp.y);
      const newRadius = Math.hypot(wRaw.x / CELL_PX - c.center.x, wRaw.y / CELL_PX - c.center.y);
      if (newRadius >= MIN_RADIUS_CELLS) {
        if (!state.radiusDrag.pushed) { pushHistory(null); state.radiusDrag.pushed = true; }
        c.radius = newRadius;
        const ri = document.getElementById('sb-radius');
        const dh = document.getElementById('sb-diameter-hint');
        if (ri) ri.value = (newRadius * CELL_M).toFixed(2);
        if (dh) dh.textContent = `diâmetro: ${(newRadius * 2 * CELL_M).toFixed(2)}m`;
        scheduleRender();
      }
    }
    updateCoordDisplay();
    return;
  }

  if (state.groupDrag.active) {
    const gd = state.groupDrag;
    const dx = cell.x - gd.startCell.x, dy = cell.y - gd.startCell.y;
    if ((dx || dy) && !gd.pushed) { pushHistory(null); gd.pushed = true; }
    applyGroupDelta(gd.snap, dx, dy);
    scheduleRender();
    updateCoordDisplay();
    return;
  }

  if (state.marquee.active) {
    const wm = screenToWorld(cp.x, cp.y);
    state.marquee.x1 = wm.x / CELL_PX;
    state.marquee.y1 = wm.y / CELL_PX;
    scheduleRender();
    updateCoordDisplay();
    return;
  }

  if (state.utilDrag.active) {
    const ud = state.utilDrag;
    const u = state.utilities.find(q => q.id === ud.id);
    if (u) {
      const moveu = cell.x !== ud.startCell.x || cell.y !== ud.startCell.y;
      if (moveu && !ud.pushed) { pushHistory(null); ud.pushed = true; }
      if (ud.vertexIndex !== null) {
        u.points[ud.vertexIndex] = { x: cell.x, y: cell.y };
      } else {
        const dx = cell.x - ud.startCell.x, dy = cell.y - ud.startCell.y;
        u.points = ud.startPoints.map(p => ({ x: p.x + dx, y: p.y + dy }));
      }
      const el = document.getElementById('sb-utility-length');
      if (el && state.selectedId === u.id) el.textContent = `Comprimento: ${formatMeters(utilityLengthM(u))}`;
      scheduleRender();
    }
    updateCoordDisplay();
    return;
  }

  if (state.segDrag.active) {
    const sd = state.segDrag;
    const seg = sd.kind === 'door'
      ? state.doors.find(q => q.id === sd.id)
      : state.rulers.find(q => q.id === sd.id);
    if (seg) {
      const moveu = cell.x !== sd.startCell.x || cell.y !== sd.startCell.y;
      if (moveu && !sd.pushed) { pushHistory(null); sd.pushed = true; }
      if (sd.endpoint === 'a') seg.a = { x: cell.x, y: cell.y };
      else if (sd.endpoint === 'b') seg.b = { x: cell.x, y: cell.y };
      else {
        const dx = cell.x - sd.startCell.x, dy = cell.y - sd.startCell.y;
        seg.a = { x: sd.startA.x + dx, y: sd.startA.y + dy };
        seg.b = { x: sd.startB.x + dx, y: sd.startB.y + dy };
      }
      if (state.selectedId === seg.id) {
        if (sd.kind === 'door') syncDoorFields(seg);
        else {
          const lenEl = document.getElementById('sb-ruler-length');
          if (lenEl) lenEl.textContent = `Comprimento: ${formatMeters(rulerLengthM(seg))}`;
        }
      }
      scheduleRender();
    }
    updateCoordDisplay();
    return;
  }

  if (state.vertexDrag.active && state.selectedId) {
    const p = state.polygons.find(q => q.id === state.selectedId);
    if (p && state.vertexDrag.vertexIndex !== null) {
      const atual = p.vertices[state.vertexDrag.vertexIndex];
      if ((atual.x !== cell.x || atual.y !== cell.y) && !state.vertexDrag.pushed) {
        pushHistory(null); state.vertexDrag.pushed = true;
      }
      p.vertices[state.vertexDrag.vertexIndex] = { x: cell.x, y: cell.y };
      scheduleRender();
    }
    updateCoordDisplay();
    return;
  }

  if (state.drag.active && state.selectedId) {
    const dx = cell.x - state.drag.startCell.x;
    const dy = cell.y - state.drag.startCell.y;
    if ((dx || dy) && !state.drag.pushed) { pushHistory(null); state.drag.pushed = true; }
    const p = state.polygons.find(q => q.id === state.selectedId);
    if (p) {
      p.vertices = state.drag.startVertices.map(v => ({ x: v.x + dx, y: v.y + dy }));
      scheduleRender();
    } else {
      const c = state.circles.find(q => q.id === state.selectedId);
      if (c && state.drag.startCenter) {
        c.center = { x: state.drag.startCenter.x + dx, y: state.drag.startCenter.y + dy };
        scheduleRender();
      }
    }
  }

  updateCoordDisplay();
});

canvas.addEventListener('mousedown', e => {
  _justDblClicked = false;
  _pressAddedVertex = false;
  // Clicar no mapa devolve o teclado para o mapa: se o foco tinha ficado num
  // campo da barra lateral ou no seletor do topo, as setas e os atalhos
  // (M, Del, Ctrl+Z...) iam para lá em vez de agir sobre a seleção.
  if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
  const cp = canvasPos(e);
  _lastMouse = cp;

  // Fotos: com Selecionar ou Mover, o marcador vem antes das formas (a seleção
  // não muda); pressionar fora de um marcador fecha o visualizador e segue como sempre
  if (e.button === 0) {
    const wf = screenToWorld(cp.x, cp.y);
    const foto = (state.tool === 'select' || state.tool === 'pan') && !state.mergeMode && !e.shiftKey
      ? photoHitTest(wf.x / CELL_PX, wf.y / CELL_PX) : null;
    if (foto) {
      startPhotoPress(foto, cp);
      if (state.tool !== 'pan') return; // com Mover, o pan começa logo abaixo
    } else if (photoViewerOpen()) {
      closePhotoViewer();
    }
  }

  if (e.button === 1 || state.tool === 'pan') {
    e.preventDefault();
    state.pan.active = true;
    state.pan.startMouse = cp;
    state.pan.startPan = { x: state.panX, y: state.panY };
    canvas.style.cursor = 'grabbing';
    return;
  }

  if (e.button !== 0) return;

  const w = screenToWorld(cp.x, cp.y);
  const cell = snapToGrid(w.x, w.y);

  if (state.tool === 'photo') { startPhotoPlacement(cell); return; }

  if (state.tool === 'draw') {
    if (!state.drawing.active) state.drawing.active = true;
    if (state.drawing.vertices.length >= 3) {
      const f = state.drawing.vertices[0];
      if (Math.hypot(cell.x - f.x, cell.y - f.y) <= PICK_CELLS) { finalizePolygon(); return; }
    }
    state.drawing.vertices.push({ x: cell.x, y: cell.y });
    _pressAddedVertex = true;
    scheduleRender();
    return;
  }

  if (state.tool === 'utility') {
    const pts = state.drawing.utilityPoints;
    if (pts.length) {
      const ult = pts[pts.length - 1];
      if (Math.hypot(cell.x - ult.x, cell.y - ult.y) <= PICK_CELLS) { finalizeUtility(); return; }
    }
    pts.push({ x: cell.x, y: cell.y });
    _pressAddedVertex = true;
    scheduleRender();
    return;
  }

  if (state.tool === 'door') {
    let porta;
    // um passo de desfazer, mesmo quando a porta cria o projeto
    historyGroup(null, () => {
      porta = Object.assign(doorAtCell(cell), newObjectFields('door'));
      addDoor(porta);
    });
    selectOnly(porta.id);
    setTool('select');
    renderSidebar();
    scheduleRender();
    return;
  }

  if (state.tool === 'ruler') {
    if (!state.drawing.rulerStart) {
      state.drawing.rulerStart = { x: cell.x, y: cell.y };
    } else {
      const A = state.drawing.rulerStart, B = { x: cell.x, y: cell.y };
      state.drawing.rulerStart = null;
      if (Math.hypot(B.x - A.x, B.y - A.y) >= MIN_RULER_CELLS) {
        let r;
        historyGroup(null, () => {
          r = createRuler(A, B, newObjectFields('ruler'));
          addRuler(r);
        });
        selectOnly(r.id);
        setTool('select');
        renderSidebar();
      }
    }
    scheduleRender();
    return;
  }

  if (state.tool === 'drawCircle') {
    if (!state.drawing.circleStart) {
      state.drawing.circleStart = { x: cell.x, y: cell.y };
    } else {
      const A = state.drawing.circleStart;
      const B = { x: cell.x, y: cell.y };
      const center = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 };
      const radius = Math.hypot(B.x - A.x, B.y - A.y) / 2;
      if (radius >= MIN_RADIUS_CELLS) {
        let c;
        historyGroup(null, () => {
          c = createCircle(center, radius, newObjectFields('circle'));
          addCircle(c);
        });
        selectOnly(c.id);
        state.drawing.circleStart = null;
        setTool('select');
        renderSidebar();
      } else {
        state.drawing.circleStart = null;
      }
    }
    scheduleRender();
    return;
  }

  if (state.tool === 'select' && state.mergeMode) {
    const hit = polygonHitTest(w.x / CELL_PX, w.y / CELL_PX) || circleHitTest(w.x / CELL_PX, w.y / CELL_PX);
    if (hit && hit.id !== state.selectedId) {
      mergeSelectedWith(hit.id);
    } else if (!hit) {
      cancelMergeMode();
    }
    return;
  }

  if (state.tool === 'select') {
    const fx = w.x / CELL_PX, fy = w.y / CELL_PX; // célula fracionária, sem snap

    const qualquerAlvo = () => rulerHitTest(fx, fy) || utilityHitTest(fx, fy)
      || doorHitTest(fx, fy) || polygonHitTest(fx, fy) || circleHitTest(fx, fy);

    // Shift: soma/tira uma forma da seleção, ou abre o laço a partir do vazio
    if (e.shiftKey) {
      const alvo = qualquerAlvo();
      if (alvo) {
        toggleSelection(alvo.id);
      } else {
        state.marquee = { active: true, x0: fx, y0: fy, x1: fx, y1: fy, adicionando: true };
        canvas.style.cursor = 'crosshair';
      }
      renderSidebar();
      scheduleRender();
      return;
    }

    // Com vários selecionados, arrastar qualquer um move o conjunto inteiro
    if (state.selectedIds.length > 1) {
      const alvo = qualquerAlvo();
      if (alvo && isSelected(alvo.id)) {
        state.groupDrag = { active: true, startCell: cell, snap: selectionSnapshot(), pushed: false };
        canvas.style.cursor = 'move';
        return;
      }
    }

    const iniciaSegDrag = (kind, seg, endpoint) => {
      state.segDrag = {
        active: true, kind, id: seg.id, endpoint, startCell: cell,
        startA: { ...seg.a }, startB: { ...seg.b }, pushed: false
      };
    };

    // Pontas do segmento selecionado (régua ou porta) têm prioridade
    const selSeg = findShapeById(state.selectedId);
    if (selSeg && (selSeg.type === 'ruler' || selSeg.type === 'door')) {
      const visivel = shapeIsVisible(selSeg);
      const ep = visivel && (selSeg.type === 'door'
        ? doorEndpointHit(selSeg.shape, fx, fy)
        : rulerEndpointHit(selSeg.shape, fx, fy));
      if (ep) {
        iniciaSegDrag(selSeg.type, selSeg.shape, ep);
        canvas.style.cursor = 'grabbing';
        return;
      }
    }

    const hitR = rulerHitTest(fx, fy);
    if (hitR) {
      selectOnly(hitR.id);
      iniciaSegDrag('ruler', hitR, null);
      canvas.style.cursor = 'move';
      renderSidebar();
      scheduleRender();
      return;
    }

    const selU = state.utilities.find(u => u.id === state.selectedId);
    if (selU && shapeIsVisible({ type: 'utility', shape: selU })) {
      const vi = utilityVertexHit(selU, fx, fy);
      if (vi !== null) {
        state.utilDrag = { active: true, id: selU.id, vertexIndex: vi, startCell: cell, startPoints: selU.points.map(p => ({ ...p })), pushed: false };
        canvas.style.cursor = 'grabbing';
        return;
      }
    }

    const hitU = utilityHitTest(fx, fy);
    if (hitU) {
      selectOnly(hitU.id);
      state.utilDrag = { active: true, id: hitU.id, vertexIndex: null, startCell: cell, startPoints: hitU.points.map(p => ({ ...p })), pushed: false };
      canvas.style.cursor = 'move';
      renderSidebar();
      scheduleRender();
      return;
    }

    const hitD = doorHitTest(fx, fy);
    if (hitD) {
      selectOnly(hitD.id);
      iniciaSegDrag('door', hitD, null);
      canvas.style.cursor = 'move';
      renderSidebar();
      scheduleRender();
      return;
    }

    // Vértices do polígono selecionado ficam disponíveis enquanto ele aparece
    const selP = state.polygons.find(p => p.id === state.selectedId);
    if (selP && shapeIsVisible({ type: 'polygon', shape: selP })) {
      const vi = selP.vertices.findIndex(v => Math.hypot(v.x - fx, v.y - fy) <= cellTolerance(9));
      if (vi !== -1) {
        state.vertexDrag.active = true;
        state.vertexDrag.vertexIndex = vi;
        state.vertexDrag.pushed = false;
        state.vertexDrag.startCell = cell;
        state.vertexDrag.startVertex = { ...selP.vertices[vi] };
        canvas.style.cursor = 'grabbing';
        return;
      }
    }

    // Check resize handle on selected circle first
    if (state.selectedId) {
      const selC = state.circles.find(c => c.id === state.selectedId);
      if (selC && shapeIsVisible({ type: 'circle', shape: selC })) {
        const wRaw = screenToWorld(cp.x, cp.y);
        const distFromCenter = Math.hypot(wRaw.x / CELL_PX - selC.center.x, wRaw.y / CELL_PX - selC.center.y);
        const threshold = Math.max(PICK_CELLS, selC.radius * 0.12);
        if (Math.abs(distFromCenter - selC.radius) <= threshold) {
          state.radiusDrag.active = true;
          state.radiusDrag.circleId = selC.id;
          state.radiusDrag.pushed = false;
          canvas.style.cursor = 'crosshair';
          return;
        }
      }
    }

    const hit = polygonHitTest(fx, fy);
    if (hit) {
      selectOnly(hit.id);
      state.drag.active = true;
      state.drag.pushed = false;
      state.drag.startCell = cell;
      state.drag.startVertices = hit.vertices.map(v => ({ ...v }));
      state.drag.startCenter = null;
      canvas.style.cursor = 'move';
    } else {
      const hitC = circleHitTest(fx, fy);
      if (hitC) {
        selectOnly(hitC.id);
        state.drag.active = true;
        state.drag.pushed = false;
        state.drag.startCell = cell;
        state.drag.startVertices = null;
        state.drag.startCenter = { ...hitC.center };
        canvas.style.cursor = 'move';
      } else {
        // Nada sob o cursor: o clique no fundo arrasta o mapa, como a ferramenta Mover
        clearSelection();
        state.pan.active = true;
        state.pan.startMouse = cp;
        state.pan.startPan = { x: state.panX, y: state.panY };
        canvas.style.cursor = 'grabbing';
      }
    }
    renderSidebar();
    scheduleRender();
  }
});

// Encerra qualquer arraste em andamento. Fica no window (e não no canvas) para
// que soltar o botão fora da área do mapa também termine o arraste.
function finishPointerAction(e) {
  if (state.photoDrag.active) {
    state.pan.active = false;
    finishPhotoPress(e);
    return;
  }
  if (state.marquee.active) {
    const m = state.marquee;
    selectInRect(m.x0, m.y0, m.x1, m.y1, m.adicionando);
    state.marquee = { active: false, x0: 0, y0: 0, x1: 0, y1: 0, adicionando: false };
    canvas.style.cursor = 'default';
    renderSidebar();
    scheduleRender();
    return;
  }
  if (state.groupDrag.active) {
    state.groupDrag = { active: false, startCell: null, snap: null, pushed: false };
    canvas.style.cursor = 'default';
    state.dirty = true;
    scheduleAutosave();
    renderSidebar();
    updateLegend();
    return;
  }
  if (state.pan.active) {
    state.pan.active = false;
    canvas.style.cursor = state.tool === 'pan' ? 'grab' : state.tool === 'draw' ? 'crosshair' : 'default';
    return;
  }
  if (state.radiusDrag.active) {
    state.radiusDrag.active = false;
    state.radiusDrag.circleId = null;
    canvas.style.cursor = 'default';
    state.dirty = true;
    scheduleAutosave();
    renderSidebar(); // atualiza resumo de medidas
    return;
  }
  if (state.utilDrag.active) {
    state.utilDrag = { active: false, id: null, vertexIndex: null, startCell: null, startPoints: null, pushed: false };
    canvas.style.cursor = 'default';
    state.dirty = true;
    scheduleAutosave();
    renderSidebar();
    updateLegend();
    return;
  }
  if (state.segDrag.active) {
    state.segDrag = { active: false, kind: null, id: null, endpoint: null, startCell: null, startA: null, startB: null, pushed: false };
    canvas.style.cursor = 'default';
    state.dirty = true;
    scheduleAutosave();
    renderSidebar();
    updateLegend();
    return;
  }
  if (state.vertexDrag.active) {
    state.vertexDrag.active = false;
    state.vertexDrag.vertexIndex = null;
    canvas.style.cursor = 'default';
    if (state.selectedId) { state.dirty = true; scheduleAutosave(); renderSidebar(); }
    return;
  }
  if (state.drag.active) {
    state.drag.active = false;
    canvas.style.cursor = 'default';
    if (state.selectedId) { state.dirty = true; scheduleAutosave(); }
  }
}

function algumArrasteAtivo() {
  return state.pan.active || state.drag.active || state.vertexDrag.active
    || state.groupDrag.active || state.marquee.active
    || state.radiusDrag.active || state.segDrag.active || state.utilDrag.active
    || state.photoDrag.active;
}

window.addEventListener('mouseup', finishPointerAction);
window.addEventListener('blur', () => {
  if (algumArrasteAtivo()) finishPointerAction();
  if (_spacePan) endSpacePan(); // o Espaço solto fora da janela não gera keyup
});

canvas.addEventListener('dblclick', e => {
  if (state.tool === 'utility') {
    _justDblClicked = true;
    // O ponto do segundo clique sobra, como no polígono, mesmo sendo só o segundo
    if (_pressAddedVertex) state.drawing.utilityPoints.pop();
    _pressAddedVertex = false;
    finalizeUtility();
    return;
  }
  if (state.tool !== 'draw') return;
  _justDblClicked = true;
  // O vértice do segundo clique sempre sobra, mesmo que o mouse tenha tremido
  // e ele tenha caído em outra célula
  if (_pressAddedVertex) state.drawing.vertices.pop();
  _pressAddedVertex = false;
  finalizePolygon();
});

canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('mouseleave', () => setPhotoHover(null));

document.addEventListener('keydown', e => {
  const tag = e.target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return; // em campos de texto, o navegador cuida

  // Com o diálogo de atalhos aberto, só Esc age (e fecha); o resto é ignorado
  if (shortcutsOpen()) {
    if (e.key === 'Escape') { e.preventDefault(); closeShortcuts(); }
    return;
  }
  // Com um diálogo modal aberto, os atalhos do mapa (Ctrl+Z e Ctrl+S inclusive) não agem
  if (overlayOpen()) return;

  if (e.ctrlKey || e.metaKey) {
    const k = e.key.toLowerCase();
    if (k === 'z') { e.preventDefault(); if (e.shiftKey) redoEdit(); else undoEdit(); }
    else if (k === 'y') { e.preventDefault(); redoEdit(); }
    else if (k === 'c') { e.preventDefault(); duplicateSelected(); }
    else if (k === 's') { e.preventDefault(); saveToJSON(); }
    return;
  }

  if (e.key === 's' || e.key === 'S') setTool('select');
  if (e.key === 'd' || e.key === 'D') setTool('draw');
  if (e.key === 'c' || e.key === 'C') setTool('drawCircle');
  if (e.key === 'p' || e.key === 'P') setTool('pan');
  if (e.key === 'r' || e.key === 'R') setTool('ruler');
  if (e.key === 'o' || e.key === 'O') setTool('door');
  if (e.key === 't' || e.key === 'T') setTool('utility');
  if (e.key === 'f' || e.key === 'F') setTool('photo');
  if ((e.key === 'm' || e.key === 'M') && state.selectedId) toggleMeasures();
  if (e.key === ' ') {
    e.preventDefault();
    // botão em foco seria clicado pelo navegador no Espaço: tira o foco antes do pan
    if (tag === 'BUTTON') e.target.blur();
    // a repetição da tecla segurada não troca a ferramenta a restaurar nem religa o Mover
    if (!e.repeat && !_spacePan && !state.pan.active) {
      _spacePan = true;
      state.pan.prevTool = state.tool;
      state.tool = 'pan';
      canvas.style.cursor = 'grab';
    }
  }
  if (e.key === 'Escape') {
    if (state.mergeMode) { cancelMergeMode(); return; }
    const emAndamento = state.drawing.active || state.drawing.vertices.length
      || state.drawing.circleStart || state.drawing.rulerStart
      || state.drawing.utilityPoints.length
      || algumArrasteAtivo() || state.selectedId;

    if (algumArrasteAtivo()) finishPointerAction();
    state.drawing.active = false; state.drawing.vertices = [];
    state.drawing.circleStart = null;
    state.drawing.rulerStart = null;
    state.drawing.utilityPoints = [];
    state.vertexDrag = { active: false, vertexIndex: null, startCell: null, startVertex: null, pushed: false };
    clearSelection();

    if (!emAndamento) setTool('pan'); // nada para cancelar: passa para a ferramenta Mover
    renderSidebar(); scheduleRender();
  }
  if (e.key === 'Enter' && state.tool === 'utility') finalizeUtility();
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    const dir = e.key === 'ArrowRight' ? 1 : -1;
    if (state.tool === 'door') { e.preventDefault(); rotateDoorTool(dir); }
    else if (state.selectedId) { e.preventDefault(); rotateSelected(dir); }
  }
  if ((e.key === 'Delete' || e.key === 'Backspace') && state.selectedId) deleteSelected();
});

document.addEventListener('keyup', e => {
  if (e.key === ' ' && _spacePan) endSpacePan();
});

// Solta o Mover temporário do Espaço e volta à ferramenta de antes. Não passa
// por setTool, que cancelaria um desenho em andamento.
function endSpacePan() {
  _spacePan = false;
  state.tool = state.pan.prevTool || 'select';
  canvas.style.cursor = toolCursor(state.tool);
  state.pan.active = false;
  scheduleRender();
}

function finalizeUtility() {
  const pts = state.drawing.utilityPoints;
  if (pts.length < 2) { state.drawing.utilityPoints = []; scheduleRender(); return; }
  let u;
  state.drawing.utilityPoints = [];
  historyGroup(null, () => {
    u = createUtility(pts, { kind: state.utilityKind, ...newObjectFields('utility') });
    addUtility(u);
  });
  selectOnly(u.id);
  setTool('select');
  renderSidebar();
}

// Fecha o desenho em um polígono. Sem três pontos que formem uma área, nada é
// criado e o desenho continua (Esc cancela).
function finalizePolygon() {
  const d = state.drawing;
  const igual = (a, b) => a.x === b.x && a.y === b.y;
  const limpos = d.vertices.filter((v, i, vs) => i === 0 || !igual(v, vs[i - 1]));
  if (limpos.length > 1 && igual(limpos[limpos.length - 1], limpos[0])) limpos.pop();
  if (limpos.length < 3 || polygonAreaM2(limpos) === 0) {
    d.vertices = limpos;
    scheduleRender();
    return;
  }
  let poly;
  historyGroup(null, () => {
    poly = createPolygon(limpos, newObjectFields('polygon'));
    addPolygon(poly);
  });
  d.active = false; d.vertices = [];
  selectOnly(poly.id);
  setTool('select');
  renderSidebar();
}
