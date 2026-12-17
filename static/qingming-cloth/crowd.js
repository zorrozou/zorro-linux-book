// All the masks below are measured against the plate at 16384 × 768.
// Rigid things (a wheel, a hat, a basket) keep their shape. Cloth is split
// at a seam or an elbow, and traffic runs in the lanes behind the spectators.
const pi = Math.PI, tau = 2*pi;
const clamp = a=>Math.min(1,Math.max(0,a));
const smooth = a=>{a=clamp(a);return a*a*(3-2*a)};
const mod = (a,d)=>(a%d+d)%d;
const inView=(v,x,y,w,h)=>v.x<x+w && v.x+v.w>x && v.y<y+h && v.y+v.h>y;

export const crowdSpots=[
  {name:'林间驮队',x:15591,y:356,z:4.45},
  {name:'郊野花轿',x:13193,y:209,z:4.6},
  {name:'歇脚相逢',x:12013,y:302,z:6.8},
  {name:'埠头脚夫',x:10421,y:152,z:4.7},
  {name:'合力牵纤',x:9369,y:112,z:4.4},
  {name:'凭栏看船',x:8337,y:98,z:5.6},
  {name:'桥头过市',x:7915,y:461,z:3.6},
  {name:'十字街头',x:5748,y:437,z:3.1},
  {name:'牛车让道',x:4640,y:414,z:4.1},
  {name:'桥边挑担',x:3642,y:568,z:3.35},
  {name:'城门驼铃',x:2635,y:485,z:4.25},
  {name:'街头围看',x:1590,y:373,z:4.35},
  {name:'行商小贩',x:1103,y:516,z:5.2},
  {name:'巷口人家',x:617,y:426,z:3.05}
];

// A stroke can have more than one contour. The relative x coordinates used
// on each sheet are just to keep the measured outlines readable.
function outline(offset,coords) {
  const points=[]; let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
  for(let i=0;i<coords.length;i+=2){
    const x=coords[i]+offset,y=coords[i+1];
    x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
    points.push(x,y);
  }
  return {points,x:x0-1,y:y0-1,w:x1-x0+2,h:y1-y0+2};
}
function trace(c,a) {
  c.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);c.closePath();
}
// Small fragments of the same 38,414-pixel scan for actors whose source
// lies outside the loaded tiles. The embedded plate remains the fallback.
const patches=[[1300,214,120,100,-3047,-501],[11828,250,174,144,-27449,-585],[2121,491,69,76,-4282,-1150],[10375,133,36,55,-23473,-311],[6219,136,61,57,-13644,-318],[15470,288,260,126,-35190,-675]];
const plates=typeof Image==='function'?new Image():null;
if(plates){plates.decoding='async';plates.src='./crowd-plates.webp'}
function detail(c,v,x,y,w,h,u,z,a,b){
  if(v.resolution>1 && plates?.complete && plates.naturalWidth){
    for(const [sx,sy,sw,sh,dx,dy] of patches){
      if(x<sx || y<sy || x+w>sx+sw || y+h>sy+sh)continue;
      const r=38414/16384,ry=1800/768;
      c.drawImage(plates,x*r+dx,y*ry+dy,w*r,h*ry,u,z,a,b);return;
    }
  }
  v.source(c,x,y,w,h,u,z,a,b);
}
function ink(c,v,cut,dx=0,dy=0) {
  const {x,y,w,h,points}=cut;
  c.save();c.beginPath();trace(c,points);c.clip();
  detail(c,v,x+dx,y+dy,w,h,x,y,w,h);c.restore();
}
function turn(c,x,y,a) {
  c.translate(x,y);c.rotate(a);c.translate(-x,-y);
}
function behind(c,shape) {
  c.beginPath();c.rect(-400,-400,17300,1650);
  trace(c,shape.points);c.clip('evenodd');
}

const ground=[],pieces=[];
// Fill only exposed ink using a nearby patch of the same lane. In particular
// never use a translated patch containing a neighbour's leg or the old head.
function mend(b,dx,dy,shape){
  const cut=Array.isArray(shape)?outline(b,shape):shape;
  ground.push({cut,dx,dy}); return cut;
}
// Position on an action envelope. Some gestures are replies to others,
// separated by an intentional pause while the rest of the street moves.
function beat(at,period,rise=.84,hold=.7,fall=1.08) {
  return t=>{
    const s=mod(t-at,period);
    return smooth(s/rise)-smooth((s-rise-hold)/fall);
  };
}
function sway(at,period=3.3) {
  return t=>.68*Math.sin((t-at)*tau/period)+.32*Math.sin((t-at)*tau/(period*1.83));
}
function hinge(b){
  return function(x,y,angle,dx,dy,motion,shape) {
    const cut=mend(b,dx,dy,shape);
    pieces.push({x:b+x,y,a:angle*pi/180,motion,cut});
  };
}

export function prepareCrowd(c,v){
  for(const item of ground){
    const {cut,dx,dy}=item;
    if(!inView(v,cut.x,cut.y,cut.w,cut.h))continue;
    if(!Array.isArray(dx)){ink(c,v,cut,dx,dy);continue}
    repairRoad(c,v,item);
  }
}

// Missing silk is estimated only once per path and resolution. Push the
// known colours into a weighted pyramid; pull the coarse estimate down into
// the masked area, then add nearby fibres sampled at the same pixel pitch.
// This avoids stamping square repeats or stray hooves across the bare road.
const silkPatches=new Map();
function repairRoad(c,v,item){
  const {cut}=item;
  const r=v.resolution>=2?2.344:1;
  let patch=silkPatches.get(item);
  const x=Math.floor(cut.x)-5,y=Math.floor(cut.y)-5;
  const w=Math.ceil((cut.w+11)*r),h=Math.ceil((cut.h+11)*r);
  if(!patch || patch.width!==w){
    patch=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):document.createElement('canvas');
    patch.width=w;patch.height=h;
    const z=patch.getContext('2d',{willReadFrequently:true});
    const draft=(a,b)=>{v.source(z,a,b,w/r,h/r,0,0,w,h);return z.getImageData(0,0,w,h)};
    const paper=draft(x,y),pixels=paper.data;
    const tw=Math.min(w,Math.round(25*r)),th=Math.min(h,Math.round(35*r));
    detail(z,v,10385,134,tw/r,th/r,0,0,tw,th);
    const texture=z.getImageData(0,0,tw,th).data;
    let average=0;
    for(let i=1;i<texture.length;i+=4)average+=texture[i]/(tw*th);
    z.clearRect(0,0,w,h);z.setTransform(r,0,0,r,-x*r,-y*r);
    z.beginPath();trace(z,cut.points);z.lineJoin='round';z.lineWidth=1.55;z.fill();z.stroke();
    const shape=z.getImageData(0,0,w,h).data;
    z.lineWidth=5.2;z.stroke();
    const rim=z.getImageData(0,0,w,h).data;
    const field=new Float32Array(pixels.length);
    for(let j=0;j<field.length;j+=4)if(rim[j+3]<16) {
      field[j]=pixels[j];field[j+1]=pixels[j+1];field[j+2]=pixels[j+2];field[j+3]=1;
    }
    function spread(a,w,h){
      if(w===1&&h===1){for(let j=0;j<3;j++)a[j]/=Math.max(1,a[3]);return}
      const w2=Math.ceil(w/2),h2=Math.ceil(h/2),b=new Float32Array(w2*h2*4);
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const u=4*(y*w+x),v=4*((y>>1)*w2+(x>>1));
        if(a[u+3]>.1)for(let i=0;i<4;i++)b[v+i]+=a[u+i];
      }
      spread(b,w2,h2);
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const u=4*(y*w+x);
        if(a[u+3]>.1){for(let j=0;j<3;j++)a[u+j]/=a[u+3];continue}
        const x1=x>>1,y1=y>>1;
        const x2=Math.max(0,Math.min(w2-1,x1+(x%2?1:-1)));
        const y2=Math.max(0,Math.min(h2-1,y1+(y%2?1:-1)));
        for(let j=0;j<3;j++)a[u+j]=(9*b[4*(y1*w2+x1)+j]+3*b[4*(y1*w2+x2)+j]+3*b[4*(y2*w2+x1)+j]+b[4*(y2*w2+x2)+j])/16;
      }
    }
    spread(field,w,h);
    for(let i=0;i<w*h;i++){
      const j=i*4;
      pixels[j+3]=shape[j+3];
      if(!pixels[j+3])continue;
      // High frequency only. Reject ink-black and unusually bright fibres.
      const col=i%w,row=Math.floor(i/w);
      const grainPos=4*((col+13*Math.floor(row/th))%tw+tw*((row+7*Math.floor(col/tw))%th));
      const lum=texture[grainPos+1];
      const grain=Math.min(38,Math.max(-39,(lum-average)*1.37 + (lum-texture[Math.max(1,grainPos-3)])*.38));
      for(let k=0;k<3;k++)pixels[j+k]=field[j+k]+grain;
    }
    z.putImageData(paper,0,0);silkPatches.set(item,patch);
  }
  c.drawImage(patch,x,y,w/r,h/r);
}

