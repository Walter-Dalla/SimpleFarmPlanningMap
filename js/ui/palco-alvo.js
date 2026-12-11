// Palco: "Desenhando em", o projeto ativo, e o menu para trocá-lo (lógica em js/projects-ui.js).
mountUI('canvas-wrap', `
    <button class="card target" id="target" onclick="toggleTargetMenu()" title="Trocar o projeto ativo" aria-haspopup="menu" aria-expanded="false"><span class="muted">Desenhando em</span><span class="target-name" id="target-name">Mapa base</span><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"></path></svg></button>
    <div class="card menu" id="target-menu" role="menu" style="display:none"></div>
`);
