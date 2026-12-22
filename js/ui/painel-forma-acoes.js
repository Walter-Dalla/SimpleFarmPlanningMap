// Formulário da forma: medidas, fundir e apagar.
mountUI('sb-form', `
        <div class="row">
          <button class="btn grow" id="btn-measures" aria-pressed="false" title="Mostrar medidas (M)" onclick="toggleMeasures()">Medidas</button>
          <button class="btn grow" id="sb-merge-btn" onclick="enterMergeMode()">Fundir</button>
        </div>
        <span class="muted small" id="sb-measure-hint"></span>
        <span class="muted small" id="sb-merge-hint" style="display:none">Clique na segunda forma para fundir</span>
        <button class="btn danger block" onclick="deleteSelected()">Apagar elemento</button>
`);
