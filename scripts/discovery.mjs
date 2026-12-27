import { articles, editions, grades, milestones, sources } from './catalog.mjs';
import {
  volumes, features, columnOf, number, sizeOf, years, decades, featureRoute, columnRoute,
  story, esc, badge, crumb, leadCard, disputed, topics, volumeTag
} from './features.mjs';

const all = [...features,...articles];
const byColumn = (item,c) => item.category ? item.category===c.id : columnOf.get(item.slug)===c;
const address = (base,item) => item.category ? base+featureRoute(item) : story(base,item.slug);
const eras = [...new Set(all.flatMap(decades))].sort();
const tag = (href,label,count='') => `<a href="${esc(href)}">${esc(label)}${count!==''?` <small>${count}</small>`:''}</a>`;
const details = item => item.deck ?? item.summary;
const stats = [
  [all.length,'篇卷宗'],[volumes.length,'个栏目'],
  [all.reduce((sum,item)=>sum+sizeOf(item),0),'字'],[Object.keys(sources).length,'份出处']
];

// Index literal mentions in public copy only, not citations, email addresses or private notes.
const corpus = new Map(all.map(item=>[item,[
  item.title, details(item), item.place, ...item.sections.flatMap(s=>[s.heading,...(s.paragraphs?.map(p=>p.text) ?? [s.text])])
].join('\n')]));
const names = [
  ['李国豪','li-guohao'],['宝隆','paulun'],['裘法祖','qiu-fazu'],['陈从周','chen-congzhou'],
  ['冯纪忠','feng-jizhong'],['吴孟超','wu-mengchao'],['梁思成','liang-sicheng'],['茅以升','mao-yisheng'],
  ['夏坚白','xia-jianbai'],['周均时','zhou-junshi'],['童第周','tong-dizhou'],['郑时龄','zheng-shiling']
];
const landmarks = [
  ['李庄','lizhuang'],['吴淞','wusong'],['江湾','jiangwan'],['四平路','siping'],['嘉定','jiading'],
  ['沪西','huxi'],['沪北','hubei'],['三好坞','sanhaowu'],['大礼堂','auditorium'],['图书馆','library'],
  ['学生会','union'],['自治会','association'],['广播台','radio'],['同济报','newspaper'],
  ['志远车队','zhiyuan'],['校车','bus'],['学潮','protests'],['五卅','may-thirtieth'],['樱花','cherry']
];
function mentions(entries) {
  return entries.map(([name,id])=>({
    name,id,
    items:all.filter(item=>corpus.get(item).includes(name))
      .sort((a,b)=>(years(a)[0]??Infinity)-(years(b)[0]??Infinity))
  })).filter(e=>e.items.length).sort((a,b)=>b.items.length-a.items.length);
}
const people = mentions(names);
const entities = [...people,...mentions(landmarks)];
const entityTag = (base,e) => tag(base+'entities/#'+e.id,e.name,e.items.length);

