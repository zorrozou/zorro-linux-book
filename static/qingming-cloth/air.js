// x, y, height, interval, duration, stagger, draft
const hearths=[
  [14743,237,68,79,42,10,.12],[14479,295,57,98,41,24,-.17],
  [12775,415,61,93,43,66,.09],[12396,169,53,84,40,32,-.06],
  [11930,300,31,49,31,19,.05],[11102,114,81,106,62,31,-.09],
  [8687,144,61,114,52,23,.09],[8453,592,72,93,48,3,.11],
  [7790,348,24,70,40,52,.06],[6580,442,79,105,57,30,.11],
  [6143,343,55,84,50,14,-.09],[5436,232,36,60,29,21,-.18],
  [4644,517,84,96,40,34,.06],[3969,393,39,79,39,2,.04],
  [2245,381,53,98,43,28,-.12],[1842,404,34,96,59,31,.04],
  [1410,122,41,78,40,30,-.11],[688,214,73,114,48,2,.08]
];
const {sin,cos,exp,abs,floor,max,min}=Math;
const smooth=u=>(u=min(1,max(0,u)),u*u*(3-2*u));
const hash=i=>{const n=sin(i*712.862+19.1)*46925.32;return n-floor(n)};
// One pressure front crosses a stand. Both pulses travel downwind. The
// direction changes through calm, so the two trains never oppose each other.
function gust(x,t) {
  const bearing=sin(.101*t+.66+.24*sin(.071*t));
  const direction=bearing<0?-1:1;
  const u=t-direction*x/510;
  const pulse=.5+.5*cos(.93*u+.37*sin(.49*u));
  const swell=.5+.5*cos(.43*u+1.2);
  return direction*smooth(abs(bearing)*1.65)*(.085+.64*pulse*pulse+.26*swell);
}

const visible=(v,x,y,m)=> x>v.x-m && x<v.x+v.w+m && y>v.y-m && y<v.y+v.h+m;

// A rising plume is a history of wind, not a flag pivoting about the roof.
// Density diffuses with age. Two strands roll apart and are lost in the wash.
const plume=document.createElement('canvas');
const pa=plume.getContext('2d');
const N=180;
plume.width=N;plume.height=N;
const pigment=pa.createImageData(N,N);
function smoke(ctx,v) {
  const {t}=v;
  for(const [x,y,height,period,duration,phase,tilt] of hearths) {
    if (!visible(v,x,y,height+4)) continue;
    const at=(t+phase)%period, rain=v.rain(x,y);
    if(at>duration+8) continue;
    const strength=(1-.68*rain)*min(1,height/36);
    const h=height*(1-rain*.23);
    const pixels=pigment.data;
    pixels.fill(0);
    const f=t*.92+x*2.17;
    let trail=0;
    for(let j=N-1;j>=0;j--) {
      const z=(N-j-.5)/N, age=z*7.2, born=at-age;
      trail+=v.wind(x,y,t-age)/N;
      if (born<0 || born>duration) continue;
      const fade=smooth(born/4)*smooth((duration-born)/7)*smooth(z*20)*smooth((1-z)*1.45);
      const bend=sin(f-z*8.7)*.054 + cos(f*1.74-z*16)*.023;
      const center=N*(.5+trail*.37+z*(tilt*.18+bend*.66));
      const radius=1.75+z*(10+2.3*sin(f-z*9))+z*z*11;
      const eddy=sin(z*13-f*1.22)*radius*.75;
      const density=60*strength*fade*(1-.52*z)*(.87+.13*sin(f*2.4-z*22));
      for(let k=max(0,floor(center-3*radius));k<min(N,center+3*radius);k++) {
        const u=(k-center)/radius;
        const s=u+eddy/radius+.23*sin(u*2.8+f-z*13);
        const a=exp(-u*u*1.05)*.70+exp(-s*s*4)*.48;
        const i=(j*N+k)*4;
        pixels[i]=211;pixels[i+1]=209;pixels[i+2]=184;
        pixels[i+3]=density*a*(.96+.04*sin(s*6+z*45-3*f));
      }
    }
    pa.putImageData(pigment,0,0);
    ctx.drawImage(plume,x-h/2,y-h,h,h);
  }
}

