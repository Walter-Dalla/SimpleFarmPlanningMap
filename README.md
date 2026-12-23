# Mapa da Chácara

Ferramenta 2D para mapear e planejar uma propriedade agrícola de **40m × 50m** (2000m²).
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

> **Nota:** o auto-carregamento de `chacara.json` (e dos arquivos de projeto listados nele) na inicialização requer um servidor HTTP local (ex: `python -m http.server 8080`). Abrir via `file://` funciona normalmente para todas as outras funcionalidades; os dados são restaurados do `localStorage`.

---

## Interface

- **Barra superior**: **Ambos / Atual / Futuro**, desfazer, refazer, **Recarregar JSON**, **Carregar** e **Salvar tudo**. Embaixo do nome do app aparece quantos projetos têm alterações não salvas.
- **Painel esquerdo**: **Projetos**, **Mostrar no mapa** (Construção, Árvores, Réguas, Instalações, Portas e Fotos, com a contagem de cada grupo), **Espécies**, **Satélite**, **Grade** e **Legenda**.
- **Mapa**: ferramentas no trilho à esquerda; **Desenhando em** (o projeto ativo) no topo; zoom e **Ajustar** no canto inferior direito; o visualizador de fotos abre à direita, sem bloquear o mapa.
- **Painel direito**: **Elemento selecionado**, com as propriedades do que está selecionado (e a aba **Planta** quando é uma planta).
- **Rodapé**: atalhos das ferramentas, **Todos os atalhos**, coordenadas do cursor e tamanho do terreno.

---

## Grade

- Cada célula = **10cm × 10cm** (real)
- Tamanho padrão: **400 × 500 células** = 40m × 50m
- Mapas salvos na grade antiga (células de 30cm, arquivos `"version": 1`) são convertidos ao carregar
- Bordas rotuladas: Rua Adolfo Germano Rogge (frente), Vizinho Campo de Futebol (fundo), Rua Nalim Sobrinho (esq.), Vizinho Chiquinho (dir.)
- Altere colunas/linhas na seção **Grade** do painel esquerdo → **Aplicar**
- Colunas e linhas vão de **10 a 6000**; **Aplicar** ajusta para a faixa um valor fora dela

---

## Ferramentas

| Tecla | Ação |
|-------|------|
| `S` | Selecionar / mover |
| `D` | Desenhar polígono |
| `C` | Desenhar círculo |
| `R` | Régua |
| `O` | Porta (`←` `→` giram) |
| `T` | Instalação: água, energia ou ar (`Enter` ou duplo-clique termina) |
| `F` | Foto |
| `P` ou `Espaço` (segurado) | Mover mapa (pan) |
| `Scroll` | Zoom (cursor fixo) |
| `Shift+clique` / `Shift+arrastar` | Selecionar vários |
| `←` `→` | Girar a seleção 90° |
| `M` | Mostrar/ocultar medidas da seleção |
| `Del` | Apagar o selecionado |
| `Esc` | Cancelar desenho / deselecionar |
| `Ctrl+Z` / `Ctrl+Y` | Desfazer / refazer |
| `Ctrl+C` | Duplicar a seleção |
| `Ctrl+S` | Salvar tudo |

---

## Desenhar um polígono

1. Pressione `D` ou clique **Polígono**
2. Clique para adicionar vértices (snappado na grade)
3. Feche com **duplo-clique** ou clicando perto do primeiro vértice (círculo laranja aparece)
4. Polígono criado → painel direito abre para editar
5. O polígono precisa de pelo menos 3 pontos que formem área; sem isso nada é criado e o desenho continua aberto (`Esc` cancela)

---

## Propriedades da forma

Cada polígono ou círculo possui:

| Campo | Opções |
|-------|--------|
| **Nome** | Texto livre (aparece no mapa) |
| **Categoria** | Construção, Árvore, Árvore Frutífera, Plantio |
| **Camada** | Atual (sólido) ou Futuro (preenchimento transparente + tracejado) |
| **Projeto** | Mapa base (sem projeto) ou um projeto carregado; obrigatório na camada Futuro |
| **Cor** | Color picker |
| **Raio** | Só no círculo |
| **Parede** | Espessura e lados |
| **Notas** | Texto livre (notas, dimensões, materiais) |

---

## Camadas Atual / Futuro

O seletor da barra superior escolhe a camada visível:

- **Ambos** — mostra tudo
- **Atual** — oculta as formas futuras
- **Futuro** — oculta as formas atuais

Uma forma aparece quando a camada dela está ligada **e** o grupo dela em **Mostrar no mapa** também (Plantio só depende da camada).

Formas marcadas como **Futuro** renderizam com preenchimento transparente e borda tracejada.

Portas e instalações também têm camada (**Atual** ou **Futuro**, no painel direito) e aparecem mais transparentes quando são do Futuro. Enquanto a foto de satélite aparece, as portas ganham um contorno claro, para não sumirem sobre uma foto escura. Réguas e fotos não têm camada.

