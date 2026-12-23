// Bloqueio da leitura da pasta (blockEditing, em js/persistence.js); diálogo de confirmação (askConfirm) e coluna de avisos (showToast), com a lógica em js/dialogs.js.
mountUI('overlays', `
<div class="overlay is-quiet" id="loading" style="display:none"><div class="card dialog" id="loading-card" role="status" style="display:none"><h3 class="dialog-title">Lendo os arquivos da pasta…</h3><p>O mapa abre quando a leitura terminar. Se demorar demais, recarregue a página.</p></div></div>
<div class="overlay" id="dialog" style="display:none">
  <div class="card dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title">
    <h3 class="dialog-title" id="dialog-title"></h3>
    <p id="dialog-text"></p>
    <div class="row end"><button class="btn" id="dialog-cancel">Cancelar</button><button class="btn" id="dialog-ok"></button></div>
  </div>
</div>
<div id="toasts"></div>
`);
