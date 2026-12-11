// Formulário da forma: notas.
mountUI('sb-form', `
        <label class="field">
          <span class="field-label">Notas</span>
          <textarea class="input" id="sb-description" placeholder="Dimensões, materiais, observações..." oninput="updateSelected('description',this.value)"></textarea>
        </label>
`);