// Orthographic projection of the walking cycle. A paw or shoe remains at a
// fixed point on the road for the support part of a stride. The foot then
// swings to its next contact; how far the body travelled sets the phase.
function step(phase,stride,stance,lift) {
  const u=mod(phase,1),s=clamp((u-stance)/(1-stance));
  return [(stance/2-u+smooth(s))*stride,Math.sin(s*pi)**2*lift];
}
// Two bones of equal length, projected with a small knee or hock bias.
// A step up onto the gangway changes the angle at the knee, not the hem.
function joint(x,y,u,v,length,bend) {
  const h=Math.hypot(u-x,v-y),r=bend*Math.sqrt(Math.max(.001,length*length-h*h*.25))/h;
  return [(x+u)/2+(v-y)*r,(y+v)/2-(u-x)*r];
}
function leg(c,v,phase,direction,h,grade,spread,side,colour,waist,walk) {
  // Coordinates in units of the person's stature, with the ground at 0.
  let [x,y]=step(phase,spread,.585,.056);
  x=x*direction*walk+side*.063*(1-walk); y=-y*walk+x*grade+side*.011;
  const hip=side*.043,belt=-waist+h, [knee,ky]=joint(hip,belt,x,y-.024,waist*.52,direction*.59*walk);
  const w=.048;
  c.beginPath();
  c.moveTo(hip-w,belt);
  c.quadraticCurveTo(hip-.028,belt+.086,knee-w,ky); c.quadraticCurveTo(knee-.030,ky+.031,x-.028,y-.044);
  c.lineTo(x-.034,y-.035);c.lineTo(x-.027,y-.025);c.lineTo(x+.033,y-.024); c.lineTo(x+.029,y-.048);
  c.quadraticCurveTo(knee+w,ky+.017,knee+w,ky);
  c.quadraticCurveTo(hip+.026,belt+.065,hip+w,belt);c.closePath();
  c.strokeStyle='rgba(63,40,28,.42)';c.fillStyle=colour;c.lineWidth=.009;
  c.save();c.clip();
  // Bare silk from the quay keeps the calves from becoming solid vector shapes.
  detail(c,v,10384,142,22,24,-.25,-.55,.5,.6);
  c.globalAlpha*=.13;c.fill();c.restore();c.stroke();
  c.beginPath();c.moveTo(x-.028,y-.057);c.lineTo(x+.03,y-.044);c.moveTo(knee-.033,ky+.018);c.lineTo(knee-.012,ky+.003);
  c.lineWidth=.007;c.stroke();
  c.beginPath(); c.moveTo(knee-.038,ky); c.lineTo(knee+.011,ky-.013);c.moveTo(x-.011,y-.06);c.lineTo(x+.02,y-.054);c.lineWidth=.006;c.stroke();
  c.save(); c.translate(x,y); c.scale(direction*walk+side*(1-walk),1);
  c.beginPath();c.moveTo(-.022,-.028);c.lineTo(.02,-.025);c.lineTo(.065,-.019);
  c.quadraticCurveTo(.074,.002,.033,0);c.lineTo(-.023,-.004);c.closePath();
  c.fillStyle='rgba(86,59,39,.43)';c.fill();c.stroke();c.restore();
}
const boots=['rgba(161,129,90,.91)','rgba(183,153,112,.91)'];
function porter(c,v,unit,x,y,s,dir,grade,t,k=1,walk=1) {
  const {h,feet,cx,body,face=1,waist=.401,short=.516,loads,colour=boots}=unit;
  if(!inView(v,x-h*k*1.3,y-h*k*1.24,h*k*2.6,h*k*1.48))return;
  const phase=s/(h*k*short),tilt=Math.sin(tau*phase);
  const dy=(.012*Math.cos(2*tau*(phase-.047))*walk-.002*Math.cos(t*2+x*.01));
  c.save();c.translate(x,y);c.scale(k,k);
  c.save();c.scale(h,h);
  leg(c,v,phase+.5,dir,dy,grade,short,-1,colour[0],waist,walk);
  leg(c,v,phase,dir,dy,grade,short,1,colour[1],waist,walk);c.restore();
  // Direction of the torso is independent of which foot is planted. A
  // porter backing away from a load still faces the load.
  c.translate(tilt*walk*h*.007,dy*h);
  if(unit.flip && dir!==face)c.scale(-1,1);
  c.translate(-cx,-feet);
  turn(c,cx,feet-.31*h,walk*.023*tilt+.012*Math.sin(2.1*t+cx));
  if(loads){
    for(const {cut,x,y,phase:lag,weight} of loads){
      c.save();turn(c,x,y,weight*walk*Math.sin(tau*phase-lag)+.016*Math.cos(2.9*t-lag));ink(c,v,cut);c.restore();
    }
  }
  ink(c,v,body);c.restore();
}

const paths=[];
function commute(unit,a,b,speed,at,left,right,cover=null) {
  const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.abs(dx),duration=length/speed+.7;
  paths.push({unit,a,b,length,dx,dy,duration,at,left,right,cover});
}
function passage(c,v,t,p){
  const {unit,a,b,dx,dy,length,duration,at,left,right,cover}=p;
  if(!inView(v,Math.min(a[0],b[0])-unit.h,Math.min(a[1],b[1])-2*unit.h,length+2*unit.h,Math.abs(dy)+3*unit.h))return;
  const local=mod(t-at,2*duration+left+right);
  const forward=local<duration+right;
  const u=Math.min(duration,forward?local:local-duration-right);
  // Smooth starts and stops, constant speed in between.
  const ramp=.7, edge=Math.min(u,duration-u);
  const walk=smooth(edge/ramp);
  const z=edge<ramp?edge**3/ramp**2*(1-.5*edge/ramp):edge-.5*ramp;
  let f=z/(duration-ramp);
  if(u>duration/2)f=1-f;
  const dir=(forward?1:-1)*Math.sign(dx);
  if(!forward)f=1-f;
  c.save();
  if(cover)behind(c,cover);
  porter(c,v,unit,a[0]+dx*f,a[1]+dy*f,f*dir*length,dir,dy/dx,t,1,walk);
  c.restore();
}

