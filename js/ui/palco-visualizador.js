// Palco: visualizador de fotos (cartão à direita do mapa, não modal) e o seletor de arquivo da foto; a lógica fica em js/photo-viewer.js.
mountUI('canvas-wrap', `
    <div class="card viewer" id="photo-viewer" role="dialog" aria-label="Fotos" style="display:none">
      <div class="viewer-head"><input class="viewer-name" id="photo-viewer-name" type="text" aria-label="Nome do marcador" placeholder="Sem nome" oninput="viewerTitleInput(this.value)"><input class="muted small" id="photo-viewer-date" type="text" placeholder="dd/mm/aaaa" inputmode="numeric" aria-label="Data da foto" onchange="viewerDateChange(this)"><button class="icon-btn" id="photo-viewer-close" aria-label="Fechar (Esc)" title="Fechar (Esc)" onclick="closePhotoViewer()"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"></path></svg></button></div>
      <div class="viewer-stage" id="photo-viewer-stage">
        <img id="photo-viewer-img" alt="Foto" style="display:none">
        <div class="spinner" id="photo-viewer-spinner" style="display:none"></div>
        <span id="photo-viewer-msg" style="display:none"></span>
        <button class="btn primary" id="photo-viewer-add-first" style="display:none" onclick="viewerPickAdd()">Adicionar foto…</button>
        <button class="viewer-nav prev" id="photo-viewer-prev" aria-label="Foto anterior" title="Foto anterior" onclick="viewerPrev()"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"></path></svg></button><button class="viewer-nav next" id="photo-viewer-next" aria-label="Próxima foto" title="Próxima foto" onclick="viewerNext()"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"></path></svg></button><span class="viewer-count" id="photo-viewer-count"></span>
      </div>
      <div class="viewer-body">
        <div class="alert" id="photo-viewer-alert" role="alert" style="display:none"></div>
        <input class="input" id="photo-viewer-caption" type="text" placeholder="Legenda" aria-label="Legenda" oninput="viewerCaptionInput(this.value)">
        <div class="viewer-actions"><button class="btn" id="photo-viewer-add" onclick="viewerPickAdd()">Adicionar foto…</button><button class="btn" id="photo-viewer-replace" onclick="viewerPickReplace()">Substituir…</button><button class="btn danger" id="photo-viewer-del" onclick="viewerRemovePhoto()">Excluir foto</button><button class="btn danger" id="photo-viewer-del-marker" onclick="viewerRemoveAll()">Excluir marcador</button></div>
      </div>
    </div>
    <input type="file" id="file-photo" accept="image/png,image/jpeg,image/webp" style="display:none" onchange="photoFileChosen(this)">
`);
