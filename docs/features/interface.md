---
aliases: [interface, fragmentos, js/ui, diálogo, confirmação, aviso, toast, esc, atalhos, barra superior, rodapé]
---
# Fragmentos de interface e diálogos

O `index.html` é só esqueleto; cada parte da tela é um fragmento em `js/ui/` montado por `mountUI` antes dos scripts de lógica. Diálogos de confirmação, avisos e a regra do Esc são compartilhados.

## Símbolos de entrada

- `mountUI`
- `askConfirm`, `dialogOpen`, `showToast`, `closeToast`
- `registerEscape`, `overlayOpen`, `escapeHtml`
- `openShortcuts`, `closeShortcuts`

## Invariantes

- Todos os scripts dividem um escopo global: um nome repetido substitui o anterior sem erro.
- Handler inline de fragmento chama uma função global; texto do dono entra por `textContent` ou `escapeHtml`.
- Esc fecha o último elemento aberto registrado em `registerEscape`; com um diálogo ou sobreposição aberta, os atalhos do mapa não rodam.
- Nada de `confirm()`/`prompt()` do navegador nas telas novas: `askConfirm` e `showToast`.

## Interações

- [painel-lateral.md](painel-lateral.md): as partes do painel se registram com `registerSidebarPart`.
- [projetos.md](projetos.md), [especies.md](especies.md), [fotos.md](fotos.md): usam `askConfirm`, `showToast` e `registerEscape`.
