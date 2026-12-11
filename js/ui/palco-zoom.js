// Palco: zoom e ajuste da vista.
mountUI('canvas-wrap', `
    <div class="card zoom">
      <button class="icon-btn" id="zoom-out" onclick="zoomStep(1 / 1.15)" aria-label="Diminuir zoom" title="Diminuir zoom">−</button>
      <span class="zoom-val" id="zoom-val">100%</span>
      <button class="icon-btn" id="zoom-in" onclick="zoomStep(1.15)" aria-label="Aumentar zoom" title="Aumentar zoom">+</button>
      <button class="btn" id="btn-fit" onclick="fitView()" title="Ajustar vista à propriedade">Ajustar</button>
    </div>
`);