// A team at first light, crossing the road behind the tree, not on the
// little footbridge below it. Luggage, neck, hocks and forelegs are distinct
// articulations. The long ears move with the skull, out of phase with the pack.
const loads=[
  outline(15500,[39,357,41,350,48,347,54,347,56,343,59,343,61,346,64,344,69,344,72,351,75,355,72,363,63,367,47,366,43,363]),
  outline(15500,[0,332,5,328,7,325,12,323,17,325,21,323,27,324,30,332,26,342,22,344,16,347,3,346,-1,341]),
  outline(15600,[49,372,55,369,66,366,72,367,78,370,80,383,74,390,60,389,50,387])
];
const muzzles=[
  outline(15500,[67,351,74,354,78,355,77,349,80,352,82,348,82,355,84,360,84,364,82,366,77,361,73,360,70,364]),
  outline(15600,[30,365,38,363,41,360,43,356,45,357,49,354,48,363,50,369,48,370,42,367,37,371,32,377])
];
const trunk=outline(15500,[70,336,79,338,98,357,108,361,106,325,110,310,115,326,118,355,121,384,130,422,114,437,104,387,103,375,95,365,76,348]);
const guide={cx:15693,feet:394,h:40,waist:.49,short:.55,body:outline(15600,[77,366,84,359,89,358,94,354,101,355,99,359,103,360,116,370,115,373,109,370,101,368,98,379,84,379,87,368,78,369])};
mend(15500,[15665,227],0,[-29,313,-15,308,-4,312,-1,324,10,320,27,320,31,339,39,347,30,350,27,358,15,360,-4,357,-16,342,-28,336]);
mend(15500,[15698,221],0,[39,346,55,341,69,342,76,350,81,348,86,355,86,369,78,367,79,381,63,381,47,379,42,374,38,365]);
mend(15600,[15716,225],0,[-3,369,5,376,6,391,1,391]);
mend(15600,[15665,227],0,[18,354,26,354,36,360,49,354,51,371,42,374,46,394,33,392,28,378,21,376]);
mend(15600,[15698,221],0,[49,366,75,365,86,358,97,353,104,355,117,369,117,376,104,370,100,382,104,398,86,399,81,390,81,406,54,405,49,390]);
function packLeg(c,phase,x,slope,back){
  let [dx,lift]=step(phase,16,.633,2.75);
  const fx=x+dx,fy=dx*slope-lift;
  const [kx,ky]=joint(x,-14,fx,fy,7.8,back?-.83:.7);
  c.strokeStyle='rgba(63,42,32,.48)';c.beginPath();
  c.moveTo(x,-15.5);c.quadraticCurveTo(x+.5,ky-1,kx,ky);c.quadraticCurveTo(kx+(fx-kx)*.64,fy-3.9,fx,fy);c.lineWidth=.76;c.stroke();
  c.beginPath();c.moveTo(x-1.6,-18);c.lineTo(x+1.9,-17);c.lineTo(kx+.3,ky-1.15);c.lineTo(kx-.65,ky-.3);c.closePath();
  c.fillStyle='rgba(93,67,47,.43)';c.fill();
  c.beginPath();c.moveTo(x,-15);c.lineTo(kx,ky-1);
  c.strokeStyle='rgba(91,66,45,.51)';c.lineWidth=1.16;c.stroke();
  c.beginPath();c.moveTo(fx-.24,fy-.68);c.lineTo(fx+.86,fy);c.lineWidth=1.25;
  c.strokeStyle='rgba(41,23,17,.55)';c.stroke();
}
function caravan(c,v,t){
  if(!inView(v,15325,218,558,238))return;
  const begin=15368,total=458;
  const distance=mod(t*11.8+75,total);
  c.save();behind(c,trunk);
  for(const [i,offset] of [0,-48,-104,-156,-208,-262].entries()){
    const s=mod(distance+offset,total),x=begin+s;
    const slope=.297-.00046*(x-15400);
    const y=313+.297*(x-15400)-.00023*(x-15400)**2;
    const k=.72+.34*smooth(s/360);
    if(!inView(v,x-44,y-58,88,66))continue;
    c.save();
    c.globalAlpha*=smooth((s-16)/39)*smooth((total-s-16)/36);
    if(!i)porter(c,v,guide,x,y,s,1,slope,t,k);
    else{
      c.translate(x,y);c.scale(k,k);
      const phase=s/15.8+.17*i, lift=.71*Math.sin(phase*2*tau);
      packLeg(c,phase+.5,-9,slope,true);
      packLeg(c,phase+.25,9,slope,false);
      packLeg(c,phase,-10,slope,true);
      packLeg(c,phase+.75,10,slope,false);
      c.translate(0,lift-14.5);
      c.rotate(.025*Math.sin(tau*phase)+slope*.31);
      const style=[0,2,1,0,1,2][i];
      const [u,w]=[[15557,363],[15514,343],[15664,387]][style];
      c.save();c.translate(-u,-w);ink(c,v,loads[style]);c.restore();
      c.save();c.translate(11,-5);c.rotate(.138*Math.cos(tau*phase+.5)+.08*Math.sin(t*1.8));
      const ear=i%2;
      c.translate(ear?-15631:-15568,ear?-368:-356);ink(c,v,muzzles[ear]);c.restore();
    }
    c.restore();
  }
  c.restore();
}

// A gang of porters climbs from behind the roof of the cabin towards the
// back of a two-wheeled cart. A person entering or leaving this path must
// disappear behind those particular ink lines, never fade in open terrain.
const sacks=[
 {cx:10370,feet:176,h:44,body:outline(10300,[55,139,59,135,70,132,76,136,80,145,81,163,75,166,65,166,63,160,64,154,57,152,56,148])},
 {cx:10431,feet:187,h:43,waist:.45,body:outline(10400,[14,155,16,148,21,145,29,143,34,144,39,149,39,152,45,160,43,166,41,169,37,172,27,173,25,167,22,162,19,161,18,157])},
 {cx:10466,feet:201,h:47,waist:.457,body:outline(10400,[49,163,55,157,66,154,74,157,80,171,78,179,71,185,61,185,59,179,52,173])}
];
mend(10300,[10373,125],0,[42,153,58,133,69,129,78,132,82,144,85,162,81,179,58,181,57,172,60,154,54,150]);
mend(10400,[10373,122],0,[13,151,23,142,34,142,43,148,48,158,56,156,73,153,76,159,81,170,80,182,76,183,85,204,82,212,63,209,26,209,25,190,38,189,15,189,21,171]);
const gunwale=outline(10300,[65,218,95,210,121,209,139,212,159,212,189,221,202,239,202,289,65,289]);
const wagon=outline(10300,[23,10,166,10,153,76,122,86,115,101,99,116,85,114,70,118,49,110,27,131]);
function wharf(c,v,t){
  if(!inView(v,10310,30,210,260))return;
  c.save();behind(c,gunwale);behind(c,wagon);
  for(let i=0;i<5;i++) {
    const s=mod(13.2*t+55*i,275);
    let x,y,grade;
    if(s<62) {x=10442+18*s/62; y=253-57*s/62;grade=0}
    else if(s<174){x=10460-(s-62)*.72; y=196-(s-62)*.255;grade=.255}
    else {x=10379.38-.03*(s-174);y=167.44-(s-174);grade=0}
    porter(c,v,sacks[[2,0,1,2,0][i]],x,y,s,-1,grade,t,.97+.04*Math.sin(i));
  }
  c.restore();
}

// The nearer carriers take the width of the yoke into account. Separate
// suspensions for the two baskets lag the rise of the shoulder.
const pair=[
 {cut:outline(3500,[28,561,31,561,35,570,41,578,48,580,49,589,39,608,23,608,11,598,13,590,20,587,23,572]),x:3529,y:561,phase:.73,weight:.089},
 {cut:outline(3500,[88,561,92,561,100,574,110,581,110,594,100,604,89,611,78,607,77,592,80,582]),x:3590,y:561,phase:1.42,weight:.105}
];
const yoke={cx:3558,feet:622,h:74,face:-1,short:.51,loads:pair,body:outline(3500,
  [21,563,21,561,43,559,43,554,50,548,60,550,60,554,57,555,58,559,105,560,105,564,67,562,74,577,80,582,76,586,73,584,74,594,55,598,51,582,44,579,39,572,31,565,29,562])};
mend(3500,[3614,550],0,[11,588,20,583,21,559,42,557,49,547,63,549,62,558,106,559,102,574,114,581,113,603,89,612,82,612,70,620,48,624,41,602,30,610,17,605]);
commute(yoke,[3550,621],[3761,608],24,1.1,3.3,2.4);
// Play and errands in the broad lane to the south of the wine shop.
const boy={cx:2149,feet:561,h:60,short:.62,body:outline(2100,[29,513,40,512,44,510,42,504,51,500,57,505,57,511,67,510,74,511,74,514,57,520,60,537,41,541,40,520,30,516])};
mend(2100,[2170,485],0,[28,513,40,511,42,500,53,500,58,507,73,509,75,516,61,521,68,557,62,562,39,561,38,520,28,517]);
commute(boy,[2152,561],[2245,547],36,.7,1.7,1.1,outline(2200,[12,569,43,565,54,568,63,544,80,543,88,603,12,603]));
// A child runs from the basket to the umbrella and back. The child is
// already in the painting. Continue the weaving of the basket behind it,
// then restore bare road at the hem. Feet pass behind the sedan roof.
const apprentice={cx:1974,feet:483,h:65,short:.495,waist:.359,face:-1,flip:true,
  body:outline(1900,[65,426,65,423,69,418,74,417,80,420,81,423,79,428,82,432,81,443,79,447,82,465,75,467,65,465,65,451,64,446,64,438,66,434])};
