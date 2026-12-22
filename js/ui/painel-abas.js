// Painel direito: abas Elemento e Planta (só com uma planta selecionada).
mountUI('sb-polygon', `
      <div class="seg full" id="sb-tabs" role="tablist" style="display:none"><button class="seg-btn" id="sb-tab-elemento" role="tab" aria-selected="true" onclick="setPlantTab(false)">Elemento</button><button class="seg-btn" id="sb-tab-planta" role="tab" aria-selected="false" onclick="setPlantTab(true)">Planta</button></div>
`);
