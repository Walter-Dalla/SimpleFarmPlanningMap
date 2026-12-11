// ── PROJETOS: TELAS ──
// Seção Projetos do painel esquerdo (lista, olho, ativo, renomear no lugar).
// A marcação fixa mora em js/ui/esquerda-projetos.js; as regras, em js/projects.js.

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
      active: ativo === p.id, changed: loaded && projectChanged(p.id),
      count: loaded ? projectObjects(p.id).length : 0, renaming: p.id === renamingProjectId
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
    const sub = r.base ? objectCountText(r.count) + ' · o que já existe no terreno'
      : r.loaded ? objectCountText(r.count)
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
  list.innerHTML = projectPanelRows().map(projectRowHtml).join('');
  if (emEdicao) {
    projectRowEl(renamingProjectId).replaceWith(emEdicao);
    if (tinhaFoco) emEdicao.querySelector('.pj-rename').focus();
  }
  document.getElementById('pj-empty').style.display = state.projects.length ? 'none' : '';
  // o aviso "Criamos o Projeto N" perde o sentido quando o projeto deixou de existir
  if (!state.projects.length) closeToast('project-name');
}

// Recalcula agora as etiquetas Alterado
function refreshProjectTags() {
  renderProjectPanel();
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

(function ligarListaDeProjetos() {
  const list = document.getElementById('pj-list');
  list.addEventListener('click', e => {
    const li = e.target.closest('.pj');
    if (!li || !list.contains(li)) return;
    const id = li.dataset.id || null;
    if (e.target.closest('.pj-eye')) toggleProjectEye(id);
    else if (e.target.closest('.pj-pick')) setActiveProject(id);
    else if (e.target.closest('.pj-sub .link')) triggerLoadProject();
  });
  list.addEventListener('keydown', e => {
    if (!e.target.classList.contains('pj-rename')) return;
    if (e.key === 'Enter') { e.preventDefault(); commitProjectRename(e.target); }
    else if (e.key === 'Escape') { e.preventDefault(); cancelProjectRename(); }
  });
})();

// Edições do documento: as etiquetas Alterado esperam a digitação parar
let projectTagsTimer = null;
onDocChange(() => {
  clearTimeout(projectTagsTimer);
  projectTagsTimer = setTimeout(refreshProjectTags, 300);
});

registerSidebarPart(renderProjectPanel);
registerEscape(() => projectRenameOpen() && !dialogOpen(), cancelProjectRename);
