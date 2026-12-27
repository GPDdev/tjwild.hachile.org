import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { articles, sources, grades } from './catalog.mjs';

const read = name => JSON.parse(readFileSync(new URL('../content/'+name+'.json', import.meta.url),'utf8'));
export const columns = read('columns');
export const features = read('features');
export const columnOf = new Map(columns.flatMap(c => c.events.map(id => [id,c])));
const notes = new Map(articles.map(a => [a.slug,a]));
const columnIds = new Map(columns.map(c => [c.id,c]));
const idPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const topics = new Map([['校园传闻','campus-lore'],['校政争议','campus-governance'],['学生运动','student-movements']]);
const gradeClass = {'正史':'record','较可信':'supported','当事人回忆':'memory','有争议':'disputed'};
export const badge = value => '<span class="grade '+gradeClass[value]+'">'+esc(value)+'</span>';

export const esc = value => String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
export const story = (base, id) => base+'stories/'+id+'/';
export const featureRoute = f => 'lore/'+f.category+'/'+f.slug+'/';
export const columnRoute = c => 'lore/'+c.id+'/';
export const featureSources = f => [...new Set(f.sections.flatMap(s=>s.paragraphs.flatMap(p=>p.sources)))];
// The same numbering and article metadata appear on every route.
export const volumes = [
  'student-action', 'campus-affairs', 'campus-press', 'journeys',
  'everyday', 'societies', 'workshop', 'student-garage'
].map(id=>columnIds.get(id));
export const number = c => String(volumes.indexOf(c)+1).padStart(2,'0');
export const sizeOf = item => item.sections.reduce((total,s)=>{
  const body = s.paragraphs ? s.paragraphs.map(p=>p.text).join('') : s.text;
  return total+Array.from(body.replace(/\s/g,'')).length;
},0);
const numeric = n => n.toLocaleString('en-US');
export const duration = item => `<span>${Math.max(1,Math.ceil(sizeOf(item)/400))} <span>分钟阅读</span></span>`;
export const lengthLabel = item => `<span>${numeric(sizeOf(item))} <span>字</span></span>`;
const lastYear = Math.max(...articles.map(a=>a.year ?? 0));
export function years(item) {
  if (!item.period) return item.year ? [item.year,item.year] : [];
  const years = [...item.period.matchAll(/(\d{4})(年代)?/g)];
  const first = Number(years[0][1]);
  const end = years.at(-1);
  return [first, item.period.includes('至今') ? lastYear : Number(end[1])+(end[2]?9:0)];
}
export const decades = item => {
  const [first,last] = years(item);
  const list=[];
  for (let y=Math.floor(first/10)*10; y<=last; y+=10) list.push(y+'s');
  return list;
};
export function facets(item) {
  const column = item.category || columnOf.get(item.slug).id;
  return `data-column="${column}" data-era="${decades(item).join(' ')}" data-type="${item.category?'essay':item.kind==='野史'?'lore':'history'}"`;
}
export const volumeTag = (base,c) => `<a class="tag" href="${base}lore/#${c.id}">#${number(c)} <span>${esc(c.title)}</span></a>`;
export const crumb = (base,links) => `<p class="crumb"><a href="${base}">总目</a> › ${links.join(' › ')}</p>`;
export const compactToc = toc => `<details class="compact-toc"><summary>本文目录</summary><div>${toc}</div></details>`;
export const summaryBox = text => `<div class="standfirst"><strong>提要</strong><p>${esc(text)}</p></div>`;
export const readingTools = `<div class="size-tools"><button type="button" data-step="-1" aria-label="缩小字号">A−</button><button type="button" data-step="1" aria-label="放大字号">A+</button></div>`;
const featureLink = (base,f) => base+featureRoute(f);
const link = (url,label) => '<a href="'+esc(url)+'">'+esc(label)+'</a>';

export function validateFeatures(){
  assert.deepEqual(new Set(volumes),new Set(columns));
  assert.equal(volumes.length,columns.length);
  assert.equal(new Set(columns.map(c=>c.id)).size,columns.length);
  assert.equal(columns.flatMap(c=>c.events).length,articles.length,'Assign each event to exactly one column');
  assert.equal(columnOf.size,articles.length);
  for(const c of columns){
    assert.match(c.id,idPattern);
    assert.ok(c.title && c.description && c.events.length);
    for(const id of c.events) assert.ok(notes.has(id),id);
    assert.ok(features.some(f=>f.category===c.id),'Empty column '+c.id);
  }
  assert.equal(new Set(features.map(f=>f.slug)).size,features.length);
  for(const f of features){
    assert.equal(f.publication,'public');
    assert.ok(Object.hasOwn(grades,f.confidence),f.slug+' is missing an evidence grade');
    assert.ok(columnIds.has(f.category)); assert.match(f.slug,idPattern);
    if (f.topics) {
      assert.ok(Array.isArray(f.topics) && f.topics.length && new Set(f.topics).size === f.topics.length);
      for (const topic of f.topics) assert.ok(topics.has(topic), 'Unknown reading topic '+topic);
    }
    for (const k of ['title','period','deck','evidence']) assert.ok(typeof f[k]==='string' && f[k].trim(),f.slug+' '+k);
    assert.ok(f.sections.length>1 && featureSources(f).length>1);
    assert.equal(new Set(f.sections.map(s=>s.id)).size,f.sections.length);
    for(const s of f.sections){
      assert.match(s.id,idPattern);
      assert.ok(s.heading && s.paragraphs.length && Array.isArray(s.events));
      for(const id of s.events) assert.ok(notes.has(id),'Unknown article '+id);
      for(const p of s.paragraphs){
        assert.ok(p.text.trim() && p.sources.length);
        if (f.topics || p.confidence || p.attribution) {
          assert.ok(Object.hasOwn(grades,p.confidence) && p.attribution?.trim(), 'Missing attribution or claim grade in '+f.slug);
        }
        for(const id of p.sources) assert.ok(Object.hasOwn(sources,id),'Unknown source '+id);
      }
    }
  }
}

