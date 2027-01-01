'use strict';
const $=q=>document.querySelector(q), all=q=>[...document.querySelectorAll(q)];
const bar=$('#topbar'), hamburger=$('#hamburger'), language=$('#lang'), choices=$('#languages'), sound=$('#audio');
const wings=[
 ['hoo','Hōō','Phönix','Phoenix'],['kyuubi-shader','Kyūbi','Neunschwänziger Fuchs','Nine-tailed fox'],
 ['ryuu-shader','Ryū','Drache','Dragon'],['sensu-shader','Sensu','Fächer','Folding fans'],
 ['tengu','Tengu','Rabenschwingen','Raven wings'],['raijin','Raijin','Donnertrommeln','Thunder drums'],
 ['nami','Nami','Große Welle','Great wave'],['hana','Hana','Kirschblüten','Cherry blossoms'],
 ['orizuru','Orizuru','Papierkranich','Paper crane']
];
const scenes=[
 ['torii-abend','Am Torii','At the torii'],['menue-spalten.jpg','Menü mit Spalten','Menu with columns'],['hud-anzeigen.jpg','HUD','HUD'],
 ['gruppe-nacht.jpg','Mit Freunden','With friends'],['menue-fenster.jpg','Menü mit Fenstern','Menu with windows'],
 ['bekleidung-shader','Garderobe','Wardrobe'],['torii-nacht','Vollmond','Full moon']
];
const path=id=>'assets/img/'+id+(id.includes('.')?'':'.webp');
let english=false, audioOn=false, wing=0, slide=0, group=scenes;
const dialog=$('#gallery'),shot=$('#shot');
let sounds={},lastHover=0;
function play(name){
 if(!audioOn)return;
 const clip=sounds[name]??=new Audio('assets/sound/'+name+'.mp3');
 clip.volume=name==='hover' ? .24 : .42;
 clip.currentTime=0;
 clip.play().catch(()=>{});
}
const volume=$('#volume');
try{
 const saved=localStorage.getItem('kasane.musicVolume');
 if(saved!==null && /^([0-9]{1,2}|100)$/.test(saved))volume.value=saved;
}catch{}
function showVolume(){
 const value=volume.value+'%';
 $('#volume-value').value=value;
 volume.setAttribute('aria-valuetext',value);
}
showVolume();
volume.addEventListener('input',()=>{
 showVolume();
 if(gain&&track&&audioOn){
  const now=context.currentTime;
  const current=gain.gain.value;
  gain.gain.cancelScheduledValues(now);
  gain.gain.setValueAtTime(current,now);
  gain.gain.linearRampToValueAtTime(volume.valueAsNumber/100,now+.03);
 }
 try{localStorage.setItem('kasane.musicVolume',volume.value)}catch{}
});
function labelAudio(){
 $('#volume-control').hidden=!audioOn;
 sound.setAttribute('aria-pressed',String(audioOn));
 sound.querySelector('span').textContent=english?(audioOn?'Sound on':'Sound off'):(audioOn?'Sound an':'Sound aus');
}
let context, gain, track, loading, turn=0;
async function loadTrack(){
 const parts=await Promise.all(Array.from({length:12},async (_,i)=>{
  const response=await fetch('assets/sound/ambient/'+i+'.bin');
  if(!response.ok)throw Error('Audio unavailable');
  return response.arrayBuffer();
 }));
 const buffer=await context.decodeAudioData(await new Blob(parts).arrayBuffer());
 track=context.createBufferSource();
 track.buffer=buffer;
 track.loop=true;
 track.connect(gain);
 track.start();
}
sound.addEventListener('click',async ()=>{
 const id=++turn;
 audioOn=!audioOn;labelAudio();
 if(!audioOn){
  Object.values(sounds).forEach(s=>s.pause());
  if(context)await context.suspend();
  return;
 }
 try{
  if(!context){
   context=new AudioContext();
   gain=context.createGain();
   gain.connect(context.destination);
  }
  gain.gain.cancelScheduledValues(context.currentTime);
  gain.gain.setValueAtTime(0,context.currentTime);
  if(!track)sound.querySelector('span').textContent=english?'Loading…':'Lädt …';
  await context.resume();
  if(id!==turn)return;
  loading??=loadTrack().catch(error=>{loading=null;throw error});
  await loading;
  if(id!==turn)return;
  labelAudio();
  gain.gain.setValueAtTime(0,context.currentTime);
  gain.gain.linearRampToValueAtTime(volume.valueAsNumber/100,context.currentTime+1.05);
 }catch{
  if(id!==turn)return;
  audioOn=false;labelAudio();
  sound.querySelector('span').textContent=english?'Retry sound':'Ton erneut starten';
 }
});
document.addEventListener('pointerover',e=>{
 const item=e.target.closest('button,a,summary');
 if(e.pointerType==='mouse'&&item&&!item.contains(e.relatedTarget)&&performance.now()-lastHover>125){
   lastHover=performance.now();play('hover');
 }
});
document.addEventListener('click',e=>{
 if(e.target.closest('button:not(#audio):not([data-wing]),summary,nav a'))play('klick');
});
function menu(open){
 bar.classList.toggle('show',open);hamburger.setAttribute('aria-expanded',String(open));
 hamburger.querySelector('use').setAttribute('href',open?'#i-close':'#i-menu');
}
function listLanguages(show){
 choices.hidden=!show;language.setAttribute('aria-expanded',String(show));
}
hamburger.onclick=()=>menu(!bar.classList.contains('show'));
language.onclick=()=>{menu(false);listLanguages(choices.hidden)};
document.addEventListener('click',e=>{
 if(!e.target.closest('.language'))listLanguages(false);
 if(!e.target.closest('#hamburger'))menu(false);
});
const links=all('#nav a');
function updateNavigation(){
 bar.classList.toggle('scrolled',scrollY>25);
 const route=document.body.dataset.route;
 let active=links.find(a=>a.pathname.endsWith('/'+route+'.html'))||links[0];
 if(route==='index'){
  active=links.filter(a=>a.hash&&$(a.hash).getBoundingClientRect().top<=innerHeight*.32).pop()||links[0];
  if(innerHeight+scrollY>=document.documentElement.scrollHeight-4)active=links.at(-1);
 }
 links.forEach(a=>{
  a.classList.toggle('current',a===active);
  if(a===active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');
 });
}
window.addEventListener('scroll',updateNavigation,{passive:true});
window.addEventListener('resize',()=>{updateNavigation();if(innerWidth>850)menu(false)});
updateNavigation();

wings.forEach(([file,title],i)=>{
 const btn=document.createElement('button'),img=document.createElement('img');
 btn.dataset.wing=i;img.src=path(file);img.alt='';img.loading='lazy';
 btn.append(img,title);btn.onclick=()=>{select(i);play('blueten')};
 $('.wings').append(btn);
});
function select(index){
 wing=(index+wings.length)%wings.length;
 const [file,title,de,en]=wings[wing];
 $('#outfit').src=path(file);$('#outfit').alt=title;
 $('#lookname').textContent=title;$('#lookdesc').textContent=english?en:de;
 all('[data-wing]').forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===wing)));
}
all('[data-wing-step]').forEach(el=>el.onclick=()=>select(wing+Number(el.dataset.wingStep)));
function describe(index){
 slide=(index+group.length)%group.length;
 const item=group[slide];
 shot.src=path(item[0]);
 shot.alt=group===wings?item[1]+' · '+item[english?3:2]:item[english?2:1];
 $('#caption').textContent=shot.alt;
 $('#count').textContent=String(slide+1).padStart(2,'0')+' / '+String(group.length).padStart(2,'0');
}
function gallery(items,index){
 group=items;describe(index);dialog.showModal();
}
all('[data-gallery]').forEach(btn=>btn.onclick=()=>gallery(scenes,+btn.dataset.gallery));
$('#enlarge').onclick=()=>gallery(wings,wing);
all('[data-step]').forEach(b=>b.onclick=()=>describe(slide+Number(b.dataset.step)));
const pics=all('[data-pic]');
pics.forEach((b,i)=>b.onclick=()=>gallery(pics.map(n=>{const g=n.firstChild;return ['../guide/'+g.getAttribute('src').slice(13),g.alt,g.alt]}),i));
$('.close').onclick=()=>dialog.close();
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
dialog.addEventListener('close',()=>{if(group===wings)select(slide)});
document.addEventListener('keydown',e=>{
 if(dialog.open){
   if(e.key==='ArrowRight')describe(slide+1);
   if(e.key==='ArrowLeft')describe(slide-1);
 }else if(e.key==='Escape'){
  if(!choices.hidden){listLanguages(false);language.focus()}
  if(bar.classList.contains('show')){menu(false);hamburger.focus()}
 }
});
let start;
shot.addEventListener('touchstart',e=>{start=e.touches[0].clientX},{passive:true});
shot.addEventListener('touchend',e=>{let dx=e.changedTouches[0].clientX-start;if(Math.abs(dx)>45)describe(slide-Math.sign(dx))},{passive:true});