mend(1900,-26,0,[64,429,64,421,68,416,77,416,82,420,81,428,84,433,81,449,78,455,64,455,63,444]);
mend(1900,-62,0,[62,455,80,454,84,464,83,480,79,482,75,480,70,484,63,484,62,479,66,477,62,467]);
const leftChair=outline(1800,[20,484,23,478,29,477,34,471,43,466,60,464,76,469,83,476,92,478,88,485,86,523,25,523]);
commute(apprentice,[1974,482],[1734,455],32,742.35,5.3,2.4,leftChair);
const errand={cx:11863,feet:387,h:62,body:outline(11800,[46,352,49,338,53,333,55,326,61,324,69,325,70,331,66,334,73,338,76,344,73,348,67,348,68,366,48,366])};
const bridgeDepth=outline(8100,[20,1,25,80,47,69,55,74,65,89,77,81,91,91,100,84,108,88,114,67,125,69,133,87,146,80,156,88,172,84,190,80,204,77,219,86,231,87,249,72,263,78,268,73,284,81,293,78,308,81,318,87,340,90,354,66,367,51,391,0,391,174,20,174]);
const errand2={...errand,h:62,flip:true};
// The rear lane is farther away than the people looking down over the rail.
function bridgeTraffic(c,v,t){
  if(!inView(v,8124,11,361,123))return;
  c.save();behind(c,bridgeDepth);
  for(const [speed,base,d,k] of [[17,11,-1,.736],[15,175,1,.633],[15,136,1,.714]]){
    const s=mod(t*speed+base,360),x=d===1?8128+s:8488-s;
    const y=83+.00046*(x-8345)**2+(d<0?7:0);
    porter(c,v,d<0?errand2:boy,x,y,s,d,.00092*(x-8345),t,k);
  }
  c.restore();
}
const pierWalker={cx:6264,feet:174,h:30,body:outline(6200,[57,150,61,145,67,144,69,146,68,151,72,158,71,165,56,165])};
commute(pierWalker,[6203,167],[6237,174],11,1,3.3,4.1);
const visitor={cx:11977,feet:324,h:62,body:outline(11900,[67,280,68,273,66,264,75,260,81,262,81,270,86,276,91,305,68,307])};
commute(visitor,[5829,461],[5919,449],22,4.1,3.3,5.2);
commute(errand,[7813,636],[8007,620],25.5,-.5,3.4,2.9,
  outline(7800,[26,615,44,606,86,603,92,594,106,587,145,580,173,580,199,587,204,593,216,591,233,580,233,690,26,690]));

