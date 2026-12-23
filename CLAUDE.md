# Mapa da Chácara

Editor 2D em canvas para mapear e planejar um terreno (grade de 10 cm por célula). HTML + CSS + JS puro: sem dependências, sem build, sem Node.

## Onde fica cada coisa

- `index.html`: esqueleto da página (`topbar`, painéis, palco, `statusbar`, `overlays`) e a ordem de carga dos scripts; a marcação mora nos fragmentos de `js/ui/`.
- `js/ui/`: fragmentos de interface (`topo.js`, `esquerda-*.js`, `palco-*.js`, `painel-*.js`, `rodape.js`, `atalhos.js`, `avisos.js`, …), montados por `mountUI` (`js/ui/mount.js`) antes dos scripts de lógica.
- `css/style.css`: tokens e base da interface; `css/projetos.css`, `css/especies.css`, `css/fotos.css`: uma folha por feature (seções 4-6 de `design/novo.css`).
- `design/`: mockups de referência (não carregados pelo app).
- `js/`: um arquivo por camada, todos globais (sem módulos); um símbolo só existe para os scripts carregados depois dele em `index.html`.
  - `state.js`: constantes e o objeto `state` (fonte única do estado).
  - `coords.js`: canvas, conversões tela/mundo/célula, zoom, pan.
  - `render.js`: todo o desenho no canvas.
  - `hitTest.js`, `shapes.js`, `merge.js`: clique em formas, CRUD de polígonos e círculos, fusão de formas.
  - `tools.js`, `events.js`: ferramenta ativa, camadas visíveis, mouse e teclado.
  - `sidebar.js`, `satellite.js`, `persistence.js`: painel lateral (partes por `registerSidebarPart`), foto de satélite, salvar/carregar (seções do documento por `registerDocSection`, manifesto e arquivos por projeto).
  - `dialogs.js`: diálogo de confirmação, avisos (toasts) e a regra do Esc.
  - `projects.js`, `projects-ui.js`: projetos (modelo, regra Futuro → projeto, arquivo próprio, galeria) e suas telas.
  - `species.js`, `species-ui.js`: catálogo de espécies, aba Planta, cartão da planta.
  - `photos.js`, `photo-viewer.js`: marcadores de foto, imagens e o visualizador (também da galeria).
  - `main.js`: inicialização.

## Rodar e testar

- Rodar: abrir `index.html` no navegador, ou `python -m http.server 8080` na raiz (necessário para o auto-carregamento de `./chacara.json`).
- Testes: `python3 tests/run.py [nome…]` roda a suíte no navegador (Node 22 e um Chromium; formato no cabeçalho do arquivo) e `python3 check_globals.py` confere nomes globais e nomes citados nos docs. O CI roda os dois em cada PR.
- `./chacara.json` é dado do usuário, gerado pelo app e ignorado pelo git.

## Docs

- `README.md`: uso, atalhos e formato do arquivo salvo; ler antes de mudar comportamento visível.
- `docs/GLOSSARY.md`: nome de negócio ↔ identificador no código; ler antes de nomear ou procurar um conceito.
- `docs/features/README.md`: mapa de features; ler para achar os símbolos de entrada de uma área.
