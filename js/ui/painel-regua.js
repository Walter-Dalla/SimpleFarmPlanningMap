// Painel direito: formulário da régua.
mountUI('sb-polygon', `
      <div class="stack" id="sb-ruler-form" style="display:none">
        <label class="field">
          <span class="field-label">Nome da régua</span>
          <input class="input" id="sb-ruler-label" type="text" placeholder="ex: Cerca até o poço" oninput="updateSelected('label',this.value)">
        </label>
        <label class="field">
          <span class="field-label">Projeto <span class="req">*</span></span>
          <select class="input" id="sb-ruler-project" onchange="pickSelectedProject(this)"></select>
          <span class="field-error" style="display:none">Elementos da camada Futuro precisam de um projeto.</span>
        </label>
        <div class="field">
          <span class="field-label">Cor</span>
          <div class="row">
            <input id="sb-ruler-color" type="color" aria-label="Cor" oninput="updateSelected('color',this.value)">
            <span class="muted small" id="sb-ruler-length">Comprimento: —</span>
          </div>
        </div>
        <label class="field">
          <span class="field-label">Notas</span>
          <textarea class="input" id="sb-ruler-description" placeholder="Observações sobre esta medida..." oninput="updateSelected('description',this.value)"></textarea>
        </label>
        <p class="muted small">Camada <b>Réguas</b>: o olho em <b>Mostrar no mapa</b> mostra ou esconde todas.</p>
        <button class="btn danger block" onclick="deleteSelected()">Apagar elemento</button>
      </div>
`);