export function leadCard(base,f,mode='normal') {
  const c=columnIds.get(f.category);
  const searchable = mode==='search';
  const featured = mode==='pick';
  const searchWords = [f.title,f.deck,f.period,c.title,f.confidence,f.evidence,...(f.topics ?? []),
    ...f.sections.flatMap(s=>[s.heading,...s.paragraphs.flatMap(p=>[p.text,p.attribution ?? ''])])];
  const idx=searchable?` data-grade="${esc(f.confidence)}" ${facets(f)} data-index="${esc(searchWords.join('\n'))}"`:'';
  const top=featured?`<span>专题野史</span> / <span>${esc(c.title)}</span>`:
    `<b>#${number(c)}</b> ${searchable?'<span>'+esc(c.title)+'</span>':duration(f)}`;
  return `<article class="card"${idx}><div class="card-top">${top}</div>
    <h3>${link(featureLink(base,f),f.title)}</h3><p>${esc(f.deck)}</p>
    ${featured?'':`<div class="card-foot">${badge(f.confidence)} ${lengthLabel(f)}</div>`}</article>`;
}

export function topicLinks(base, names = [...topics.keys()]) {
  return '<nav class="tags" aria-label="按题材阅读">'+names.map(name=>link(base+'lore/#'+topics.get(name),name)).join('')+'</nav>';
}

function topicDirectory(base) {
  const groups = [...topics].map(([name,id]) => {
    const essays = features.filter(f=>f.topics?.includes(name));
    return '<section id="'+id+'"><h3>'+esc(name)+'</h3><ul>'+essays.map(f=>'<li>'+link(featureLink(base,f),f.title)+'</li>').join('')+'</ul></section>';
  });
  return '<section class="topic-directory"><h2>按题材选读</h2><div>'+groups.join('')+'</div></section>';
}

export function columnContents(base,c){
  const list=features.filter(f=>f.category===c.id);
  return `<section class="volume" id="${c.id}">
    <div class="section-head"><h2><b>#${number(c)}</b> ${link(base+columnRoute(c),c.title)}</h2>
      <a href="${base}${columnRoute(c)}#events">${c.events.length} <span>则条目</span> →</a><i></i><small>${list.length} <span>篇</span></small></div>
    <p>${esc(c.description)}</p><div class="cards">${list.map(f=>leadCard(base,f)).join('')}</div></section>`;
}