// Field road. The litter floats a little between the two shoulders and
// the blossoms at its crown answer one step later. Measurements are local.
{
  const a=hinge(13100);
  a(87,234,2.24,-40,-7,sway(.22,2.14),[60,188,75,184,88,174,102,182,109,207,104,245,89,249,75,241,74,214,60,209]);
  a(113,219,-4.6,23,4,sway(.4,2.14),[101,203,108,196,114,195,116,202,123,205,128,220,118,223,103,216]);
  a(151,212,-5,29,-9,sway(.5,2.14),[138,206,139,188,146,182,153,185,153,191,165,199,159,213]);
  const b=hinge(13000);
  b(78,269,-8,-28,7,beat(.5,5.2),[54,260,71,252,72,244,81,243,83,250,92,258,89,270,76,271,68,261,53,266]);
  b(14,625,-5,31,-7,sway(0,2.55),[-7,613,0,600,0,585,7,580,17,583,21,604,28,607,26,627,15,627]);
  b(27,645,10,14,-28,beat(1.4,6.2),[18,648,20,637,39,645,49,651,55,661,53,670,46,668,42,659,34,654]);
  b(71,647,3.8,34,-7,sway(.77,2.8),[54,646,54,630,61,625,65,618,77,614,87,620,91,638,87,651,75,653]);
  const d=hinge(12800);
  d(55,590,5.6,38,-17,sway(.6,2.9),[38,585,41,568,53,558,55,546,64,542,72,548,74,570,81,591,61,597]);
  d(96,602,14,8,35,beat(.8,6.32),[87,598,104,596,111,589,116,593,114,615,111,624,106,624,102,618,91,610]);
  d(144,628,-3.8,30,6,sway(0,2.38),[123,618,128,600,139,586,147,586,152,594,162,601,161,619,147,623,131,632]);
}
// The two sleeves meet. Turning about the elbows lifts the two hands by
// equal amounts; the third man's head follows shortly after the exchange.
{
  const a=hinge(12000);
  const reply=beat(.42,7.7,.9,.84,1.6);
  a(11,296,8,-15,-30,beat(0,7.7),[1,289,2,283,12,279,19,281,19,289,14,294,6,294]);
  a(12,296,-12,12,-51,reply,[12,290,21,295,24,293,29,294,27,302,21,305,11,301]);
  a(45,294,11,-10,-47,reply,[46,288,44,299,32,301,29,301,24,298,25,293,30,292,32,288,35,284]);
  a(39,286,-5,-8,-25,beat(1.7,7.7),[32,278,33,274,41,272,48,272,45,282,40,286]);
  a(38,343,-10,25,-4,beat(2,8.34),[25,344,29,331,36,327,43,329,42,336,47,343,40,346]);
  a(77,362,-4,-3,-27,sway(.2,3.06),[68,352,67,346,75,343,87,346,97,361,94,366,77,363]);
  const d=hinge(11900);
  d(76,289,7,31,-22,beat(1.9,7.7,1.1,1.1),[67,284,67,273,70,271,67,264,79,261,82,268,82,272,88,277,88,289,80,289,75,286]);
  d(75,350,-12,3,-25,beat(.9,5.7,.6,.95),[67,344,77,346,91,349,96,346,98,348,90,357,74,357,67,359]);
  d(62,353,6,-3,-23,sway(.5,4.1),[53,347,55,338,60,336,70,337,71,345,68,350,59,352]);
  const e=hinge(11800);
  e(63,347,4.8,-24,-10,sway(.1,4),[47,345,51,335,56,333,55,326,64,323,69,327,67,333,73,339,71,347,56,352]);
  e(2,163,5.2,-27,5,sway(.16,2.62),[-10,151,-4,147,-4,142,3,140,9,144,7,149,13,161,11,168,-5,168]);
  e(12,168,6.6,20,0,sway(.72,2.62),[5,185,9,175,13,168,16,169,22,186,20,198,12,198,5,194]);
  e(-14,158,7.3,-20,2,sway(.98,2.62),[-23,173,-19,163,-14,159,-12,163,-6,175,-9,187,-21,184]);
}
// Tension runs along the same line as the towrope. The next shoulder
// takes the pull only after the leader straightens.
{
  const a=hinge(9300);
  for(const [i,[x,y,area]] of [
    [22,88,[9,76,16,65,24,64,28,73,32,85,25,88,20,90,13,86]],
    [57,96,[39,82,46,76,54,76,61,82,65,93,59,98,47,94]],
    [87,103,[69,95,69,87,79,85,85,89,88,102,77,105]],
    [116,119,[94,108,93,101,100,98,111,101,118,113,116,119,105,119]],
    [153,144,[142,133,143,127,152,124,158,128,161,141,155,146,145,141]]
  ].entries())a(x,y,5.8,-17,26,beat(.17*i,3.29,.74,.58,1.77),area);
}
// Hands settle ON the rail. The contour returns just above it so neither
// the arch nor the solid rail beneath the wrists receives any rotation.
{
  const a=hinge(8300);
  for(const [i,[x,y,angle,shape]] of [
    [-88,99,5.4,[-97,87,-91,81,-90,72,-84,67,-77,69,-75,75,-78,80,-70,86,-72,97,-90,99]],
    [-59,102,-8,[-71,94,-69,84,-63,82,-61,86,-54,79,-49,83,-45,91,-56,103]],
    [-24,105,8,[-36,96,-33,90,-21,85,-11,88,-10,96,-17,103,-29,107]],
    [0,95,-7.2,[-10,91,-9,81,-1,79,0,76,8,78,13,89,7,92,-4,94]],
    [28,97,9,[15,89,23,85,32,84,35,89,32,96,23,97]],
    [50,96,8.8,[36,89,40,80,47,79,47,74,54,72,57,77,62,81,59,92,55,96,46,94]],
    [70,89,-7.3,[57,83,64,76,67,72,74,73,80,78,81,88,72,89]],
    [89,90,7.1,[81,85,84,77,95,78,97,84,95,89,84,90]],
    [107,94,-10,[98,84,103,80,112,82,116,88,112,95,103,93]],
    [125,103,9.5,[116,94,123,88,132,90,138,98,131,103,123,101]]
  ].entries()){
    const watch=beat(387.8+(i<5?4-i:i-4)*.23,9.37,.93,1.8,.96);
    const glance=beat(392+i*.12,11.7,.74,.28,1);
    a(x,y,angle,0,-23,t=>watch(t)-.5*glance(t),shape);
  }
  const b=hinge(8100);
  b(51,100,-6.6,9,-30,beat(2,7.8),[40,95,44,86,46,76,53,69,59,72,60,79,68,86,69,93,52,103]);
  b(36,114,9,-21,7,beat(434,6.2,.56,.42,1.31),[18,119,20,115,26,111,27,104,33,105,40,102,42,114,39,119,31,123,21,123]);
  b(0,98,-9,-7,-23,beat(435.4,5.5),[-4,97,-10,85,-4,80,5,81,8,89,8,97]);
  b(5,97,-24,-6,-21,beat(435.5,5.5,.56,1.04),[-2,94,3,96,16,104,20,105,19,108,8,108,1,103]);
  b(0,143,-7,-15,12,beat(432.4,8.5),[-14,128,-9,119,-3,119,3,125,2,129,9,136,8,143,-3,146]);
  b(-25,154,-13,4,-15,beat(436.35,6.9,.47,.59,.87),[-30,148,-22,149,-10,151,-5,148,-2,153,-13,158,-28,157]);
  b(37,159,15,1,-19,beat(437.8,6.9,.53,.91,.72),[17,156,23,153,40,153,40,161,31,160,22,158]);
  b(-19,174,7,-9,19,beat(437,6.9),[-27,165,-18,159,-11,163,-8,169,-16,172,-23,171]);
  b(2,178,-12,1,-15,beat(436,6.9,.57,.95,1.68),[-10,174,-2,175,6,177,14,173,16,176,10,181,-5,180]);
  b(48,163,-7,-14,18,beat(438,6.9),[36,154,35,147,46,146,51,151,50,159,56,164,52,168,45,163]);
  b(83,94,9,3,-23,beat(436,8.5),[72,86,77,80,80,78,89,81,92,86,86,93,81,94]);
  b(-76,150,6,-3,-18,sway(.25,2.95),[-91,144,-81,139,-76,131,-69,131,-62,138,-67,148,-77,151]);
  b(-34,123,-10,0,-18,beat(.3,5.8),[-44,112,-36,106,-31,105,-25,110,-31,120,-32,124]);
}
// The slope and the bottleneck. Wait, make room, draw the bridle away,
// then let the other carrier pull the trailing basket through.
{
  const a=hinge(7900);
  a(45,314,-6,23,0,sway(.9,2.2),[32,300,42,287,47,283,55,283,58,291,65,300,63,316,38,320]);
  a(32,312,13,0,-16,beat(2.1,5.45),[6,304,16,302,27,299,34,302,34,308,21,307,9,310]);
  a(24,381,-4.9,-21,6,beat(1.2,5.8),[11,381,19,361,19,357,28,353,35,357,33,367,36,383,26,387]);
  a(43,445,6.2,-22,-3,beat(.6,7.1),[32,431,35,415,42,411,49,415,48,420,57,429,50,441,43,446,36,447]);
  a(48,476,-17,-4,-25,beat(.2,7.1,.6,.73,1.03),[38,481,38,471,47,466,55,459,65,453,67,457,55,471,51,479]);
  a(86,465,-6,9,22,beat(1.2,7.1),[75,460,78,454,86,453,90,458,91,466,85,470]);
  a(72,488,13,13,-25,beat(1,7.1),[58,487,62,481,72,478,76,488,80,496,71,496]);
  a(121,483,-6.4,-22,6,beat(1.4,7.1),[110,470,113,464,120,462,126,466,125,472,135,479,129,484,118,484]);
  a(138,485,-11,-3,21,beat(1.7,7.1,.6,.93,1),[134,481,147,474,156,473,158,477,148,482,139,490,133,490]);
  a(155,473,-7,22,-11,beat(2.1,7.1),[147,468,148,456,157,451,165,455,165,462,163,470,156,477]);
  a(16,478,8,18,-13,beat(2.4,7.1),[-6,474,-9,469,-7,455,1,466,10,454,12,461,9,476,16,479]);
  a(115,501,5,26,0,beat(3.1,7.1),[101,500,104,489,114,487,122,491,124,498,119,502,116,507]);
  const b=hinge(7800);
  const giveWay=beat(489.75,6.8,.74,.94,1.38);
  b(25,441,7.4,-12,-21,beat(489.25,6.8,.9,.95,1.12),[17,429,17,425,22,422,29,424,32,429,31,438,26,441,20,439]);
  b(14,436,11,-2,-22,giveWay,[-13,438,-12,434,-8,432,-4,434,6,433,13,430,16,439,8,445,-1,444,-6,441]);
  b(34,440,-14,4,-20,giveWay,[30,437,34,434,39,440,45,445,46,448,40,449,33,446,29,444]);
  b(49,452,-8,10,-22,beat(490.87,6.8),[42,445,43,440,49,437,56,439,60,443,56,449,49,452]);
  b(37,499,-4,12,28,sway(.62,2.5),[24,534,25,526,31,519,36,503,37,499,39,499,46,520,53,524,53,531,49,540,31,540]);
  b(2,496,-5.4,-23,5,sway(.4,2.5),[-12,486,-7,480,1,481,9,487,11,497,-2,499]);
  b(70,439,-6.4,13,-18,beat(491.36,6.8),[57,424,57,416,67,412,75,417,73,422,82,432,77,442,60,441]);
  b(85,435,-15,8,12,beat(491.79,6.8),[82,430,95,436,101,434,104,438,97,442,85,440]);
  b(76,505,6,-13,-23,sway(.2,2.67),[65,502,67,493,74,492,81,493,87,502,81,509,76,509]);
  b(-37,515,-7,-16,3,beat(2,5.36),[-47,508,-44,502,-36,501,-29,504,-27,516,-36,521]);
  b(-34,690,6.6,-23,-8,beat(.5,4.8),[-55,684,-49,665,-41,660,-31,663,-24,670,-18,685,-24,704,-38,701]);
  b(13,675,-6.5,26,-1,beat(1.6,4.8),[-5,673,-2,651,12,644,22,648,26,657,22,676,11,681]);
  const d=hinge(7500);
  d(133,549,6.5,-19,8,beat(.9,7.2),[123,540,121,522,128,514,136,517,138,531,147,541,141,551,133,556]);
  d(48,549,-10,19,7,beat(1,4.6),[34,541,36,534,47,533,51,538,53,549,46,551,42,546]);
  d(-37,592,-8,-7,-27,beat(0,5.9),[-50,582,-46,574,-38,567,-30,573,-30,581,-29,588,-35,594]);
  d(-12,587,14,2,-28,beat(.77,5.9),[-26,579,-23,565,-16,560,-10,561,-9,574,-11,584,-8,589]);
  d(61,694,5.1,18,7,beat(1.6,6.45),[31,666,44,660,53,652,70,655,82,661,70,666,77,680,71,696,57,697,50,681,50,666]);
  d(-10,695,-8,-19,13,beat(2.7,6.45),[-21,690,-19,681,-10,676,-3,680,-2,693,-9,699]);
  d(-60,690,9.8,-9,-30,beat(4,6.45),[-70,681,-69,672,-57,670,-51,675,-53,682,-60,689]);
  d(152,666,13,-20,-5,beat(.6,6.25),[136,669,140,650,153,643,159,651,157,663,153,666,151,676,141,677]);
  d(201,657,15,-13,18,beat(2.4,6.25,.51,.23,.95),[190,643,206,659,214,676,210,678,201,665,189,657]);
  const e=hinge(6800);
  e(58,577,9.7,-5,-20,beat(0,8.1),[48,568,50,561,62,561,65,566,62,578,57,579]);
  e(61,583,-22,0,-17,beat(.1,8.1,.8,1.31),[55,580,65,581,70,579,72,582,65,589,56,588]);
  e(104,579,-7,2,-18,beat(2.26,8.1),[98,572,100,565,108,562,111,574,106,580]);
  e(43,596,10,-5,-19,beat(4,8.1),[31,593,38,584,48,579,52,586,48,596,38,598]);
}

