// Espécies: seletor com busca (flutua sob o botão que o abriu); a lógica fica em js/species-ui.js.
mountUI('overlays', `
<div class="card combo-pop" id="species-pop" style="display:none">
  <input class="input" id="species-search" type="text" aria-label="Buscar espécie" oninput="renderSpeciesItems()">
  <div id="species-items" role="listbox"></div>
  <button class="combo-item combo-new" id="species-new" onclick="pickNewSpecies()"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"></path></svg>Nova espécie…</button>
</div>
`);
