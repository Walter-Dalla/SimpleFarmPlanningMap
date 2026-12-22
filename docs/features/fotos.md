---
aliases: [fotos, foto, marcador de foto, camada fotos, visualizador, ferramenta foto, imagem, galeria]
---
# Fotos no mapa

Marcadores de foto em pontos do mapa (ferramenta Foto, tecla F); cada marcador tem várias fotos com legenda e data, vistas num visualizador à direita do mapa.

## Símbolos de entrada

- `state.photos`, `createPhotoMarker`, `placePhotoAt`, `deletePhotoMarker`
- `state.images`, `readPhotoFile`, `reduceImage`, `PHOTO_MAX_PX`, `pruneImages`
- `drawPhotoMarkers`, `photoMarkerLook`, `photoHitTest`
- `showViewer`, `openPhotoViewer`, `setViewerField`, `parsePhotoDate`
- `state.activeLayers.fotos`

## Invariantes

- Imagens reduzidas na importação até `PHOTO_MAX_PX`; o autosave descarta imagens se não couberem, e o marcador mostra "Foto não disponível".
- Marcadores não seguem projetos nem o olho do mapa base, só a camada Fotos.
- Pressionar um marcador não muda a seleção de formas; Esc fecha o visualizador, salvo com um diálogo aberto por cima.
- Data digitada como `dd/mm/aaaa`; data impossível é recusada e a guardada fica.
- `images` não entra no desfazer; `pruneImages` só remove imagens que nenhuma seção referencia.

## Interações

- [projetos.md](projetos.md): a galeria do projeto reusa `showViewer`.
- [camadas.md](camadas.md): linha Fotos em "Mostrar no mapa".
- [persistencia.md](persistencia.md): chaves `photos` e `images` registradas com `registerDocSection`.