// [shower centre, radius, clear water rectangles]. Rain does not follow the
// camera, and fine rings only appear on open water inside these boundaries.
const valleys=[
  [14830,335,480,[]],[12740,334,420,[]],[11220,360,577,[[10890,500,560,164]]],
  [9840,364,493,[[9770,455,302,78]]],[8250,320,515,[[8197,322,152,61]]],
  [6760,264,590,[[6667,258,266,46]]],[5540,350,524,[]],[3360,390,510,[]],[1700,346,479,[]]
];
export function climate(v,scheduled) {
  let next=105, start=-1000, duration=0, site=valleys[0], n=0;
  let cloudSpeed=0;
  if(scheduled) {
    start=scheduled.from;
    duration=scheduled.to-start;
    next=Infinity;
    site=valleys.find(item=>item[0]===scheduled.x);
  } else if(v.t>0) next=v.t+105;
  const center=elapsed=>site[0]+(elapsed-duration*.5)*cloudSpeed;
  function shower(x,y,t) {
    const age=t-start;
    if (age<=0 || age>=duration) return 0;
    return smooth(age/8)*smooth((duration-age)/9)*
      smooth((1-Math.hypot(x-center(age),(y-site[1])*.68)/site[2])*1.78);
  }
  v.rain=(x,y)=>shower(x,y,v.t);
  v.wind=(x,y,t=v.t)=>min(1,max(-1,gust(x,t)*(1+shower(x,y,t)*.5)));
  return function update() {
    while(v.t>=next) {
      const target=v.x+v.w*(.38+.24*hash(n+1));
      site=valleys.reduce((a,b)=>abs(a[0]-target)<abs(b[0]-target)?a:b);
      start=next;
      duration=26+hash(++n)*18;
      next=start+duration+90+hash(n*2.2)*150;
      cloudSpeed=0;
      // Slow advection aloft follows the prevailing wind through this shower.
      for(let j=0;j<12;j++) cloudSpeed+=gust(site[0],start+duration*(j+.5)/12)*.35;
    }
    const elapsed=v.t-start;
    v.showerIn=next-v.t;
    v.firstShower=n===0;
    v.afterRain=elapsed-duration;
    v.wet=smooth(elapsed/8)*smooth((duration-elapsed)/9);
    v.cloudX=center(max(0,min(elapsed,duration)));
    v.valley=site;
  };
}

function rain(ctx,v) {
  if(v.wet<=0) return;
  const [cx,cy,r,water]=v.valley, t=v.t;
  if(!visible(v,cx,cy,r+100)) return;
  ctx.save();
  ctx.translate(v.cloudX,cy);ctx.scale(1,1.45);
  const wash=ctx.createRadialGradient(0,0,0,0,0,r);
  wash.addColorStop(0,'rgba(92,89,81,.24)');
  wash.addColorStop(.57,'rgba(95,92,86,.13)');
  wash.addColorStop(1,'rgba(96,92,81,0)');
  ctx.globalAlpha=v.wet;
  ctx.fillStyle=wash;ctx.fillRect(-r,-r,r*2,r*2);
  ctx.restore();
  ctx.save();
  ctx.strokeStyle='#d8dbcd';
  // Integrate horizontal velocity along each fall. Use the same samples
  // for the tangent of the brush stroke. The stroke and drop now coincide.
  const step=.125, drift=new Float32Array(50), travel=new Float32Array(50);
  for(let i=0;i<drift.length;i++) {
    drift[i]=.125*v.wind(cx,cy,t-i*step);
    if(i) travel[i]=travel[i-1]+.5*step*(drift[i]+drift[i-1]);
  }
  ctx.lineCap='round';
  for(let i=0;i<1740;i++) {
    const a=hash(i+44), span=3.8+a*7.2;
    const speed=135+110*a;
    const y=(hash(i+113)*805+t*speed)%805-27;
    const age=(y+27)/speed, j=floor(age/step), dt=age-j*step;
    const flow=travel[j]+dt*(drift[j]+.5*dt/step*(drift[j+1]-drift[j]));
    const x=cx+(r+95)*(hash(i*5.3)-.5)*2+speed*flow;
    if(!visible(v,x,y,20)) continue;
    const alpha=v.rain(x,y)*smooth((y-105)/180);
    if(alpha<.03) continue;
    const slant=span*drift[0];
    const softness=1/(1+max(0,v.zoom-2)*.12);
    ctx.globalAlpha=alpha*(.07+.15*a)*softness;
    ctx.lineWidth=.16+a*.19;
    ctx.beginPath();ctx.moveTo(x+slant*.25,y+span*.25);ctx.lineTo(x+slant,y+span);ctx.stroke();
    ctx.globalAlpha*=.34;
    ctx.lineWidth*=1.74;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+slant,y+span);ctx.stroke();
  }
  ctx.lineWidth=.35;
  for (const [lx,ly,w,h] of water) {
    for(let i=0;i<w*h*.0024;i++) {
      const cycle=t*1.35+hash(i), seed=i*3+floor(cycle)*193;
      const age=cycle%1, x=lx+w*hash(seed), y=ly+h*hash(seed+1);
      if(!visible(v,x,y,5)) continue;
      ctx.globalAlpha=.32*v.rain(x,y)*(1-age);
      ctx.beginPath();ctx.ellipse(x,y,.3+age*3.7,.1+age,0,0,6.284);ctx.stroke();
    }
  }
  ctx.restore();
}
export {smoke,rain};
