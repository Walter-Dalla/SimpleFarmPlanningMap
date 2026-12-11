// Painel esquerdo: tamanho da grade.
mountUI('panel-left', `
    <div class="section" id="sb-section-grade">
      <h2 class="section-title">Grade (10cm/célula)</h2>
      <div class="row">
        <label class="field">
          <span class="field-label">Colunas</span>
          <input class="input" id="grid-cols" type="number" value="400" min="10" max="6000" oninput="updateGridHint()">
        </label>
        <label class="field">
          <span class="field-label">Linhas</span>
          <input class="input" id="grid-rows" type="number" value="500" min="10" max="6000" oninput="updateGridHint()">
        </label>
      </div>
      <button class="btn" onclick="applyGridSize()">Aplicar</button>
      <span class="muted small" id="grid-size-hint">40.0m × 50.0m ≈ 2000m²</span>
    </div>
`);
