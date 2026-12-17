import {W,H} from './atlas.js?v=bian2';

// Two itineraries share the river crossings but linger over different lives.
// Widths are the minimum span required to keep the action together on phones.
const stops=[
  [15583,345,4.4,308,6],[14966,275,2.65,293,4,1],
  [13634,364,2.3,325,4,2],[13185,197,4.65,205,4,1],[12929,602,3.5,312,5,2],
  [12011,271,5.35,146,6],[11226,317,2.2,350,4,2],
  [10424,171,5.1,200,6],[9620,410,2.8,348,5,2],[9643,687,6.2,127,7,1],
  [9348,102,3.1,233,6,2],[8466,263,3.25,270,8],[8155,127,4.7,207,4,2],
  [7799,452,3.7,270,6,1],[7308,552,2.4,208,6,2],[6719,157,2.7,267,5,1],
  [5819,327,5,180,6,1],[5605,591,3.05,283,5,2],[4589,299,3.7,265,5,1],
  [3191,500,3.8,180,5,2],[2655,485,3.8,256,5,1],
  [1932,351,4.85,162,5],[1581,388,4.6,181,5,2],
  [888,356,5.8,183,5,1],[694,498,3.6,234,4,2]
];
const ease=t=>t<0?0:t>1?1:t*t*t*(10+t*(6*t-15));
export function tour(view,book,focus) {
  let shot,release,center=0,lap=0,pause=0,space=0,preparing=0;
  const full=()=>view.w*view.zoom;
  const bound=x=>Math.max(full()/2,Math.min(W-full()/2,x));
  const seen=new Set();
  function stop(){shot=release=null;view.ahead=null;view.travelling=false}
  function resume(){
    stop();pause=0;space=5;preparing=0;seen.clear();
    center=bound(view.x+view.w/2);
    if(view.zoom>1.001)retreat();
  }
  function retreat(){
    release={x:view.x+view.w/2,y:view.y+view.h/2,z:view.zoom,a:0};
    center=bound(release.x);shot=null;view.ahead=null;
  }
  function step(dt,live) {
    if(shot&&(!live||view.wet>.04||view.showerIn<6))retreat();
    if(release){
      release.a+=dt;
      const r=release,u=ease(r.a/4.8);
      view.travelling=true;
      focus(r.z**(1-u),r.x+(center-r.x)*u,r.y+(H*.5-r.y)*u);
      if(u===1){release=null;space=0;view.travelling=false}
      return;
    }
    if(shot){
      shot.a+=dt;
      const {a,x,y,hold,z}=shot;
      const u=ease(a/6.4);
      view.travelling=u<1;
      focus(z**u,center+(x-center)*u,H*.5+(y-H*.5)*u);
      if(a>=hold+6.4)retreat();
      return;
    }
    view.ahead=null;
    const width=full();
    center=bound(center);
    if(center<=width/2+.01){
      pause+=dt;
      if(pause<4)return;
      pause=0;center=W-width/2;lap++;seen.clear();space=5;preparing=0;
    }
    space+=dt;
    const speed=Math.min(width*.081,72);
    let factor=1;
    if(live&&view.wet<.02&&view.showerIn>19) for(const s of stops) {
      const [x,y,zoom,span,hold,turn]=s;
      if((turn&&turn!==1+lap%2)||seen.has(x))continue;
      const dist=center-bound(x);
      if(dist<0||dist>speed*6||space<5)continue;
      const z=Math.min(zoom,width/span);
      view.ahead={x:x-width/(2*z),y:y-H/(2*z),w:width/z,h:H/z};
      if(dist<speed*1.55) {
        if(book.warmed(x,width/z)){
          factor=Math.max(.14,Math.sqrt(dist/(speed*1.55)));
          if(dist<speed*.085){
            seen.add(x);preparing=0;shot={x,y,z,hold,a:0};
            return;
          }
        }else if(dist<speed*.11) {
          // On a wide screen the first mule train is already centred. Give
          // its detail a moment to arrive before starting an ordinary pan.
          if(x===stops[0][0] && (preparing+=dt)<1.6)return;
          seen.add(x);
        }
      }
      break;
    }
    center=bound(center-dt*speed*factor);
    focus(1,center,H/2);
  }
  return {stop,resume,step,get center(){return center}};
}