// The head of the ox works against the lead. The wheelwright bends to his
// spokes and lifts a hand to try the next one while the rim stays flat.
{
  const a=hinge(5700);
  a(42,570,6,24,5,beat(.3,6.13),[34,557,45,565,49,574,48,584,36,603,28,599,35,588,37,578]);
  a(37,527,-8,-27,-1,beat(1.7,6.13),[16,518,16,504,21,510,30,512,29,502,35,510,43,519,38,530,30,536,20,527]);
  a(-27,559,6,-20,-20,beat(1,6.13),[-38,545,-33,534,-31,524,-25,523,-18,525,-18,536,-12,545,-8,555,-26,561]);
  a(-12,553,-18,0,-20,beat(.65,6.13),[-15,549,-5,556,-2,560,-5,564,-14,559]);
  a(-55,646,5,10,26,beat(.64,6.13),[-67,657,-67,645,-57,639,-40,631,-35,638,-36,643,-51,646,-60,656]);
  a(113,294,-9,-13,-4,beat(.5,4.24,.84,1.4,1),[87,295,87,280,93,272,101,272,101,277,112,275,126,283,121,293,107,298,100,293]);
  a(102,299,-8,-18,-6,beat(.97,4.24,.55,.81,.73),[95,291,103,294,102,309,99,322,97,326,92,321,96,307]);
  a(162,306,7.3,14,1,beat(1.76,4.24),[150,288,157,279,166,277,176,283,170,297,164,305]);
  a(64,244,6,-23,-19,beat(.25,5.5),[57,238,62,230,70,229,73,235,76,244,68,245]);
  a(86,438,-7.5,31,5,beat(2.24,5.85),[77,428,77,416,84,413,91,416,108,415,116,421,104,437,92,435]);
  a(37,434,6,-24,5,beat(1.56,5.85),[21,424,25,416,35,414,42,419,45,430,39,435]);
  a(-22,396,6,-2,16,beat(.3,5.85),[-32,385,-31,377,-23,373,-19,382,-15,387,-13,396,-21,401]);
  a(-79,415,9,-13,-6,beat(.11,5.25),[-94,409,-93,403,-85,399,-78,403,-77,410,-80,417]);
  a(-15,201,-10,-12,15,beat(1,7.22),[-25,187,-18,186,-13,186,-10,191,-14,203,-22,203]);
  a(30,232,9,13,2,beat(2.3,7.22),[20,220,25,212,32,211,39,218,35,230,28,231]);
}
export function drawCrowd(c,v,t=v.t,childTime=t){
  c.save();
  c.lineCap='round';c.lineJoin='round';
  caravan(c,v,t);wharf(c,v,t);bridgeTraffic(c,v,t);barrow(c,v,t);
  // Assign the spoken cue to the child only. A pan must never reset a walker.
  for(const p of paths)passage(c,v,p.unit===apprentice?childTime:t,p);
  for(const {x,y,a,motion,cut} of pieces){
    if(!inView(v,cut.x-12,cut.y-12,cut.w+24,cut.h+24))continue;
    c.save();turn(c,x,y,a*motion(t));ink(c,v,cut);c.restore();
  }
  c.restore();
}

