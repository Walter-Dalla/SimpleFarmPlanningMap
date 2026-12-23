// Painel direito: formulário da forma (nome, categoria, camada, projeto, cor, raio).
mountUI('sb-polygon', `
      <div class="stack" id="sb-form" style="display:none">
        <label class="field">
          <span class="field-label">Nome</span>
          <input class="input" id="sb-label" type="text" placeholder="ex: Casa principal" oninput="updateSelected('label',this.value)">
        </label>
        <label class="field">
          <span class="field-label">Categoria</span>
          <select class="input" id="sb-category" onchange="updateSelected('category',this.value);applyDefaultColor();renderSidebar()">
            <option value="construcao">Construção</option>
            <option value="arvore">Árvore</option>
            <option value="arvore_frutifera">Árvore frutífera</option>
            <option value="plantio">Plantio</option>
          </select>
        </label>
        <div class="field">
          <span class="field-label">Camada</span>
          <div class="pills" id="sb-tab" role="group" aria-label="Camada">
            <button class="pill" data-value="atual" aria-pressed="false" onclick="updateSelected('tab','atual');renderSidebar()">Atual</button>
            <button class="pill" data-value="futuro" aria-pressed="false" onclick="updateSelected('tab','futuro');renderSidebar()">Futuro</button>
          </div>
        </div>
        <label class="field">
          <span class="field-label">Projeto <span class="req">*</span></span>
          <select class="input" id="sb-project" onchange="pickSelectedProject(this)"></select>
          <span class="field-error" style="display:none">Elementos da camada Futuro precisam de um projeto.</span>
        </label>
        <div class="field">
          <span class="field-label">Cor</span>
          <div class="row">
            <input id="sb-color" type="color" aria-label="Cor" oninput="updateSelected('color',this.value)">
            <span class="muted small">Clique para personalizar</span>
          </div>
        </div>
        <div class="field" id="sb-circle-radius-row" style="display:none">
          <span class="field-label">Raio</span>
          <div class="row">
            <input class="input" id="sb-radius" type="number" min="0.1" step="0.1" aria-label="Raio em metros" oninput="updateCircleRadius(this.value)">
            <span class="muted small">metros</span>
          </div>
          <span class="muted small" id="sb-diameter-hint"></span>
        </div>
      </div>
`);
