// Painel direito: aba Planta (espécie da planta e os dados da espécie).
mountUI('sb-polygon', `
      <div class="stack" id="sb-plant" style="display:none">
        <div class="field"><span class="field-label">Espécie</span><button class="input combo" id="sb-species-combo" aria-haspopup="listbox" onclick="openPlantSpeciesCombo()"><span id="sb-species-combo-text">Sem espécie</span><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"></path></svg></button></div>
        <div class="stack" id="sb-species-fields" style="display:none">
          <label class="field"><span class="field-label">Nome popular</span><input class="input" id="sb-species-popular" type="text" oninput="plantSpeciesInput('popular',this.value)" onchange="plantSpeciesPopularChange(this.value)"><span class="field-error" id="sb-species-error" style="display:none"></span></label>
          <label class="field"><span class="field-label">Nome científico</span><input class="input" id="sb-species-scientific" type="text" placeholder="Opcional" oninput="plantSpeciesInput('scientific',this.value)"></label>
          <div class="row"><label class="field"><span class="field-label">Família</span><input class="input" id="sb-species-family" type="text" placeholder="Opcional" oninput="plantSpeciesInput('family',this.value)"></label><label class="field"><span class="field-label">Tipo</span><input class="input" id="sb-species-kind" type="text" placeholder="Opcional" oninput="plantSpeciesInput('kind',this.value)"></label></div>
          <label class="field"><span class="field-label">Notas da espécie</span><textarea class="input" id="sb-species-notes" placeholder="Época de plantio, espaçamento, cuidados…" oninput="plantSpeciesInput('notes',this.value)"></textarea></label>
          <div class="kv" id="sb-species-kv"><span class="muted small" id="sb-species-count"></span><button class="link" id="sb-species-all" onclick="selectPlantSpeciesShapes()">ver todas</button></div>
        </div>
        <p class="muted small" id="sb-species-help"></p>
      </div>
`);
