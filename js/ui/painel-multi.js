// Painel direito: seleção múltipla.
mountUI('sb-polygon', `
      <div class="stack" id="sb-multi-form" style="display:none">
        <label class="field">
          <span class="field-label">Categoria (formas e círculos)</span>
          <select class="input" id="sb-multi-category" onchange="applyCategoryToSelection(this.value);this.value=''">
            <option value="">Trocar categoria…</option>
            <option value="construcao">Construção</option>
            <option value="arvore">Árvore</option>
            <option value="arvore_frutifera">Árvore frutífera</option>
            <option value="plantio">Plantio</option>
          </select>
        </label>
        <div class="field">
          <span class="field-label">Camada (formas, círculos, portas e instalações)</span>
          <div class="pills" id="sb-multi-tab" role="group" aria-label="Camada">
            <button class="pill" data-value="atual" aria-pressed="false" onclick="applyLayerToSelection('atual')">Atual</button>
            <button class="pill" data-value="futuro" aria-pressed="false" onclick="applyLayerToSelection('futuro')">Futuro</button>
          </div>
        </div>
        <label class="field">
          <span class="field-label">Projeto <span class="req">*</span></span>
          <select class="input" id="sb-multi-project" onchange="pickSelectionProject(this)"></select>
          <span class="field-error" style="display:none">Elementos da camada Futuro precisam de um projeto.</span>
        </label>
        <p class="muted small">Arraste qualquer uma para mover todas &middot; <b>← →</b> giram o conjunto &middot; <b>Ctrl+C</b> duplica &middot; <b>Shift+clique</b> tira da seleção</p>
        <button class="btn block" id="sb-multi-species" onclick="openSpeciesApply()">Definir espécie…</button>
        <button class="btn danger block" onclick="deleteSelection()">Apagar todas</button>
      </div>
`);
