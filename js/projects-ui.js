// ── PROJETOS: TELAS ──
// Seção Projetos do painel esquerdo (lista, olho, ativo, renomear no lugar, menu
// da linha), "Desenhando em" no palco e o aviso de alterações não salvas no topo.
// A marcação fixa mora em js/ui/esquerda-projetos.js, js/ui/palco-alvo.js e
// js/ui/topo.js; as regras, em js/projects.js.

const PJ_ICON_EYE = 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6a3 3 0 0 0 0-6z';
const PJ_ICON_EYE_OFF = 'M3 3l18 18M10.6 5.1A10.5 10.5 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3.2 3.9M6.5 6.6A17 17 0 0 0 2 12s4 7 10 7a9.8 9.8 0 0 0 4.3-1';
const PJ_ICON_MORE = 'M5 12h.01M12 12h.01M19 12h.01';

function projectIconHtml(path) {
  return '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="' + path + '"></path></svg>';
}

// Projeto cuja linha está em modo de renomear (null = nenhum)
let renamingProjectId = null;

function objectCountText(n) {
  return n === 1 ? '1 objeto' : n + ' objetos';
}

function photoCountText(n) {
  return n === 1 ? '1 foto' : n + ' fotos';
}

// Linhas da lista: o mapa base primeiro, depois os projetos na ordem de state.projects
function projectPanelRows() {
  const ativo = state.activeProjectId ?? null;
  const linhas = [{
    id: '', base: true, name: 'Mapa base', visible: state.baseVisible !== false, loaded: true,
    active: ativo === null, count: projectObjects(null).length
  }];
  state.projects.forEach(p => {
    const loaded = isProjectLoaded(p);
    linhas.push({
      id: p.id, name: p.name, visible: p.visible !== false, loaded, missing: !!p.missing,
      active: ativo === p.id, changed: loaded && changedProjectIds.has(p.id),
      count: loaded ? projectObjects(p.id).length : 0, renaming: p.id === renamingProjectId,
      photos: loaded ? projectGallery(p).length : 0
    });
  });
  return linhas;
}

function projectRowHtml(r) {
  const cls = 'pj' + (r.active ? ' is-active' : '') + (r.visible ? '' : ' is-hidden');
  const apagado = !r.visible || !r.loaded;
  const eye = '<button class="icon-btn pj-eye' + (apagado ? ' is-off' : '') + '" aria-pressed="' + r.visible
    + '" aria-label="' + (r.visible ? 'Ocultar do mapa' : 'Mostrar no mapa') + '"' + (r.loaded ? '' : ' disabled') + '>'
    + projectIconHtml(apagado ? PJ_ICON_EYE_OFF : PJ_ICON_EYE) + '</button>';
  let body;
  if (r.renaming) {
    body = '<input class="input pj-rename" type="text" value="' + escapeHtml(r.name) + '" aria-label="Nome do projeto">'
      + '<span class="pj-sub muted small">Enter salva · Esc cancela</span>';
  } else {
    // projeto oculto mostra só a etiqueta Oculto
    let tags = '';
    if (!r.visible) tags = '<span class="tag plain">Oculto</span>';
    else {
      if (r.active) tags += '<span class="tag active">Ativo</span>';
      if (r.changed) tags += '<span class="tag changed">Alterado</span>';
      if (r.missing) tags += '<span class="tag missing">Arquivo não encontrado</span>';
    }
    // a contagem de fotos (ou "Adicionar foto…") abre a galeria do projeto
    const sub = r.base ? objectCountText(r.count) + ' · o que já existe no terreno'
      : r.loaded ? objectCountText(r.count) + ' · <button class="link">' + (r.photos ? photoCountText(r.photos) : 'Adicionar foto…') + '</button>'
        : 'Não carregado · <button class="link">Localizar arquivo…</button>';
    body = '<button class="pj-pick" title="Tornar este o projeto ativo"><span class="pj-name">' + escapeHtml(r.name) + '</span>' + tags + '</button>'
      + '<span class="pj-sub muted small">' + sub + '</span>';
  }
  const more = r.base ? ''
    : '<button class="icon-btn pj-more" aria-label="Mais ações" aria-haspopup="menu" title="Mais ações">' + projectIconHtml(PJ_ICON_MORE) + '</button>';
  return '<li class="' + cls + '" data-id="' + escapeHtml(r.id) + '">' + eye + '<div class="pj-body">' + body + '</div>' + more + '</li>';
}

