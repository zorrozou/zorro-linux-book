import {tour} from './tour.js?v=6';
import {vesselAt} from './boats.js?v=4';
import {atlas,W,H} from './atlas.js?v=4';
import {climate} from './air.js?v=5';
import {premiere} from './premiere.js?v=2';
import {takes} from './program.js?v=2';
import {silk,paperView} from './silk.js?v=6';

const byId=id=>document.getElementById(id);
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const centre=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
const mid={x:.5,y:.5};

export async function openScroll() {
  const stage=byId('stage'),play=byId('play-scroll'),animate=byId('animate-scene'),
    slide=byId('scroll-position'),touch=byId('touch-mode'),jump=byId('landmark'),
    smaller=byId('smaller'),larger=byId('larger'),reset=byId('reset');
  const panorama=byId('panorama');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const mobile=matchMedia('(pointer:coarse)').matches||innerWidth<760;
  const book=await atlas(mobile);
  let display;
  function flat() {
    touch.hidden=true;
    animate.textContent='烟雨';
    display=paperView(stage,book);
  }
  try {
    display=silk(stage,mobile,book,()=>{
      try {flat();points.clear();stopPull();resize();hint()}
      catch {window.dispatchEvent(new Event('art-unavailable'))}
    });
  } catch {flat()}
  const view={x:W,y:0,w:0,h:H,t:0,zoom:1,source:book.source};
  let film, climateStep=climate(view);
  let aspect=2.6, auto, living, panTo, previous=0, played=false;
  const camera=tour(view,book,(zoom,x,y)=>focus(zoom,mid,{x,y}));
  panorama.ariaPressed=String(motion.matches);
  const points=new Map();
  let grip, tap, lastTap;
  function autoScroll(on) {
    if(on) {
      if(motion.matches && view.zoom>1) focus(1);
      camera.resume();
      played=true;
    } else camera.stop();
    auto=on;
    play.setAttribute('aria-pressed',String(on));
    play.textContent=on?'暂停展卷':played?'继续展卷':'自动展卷';
    panTo=null;
  }
  function paint(on) {
    living=on;
    animate.setAttribute('aria-pressed',String(on));
    animate.title=on?'切换到静态原画':'让画中景物动起来';
  }
  let lastHint;
  function hint() {
    const near=view.zoom>1;
    const label=Number(view.zoom.toFixed(1))+'×';
    const key=label+near+(view.zoom>=8)+touch.ariaPressed+display.flat;
    if(lastHint===key) return;
    lastHint=key;
    touch.disabled=near;
    smaller.disabled=!near;
    larger.disabled=view.zoom>=8;
    reset.textContent=label;
    reset.setAttribute('aria-label','当前 '+reset.textContent+'，恢复原倍率');
    document.querySelector('.mouse-hint').textContent=near
      ? '滚轮缩放，拖动细看，按 Esc 复位。':display.flat?'拖动展卷，双击放大。':'滚动展卷，双击放大，拖拽绢面。';
    document.querySelector('.touch-hint').textContent=near
      ? '单指移动，双指缩放，点倍率复位。':touch.ariaPressed==='true'
        ? '拖动感受绢面回弹，再点「拖拽绢面」可展卷。':'左右滑动展卷，双指或双击放大。';
  }
  function move(x,y) {
    view.x=clamp(x,0,W-view.w);
    view.y=clamp(y,0,H-view.h);
    const full=H*aspect;
    const fraction=auto?(camera.center-full*.5)/(W-full):view.x/(W-view.w);
    const value=Math.round((1-clamp(fraction,0,1))*1000);
    if(slide.valueAsNumber!==value) slide.valueAsNumber=value;
    const label=Math.round(value/10)+'%';
    if(slide.getAttribute('aria-valuetext')!==label) slide.setAttribute('aria-valuetext',label);
  }
  function at(point) {
    return {x:view.x+point.x*view.w,y:view.y+point.y*view.h};
  }
  function focus(zoom,point=mid,anchor=at(point)) {
    view.zoom=clamp(zoom,1,8);
    view.h=H/view.zoom;
    view.w=view.h*aspect;
    move(anchor.x-point.x*view.w,anchor.y-point.y*view.h);
    hint();
  }
  function resize() {
    const anchor=at(mid);
    aspect=display.resize();
    focus(view.zoom,mid,anchor);
    panTo=null;
  }
  const local=e=>{
    const r=display.canvas.getBoundingClientRect();
    return {x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height};
  };
  const stopPull=()=>{
    display.cloth.release();
    stage.classList.remove('dragging');
  };
  function begin(point,mode) {
    grip={start:point,mode,x:view.x,y:view.y};
    if(mode==='cloth') display.cloth.start(point.x,point.y);
    stage.classList.add('dragging');
  }
  function pinch() {
    const [a,b]=points.values(), m=centre(a,b);
    stopPull();
    tap=lastTap=null;
    grip={mode:'pinch',zoom:view.zoom,distance:Math.max(.01,dist(a,b)),anchor:at(m)};
  }
  stage.addEventListener('pointerdown',e=>{
    if (film?.active || e.button!==0 || points.size>=2) return;
    const p=local(e);
    autoScroll(false);
    stage.setPointerCapture(e.pointerId);
    points.set(e.pointerId,p);
    if(points.size===2) {pinch();return}
    const finger=e.pointerType==='touch';
    tap={x:e.clientX,y:e.clientY,when:e.timeStamp};
    begin(p,display.flat || view.zoom>1 || (finger && touch.ariaPressed!=='true')?'pan':'cloth');
  });
  stage.addEventListener('pointermove',e=>{
    if(!points.has(e.pointerId)) return;
    const p=local(e);
    points.set(e.pointerId,p);
    if(tap && Math.hypot(tap.x-e.clientX,tap.y-e.clientY)>7) tap=lastTap=null;
    if(points.size===2) {
      const [a,b]=points.values();
      focus(grip.zoom*dist(a,b)/grip.distance,centre(a,b),grip.anchor);
    } else if(grip.mode==='pan') {
      move(grip.x-(p.x-grip.start.x)*view.w,grip.y-(p.y-grip.start.y)*view.h);
    } else display.cloth.pull(p.x,p.y);
  });
  function end(e) {
    if(!points.delete(e.pointerId)) return;
    stopPull();
    if(points.size) {begin(points.values().next().value,'pan');return}
    if(e.type==='pointerup' && tap && e.timeStamp-tap.when<365) {
      if(lastTap && tap.when-lastTap.when<385 && dist(tap,lastTap)<28) {
        focus(view.zoom>=7.99?1:view.zoom*2,local(e));
        lastTap=null;
      } else lastTap=tap;
    }
    tap=null;
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture']) stage.addEventListener(name,end);
  stage.addEventListener('contextmenu',e=>e.preventDefault());
  stage.addEventListener('wheel', e=>{
    if(film?.active||e.ctrlKey || e.metaKey || points.size) return;
    e.preventDefault();
    const delta=(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)
      *(e.deltaMode===1?18:e.deltaMode===2?360:1);
    if(view.zoom>1) {
      autoScroll(false);
      focus(view.zoom*Math.exp(-clamp(delta*.0025,-.48,.48)),local(e));
    } else {
      const x=panTo??view.x;
      autoScroll(false);
      panTo=clamp(x-delta*view.w/display.canvas.clientWidth*1.65,0,W-view.w);
    }
  },{passive:false});

  slide.addEventListener('input',()=>{
    autoScroll(false);
    move((W-view.w)*(1-slide.valueAsNumber/1000),view.y);
  });
  play.onclick=()=>{
    if(!auto) {touch.ariaPressed='false';hint()}
    autoScroll(!auto);
  };
  panorama.onclick=()=>{
    panorama.ariaPressed=String(panorama.ariaPressed!=='true');
  };
  animate.onclick=()=>paint(!living);
  touch.onclick=()=>{
    autoScroll(false);touch.ariaPressed=String(touch.ariaPressed!=='true');hint();
  };
  function visit(option) {
    if(!option?.value) return;
    const [x,y,z]=option.value.split(',').map(Number);
    autoScroll(false);
    const moorings={ferry:11923,sails:13908,lake:8952};
    const origin=moorings[option.dataset.scene];
    if(origin) {
      const point=living && !display.flat ? vesselAt(origin,view.t) : {x:origin,y};
      focus(z,mid,{x:point.x,y:point.y-(z>4?12:48)});
    } else focus(z,mid,{x,y});
  }
  function fromLink() {
    if(film?.active)return;
    visit([...jump.options].find(o=>o.dataset.scene===location.hash.slice(1)));
  }
  jump.onchange=()=>{
    visit(jump.selectedOptions[0]);
    jump.value='';
    stage.focus({preventScroll:true});
  };
  smaller.onclick=()=>{autoScroll(false);focus(view.zoom/2)};
  larger.onclick=()=>{autoScroll(false);focus(view.zoom*2)};
  reset.onclick=()=>{autoScroll(false);focus(1)};
  window.addEventListener('keydown',e=>{
    if(film?.active||e.ctrlKey||e.metaKey||e.altKey||e.target===jump) return;
    if(e.key==='Escape' && view.zoom>1) {autoScroll(false);focus(1);return}
    if(e.target!==stage) return;
    const {x,y,w,h,zoom}=view;
    const key={
      ArrowRight:()=>move(x+w*.2,y),ArrowLeft:()=>move(x-w*.2,y),
      ArrowUp:()=>move(x,y-h*.2),ArrowDown:()=>move(x,y+h*.2),
      Home:()=>move(W-w,y),End:()=>move(0,y),
      '+':()=>focus(zoom*2),'=':()=>focus(zoom*2),'-':()=>focus(zoom/2),'0':()=>focus(1)
    }[e.key];
    if(typeof key==='function'){e.preventDefault();autoScroll(false);key()}
  });
  motion.addEventListener('change',()=>{if(motion.matches){autoScroll(false);paint(false);panorama.ariaPressed='true'}});
  document.addEventListener('visibilitychange',()=>{previous=0});
  function frame(now) {
    const dt=previous?Math.min(.25,(now-previous)/1000):0;
    previous=now;
    const showing=film.draw(aspect);
    if(!showing && living) view.t+=dt;
    climateStep();
    if(!showing) {
      if(auto && !points.size) {
        camera.step(dt,living && panorama.ariaPressed!=='true');
      } else if(panTo!==null) {
        move(panTo+(view.x-panTo)*Math.exp(-dt*13),view.y);
        if(Math.abs(view.x-panTo)<.1) {move(panTo,view.y);panTo=null}
      }
    }
    display.render(view,dt,showing?!motion.matches:living);
    requestAnimationFrame(frame);
  }
  stage.classList.add('interactive');
  stage.tabIndex=0;stage.setAttribute('aria-describedby','stage-hint');
  document.querySelector('.pan-tools').hidden=false;
  byId('loading').hidden=true;
  resize();
  function explore(automatic) {
    autoScroll(automatic && !motion.matches);
    paint(!motion.matches);
    fromLink();
  }
  film=premiere({stage,view,resize,motion,
    place:point=>focus(point.z,mid,point),
    start() {
      stopPull();
      points.clear();tap=lastTap=null;
      autoScroll(false);
      climateStep=climate(view,{from:takes[17][0]-2,to:takes['17b'][0]+6.8,x:7806});
    },
    finish() {
      // Carry the final composition and animation phase into free viewing.
      climateStep=climate(view);
      explore(false);
      stage.focus({preventScroll:true});
    }
  });
  if(!film.active)explore(true);
  window.addEventListener('hashchange',fromLink);
  new ResizeObserver(resize).observe(stage);
  frame(performance.now());
}
