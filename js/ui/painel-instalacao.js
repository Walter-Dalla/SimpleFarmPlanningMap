// Painel direito: formulário da instalação.
mountUI('sb-polygon', `
      <div class="stack" id="sb-utility-form" style="display:none">
        <label class="field">
          <span class="field-label">Tipo</span>
          <select class="input" id="sb-utility-kind" onchange="setUtilityKind(this.value)">
            <option value="agua">Água</option>
            <option value="energia">Energia</option>
            <option value="ar">Ar</option>
          </select>
        </label>
        <label class="field">
          <span class="field-label">Nome</span>
          <input class="input" id="sb-utility-label" type="text" placeholder="ex: ramal da horta" oninput="updateSelected('label',this.value)">
        </label>
        <div class="field">
          <span class="field-label">Camada</span>
          <div class="pills" id="sb-utility-tab" role="group" aria-label="Camada">
            <button class="pill" data-value="atual" aria-pressed="false" onclick="updateSelected('tab','atual');renderSidebar()">Atual</button>
            <button class="pill" data-value="futuro" aria-pressed="false" onclick="updateSelected('tab','futuro');renderSidebar()">Futuro</button>
          </div>
        </div>
        <label class="field">
          <span class="field-label">Projeto <span class="req">*</span></span>
          <select class="input" id="sb-utility-project" onchange="pickSelectedProject(this)"></select>
          <span class="field-error" style="display:none">Elementos da camada Futuro precisam de um projeto.</span>
        </label>
        <label class="field">
          <span class="field-label">Bitola / diâmetro</span>
          <input class="input" id="sb-utility-gauge" type="text" placeholder="ex: 25mm, 2,5mm²" oninput="updateSelected('gauge',this.value)">
        </label>
        <div class="field">
          <span class="field-label">Cor</span>
          <div class="row">
            <input id="sb-utility-color" type="color" aria-label="Cor" oninput="updateSelected('color',this.value)">
            <span class="muted small" id="sb-utility-length">Comprimento: —</span>
          </div>
        </div>
        <label class="field">
          <span class="field-label">Notas</span>
          <textarea class="input" id="sb-utility-description" placeholder="Profundidade, material, observações..." oninput="updateSelected('description',this.value)"></textarea>
        </label>
        <p class="muted small">Arraste a linha para mover; os pontos amarelos ajustam o traçado.</p>
        <button class="btn danger block" onclick="deleteSelected()">Apagar elemento</button>
      </div>
`);
