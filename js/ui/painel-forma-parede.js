// Formulário da forma: parede interna.
mountUI('sb-form', `
        <div class="row between">
          <span>Parede interna</span>
          <button class="switch" id="sb-wall-on" role="switch" aria-checked="false" aria-label="Parede interna" onclick="toggleWall(this.getAttribute('aria-checked') !== 'true')"></button>
        </div>
        <div class="stack" id="sb-wall-box" style="display:none">
          <div class="field">
            <span class="field-label">Espessura</span>
            <div class="row">
              <input class="input" id="sb-wall-thickness" type="number" min="0.02" step="0.01" aria-label="Espessura em metros" oninput="updateWallThickness(this.value)">
              <span class="muted small">metros (para dentro)</span>
            </div>
          </div>
          <div class="field" id="sb-wall-sides-row">
            <span class="field-label">Lados</span>
            <div id="sb-wall-sides"></div>
            <span class="muted small" id="sb-wall-half-hint" style="display:none">Meia parede só em formas de 4 lados.</span>
            <div class="row">
              <button class="btn grow" onclick="setAllWallSides('full')">Todos</button>
              <button class="btn grow" onclick="setAllWallSides('none')">Nenhum</button>
            </div>
          </div>
        </div>
`);
