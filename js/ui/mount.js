// Monta um pedaço da interface: acrescenta o HTML ao fim do elemento pai.
// Os arquivos de js/ui/ carregam antes da lógica, na ordem em que aparecem na tela.
function mountUI(parentId, html) { document.getElementById(parentId).insertAdjacentHTML('beforeend', html); }