// Outside the walls, the litter bearers are at rest. A boot shifts, a
// sleeve is lifted from the pole, the other man answers. The bullock's
// forehead and the carter's elbow follow the same moment of tension.
{
  const a=hinge(4600);
  a(55,309,-7,-13,27,beat(600,8.32),[38,290,50,283,61,279,71,280,71,289,77,300,75,306,69,311,56,310]);
  a(71,326,14,-5,22,beat(600.8,8.32),[57,313,66,314,71,321,74,330,65,329,57,323]);
  a(-6,305,-10,-15,-16,beat(601.9,8.32),[-22,299,-19,291,-11,287,-4,290,-2,297,4,304,-3,308,-17,306]);
  a(132,323,7,-19,5,beat(602.3,8.32),[121,312,120,301,130,294,135,295,143,301,145,314,140,324]);
  a(102,407,-6,42,-7,beat(.4,6.1),[78,398,77,387,84,377,88,367,96,365,106,369,106,383,114,393,112,406,99,413]);
  a(80,400,11,23,12,beat(.14,6.1),[73,392,85,402,81,405,74,419,67,419]);
  a(51,405,10,-8,-29,beat(.1,6.1),[42,406,45,397,56,397,70,401,78,405,75,413,65,417,57,416,51,411]);
  a(163,442,-10,-34,-19,beat(2.8,6.1),[154,439,155,422,162,418,172,421,171,430,168,435,173,445]);
  const b=hinge(4400);
  b(5,236,4.3,27,3,sway(.1,2.14),[-12,225,-4,214,1,207,9,209,10,216,19,219,24,230,13,238]);
  b(28,213,-6,17,-1,sway(.42,2.14),[19,250,20,234,24,212,28,211,35,237,46,233,50,238,43,252,35,256]);
  b(50,176,-7.2,16,-4,beat(.7,5.06),[40,163,43,148,51,146,54,150,60,164,57,171,48,177]);
  b(52,323,6.5,-23,-11,beat(.9,6.81),[43,305,45,294,53,290,61,295,61,309,56,324]);
  b(54,341,12,26,1,beat(.2,6.81),[54,334,58,335,62,342,76,343,76,348,60,348]);
  b(103,319,-8,22,-14,beat(2.2,6.81),[95,303,96,297,102,293,110,296,111,302,116,315,103,320]);
  b(-102,525,5.5,-29,-20,sway(1,2.25),[-118,502,-104,486,-95,481,-85,489,-89,499,-76,503,-85,514,-101,527]);
  const d=hinge(4900);
  d(-6,261,-8,-16,-5,beat(.2,5.7),[-19,254,-16,246,-6,239,0,241,10,256,8,261,-4,264]);
  d(36,255,7,19,1,beat(.62,5.7),[22,248,27,241,38,233,45,234,44,243,40,255]);
}
// On the small bridge several men look into the water. Heads move, rail
// and stonework stay put. The baskets travel along the lane behind them.
{
  const a=hinge(3700);
  a(-35,621,9,-25,-21,beat(.6,6.16),[-48,612,-41,606,-33,606,-24,611,-24,619,-32,623]);
  a(-3,627,-8,-8,-18,beat(1,6.16),[-14,621,-12,616,-6,612,3,613,7,621,1,628]);
  a(35,621,8,0,-30,beat(2.1,6.16),[26,615,23,604,32,602,40,605,42,615,40,619,33,623]);
  a(90,622,8,-19,-10,beat(3,6.16),[73,616,79,607,91,604,101,612,95,621,86,624]);
  a(111,623,-8,3,-26,beat(3.7,6.16),[102,618,103,606,113,605,119,616,117,623]);
  a(-176,492,5,-24,7,sway(.4,2.71),[-186,478,-175,473,-159,479,-164,493,-170,495]);
  a(-72,499,8,-20,0,sway(1.22,2.71),[-84,492,-80,485,-72,482,-65,487,-69,499]);
  a(28,492,-7,0,-11,beat(.7,5.24),[11,482,12,474,20,471,28,476,28,485]);
  a(66,514,-7,19,3,beat(.2,5.24),[50,510,61,503,67,508,85,519,87,523,72,521,58,518]);
  a(131,464,-8,-15,-24,beat(1.2,7.52),[119,457,118,443,124,439,132,441,135,446,141,455,139,461]);
  a(161,471,7,-15,-21,beat(2.2,7.52),[149,463,151,451,158,449,166,451,168,457,173,460,168,471]);
  a(254,462,7.4,-12,-22,beat(3.83,7.52),[243,456,244,447,250,443,258,445,262,452,261,459]);
}
// The two groups at either side of the gate. A camel's neck is kept
// behind the gatepost or the packs of the animal preceding it.
{
  const a=hinge(3200);
  a(-27,487,-4.9,-6,39,beat(648.6,6.5,1.5,.41,1.9),[-49,478,-49,466,-40,464,-35,472,-32,466,-23,469,-18,478,-11,486,-17,494,-27,492]);
  a(5,513,-4.9,3,-25,beat(649.5,6.5,.92,.5,1.6),[-5,495,-3,485,4,480,13,481,18,487,15,494,8,495,10,504,7,514,-3,517]);
  a(-15,542,6,-6,-36,beat(650.6,6.5,.95,.55,1.63),[-25,538,-19,534,-13,534,-10,541,-5,547,-8,554,-15,550,-21,548]);
  a(43,542,6,5,-18,beat(650.25,6.5),[31,531,31,525,38,522,47,522,49,530,50,538,46,542]);
  a(65,532,-6,19,10,beat(651.3,6.5),[53,519,56,510,65,507,75,512,69,519,74,534]);
  a(73,454,8,-8,-28,beat(.8,5.3),[62,443,64,435,74,431,82,437,79,444,78,452,68,456]);
  a(100,444,-7,-9,-29,beat(2,5.3),[83,430,86,420,95,416,102,419,103,425,114,427,104,444]);
  a(147,490,8,2,-24,beat(3.2,5.3),[137,481,140,475,147,474,154,478,156,488,149,493]);
  const b=hinge(2600);
  b(-103,478,-8,-17,-30,beat(663.4,6.74),[-115,470,-113,462,-107,460,-95,460,-91,466,-96,476,-107,478]);
  b(-119,485,9,1,24,beat(664,6.74),[-127,465,-121,468,-118,478,-110,485,-114,488,-128,486]);
  b(-26,472,-9.6,15,-21,beat(662.7,6.74,1.5,.7,2.1),[-42,469,-43,462,-37,456,-33,449,-31,441,-24,442,-22,450,-16,452,-12,461,-8,478,-14,487,-24,481]);
  b(3,491,8,8,-37,beat(663.8,6.74,1.08,.6,1.6),[-14,477,-7,479,0,477,0,469,-6,468,-4,462,3,461,3,457,10,457,17,460,18,465,14,468,15,480,11,490,4,493,-7,491]);
  b(23,545,7.3,21,-11,beat(664.45,6.74),[7,538,16,525,25,519,30,520,31,527,38,540,34,545,21,549]);
  b(70,484,3.3,-14,-32,beat(664.8,6.74,1.36,.7,2.02),[56,476,60,466,65,459,74,462,76,472,84,479,88,486,76,491]);
  b(115,511,-5.9,-1,-43,beat(666.15,6.74,1.03,.51,1.8),[109,502,116,495,119,493,119,486,128,481,134,484,137,492,136,500,130,499,126,508,118,516,113,518]);
  b(65,583,-9,-21,3,beat(665,6.74),[60,579,57,568,64,565,69,566,74,576,71,583]);
  b(-7,334,9,12,4,beat(.5,5.8),[-13,321,-7,311,2,309,6,315,3,324,0,332]);
  b(2,338,-13,2,-11,beat(.9,5.8),[-3,332,8,331,17,334,19,339,8,341,-1,342]);
  b(30,337,-8,5,14,beat(2.3,5.8),[22,320,25,315,35,314,37,322,33,334]);
  b(-14,379,6.9,-12,-13,beat(3,5.8),[-27,370,-22,362,-17,361,-7,362,-4,370,-8,378]);
  b(65,379,-7,18,-13,beat(4,5.8),[59,375,60,362,67,358,71,360,73,367,83,368,78,378]);
}
// At the wine shop the delivery changes hands one beat before the sedan
// bearers move. The street audience reacts in pairs, not in unison.
{
  const a=hinge(1900);
  a(-7,409,6.2,4,12,beat(734,6.93),[-13,394,-9,378,2,376,12,380,11,388,7,397,0,409]);
  a(56,407,8,12,-10,beat(734.62,6.93),[45,392,52,381,60,379,68,380,70,391,64,400]);
  a(96,415,-8,4,-11,beat(735.5,6.93),[90,396,96,386,103,390,106,398,100,414]);
  a(-42,523,1.24,-13,-84,sway(1.4,2.8),[-77,480,-70,480,-65,471,-59,468,-47,465,-27,468,-18,476,-9,477,-13,483,-14,530,-39,526,-52,521,-57,521,-57,489,-68,485,-68,511,-70,511,-70,485,-76,483]);
  a(148,520,-1.42,-14,-85,sway(.78,2.8),[115,477,121,477,126,470,141,466,154,465,165,467,170,470,172,476,179,475,177,482,171,486,171,514,149,520,125,519,122,513,122,484,118,483]);
  a(12,516,-7,4,-30,sway(1.4,2.8),[-5,502,1,492,8,490,18,492,19,502,15,515,8,518]);
  a(35,539,5,1,-23,sway(2.02,2.8),[25,520,31,512,42,512,47,523,44,534,40,538]);
  a(-114,519,6,8,-25,sway(2.02,2.8),[-120,506,-116,494,-108,496,-103,507,-107,516]);
  a(89,538,-8,-4,-16,sway(.78,2.8),[78,528,88,519,97,520,100,526,96,534,88,538]);
  const clearLane=beat(739.4,6.27,.62,1.32,1);
  a(44,545,-11,18,-17,clearLane,[41,536,47,539,49,545,54,550,54,554,50,554,44,549,41,545]);
  a(80,546,9,-12,-33,beat(740.14,6.27),[73,532,78,531,86,533,94,544,90,552,80,550,74,543]);
  a(-86,540,-8,-28,-28,beat(741.03,6.27),[-92,535,-90,527,-83,525,-79,529,-78,536,-82,543]);
  const b=hinge(1600);
  b(-40,375,6,-13,-9,beat(754.84,7.84),[-51,361,-48,355,-41,354,-34,358,-35,366,-41,374]);
  b(72,341,8,6,-16,beat(755.22,7.84),[69,332,72,321,76,318,83,320,87,327,83,334,80,341]);
  b(68,350,13,-7,-24,beat(755.82,7.84,.61,.55,1.27),[50,346,57,346,63,344,70,341,70,349,63,352,56,352,50,349]);
  b(26,407,-10,17,4,beat(757.35,7.84,1.24,.9,1.79),[18,398,21,392,28,391,31,394,30,400,27,405,23,409]);
  b(109,392,-9,-20,-18,beat(759.6,7.84),[102,378,102,372,109,365,118,369,118,380,114,388,109,392]);
  b(119,380,13,-7,-12,beat(760.36,7.84),[115,376,127,377,134,380,138,385,136,388,128,383,116,382]);
  b(-80,377,8,1,-25,beat(754.6,7.84),[-90,370,-87,358,-79,355,-72,361,-74,375,-80,379]);
  b(-54,341,8,-6,-26,beat(755.4,7.84),[-66,327,-64,317,-55,316,-46,323,-47,337]);
  b(-32,336,8,-7,-16,beat(756,7.84),[-42,321,-37,311,-26,311,-21,326,-26,334]);
  b(-5,325,6.1,16,8,beat(756.65,7.84),[-15,319,-12,307,-5,303,6,306,5,317,1,322]);
  b(-21,372,-8,-13,15,beat(756.8,7.84),[-31,360,-24,351,-15,350,-10,358,-14,368,-23,374]);
  b(4,378,-8,22,-5,beat(757.2,7.84),[-4,363,0,356,8,355,13,364,8,377]);
  b(27,369,-7,-15,12,beat(757.6,7.84),[16,357,18,348,26,345,36,350,37,359,30,370]);
  b(56,393,-7,4,-12,beat(758.2,7.84),[41,378,49,370,57,369,66,380,61,387,54,394]);
  b(91,364,-8,-10,-21,beat(758.5,7.84),[83,355,86,346,95,347,100,352,97,361,89,365]);
  b(70,463,10,25,-13,beat(760.5,7.84),[59,454,62,440,66,436,78,440,80,449,76,457,69,463]);
  b(92,490,-21,24,-10,beat(761.5,7.84,.8,.44,1.03),[81,485,94,477,102,465,113,459,119,464,116,474,101,483,93,491]);
  b(-103,458,8,-5,-23,beat(760.3,5.4),[-115,451,-112,443,-102,438,-96,444,-93,451,-100,459]);
  b(-121,481,11,-5,17,beat(760.9,5.4),[-132,472,-115,475,-107,471,-104,476,-121,489,-129,486]);
  b(-167,359,7,4,-34,sway(.5,2.97),[-177,349,-177,323,-163,322,-153,330,-154,344,-164,360]);
  b(-169,379,-9,-17,11,beat(804.7,5.51,1,.36,1.33),[-172,375,-164,375,-164,388,-173,401,-181,403,-179,397]);
  b(-142,260,9,-4,19,beat(787.4,4.18),[-158,258,-157,247,-149,243,-146,236,-141,240,-138,238,-132,246,-132,253,-139,261]);
  b(-121,260,11,-4,21,beat(788.13,4.18),[-134,254,-129,241,-121,240,-111,246,-109,255,-116,260]);
  b(-23,141,11,-8,-19,beat(787.7,4.18),[-34,124,-27,117,-21,115,-17,119,-8,126,-11,132,-21,129]);
  b(-44,198,-10,-16,-10,beat(789.4,4.18),[-58,188,-55,180,-43,176,-39,182,-40,191,-44,198]);
  b(-165,181,-11,-12,-16,beat(788.5,5.08),[-178,174,-172,166,-164,164,-155,172,-160,180]);
}