all('[data-en]').forEach(n=>n.dataset.de=n.textContent);
all('[data-label]').forEach(n=>n.dataset.original=n.getAttribute('aria-label'));

// Module: Kategorie wählen, Clip aus dem Spiel dazu, Beschreibung beim Antippen
const kinds=[
 ['combat','Kampf','Combat','#e2553d','#7c2a20'],['movement','Bewegung','Movement','#f0a45a','#8a4c22'],
 ['automation','Automatik','Automation','#c1afff','#57438f'],['world','Welt','World','#86b581','#315c46'],
 ['view','Sicht','View','#6f9fdc','#294672'],['hud','HUD','HUD','#f2a7bb','#8f4059']
];
const still=matchMedia('(prefers-reduced-motion: reduce)');
let kind=0,picked=0;
const clip=$('#clip'),names=$('#names');
let clipSeen=false;
function runClip(){if(clipSeen&&!still.matches&&document.body.dataset.route==='index')clip.play().catch(()=>{});else clip.pause()}
function pick(i){
 picked=i;
 const m=modules[kinds[kind][0]][i];
 $('#modname').textContent=m[english?1:0];$('#modtext').textContent=m[english?3:2]+'.';
 [...names.children].forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)));
}
function labelModules(){
 all('#kinds button').forEach((b,i)=>b.firstChild.textContent=kinds[i][english?2:1]);
 names.replaceChildren(...modules[kinds[kind][0]].map((m,i)=>{
  const b=document.createElement('button');b.textContent=m[english?1:0];b.onclick=()=>pick(i);return b;
 }));
 pick(picked);
}
function choose(i,focus){
 kind=(i+kinds.length)%kinds.length;picked=0;
 const [id,,,a,b]=kinds[kind],box=$('#features');
 box.style.setProperty('--a',a);box.style.setProperty('--b',b);
 all('#kinds button').forEach((t,n)=>{t.setAttribute('aria-selected',String(n===kind));t.tabIndex=n===kind?0:-1;if(n===kind&&focus)t.focus()});
 $('#modulepanel').setAttribute('aria-labelledby','kind-'+id);
 clip.poster='assets/img/clip-'+id+'.jpg';clip.src='assets/video/'+id+'.mp4';
 labelModules();runClip();
}
kinds.forEach(([id],i)=>{
 const b=document.createElement('button'),n=document.createElement('small');
 b.role='tab';b.id='kind-'+id;b.setAttribute('aria-controls','modulepanel');n.textContent=modules[id].length;
 b.append('',n);b.prepend(document.createTextNode(kinds[i][1]));b.onclick=()=>choose(i);
 $('#kinds').append(b);
});
$('#kinds').addEventListener('keydown',e=>{
 const step={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.key];
 if(step){e.preventDefault();choose(kind+step,true)}
});
choose(0);

