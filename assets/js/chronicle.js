(()=>{
 const box=document.querySelector('[data-filters]');
 if(box){
  box.hidden=false;
  const input=box.querySelector('input'),subject=box.querySelector('select'),mount=box.parentElement,items=[...mount.querySelectorAll('[data-history-row]')];
  const filter=()=>{
    const normal=s=>s.toLowerCase().replace(/[.,]/g,'').replace(/\s+/g,' ').trim();
    const dates=/\b(?:january|february|march|april|may|june|july|august|september|october|november|december) \d{1,2}\b/g;
    const query=normal(input.value), exact=query.match(dates)||[], words=query.replace(dates,'').trim().split(' ');
    for(const r of items){const t=normal([r.innerText,r.textContent,r.dataset.topic,r.dataset.terms].join(' '));
      r.hidden=(subject?.value&&r.dataset.topic!==subject.value)||!exact.every(d=>new RegExp(d+'(?![0-9])').test(t))||!words.every(w=>t.includes(w));
    }
    for(const m of mount.querySelectorAll('[data-month]'))m.hidden=!m.querySelector('[data-history-row]:not([hidden])');
    for(const more of mount.querySelectorAll('.month-ideas'))more.hidden=!!(query||subject?.value);
    const n=items.filter(r=>!r.hidden).length;
    box.querySelector('[role=status]').textContent=n===1?'1 result':n+' results';
  };
  box.addEventListener('input',filter);filter();
  addEventListener('hashchange',()=>{if(location.hash){input.value='';if(subject)subject.value='';filter()}});
 }
 const sort=document.getElementById('document-sort');
 if(sort){
  sort.parentElement.hidden=false;
  const list=[...document.querySelectorAll('[data-historical]')],mount=list[0]?.parentElement;
  const order=()=>{if(!mount)return;const key=sort.value;
   const ordered=list.slice().sort((a,b)=>b.dataset[key].localeCompare(a.dataset[key]));
   mount.append(...ordered);
  };
  if(new URLSearchParams(location.search).get('sort')==='published')sort.value='published';
  sort.onchange=order;order();
 }
})();
