import {layout} from './cast.js';
const {list,width,height}=layout();
const clamp=n=>Math.max(0,Math.min(1,n));
function ease(n){n=clamp(n);return n*n*(3-2*n)}
function windowed(s,up,pause,down){
  return ease(s/up)-ease((s-up-pause)/down);
}
let silk,ink;
export async function loadJoints(){
  if(silk)return;
  async function load(name){
    const img=new Image();
    img.src='./assets/joint-'+name+'.webp';
    await img.decode();
    if(img.naturalWidth!==width||img.naturalHeight!==height)throw Error('Atlas size mismatch');
    return img;
  }
  // A failed plate must never leave a blank face. Both or neither.
  try{[silk,ink]=await Promise.all([load('silk'),load('ink')])}
  catch{console.warn('Small gestures unavailable. Keeping the uncut scan.')}
}
const periods=[
  // x boundary, first cue, length. Neighbours answer on a shared clock.
  [12800,105,10.1],[11600,175,9.1],[10250,243,10.8],[9000,281,9.6],
  [8200,387.8,9.37],[7910,432,8.9],[7340,488,8.8],[6500,516,11.8],
  [5300,575,9.7],[4096,598.8,10.6],[3420,617,9.1],[2560,660,10.35],
  [2040,729,9.6],[1700,741.7,8.63],[1450,754,9.62],[1180,785,9.14],
  [780,820,10.23],[-1,834,9.1]
];
const beats=new Map();
for(const part of list){
  const row=part.row;
  if(!beats.has(row)){
    const [x,y,r,,,act,d,delay,joint]=row;
    let [,start,cycle]=periods.find(([lo])=>x>=lo);
    if(x>=7900&&x<=8430&&y<280&&/看|栏|望|伞/.test(row[3])){start=387.8;cycle=9.37}
    if(x>=13100&&x<=13280&&y<258){start=0;cycle=2.14}
    const tempo=.86+((x*19+y*53)%23)/82;
    beats.set(row,{x,y,r,act,d,delay,joint,start,cycle,tempo,t:null});
  }
  part.beat=beats.get(row);
}

// A pose is defined in units of head radius at the neck. Hands keep their
// own absolute reach measured on the scan. They take up slack after the
// eyes lead, and stay out slightly longer on the return.
function pose(o,t){
  const {act,d,r,cycle,tempo:b}=o;
  const time=t-o.start-o.delay,s=time-cycle*Math.floor(time/cycle);
  const p=s/b;
  const lead=windowed(p,.79,.8,1.04);
  const reply=windowed(p-1.26,.62,.5,.89);
  const recover=windowed(p-3.85,1.07,.47,1.12);
  const active=windowed(s,.76,cycle*.53,1.26);
  const step=Math.sin(2*Math.PI*time/(1.49*b))*active;
  const take=windowed(p,.49,.17,.71),next=windowed(p-1.23,.45,.09,.49);
  let dx=0,dy=0,theta=0,hand=windowed(p-.21,.81,.83,.97);
  switch(act){
    case 'watch':
      dx=.16*lead-.075*recover;dy=-.066*lead+.06*reply;theta=-.105*lead+.11*reply;break;
    case 'talk':
      dx=.105*lead;dy=.119*take+.068*next-.04*reply;theta=.124*take-.072*reply+.092*next;break;
    case 'bow':
      dx=.18*lead;dy=.18*lead;theta=.135*lead-.047*recover;break;
    case 'reach':
      dx=.13*lead+.047*reply;dy=-.075*take+.086*reply;theta=-.088*take+.123*reply;break;
    case 'work':
      dx=.168*lead+.083*recover;dy=.219*lead+.137*recover;theta=.135*lead+.075*recover;
      hand=windowed(p-.22,.77,.22,.86)+.68*windowed(p-1.75,.63,0,.76)+.5*recover;break;
    case 'sit':
      dx=.113*lead-.062*recover;dy=.078*reply;theta=-.071*lead+.12*reply;break;
    case 'child':
      dx=.164*take+.176*reply;dy=-.178*lead-.058*next;theta=-.185*lead+.083*next;break;
    case 'step':
      dx=.116*lead-.04*recover+.045*step;dy=.105*step-.061*lead;theta=.055*step-.06*reply;
      hand=.78*step+.35*reply;break;
    case 'carry':
      dx=.13*lead;dy=.128*lead+.099*step;theta=.048*step+.077*lead;
      hand=.67*step+.44*lead;break;
    case 'ride':
      dx=.103*lead-.044*step;dy=.11*step;theta=.078*lead-.052*step;hand=.42*step+.55*lead;break;
    case 'animal':
      dx=.18*lead-.082*recover;dy=.14*reply-.105*lead;theta=-.117*lead+.1*reply;
      hand=.85*windowed(p-.36,.41,.09,.49)-.38*next;break;
    case 'graze':
      dx=.094*lead;dy=.238*lead+.117*recover;theta=.187*lead+.087*recover;
      hand=lead-.26*next;break;
    case 'ear':
      dx=.081*lead;dy=-.084*take;theta=-.13*take+.078*next;
      hand=take-.65*next;break;
    case 'bird': case 'wing':
      dx=.13*lead;dy=.13*take;theta=.22*take-.11*next;hand=active*Math.sin(14*time);break;
    case 'nod':dy=.101*take+.066*next;theta=.099*take+.055*next;break;
    default:throw Error('Missing gesture '+act);
  }
  o.dx=r*d*dx;o.dy=r*dy;o.theta=theta*d;
  o.hand=hand;o.t=t;
}

