// Painel direito: aviso de elemento selecionado cujo projeto (ou o mapa base) está oculto.
mountUI('sb-polygon', `
      <div class="notice" id="sb-hidden-notice" style="display:none"><span id="sb-hidden-text"></span><span><button class="btn" id="sb-hidden-show" onclick="showHiddenSelectionOwner()">Mostrar projeto</button></span></div>
`);
