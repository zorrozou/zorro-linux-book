import {W,H} from './atlas.js?v=4';
import {litHearth} from './air.js?v=5';
import {vesselAt} from './boats.js?v=4';
import {walkerAt,birdsActive} from './life.js?v=6';

const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const mix=(a,b,u)=>a+(b-a)*u;
function ease(t) {
  const u=clamp(t,0,1);
  return u*u*u*(10+u*(6*u-15));
}

// These are opportunities along the scroll, not commands to visit every stop.
// Nearby alternatives share a group. A missed action needn't be chased.
const stops=[
  ['hearth',15260,1],['willows',14204,2],['sails',13785,2],
  ['bridge',11820,3],['lake',8865,4],['stream',6500,5],['mill',6131,7],
  ['hamlet',3906,5],['shore',3745,5],['village',3100,5],['path',1444,6]
];

function subject(name,near,t,lap) {
  const plume=litHearth(near,t+8);
  const wide=(x,y,z,span,drift=16)=>({name,x,y,z,span,drift});
  switch(name) {
    case 'hearth':
      if(birdsActive(t,9) && (!plume || lap%2))
        return {...wide(15227,354,2.9,320,34),name:'birds'};
      // Fall through to the other hearths when there is smoke in the village.
    case 'hamlet':
    case 'village':
      if(plume) return wide(plume[0]+9,plume[1]-plume[2]*.42,4.75,124,19);
      return null;
    case 'willows':
      return lap%2===0 ? wide(14204,511,4.6,181,35) : null;
    case 'sails': {
      const id=[13908,13665,13427].find(n=>{
        const p=vesselAt(n,t);
        return Math.abs(p.speed)>.3 && Math.abs(p.x-near)<205;
      });
      if(!id) return null;
      const b=vesselAt(id,t);
      return {...wide(b.x,b.y-28,2.8,216),id};
    }
    case 'bridge': {
      const foot=walkerAt('bridge',t,6), boat=vesselAt(11923,t);
      const x=foot && Math.abs(foot.x-boat.x)<155 ? foot.x : 11809;
      const start=clamp(x,boat.x-93,boat.x+93);
      return {...wide(start,542,4.15,185),id:11923};
    }
    case 'mill': return wide(6133,563,7.35,90,6);
    case 'lake': {
      const b=vesselAt(8952,t);
      // Watch the lift net if the boat has stopped or is about to stop.
      const fishing=b.rest>0 || Math.abs(b.speed)<.55 ||
                    Math.abs(b.x-(b.dx>0?8952:8602))<55;
      return {...wide(b.x-8,b.y-11,fishing?6.9:4.9,121),id:8952,fishing};
    }
    default: {
      const f=walkerAt(name,t,8);
      if(!f) return null;
      const path=name==='path',shore=name==='shore';
      return wide(f.x+5*f.dir,f.y-(path?12:17),path?5.9:shore?5.4:4.3,
                  path?110:137,-f.dir*f.speed*4);
    }
  }
}

// Follow a travelling hull only part of the way, leaving room ahead of it.
// An easing curve joins the two subjects.
function compose(s,t) {
  const follow=ease((s.age-4)/8);
  if(s.id) {
    const b=vesselAt(s.id,t);
    if(s.id===11923) return [mix(s.x,b.x+12,follow),mix(s.y,b.y-24,follow),s.z+.55*follow];
    if(s.id===8952) return [b.x-8+1.5*b.dx,b.y-11,s.z+(s.fishing ? .35 : 0)*follow];
    return [b.x+3*b.dx,b.y-28,s.z];
  }
  return [s.x+s.drift*(.5-follow),s.y,s.z];
}

