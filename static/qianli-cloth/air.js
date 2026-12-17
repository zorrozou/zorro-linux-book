// Village roofs, not the pavilions on the bridge or on the promontories.
// [hearth x, roofline y, height, interval, burn, phase, lean]
const hearths = [
  [15247,470,46,78,44,12,-.10], [15320,456,38,78,28,53,.11],
  [14584,481,34,113,34,62,.15],
  [13201,472,40,84,40,14,.04], [13256,479,31,84,28,51,-.1],
  [11560,495,46,74,47,9,.11], [12214,500,29,87,29,66,.04],
  [9119,419,30,94,42,67,-.08], [9021,432,27,94,35,17,.05],
  [8749,330,21,138,25,85,.03], [6201,529,38,98,32,29,-.09],
  [3899,460,43,87,49,17,.12], [4028,428,26,87,25,55,.08],
  [3012,490,43,83,41,40,-.06], [3106,470,49,83,48,4,.10],
  [3161,470,34,83,25,59,-.05], [1382,480,26,96,29,38,.07]
];
const {sin,cos,exp,abs,floor,max,min}=Math;
const smooth=u=>(u=min(1,max(0,u)),u*u*(3-2*u));
const hash=i=>{const n=sin(i*712.862+19.1)*46925.32;return n-floor(n)};
const gust=(x,y,t)=>.56*sin(.116*t-x*.0021+.3)+.26*sin(t*.72-x*.009+y*.005)
    +.13*sin(t*1.39-x*.024+y*.008)+.075*sin(t*2.81+x*.045);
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
    for(let j=0;j<N;j++) {
      const z=(N-j-.5)/N, age=z*7.2, born=at-age;
      if (born<0 || born>duration) continue;
      const fade=smooth(born/4)*smooth((duration-born)/7)*smooth(z*20)*smooth((1-z)*1.45);
      const wind=(gust(x,y,t-age*.48)+gust(x,y,t-age)*.4)*.52*(1+.5*rain);
      const bend=sin(f-z*8.7)*.054 + cos(f*1.74-z*16)*.023;
      const center=N*(.5+z*(tilt*.4+wind*.77+bend));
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
  [15071,455,473,[]], [13770,422,552,[[13519,438,419,115],[13623,572,395,36]]],
  [11827,461,548,[[11660,588,361,49],[11987,629,237,21]]],
  [8956,462,585,[[8718,542,510,101]]], [7806,412,436,[[7590,328,421,51]]],
  [6412,411,496,[]],[5484,456,383,[]],
  [3854,449,522,[[3774,555,431,61]]], [3065,435,393,[[2721,551,288,53]]],
  [1746,421,427,[[1501,382,343,108]]],
];
export function climate(v) {
  let next=105, start=-1000, duration=0, site=valleys[0], n=0;
  v.rain=(x,y)=>v.wet*smooth((1-Math.hypot(x-v.cloudX,(y-site[1])*.68)/site[2])*1.78);
  v.wind=(x,y)=>min(1,max(-1,gust(x,y,v.t)*(1+v.rain(x,y)*.7)));
  return function update() {
    if(v.t>=next) {
      const target=v.x+v.w*(.38+.24*hash(n+1));
      site=valleys.reduce((a,b)=>abs(a[0]-target)<abs(b[0]-target)?a:b);
      start=next;
      duration=26+hash(++n)*18;
      next=start+duration+90+hash(n*2.2)*150;
    }
    const elapsed=v.t-start;
    v.wet=smooth(elapsed/8)*smooth((duration-elapsed)/9);
    v.cloudX=site[0]+min(48,max(-48,(elapsed-duration*.5)*2.3));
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
  wash.addColorStop(0,'rgba(86,110,121,.32)');
  wash.addColorStop(.57,'rgba(100,120,126,.19)');
  wash.addColorStop(1,'rgba(96,110,125,0)');
  ctx.globalAlpha=v.wet;
  ctx.fillStyle=wash;ctx.fillRect(-r,-r,r*2,r*2);
  ctx.restore();
  ctx.save();
  ctx.strokeStyle='#d8dbcd';
  const drift=v.wind(cx,cy)*.14;
  ctx.lineCap='round';
  for(let i=0;i<1390;i++) {
    const a=hash(i+44), span=3.8+a*7.2;
    const y=(hash(i+113)*790+t*(135+110*a))%790-27;
    const x=cx+r*(hash(i*5.3)-.5)*2+(y-cy)*.05*gust(cx,cy,t-y/(135+110*a));
    if(!visible(v,x,y,20)) continue;
    const alpha=v.rain(x,y)*smooth((y-105)/180);
    if(alpha<.03) continue;
    const slant=span*(drift+.027*sin(i));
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
