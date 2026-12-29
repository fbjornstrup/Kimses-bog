
const ids=['question','kim','thomas'].map(id=>document.getElementById(id))
const dilemmas=[ids.map(el=>el.textContent),['Your chairman wants someone fired. Do you refuse?','A country manager criticised the chairman six months before retirement. Kim argued that a warning was enough and refused to fire him. The chairman went ahead himself. Kim still wonders whether he should have resigned.','Thomas asks how hierarchy gets in the way of honest conversation. Think of a principle you admire in a leader. Would you still defend it if doing so could cost you your job?'],['How quickly should you act when a decision will hurt?','Kim argues for acting once the need for change is clear. Putting off an uncomfortable decision can leave the entire business with fewer options.','Thomas points to the emotional cost of a decision that benefits the organisation. A leader may have several workable choices. What would each one mean for the people affected?']]
const tabs=document.querySelectorAll('.choices button')
const arrows=document.querySelectorAll('.step button');
arrows.forEach((b,i)=>b.onclick=()=>{
 const index=[...tabs].findIndex(x=>x.getAttribute('aria-pressed')==='true');
 tabs[(index+(i?1:-1)+tabs.length)%tabs.length].click();
});
tabs.forEach((b,i)=>b.onclick=()=>{
 document.getElementById('count').textContent='0'+(i+1)+' / 03';
 tabs.forEach(t=>t.setAttribute('aria-pressed',String(t===b)));ids.forEach((e,j)=>{e.textContent=dilemmas[i][j];e.classList.remove("change");void e.offsetWidth;e.classList.add("change")})})
const video=document.querySelector('video')
document.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>{const d=document.getElementById(b.dataset.open);d.showModal();d.scrollTop=0;if(d.id==='film')video.play().catch(()=>{})})
document.querySelectorAll('dialog').forEach(d=>{d.querySelector('.close').onclick=()=>d.close();d.onclick=e=>{if(e.target===d)d.close()};d.onclose=()=>{if(d.id==='film'){video.pause();video.currentTime=0}}})
const toggle=document.querySelector('#menu'), menuNav=document.querySelector('#nav');
function showMenu(open){
 menuNav.classList.toggle('visible',open);
 toggle.setAttribute('aria-expanded',String(open));
 toggle.setAttribute('aria-label',open?'Close navigation':'Open navigation');
}
toggle.onclick=()=>showMenu(!menuNav.classList.contains('visible'));
menuNav.addEventListener('click',()=>showMenu(false));
document.addEventListener('pointerdown',e=>{
 if(menuNav.classList.contains('visible')&&!toggle.contains(e.target)&&!menuNav.contains(e.target))showMenu(false);
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menuNav.classList.contains('visible')){showMenu(false);toggle.focus()}});
document.addEventListener('focusin',e=>{if(!e.target.closest('header'))showMenu(false)});
const reader=document.querySelector('#sample'),sizes=reader.querySelectorAll('.type button');
let size=19;
sizes.forEach((b,i)=>b.onclick=()=>{
 size=Math.max(15,Math.min(27,size+(i?2:-2)));
 reader.style.setProperty('--size',size+'px');
 sizes[0].disabled=size===15;sizes[1].disabled=size===27;measure();
});
function measure(){
 reader.style.setProperty('--progress',100*Math.min(1,(reader.scrollTop+reader.clientHeight)/Math.max(1,reader.scrollHeight))+'%');
}
reader.addEventListener('scroll',measure);
new ResizeObserver(measure).observe(reader);
const links=[...menuNav.querySelectorAll('a')];
const beam=menuNav.querySelector('.beam');
const narrow=matchMedia('(max-width: 959px)');
let current=links[0];
function illuminate(link){
 if(narrow.matches)return;
 beam.style.width=link.offsetWidth+'px';
 beam.style.transform='translateX('+link.offsetLeft+'px)';
}
function highlight(){
 const active=links.filter(a=>document.querySelector(a.hash).getBoundingClientRect().top<=Math.max(92,innerHeight*.32)).pop()||links[0];
 const next=scrollY+innerHeight>=document.documentElement.scrollHeight-4?links.at(-1):active;
 if(next!==current){
  current.removeAttribute('aria-current');
  current=next;
  current.setAttribute('aria-current','location');
 }
 if(!menuNav.matches(':hover'))illuminate(current);
}
links.forEach(link=>{
 link.onpointerenter=()=>illuminate(link);
 link.onfocus=()=>illuminate(link);
});
menuNav.onpointerleave=()=>illuminate(current);
menuNav.onfocusout=()=>illuminate(current);
narrow.onchange=()=>{showMenu(false);highlight()};
window.addEventListener('scroll',highlight,{passive:true});
window.addEventListener('resize',highlight);
new ResizeObserver(()=>illuminate(current)).observe(menuNav);
highlight();
const volume=document.querySelector('.volume');
volume.addEventListener('pointermove',ev=>{
 if(ev.pointerType!=='mouse'||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const r=volume.getBoundingClientRect();
 const x=(ev.clientX-r.left)/r.width,y=(ev.clientY-r.top)/r.height;
 volume.style.setProperty('--tilt',(-19+x*17)+'deg');
 volume.style.setProperty('--lift',(5-y*10)+'deg');
 volume.style.setProperty('--light',x*100+'%');
});
volume.onpointerleave=()=>['--tilt','--lift','--light'].forEach(v=>volume.style.removeProperty(v));

// A horizontal swipe changes the dilemma. Keep vertical scrolling and zoom native.
const dilemmasPanel=document.querySelector('#decisions');
let swipe;
dilemmasPanel.addEventListener('touchstart',event=>{
 swipe=event.touches.length===1 ? event.touches[0] : null;
},{passive:true});
dilemmasPanel.addEventListener('touchend',event=>{
 if(!swipe)return;
 const end=event.changedTouches[0], dx=end.clientX-swipe.clientX, dy=end.clientY-swipe.clientY;
 swipe=null;
 if(Math.abs(dx)>Math.max(52,Math.abs(dy)*2)&&!window.getSelection()?.toString()){
  arrows[dx<0?1:0].click();
 }
},{passive:true});
dilemmasPanel.addEventListener('touchcancel',()=>{swipe=null});

if('IntersectionObserver' in window){
 const reveal=new IntersectionObserver(entries=>{
  for(const entry of entries){
   if(!entry.isIntersecting)continue;
   entry.target.classList.add('enter');
   reveal.unobserve(entry.target);
  }
 });
 document.querySelectorAll('.authors article,.stage,.end .editions').forEach(el=>reveal.observe(el));
}
