// Espécies: catálogo, diálogo de definir espécie para várias plantas e o seletor
// com busca (flutua sob o botão que o abriu); a lógica fica em js/species-ui.js.
mountUI('overlays', `
<div class="overlay" id="species-catalog" style="display:none">
  <div class="card dialog wide" role="dialog" aria-modal="true" aria-labelledby="species-catalog-title">
    <div class="row between"><h3 class="dialog-title" id="species-catalog-title">Espécies</h3><button class="icon-btn" id="species-catalog-close" aria-label="Fechar" onclick="closeSpeciesCatalog()"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"></path></svg></button></div>
    <table class="table" id="species-table">
      <thead><tr><th scope="col">Espécie</th><th scope="col" class="kind">Tipo</th><th scope="col" class="num">Plantas</th><th scope="col" class="acts"><br></th></tr></thead>
      <tbody id="species-rows"></tbody>
    </table>
    <div class="alert" id="species-alert" style="display:none"><span id="species-alert-text"></span><div class="row end"><button class="btn" id="species-alert-cancel" onclick="cancelSpeciesDelete()">Cancelar</button><button class="btn danger-solid" id="species-alert-ok" onclick="confirmSpeciesDelete()">Excluir espécie</button></div></div>
    <div class="stack" id="species-editor" style="display:none">
      <label class="field"><span class="field-label">Nome popular</span><input class="input" id="species-edit-popular" type="text"><span class="field-error" id="species-edit-error" style="display:none"></span></label>
      <label class="field"><span class="field-label">Nome científico</span><input class="input" id="species-edit-scientific" type="text" placeholder="Opcional"></label>
      <div class="row"><label class="field"><span class="field-label">Família</span><input class="input" id="species-edit-family" type="text" placeholder="Opcional"></label><label class="field"><span class="field-label">Tipo</span><input class="input" id="species-edit-kind" type="text" placeholder="Opcional"></label></div>
      <label class="field"><span class="field-label">Notas da espécie</span><textarea class="input" id="species-edit-notes" placeholder="Época de plantio, espaçamento, cuidados…"></textarea></label>
      <div class="row end"><button class="btn" id="species-edit-cancel" onclick="closeSpeciesEditor()">Cancelar</button><button class="btn primary" id="species-edit-save" onclick="saveSpeciesEditor()">Salvar</button></div>
    </div>
    <div class="row" id="species-new-row"><button class="btn primary" id="species-new-btn" onclick="openSpeciesEditor(null)">Nova espécie…</button></div>
  </div>
</div>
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
