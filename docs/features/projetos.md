---
aliases: [projetos, projeto, módulo, projeto ativo, desenhando em, sem projeto, galeria do projeto, arquivo do projeto, manifesto]
---
# Projetos

Um projeto agrupa objetos (formas, círculos, portas, réguas, instalações), tem nome, um olho no painel "Projetos" e um arquivo próprio `projeto-<nome>.json`; o `chacara.json` guarda só o manifesto.

## Símbolos de entrada

- `state.projects`, `projectById`, `createProject`, `renameProject`, `deleteProject`
- `state.activeProjectId`, `setActiveProject`, `newObjectFields`, `ensureProjectFor`
- `setSelectedProject`, `moveSelectionToProject`, `adoptOrphanObjects`
- `objectHiddenByProject`, `setBaseVisible`, `projectTagTargets`
- `projectFileName`, `buildProjectData`, `applyProjectData`, `saveTargets`, `saveProject`, `unloadProject`
- `projectChanged`, `changedProjectIds`, `refreshProjectTags`
- `renderProjectPanel`, `renderTargetPicker`, `renderProjectFields`, `renderHiddenNotice`
- `project.gallery`, `addProjectImage`, `openProjectGallery`

## Invariantes

- Todo objeto Futuro tem projeto (`projectAccepts`); um objeto sem projeto é do mapa base.
- Objeto novo vai para o projeto ativo e, com a barra em Ambos, nasce Futuro (`newObjectFields`); sem projeto carregado, `ensureProjectFor` cria "Projeto N" e um aviso oferece trocar o nome.
- Ao carregar, objetos Futuro sem projeto vão para "Sem projeto" (`adoptOrphanObjects`).
- Projeto listado mas não carregado não aceita objetos novos.
- "Remover do mapa" pergunta antes quando o projeto tem alterações não salvas; "Salvar tudo" grava só os projetos alterados.

## Interações

- [persistencia.md](persistencia.md): manifesto e arquivos por projeto passam por `buildSaveData`, `saveToJSON`, `loadListedProjectFiles` e `replaceBaseMap`.
- [camadas.md](camadas.md): `layerVisible` esconde os objetos de projeto oculto e do mapa base desligado (`objectHiddenByProject`).
- [especies.md](especies.md): o arquivo do projeto leva as espécies das suas plantas (`speciesOfShapes`, `mergeProjectSpecies`).
- [fotos.md](fotos.md): a galeria do projeto usa o mesmo visualizador (`showViewer`).
- [painel-lateral.md](painel-lateral.md): seção Projetos, campo Projeto e aviso de projeto oculto são partes do painel.