// Linha do projeto (id '' = mapa base)
function projectRowEl(id) {
  const list = document.getElementById('pj-list');
  return [...list.children].find(li => li.dataset.id === (id ?? '')) || null;
}

// Parte do painel: refaz a lista; a linha em modo de renomear é mantida como está
function renderProjectPanel() {
  const list = document.getElementById('pj-list');
  if (!list) return;
  if (renamingProjectId && !projectById(renamingProjectId)) renamingProjectId = null;
  const anterior = renamingProjectId ? projectRowEl(renamingProjectId) : null;
  const emEdicao = anterior && anterior.querySelector('.pj-rename') ? anterior : null;
  const tinhaFoco = !!emEdicao && emEdicao.contains(document.activeElement);
  // o menu da linha não sobrevive à lista nova
  projectMenu = null;
  const linhas = projectPanelRows();
  list.innerHTML = linhas.map(projectRowHtml).join('');
  if (emEdicao) {
    projectRowEl(renamingProjectId).replaceWith(emEdicao);
    if (tinhaFoco) emEdicao.querySelector('.pj-rename').focus();
  }
  document.getElementById('pj-empty').style.display = state.projects.length ? 'none' : '';
  // o aviso "Criamos o Projeto N" perde o sentido quando o projeto deixou de existir
  if (!state.projects.length) closeToast('project-name');
  renderUnsavedHint();
  // salvar, carregar e remover do mapa passam por aqui: as etiquetas se acertam logo depois
  scheduleProjectTags();
}

// Projetos com alterações não salvas, na última vez que foram calculados
// (projectChanged serializa o projeto: não roda a cada renderSidebar)
let changedProjectIds = new Set();

function computeChangedProjects() {
  return new Set(state.projects.filter(p => isProjectLoaded(p) && projectChanged(p.id)).map(p => p.id));
}

// Recalcula agora as etiquetas Alterado e o aviso do topo (com o menu de uma
// linha aberto, a lista espera a próxima vez). soSeMudou: refaz a lista só se
// algum projeto mudou de estado.
function refreshProjectTags(soSeMudou) {
  clearTimeout(projectTagsTimer);
  const novos = computeChangedProjects();
  const mudou = novos.size !== changedProjectIds.size || [...novos].some(id => !changedProjectIds.has(id));
  changedProjectIds = novos;
  if (soSeMudou === true && !mudou) { renderUnsavedHint(); return; }
  if (projectMenuOpen()) renderUnsavedHint();
  else renderProjectPanel();
  // o renderProjectPanel acima já tem o cálculo novo
  clearTimeout(projectTagsTimer);
  projectTagsFull = false;
}

// completo: a lista é refeita mesmo sem mudança de etiqueta (edição do documento
// muda as contagens de objetos sem passar por renderSidebar)
let projectTagsTimer = null;
let projectTagsFull = false;
function scheduleProjectTags(completo) {
  if (completo === true) projectTagsFull = true;
  clearTimeout(projectTagsTimer);
  projectTagsTimer = setTimeout(() => {
    const soSeMudou = !projectTagsFull;
    projectTagsFull = false;
    refreshProjectTags(soSeMudou);
  }, 300);
}

// Aviso sob o nome do app: quantos projetos têm alterações não salvas
function renderUnsavedHint() {
  const el = document.getElementById('unsaved-hint');
  const total = state.projects.filter(p => changedProjectIds.has(p.id)).length;
  el.textContent = total === 1 ? '1 projeto com alterações não salvas' : total + ' projetos com alterações não salvas';
  el.style.display = total > 0 ? '' : 'none';
}

