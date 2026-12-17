import {duration,sections,takes,lines} from './program.js?v=bian1';
import {W,H} from './atlas.js?v=bian1';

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
// The first sound precedes the first close-up. Each group starts at the
// corresponding spoken phrase. The last value protects the span on mobile.
cue(0,[-5.35,15698,390,1],[1,15629,380,1.23],[7.5,15590,347,2.24,426]);
cue(1,[2.9,15580,339,3.93,298],[8.1,15578,344,4.12,288],[12.65,15545,341,3.91,295]);
cue(2,[4.5,15510,360,2.11,416],[11.62,15411,377,1.03]);
cue(3,[4.6,15343,387,1],[10,15444,441,1.56],[15.41,15528,463,3.67,255]);
cue(4,[4.35,15533,460,4.63,199],[9.5,15462,438,2.28],[13.17,15274,391,1.18]);
cue(5,[1.2,14975,318,1.47,439],[5.8,14708,297,2.37,295],[11.7,14399,334,1.35]);
cue(6,[.5,13958,377,1.29],[5.45,13726,440,2.06,349],[11.9,13648,295,2.54,302]);
cue(7,[.9,13367,263,1.97],[6.3,13191,188,4.4,180],[10.3,13183,175,5.1,172],[13.1,13143,216,3.03,214]);
cue(8,[1.45,13053,480,1.33],[5.9,12932,602,3.48,299],[11.2,12982,472,1.25]);
cue(9,[4.4,12813,378,1.04],[11.5,12375,332,1.1]);
// A stop at the roadside, then a change of transport.
cue(10,[1.7,11928,270,1.95,382],[6.5,11845,269,3.37,208],[10.8,11880,277,3.57,212]);
cue(11,[2.55,11988,283,5,154],[8.6,12008,282,5.35,157],[12.6,11996,291,4.72,171]);
cue(12,[.3,11917,452,2.26,317],[6.7,11824,539,3.5,240],[11.9,11738,506,2.43,270]);
cue(13,[1.5,11562,394,1.27],[7.4,11257,313,1.86,443],[12.1,11049,305,2.12,363]);
cue(14,[3.1,10881,367,1.25],[9.6,10589,366,1.05],[12.3,10465,315,1.4]);
cue(15,[1.4,10458,222,3.56,219],[7.4,10421,172,5.12,176],[13.7,10401,152,5.22,189]);
cue(16,[4.12,10421,158,6.55,149],[9.72,10433,157,4.83,200],[13.1,10345,264,1.86,359]);
cue(17,[.7,9958,395,1.37],[5.15,9741,451,4.12,175],[9.97,9600,410,2.55,324]);
cue(18,[3.5,9463,386,5.46,148],[8.9,9459,392,5.1,143],[12.3,9483,379,2.57,313]);
cue(19,[.7,9401,209,1.78],[5.7,9358,111,4.63,218],[10.17,9428,128,3.32,319],[15.6,9398,110,4.01,234]);
cue(20,[3.5,9431,294,1.36],[9.6,9466,380,1.05],[12.4,9533,466,1.28]);
cue(21,[.9,9624,614,2.5,276],[5.61,9643,682,5.98,144],[9.17,9644,696,6.36,129],[13.15,9646,695,5.91,140]);
// Rainbow Bridge. The passage is suspended in the original, never collide.
cue(22,[-2.8,8550,376,1.1,0,true],[3.3,8371,290,1.48,622],[10.85,8326,244,1.77,580]);
cue(23,[3.9,8354,193,2.98,327],[8.9,8369,165,3.76,243],[11.7,8362,153,3.41,250]);
cue(24,[2.62,8360,98,5.31,182],[7.9,8327,91,6.45,134],[11.51,8360,119,3.83,217]);
cue(25,[2.41,8450,223,2.63,373],[7.18,8534,204,3.12,315],[10.82,8512,219,3.21,338]);
cue(26,[2.8,8393,287,5.26,190],[6.52,8395,285,5.69,175],[10.56,8450,233,4.39,202],[13.48,8435,227,3.23,296]);
cue(27,[.55,8264,182,2.23,374],[5.5,8152,122,4.71,191],[10.93,8141,131,5.09,202]);
cue(28,[3.38,8204,172,2.53,357],[10.95,8346,236,1.64,582]);
cue(29,[4.47,8427,231,2.34,451],[9.1,8369,225,1.81,502],[11.52,8228,285,1.4,571]);
// The foot of the bridge and the wine shop. Hold on the tiny lettering.
cue(30,[1.89,7980,358,2.15,316],[6.33,7864,426,3.35,258],[9.5,7811,436,3.34,245]);
cue(31,[2.58,7793,446,4.86,183],[7.21,7758,501,3.42,269],[12.83,7645,485,2.09,390]);
cue(32,[1.45,7304,434,1.64,388],[5.25,7273,491,2.6,245],[10.59,7264,689,5.93,114]);
cue(33,[1.26,7264,688,6.16,109],[5.73,7123,582,2.01,357],[11.8,6805,538,3.23,227],[13.7,6784,504,2.5,274]);
cue(34,[1.46,6794,386,1.04],[6.67,6722,384,1],[10.6,6586,379,1]);
// From water to the cartwright's wheel.
cue(35,[.3,6130,368,1.03],[6.2,5766,520,1.66,413],[11.79,5617,595,3.23,278]);
cue(36,[2.68,5587,626,4.1,239],[7.1,5760,458,1.46,426],[11.58,5830,315,4.75,179]);
cue(37,[3.88,5829,307,5.3,146],[6.46,5753,293,2.3,270],[10.45,5421,160,2.56,280],[13.3,5363,138,2.89,260]);
cue(38,[1.94,5041,347,1.22],[6.26,4662,314,2.42,315],[11.3,4588,302,3.66,262],[13.42,4518,309,2.18,361]);
cue(39,[.8,4122,364,1.21],[5.46,3706,395,1.07],[11.62,3106,384,1]);
cue(40,[2.18,2957,190,2.1,403],[6.03,2942,291,2.64,289],[11.8,3075,432,2.34,311]);
cue(41,[3.1,3151,495,5.66,145],[7.45,3153,499,5.37,165],[11.18,3066,450,2.21,343]);
cue(42,[1.45,2807,455,2.21,366],[6.3,2639,485,3.73,260],[11.57,2549,463,3.17,308]);
cue(43,[4.49,2777,383,1.23],[9.01,2987,383,1],[13.85,2701,358,1.12]);
// A return to the shop sign, with room for the double reed to answer.
cue(44,[1.62,2102,350,1.4],[6.48,1983,228,3.26,277],[11.56,1926,358,5.52,149],[14.92,1925,360,6.12,131]);
cue(45,[2.52,1926,369,5.38,143],[7.92,1964,330,3.01,302],[14.8,1940,346,2.28,388]);
cue(46,[3.5,1898,415,3.79,225],[8.55,1903,508,3.49,247],[13.72,1854,496,3.06,334],[17.58,1753,443,2.21,414]);
cue(47,[2.7,1629,377,3.06,279],[8.5,1593,379,4.97,147],[12.8,1594,385,5.12,154]);
cue(48,[5.4,1609,383,5.68,160],[10.65,1557,376,3.21,277]);
cue(49,[2.13,1537,216,2.46,300],[8.1,1488,166,4.41,207],[13.51,1501,161,4.61,189]);
cue(50,[2.34,1466,323,2.28,358],[7.1,1439,374,4.65,164],[13.7,1398,346,1.78,419]);
cue(51,[1.89,984,339,1.94,388],[6.77,894,354,5.04,166],[13.17,874,353,4.51,180]);
cue(52,[2.2,713,345,3.41,269],[6.24,664,473,3.31,279],[12.33,534,435,1.66,510]);
// An ordinary gesture and the bridge, then the first stretch of country.
cue(53,[-2.21,9596,485,1.33,0,true],[5.04,9625,610,2.26,291],[11.71,9643,694,5.94,148]);
cue(54,[-2.14,8317,119,3.78,207,true],[4.7,8413,235,2.42,377],[10.81,8368,227,1.84,488],[15.43,8357,342,1.13]);
cue(55,[-2.39,14512,334,1.33,0,true],[5.72,14822,337,1.42],[13.48,15264,378,1.03]);
cue(56,[-.95,15568,351,2.84,332],[5.6,15598,343,3.61,301],[12.3,15547,375,1.32,424]);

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
    audio.src='./assets/bian-journey.mp3';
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
    if(url.searchParams.get('screening')==='1') {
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
    const text=waiting && gate.hidden?'正在缓冲…':!started?'原创配乐《汴水一程》':
      t<3.25?'北宋　张择端　绢本淡设色':captionAt(lines,t);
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
