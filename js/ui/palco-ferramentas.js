// Palco: barra de ferramentas e tipo da próxima instalação.
mountUI('canvas-wrap', `
    <div class="card tool-rail" role="toolbar" aria-label="Ferramentas">
      <button class="tool is-on" id="btn-select" onclick="setTool('select')" aria-pressed="true" aria-label="Selecionar (S)" title="Selecionar (S)"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3l14 8-6 2-2 6z"></path></svg></button>
      <button class="tool" id="btn-draw" onclick="setTool('draw')" aria-pressed="false" aria-label="Polígono (D)" title="Polígono (D)"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8 6-3 10H7L4 9z"></path></svg></button>
      <button class="tool" id="btn-drawCircle" onclick="setTool('drawCircle')" aria-pressed="false" aria-label="Círculo (C)" title="Círculo (C)"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18z"></path></svg></button>
      <button class="tool" id="btn-ruler" onclick="setTool('ruler')" aria-pressed="false" aria-label="Régua (R)" title="Régua (R)"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 17L17 4l3 3L7 20zM8 13l2 2M11 10l2 2M14 7l2 2"></path></svg></button>
      <button class="tool" id="btn-door" onclick="setTool('door')" aria-pressed="false" aria-label="Porta (O)" title="Porta (O)"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 20V4h8v16M4 20h16M11 12h.01"></path></svg></button>
      <button class="tool" id="btn-utility" onclick="setTool('utility')" aria-pressed="false" aria-label="Instalação: água, energia ou ar (T)" title="Instalação: água, energia ou ar (T)"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 15c3 0 3-6 6.5-6s3 6 6.5 6 3-6 7-6"></path></svg></button>
      <button class="tool" id="btn-photo" onclick="setTool('photo')" aria-pressed="false" aria-label="Foto (F)" title="Foto (F)"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4zM12 10a3.5 3.5 0 1 0 0 7a3.5 3.5 0 0 0 0-7z"></path></svg></button>
      <button class="tool" id="btn-pan" onclick="setTool('pan')" aria-pressed="false" aria-label="Mover mapa (Espaço)" title="Mover mapa (Espaço)"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"></path></svg></button>
    </div>
    <div class="card" id="utility-kind-card" style="display:none">
      <select class="input" id="utility-kind" title="Tipo da próxima instalação" onchange="setUtilityToolKind(this.value)">
        <option value="agua">Água</option>
        <option value="energia">Energia</option>
        <option value="ar">Ar</option>
      </select>
    </div>
`);