export function tour(view,book,place) {
  let center, shot, release, lap=0, rest=0, elapsed=0, gap=12;
  const seen=new Set();
  const width=()=>view.w*view.zoom;
  const midpoint=()=>view.x+view.w*.5;
  const speed=()=>Math.min(67,width()*.104);
  const bound=x=>clamp(x,width()*.5,W-width()*.5);

  function stop() {
    shot=release=null;
    view.ahead=null;
    view.travelling=false;
  }
  function resume() {
    stop();
    center=bound(midpoint());
    rest=0;
    if(view.zoom>1) {
      release={x:midpoint(),y:view.y+view.h*.5,z:view.zoom,age:0,
               duration:Math.max(1.1,2.4*Math.log(view.zoom))};
      gap=0;
    }
  }
  function prepare() {
    // Decode the target tiles during the approach. Delay a push briefly if
    // necessary, then pass the subject at full height on a slow connection.
    const lead=Math.min(232,width()*.24);
    for(const [name,near,group] of stops) {
      if(view.showerIn<=18.5 && !(view.firstShower && name==='bridge' && view.showerIn>6)) continue;
      if(seen.has(group) || center<near-240 || center>near+lead+speed()*6) continue;
      const wait=Math.max(0,(center-near-lead)/speed());
      const s=subject(name,near,view.t+wait,lap);
      if(!s) continue;
      const dx=center-s.x;
      if(dx < -Math.min(82,width()*.11)) continue;
      const z=Math.min(s.z,width()/s.span);
      const w=width()/z,h=H/z;
      view.ahead={x:s.x-w/2,y:s.y-h/2,w,h};
      if(dx>lead || elapsed<2.2 || gap<12) return;
      if(!book.warmed(s.x,w)) return;
      seen.add(group);
      const rise=s.fishing?7.4:6.5;
      const hold=name==='mill'?9:7, fall=s.fishing?7.1:6.3;
      shot={...s,rise,leave:rise+hold,end:rise+hold+fall,age:0};
      if(name==='bridge') shot.rain=view.bridgeShower(shot.end);
      return;
    }
  }
  function step(dt,guided) {
    elapsed+=dt;
    view.ahead=null;
    if(!guided && shot) resume();
    if(release) {
      release.age+=dt;
      const k=ease(release.age/release.duration);
      const z=Math.pow(release.z,1-k);
      const u=(1-1/z)/(1-1/release.z);
      center=bound(center-speed()*dt*k);
      view.travelling=true;
      place(z,mix(center,release.x,u),mix(H*.5,release.y,u));
      if(k===1) release=null;
      return;
    }
    if(center<=width()*.5 && !shot) {
      rest+=dt;
      if(rest>3) {
        center=W-width()*.5;
        rest=elapsed=0;gap=12;
        seen.clear();lap++;
      }
    } else rest=0;
    if(!shot) {
      gap+=dt;
      if(guided && view.wet===0 && view.afterRain>4) prepare();
    }
    if(shot) {
      const s=shot;
      s.age+=dt;
      const [x,y,peak]=compose(s,view.t);
      // Interpolate magnification in log space, and the centre in inverse
      // scale. A roof stays in the frame all the way down from the peaks.
      const maxZoom=Math.min(peak,width()/s.span);
      const weight=ease(s.age/s.rise)*ease((s.end-s.age)/(s.end-s.leave));
      const z=Math.pow(maxZoom,weight);
      const k=(1-1/z)/(1-1/maxZoom);
      // Slow the wide track on the approach to the bridge, so the rain
      // begins with the whole span still visible, even on a narrow phone.
      const pace=s.rain?1-.96*ease(s.age/s.rise):1;
      center=bound(center-speed()*dt*(1-.965*k)*pace);
      view.travelling=true;
      const w=width()/maxZoom,h=H/maxZoom;
      view.ahead={x:x-w*.5,y:y-h*.5,w,h};
      place(z,mix(center,x,k),mix(H*.5,y,k));
      if(s.age>=s.end) {shot=null;gap=0}
    } else {
      // Let the rain cross the valley. Never pan back to find it.
      const approach=guided && lap%2===0 && center>14300 && center<15100 && seen.has(1) && !seen.has(2);
      let pace=approach ? .72 : 1;
      if(guided && view.afterRain<4 && view.cloudX) {
        const arrival=ease((view.cloudX+width()*.34-center)/(width()*.27));
        const passed=ease((view.cloudX-center-width()*.20)/(width()*.23));
        const leave=Math.max(passed,ease((view.afterRain+2)/6));
        pace=mix(pace,.065,arrival*(1-leave));
      }
      center=bound(center-speed()*dt*pace);
      view.travelling=false;
      place(1,center,H*.5);
    }
  }
  return {resume,stop,step,get scene(){return shot?.name},get center(){return center}};
}