// Menüvergleich
$('#slice').addEventListener('input',e=>$('#compare').style.setProperty('--x',e.target.value+'%'));

// Trailer: lädt erst beim Abspielen, auf kleinen Bildschirmen die kleinere Datei
const film=$('#film'),playFilm=$('#play');
// The short preview has no audio track. Leave the full player untouched until click.
const preview=document.createElement('video');
preview.className='teaser-film';
preview.muted=true;
preview.playsInline=true;
preview.setAttribute('aria-hidden','true');
film.after(preview);
let inFrame=false,previewDone=false;
function syncPreview(){
 if(!inFrame||document.hidden||still.matches||previewDone||navigator.connection?.saveData){
  preview.pause();
  preview.classList.remove('show');
  return;
 }
 if(!preview.src)preview.src='assets/video/preview.mp4';
 preview.play().catch(()=>preview.classList.remove('show'));
}
function finishPreview(){
 previewDone=true;
 syncPreview();
}
preview.onplaying=()=>{if(!preview.paused)preview.classList.add('show')};
preview.onended=finishPreview;
preview.onerror=finishPreview;
new IntersectionObserver(entries=>{
 inFrame=entries.at(-1).intersectionRatio>=.3;
 syncPreview();
},{threshold:[0,.3]}).observe(film);
document.addEventListener('visibilitychange',syncPreview);
still.addEventListener('change',syncPreview);
function startFilm(){
 finishPreview();
 if(audioOn)sound.click();
 if(!film.src)film.src='assets/video/trailer'+(Math.min(innerWidth,innerHeight)<700?'-720':'')+'.mp4';
 film.controls=true;playFilm.hidden=true;film.play().catch(()=>{});film.focus();
}
playFilm.onclick=startFilm;
$('#to-film').addEventListener('click',startFilm);
film.addEventListener('play',()=>{if(audioOn)sound.click()});
film.addEventListener('ended',()=>{film.controls=false;playFilm.hidden=false;film.load()});

