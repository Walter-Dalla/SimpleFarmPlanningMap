// Painel direito: formulário da porta.
mountUI('sb-polygon', `
      <div class="stack" id="sb-door-form" style="display:none">
        <div class="field">
          <span class="field-label">Camada</span>
          <div class="pills" id="sb-door-tab" role="group" aria-label="Camada">
            <button class="pill" data-value="atual" aria-pressed="false" onclick="updateSelected('tab','atual');renderSidebar()">Atual</button>
            <button class="pill" data-value="futuro" aria-pressed="false" onclick="updateSelected('tab','futuro');renderSidebar()">Futuro</button>
          </div>
        </div>
        <label class="field">
          <span class="field-label">Projeto <span class="req">*</span></span>
          <select class="input" id="sb-door-project" onchange="pickSelectedProject(this)"></select>
          <span class="field-error" style="display:none">Elementos da camada Futuro precisam de um projeto.</span>
        </label>
        <div class="field">
          <span class="field-label">Largura do vão</span>
          <div class="row">
            <input class="input" id="sb-door-width" type="number" min="0.1" max="10" step="0.05" aria-label="Largura do vão em metros" oninput="updateDoorWidth(this.value)" onchange="renderSidebar()">
            <span class="muted small">metros</span>
          </div>
        </div>
        <div class="field">
          <span class="field-label">Ângulo</span>
          <div class="row">
            <input class="input" id="sb-door-angle" type="number" step="5" aria-label="Ângulo em graus" oninput="updateDoorAngle(this.value)">
            <span class="muted small">graus (0 = deitada)</span>
          </div>
        </div>
        <div class="field">
          <span class="field-label">Abertura</span>
          <div class="row">
            <button class="btn grow" onclick="toggleDoorHinge()">&#8646; Dobradiça</button>
            <button class="btn grow" onclick="toggleDoorSwing()">&#8645; Lado</button>
          </div>
          <span class="muted small">O arco mostra o espaço que a folha ocupa ao abrir.</span>
        </div>
        <div class="field">
          <span class="field-label">Cor</span>
          <div class="row">
            <input id="sb-door-color" type="color" aria-label="Cor" oninput="updateSelected('color',this.value)">
            <span class="muted small">Clique para personalizar</span>
          </div>
        </div>
        <label class="field">
          <span class="field-label">Notas</span>
          <textarea class="input" id="sb-door-description" placeholder="ex: porta da cozinha" oninput="updateSelected('description',this.value)"></textarea>
        </label>
        <p class="muted small">Arraste o meio para mover; as pontas giram e mudam a largura.</p>
        <button class="btn danger block" onclick="deleteSelected()">Apagar elemento</button>
      </div>
`);