// ── Novo projeto e renomear no lugar ──
function newProjectFromPanel() {
  let n = state.projects.length + 1;
  while (projectByName('Projeto ' + n)) n++;
  const p = createProject('Projeto ' + n);
  if (p) startProjectRename(p.id);
}

function startProjectRename(id) {
  if (!projectById(id)) return;
  // linha nova, com o nome atual (não a que talvez já estivesse em edição)
  renamingProjectId = null;
  renderProjectPanel();
  renamingProjectId = id;
  renderProjectPanel();
  const input = projectRowEl(id).querySelector('.pj-rename');
  input.focus();
  input.select();
}

function commitProjectRename(input) {
  const id = renamingProjectId;
  const nome = input.value.trim();
  if (!id) return;
  if (!nome) { input.classList.add('is-invalid'); return; }
  renamingProjectId = null;
  if (!renameProject(id, nome)) {
    // nome de outro projeto: continua editando
    renamingProjectId = id;
    input.classList.add('is-invalid');
    return;
  }
  renderProjectPanel();
  focusProjectRow(id);
}

function cancelProjectRename() {
  const id = renamingProjectId;
  renamingProjectId = null;
  renderProjectPanel();
  focusProjectRow(id);
}

function projectRenameOpen() {
  return renamingProjectId !== null && !!document.querySelector('#pj-list .pj-rename');
}

function focusProjectRow(id) {
  const li = id ? projectRowEl(id) : null;
  const pick = li && li.querySelector('.pj-pick');
  if (pick) pick.focus();
}

function toggleProjectEye(id) {
  if (!id) { setBaseVisible(state.baseVisible === false); return; }
  const p = projectById(id);
  if (p) setProjectVisible(id, p.visible === false);
}

// ── Menu da linha ──
// Menu aberto: { id, el } (o elemento só existe enquanto está aberto)
let projectMenu = null;

// Itens do menu; 'sep' é o separador
function projectMenuItems(p) {
  if (!isProjectLoaded(p)) {
    return [{ act: 'locate', label: 'Localizar arquivo…' }, 'sep', { act: 'delete', label: 'Excluir…', danger: true }];
  }
  return [
    { act: 'rename', label: 'Renomear' },
    { act: 'save', label: 'Salvar' },
    { act: 'photo', label: 'Adicionar foto…' },
    { act: 'unload', label: 'Remover do mapa' },
    'sep',
    { act: 'delete', label: 'Excluir…', danger: true }
  ];
}

function projectMenuOpen() {
  return !!projectMenu && document.contains(projectMenu.el);
}

function openProjectMenu(id) {
  closeProjectMenu(false);
  const p = projectById(id);
  const li = p ? projectRowEl(id) : null;
  if (!li) return;
  const menu = document.createElement('div');
  menu.className = 'card menu';
  menu.setAttribute('role', 'menu');
  projectMenuItems(p).forEach(item => {
    if (item === 'sep') {
      const sep = document.createElement('div');
      sep.className = 'menu-sep';
      menu.append(sep);
      return;
    }
    const b = document.createElement('button');
    b.className = 'menu-item' + (item.danger ? ' danger' : '');
    b.dataset.act = item.act;
    b.setAttribute('role', 'menuitem');
    b.textContent = item.label;
    menu.append(b);
  });
  li.append(menu);
  const more = li.querySelector('.pj-more');
  more.classList.add('is-open');
  more.setAttribute('aria-expanded', 'true');
  projectMenu = { id, el: menu };
  menu.querySelector('.menu-item').focus();
}

// devolverFoco: o foco volta ao botão "Mais ações" da linha
function closeProjectMenu(devolverFoco) {
  if (!projectMenu) return;
  const el = projectMenu.el;
  projectMenu = null;
  const li = el.parentElement;
  el.remove();
  const more = li && li.querySelector('.pj-more');
  if (!more) return;
  more.classList.remove('is-open');
  more.setAttribute('aria-expanded', 'false');
  if (devolverFoco && document.contains(more)) more.focus();
}

