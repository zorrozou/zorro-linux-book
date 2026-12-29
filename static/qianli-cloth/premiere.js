import {duration,sections,takes,lines} from './program.js?v=2';
import {W,H} from './atlas.js?v=7';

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
// Prologue. Look into the valley, then open the actual mounting.
cue(0,[-4.6,12362,330,1.12],[2,12230,367,1.32],[10,11911,538,2.68,326]);
cue(1,[-1.16,16100,328,1,0,true],[7,15881],[14,15694,299,1.1]);
cue('1b',[5,15512,368,1.24],[12,15542,279,1.32]);
cue(2,[2.25,15696,129,2.52,229],[7.5,15693,124,2.65,220],[15.5,15499,164,1.99,407]);
cue(3,[3.6,15368,132,2.55,248],[10,15317,127,2.71,229],[16,15229,119,2.77,208]);
cue('3b',[4.3,15071,82,4.1,153],[10,15059,73,4.95,133],[16.7,15127,153,2.14]);
cue(4,[4,15248,372,1.74],[11.7,15258,453,3.77,196]);
cue(5,[4.6,15236,484,5.3,130],[10.7,15207,512,3.96,191]);
cue(6,[6.7,14928,346,1.12],[13,14742,410,1.56]);
cue(7,[4,14575,504,2.95,240],[10.8,14498,536,3.34,233],[16,14319,450,1.74]);
// The near bank and the far bank give the two ends of the scale.
cue(8,[2.7,13990,427,1.48,385],[10.9,13727,480,3.42,200]);
cue(9,[3.3,13745,463,2.67],[10,13749,360,1.14]);
cue('9b',[3,13772,465,2.5,252],[8.7,13784,475,2.97,213],[14.4,13531,381,1.23]);
cue(10,[4,13057,354,1.58],[11.9,12860,394,2.25,249],[15,12785,403,2.0]);
cue(11,[3.6,12412,365,2.16],[8.4,12360,418,2.91,224],[13.1,12298,501,3.15,210]);
// The bridge is a road both above and below. Follow the bank into the hills.
cue(12,[.9,11879,475,1.69,543],[7.8,11801,524,3.62,194],[14,11829,545,5.57,135]);
cue('12b',[2.8,11828,548,5.72,128],[8,11817,535,4.35,169],[14,11815,502,2.37,350]);
cue(13,[5.3,11750],[11,11548],[16.1,11292,368,1.2]);
cue(14,[2.9,11175,408,2.7,232],[6.5,11108,344,2.15,281],[10.8,10922,314,1.41],[15,10757,392,2.62,219]);
cue('14b',[3.6,10710,408,4.34,158],[7.7,10673,428,3.46,181],[12.2,10569,480,2.44,261]);
cue(15,[1.9,10425,509,3.63,185],[4.9,10408,501,3.71,177],[10.7,10067,412,1.49],[15,9691,385,1.12]);
cue(16,[.2,9373,365,1.11],[4.9,9097,446,2.31,255],[8.2,9009,505,2.42,247],[12.7,8699]);
// Follow the retreating rain band. Keep the full vertical extent of the sky.
cue(17,[3,8175],[9,7948],[14,7891]);
cue('17b',[3,7830],[9.5,7716],[14.5,7487]);
cue(18,[.4,6985],[4.4,6734,359,2.03,306],[10.5,6584],[13,6574]);
cue(19,[6.4,6549],[13.3,6494,337,1.62]);
// The scale of the cascade becomes clear beside the three visitors.
cue(20,[2.7,6462,402,2.88,199],[7.8,6454,436,4.32,140],[12.2,6448,461,5.97,96]);
cue('20b',[3.45,6446,466,6.65,99],[7,6448,459,6.29,102],[13.1,6460,434,3.14,178]);
cue('20c',[3.4,6500,546,3.44,166],[8,6514,593,4.85,139],[11,6501,593,4.2,163]);
// Go to a new bank between phrases instead of whipping a magnified view sideways.
cue(21,[-1.91,6176,529,2.55,254,true],[4.6,6135,553,4.92,134],[10,6132,564,7.5,89]);
cue('21b',[1.7,6131,566,8,74],[7.5,6131.5,565,7.85,80],[13.6,6144,550,4.22,164]);
cue(22,[1.1,5830,379,1.26],[5.4,5461],[9.5,5148,438,1.71,311],[14.7,4597]);
cue(23,[1.5,4078,365,1.15],[6.15,3812,518,3.15,214],[10,3805,539,4.97,158],[14,3801,538,5.14,153]);
cue(24,[2.5,3475,399,1.37],[8.3,3124,464,2.42,251],[13.1,3009,458,1.8]);
cue(25,[4.25,2597,537,2.46,248],[9,2274],[14.3,1704]);
cue(26,[2.5,1455,558,2.84,213],[4.6,1419,545,2.65,234],[8.4,1199,458,1.39],[13.2,1009,581,4.57,152]);
// Read each hand separately, following the vertical columns right to left.
cue(27,[2.6,847],[8.5,681,381,1.47],[15.3,732,272,3.04]);
cue(28,[5.4,733,392,2.52],[12.2,683,387,1.55]);
cue(29,[5,617,471,2.88],[10.3,611,493,3.33],[15.5,668,410,1.75]);
cue(30,[5.8,720,330,1.24],[13,645,393,2.02]);
cue(31,[4,361,376,1.24,461],[10.1,446,286,2.48],[13.4,422,393,2.08]);
cue(32,[3.7,368,312,2.12],[8.1,366,269,2.67],[14.6,276,373,1.25]);
cue('32b',[-1.65,11837,474,1.64,562,true],[6.5,11821,516,3.32,226],[12.9,11829,550,5.32,148]);
cue(33,[-1.68,539,481,1.95,265,true],[4.2,587,545,2.84,208],[9.7,599,594,4.83,163],[13,599,577,3.7]);
// Return to the opening seals through a short dip, never a pan across 15,000 px.
cue(34,[-1.8,16128,548,2.75,250,true],[7.2,16121,532,3.48,216],[15.5,16102,229,2.26]);
cue(35,[2.7,16093,153,3.92,186],[8.2,15922,114,2.68,244],[13,15788]);
cue(36,[4.5,15518],[10,15244],[15.5,14995]);
cue(37,[-2,12255,350,1.04,0,true],[5.5,11918,393,1.28],[12.4,11827,479,1.74,571]);