export function disputed(base) {
  const selected = [...features,...articles].filter(item=>item.confidence==='有争议');
  return `<details class="caution" id="disputed"><summary><span>⚠</span> 有争议的记载 <small>${selected.length} <span>篇</span></small></summary>
    <div><p>${esc(grades['有争议'])} <a href="${base}sources/">置信度说明</a></p><ul>
    ${selected.map(item=>`<li>${link(item.category?featureLink(base,item):story(base,item.slug),item.title)}</li>`).join('')}
    </ul></div></details>`;
}
export function directory(base){
  return `<header class="hero"><div class="eyebrow"><b>⚑</b> <span>专题野史</span></div><h1>野史</h1>
    <p>从一则校园传闻、一场争论或一次学生运动读起。点开段末注号，可以对照讲述者的原话和当年的记录。</p></header>`+
    volumes.map(c=>columnContents(base,c)).join('')+disputed(base)+topicDirectory(base);
}
export function eventList(base, items, searchText) {
  return '<ul>'+items.map(a=>{
    const attrs=searchText ? ' data-grade="'+esc(a.confidence)+'" data-index="'+esc(searchText(a))+'"' : '';
    return '<li'+attrs+'><span>'+esc(a.date)+'</span>'+link(story(base,a.slug),a.title)+'<small>'+esc(a.confidence)+'</small></li>';
  }).join('')+'</ul>';
}
export function columnPage(base,c){
  const list=features.filter(f=>f.category===c.id);
  const items=c.events.map(id=>notes.get(id)).sort((a,b)=>(a.year ?? Infinity)-(b.year ?? Infinity) || a.title.localeCompare(b.title,'zh-CN'));
  return `${crumb(base,[link(base+'lore/','专题野史'),esc(c.title)])}
    <header class="index-head"><h1><b>#${number(c)}</b> ${esc(c.title)}</h1><p>${esc(c.description)}</p>
    <a href="#events">${items.length} <span>则条目</span> ↓</a></header>
    <div class="cards">${list.map(f=>leadCard(base,f)).join('')}</div>
    <section class="column-archive" id="events"><h2>本栏事件条目</h2>${eventList(base,items)}</section>`;
}
export function backlinks(base,id){
  const related=features.flatMap(f=>f.sections
    .filter(section=>section.events.includes(id))
    .map(section=>link(featureLink(base,f)+'#'+section.id,f.title+' / '+section.heading)));
  const c=columnOf.get(id);
  return '<section class="article-column"><h2>放回主题里读</h2>'+link(base+columnRoute(c),c.title)+'<ul>'+related.map(l=>'<li>'+l+'</li>').join('')+'</ul></section>';
}
const pairings={
  'westward-classroom':'playing-for-tongji','wusong-in-photographs':'engineering-homework','canteen-table':'campus-and-neighbours','campus-message':'stage-belongs-to-students',
  'stage-belongs-to-students':'campus-message','playing-for-tongji':'westward-classroom','engineering-homework':'wusong-in-photographs','campus-and-neighbours':'canteen-table',
  'december-student-voices':'red-blue-lunchbox','red-blue-lunchbox':'december-student-voices','january-assembly':'two-cities-one-medical-class',
  'two-cities-one-medical-class':'january-assembly','digging-sanhaowu':'last-bus-to-jiading','last-bus-to-jiading':'digging-sanhaowu'
};
export function featurePage(base,f){
  const c=columnIds.get(f.category);
  const ids=featureSources(f);
  const citedAt=new Map(ids.map(id=>[id,[]]));
  const toc=f.sections.map(s=>link('#'+s.id,s.heading)).join('')+link('#evidence','材料怎样互证')+link('#sources','原始出处');
  const sections=f.sections.map((s,si)=>{
    const paras=s.paragraphs.map((p,pi)=>{
      const anchor='p-'+(si+1)+'-'+(pi+1);
      const signs=p.sources.map(id=>{
        const n=ids.indexOf(id)+1;
        citedAt.get(id).push(link('#'+anchor,'第'+(si+1)+'节第'+(pi+1)+'段'));
        return '<a href="#ref-'+n+'" aria-label="来源 '+n+'">['+n+']</a>';
      }).join(' ');
      const note = p.confidence
        ? '<span class="claim-note" data-confidence="'+esc(p.confidence)+'">'+badge(p.confidence)+' <span>'+esc(p.attribution)+'</span> <sup>'+signs+'</sup></span>'
        : ' <sup>'+signs+'</sup>';
      return '<p id="'+anchor+'">'+esc(p.text)+note+'</p>';
    }).join('');
    const events=s.events.map(id=>{const a=notes.get(id);return '<li>'+link(story(base,id),a.title)+' <small>'+esc(a.confidence)+'</small></li>';}).join('');
    const relatedEvents = events ? '<details class="event-links"><summary>查阅本节事件（'+s.events.length+'）</summary><ul>'+events+'</ul></details>' : '';
    return '<section class="prose-section deep-section" id="'+s.id+'"><h2>'+esc(s.heading)+'</h2>'+paras+relatedEvents+'</section>';
  }).join('');
  const refs=ids.map((id,i)=>{const s=sources[id];return '<li id="ref-'+(i+1)+'">'+link(s.url,s.title)+'<small>'+esc(s.publisher)+' / '+({zh:'中文',de:'德文',en:'英文'})[s.language]+'　'+'返回引文 '+citedAt.get(id).join('、')+'</small></li>';}).join('');
  const related=features.filter(x=>x!==f && (x.category===c.id || x.slug===pairings[f.slug]));
  const tags = decades(f).map(era=>link(base+'archive/?era='+era,era)).join('');
  return `<div class="reading-grid"><article>
    ${crumb(base,[link(base+'lore/','专题野史'),link(base+columnRoute(c),c.title)])}
    <header class="reading-head"><h1>${esc(f.title)}</h1>
      <div class="meta">${volumeTag(base,c)} ${badge(f.confidence)} ${lengthLabel(f)} ${duration(f)}
        <span>${ids.length} <span>份出处</span></span><span>${esc(f.period)}</span></div>
      <div class="tag-row"><div class="tags eras">${tags}</div>${f.topics?topicLinks(base,f.topics):''}</div>
    </header>
    ${summaryBox(f.deck)}${compactToc(toc)}${sections}
    <section class="evidence" id="evidence"><h2>材料怎样互证</h2><p>${esc(f.evidence)}</p></section>
    <section class="refs" id="sources"><h2>原始出处</h2><ol>${refs}</ol></section>
    </article><aside><div class="toc"><strong>本文目录</strong>${toc}</div></aside></div>
    <section class="read-next"><h2>接着读</h2><div class="cards">${related.map(next=>leadCard(base,next)).join('')}</div></section>
    ${readingTools}`;
}