Um elemento selecionado que o filtro esconde continua selecionado: o painel avisa e oferece mostrar de novo a camada ou o grupo.

Com vários selecionados, o painel avisa quantos estão ocultos: eles se movem, giram e são apagados junto com os outros, e **Tirar da seleção** os deixa de fora.

---

## Projetos

Um projeto agrupa o que você planeja construir ou plantar. A seção **Projetos** do painel esquerdo lista primeiro o **Mapa base** (o que já existe no terreno) e depois cada projeto, com:

- o olho, que liga e desliga o projeto (ou o mapa base) sobre o mapa;
- o clique no nome, que torna o projeto o **ativo** (etiqueta **Ativo**): os objetos novos entram nele. O cartão **Desenhando em**, no topo do mapa, mostra e troca o projeto ativo;
- a linha de baixo com a contagem de objetos e de fotos (a contagem abre a galeria do projeto);
- o menu **⋯**: **Renomear**, **Salvar**, **Adicionar foto…**, **Remover do mapa** (o projeto fica na lista, o arquivo não é tocado) e **Excluir…**.

Tudo que é Futuro fica em um projeto: desenhar no Futuro sem projeto cria um "Projeto N" (o app pede um nome). Ao carregar um mapa, as formas futuras sem projeto vão para **Sem projeto**. O campo **Projeto** do painel direito move o elemento selecionado (ou vários) entre projetos.

Cada projeto é salvo no seu próprio arquivo, `projeto-<nome>.json`, ao lado do `chacara.json`, que guarda o mapa base e a lista dos projetos. **Salvar tudo** grava os projetos alterados (etiqueta **Alterado**) e o `chacara.json`; sem a API de arquivos do Chrome/Edge, isso vira vários downloads, e o app pergunta antes.

- **Carregar…** (na seção Projetos) abre um ou mais arquivos de projeto; é o caminho quando a página é aberta por `file://`. Carregar de novo um projeto que já está no mapa pergunta antes de substituir.
- Servido por HTTP (`python -m http.server`), o app abre sozinho, na partida, o `chacara.json` e cada `projeto-<nome>.json` listado nele. Um arquivo que não abre deixa o projeto **Não carregado**, com a etiqueta **Arquivo não encontrado** e o link **Localizar arquivo…**.

---

## Espécies

Os dados de uma planta (nome popular, nome científico, família, tipo e notas) são digitados uma vez, na espécie, e valem para todas as plantas dela.

- **Catálogo**: **Abrir catálogo**, na seção **Espécies** do painel esquerdo, lista as espécies com quantas plantas cada uma tem; lá se cria, edita e exclui (excluir deixa as plantas no mapa, sem espécie).
- **Aba Planta**: com uma árvore, árvore frutífera ou plantio selecionado, o painel direito ganha as abas **Elemento** e **Planta**; na **Planta** se escolhe a espécie (com busca, ou **Nova espécie…**) e se editam os dados dela.
- **Cartão no mapa**: com o mouse parado sobre uma planta, um cartão mostra a espécie dela.

O arquivo de um projeto leva as espécies das plantas dele; ao carregá-lo em outro mapa, a espécie de mesmo nome do catálogo é reaproveitada.

---

## Fotos

- **Ferramenta Foto** (`F`): clique no mapa e escolha uma imagem (PNG, JPG ou WEBP); um marcador de foto aparece ali. O marcador pode ser arrastado; a camada **Fotos** de **Mostrar no mapa** liga e desliga os marcadores.
- **Visualizador**: clicar no marcador abre o cartão à direita do mapa, com o nome do marcador, a data (digitada como `dd/mm/aaaa`, gravada ao sair do campo; data inválida fica marcada e não substitui a guardada) e a legenda de cada foto, **Adicionar foto…**, **Substituir…**, **Excluir foto** e **Excluir marcador**. `Esc` fecha.
- Fotos maiores que **1600 px** no maior lado são reduzidas (JPEG) antes de guardar.
- As imagens vão dentro do JSON. Quando o `localStorage` não comporta tudo, o autosave guarda sem as imagens: a foto aparece como "Foto não disponível: recarregue o JSON." até o arquivo salvo ser carregado de novo.
- **Galeria do projeto**: cada projeto tem fotos próprias (o terreno antes da obra, um render pronto…). **Adicionar foto…** no menu do projeto, ou a contagem de fotos na linha dele, abre a galeria no mesmo visualizador, com o título "Fotos de <projeto>". As fotos da galeria vão no arquivo do projeto.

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
- Ao iniciar, o app tenta carregar `chacara.json` e os arquivos de projeto listados nele, da mesma pasta (funciona em servidor HTTP). Projeto listado cujo arquivo não abre volta do `localStorage`, se estiver lá, marcado como alterado: **Salvar tudo** grava o arquivo dele
- Por HTTP, se o navegador guardou alterações mais novas que os arquivos da pasta, o app pergunta qual usar: **Usar alterações locais** ou **Usar arquivos da pasta**
- Se só a vista mudou (o olho de um projeto ou o projeto ativo), o app não pergunta: abre os arquivos da pasta e mantém a vista do navegador
- Enquanto os arquivos da pasta são lidos na abertura, o mapa não aceita edição; se a leitura demora, aparece o aviso **Lendo os arquivos da pasta…**
- Se não encontrar, restaura o último estado do `localStorage` silenciosamente (o mapa base e os projetos carregados, com as alterações não salvas)
- Após cada alteração, salva automaticamente no `localStorage` (~800ms de debounce)
- No Chrome/Edge: ao usar **Salvar tudo** pela primeira vez, escolha cada arquivo → próximas alterações salvam automaticamente neles

