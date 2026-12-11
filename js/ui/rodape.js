// Rodapé: atalhos principais e coordenada do cursor.
mountUI('statusbar', `
  <span><b>S</b> Selecionar · <b>D</b> Polígono · <b>C</b> Círculo · <b>R</b> Régua · <b>O</b> Porta · <b>T</b> Instalação · <b>F</b> Foto · <b>Espaço</b> Mover · <button class="link" id="btn-shortcuts" onclick="openShortcuts()">Todos os atalhos</button></span>
  <span><span id="coord-display">—</span> · <span id="terrain-hint"></span></span>
`);
