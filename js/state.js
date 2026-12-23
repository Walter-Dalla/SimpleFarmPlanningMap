const CELL_M = 0.1;   // 10cm por célula
const CELL_PX = 3;    // world pixels per cell
const CELLS_PER_M = Math.round(1 / CELL_M);
const MIN_ZOOM = 0.25, MAX_ZOOM = 14;

// Terreno padrão: 40m × 50m (frente × lateral)
const DEFAULT_COLS = 400, DEFAULT_ROWS = 500;
const GRID_MIN = 10, GRID_MAX = 6000; // limites de colunas e linhas
// Tolerâncias em células (mantidas em medida real, não em número de células)
const PICK_CELLS = Math.round(0.45 / CELL_M);       // ~45cm para clicar/encaixar
const MIN_RADIUS_CELLS = Math.round(0.15 / CELL_M); // círculo mínimo: raio 15cm
const MIN_RULER_CELLS = Math.round(0.3 / CELL_M);   // régua mínima: 30cm

const CATEGORY_DEFAULTS = {
  construcao: '#8B7355',
  arvore: '#2D5A27',
  arvore_frutifera: '#6B8E23',
  plantio: '#4CAF50'
};
const CATEGORY_LABELS = {
  construcao: 'Construção',
  arvore: 'Árvore',
  arvore_frutifera: 'Árvore frutífera',
  plantio: 'Plantio'
};

const state = {
  gridCols: DEFAULT_COLS,
  gridRows: DEFAULT_ROWS,
  zoom: 1,
  panX: 0,
  panY: 0,
  polygons: [],
  circles: [],
  rulers: [],
  doors: [],
  utilities: [],
  projects: [],              // projetos: { id, name, visible }
  activeProjectId: null,     // projeto onde os objetos novos entram (null = mapa base)
  species: [],               // espécies: { id, popular, scientific, family, kind, notes }
  photos: [],                // marcadores de foto: { id, x, y, label, photos: [{ imageId, caption, date }] }
  images: {},                // imagens das fotos: id → data URL (fora do desfazer)
  plantTab: false,           // painel direito numa planta: aba Planta (true) ou Elemento
  baseVisible: true,         // olho do mapa base (vista: não é salvo nem desfeito)
  tool: 'select',
  utilityKind: 'agua',
  doorAngle: 0,              // orientação da próxima porta, girada com as setas
  drawing: { active: false, vertices: [], mouseCell: { x: 0, y: 0 }, circleStart: null, rulerStart: null, utilityPoints: [] },
  selectedId: null,          // principal (o que a barra lateral edita)
  selectedIds: [],           // tudo que está selecionado
  marquee: { active: false, x0: 0, y0: 0, x1: 0, y1: 0, adicionando: false },
  groupDrag: { active: false, startCell: null, snap: null, pushed: false },
  drag: { active: false, startCell: null, startVertices: null, startCenter: null, pushed: false },
  vertexDrag: { active: false, vertexIndex: null, startCell: null, startVertex: null, pushed: false },
  radiusDrag: { active: false, circleId: null, pushed: false },
  utilDrag: { active: false, id: null, vertexIndex: null, startCell: null, startPoints: null, pushed: false },
  // arraste de segmento: vale para régua e porta
  segDrag: { active: false, kind: null, id: null, endpoint: null, startCell: null, startA: null, startB: null, pushed: false },
  // marcador de foto pressionado: soltar sem mover abre; mover (Selecionar) arrasta
  photoDrag: { active: false, id: null, startMouse: null, moved: false, pushed: false, pan: false },
  mergeMode: false,
  pan: { active: false, startMouse: null, startPan: null, prevTool: 'select' },
  activeLayers: { atual: true, futuro: true, construcao: true, arvores: true, reguas: true, instalacoes: true, portas: true, fotos: true },
  satellite: { dataUrl: null, image: null, opacity: 0.5, visible: false },
  dirty: false
};
