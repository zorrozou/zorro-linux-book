import {atlas,W,H} from './atlas.js?v=bian2';
import {silk,paperView} from './silk.js?v=bian2';
import {climate} from './air.js?v=bian2';
import {catalogue,region} from './index-data.js';
import {startTime} from './gestures.js';

const el=id=>document.getElementById(id);
const study=el('study'),ring=el('ring'),list=el('list');
const records=catalogue.map(e=>{
  const button=document.createElement('button'),label=document.createElement('span');
  label.textContent=e.id;
  button.append(label,e.row[3]);
  button.onclick=()=>choose(e);
  return Object.assign(e,{button});
});
el('stats').textContent=['人物','动物','舟船','草木'].map((kind,i)=>{
  const n=records.filter(r=>r.kind===kind).length;
  return [n+' 处人物',n+' 处动物',n+' 处舟船',n+' 片草木'][i];
}).join('　');
const mobile=innerWidth<=760;
const book=await atlas(mobile);
const view={t:0,source:book.source,screening:false};
let display,selected,found,aspect,paused=false;
let original=matchMedia('(prefers-reduced-motion: reduce)').matches;
let previous=0,tick;
function fallback(){
  display=paperView(study,book);
  aspect=display.resize();
}
try{display=silk(study,mobile,book,fallback)}catch{fallback()}
function frame(){
  if(!selected)return;
  const {kind,row:[x,y,r]}=selected;
  let width=kind==='舟船'?Math.max(260,r*2.8):kind==='草木'?r*3.5:Math.max(113,r*26);
  if(x===5304||x===5472)width=207;
  if(x>=15470&&x<=15705)width=485;
  if(x>=10348&&x<=10480&&y<200)width=245;
  if(x>=6665&&x<=6790&&y>=94&&y<200)width=425;
  const runner=x===1973&&y===423;
  if(runner)width=328;
  const h=Math.min(H,width/aspect),w=h*aspect;
  const cy=y+(kind==='人物'?r*2:0);
  view.w=w;view.h=h;view.zoom=H/h;
  view.x=Math.max(0,Math.min(W-w,(runner?1855:x)-w/2));view.y=Math.max(0,Math.min(H-h,cy-h/2));
  ring.style.width=Math.min(76,Math.max(5,2.85*r/w*100))+'%';
  ring.style.left=(x-view.x)/w*100+'%';ring.style.top=(y-view.y)/h*100+'%';
}
function resize(){aspect=display.resize();frame()}
new ResizeObserver(resize).observe(study);
resize();
function controls(){
  ring.hidden=!original;
  el('compare').ariaPressed=String(original);
  el('compare').textContent=original?'看动作':'原画定位';
  el('freeze').disabled=original;
  el('freeze').ariaPressed=String(paused);
  el('freeze').textContent=paused?'继续':'定格';
}
function choose(e,scroll=false){
  if(!e)return;
  selected?.button.removeAttribute('aria-current');
  e.button.setAttribute('aria-current','true');
  selected=e;
  if(scroll)list.scrollTop=e.button.offsetTop-list.firstElementChild.offsetTop-list.clientHeight/2;
  const {row:[x,y,r,name,script,action],id,kind}=e;
  history.replaceState(null,'','#'+id);
  el('which').textContent=[id,region(x),action==='still'?'留静':kind].join(' · ');
  el('role').textContent=name;
  study.setAttribute('aria-label',name+'所在的画中局部');
  el('story').textContent=script.replace(/。?$/,'。');
  frame();view.t=startTime(e.row);
  tick=climate(view);previous=0;
  controls();
}
function filter(initial=false){
  const term=el('term').value.trim(),kind=el('kind').value;
  found=records.filter(e=>[e.row[3],e.row[4],region(e.row[0]),e.id].some(s=>s.includes(term))&&
    (kind==='留静'?e.row[5]==='still':!kind||kind===e.kind));
  list.replaceChildren(...found.map(e=>e.button));
  el('count').textContent=found.length?'找到 '+found.length+' 处':'没有对应的条目，请换个词试试';
  el('prev').disabled=el('next').disabled=found.length<2;
  if(initial)choose(found.find(e=>e.id===location.hash.slice(1))||found.find(e=>e.row[0]===8151)||found[0],true);
  else if(!found.includes(selected))choose(found[0]);
  else choose(selected,true);
}
el('term').oninput=el('kind').onchange=()=>filter();
el('prev').onclick=()=>choose(found[(found.indexOf(selected)+found.length-1)%found.length],true);
el('next').onclick=()=>choose(found[(found.indexOf(selected)+1)%found.length],true);
el('compare').onclick=()=>{original=!original;paused=false;controls()};
el('freeze').onclick=()=>{paused=!paused;controls()};
filter(true);
el('status').hidden=true;
function draw(now){
  const dt=previous?Math.min(.1,(now-previous)/1000):0;
  previous=now;
  if(!original&&!paused)view.t+=dt;
  tick();
  display.render(view,dt,!original);
  requestAnimationFrame(draw);
}
requestAnimationFrame(draw);