// Setas, Home e End andam entre os itens de um menu
function moveMenuFocus(menu, key) {
  const itens = [...menu.querySelectorAll('.menu-item')];
  if (!itens.length) return;
  const i = itens.indexOf(document.activeElement);
  let j;
  if (key === 'Home') j = 0;
  else if (key === 'End') j = itens.length - 1;
  else if (key === 'ArrowDown') j = i < 0 ? 0 : (i + 1) % itens.length;
  else j = i < 0 ? itens.length - 1 : (i - 1 + itens.length) % itens.length;
  itens[j].focus();
}

function runProjectAction(act, id) {
  if (act === 'rename') startProjectRename(id);
  else if (act === 'save') Promise.resolve(saveProject(id)).then(() => refreshProjectTags());
  else if (act === 'photo') addProjectPhoto(id);
  else if (act === 'unload') askUnloadProject(id);
  else if (act === 'locate') triggerLoadProject();
  else if (act === 'delete') askDeleteProject(id);
}

// Sem alteração pendente sai na hora; com alteração, pergunta antes
function askUnloadProject(id) {
  const p = projectById(id);
  if (!p) return;
  if (!projectChanged(id)) { unloadProject(id); return; }
  askConfirm({
    title: 'Remover “' + p.name + '” do mapa?',
    text: 'Este projeto tem alterações não salvas. Se remover agora, elas se perdem.',
    ok: 'Remover do mapa',
    danger: true
  }).then(ok => { if (ok) unloadProject(id); });
}

async function askDeleteProject(id) {
  const p = projectById(id);
  if (!p) return;
  const ok = await askConfirm({
    title: 'Excluir “' + p.name + '”?',
    text: deleteProjectText(projectObjects(id).length, projectGallery(p).length),
    ok: 'Excluir projeto',
    danger: true
  });
  if (ok) deleteProject(id);
}

// Texto da confirmação de excluir: n elementos e f fotos do projeto
function deleteProjectText(n, f) {
  const fim = ' O arquivo salvo no seu computador não é apagado.';
  if (!n && !f) return 'Este projeto sai da lista.' + fim;
  const partes = [];
  if (n) partes.push(n === 1 ? 'o elemento' : 'os ' + n + ' elementos');
  if (f) partes.push(f === 1 ? 'a foto' : 'as ' + f + ' fotos');
  const sujeito = partes.join(' e ');
  const verbo = partes.length > 1 || n > 1 || f > 1 ? 'saem' : 'sai';
  return sujeito.charAt(0).toUpperCase() + sujeito.slice(1) + ' deste projeto ' + verbo + ' do mapa e da lista.' + fim;
}

// ── Galeria do projeto ──
// O mesmo visualizador das fotos do mapa, com o título fixo "Fotos de <projeto>".
// Projeto excluído, removido do mapa ou desfeito: entries() dá null e o visualizador fecha.
function openProjectGallery(projectId, index) {
  if (!isProjectLoaded(projectById(projectId))) return false;
  const projeto = () => {
    const p = projectById(projectId);
    return isProjectLoaded(p) ? p : null;
  };
  return showViewer({
    title: () => (projeto() ? 'Fotos de ' + projeto().name : ''),
    titleReadOnly: true,
    entries: () => (projeto() ? projectGallery(projeto()) : null),
    index: index || 0,
    onCaption: (entry, text) => updateProjectImage(projectId, entry.imageId, { caption: text }),
    onDate: (entry, iso) => updateProjectImage(projectId, entry.imageId, { date: iso }),
    onAdd: dataUrl => addProjectImage(projectId, dataUrl, ''),
    onReplace: null,
    onRemove: entry => removeProjectImage(projectId, entry.imageId),
    onRemoveAll: null,
    emptyText: 'Nenhuma foto neste projeto.'
  });
}

