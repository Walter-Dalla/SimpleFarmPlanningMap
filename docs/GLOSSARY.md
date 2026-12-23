# Glossário

Nome de negócio (README e interface) ↔ identificador no código. Semeado a partir do código; o dono completa.

## Formas

| Negócio | Código | Evite / nota |
|---|---|---|
| Forma | `findShapeById`, `findSelected`, `state.selectedId` | polígono ou círculo; o retorno é `{ type, shape }` |
| Polígono | `state.polygons`, `createPolygon`, `drawPolygon` | sem campo `type` |
| Círculo | `state.circles`, `createCircle`, `drawCircle` | tem `type: 'circle'` |
| Vértice | `vertices`, `state.vertexDrag` | arrastado com a ferramenta `select` |
| Nome | `label` | a interface mostra "Nome" |
| Categoria | `category`, `CATEGORY_DEFAULTS`, `CATEGORY_LABELS` | valores `construcao`, `arvore`, `arvore_frutifera`, `plantio` |
| Camada | `tab` | valores `atual`, `futuro`; também em portas e instalações (sem o campo = Atual); réguas não têm |
| Fusão | `mergeSelectedWith`, `computePolygonUnion`, `state.mergeMode` | botão "Fundir" |

## Mapa

| Negócio | Código | Evite / nota |
|---|---|---|
| Grade | `state.gridCols`, `state.gridRows`, `applyGridSize`, `drawGridLines` | |
| Limites da grade | `GRID_MIN`, `GRID_MAX`, `gridSizeValue`, `gridSizeFromFields` | 10 a 6000 células; valor inválido volta ao padrão |
| Célula | `CELL_M`, `CELL_PX`, `snapToGrid`, `cellToWorld` | 10 cm reais (`CELL_M = 0.1`) |
| Ferramenta | `state.tool`, `setTool` | valores `select`, `draw`, `drawCircle`, `ruler`, `door`, `utility`, `photo`, `pan` |
| Zoom | `zoomAt`, `MIN_ZOOM`, `MAX_ZOOM` | |
| Mover mapa | `state.pan`, `state.panX`, `state.panY` | "pan" na interface |
| Ajustar vista | `fitView` | |
| Filtro de camadas | `state.activeLayers`, `setLayerMode`, `toggleLayer`, `layerVisible` | "Ambos / Atual / Futuro" na barra superior e um olho por grupo (Construção, Árvores, Réguas, Instalações, Portas, Fotos) em "Mostrar no mapa"; `utilityIsVisible` para instalações |
| Seleção escondida | `hiddenSelectionReason`, `hiddenSelected`, `renderHiddenNotice` | o elemento segue selecionado (Del ainda apaga); com um só, o painel oferece mostrar; com vários, os ocultos se movem junto e o botão os tira da seleção |
| Satélite | `state.satellite`, `loadSatelliteImage`, `removeSatellite`, `drawSatellite`, `satelliteShown` | `satelliteShown`: visível, com imagem e opacidade acima de 0 |
| Contorno da porta | `DOOR_HALO_COLOR`, `DOOR_HALO_PX`, `drawDoor` | claro, só enquanto a foto de satélite aparece |
| Bordas rotuladas | `drawBorderLabels` | nomes de ruas e vizinhos fixos no código |
| Painel lateral | `renderSidebar`, `updateSelected` | |
| Legenda | `updateLegend` | |

## Persistência