### Manual
- **Salvar tudo** (`Ctrl+S`) — grava `chacara.json` e um `projeto-<nome>.json` por projeto alterado
- **Carregar** — abre um `chacara.json` salvo anteriormente
- **Recarregar JSON** — abre um `chacara.json` comparando antes com o que está no `localStorage`
- Nos dois, se algum projeto tem alterações não salvas, o app pergunta antes (**Carregar e descartar**). Projetos carregados e salvos continuam no mapa; por HTTP, os arquivos de projeto listados no novo `chacara.json` são lidos de novo
- **Carregar…** (seção Projetos) — abre arquivos de projeto

### Formato chacara.json
```json
{
  "version": 2,
  "gridCols": 400,
  "gridRows": 500,
  "polygons": [...],
  "circles": [...],
  "rulers": [...],
  "doors": [...],
  "utilities": [...],
  "satellite": {
    "dataUrl": "data:image/png;base64,...",
    "opacity": 0.5,
    "visible": true
  },
  "projects": [
    { "id": "...", "name": "Pomar novo", "file": "projeto-pomar-novo.json", "visible": true }
  ],
  "activeProjectId": "...",
  "species": [
    { "id": "...", "popular": "Ipê", "scientific": "", "family": "Bignoniaceae", "kind": "", "notes": "" }
  ],
  "photos": [
    { "id": "...", "x": 120, "y": 80, "label": "Entrada", "photos": [{ "imageId": "...", "caption": "", "date": "2026-10-20" }] }
  ],
  "images": { "<imageId>": "data:image/jpeg;base64,..." },
  "savedAt": "2026-12-11T..."
}
```

As listas do `chacara.json` guardam só os objetos do mapa base; `images` guarda só as imagens dos marcadores de foto.

### Formato do arquivo de projeto (`projeto-<nome>.json`)
```json
{
  "version": 2,
  "kind": "project",
  "project": {
    "id": "...",
    "name": "Pomar novo",
    "gallery": [{ "imageId": "...", "caption": "Covas abertas", "date": "2026-10-20" }]
  },
  "polygons": [...],
  "circles": [...],
  "rulers": [...],
  "doors": [...],
  "utilities": [...],
  "species": [...],
  "images": { "<imageId>": "data:image/jpeg;base64,..." },
  "savedAt": "2026-12-11T..."
}
```

`species` traz as espécies das plantas do projeto e `images` as imagens da galeria dele.

---

## Estrutura de arquivos

```
ChacaraMapa/
├── index.html              ← esqueleto da página + referências aos scripts
├── build.py                ← gera mapa-chacara.html (python3 build.py)
├── check_globals.py        ← confere nomes globais repetidos entre os scripts e os nomes citados em docs/ (python3 check_globals.py)
├── tests/                  ← testes no navegador (python3 tests/run.py)
├── mapa-chacara.html       ← página única gerada, com CSS e scripts embutidos
├── css/
│   ├── style.css           ← estilos da interface
│   ├── projetos.css        ← painel de projetos
│   ├── especies.css        ← espécies e cartão da planta
│   └── fotos.css           ← marcadores e visualizador de fotos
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
│   ├── projects.js         ← projetos, arquivos de projeto e galeria
│   ├── projects-ui.js      ← painel de projetos, Desenhando em, campo Projeto
│   ├── species.js          ← catálogo de espécies
│   ├── species-ui.js       ← aba Planta, catálogo e cartão da planta
│   ├── photos.js           ← marcadores de foto e imagens
│   ├── photo-viewer.js     ← visualizador de fotos
│   ├── events.js           ← listeners de mouse e teclado
│   └── main.js             ← inicialização
├── chacara.json            ← dados salvos (gerado pelo app)
├── projeto-<nome>.json     ← um por projeto (gerados pelo app)
└── README.md               ← este arquivo
```

Sem dependências externas. O app não usa Node.js (só os testes usam). Sem build.
