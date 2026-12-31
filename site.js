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
 ['torii-abend','Am Torii','At the torii'],['menue-shader','Menü','Menu'],['hud','HUD','HUD'],
 ['gruppe','Outfits','Outfits'],['fenster-stil','Fenstermodus','Window style'],
 ['bekleidung-shader','Garderobe','Wardrobe'],['torii-nacht','Vollmond','Full moon']
];
const path=id=>'assets/img/'+id+'.webp';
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
const links=all('nav a');
function updateNavigation(){
 bar.classList.toggle('scrolled',scrollY>25);
 let active=links.filter(a=>$(a.hash).getBoundingClientRect().top<=innerHeight*.32).pop()||links[0];
 if(innerHeight+scrollY>=document.documentElement.scrollHeight-4)active=links.at(-1);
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
function translate(lang){
 english=lang==='en';
 document.documentElement.lang=lang;
 document.title=english?'Kasane – Minecraft Java Client for Windows':'Kasane – Minecraft Java Client für Windows';
 all('[data-en]').forEach(n=>n.textContent=n.dataset[lang]);
 all('[data-label]').forEach(n=>n.setAttribute('aria-label',english?n.dataset.label:n.dataset.original));
 all('[data-lang]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.lang===lang)));
 language.querySelector('span').textContent=lang.toUpperCase();
 labelAudio();select(wing);updateNavigation();
}
const langFromURL=()=>new URL(location.href).searchParams.get('lang')==='en'?'en':'de';
all('[data-lang]').forEach(b=>b.onclick=()=>{
 const lang=b.dataset.lang;translate(lang);listLanguages(false);language.focus();
 const url=new URL(location.href);if(lang==='en')url.searchParams.set('lang',lang);else url.searchParams.delete('lang');
 if(location.protocol!=='file:')history.replaceState(null,'',url);
});
translate(langFromURL());
for(let i=0;i<16;i++){
 const leaf=document.createElement('span');
 leaf.style.cssText='left:'+(32+Math.random()*91)+'%;--op:'+(Math.random()*.42+.21)+';--delay:-'+(Math.random()*19)+'s;--t:'+(10+Math.random()*12)+'s';
 $('.petals').append(leaf);
}
// Keep the direct link independent of the optional version check.
if(location.protocol==='https:'){
 fetch('https://api.github.com/repos/Julio-de/Kasane-Releases/releases/latest',{credentials:'omit',referrerPolicy:'no-referrer'})
 .then(response=>response.ok?response.json():null).then(release=>{
   if(release&&/^v?\d+\.\d+\.\d+$/.test(release.tag_name)&&release.assets?.some(a=>a.name==='Kasane.exe')){
     $('.version').textContent=release.tag_name;
   }
 }).catch(()=>{});
}