| Negócio | Código | Evite / nota |
|---|---|---|
| Salvar | `saveToJSON`, `buildSaveData` | |
| Carregar | `loadFromJSON`, `deserializeState` | |
| Recarregar JSON | `reloadFromJSONFile`, `normalizeForHash`, `simpleHash` | compara com o `localStorage` antes de carregar; projeto ativo e olhos são vista e ficam fora da comparação |
| Autosave | `scheduleAutosave`, `restoreFromLocalStorage` | chave `chacara_autosave` |
| Autosave reduzido | `reduced`, `satelliteReduced`, `satelliteKept`, `slimAutosaveData`, `allImagesPresent`, `_satelliteUnknown` | `reduced`: sem satélite ou sem alguma imagem; `satelliteReduced`: só o satélite; as duas só no `localStorage`; sem nenhuma marca conta como reduzido |
| Arquivo padrão | `tryLoadDefaultFile`, `loadDefaultFile` | `chacara.json`, só por HTTP |
| Bloqueio da leitura | `blockEditing` | na abertura por HTTP nada pode ser editado enquanto a pasta é lida; o cartão aparece depois de 1 s |
| Alterações locais ou arquivos da pasta | `askLocalOrFolder`, `applyLocalAutosave`, `applyLocalView`, `sameSatelliteImage`, `_autosaveHeld` | pergunta na abertura quando o autosave é mais novo que a pasta e diferente dela (só a vista diferente não pergunta: fica a do navegador); nada é aplicado nem gravado até a resposta |

## Armadilhas

| No código | Significa | Por quê |
|---|---|---|
| `tab` | a Camada da forma (Atual ou Futuro) | o nome vem dos antigos botões `tab-atual` e `tab-futuro`, não de uma aba de interface |
| `state.activeLayers` | filtros de visibilidade: duas camadas (`atual`, `futuro`), dois grupos de categoria (`construcao`, `arvores`) e as camadas de objetos (`reguas`, `instalacoes`, `portas`, `fotos`) | a forma aparece se a camada dela estiver ligada E o grupo dela também (Plantio segue só a camada); regra única em `layerVisible` |
| `construcao` | a categoria Construção, e também a chave de filtro em `activeLayers` | o mesmo nome nos dois lugares |
| `radius` | raio do círculo em células | metros = células × 0,1 (`CELL_M`); o painel converte ao ler e ao gravar |
| `vertices` | pontos do polígono em células da grade | pixels de mundo = células × `CELL_PX` |

## Projetos, espécies e fotos

| Negócio | Código | Evite / nota |
|---|---|---|
| Projeto | `state.projects`, `projectId`, `createProject`, `projectById` | módulo = um arquivo `projeto-<nome>.json` = um olho; todo objeto Futuro tem projeto |
| Projeto ativo ("Desenhando em") | `state.activeProjectId`, `setActiveProject`, `newObjectFields` | objeto novo vai para ele; com a barra em Ambos nasce Futuro |
| Sem projeto | `adoptOrphanObjects` | projeto automático para objetos Futuro órfãos ao carregar |
| Mapa base | `state.baseVisible`, `setBaseVisible` | objetos sem projeto; o olho é vista, não é salvo |
| Manifesto | `projects` em `chacara.json`, `buildSaveData` | só `id, name, file, visible` por projeto |
| Arquivo do projeto | `buildProjectData`, `applyProjectData`, `saveTargets` | `kind: 'project'`; "Salvar tudo" grava só os alterados |
| Alterado | `projectChanged`, `changedProjectIds` | cache recalculado 300 ms após a edição |
| Seção do documento | `registerDocSection`, `onDocChange` | cada parte nova entra no salvar e no desfazer por aqui |
| Recarregar / Carregar | `replaceBaseMap` | pergunta antes de descartar projeto alterado |
| Espécie | `state.species`, `speciesId`, `createSpecies`, `speciesById` | catálogo; nome popular único (ignora caixa, acento e espaços) |
| Planta | `isPlantShape`, `state.plantTab` | categorias `arvore`, `arvore_frutifera`, `plantio`; aba Planta |
| Cartão da planta | `hoverCardData`, `showHoverCardAt` | aparece após 400 ms com o mouse parado |
| Marcador de foto | `state.photos`, `createPhotoMarker`, `placePhotoAt` | ferramenta Foto (F); camada Fotos |
| Imagem | `state.images`, `reduceImage`, `pruneImages` | no máximo 1600 px; o autosave descarta se não couber |
| Visualizador | `showViewer`, `openPhotoViewer`, `setViewerField` | cartão à direita do mapa, não modal |
| Galeria do projeto | `project.gallery`, `openProjectGallery`, `addProjectImage` | mesmo visualizador; imagens no arquivo do projeto |
| Diálogo / aviso | `askConfirm`, `showToast`, `registerEscape` | sem `confirm()`/`prompt()` do navegador |
