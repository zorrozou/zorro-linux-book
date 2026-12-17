import {duration,sections,takes,lines} from './program.js?v=1';
import {W,H} from './atlas.js?v=4';

const key='qianli-cloth:premiere:v1:complete';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=u=>(u=clamp(u,0,1),u*u*(3-2*u));
const lerp=(a,b,u)=>a+(b-a)*u;
const byId=id=>document.getElementById(id);

// Seconds are local to the numbered voice take. This allows individual lines
// to be re-recorded without shifting later camera cues. The last two values
// describe the magnification and minimum horizontal extent on portrait screens.
const cuts=[], shots=[];
function cue(take,...points) {
  for(const [offset,x,y=328,z=1,width=0,cut=false] of points) {
    const time=takes[take][0]+offset;
    if(cut)cuts.push(time);
    shots.push({time,x,y,z,width,cut});
  }
}
// Prologue. Leave the distant ridge for the skiff, then open at the mounting.
cue(0,[-3.7,12384,320,1.25],[2,12267,385,1.52],[7.8,11922,541,2.6,335],[10.1,11908,552,2.9,310]);
cue(1,[-.8,16060,328,1,0,true],[5,15780],[12,15673,288,1.25]);
cue(2,[2.4,15704,120,2.65,216],[6.6,15701,116,2.88,205],[13,15552,164,1.86,456]);
cue(3,[3,15257,114,2.8,222],[10,15335,113,3.03,220],[15,15314,224,1.45]);
cue(4,[4,15286,392,1.85],[11,15251,450,3.55,205]);
cue(5,[4,15236,484,5.5,139],[10,15205,514,3.75,216]);
cue(6,[6,14935],[11,14759,395,1.5]);
cue(7,[4,14562,505,3.1,245],[9,14484,526,3.55,218],[14,14228,448,1.5]);
// The near bank and the far bank give the two ends of the scale.
cue(8,[3.5,13890,432,1.73,398],[9.6,13786,491,3.15,198]);
cue(9,[3.8,13720,487,2.12],[9,13586],[11.7,13384]);
cue(10,[5,12987,356,1.63],[10.8,12818,408,2.5,266]);
cue(11,[1.3,12498,320,2.35],[7.2,12363,413,3.3,200],[12,12290,511,4.45,143]);
// Bridge piers, the hidden boat, the cliff path and the bamboo fence.
cue(12,[.6,11855,476,1.77,547],[5.8,11806,524,4.15,179],[11.6,11830,547,6.3,127]);
cue(13,[3,11810],[9,11582],[14.8,11203,383,1.24]);
cue(14,[4.6,11126,356,2.04,312],[7.1,10972,295,1.47],[12.3,10709,409,3.64,186]);
cue(15,[2.3,10440,509,3.42,198],[5.5,10404,511,5,142],[9.9,10021,416,1.48],[13.3,9702,512,2.12,322]);
cue(16,[.2,9250,389,1.1],[3.6,9068,441,2.74,257],[7,9013,501,2.62,247],[10.6,8639]);
// Keep the complete rhythm of the peaks in frame for the shower.
cue(17,[2.9,8040],[9,7770],[15,6948]);
cue(18,[3.4,6726,359,2.8,264],[7,6577],[11.6,6528]);
cue(19,[4.7,6622],[10.1,6585,278,1.15]);
// Falls, mill, settlement, the two figures on the spit and the last bridge.
cue(20,[1.4,6496,486,2.1],[5.1,6442,471,4.5,138],[9.6,6511,579,3.62,228]);
cue(21,[.5,6206,516,2.25,287],[5.8,6131,556,5.8,151],[10.6,6125,566,6.25,128]);
cue(22,[-.3,5810],[4.7,5428],[8.9,5222,491,2.72,274],[12.6,4580]);
cue(23,[-.1,3950,431,1.23],[3.7,3763,540,4.6,166],[10,3755,539,5.25,142]);
cue(24,[.7,3378,423,1.45],[6.3,3114,467,3.08,243],[11.9,2972,440,1.62]);
cue(25,[3.6,2559,535,2.85,245],[8,2210],[12.5,1680]);
cue(26,[3.1,1445,570,3.7,222],[5.75,1240,509,1.34],[9.15,1007,582,4.78,166]);
// Read each hand separately, following the vertical columns right to left.
cue(27,[1.9,855],[7.8,680,381,1.52],[13.8,734,272,3.3]);
cue(28,[4.5,739,397,2.55],[10,674,387,1.55]);
cue(29,[4.8,612,470,2.98],[8.8,610,514,3.55],[13.4,670,408,1.68]);
cue(30,[5.1,731,329,1.27],[12,638,391,2.14]);
cue(31,[3.2,335,376,1.24,465],[8.4,451,285,2.68],[11.8,423,414,2.1]);
cue(32,[2.9,348,295,1.85],[6.6,367,276,2.62],[12.8,230,402,1.24]);
cue(33,[3.3,592,553,2.85,208],[9,599,592,4.8,173],[12,594,570,3.45]);
// Return to the opening seals through a short dip, never a pan across 15,000 px.
cue(34,[-.9,16121,543,2.84,257,true],[6.9,16115,524,3.5,212],[12,16100,216,2.27]);
cue(35,[1.8,16093,159,4.4,177],[6.5,15912,113,2.69,247],[11.2,15773]);
cue(36,[4,15509],[9.4,15188],[12.9,14948]);
cue(37,[-1.4,12287,363,1.07,0,true],[4.6,11876,415,1.38],[10.8,11829,486,1.85,571]);