// Draw, hoist, empty into the bucket, set down. The partner opposite
// starts lifting after a short delay. The wooden threshold stays still.
{
  const a=hinge(800);
  const up=beat(820.7,6.18,1.75,.72,1.88), empty=beat(822.25,6.18,.74,.36,1.42);
  a(87,347,-11,-22,-24,up,[64,342,71,332,74,321,85,319,90,326,92,338,95,343,92,350,77,347]);
  a(80,339,-14,-17,-31,empty,[55,335,59,326,68,321,73,321,76,325,79,335,80,344,66,340,58,338]);
  a(126,369,8,-13,-64,beat(821,6.18,1.3,1,1.8),[104,363,106,349,111,338,117,335,126,334,130,340,135,345,139,352,137,360,126,370,119,364]);
  a(118,370,-9,12,-64,beat(821.8,6.18,1.03,.9,1.64),[112,360,121,361,128,370,128,377,119,380,116,374]);
  a(-1,378,9,16,-15,beat(824.18,6.18),[-15,374,-13,364,-6,352,1,350,7,356,5,363,0,374]);
  a(53,493,-8,-23,-10,beat(826,6.18),[37,477,40,472,53,473,59,480,60,491,53,494]);
  a(10,500,6,-22,-14,beat(825.4,6.18),[0,488,9,482,15,482,16,488,16,498,10,501]);
  a(-121,460,-6.8,-24,-12,beat(840.3,6.29),[-147,448,-140,441,-126,432,-120,420,-114,419,-111,426,-92,421,-88,423,-104,432,-101,447,-104,457,-114,461,-120,449,-125,440]);
  a(-165,476,6.9,-8,-25,sway(.34,2.26),[-174,463,-178,454,-174,453,-170,455,-164,453,-157,455,-154,465,-157,477]);
  a(-258,476,6.3,-5,-26,sway(1.1,2.64),[-274,462,-274,452,-265,456,-255,456,-253,464,-250,474,-260,478]);
  a(-240,467,3.4,-5,-17,sway(1.78,2.64),[-247,467,-234,467,-225,488,-219,514,-239,517,-252,511,-251,490]);
  a(-247,370,-9,-23,-3,beat(837.84,6.28),[-261,358,-257,351,-253,345,-243,345,-240,350,-242,357,-235,366,-246,370]);
  a(-196,350,6,1,-15,beat(840.45,6.28),[-207,341,-207,336,-200,327,-192,326,-189,337,-193,348]);
  a(-156,341,-9,13,5,beat(840,6.28),[-165,329,-160,322,-151,320,-146,328,-152,339]);
  const b=hinge(1200);
  b(59,391,11,-14,-16,beat(3.17,6.24),[45,380,43,365,52,361,59,366,64,380]);
  b(10,396,-8,-12,-3,beat(.46,6.24),[2,388,3,376,12,374,16,384,16,393]);
  b(94,331,-8,13,3,beat(2.25,6.24),[85,325,89,308,96,305,103,310,102,317,100,329]);
  b(58,455,-7,-22,-8,beat(.15,6.24),[48,442,56,435,65,435,70,441,64,450,61,455]);
  b(85,460,8,17,-9,beat(.83,6.24),[77,447,81,438,91,436,96,446,91,455]);
  b(-99,517,6.7,-26,-15,sway(.32,2.45),[-117,510,-112,502,-100,498,-96,487,-86,485,-82,490,-81,499,-86,506,-95,515]);
  b(-122,500,5.9,6,-17,sway(.82,2.45),[-129,496,-121,497,-110,538,-108,551,-125,550,-129,532,-125,514]);
  b(-76,501,6.4,11,-28,sway(.92,2.45),[-90,549,-77,502,-73,501,-57,536,-51,540,-53,557,-68,565,-83,565,-93,560]);
  b(-77,636,-8,19,0,beat(.47,5.2),[-95,620,-91,605,-81,601,-74,605,-70,620,-71,632,-73,639]);
  b(-129,628,7,12,-26,beat(1.7,5.2),[-138,614,-138,604,-134,597,-126,595,-119,600,-119,614,-124,624]);
}

// Handcart trundling behind the foreground roofs. The slanted wheel follows
// an ellipse about its pin. The carrier's hands hold the two shafts at a
// constant distance from the axle while his feet step under him.
const cartBed=outline(1300,[39,236,49,234,56,229,65,224,71,222,77,223,84,225,87,223,90,225,89,230,107,231,110,233,106,234,102,234,99,241,106,242,109,244,103,246,96,252,93,254,86,260,81,266,69,269,61,268,56,270,44,270,43,262,38,251]);
const pusher={cx:1332,feet:307,h:72,body:outline(1300,[14,275,17,265,21,253,24,250,20,249,22,244,28,241,34,241,41,245,44,248,41,251,44,255,47,266,43,268,48,273,49,277,44,280,20,280,19,276])};
const awning=outline(4600,[0,452,144,460,150,447,155,430,163,424,165,418,174,419,176,426,171,434,178,439,184,459,357,462,357,441,363,438,368,445,449,447,454,438,461,441,461,451,478,482,563,483,570,600,0,600]);
function barrow(c,v,t){
  if(!inView(v,4660,350,439,134))return;
  const s=mod(t*23.5,536),x=4640+s;
  if(s>462)return;
  const grade=.0058*(x-4860),y=427+grade*(x-4860)/2;
  c.save();behind(c,awning);
  c.translate(x,y);c.scale(.76,.76);
  c.save();c.translate(0,-17);c.scale(.916,1);
  const elm='rgba(80,52,34,.49)';c.strokeStyle=elm;c.lineWidth=1.04;
  c.beginPath();c.arc(0,0,17,0,tau);c.stroke();
  c.beginPath();c.arc(0,0,14.9,0,tau);c.lineWidth=.7;c.stroke();
  c.rotate(s/(17*.916*.76));
  for(let j=0;j<10;j++){
    c.beginPath();c.moveTo(1,0);c.lineTo(15,0);c.stroke();c.rotate(tau/10);
  }
  c.restore();
  c.save();c.rotate(.38*grade);c.translate(-1370,-294);
  turn(c,1370,277,Math.sin(s*.195)*.013);ink(c,v,cartBed);
  c.restore();c.restore();
  c.save();behind(c,awning);
  porter(c,v,pusher,x-29,y+4-11*grade,s,1,grade,t,.76);
  c.restore();
}
