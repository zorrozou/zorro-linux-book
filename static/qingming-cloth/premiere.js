import {folios} from './folios.js?v=bian2';
import {duration,sections,takes,lines} from './program.js?v=bian2';
import {W,H} from './atlas.js?v=bian3';

const key='qingming-cloth:premiere:v1:complete';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=u=>(u=clamp(u,0,1),u*u*(3-2*u));
const lerp=(a,b,u)=>a+(b-a)*u;
const byId=id=>document.getElementById(id);

// Seconds are local to the numbered voice take. This allows individual lines
// to be re-recorded without shifting later camera cues. The last two values
// describe the magnification and minimum horizontal extent on portrait screens.
const cuts=[], shots=[];
function cue(take,...points) {
  for(const [offset,x,y=384,z=1,width=0,cut=false] of points) {
    const time=takes[take][0]+offset;
    if(cut)cuts.push(time);
    shots.push({time,x,y,z,width,cut});
  }
}
// Resolve fractions of a take against the finished recording. The short
// lead-ins fall in the breaths between sentences. An explicit final flag
// marks the transitions between distant parts of the painting.
function shot(id,...frames) {
  const length=takes[id][1]-takes[id][0];
  cue(id,...frames.map(([at,...p])=>[at*length,...p]));
}
// Find the emperor's name first. The first paper fragment comes in over
// the silk and leaves us with the same little group on the road.
shot(0,[-.46,15696,384],[.18,15660,374,1.09],[.75,15792,237,1.66,462]);
shot(1,[.06,15933,104,3.53,217],[.52,15939,80,4.78,181],[.97,15940,83,4.11,200]);
shot(2,[.51,15656,371,1.31]);
shot(3,[.56,15602,357,1.77]);
shot(4,[.72,15580,350,2.12,395]);
shot(5,[.17,15586,351,3.6,321],[.58,15576,352,4.12,289],[.97,15523,339,2.69,372]);
shot(6,[.24,15440,361,1.34],[.48,15467,386,1.64],[.7,15525,455,3.91,220],[.88,15529,454,4.29,190]);
shot(7,[-.069,13303,248,2.18,360,true],[.29,13198,199,3.72,223],[.63,13181,181,4.76,196]);
shot(8,[.14,13182,173,5.01,177],[.53,13191,201,3.57,250],[.85,13128,273,1.83,388]);
shot(9,[.16,13058,384,1.23],[.45,12935,603,3.52,264],[.73,12818,414,1.55],[1,12480,374,1.07]);
shot(10,[.29,12010,277,2.25,304],[.64,11847,433,1.62,386],[.94,11790,558,2.48,273]);
shot(11,[.19,11568,372,1.31],[.53,11208,323,1.63,475],[.86,10792,361,1.13]);
// Bags, scull, towing line, bucket. The sound of water is at take 15.
shot(12,[.08,10462,210,3.17,251],[.45,10424,165,5.47,172],[.8,10420,162,5.52,158]);
shot(13,[-.087,9523,392,2.69,311,true],[.22,9458,389,4.99,163],[.48,9415,251,2.12,277],[.77,9359,112,4.33,220]);
shot(14,[.1,9356,113,4.16,218],[.54,9403,245,1.75],[.9,9513,426,1.21]);
shot(15,[.08,9623,616,2.7,250],[.33,9644,693,5.85,145],[.7,9644,695,5.92,140],[.93,9635,645,3.32,214]);
shot(16,[-.083,8501,370,1.1,0,true],[.33,8379,284,1.41,641],[.69,8334,237,1.82,584],[.97,8370,198,2.21,480]);
shot(17,[.32,8365,152,3.11,267],[.73,8348,95,5.18,180],[.98,8348,94,4.91,184]);
shot(18,[.12,8414,246,3.03,351],[.47,8516,210,2.85,424],[.83,8535,188,3.31,343]);
shot(19,[.14,8392,281,4.75,220],[.39,8390,283,5.21,187],[.95,8378,155,2.31,361]);
shot(20,[.21,8164,114,4.57,209],[.53,8151,116,4.98,200],[.91,8264,212,2.06,507]);
shot(21,[.19,8370,236,1.65,595],[.58,8126,318,1.23],[.94,7544,393,1.12]);
shot(22,[.13,7270,579,2.13,302],[.39,7264,688,5.95,129],[.78,7265,688,6.08,120]);
shot(23,[.07,7111,529,1.66,340],[.31,6781,384],[.59,6676,384],[.98,6079,384]);
shot(24,[.09,5627,590,3.16,280],[.35,5817,334,3.49,207],[.57,5830,313,4.67,180],[.84,5686,281,2.42,283]);
shot(25,[.06,5406,123,4.07,249],[.35,5387,107,5.16,244],[.73,5383,111,4.23,245],[.99,5226,213,1.88,372]);
shot(26,[.24,4804,361,1.27],[.48,4589,303,3,255],[.79,4145,384,1.04],[1,3675,322,1.48,385]);
shot(27,[.11,3550,96,3.89,203],[.54,3549,78,4.89,164],[.84,3549,90,3.51,193]);
shot(28,[-.06,3144,325,1.23],[.21,3151,495,3.39,206],[.47,2924,393,1.32,547],[.69,2644,472,2.63,328],[.99,2269,386,1.29]);
shot(29,[.09,1937,351,3.84,208],[.41,1925,357,5.39,179],[.76,1927,376,3.44,268]);
shot(30,[.09,1926,459,3.39,342],[.41,1854,426,3.7,342],[.95,1633,376,3.26,283],[1.24,1494,350,2.06,395]);
shot(31,[.02,965,352,1.94,358],[.37,885,346,4.04,217],[.68,666,472,3.25,261],[1,561,411,1.51,395]);
// Return to two signatures, then to places in the picture remembered by
// the readers. Neither a facsimile of the missing title nor a conjectural
// portrait of the artist is inserted.
shot(32,[.7,1425,347,2.18,339]);
shot(46,[.09,1511,261,3.47,270],[.48,1474,175,3.78,272],[.91,1377,332,1.31]);
shot(33,[-.059,15949,384,1,0,true],[.43,16001,241,1.58,399],[.89,16054,187,2.09,341]);
shot(34,[.06,15988,310,1.69,387],[.39,15723,318,1.29,486],[.89,15555,447,3.39,246]);
shot(35,[-.061,8383,260,1.54,561,true],[.38,8366,139,3.7,275],[.9,8353,100,4.67,229]);
shot(36,[.16,8355,117,3.57,247],[.54,8449,193,2.54,436],[.96,8325,274,1.33]);
shot(37,[.25,7953,353,1.88,382],[.48,7800,438,3.29,280],[.77,7761,497,4.31,223],[1,7708,461,2.35,331]);
// Late impressions survive on both ends of the painting. Keep the mounting
// in the frame long enough to see where the edge of the silk actually is.
shot(38,[-.082,192,602,2.08,296,true],[.16,76,673,4.48,158],[.46,57,685,5.08,148],[.77,57,603,3.18,222]);
shot(39,[.06,339,257,2.22,305],[.29,342,197,3.42,209],[.37,342,200,3.38,209],[.51,345,334,3.68,188],[.79,344,252,2.26,284],[.99,344,253,2.19,285]);
shot(40,[.11,151,109,3.29,268],[.38,151,104,3.59,248],[.74,269,476,2.35,317],[.95,269,602,3.84,187]);
shot(41,[-.097,16013,391,1.56,0,true],[.23,15980,382,3.88,178],[.33,15980,387,3.82,179],[.49,15979,532,3.98,168],[.8,15981,462,2.34,292],[.96,15981,462,2.33,292]);
shot(42,[.17,16213,536,2.36,296],[.47,16312,664,4.62,188],[.95,16315,662,5.23,168]);
shot(43,[.17,16310,663,4.03,192],[.48,16149,486,1.41,403],[.96,15579,365,1.06]);
shot(44,[-.083,8393,355,1.05,0,true],[.53,8344,240,1.67,598],[.94,8384,262,2.17,421]);
shot(47,[.15,8362,144,3.57,243],[.51,8318,101,5.51,161],[.94,8363,202,1.86,467]);
shot(45,[-.116,15331,339,1.16,0,true],[.25,15561,351,2.23,361],[.68,15590,348,3.9,297],[1.04,15569,347,3.69,301],[1.5,15417,382,1.12]);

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

