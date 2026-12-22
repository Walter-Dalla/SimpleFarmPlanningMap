// Diálogo de confirmação (askConfirm) e a coluna de avisos (showToast); a lógica fica em js/dialogs.js.
mountUI('overlays', `
<div class="overlay" id="dialog" style="display:none">
  <div class="card dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title">
    <h3 class="dialog-title" id="dialog-title"></h3>
    <p id="dialog-text"></p>
    <div class="row end"><button class="btn" id="dialog-cancel">Cancelar</button><button class="btn" id="dialog-ok"></button></div>
  </div>
</div>
<div id="toasts"></div>
`);