// "Adicionar foto…" do menu da linha: escolhe o arquivo e abre a galeria na foto
// nova; um erro abre a galeria com o aviso
function addProjectPhoto(projectId) {
  if (!isProjectLoaded(projectById(projectId))) return;
  pickPhotoFile({
    onData: dataUrl => {
      const nova = addProjectImage(projectId, dataUrl, '');
      if (nova) openProjectGallery(projectId, projectGallery(projectById(projectId)).indexOf(nova));
    },
    onError: err => {
      if (openProjectGallery(projectId, 0)) showViewerError(photoErrorText(err));
    }
  });
}

(function ligarListaDeProjetos() {
  const list = document.getElementById('pj-list');
  list.addEventListener('click', e => {
    const li = e.target.closest('.pj');
    if (!li || !list.contains(li)) return;
    const id = li.dataset.id || null;
    const item = e.target.closest('.menu-item');
    if (item) {
      closeProjectMenu(true);
      runProjectAction(item.dataset.act, id);
    } else if (e.target.closest('.pj-more')) {
      if (projectMenu && projectMenu.id === id) closeProjectMenu(true);
      else openProjectMenu(id);
    } else if (e.target.closest('.pj-eye')) toggleProjectEye(id);
    else if (e.target.closest('.pj-pick')) setActiveProject(id);
    else if (e.target.closest('.pj-sub .link')) {
      if (isProjectLoaded(projectById(id))) openProjectGallery(id, 0);
      else triggerLoadProject();
    }
  });
  list.addEventListener('keydown', e => {
    if (projectMenu && projectMenu.el.contains(e.target)) {
      if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) { e.preventDefault(); moveMenuFocus(projectMenu.el, e.key); }
      else if (e.key === 'Tab') closeProjectMenu(false);
      return;
    }
    if (!e.target.classList.contains('pj-rename')) return;
    if (e.key === 'Enter') { e.preventDefault(); commitProjectRename(e.target); }
    else if (e.key === 'Escape') { e.preventDefault(); cancelProjectRename(); }
  });
})();

// Edições do documento: as etiquetas Alterado esperam a digitação parar
onDocChange(() => scheduleProjectTags(true));

// ── "Desenhando em" ──
function targetMenuOpen() {
  return document.getElementById('target-menu').style.display !== 'none';
}

// Parte do painel: nome do projeto ativo no cartão. O menu aberto não é refeito
// (perderia o foco); os itens se acertam na próxima vez que abrir.
function renderTargetPicker() {
  const p = projectById(state.activeProjectId);
  document.getElementById('target-name').textContent = p ? p.name : 'Mapa base';
}

// Itens: mapa base e cada projeto carregado; o atual marcado
function fillTargetMenu() {
  const menu = document.getElementById('target-menu');
  const atual = state.activeProjectId ?? null;
  menu.textContent = '';
  [{ id: null, name: 'Mapa base' }, ...state.projects.filter(isProjectLoaded)].forEach(p => {
    const b = document.createElement('button');
    b.className = 'menu-item' + (p.id === atual ? ' is-current' : '');
    b.setAttribute('role', 'menuitem');
    b.textContent = p.name;
    b.addEventListener('click', () => pickTargetProject(p.id));
    menu.append(b);
  });
}

function toggleTargetMenu() {
  if (targetMenuOpen()) closeTargetMenu(true);
  else openTargetMenu();
}

function openTargetMenu() {
  const menu = document.getElementById('target-menu');
  fillTargetMenu();
  menu.style.display = '';
  document.getElementById('target').setAttribute('aria-expanded', 'true');
  (menu.querySelector('.is-current') || menu.querySelector('.menu-item')).focus();
}

function closeTargetMenu(devolverFoco) {
  const menu = document.getElementById('target-menu');
  if (!targetMenuOpen()) return;
  menu.style.display = 'none';
  menu.textContent = '';
  const target = document.getElementById('target');
  target.setAttribute('aria-expanded', 'false');
  if (devolverFoco) target.focus();
}

function pickTargetProject(id) {
  closeTargetMenu(true);
  setActiveProject(id);
  renderTargetPicker();
}

