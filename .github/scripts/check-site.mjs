import {readFile,stat} from 'node:fs/promises';
import path from 'node:path';
const base='https://marcelojfc.github.io/Lune_X/';
const files=['index.html','music.html','discography.html','about.html','collaborations.html','press.html','privacy.html','legal.html','links/index.html'];
const routes=['','en/','es/'].flatMap(lang=>files.map(file=>lang+file));
const errors=[];let references=0;
const pages=new Map(await Promise.all(routes.map(async file=>[file,await readFile(file,'utf8')])));
for(const [file,html] of pages){
 const lang=file.startsWith('en/')?'en':file.startsWith('es/')?'es':'it';
 const canonical=base+file.replace(/index\.html$/,'');
 if(!html.includes(`<html lang="${lang}"`))errors.push(`${file}: language`);
 if((html.match(/<h1\b/g)||[]).length!==1)errors.push(`${file}: H1`);
 if(!html.includes(`rel="canonical" href="${canonical}"`))errors.push(`${file}: canonical`);
 for(const locale of ['it','en','es','x-default'])if(!html.includes(`hreflang="${locale}"`))errors.push(`${file}: ${locale} alternate`);
 if(!html.includes('https://fablesh.com/artists/lune-x'))errors.push(`${file}: Fablesh unavailable`);
 for(const block of html.matchAll(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g))try{JSON.parse(block[1])}catch{errors.push(`${file}: malformed structured data`)}
 for(const set of html.matchAll(/srcset="([^"]+)"/g))for(const item of set[1].split(',')){
  const rel=item.trim().split(/\s+/)[0];try{await stat(path.resolve(path.dirname(file),rel));references++}catch{errors.push(`${file}: missing responsive image ${rel}`)}
 }
 for(const match of html.matchAll(/(?:href|src)="([^"]+)"/g)){
  const raw=match[1].replace(/&amp;/g,'&');if(/^(?:https?:|mailto:|tel:|data:|javascript:)/.test(raw))continue;
  const [rel,fragment]=raw.split('#');const clean=decodeURIComponent(rel.split('?')[0]);
  let target=path.resolve(path.dirname(file),clean||'.');
  if(!clean)target=path.resolve(file);
  try{const info=await stat(target);if(info.isDirectory())target=path.join(target,'index.html');await stat(target);references++;
   if(fragment && target.endsWith('.html')){const text=await readFile(target,'utf8');if(!text.includes(`id="${decodeURIComponent(fragment)}"`))errors.push(`${file}: missing anchor ${raw}`)}
  }catch{errors.push(`${file}: missing ${raw}`)}
 }
}
const sitemap=await readFile('sitemap.xml','utf8');
const locs=[...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(x=>x[1]);
if(locs.length!==27||new Set(locs).size!==27)errors.push('Sitemap must contain 27 distinct URLs');
for(const route of routes)if(!locs.includes(base+route.replace(/index\.html$/,'')))errors.push('Missing sitemap route '+route);
console.log(JSON.stringify({pages:routes.length,localReferences:references,sitemapUrls:locs.length,errors},null,2));
if(errors.length)process.exitCode=1;