export function premiere({stage,view,resize,place,start,finish,motion,mobile}) {
  const root=document.documentElement, audio=byId('soundtrack'), gate=byId('concert');
  const status=byId('concert-status'),begin=byId('begin'),replay=byId('replay');
  const speech=byId('speech'),chapter=byId('chapter'),meter=document.querySelector('.film-progress i');
  const leaves=folios(stage);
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
    if(!mobile)leaves.load();
    audio.src='./assets/bian-journey.mp3?v=bian2';
    play();
  }
  audio.addEventListener('playing',()=>{
    if(!active||failed||document.hidden){audio.pause();return}
    if(mobile && !started)leaves.load();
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
    if(url.searchParams.get('screening')==='1') {
      url.searchParams.delete('screening');
      try { history.replaceState(history.state,'',url) } catch {}
    }
    root.classList.remove('premiere');
    stage.inert=false;
    gate.hidden=true;
    stage.style.opacity='';
    leaves.hide();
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
    leaves.draw(t,motion.matches);
    const text=waiting && gate.hidden?'正在缓冲…':!started?'原创配乐《汴水一程》':
      t<3.25?'北宋　绢本淡设色　故宫博物院藏':captionAt(lines,t);
    const section=t<3.25?'一卷画的身世':captionAt(sections,t);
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