function sample(t,aspect,reduce) {
  let i=1;
  while(i<shots.length-1 && shots[i].time<=t)i++;
  const a=shots[i-1],b=shots[i];
  const u=b.cut?0:smooth((t-a.time)/(b.time-a.time));
  const frame=point=>{
    const h=clamp(Math.max(H/point.z,point.width/aspect),H/8,H);
    const w=h*aspect;
    return {h,x:clamp(point.x,w/2,W-w/2),y:clamp(point.y,h/2,H-h/2)};
  };
  const start=frame(a), end=frame(b);
  const v=reduce?Number(u>.5):u;
  const h=start.h*(end.h/start.h)**v;
  const blend=Math.abs(start.h-end.h)<.01?v:(h-start.h)/(end.h-start.h);
  return {x:lerp(start.x,end.x,blend),y:lerp(start.y,end.y,blend),z:H/h};
}
const captionAt=(data,t)=>{
  let lo=0,hi=data.length;
  while(lo<hi) {
    const m=(lo+hi)>>1;
    if(data[m][0]<=t)lo=m+1;else hi=m;
  }
  return data[lo-1]?.[1]||'';
};

export function premiere({stage,view,resize,place,start,finish,motion}) {
  const root=document.documentElement, audio=byId('soundtrack'), gate=byId('concert');
  const status=byId('concert-status'),begin=byId('begin'),replay=byId('replay');
  const speech=byId('speech'),chapter=byId('chapter'),meter=document.querySelector('.film-progress i');
  const total=Math.round(duration);
  const length=Math.floor(total/60)+' 分 '+String(total%60).padStart(2,'0')+' 秒';
  let active=false,started=false,failed=false,waiting=false,elapsed=0,attempt=0;
  let lastProgress=0, lastPosition=0;
  // Keep short clauses intact when a phone is too narrow for a single line.
  function subtitle(text) {
    const limit=Math.floor(innerWidth*.89/(parseFloat(getComputedStyle(speech).fontSize)*1.08));
    if(text.length<=limit)return text;
    let at=0,dist=Infinity;
    for(let i=1;i<text.length;i++) {
      if(!'，。？！'.includes(text[i-1]))continue;
      const score=Math.abs(text.length/2-i);
      if(score<dist){dist=score;at=i}
    }
    return at?text.slice(0,at)+'\n'+text.slice(at):text;
  }
  function prompt(message,label) {
    status.textContent=message;
    begin.textContent=label;
    gate.hidden=false;
    begin.focus({preventScroll:true});
  }
  function error() {
    if(!active)return;
    failed=true;attempt++;audio.pause();
    prompt('声音暂时未能载入，恢复后将从原处继续。','重新载入');
  }
  async function play() {
    if(!active||document.hidden)return;
    const request=++attempt;
    lastProgress=performance.now();lastPosition=elapsed;
    gate.hidden=true;
    if(failed) {
      started=false;
      failed=false;
      audio.load();
      if(elapsed>0)audio.currentTime=elapsed;
    }
    try {await audio.play()}
    catch(e) {
      if(request!==attempt||!active||document.hidden)return;
      if(e.name==='NotAllowedError') {
        prompt(started?'轻触继续聆听':'有声导览　约 '+length+'\n观展结束后可自由展卷',started?'继续观展':'开始观展');
      } else error();
    }
  }
  function open() {
    if(active)return;
    active=true;
    started=failed=waiting=false;
    elapsed=0;
    root.classList.add('premiere');
    stage.inert=true;
    start();
    resize();
    audio.src='./assets/river-song-v1.mp3';
    play();
  }
  audio.addEventListener('playing',()=>{
    if(!active||failed||document.hidden){audio.pause();return}
    started=true;waiting=false;gate.hidden=true;
  });
  // A headset's next/seek command must not fast-forward the premiere.
  audio.addEventListener('seeking',()=>{
    if(active && Math.abs(audio.currentTime-elapsed)>.35)audio.currentTime=elapsed;
  });
  audio.addEventListener('timeupdate',()=>{
    if(active && started && !audio.seeking && !audio.error && audio.readyState>=2)elapsed=audio.currentTime;
  });
  audio.addEventListener('waiting',()=>{waiting=true});
  audio.addEventListener('error',error);
  audio.addEventListener('pause',()=>{
    if(active && started && !failed && !audio.ended && !document.hidden && gate.hidden)play();
  });
  // The system can suspend a tab or take the audio session for a call.
  // Preserve its exact point in the film without exposing a skip control.
  document.addEventListener('visibilitychange',()=>{
    if(!active)return;
    if(document.hidden){attempt++;audio.pause()}
    else if(gate.hidden)play();
  });
  window.addEventListener('art-unavailable',()=>{active=false;attempt++;audio.pause()});
  audio.addEventListener('ended',()=>{
    if(!active||!started||!audio.ended)return;
    if(!Number.isFinite(audio.duration) || Math.abs(audio.duration-duration)>.5 || elapsed<duration-1.5){error();return}
    for(const name of ['localStorage','sessionStorage']) {
      try {window[name].setItem(key,'1');break} catch {}
    }
    active=false;attempt++;
    root.classList.remove('premiere');
    stage.inert=false;
    gate.hidden=true;
    stage.style.opacity='';
    view.ahead=null;view.travelling=false;
    resize();
    finish();
  });
  begin.onclick=play;
  replay.hidden=false;
  replay.onclick=open;
  if(root.classList.contains('premiere'))open();
  function draw(aspect) {
    if(!active)return false;
    if(started && !failed && !audio.seeking && audio.readyState>=2)elapsed=audio.currentTime;
    const t=elapsed;
    if(!document.hidden && !failed && gate.hidden) {
      if(t>lastPosition+.05){lastPosition=t;lastProgress=performance.now()}
      else if(performance.now()-lastProgress>20000)error();
    }
    const point=sample(t,aspect,motion.matches);
    const future=sample(t+2.5,aspect,motion.matches);
    const h=H/future.z,w=h*aspect;
    view.travelling=Math.abs(future.z-point.z)>.015;
    view.ahead=future.z>1.15?{x:future.x-w/2,y:future.y-h/2,w,h}:null;
    place(point);
    view.t=t;
    const dip=cuts.reduce((opacity,c)=>Math.min(opacity,smooth(Math.abs(c-t)/.84)),1);
    stage.style.opacity=String(dip);
    const text=waiting && gate.hidden?'正在缓冲…':!started?'原创配乐《山水入弦》':
      t<3.25?'北宋　王希孟　绢本设色':captionAt(lines,t);
    const section=captionAt(sections,t);
    if(speech.dataset.line!==text || speech.dataset.width!==String(innerWidth)) {
      speech.dataset.line=text;
      speech.dataset.width=String(innerWidth);
      speech.textContent=subtitle(text);
    }
    if(chapter.textContent!==section)chapter.textContent=section;
    meter.style.transform='scaleX('+Math.min(1,t/duration)+')';
    return true;
  }
  return {draw,get active(){return active}};
}
