// Origins are breast centres, measured on the scan, not the ends of the
// long tail strokes. The landing twig sits a little below each centre.
// Times are in the same clock as the wheelwright and the subsequent pan.
const birds=[
  {x:5471.7,y:153.36,tx:5424.5,ty:118.9,size:.84,start:593.30,go:1.43,wait:4.85,back:1.39,period:21.7,wing:6.9},
  {x:5303.2,y:112.23,tx:5346.6,ty:70.1,size:1,start:594.75,go:1.55,wait:4.75,back:1.45,period:24.3,wing:6.2}
];
const pi=Math.PI;
function ease(a){return a<=0?0:a>=1?1:a*a*(3-2*a)}
function pulse(x,d){return x>0&&x<d?Math.sin(pi*x/d)**2:0}
function visible(v,x,y,w,h){return x<v.x+v.w&&x+w>v.x&&y<v.y+v.h&&y+h>v.y}
function stroke(c,colour,width){
  c.strokeStyle=colour;c.lineWidth=width;c.lineCap='round';c.stroke();
}

// Both the original image and the retouched silk are resolved at scan
// pitch. The mask falls off gently across a couple of threads. Nothing in
// the backing moves when a bird leaves its twig.
const pitch=38414/16384;
function surface(){
  const canvas=typeof OffscreenCanvas==='function'?new OffscreenCanvas(48,48):document.createElement('canvas');
  canvas.width=48;canvas.height=48;return canvas.getContext('2d');
}
let brush;
function fresh(){
  const c=brush??=surface();c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,48,48);
  return c;
}
function paper(ctx,v,b){
  const c=fresh(),d=24/pitch;
  const first=b.x<5400;
  c.save();
  c.setTransform(pitch,0,0,pitch,24-pitch*b.x,24-pitch*b.y);
  c.beginPath();
  if(first){
    c.moveTo(5296.76,113.31);c.lineTo(5299.2,112.88);
    c.bezierCurveTo(5300.35,111.04,5302.32,111.22,5303.26,110.02);
    c.bezierCurveTo(5306.35,108.47,5308.06,111.99,5305.3,113.51);
    c.lineTo(5304.75,114.21);c.lineTo(5299.53,114.69);c.lineTo(5296.78,114.09);
  }else{
    c.moveTo(5466.68,154.75);c.lineTo(5469.06,153.72);
    c.bezierCurveTo(5470.13,151.39,5472.36,151.14,5473.75,151.76);
    c.bezierCurveTo(5475.03,153.56,5473.01,154.98,5470.8,155.23);
    c.lineTo(5469.42,154.83);c.lineTo(5466.74,155.93);
  }
  c.closePath();c.fill();
  c.lineJoin='round';
  for(const [weight,a] of [[3,.15],[2.2,.24],[1.3,.51],[.72,.66]])stroke(c,'rgba(0,0,0,'+a+')',weight);
  c.globalCompositeOperation='source-in';
  // A single opaque sample is necessary here. An atlas may blend its base
  // and detail source in two operations, so they first go into their own tile.
  const donor=paper.donor??=surface();
  v.source(donor,first?5294.18:5465,first?115.62:153.9,d*2,d*2,0,0,48,48);
  c.drawImage(donor.canvas,b.x-d,b.y-d,2*d,2*d);
  c.globalCompositeOperation='source-atop';
  if(first){
    c.beginPath();c.moveTo(5299.05,111.5);c.lineTo(5299.44,114.4);
    c.moveTo(5301.35,110.5);c.lineTo(5299.53,115.43);
    stroke(c,'rgba(76,52,32,.31)',.63);
  }
  c.globalCompositeOperation='source-over';
  c.beginPath();
  if(first){
    c.moveTo(5299.2,115.2);c.quadraticCurveTo(5303,114.6,5304.5,113.91);
  }else{
    c.moveTo(5465.95,156.37);c.quadraticCurveTo(5469,155.26,5473.16,155.22);
  }
  stroke(c,'rgba(74,49,29,.46)',.35);c.restore();
  ctx.drawImage(c.canvas,b.x-d,b.y-d,d*2,d*2);
}
export function preparePerches(c,v){
  for(const b of birds)if(visible(v,b.x-8,b.y-5,15,11))paper(c,v,b);
}

// Wingtips trail the wrists on each downstroke and tuck in for recovery.
// The far wing is foreshortened. Both wings beat together at the shoulder.
function wing(c,side,phase,open,facing){
  if(open<=0)return;
  const shoulder=Math.sin(phase), primary=Math.sin(phase-.74);
  const reach=(side>0?1:.84)*open;
  const sweep=-Math.cos(phase);
  const spread=Math.sqrt(Math.max(0,1-.79*shoulder*shoulder));
  const wx=reach*(side*1.42*spread-.42*facing*sweep);
  const wy=reach*(3.06*shoulder-.26);
  const tipX=wx+reach*(side*1.29*spread-facing*(1.93+.91*sweep));
  const tipY=wy+reach*primary*2.56;
  const feather=reach*(.22+.65*spread);
  c.beginPath();c.moveTo(.53*facing,-.22);
  c.quadraticCurveTo(wx+facing*.81,wy,tipX,tipY);
  c.quadraticCurveTo(wx-facing*(1.4+feather),wy+.14,-1.16*facing,.27);
  c.closePath();
  c.fillStyle=side>0?'rgba(39,32,29,.79)':'rgba(49,39,34,.54)';c.fill();
  stroke(c,'rgba(30,23,23,.49)',.24);
  c.beginPath();c.moveTo(wx-.16*facing,wy*.82);
  c.lineTo(tipX-.27*facing,tipY*.92);
  stroke(c,'rgba(33,27,28,.44)',.18);
}