export function navigation(base,active) {
  const current = key => key===active?' aria-current="page"':'';
  const tools = [['archive','⌗','浏览检索'],['timeline','⌖','时间线'],['entities','❋','人物索引']];
  const links = tools.map(([key,icon,title])=>`<a href="${base}${key}/"${current(key)}><b aria-hidden="true">${icon}</b>${title}</a>`).join('');
  const entry = (href,title,sub='') => `<a href="${base}${href}">${esc(title)}${sub?`<small>${sub}</small>`:''}</a>`;
  const vol = i => {
    const c=volumes[i];
    return entry('lore/#'+c.id,c.title,`#${number(c)} / ${c.events.length} <span>则条目</span>`);
  };
  const groups = [
    ['野史','lore/',vol(0)+vol(1)+vol(2)+vol(3)+entry('lore/#disputed','有争议的记载'),'lore'],
    ['校园生活','lore/#everyday',vol(4)+vol(5)+vol(6)+vol(7)],
    ['总览','archive/',entry('lore/','专题野史')+entry('wild/','野史事件索引')+entry('sources/','史料与编例'),'sources'],
    ['题材','lore/#campus-lore',[...topics].map(([name,id])=>entry('lore/#'+id,name)).join('')],
    ['各辑',editions[0].route,editions.map(e=>entry(e.route,e.date,`${e.entries.length} <span>则条目</span>`)).join('')],
    ['史料','sources/',entry('sources/#grades','如何读置信度')+entry('sources/#corrections','补充与勘误')+entry('sources/#references','来源索引')]
  ];
  const menus=groups.map(([label,href,list,key])=>`<div class="nav-group">
    <a href="${base}${href}"${current(key)}>${label}</a><button type="button" aria-label="${label}" aria-expanded="false">▾</button>
    <div class="menu">${list}</div></div>`).join('');
  return `<header class="mast"><div class="wrap top">
    <a class="brand" href="${base}"><img src="${base}assets/tongzhou-gongjihui.jpg" width="288" height="288" alt="同舟共济会">
      <span>同济野史</span><small translate="no">TONGJI WILD</small></a>
    <button class="hamburger" type="button" aria-controls="primary" aria-label="主导航" aria-expanded="false">≡</button>
    <nav id="primary" aria-label="主导航"><div class="shortcuts">${links}</div>${menus}</nav>
    <div class="actions"><a class="search-link" data-search-link href="${base}archive/#query" aria-label="搜索条目" title="搜索条目 (Ctrl / ⌘ K)"><i aria-hidden="true"></i></a>
    <!--language-picker--><button data-theme-toggle type="button" aria-label="暗色模式" aria-pressed="true" title="切换亮暗模式">☾</button></div>
  </div></header>
  <dialog id="quick-search" aria-label="搜索条目">
    <form action="${base}archive/" method="get" role="search">
      <input type="search" name="q" autocomplete="off" placeholder="搜索条目" aria-label="搜索条目" autofocus>
      <button>搜索</button><button type="button" aria-label="关闭">×</button>
    </form><div class="quick-links">${links}</div><div class="matches" aria-live="polite"></div>
  </dialog>`;
}

function collection(c) {
  const count=features.filter(f=>byColumn(f,c)).length;
  return `<article class="card"><div class="card-top"><b>#${number(c)}</b> ${count} <span>篇专题</span>
    <small>${c.events.length} <span>则条目</span></small></div>
    <h3><a href="./lore/#${c.id}">${esc(c.title)}</a></h3><p>${esc(c.description)}</p></article>`;
}

export function frontPage() {
  const picks=['digging-sanhaowu','january-assembly','course-reviews','last-bus-to-jiading'];
  const columns=volumes.map(c=>tag('./archive/?column='+c.id,c.title,all.filter(item=>byColumn(item,c)).length)).join('');
  const themes=[...topics].map(([label,id])=>tag('./lore/#'+id,label,features.filter(f=>f.topics?.includes(label)).length)).join('');
  const times=eras.map(era=>tag('./archive/?era='+era,era,all.filter(item=>decades(item).includes(era)).length)).join('');
  return `<header class="hero home-hero">
    <div class="eyebrow">同济大学民间资料站</div>
    <h1>同济野史</h1>
    <p>同济人的校园往事。<strong>从学生回忆和当年的记录里，读同一件事的不同说法。</strong></p>
    <div class="totals">${stats.map(([value,title])=>`<span><b>${value.toLocaleString('en-US')}</b>${title}</span>`).join('')}</div>
  </header>
  <section class="shelf picks"><div class="section-head"><h2>从这里开始</h2><i></i><small>四篇精选</small></div>
    <div class="cards">${picks.map(id=>leadCard('./',features.find(f=>f.slug===id),'pick')).join('')}</div>
  </section>
  <section class="shelf explore" id="timeline"><div class="section-head"><h2>换一种方式逛</h2><i></i><a href="./archive/"><span>浏览检索</span> →</a></div>
    <div><a href="./timeline/">按年代</a><div class="tags eras">${times}</div></div>
    <div><a href="./lore/">按主题</a><div class="tags">${themes}${columns}</div></div>
    <div><a href="./entities/">按人物</a><div class="tags eras">${people.slice(0,9).map(e=>entityTag('./',e)).join('')}<a href="./entities/"><span>全部人物</span> →</a></div></div>
  </section>
  <section class="shelf"><div class="section-head"><h2>全部卷宗</h2><i></i><a href="./lore/">${volumes.length} <span>个栏目</span> →</a></div>
    <h3 class="division"><b>⚑</b> <a href="./lore/">野史</a></h3><div class="cards">${volumes.slice(0,4).map(collection).join('')}</div>
    ${disputed('./')}
    <h3 class="division"><b>✦</b> <a href="./lore/#everyday">校园生活</a></h3><div class="cards">${volumes.slice(4).map(collection).join('')}</div>
    <h3 class="division"><b>◈</b> 各辑</h3><div class="cards">${editions.map(e=>`<article class="card"><div class="card-top">${e.date}</div>
      <h3><a href="./${e.route}">${e.entries.length} <span>则校园掌故</span></a></h3><p>${esc(e.entries[0].title)}</p></article>`).join('')}</div>
  </section>`;
}

