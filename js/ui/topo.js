// Barra do topo: marca, camada visível, desfazer/refazer e arquivos.
mountUI('topbar', `
  <div class="brand">
    <span class="brand-mark"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19l5-9 4 5 3-4 4 8z"></path></svg></span>
    <div><h1 class="brand-name">Mapa da Chácara</h1><span class="muted small" id="unsaved-hint" style="display:none"></span></div>
  </div>
  <div class="seg" role="group" aria-label="Camada visível">
    <button class="seg-btn is-on" id="seg-ambos" aria-pressed="true" onclick="setLayerMode('ambos')">Ambos</button>
    <button class="seg-btn" id="tab-atual" aria-pressed="false" onclick="setLayerMode('atual')">Atual</button>
    <button class="seg-btn" id="tab-futuro" aria-pressed="false" onclick="setLayerMode('futuro')">Futuro</button>
  </div>
  <div class="row">
    <button class="icon-btn" id="btn-undo" onclick="undoEdit()" aria-label="Desfazer (Ctrl+Z)" title="Desfazer (Ctrl+Z)"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3"></path></svg></button>
    <button class="icon-btn" id="btn-redo" onclick="redoEdit()" aria-label="Refazer (Ctrl+Y)" title="Refazer (Ctrl+Y)"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 14l5-5-5-5M20 9H10a6 6 0 0 0 0 12h3"></path></svg></button>
    <button class="icon-btn" id="btn-reload-json" onclick="document.getElementById('file-reload').click()" aria-label="Recarregar JSON" title="Recarregar JSON"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5"></path></svg></button>
    <button class="btn" onclick="triggerLoad()" title="Carregar arquivo JSON">Carregar</button>
    <button class="btn primary" onclick="saveToJSON()" title="Salvar tudo (Ctrl+S)">Salvar tudo</button>
    <input type="file" id="file-load" accept=".json" style="display:none" onchange="loadFromJSON(this)">
    <input type="file" id="file-reload" accept=".json" style="display:none" onchange="reloadFromJSONFile(this)">
    <input type="file" id="file-satellite" accept=".png,.jpg,.jpeg,.webp,.gif,.bmp,image/*" style="display:none" onchange="loadSatelliteImage(this)">
  </div>
`);
