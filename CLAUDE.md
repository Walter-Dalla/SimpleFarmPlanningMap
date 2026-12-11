# Mapa da Chácara

Editor 2D em canvas para mapear e planejar um terreno (grade de 30 cm por célula). HTML + CSS + JS puro: sem dependências, sem build, sem Node.

## Onde fica cada coisa

- `index.html`: página única; barra superior, trilho de ferramentas, painéis esquerdo ("Mostrar no mapa") e direito ("Elemento selecionado"), rodapé e a ordem de carga dos scripts. O `README.md` ainda a chama de `mapa_chacara.html`.
- `css/style.css`: estilos da interface.
- `js/`: um arquivo por camada, todos globais (sem módulos); um símbolo só existe para os scripts carregados depois dele em `index.html`.
  - `state.js`: constantes e o objeto `state` (fonte única do estado).
  - `coords.js`: canvas, conversões tela/mundo/célula, zoom, pan.
  - `render.js`: todo o desenho no canvas.
  - `hitTest.js`, `shapes.js`, `merge.js`: clique em formas, CRUD de polígonos e círculos, fusão de formas.
  - `tools.js`, `events.js`: ferramenta ativa, camadas visíveis, mouse e teclado.
  - `sidebar.js`, `satellite.js`, `persistence.js`: painel lateral, foto de satélite, salvar/carregar.
  - `main.js`: inicialização.

## Rodar e testar

- Rodar: abrir `index.html` no navegador, ou `python -m http.server 8080` na raiz (necessário para o auto-carregamento de `./chacara.json`).
- Testes: não há suíte; a verificação é manual no navegador.
- `./chacara.json` é dado do usuário, gerado pelo app e ignorado pelo git.

## Docs

- `README.md`: uso, atalhos e formato do arquivo salvo; ler antes de mudar comportamento visível.
- `docs/GLOSSARY.md`: nome de negócio ↔ identificador no código; ler antes de nomear ou procurar um conceito.
- `docs/features/README.md`: mapa de features; ler para achar os símbolos de entrada de uma área.
