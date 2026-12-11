// Diálogo com todos os atalhos.
mountUI('overlays', `
<div id="shortcuts" style="display:none" onclick="if (event.target === this) closeShortcuts()">
  <div class="card dialog" role="dialog" aria-modal="true" aria-labelledby="shortcuts-title">
    <h3 class="dialog-title" id="shortcuts-title">Atalhos</h3>
    <ul class="shortcut-list">
      <li><b>S</b> Selecionar · <b>D</b> Polígono · <b>C</b> Círculo · <b>R</b> Régua · <b>O</b> Porta · <b>T</b> Instalação · <b>F</b> Foto · <b>Espaço</b> Mover</li>
      <li><b>Scroll</b> Zoom · <b>Del</b> Apagar · <b>Shift+clique / Shift+arrastar</b> selecionar várias</li>
      <li><b>2× clique</b> Fechar polígono/traçado · <b>← →</b> Girar 90° · <b>M</b> Medidas · <b>Esc</b> Cancelar</li>
      <li><b>Ctrl+Z</b> Desfazer · <b>Ctrl+Y</b> Refazer · <b>Ctrl+C</b> Duplicar · <b>Ctrl+S</b> Salvar</li>
    </ul>
    <div class="row end"><button class="btn" id="btn-shortcuts-close" onclick="closeShortcuts()">Fechar</button></div>
  </div>
</div>
`);
