# Mapa da Chácara

Ferramenta 2D para mapear e planejar uma propriedade agrícola de **50m × 40m** (~2000m²).
Abre direto no navegador via `file://`, sem instalação ou build.

---

## Motivação

Precisava de um software simples para mapear as melhorias que quero fazer no meu terreno de chácara. Tudo que encontrei era pago, complexo, ou não atendia pelo excesso de funcionalidades desnecessárias. Resolvi fazer algo que me ajuda de verdade.

Deixo aqui como open source para quem tiver a mesma necessidade.

> Este projeto não é portfólio, não tem pretensão de ser grandioso — é só uma ferramenta simples e funcional.

---

## Como usar

Abra `index.html` no Chrome ou Firefox. Nenhum servidor necessário.

Para levar o mapa num arquivo só, use `mapa-chacara.html`: ele é gerado por `python3 build.py`, que embute o CSS e os scripts numa única página.

> **Nota:** o auto-carregamento de `chacara.json` na inicialização requer um servidor HTTP local (ex: `python -m http.server 8080`). Abrir via `file://` funciona normalmente para todas as outras funcionalidades; os dados são restaurados do `localStorage`.

---

## Interface

- **Barra superior**: **Ambos / Atual / Futuro**, desfazer, refazer, **Recarregar JSON**, **Carregar** e **Salvar**.
- **Painel esquerdo**: **Mostrar no mapa** (Construção, Árvores, Réguas, Instalações, com a contagem de cada grupo), **Satélite**, **Grade** e **Legenda**.
- **Mapa**: ferramentas no trilho à esquerda; zoom e **Ajustar** no canto inferior direito.
- **Painel direito**: **Elemento selecionado**, com as propriedades do que está selecionado.
- **Rodapé**: atalhos das ferramentas, **Todos os atalhos**, coordenadas do cursor e tamanho do terreno.

---

## Grade

- Cada célula = **30cm × 30cm** (real)
- Tamanho padrão: **167 × 133 células** = 50,1m × 39,9m
- Bordas rotuladas: Rua Adolfo Germano Rogge (frente), Vizinho Campo de Futebol (fundo), Rua Nalim Sobrinho (esq.), Vizinho Chiquinho (dir.)
- Altere colunas/linhas na seção **Grade** do painel esquerdo → **Aplicar**

---

## Ferramentas

| Tecla | Ação |
|-------|------|
| `S` | Selecionar / mover polígonos |
| `D` | Desenhar novo polígono |
| `P` ou `Espaço` | Mover mapa (pan) |
| `Scroll` | Zoom (cursor fixo) |
| `Del` | Apagar polígono selecionado |
| `Esc` | Cancelar desenho / deselecionar |
| `Ctrl+S` | Salvar arquivo |

---

## Desenhar um polígono

1. Pressione `D` ou clique **Desenhar**
2. Clique para adicionar vértices (snappado na grade)
3. Feche com **duplo-clique** ou clicando perto do primeiro vértice (círculo laranja aparece)
4. Polígono criado → painel direito abre para editar

---

## Propriedades do polígono

Cada polígono possui:

| Campo | Opções |
|-------|--------|
| **Nome** | Texto livre (aparece no mapa) |
| **Categoria** | Construção, Árvore, Árvore Frutífera, Plantio |
| **Status** | Existe (linha sólida), Projeto (tracejado largo), Em construção (tracejado fino) |
| **Camada** | Atual (sólido) ou Futuro (preenchimento transparente + tracejado) |
| **Cor** | Color picker |
| **Descrição** | Texto livre (notas, dimensões, materiais) |

---

## Camadas Atual / Futuro

O seletor da barra superior escolhe a camada visível:

- **Ambos** — mostra tudo
- **Atual** — oculta polígonos futuros
- **Futuro** — oculta polígonos atuais

Uma forma aparece quando a camada dela está ligada **e** o grupo dela em **Mostrar no mapa** também (Plantio só depende da camada).

Polígonos marcados como **Futuro** renderizam com preenchimento transparente e borda tracejada.

---

## Foto de satélite

1. Clique **Carregar imagem** na seção **Satélite** do painel esquerdo
2. Selecione PNG, JPG, WEBP ou qualquer formato de imagem
3. A imagem é esticada sobre toda a grade
4. Ajuste a **opacidade** na mesma seção
5. Marque/desmarque **Visível** para toggle rápido

A imagem é salva em base64 dentro do `chacara.json`.

---

## Salvar e carregar

### Automático
- Ao iniciar, o app tenta carregar `chacara.json` da mesma pasta (funciona em servidor HTTP)
- Se não encontrar, restaura o último estado do `localStorage` silenciosamente
- Após cada alteração, salva automaticamente no `localStorage` (~800ms de debounce)
- No Chrome/Edge: ao usar **Salvar** pela primeira vez, escolha o arquivo → próximas alterações salvam automaticamente nele

### Manual
- **Salvar** (`Ctrl+S`) — exporta `chacara.json`
- **Carregar** — abre um `.json` salvo anteriormente

### Formato chacara.json
```json
{
  "version": 1,
  "gridCols": 167,
  "gridRows": 133,
  "polygons": [...],
  "satellite": {
    "dataUrl": "data:image/png;base64,...",
    "opacity": 0.5,
    "visible": true
  },
  "savedAt": "2026-06-05T..."
}
```

---

## Estrutura de arquivos

```
ChacaraMapa/
├── index.html              ← esqueleto da página + referências aos scripts
├── build.py                ← gera mapa-chacara.html (python3 build.py)
├── mapa-chacara.html       ← página única gerada, com CSS e scripts embutidos
├── css/
│   └── style.css           ← estilos da interface
├── js/
│   ├── ui/                 ← js/ui/*.js: fragmentos de marcação da interface, um por parte da tela
│   ├── state.js            ← constantes e objeto de estado global
│   ├── coords.js           ← canvas, transformações de coordenadas, zoom, pan
│   ├── render.js           ← todas as funções de desenho (canvas 2D)
│   ├── hitTest.js          ← detecção de clique em formas
│   ├── selection.js        ← seleção simples e múltipla
│   ├── shapes.js           ← CRUD de polígonos e círculos
│   ├── history.js          ← desfazer/refazer (Ctrl+Z / Ctrl+Y)
│   ├── walls.js            ← paredes internas das formas
│   ├── rulers.js           ← réguas de medição
│   ├── doors.js            ← portas
│   ├── utilities.js        ← instalações (água, energia, ar)
│   ├── merge.js            ← algoritmo de união de polígonos (Greiner-Hormann)
│   ├── tools.js            ← gerenciamento de ferramentas ativas
│   ├── dialogs.js          ← diálogo de confirmação, avisos e a tecla Esc
│   ├── sidebar.js          ← painel lateral, legenda, grade
│   ├── satellite.js        ← carregamento/remoção de foto de satélite
│   ├── persistence.js      ← salvar/carregar JSON, localStorage, autosave
│   ├── events.js           ← listeners de mouse e teclado
│   └── main.js             ← inicialização
├── chacara.json            ← dados salvos (gerado pelo app)
└── README.md               ← este arquivo
```

Sem dependências externas. Sem Node.js. Sem build.
