// Espécies: diálogo de definir espécie para várias plantas e o seletor com busca
// (flutua sob o botão que o abriu); a lógica fica em js/species-ui.js.
mountUI('overlays', `
<div class="overlay" id="species-apply" style="display:none">
  <div class="card dialog" role="dialog" aria-modal="true" aria-labelledby="species-apply-title">
    <h3 class="dialog-title" id="species-apply-title">Definir espécie</h3>
    <div class="field"><span class="field-label">Espécie</span><button class="input combo is-placeholder" id="species-apply-combo" aria-haspopup="listbox" onclick="openApplySpeciesCombo()"><span id="species-apply-combo-text">Escolher espécie</span><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"></path></svg></button></div>
    <div class="row end"><button class="btn" id="species-apply-cancel" onclick="closeSpeciesApply()">Cancelar</button><button class="btn primary" id="species-apply-ok" disabled onclick="confirmSpeciesApply()">Aplicar</button></div>
  </div>
</div>
<div class="card combo-pop" id="species-pop" style="display:none">
  <input class="input" id="species-search" type="text" aria-label="Buscar espécie" oninput="renderSpeciesItems()">
  <div id="species-items" role="listbox"></div>
  <button class="combo-item combo-new" id="species-new" onclick="pickNewSpecies()"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"></path></svg>Nova espécie…</button>
</div>
`);
