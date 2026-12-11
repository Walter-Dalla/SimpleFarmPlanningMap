// Painel esquerdo: foto de satélite.
mountUI('panel-left', `
    <div class="section" id="sb-section-satelite">
      <h2 class="section-title">Satélite</h2>
      <label class="row"><input type="checkbox" id="sat-visible" onchange="state.satellite.visible=this.checked;scheduleRender()"><span>Visível</span></label>
      <label class="field">
        <span class="field-label">Opacidade</span>
        <input type="range" id="sat-opacity" min="0" max="1" step="0.05" value="0.5"
          oninput="state.satellite.opacity=parseFloat(this.value);scheduleRender()">
      </label>
      <button class="btn" onclick="triggerSatellite()">Carregar imagem (PNG/JPG...)</button>
      <button class="btn danger" id="sat-remove" style="display:none" onclick="removeSatellite()">Remover satélite</button>
    </div>
`);
