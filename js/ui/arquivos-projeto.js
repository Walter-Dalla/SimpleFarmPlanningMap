// Escolha dos arquivos de projeto ("Carregar projeto"); a lógica fica em js/projects.js.
mountUI('overlays', `
<input type="file" id="file-project" accept=".json" multiple style="display:none" onchange="loadProjectFiles(this)">
`);