const intro = (title,copy) => `${crumb('../',['<span>'+title+'</span>'])}<header class="index-head"><h1>${title}</h1><p>${copy}</p></header>`;
export function timeline() {
  const context = {
    1940:'工学院落脚东岳庙，实验室的发电机入夜也给镇上的路灯供电。',
    1946:'师生离开李庄。工学院上课用过的东岳庙，后来成了寻访西迁旧址的一站。'
  };
  const sections = [...new Set(milestones.map(([year])=>year.slice(0,3)))].map(prefix=>{
    const rows=milestones.filter(([year])=>year.startsWith(prefix)).map(([year,label,id])=>{
      const a=articles.find(a=>a.slug===id);
      return `<li><time>${year}</time><div><a href="${story('../',id)}">${esc(label)}</a>
        <p>${esc(context[year] ?? a.summary)}</p>${volumeTag('../',columnOf.get(id))}</div></li>`;
    });
    return `<h2>${prefix}0s</h2><ol class="chronology">${rows.join('')}</ol>`;
  });
  return `<div class="narrow">${intro('时间线','校史大事记')}${sections.join('')}</div>`;
}
export function indexPage() {
  const chips=entities.map(e=>entityTag('../',e)).join('');
  const groups=entities.map(e=>{
    const rows=e.items.map(item=>`<li><time>${years(item)[0]??'—'}</time><div>${tag(address('../',item),item.title)} ${badge(item.confidence)}</div></li>`);
    return `<section id="${e.id}"><h2>${esc(e.name)} <small>${rows.length}</small></h2><ol class="chronology">${rows.join('')}</ol></section>`;
  });
  return `<div class="narrow">${intro('人物与地标索引','选择人物、组织或地点，按年代查阅相关篇目。数字为提及该名称的篇数。')}
    <div class="cloud">${chips}</div><div class="results">${groups.join('')}</div></div>`;
}

export function filterChips(items,onlyWild) {
  const group = (key,title,values) => {
    const options=values.map(([code,label,test])=>{
      const count=items.filter(test).length;
      if (!count) return '';
      return `<label><input type="checkbox" name="${key}" value="${esc(code)}"><span>${esc(label)} <small>${count}</small></span></label>`;
    }).join('');
    return `<fieldset><legend>${title}</legend>${options}</fieldset>`;
  };
  return group('column','栏目',volumes.map(c=>[c.id,c.title,item=>byColumn(item,c)]))+
    group('era','年代',eras.map(era=>[era,era,item=>decades(item).includes(era)]))+
    (onlyWild?'':group('type','文体',[
      ['essay','专题野史',item=>item.category],['lore','野史',item=>item.kind==='野史'],['history','校史',item=>item.kind==='校史']
    ]))+
    group('grade','置信度',Object.keys(grades).map(g=>[g,g,item=>item.confidence===g]));
}
