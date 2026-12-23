---
aliases: [satélite, foto de satélite, imagem de fundo, opacidade]
---
# Foto de satélite

Carrega uma imagem como fundo do mapa, esticada sobre a grade, com opacidade e visibilidade ajustáveis.

## Símbolos de entrada

- `triggerSatellite`, `loadSatelliteImage`, `removeSatellite`
- `drawSatellite`, `satelliteShown`
- `state.satellite`

## Interações

- [camadas.md](camadas.md): enquanto a foto aparece (`satelliteShown`), `drawDoor` põe um contorno claro nas portas.
- [grade-e-vista.md](grade-e-vista.md): a imagem ocupa a área da grade e é desenhada dentro de `render`.
- [persistencia.md](persistencia.md): a imagem vai em base64 (`dataUrl`) no arquivo salvo; o autosave a descarta quando o `localStorage` estoura a cota.
