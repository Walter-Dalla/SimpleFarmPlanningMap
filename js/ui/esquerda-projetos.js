// Painel esquerdo: projetos (lista montada por renderProjectPanel, em js/projects-ui.js).
mountUI('panel-left', `
    <div class="section" id="pj-section">
      <div class="section-head"><h2 class="section-title">Projetos</h2><button class="icon-btn" id="pj-new" onclick="newProjectFromPanel()" aria-label="Novo projeto" title="Novo projeto"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"></path></svg></button></div>
      <ul class="pj-list" id="pj-list"></ul>
      <div class="empty" id="pj-empty"><span class="empty-title">Nenhum projeto</span><span class="muted small">Um projeto agrupa o que você planeja construir ou plantar. Ele pode ser ligado e desligado sobre o mapa base.</span></div>
      <div class="row pj-actions"><button class="btn primary grow" id="pj-new-btn" onclick="newProjectFromPanel()">Novo projeto</button><button class="btn grow" id="pj-load-btn" onclick="triggerLoadProject()">Carregar…</button></div>
    </div>
`);
