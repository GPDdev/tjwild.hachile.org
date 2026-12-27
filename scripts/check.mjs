import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { features, columns, topics, featureRoute, columnRoute, featureSources, validateFeatures, esc } from './features.mjs';
import { articles, editions, sources, grades, publicAssets, checkCatalog } from './catalog.mjs';

validateFeatures();
checkCatalog(features.flatMap(featureSources));
const output=fileURLToPath(new URL('../_site/',import.meta.url));
async function inventory(dir) {
  const files=[];
  for (const entry of await readdir(dir,{withFileTypes:true})) {
    const location=join(dir,entry.name);
    if(entry.isDirectory()) files.push(...await inventory(location));
    else { assert.ok(entry.isFile()); files.push(relative(output,location).replaceAll('\\','/')); }
  }
  return files;
}
const longPages=['lore/',...columns.map(columnRoute),...features.map(featureRoute)].map(route=>route+'index.html');
const expected=[...longPages,...editions.map(e=>e.route+'index.html'),'index.html','archive/index.html','timeline/index.html','entities/index.html','wild/index.html','sources/index.html','404.html','CNAME','.nojekyll','robots.txt','sitemap.xml',...publicAssets.map(n=>'assets/'+n),...articles.map(a=>'stories/'+a.slug+'/index.html')];
const originalFiles = expected.filter(n => n.endsWith('/index.html') || n === 'index.html');
const editionsToCheck = ['fz', 'en', 'ja', 'ko', 'de', 'fr', 'it'];
expected.push('search.json','terms.html', 'languages/campus.js', 'languages/campus.css');
for (const code of editionsToCheck) {
  expected.push(code+'/search.json',code + '/terms.html', ...originalFiles.map(file => code + '/' + file));
  if ((await readFile(join(output,code,'index.html'),'utf8')).includes('/languages/'+code+'.js')) expected.push('languages/'+code+'.js');
}
assert.deepEqual((await inventory(output)).sort(),expected.sort(),'Unexpected files in the Pages artifact');
const files=new Set(expected);
for(const code of ['',...editionsToCheck]) {
  const prefix=code?code+'/':'';
  const titles=JSON.parse(await readFile(join(output,prefix,'search.json'),'utf8'));
  assert.equal(new Set(titles.map(([url])=>url)).size,articles.length+features.length);
  for (const [url,title] of titles) {
    assert.ok(url.startsWith('/'+prefix) && files.has(url.slice(1)+'index.html') && title);
  }
  const front=await readFile(join(output,prefix+'index.html'),'utf8');
  assert.equal((front.match(/class="card"/g)||[]).length,4+columns.length+editions.length);
  assert.ok(front.includes('id="campus-language"') && front.includes('href="./timeline/"'));
  const archive=await readFile(join(output,prefix+'archive/index.html'),'utf8');
  assert.equal((archive.match(/data-index="/g)||[]).length,titles.length);
  for (const group of ['era','column','type','grade']) assert.ok(archive.includes('name="'+group+'"'));
}
const html=new Map();
for(const name of expected.filter(n=>n.endsWith('.html'))) html.set(name,await readFile(join(output,name),'utf8'));
const anchorsByPage = new Map();
function anchorsFor(name) {
  if (!anchorsByPage.has(name)) {
    const matches = [...html.get(name).matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
    const anchors = new Set(matches);
    assert.equal(anchors.size,matches.length,'Repeated anchor in '+name);
    anchorsByPage.set(name,anchors);
  }
  return anchorsByPage.get(name);
}
for (const [name,page] of html) {
  if (!name.endsWith("terms.html") && !editionsToCheck.includes(name.split("/")[0])) {
  const footer = page.match(/<footer\b[^>]*>([\s\S]*?)<\/footer>/)?.[1] ?? '';
  const footerText = footer.replace(/<[^>]*>/g,'').replace(/\s+/g,' ');
  assert.ok(footerText.includes('同济大学校史、精神与文化交流群 同舟共济会QQ群1101135584'), name+' is missing the QQ group in its footer');
  } else {
    assert.ok(page.includes('id="campus-language"'), name+" lacks a language switch");
    assert.ok(page.includes('1101135584') || name.endsWith("terms.html"), name+" lacks the group ID");
  }
  assert.equal((page.match(/<h1[ >]/g)||[]).length,1,name);
  anchorsFor(name);
  for (const link of page.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
    const target=link[1].replaceAll('&amp;','&');
    if (/^(https:|mailto:)/.test(target)) continue;
    const url=new URL(target,'https://archive.test/'+name);
    const p=url.pathname.slice(1)+(url.pathname.endsWith('/')?'index.html':'');
    assert.ok(files.has(p),name+' -> '+p);
    if(url.hash) assert.ok(anchorsFor(p).has(url.hash.slice(1)),name+' -> '+p+url.hash);
  }
}
for(const a of articles) {
  const detail=html.get('stories/'+a.slug+'/index.html');
  assert.ok(detail.includes(a.confidence) && Object.hasOwn(grades,a.confidence));
  const refs=new Set(a.sections.flatMap(s=>s.sources));
  for(const id of refs) assert.ok(detail.includes(sources[id].url.replaceAll('&','&amp;')), id);
  assert.equal(html.get('wild/index.html').includes('href="../stories/'+a.slug+'/"'),a.kind==='野史');
}
assert.equal(new Set(editions.map(e=>e.date)).size,editions.length);
for (const edition of editions) {
  const page=html.get(edition.route+'index.html');
  const editionSlugs=new Set(edition.entries.map(a=>a.slug));
  assert.ok(page.includes('data-edition-links') && page.includes('id="filters"'));
  const searchable=[...page.matchAll(/<li data-grade="([^"]+)" data-index="([^"]+)">/g)];
  assert.equal(searchable.length, edition.entries.length, 'Every entry needs a searchable row');
  const counts=new Map();
  for(const [,grade,index] of searchable) {
    assert.ok(Object.hasOwn(grades,grade) && index.includes(grade));
    counts.set(grade,(counts.get(grade)||0)+1);
  }
  for(const grade of Object.keys(grades)) {
    assert.ok(page.includes('<option value="'+grade+'">'));
    assert.equal(counts.get(grade)||0,edition.entries.filter(a=>a.confidence===grade).length);
  }
  for (const column of columns) {
    const present=column.events.some(slug=>editionSlugs.has(slug));
    assert.equal(page.includes('href="#'+column.id+'"'),present,'Edition navigation '+edition.date+' '+column.id);
    assert.equal(page.includes('id="'+column.id+'"'),present,'Edition section '+edition.date+' '+column.id);
  }
  for (const slug of edition.features) {
    const feature=features.find(f=>f.slug===slug);
    assert.ok(feature && page.includes('href="../../'+featureRoute(feature)+'"'),'Missing essay '+slug);
  }
  for (const other of editions.filter(e=>e!==edition)) assert.ok(page.includes('href="../../'+other.route+'"'),'Missing edition '+other.date);
  const listed=[...page.matchAll(/href="\.\.\/\.\.\/stories\/([a-z0-9-]+)\/"/g)].map(m=>m[1]);
  assert.deepEqual(listed.sort(),edition.entries.map(a=>a.slug).sort(),'Edition list must contain exactly its own entries');
  for (const entry of edition.entries) {
    const story=html.get('stories/'+entry.slug+'/index.html');
    assert.ok(story.includes('../../'+edition.route));
    if (entry.summary===entry.sections[0].text) {
      assert.ok(!story.includes('class="standfirst"'));
      for (const section of entry.sections) assert.ok(story.includes(esc(section.text)+'\u00a0<sup>'));
    }
  }
}
for(const feature of features) {
  const route = featureRoute(feature);
  const page = html.get(route+'index.html');
  const ids = featureSources(feature);
  for (const topic of feature.topics ?? []) {
    const topicId = topics.get(topic);
    const group = html.get('lore/index.html').match(new RegExp('<section id="'+topicId+'">([\\s\\S]*?)</section>'))?.[1];
    assert.ok(group?.includes('href="../'+route+'"'),feature.slug+' missing from '+topic);
    assert.ok(html.get('index.html').includes('href="./lore/#'+topicId+'"'));
  }
  assert.ok(html.get(columnRoute(columns.find(c=>c.id===feature.category))+'index.html').includes(route));
  assert.ok(html.get('archive/index.html').includes(route));
  for(const id of ids) assert.ok(page.includes(esc(sources[id].url)), feature.slug+' '+id);
  for(const [si,section] of feature.sections.entries()) {
    for(const [pi,paragraph] of section.paragraphs.entries()) {
      assert.ok(page.includes(esc(paragraph.text)),feature.slug+' '+section.id);
      if (paragraph.confidence) {
        const para = page.match(new RegExp('<p id="p-'+(si+1)+'-'+(pi+1)+'">([\\s\\S]*?)</p>'))?.[1];
        assert.ok(para?.includes('data-confidence="'+esc(paragraph.confidence)+'"') && para.includes(esc(paragraph.attribution)),feature.slug+' missing claim attribution');
      }
      for(const id of paragraph.sources) {
        const n = ids.indexOf(id)+1;
        const reference = page.match(new RegExp('<li id="ref-'+n+'">([\\s\\S]*?)</li>'))?.[1];
        assert.ok(reference?.includes('href="#p-'+(si+1)+'-'+(pi+1)+'"'),feature.slug+' citation return');
      }
    }
    for(const id of section.events) assert.ok(html.get('stories/'+id+'/index.html').includes(route+'#'+section.id),'Missing event backlink '+id);
  }
}
const saved=articles[0].publication;
try {
  articles[0].publication='hold';
  assert.throws(checkCatalog,/Only reviewed public entries/);
} finally { articles[0].publication=saved; }
assert.equal((await readFile(join(output,'CNAME'),'utf8')).trim(),'tjwild.hachile.org');
console.log('Verified '+html.size+' HTML pages, internal links, fragments, sources and the public file allowlist.');
