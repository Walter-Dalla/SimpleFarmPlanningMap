// Painel esquerdo: catálogo de espécies (resumo e botão do catálogo).
mountUI('panel-left', `
    <div class="section">
      <div class="section-head"><h2 class="section-title">Espécies</h2></div>
      <div class="row between"><span class="muted" id="species-summary">Nenhuma espécie cadastrada</span><button class="btn" id="btn-species-catalog" onclick="openSpeciesCatalog()">Abrir catálogo</button></div>
    </div>
`);
