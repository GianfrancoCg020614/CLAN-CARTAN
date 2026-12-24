(() => {
  const palette = {
    índigo:'#5246dc', violeta:'#9633df', fucsia:'#ce237f', carmín:'#d43153',
    ámbar:'#e07b13', esmeralda:'#038b69', turquesa:'#008ca9', azul:'#1766d7'
  };
  const effects = ['Nebulosa','Rayos','Nebulosa y rayos','Solo color'];
  function paint(el,color,effect) {
    el.classList.add('cc-art');
    el.style.setProperty('--base',Object.values(palette).includes(color)?color:palette.índigo);
    el.dataset.effect=effects.includes(effect)?effect:effects[2];
  }
  function picker(form) {
    const group=document.createElement('fieldset');
    group.className='cc-palette';
    group.innerHTML='<legend>Fondo de la publicación</legend><div class="cc-preview"></div><div class="cc-swatches"></div><label>Efecto<select name="effect"></select></label>';
    const preview=group.querySelector('.cc-preview');
    const choices=group.querySelector('.cc-swatches');
    for(const [name,color] of Object.entries(palette)){
      const label=document.createElement('label');
      label.title=name;
      const input=document.createElement('input');
      input.type='radio';input.name='tone';input.value=color;
      input.setAttribute('aria-label',name);
      input.defaultChecked=color===palette.índigo;
      input.style.setProperty('--tone',color);
      label.append(input);choices.append(label);
    }
    const select=group.querySelector('select');
    for(const effect of effects)select.add(new Option(effect,effect,effect===effects[2],effect===effects[2]));
    const refresh=()=>paint(preview,choices.querySelector(':checked').value,select.value);
    group.addEventListener('change',refresh);
    form.addEventListener('reset',()=>queueMicrotask(refresh));
    form.append(group);refresh();
  }
  window.ccCatalogArt={paint,picker};
})();
