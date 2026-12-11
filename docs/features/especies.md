---
aliases: [espécies, espécie, catálogo de espécies, planta, aba planta, taxonomia, nome científico, cartão da planta]
---
# Espécies

Catálogo de espécies (nome popular, científico, família, tipo, notas) ligado às plantas por `speciesId`; aparece na aba Planta, no diálogo para várias plantas, na seção Espécies e num cartão sobre a planta.

## Símbolos de entrada

- `state.species`, `createSpecies`, `updateSpecies`, `deleteSpecies`, `speciesById`, `speciesByName`
- `isPlantShape`, `speciesShapes`, `speciesCount`
- `state.plantTab`, `renderPlantPanel`, `setSelectionSpecies`
- `renderSpeciesSummary`, `openSpeciesCatalog`, `renderSpeciesCatalog`
- `hoverCardData`, `showHoverCardAt`, `HOVER_CARD_DELAY`
- `speciesOfShapes`, `mergeProjectSpecies`

## Invariantes

- Só plantas (`isPlantShape`: Árvore, Árvore frutífera, Plantio) têm espécie.
- Nome popular único, comparado sem caixa, acentos e espaços (`projectNameKey`).
- Apagar espécie em uso avisa antes; as plantas perdem o `speciesId`.
- O cartão segue o objeto do topo sob o ponteiro; se não for planta, some.
- Ao carregar um projeto, espécie de mesmo id vence; senão, a de mesmo nome é reaproveitada; senão, entra no catálogo (`mergeProjectSpecies`).

## Interações

- [formas.md](formas.md): `speciesId` entra em `SHAPE_EXTRA_FIELDS`.
- [painel-lateral.md](painel-lateral.md): aba Planta, "Definir espécie…" da seleção múltipla e seção Espécies são partes do painel.
- [projetos.md](projetos.md): o arquivo do projeto carrega as espécies usadas.
- [persistencia.md](persistencia.md): chave `species` registrada com `registerDocSection`.