(function ligarMenuDoAlvo() {
  const menu = document.getElementById('target-menu');
  menu.addEventListener('keydown', e => {
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) { e.preventDefault(); moveMenuFocus(menu, e.key); }
    else if (e.key === 'Tab') closeTargetMenu(false);
  });
  // clique fora do menu e do cartão fecha
  document.addEventListener('click', e => {
    if (!targetMenuOpen()) return;
    if (menu.contains(e.target) || document.getElementById('target').contains(e.target)) return;
    closeTargetMenu(false);
  });
})();

// ── Campo Projeto do painel direito ──
const PROJECT_FIELD_IDS = {
  polygon: 'sb-project', circle: 'sb-project', door: 'sb-door-project',
  ruler: 'sb-ruler-project', utility: 'sb-utility-project'
};
const PROJECT_MIXED = '__mixed';

// Opções: mapa base e cada projeto carregado; mixed põe "Vários projetos" no topo, escolhido
function fillProjectSelect(select, value, mixed) {
  const add = (v, text) => {
    const o = document.createElement('option');
    o.value = v;
    o.textContent = text;
    select.append(o);
  };
  select.textContent = '';
  if (mixed) add(PROJECT_MIXED, 'Vários projetos');
  add('', 'Mapa base (sem projeto)');
  state.projects.filter(isProjectLoaded).forEach(p => add(p.id, p.name));
  select.value = mixed ? PROJECT_MIXED : value;
  select.classList.remove('is-invalid');
  select.closest('.field').querySelector('.field-error').style.display = 'none';
}

// O asterisco de obrigatório só aparece na camada Futuro
function markProjectRequired(select, on) {
  select.closest('.field').querySelector('.req').style.display = on ? '' : 'none';
}

// Parte do painel: preenche o campo Projeto do formulário à vista
function renderProjectFields() {
  if (state.selectedIds.length > 1) {
    const lista = selectedShapes();
    const ids = [...new Set(lista.map(s => s.shape.projectId ?? ''))];
    const select = document.getElementById('sb-multi-project');
    fillProjectSelect(select, ids.length === 1 ? ids[0] : '', ids.length > 1);
    markProjectRequired(select, lista.some(s => s.shape.tab === 'futuro'));
    return;
  }
  const sel = findSelected();
  if (!sel || !PROJECT_FIELD_IDS[sel.type]) return;
  const select = document.getElementById(PROJECT_FIELD_IDS[sel.type]);
  fillProjectSelect(select, sel.shape.projectId ?? '', false);
  markProjectRequired(select, sel.shape.tab === 'futuro');
}

// Recusa: o campo fica com a escolha recusada, marcado, e o erro aparece embaixo
function showProjectRefused(select, value) {
  select.value = value;
  select.classList.add('is-invalid');
  select.closest('.field').querySelector('.field-error').style.display = '';
}

function pickSelectedProject(select) {
  const value = select.value;
  if (!setSelectedProject(value || null)) showProjectRefused(select, value);
}

function pickSelectionProject(select) {
  const value = select.value;
  if (value === PROJECT_MIXED) return;
  const total = selectedShapes().length;
  const aceitos = moveSelectionToProject(value || null);
  // os aceitos já mudaram e o painel foi refeito; o campo novo mostra a recusa dos outros
  if (aceitos < total) showProjectRefused(document.getElementById('sb-multi-project'), value);
}

// ── Aviso de elemento oculto ──
// Um elemento selecionado que não aparece no mapa: o aviso fica acima do
// formulário, que continua à vista
const HIDDEN_GROUP_NAMES = {
  construcao: 'Construção', arvores: 'Árvores', reguas: 'Réguas', instalacoes: 'Instalações', portas: 'Portas'
};

// Olho de "Mostrar no mapa" que vale para o elemento; null se nenhum (Plantio)
function groupKeyOf(sel) {
  if (sel.type === 'door') return 'portas';
  if (sel.type === 'utility') return 'instalacoes';
  if (sel.type === 'ruler') return 'reguas';
  return categoryGroupKey(sel.shape.category);
}

