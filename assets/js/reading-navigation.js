(() => {
  const input=document.getElementById('signer-search');
  const people=[...document.querySelectorAll('#signers details.signer')];
  const states=[...document.querySelectorAll('#signers .colony')];
  const normalize=text=>text.toLowerCase().replace(/[.,]/g,'').replace(/\s+/g,' ').trim();
  const groups=states.map(label=>({label,grid:label.nextElementSibling}));
  function filter(){
    const query=normalize(input.value);
    for(const {label,grid} of groups){
      for(const item of grid.querySelectorAll('details.signer')){
        const name=item.querySelector('summary').textContent;
        item.hidden=!normalize(name+' '+label.textContent).includes(query);
      }
      grid.hidden=label.hidden=!grid.querySelector('details.signer:not([hidden])');
    }
    const count=people.filter(p=>!p.hidden).length;
    document.getElementById('signer-results').textContent=count===0?'No matches. Try another name or state.':count+(count===1?' signer':' signers');
  }
  input?.addEventListener('input',filter);
  function reveal(){
    let id;
    try{id=decodeURIComponent(location.hash.slice(1))}catch{return}
    if(!id)return;
    const target=document.getElementById(id);
    if(!target)return;
    if(input && input.value && (id.startsWith('state-') || id.startsWith('signer-'))){
      input.value='';filter();
    }
    if(target.matches('li[id^="civic-step-"]'))target.querySelector('details').open=true;
    for(let p=target;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;
    requestAnimationFrame(()=>{
      const focus=target.matches('details')?target.querySelector('summary'):target;
      if(!focus.hasAttribute('tabindex') && !focus.matches('a,summary,input,button'))focus.tabIndex=-1;
      focus.focus({preventScroll:true});
      target.scrollIntoView({block:'start'});
    });
  }
  addEventListener('hashchange',reveal);
  document.addEventListener('click',event=>{
    const link=event.target.closest('a[href^="#"]');
    if(link?.hash && location.hash===link.hash)requestAnimationFrame(reveal);
  });
  reveal();
  for(const card of document.querySelectorAll('.document-row,.u-card')){
    const heading=card.querySelector('h2,h3');
    if(!heading)continue;
    for(const a of card.querySelectorAll('a[href$=".pdf"]')){
      if(/^(open )?pdf$/i.test(a.textContent.trim()))a.setAttribute('aria-label','Open PDF · '+heading.textContent.trim());
    }
    for(const summary of card.querySelectorAll('summary'))summary.setAttribute('aria-label',summary.textContent+' · '+heading.textContent.trim());
  }
  const field=document.querySelector('#find-publication');
  if(field) {
    field.closest('div').hidden=false;
    field.addEventListener('input',()=>{
      const items=[...document.querySelectorAll('[data-filter-item]')];
      for(const row of items)row.hidden=!normalize(row.textContent+' '+row.dataset.filterItem).includes(normalize(field.value));
      document.getElementById('publication-results').textContent=items.filter(item=>!item.hidden).length+' matching documents';
    });
  }
  // Printing should include the reading material, without expanding menus or opt-in controls.
  let saved;
  addEventListener('beforeprint',()=>{
    if(saved)return;
    saved=[...document.querySelectorAll('main details, .signer-grid[hidden],.colony[hidden],[data-filter-item][hidden]')].map(el=>[el,el.open,el.hidden]);
    for(const [el] of saved){if(el.tagName==='DETAILS')el.open=true;el.hidden=false}
  });
  addEventListener('afterprint',()=>{
    for(const [el,open,hidden] of saved||[]){if(el.tagName==='DETAILS')el.open=open;el.hidden=hidden}
    saved=null;
  });
})();