// Measure the pan in units of visible height. Match the velocities on both
// sides of a keyframe and stop only at a turn, a hold, or an actual cut.
let cachedAspect,track;
function buildTrack(aspect) {
  const frames=shots.map(({time,x,y,z,width,cut})=>{
    const h=clamp(Math.max(H/z,width/aspect),H/8,H);
    const w=h*aspect;
    return {time,cut,h,x:clamp(x,w/2,W-w/2),y:clamp(y,h/2,H-h/2),l:Math.log(h)};
  });
  for(let i=0;i<frames.length-1;i++) {
    const a=frames[i],b=frames[i+1];
    if(b.cut)continue;
    const mean=Math.abs(b.l-a.l)<.0001?a.h:(b.h-a.h)/(b.l-a.l);
    const dt=b.time-a.time;
    a.length=dt*mean;
    a.slope=[(b.x-a.x)/a.length,(b.y-a.y)/a.length,(b.l-a.l)/dt];
  }
  frames.forEach((p,i)=>{
    const prev=frames[i-1]?.slope;
    p.speed=[0,1,2].map(k=>{
      const a=prev?.[k],b=p.slope?.[k];
      return a*b>0?2*a*b/(a+b):0;
    });
  });
  return frames;
}
function curve(u,a,b,m,n) {
  return lerp(a,b,u*u*(3-2*u))+u*(1-u)*((1-u)*m-u*n);
}
function sample(t,aspect,reduce) {
  if(cachedAspect!==aspect){track=buildTrack(aspect);cachedAspect=aspect}
  let i=1;
  while(i<track.length-1 && track[i].time<=t)i++;
  const a=track[i-1],b=track[i],dt=b.time-a.time;
  let u=b.cut?0:clamp((t-a.time)/dt,0,1);
  if(reduce)u=Number(u>.5);
  if(!u || u===1) {
    const f=u?b:a;
    return {x:f.x,y:f.y,z:H/f.h};
  }
  const h=Math.exp(curve(u,a.l,b.l,a.speed[2]*dt,b.speed[2]*dt));
  // A camera travelling into the image must cover less ground as it gets
  // closer. Match each endpoint's derivative to its local scale.
  const v=curve(u,0,1,dt*a.h/a.length,dt*b.h/a.length);
  const move=(key,k)=>curve(v,a[key],b[key],a.speed[k]*a.length,b.speed[k]*a.length);
  return {x:move('x',0),y:move('y',1),z:H/h};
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
    audio.src='./assets/river-song-v2.mp3';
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
    const url=new URL(location.href);
    if(url.searchParams.get('screening')==='2') {
      url.searchParams.delete('screening');
      try { history.replaceState(history.state,'',url) } catch {}
    }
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
    view.awaitingPlay=active && !started;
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
    const dip=cuts.reduce((opacity,c)=>Math.min(opacity,smooth(Math.abs(c-t)/1.13)),1);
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