// Por que o elemento está oculto: projeto (ou mapa base), camada ou grupo, nessa ordem; null se aparece
function hiddenSelectionReason(sel) {
  if (objectHiddenByProject(sel.shape)) return { kind: 'project' };
  const tab = sel.shape.tab || 'atual';
  const camadaLigada = tab === 'futuro' ? state.activeLayers.futuro : state.activeLayers.atual;
  if (sel.type !== 'ruler' && !camadaLigada) return { kind: 'layer', tab }; // a régua não tem camada
  const key = groupKeyOf(sel);
  return key && !state.activeLayers[key] ? { kind: 'group', key } : null;
}

// Os selecionados que não aparecem no mapa
function hiddenSelected() {
  return selectedShapes().filter(sel => hiddenSelectionReason(sel));
}

function renderHiddenNotice() {
  const box = document.getElementById('sb-hidden-notice');
  if (state.selectedIds.length > 1) {
    const n = hiddenSelected().length;
    if (!n) { box.style.display = 'none'; return; }
    document.getElementById('sb-hidden-text').textContent = n === 1
      ? '1 dos selecionados está oculto. Mover, girar ou apagar a seleção vale para ele também.'
      : n + ' dos selecionados estão ocultos. Mover, girar ou apagar a seleção vale para eles também.';
    document.getElementById('sb-hidden-show').textContent = 'Tirar da seleção';
    box.style.display = '';
    return;
  }
  const sel = state.selectedIds.length === 1 ? findSelected() : null;
  const motivo = sel ? hiddenSelectionReason(sel) : null;
  if (!motivo) { box.style.display = 'none'; return; }
  let dono, botao;
  if (motivo.kind === 'layer') {
    dono = 'da camada ' + (motivo.tab === 'futuro' ? 'Futuro' : 'Atual') + ', que está oculta';
    botao = 'Mostrar camada';
  } else if (motivo.kind === 'group') {
    dono = 'do grupo ' + HIDDEN_GROUP_NAMES[motivo.key] + ', que está oculto';
    botao = 'Mostrar grupo';
  } else {
    const p = projectById(sel.shape.projectId);
    dono = (p ? 'do projeto “' + p.name + '”' : 'do mapa base') + ', que está oculto';
    botao = p ? 'Mostrar projeto' : 'Mostrar mapa base';
  }
  document.getElementById('sb-hidden-text').textContent =
    'Este elemento é ' + dono + '. Ele segue selecionado, mas não aparece no mapa.';
  document.getElementById('sb-hidden-show').textContent = botao;
  box.style.display = '';
}

// Botão do aviso: com vários selecionados, tira os ocultos da seleção; com um só,
// mostra o que o esconde
function showHiddenSelectionOwner() {
  if (state.selectedIds.length > 1) {
    hiddenSelected().forEach(sel => toggleSelection(sel.shape.id));
    renderSidebar();
    scheduleRender();
    return;
  }
  const sel = findSelected();
  const motivo = sel ? hiddenSelectionReason(sel) : null;
  if (!motivo) return;
  if (motivo.kind === 'layer') { setLayerMode('ambos'); return; }
  if (motivo.kind === 'group') { toggleLayer(motivo.key); return; }
  const p = projectById(sel.shape.projectId);
  if (p) setProjectVisible(p.id, true);
  else setBaseVisible(true);
}

registerSidebarPart(renderProjectPanel);
registerSidebarPart(renderTargetPicker);
registerSidebarPart(renderProjectFields);
registerSidebarPart(renderHiddenNotice);
registerEscape(targetMenuOpen, () => closeTargetMenu(true));
registerEscape(() => projectRenameOpen() && !dialogOpen(), cancelProjectRename);
registerEscape(projectMenuOpen, () => closeProjectMenu(true));

// Clique fora do menu (e fora do botão que o abriu) fecha
document.addEventListener('click', e => {
  if (!projectMenu) return;
  const li = projectMenu.el.parentElement;
  const more = li && li.querySelector('.pj-more');
  if (projectMenu.el.contains(e.target) || (more && more.contains(e.target))) return;
  closeProjectMenu(false);
});