// Titelfilm und Modulclip laufen nur, solange man sie sieht
const scene=$('.scene');
function watch(el,run){
 new IntersectionObserver(([e])=>run(e.isIntersecting),{rootMargin:'80px'}).observe(el);
}
watch(clip,seen=>{clipSeen=seen;runClip()});
watch(scene,seen=>{
 if(still.matches||!seen)return scene.pause();
 if(!scene.src)scene.src=scene.dataset.src;
 scene.play().catch(()=>{});
});

wings.forEach(([file,title],i)=>{
 const a=document.createElement('a'),img=document.createElement('img'),t=document.createElement('span');
 a.href='cosmetics.html';img.src=path(file);img.alt='';img.loading='lazy';t.textContent=title;
 a.addEventListener('click',()=>select(i));a.append(img,t);$('#strip').append(a);
});
function translate(lang){
 english=lang==='en';
 document.documentElement.lang=lang;
 document.title=english?'Kasane – Minecraft Java Client for Windows and Mac':'Kasane – Minecraft Java Client für Windows und Mac';
 all('[data-en]').forEach(n=>n.textContent=n.dataset[lang]);
 all('[data-pic] img').forEach(n=>{
  n.dataset.de??=n.alt;n.alt=english?n.dataset.alt:n.dataset.de;
  const src=n.dataset.src+lang+'.jpg';if(n.getAttribute('src')!==src)n.src=src;
 });
 all('[data-label]').forEach(n=>n.setAttribute('aria-label',english?n.dataset.label:n.dataset.original));
 all('[data-lang]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.lang===lang)));
 language.querySelector('span').textContent=lang.toUpperCase();
 labelAudio();select(wing);updateNavigation();pageTitle();labelModules();
}
const langFromURL=()=>new URL(location.href).searchParams.get('lang')==='en'?'en':'de';
all('[data-lang]').forEach(b=>b.onclick=()=>{
 const lang=b.dataset.lang;translate(lang);listLanguages(false);language.focus();
 const url=new URL(location.href);if(lang==='en')url.searchParams.set('lang',lang);else url.searchParams.delete('lang');
 if(location.protocol!=='file:')history.replaceState(null,'',url);
});
function pageTitle(){
 const route=document.body.dataset.route;
 if(route!=='index')document.title='Kasane · '+({downloads:'Downloads',anleitung:english?'Guide':'Anleitung',cosmetics:'Cosmetics',kontakt:english?'Contact':'Kontakt'})[route];
 all('a[href]').forEach(a=>{
  if(a.origin!==location.origin||a.getAttribute('href').startsWith('#'))return;
  a.search=english?'?lang=en':'';
 });
}
translate(langFromURL());
// Keep the direct link independent of the optional version check.
if(location.protocol==='https:'){
 fetch('https://api.github.com/repos/Julio-de/Kasane-Releases/releases?per_page=20',{credentials:'omit',referrerPolicy:'no-referrer'})
 .then(response=>response.ok?response.json():null).then(list=>{
  if(!Array.isArray(list))return;
  const ready=list.filter(x=>!x.draft&&x.assets?.some(a=>a.name==='Kasane.exe'));
  const stable=ready.find(x=>!x.prerelease&&/^v\d+\.\d+\.\d+$/.test(x.tag_name));
  const beta=ready.find(x=>x.prerelease&&/^v\d+\.\d+\.\d+-beta$/.test(x.tag_name));
  const mac=list.find(x=>!x.draft&&x.assets?.some(a=>a.name==='Kasane-mac.zip'));
  if(mac){$('#mac').href=mac.assets.find(a=>a.name==='Kasane-mac.zip').browser_download_url;$('#macversion').textContent=mac.tag_name}
  if(stable)all('.version').forEach(n=>n.textContent=stable.tag_name);
  const parts=x=>x.tag_name.match(/\d+/g).map(Number);
  const newer=beta&&(!stable||parts(beta).map((n,i)=>n-parts(stable)[i]).find(Boolean)>0);
  if(newer){$('#beta').textContent=beta.tag_name;$('#beta').href='https://github.com/Julio-de/Kasane-Releases/releases/tag/'+beta.tag_name}
  else if(stable)$('#beta').closest('li').hidden=true;
 }).catch(()=>{});
}

const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const opening=$('#opening'), blade=opening.querySelector('video');
let safety,ending;
function endIntro(){
 clearTimeout(safety);
 clearTimeout(ending);
 opening.close();
 blade.pause();
 opening.classList.remove('cut');
 document.body.classList.remove('drawing');
}
function cut(){
 if(!opening.open||opening.classList.contains('cut'))return;
 opening.classList.add('cut');
 ending=setTimeout(endIntro,540);
}
function begin(){
 if(opening.open)return;
 opening.showModal();
 document.body.classList.add('drawing');
 blade.currentTime=0;
 function centerBlade(){
  const p=Math.min(1,Math.max(0,(blade.currentTime-.85)/1.45));
  blade.style.transform="translateX("+(-19*(1-p*p*(3-2*p)))+"%)";
  if(opening.open && p<1)requestAnimationFrame(centerBlade);
 }
 centerBlade();
 blade.playbackRate=1.28;
 safety=setTimeout(endIntro,4600);
 blade.play().catch(endIntro);
}
blade.ontimeupdate=()=>{if(blade.currentTime>2.56)cut()};
blade.onended=cut;
opening.onclick=endIntro;
opening.oncancel=endIntro;
$('#replay').onclick=begin;
if(document.body.dataset.route==='index'&&!location.hash&&!reduced.matches){
 try{
  if(!sessionStorage.getItem('kasane.seen')){
   sessionStorage.setItem('kasane.seen','yes');begin();
  }
 }catch{}
}
// Ziel im Text. Fehlernummern klappen dabei auf
function aim(){
 const target=location.hash&&document.getElementById(location.hash.slice(1));
 if(target&&target.tagName==='DETAILS')target.open=true;
 return target;
}
window.addEventListener('hashchange',aim);
if(aim())document.fonts.ready.then(()=>aim().scrollIntoView({behavior:'instant'}));
// Inhalt der Anleitung: markiert den Abschnitt, in dem man gerade liest
const parts=all('.part'),toc=all('.toc a');
function readPart(){
 if(document.body.dataset.route!=='anleitung')return;
 let now=parts.filter(p=>p.getBoundingClientRect().top<=innerHeight*.35).pop()||parts[0];
 if(innerHeight+scrollY>=document.documentElement.scrollHeight-4)now=parts.at(-1);
 toc.forEach(a=>{const on=a.hash==='#'+now.id;if(on)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')});
}
window.addEventListener('scroll',readPart,{passive:true});
readPart();
const routes=['index','downloads','cosmetics','anleitung','kontakt'];
function routeTo(){
 const route=location.pathname.split('/').pop().split('.')[0]||'index';
 if(!routes.includes(route))return;
 document.body.dataset.route=route;
 placeControls();
 all('[data-page]').forEach(el=>el.hidden=el.dataset.page!==route);
 translate(langFromURL());
 const target=aim();
 if(target)target.scrollIntoView({behavior:'instant'});
 else window.scrollTo({top:0,behavior:'instant'});
 if(route!=='index')film.pause();
 runClip();updateNavigation();
}
document.addEventListener('click',e=>{
 const a=e.target.closest('a');
 if(!a||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||a.origin!==location.origin||a.target||location.protocol==='file:')return;
 if(a.pathname===location.pathname)return;
 if(!routes.includes(a.pathname.split('/').pop().split('.')[0]||'index'))return;
 e.preventDefault();
 const change=()=>{history.pushState(null,'',a.href);routeTo()};
 if(!reduced.matches&&document.startViewTransition)document.startViewTransition(change);
 else change();
});
window.addEventListener('popstate',routeTo);
function placeControls(){
 const foot=$('.hero-foot');
 if(document.body.dataset.route==='index')$('.hero').append(foot);
 else $('main').append(foot);
}
placeControls();

// A single composited glow, with no animation loop while the pointer is idle.
const glowMode=matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
const halo=document.createElement('div');
halo.className='cursor-halo';
document.body.append(halo);
function hideHalo(){halo.style.opacity='0'}
function moveHalo(e){
 if(e.pointerType!=='mouse')return hideHalo();
 halo.style.transform=`translate3d(${e.clientX-58}px,${e.clientY-58}px,0)`;
 halo.style.opacity='1';
}
function syncHalo(){
 hideHalo();
 if(glowMode.matches)window.addEventListener('pointermove',moveHalo,{passive:true});
 else window.removeEventListener('pointermove',moveHalo);
}
glowMode.addEventListener('change',syncHalo);
document.documentElement.addEventListener('pointerleave',hideHalo);
window.addEventListener('blur',hideHalo);
syncHalo();

// Animate on the first approach from below. Never hide content while waiting.
const entrances=new IntersectionObserver(entries=>{
 for(const entry of entries){
  if(!entry.isIntersecting)continue;
  const el=entry.target;
  entrances.unobserve(el);
  if(still.matches||entry.boundingClientRect.top<innerHeight*.28||el.matches(':focus-within'))continue;
  const media=el.matches('.stage,.compare,.strip,.film,.shot,.look');
  const motion=el.animate([
   {opacity:0,transform:media?'translateY(32px) scale(.978)':'translateY(24px)'},
   {opacity:1,transform:'none'}
  ],{duration:media?880:680,easing:'cubic-bezier(.2,.72,.24,1)'});
  const stop=()=>motion.cancel();
  still.addEventListener('change',stop);
  motion.finished.catch(()=>{}).finally(()=>still.removeEventListener('change',stop));
 }
},{rootMargin:'0px 0px -5% 0px'});
all('.film,.head,.stage,#modulepanel,.compare,.shot,.strip,.answers,.get,.steps,.compat,.part,.look,.extra,.contact h3').forEach(el=>entrances.observe(el));
