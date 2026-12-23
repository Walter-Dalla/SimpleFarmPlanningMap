// ── DIÁLOGOS E AVISOS ──
// Confirmação modal (askConfirm), avisos no pé da tela (showToast), a regra
// única do Esc (registerEscape) e o escape de texto digitado pelo dono (escapeHtml).
// A marcação mora em js/ui/avisos.js.

// Texto digitado pelo dono, pronto para entrar num innerHTML
function escapeHtml(text) {
  if (typeof text !== 'string') return '';
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// Algum diálogo modal (elemento .overlay) está na tela?
function overlayOpen() {
  for (const el of document.querySelectorAll('.overlay')) {
    if (el.getClientRects().length > 0) return true;
  }
  return false;
}

// ── Esc ──
// Cada janela que fecha com Esc registra o par (está aberta?, fechar). Esc fecha
// a última registrada que está aberta e não chega aos atalhos do mapa.
const escapePairs = [];

function registerEscape(isOpen, close) {
  escapePairs.push({ isOpen, close });
}

document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  for (let i = escapePairs.length - 1; i >= 0; i--) {
    if (!escapePairs[i].isOpen()) continue;
    escapePairs[i].close();
    e.stopImmediatePropagation();
    e.preventDefault();
    return;
  }
}, true);

// ── Confirmação ──
let dialogResolve = null;     // resolve da Promise do diálogo aberto
let dialogReturnFocus = null; // quem tinha o foco antes de abrir

function dialogOpen() {
  return document.getElementById('dialog').style.display !== 'none';
}

// Pergunta sim/não. Resolve true no botão de confirmar; false em Cancelar,
// Esc ou clique fora do cartão. Um diálogo por vez: abrir outro responde false ao anterior.
function askConfirm({ title, text, ok, cancel, danger } = {}) {
  if (dialogOpen() || dialogResolve) closeDialog(false);
  const okBtn = document.getElementById('dialog-ok');
  const cancelBtn = document.getElementById('dialog-cancel');
  const textEl = document.getElementById('dialog-text');
  document.getElementById('dialog-title').textContent = title || '';
  textEl.textContent = text || '';
  textEl.style.display = text ? '' : 'none';
  okBtn.textContent = ok || 'OK';
  cancelBtn.textContent = cancel || 'Cancelar';
  okBtn.classList.toggle('primary', !danger);
  okBtn.classList.toggle('danger-solid', !!danger);
  dialogReturnFocus = document.activeElement;
  document.getElementById('dialog').style.display = '';
  cancelBtn.focus();
  return new Promise(resolve => { dialogResolve = resolve; });
}

function closeDialog(answer) {
  const resolve = dialogResolve;
  const back = dialogReturnFocus;
  dialogResolve = null;
  dialogReturnFocus = null;
  document.getElementById('dialog').style.display = 'none';
  if (back && back !== document.body && document.contains(back) && typeof back.focus === 'function') back.focus();
  if (resolve) resolve(answer);
}

(function ligarDialogo() {
  const dialog = document.getElementById('dialog');
  const cancel = document.getElementById('dialog-cancel');
  const ok = document.getElementById('dialog-ok');
  cancel.addEventListener('click', () => closeDialog(false));
  ok.addEventListener('click', () => closeDialog(true));
  dialog.addEventListener('click', e => { if (e.target === dialog) closeDialog(false); });
  // modal: Tab e Shift+Tab só alternam entre os dois botões
  dialog.addEventListener('keydown', e => {
    if (e.key !== 'Tab') return;
    e.preventDefault();
    (document.activeElement === cancel ? ok : cancel).focus();
  });
  registerEscape(dialogOpen, () => closeDialog(false));
})();

// ── Avisos (toasts) ──
// Ficam até o dono agir: não somem sozinhos. Um id já na tela é substituído.
const TOAST_CLOSE_ICON = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"></path></svg>';

function showToast({ id, title, text, warn, input, dismiss, actions } = {}) {
  const el = document.createElement('div');
  el.className = 'card toast' + (warn ? ' warn' : '');
  el.id = 'toast-' + id;

  const titleEl = document.createElement(dismiss ? 'span' : 'div');
  titleEl.className = 'toast-title';
  titleEl.textContent = title || '';
  let textEl = null;
  if (text) {
    textEl = document.createElement('span');
    textEl.className = 'muted small';
    textEl.textContent = text;
  }
  if (dismiss) {
    const head = document.createElement('div');
    head.className = 'row between';
    const close = document.createElement('button');
    close.className = 'icon-btn';
    close.setAttribute('aria-label', 'Dispensar');
    close.innerHTML = TOAST_CLOSE_ICON;
    close.addEventListener('click', () => closeToast(id));
    head.append(titleEl, close);
    el.append(head);
    if (textEl) el.append(textEl);
  } else if (textEl) {
    const head = document.createElement('div');
    head.append(titleEl, textEl);
    el.append(head);
  } else {
    el.append(titleEl);
  }

  let inputEl = null;
  if (input !== undefined && input !== null) {
    inputEl = document.createElement('input');
    inputEl.className = 'input';
    inputEl.type = 'text';
    inputEl.value = String(input);
    inputEl.setAttribute('aria-label', title || '');
    el.append(inputEl);
  }

  if (actions && actions.length) {
    const row = document.createElement('div');
    row.className = 'row end';
    actions.forEach(a => {
      const b = document.createElement('button');
      b.className = 'btn' + (a.primary ? ' primary' : '');
      b.textContent = a.label || '';
      b.addEventListener('click', () => {
        const value = inputEl ? inputEl.value : undefined;
        closeToast(id);
        if (typeof a.onClick === 'function') a.onClick(value);
      });
      row.append(b);
    });
    el.append(row);
  }

  const old = document.getElementById('toast-' + id);
  if (old) old.replaceWith(el);
  else document.getElementById('toasts').append(el);
}

function closeToast(id) {
  const el = document.getElementById('toast-' + id);
  if (el) el.remove();
}
