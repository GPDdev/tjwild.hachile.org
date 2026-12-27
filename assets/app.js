(() => {
  const doc = document.documentElement;
  doc.classList.add('js');
  const select = q => document.querySelector(q);
  const save = (k,v) => { try { localStorage.setItem(k,v); } catch {} };
  const toggle = select('[data-theme-toggle]');
  function theme(value) {
    const dark = value !== 'light';
    doc.dataset.theme = dark ? 'dark' : 'light';
    toggle.setAttribute('aria-pressed',String(dark));
    toggle.textContent = dark ? '☾' : '☀';
  }
  theme(doc.dataset.theme);
  toggle.addEventListener('click',()=>{
    theme(doc.dataset.theme==='dark'?'light':'dark');
    save('tjwild-theme',doc.dataset.theme);
  });

  const nav=select('#primary');
  const menuButton=select('.hamburger');
  const closeMenus=except=>{
    for(const b of nav.querySelectorAll('button')) {
      if(b!==except) b.setAttribute('aria-expanded','false');
    }
  };
  const collapse=()=>{
    closeMenus();
    menuButton.setAttribute('aria-expanded','false');
  };
  menuButton.addEventListener('click',()=>{
    const open=menuButton.getAttribute('aria-expanded')==='true';
    collapse();
    menuButton.setAttribute('aria-expanded',String(!open));
  });
  for(const b of nav.querySelectorAll('button')) {
    const group = b.parentElement;
    const reveal = value => {
      if(value) closeMenus(b);
      b.setAttribute('aria-expanded',String(value));
    };
    group.addEventListener('pointerenter',e=>{
      if(e.pointerType==='mouse' && !menuButton.offsetWidth) reveal(true);
    });
    group.addEventListener('pointerleave',()=>{
      if(!menuButton.offsetWidth && !group.contains(document.activeElement)) reveal(false);
    });
    b.addEventListener('click',()=>reveal(b.getAttribute('aria-expanded')!=='true'));
    group.addEventListener('focusout',e=>{if(!group.contains(e.relatedTarget)) reveal(false)});
  }
  document.addEventListener('click',e=>{
    if(!e.target.closest('.top') || e.target.closest('.top a')) collapse();
  });
  document.addEventListener('focusin',e=>{if(!e.target.closest('.top')) collapse()});

  const search=select('#quick-search');
  const quick=search.querySelector('input');
  const matches=search.querySelector('.matches');
  const normalize = text => text.normalize('NFKC').toLocaleLowerCase().trim();
  const terms = text => normalize(text).split(/\s+/).filter(Boolean);
  const openSearch=()=>{
    collapse();
    const field=select('#query');
    if(field) {
      field.focus();
      field.select();
      field.scrollIntoView({block:'center'});
    } else {
      search.showModal();
      quick.select();
    }
  };
  select('[data-search-link]').addEventListener('click',e=>{
    if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey) return;
    e.preventDefault();
    openSearch();
  });
  search.addEventListener('click',e=>{
    if(e.target===search || e.target.closest('button[type="button"]')) search.close();
  });
  let index;
  quick.addEventListener('input', async()=>{
    matches.replaceChildren();
    if(!quick.value.trim()) return;
    try {
      index ??= fetch(new URL('../search.json',search.querySelector('form').action)).then(res=>res.json());
      const rows=await index;
      matches.replaceChildren();
      const tokens=terms(quick.value);
      if(!tokens.length) return;
      for(const [href,title,original] of rows) {
        const text=normalize(title+' '+original);
        if(!tokens.every(t=>text.includes(t))) continue;
        const a=document.createElement('a');
        a.href=href;
        a.textContent=title;
        matches.append(a);
        if(matches.childElementCount===7) break;
      }
    } catch { index=null; } // Enter still submits to the full-text archive.
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && !search.open) {
      const expanded=nav.querySelector('[aria-expanded="true"]');
      if(expanded) { closeMenus(); expanded.focus(); }
      else if(menuButton.getAttribute('aria-expanded')==='true') { collapse(); menuButton.focus(); }
    }
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k') {
      e.preventDefault();
      if(!search.open) openSearch();
    }
  });

  const toTop=select('.to-top');
  const toc=Array.from(document.querySelectorAll('.toc a'),a=>[a,document.getElementById(a.hash.slice(1))]);
  const updateScroll=()=>{
    toTop.hidden=window.scrollY<420;
    if(!toc.length) return;
    const active=toc.findLast(([,target])=>target.getBoundingClientRect().top<=140)?.[0];
    for(const [link] of toc) {
      if(link===active) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    }
  };
  window.addEventListener('scroll',updateScroll,{passive:true});
  updateScroll();
  const buttons=document.querySelectorAll('[data-step]');
  if(buttons.length) {
    let scale=0;
    try { scale=Number(localStorage.getItem('tjwild-font'))||0; } catch {}
    const size=step=>{
      scale=Math.max(-2,Math.min(5,scale+step));
      doc.style.setProperty('--reading-scale',1+scale/10);
      for(const b of buttons) b.disabled=scale=== (b.dataset.step==='1'?5:-2);
    };
    size(0);
    for(const b of buttons) b.addEventListener('click',()=>{
      size(Number(b.dataset.step));
      save('tjwild-font',String(scale));
    });
  }
  const focusEntity=()=>{
    for(const link of document.querySelectorAll('.cloud a')) {
      if(link.hash===location.hash) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    }
    if(location.hash==='#disputed' && select('#disputed')) select('#disputed').open=true;
  };
  window.addEventListener('hashchange',focusEntity);
  focusEntity();

  const form=select('#filters');
  if(!form) return;
  const query=form.elements.q;
  const count=select('#result-count');
  const reset=select('#clear-filters');
  const empty=select('#empty');
  const cards=Array.from(document.querySelectorAll('[data-index]'),el=>({
    el, text:normalize(el.dataset.index),
    era:(el.dataset.era||'').split(' '), type:[el.dataset.type], column:[el.dataset.column], grade:[el.dataset.grade]
  }));
  const groups=Array.from(document.querySelectorAll('[data-edition-links] a'),link=>{
    const section=document.getElementById(link.hash.slice(1));
    return {link,section,total:section.querySelector('h2 small')};
  });
  const controls=[...form.querySelectorAll('select,input[type=checkbox]')];
  const keys=[...new Set(controls.map(c=>c.name))];
  const panel=select('.facets');
  if(panel) {
    const small=matchMedia('(max-width: 900px)');
    const adjust=()=>panel.open=!small.matches;
    small.addEventListener('change',adjust);
    adjust();
  }
  function apply(updateURL) {
    const tokens=terms(query.value);
    const params=new FormData(form);
    const filters=keys.map(k=>[k,params.getAll(k).filter(Boolean)]).filter(([,v])=>v.length);
    let shown=0;
    for(const card of cards) {
      card.el.hidden=!(tokens.every(t=>card.text.includes(t)) &&
        filters.every(([key,values])=>values.some(v=>card[key].includes(v))));
      if(!card.el.hidden) shown++;
    }
    for(const {link,section,total} of groups) {
      const n=section.querySelectorAll('[data-index]:not([hidden])').length;
      link.hidden=section.hidden=n===0;
      total.textContent='（'+n+'）';
    }
    const dictionary=window.campusStrings||{};
    count.textContent=[dictionary['共']||'共',shown,dictionary['篇']||'篇'].join(' ');
    empty.hidden=shown!==0;
    reset.hidden=!query.value&&!filters.length;
    if(updateURL) {
      const url=new URL(location.href);
      for(const key of ['q',...keys]) url.searchParams.delete(key);
      for(const [k,v] of params) if(v.trim()) url.searchParams.append(k,v.trim());
      history.replaceState(null,'',url);
    }
  }
  function restore() {
    const params=new URLSearchParams(location.search);
    query.value=params.get('q')||'';
    for(const c of controls) {
      if(c.type==='checkbox') c.checked=params.getAll(c.name).includes(c.value);
      else c.value=params.get(c.name)||'';
    }
    apply(false);
  }
  form.addEventListener('input',()=>apply(true));
  form.addEventListener('submit',e=>{e.preventDefault();apply(true)});
  reset.addEventListener('click',()=>{form.reset();apply(true);query.focus()});
  window.addEventListener('popstate',restore);
  document.addEventListener('DOMContentLoaded',restore,{once:true});
  if(location.hash==='#query') query.focus();
})();
