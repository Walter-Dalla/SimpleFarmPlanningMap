# Glossário

Nome de negócio (README e interface) ↔ identificador no código. Semeado a partir do código; o dono completa.

## Formas

| Negócio | Código | Evite / nota |
|---|---|---|
| Forma | `findShapeById`, `findSelected`, `state.selectedId` | polígono ou círculo; o retorno é `{ type, shape }` |
| Polígono | `state.polygons`, `createPolygon`, `drawPolygon` | sem campo `type` |
| Círculo | `state.circles`, `createCircle`, `drawCircle` | tem `type: 'circle'` |
| Vértice | `vertices`, `enterVertexEdit`, `state.vertexDrag` | ferramenta `editVertices` |
| Nome | `label` | a interface mostra "Nome" |
| Categoria | `category`, `CATEGORY_DEFAULTS`, `CATEGORY_LABELS` | valores `construcao`, `arvore`, `arvore_frutifera`, `plantio` |
| Status | `status` | valores `existe`, `projeto`, `em_construcao` |
| Camada | `tab` | valores `atual`, `futuro` |
| Fusão | `mergeSelectedWith`, `computePolygonUnion`, `state.mergeMode` | botão "Fundir" |

## Mapa

| Negócio | Código | Evite / nota |
|---|---|---|
| Grade | `state.gridCols`, `state.gridRows`, `applyGridSize`, `drawGridLines` | |
| Célula | `CELL_PX`, `snapToGrid`, `cellToWorld` | 30 cm reais; o fator `0.3` é literal no código |
| Ferramenta | `state.tool`, `setTool` | valores `select`, `draw`, `drawCircle`, `pan`, `editVertices` |
| Zoom | `zoomAt`, `MIN_ZOOM`, `MAX_ZOOM` | |
| Mover mapa | `state.pan`, `state.panX`, `state.panY` | "pan" na interface |
| Ajustar vista | `fitView` | |
| Filtro de camadas | `state.activeLayers`, `setLayerMode`, `toggleLayer`, `layerVisible` | "Ambos / Atual / Futuro" na barra superior e um olho por grupo (Construção, Árvores) em "Mostrar no mapa" |
| Satélite | `state.satellite`, `loadSatelliteImage`, `removeSatellite`, `drawSatellite` | |
| Bordas rotuladas | `drawBorderLabels` | nomes de ruas e vizinhos fixos no código |
| Painel lateral | `renderSidebar`, `updateSelected` | |
| Legenda | `updateLegend` | |

## Persistência

| Negócio | Código | Evite / nota |
|---|---|---|
| Salvar | `saveToJSON`, `buildSaveData` | |
| Carregar | `loadFromJSON`, `deserializeState` | |
| Recarregar JSON | `reloadFromJSONFile`, `normalizeForHash`, `simpleHash` | compara com o `localStorage` antes de carregar |
| Autosave | `scheduleAutosave`, `restoreFromLocalStorage` | chave `chacara_autosave` |
| Arquivo padrão | `tryLoadDefaultFile` | `chacara.json`, só por HTTP |

## Armadilhas

| No código | Significa | Por quê |
|---|---|---|
| `tab` | a Camada da forma (Atual ou Futuro) | o nome vem dos antigos botões `tab-atual` e `tab-futuro`, não de uma aba de interface |
| `state.activeLayers` | quatro filtros de visibilidade: duas camadas (`atual`, `futuro`) e dois grupos de categoria (`construcao`, `arvores`) | a forma aparece se a camada dela estiver ligada E o grupo dela também (Plantio segue só a camada); regra única em `layerVisible` |
| `construcao` | a categoria Construção, e também a chave de filtro em `activeLayers` | o status "Em construção" é outro valor: `em_construcao` |
| `radius` | raio do círculo em células | metros = células × 0,3; o painel converte ao ler e ao gravar |
| `vertices` | pontos do polígono em células da grade | pixels de mundo = células × `CELL_PX` |