function bird(ctx,v,b,t){
  const {x,y,tx,ty,size,go,wait,back,period}=b;
  const dir=tx>x?1:-1, finish=wait+back;
  const s=((t-b.start+2)%period+period)%period-2;
  const returning=s>=wait, travel=returning?back:go;
  const u=Math.max(0,Math.min(1,(returning?s-wait:s)/travel));
  const progress=u*(.42+.58*u*(3-2*u));
  const f=returning?1-progress:progress;
  const rise=(returning?18:31)*(1-u)+(returning?17:16)*u;
  const spread=ease(u/.093)*ease((1-u)/.107);
  const phase=2*pi*u*travel*b.wing-.93;
  const push=pulse(s+.26,.26)+pulse(s-wait+.26,.26);
  const land=pulse(s-go,.29)+pulse(s-finish,.29);
  const nod=pulse(s-2.31,.57)+pulse(s-7.18,.68)+pulse(s-12.3,1.04)+pulse(s+.76,.47);
  const lift=-3*rise*u*(1-u)+spread*.26*Math.sin(phase-.83);
  const bodyY=lift+size*(.59*push+.39*land+.26*nod+.063*Math.sin(4.1*(t-b.start)));
  // On the branch the bird turns around its planted feet, with the breast
  // momentarily seen end-on. Neither the head nor tail snaps to a new side.
  const turnOut=dir<0?ease((s+1.57)/.47):ease((s-3.42)/.54);
  const turnBack=dir<0?ease((s-3.36)/.58):ease((s-finish-.73)/.6);
  const facing=Math.cos(pi*(turnOut-turnBack));
  const tilt=spread*((returning?.12:-.28)+.21*Math.sin(pi*(u-.48))-.4*ease((u-.79)/.21));
  const xx=x+(tx-x)*f, yy=y+(ty-y)*f;
  const c=fresh();c.save();c.translate(24,24);c.scale(size*pitch,size*pitch);
  if(spread<.91){
    const ankle=2.2-(bodyY-lift)/size;
    c.beginPath();
    for(const foot of [-.47,.39]){
      c.moveTo(foot*.71,.88);c.lineTo(foot-.25*facing,ankle*(1-.43*spread));
      c.lineTo(foot+.29*facing,ankle*(1-.43*spread));
    }
    stroke(c,'rgba(44,29,23,.67)',.28);
  }
  c.rotate(tilt*facing);
  wing(c,-1,phase,spread,facing);
  const tail=-facing*(5.68-.47*spread);
  const tip=1.38+nod*.67-spread*.8+.17*Math.sin(3.53*(t-b.start));
  c.beginPath();c.moveTo(-facing*.47,-.8);c.lineTo(tail,tip-.43-.45*spread);
  c.lineTo(tail+.66*facing,tip+.01);c.lineTo(tail+.29*facing,tip+.42+.45*spread);c.lineTo(-facing*.56,1.11);
  c.closePath();c.fillStyle='rgba(43,34,32,.61)';c.fill();

  // Preserve the ink grain of THIS original bird on both routes, including
  // its moments of rest on the other branch. Only the legs and articulated
  // feathers are separate brush marks.
  c.save();
  c.rotate(-.23*facing);
  c.beginPath();c.ellipse(-.18*facing,.18,1.78+.83*Math.abs(facing),1.44,0,0,2*pi);c.clip();
  if(facing<0)c.scale(-1,1);
  v.source(c,b.x-2.01*size,b.y-.91*size,4.34*size,1.91*size,-3,-1.5,6,3.25);
  c.fillStyle='rgba(31,28,26,.10)';c.fill();c.restore();
  const beakY=-.79+.85*nod;
  c.beginPath();c.ellipse(1.76*facing,beakY,1.23,1.09,0,0,2*pi);
  c.fillStyle='rgba(33,28,29,.78)';c.fill();
  c.beginPath();c.moveTo(2.49*facing,beakY-.19);c.lineTo(3.74*facing,beakY+.1+nod*.56);c.lineTo(2.57*facing,beakY+.37);c.fill();
  wing(c,1,phase,spread,facing);
  c.restore();
  const d=24/pitch;
  ctx.drawImage(c.canvas,xx-d,yy+bodyY-d,2*d,2*d);
}

export function drawPerches(c,v){
  for(const b of birds){
    if(visible(v,Math.min(b.tx,b.x)-11,b.ty-27,Math.abs(b.tx-b.x)+22,b.y-b.ty+38))bird(c,v,b,v.t);
  }
}