function visible(p,b){
  return p.left+p.width+5>b.x && p.left-5<b.x+b.w && p.top+p.height+5>b.y && p.top-5<b.y+b.h;
}
function plate(c,p,image){
  c.drawImage(image,p.u,p.v,p.w,p.h,p.left,p.top,p.width,p.height);
}
export function prepareJoints(c,b){
  if(!silk)return;
  for(const p of list)if(visible(p,b))plate(c,p,silk);
}
export function drawJoints(c,v){
  if(!ink)return;
  for(const p of list){
    if(!visible(p,v))continue;
    const o=p.beat;
    if(o.t!==v.t)pose(o,v.t);
    const x=p.cx,y=p.cy;
    c.save();
    if(p.hand){
      const [, ,sx,sy]=o.joint;
      // A rotation about the forearm supplies the tangential part of the
      // measured stroke. Only the residual is borne by the shoulder.
      const ax=(x-o.x)*.46,ay=(y-o.y-o.r*1.6)*.49;
      const turn=Math.max(-.26,Math.min(.26,(ax*sy-ay*sx)/(ax*ax+ay*ay+2)))*o.hand;
      c.translate(x+sx*o.hand,y+sy*o.hand);
      c.rotate(turn);
    }else{
      c.translate(x+o.dx,y+o.dy);
      c.rotate(o.theta);
    }
    c.translate(-x,-y);
    plate(c,p,ink);
    c.restore();
  }
}

// Begin the study near the actual event so the subject can be found, even
// when the ship or the body has travelled beyond the registration point.
export function startTime(row){
  const beat=beats.get(row);
  if(beat)return beat.start+beat.delay-.28;
  const [x,y]=row;
  if(x===1973&&y===423)return 741;
  if(x===5304||x===5472)return 592.8;
  if(x>=15470)return 23;
  if(x>=10340&&x<=10485&&y<205)return 250;
  if(x>=9590&&x<9710&&y>=637)return 347;
  if(x>=8280&&x<=8770&&y>127&&y<379)return 406;
  if(x>=6660&&x<6799&&y>=93&&y<226)return 534;
  if(x>=3505&&x<=3570&&y>=540)return 1;
  const [,at]=periods.find(([lo])=>x>=lo);
  return at;
}
