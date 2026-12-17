// Measurements in the 16,384 × 656 scroll. The larger scan resolves, for
// example, the two different tunics on the sand spit and the yoke at the pass.
const PI = Math.PI, TAU = PI * 2;
const mix = (a, b, u) => a + (b - a) * u;
const ease = x => (x = Math.max(0, Math.min(1, x)), x * x * (3 - 2 * x));
const visible = (v, x, y, r) => x + r > v.x && y + r > v.y &&
  x - r < v.x + v.w && y - r < v.y + v.h;

// Re-expose nearby stretches of the same brushstroke behind moving figures.
// Each oval follows the old figure, with a second, translucent rim at its edge.
// [centre x, centre y, horizontal/vertical radii, displacement to clean silk]
const repairs = [
  [11552.4,515,1.8,3.7,-3.7,0], [11623.5,551.5,2,3.6,-7,-.4],
  [11638.6,552.5,1.45,3.1,-6.5,-.8], [11852,534.8,1.5,2.4,4.9,1.2],
  [10456.6,493.3,1.6,3.2,4.1,0], [6479.8,557,1.55,3.15,12.7,-7.4],
  [3970,482.2,2,3.25,-4.1,.4], [3718.2,531.2,3,3.9,6.1,0],
  [3730,531.9,2.1,3.45,5.7,0], [2457.8,603.1,1.8,3.3,3.1,.7],
  [1429.5,578.7,1.7,3.25,-2,-6.5], [1436,579.7,2.1,3.3,11.5,.4],
  [1441.8,580.1,2.3,3.2,-.4,-7], [1453.7,581.5,1.7,3.15,-1.2,-6.2],
  [1457.8,582.1,3.2,3.2,-.4,-6.6]
];

function uncover(ctx, v) {
  for (const [x,y,w,h,dx,dy] of repairs) {
    if (!visible(v,x,y,5)) continue;
    for (const r of [1.1,.5,-.2]) {
      ctx.save();
      if (r>0) ctx.globalAlpha *= r>.6 ? .22 : .48;
      ctx.beginPath();
      ctx.ellipse(x,y,w+r,h+r,0,0,TAU);
      ctx.clip();
      v.source(ctx,x-w+dx-1,y-h+dy-1,2*w+2,2*h+2,x-w-1,y-h-1,2*w+2,2*h+2);
      ctx.restore();
    }
  }
}

// Walking distance, rather than elapsed time, drives heel contacts. A third
// value on a waypoint gives a resting time (at a house, grove or pavilion).
function road(points, foreground = []) {
  let length = 0;
  const nodes = points.map(([x,y,stop], i) => {
    if (i) length += Math.hypot(x-points[i-1][0], y-points[i-1][1]);
    return {x,y,stop,s:length};
  });
  return {nodes,foreground};
}

function onRoad(path, s) {
  let i = 1;
  while (i < path.nodes.length-1 && s > path.nodes[i].s) i++;
  const a = path.nodes[i-1], b = path.nodes[i], u = (s-a.s)/(b.s-a.s);
  return {x:mix(a.x,b.x,u), y:mix(a.y,b.y,u), slope:(b.y-a.y)/(b.x-a.x)};
}

// Near trunks, columns, trailing willow and the enclosed middle bay of the
// long bridge stay in front. Coordinates are intervals along the local road.
const crossing = road([
  [11550,510,16],[11553,518],[11566,522],[11586,533],[11604,544],
  [11621,551],[11636,553],[11668,554],[11685,553.5],[11708,549],
  [11754,538.5],[11774,531.6],[11785,531.4,8],[11836,532],
  [11848,533.5],[11884,542],[11915,546.5],[11947,550.9],[11980,554.5],
  [12013,555],[12034,554,23]
], [
  [11599,11601],[11603.5,11606],[11635.7,11636.6],[11641.8,11642.7],
  [11648.8,11650.8],[11654,11655.5],[11665,11666.2],[11669,11671],
  [11676.8,11677.8],[11696,11700.5],[11775,11776.5],[11787,11788.4],
  [11799.4,11822.6],[11829.7,11830.6],[11839.7,11840.6],
  [11985.5,11988],[11993,11995.1],[11998,12000.1],[12022,12024]
]);
const inlet = road([
  [15112,572,26],[15124,570],[15137,571],[15154,575],[15164,575.6],
  [15183,570.5],[15190,570],[15216,578],[15232,576],[15243,579],
  [15257,579],[15272,576,16]
], [[15113,15114.8],[15118.5,15120]]);
const covered = road([
  [14468,567,17],[14483,565],[14505,566],[14521,570],[14536,565],
  [14550,560],[14567,559],[14578,549,22]
], [[14468,14469],[14496.5,14498],[14502,14503.6],[14506,14507.8],
  [14513.8,14516],[14521.8,14524],[14529,14532.2],[14538.3,14539.7],[14567,14569]]);
const courtyard = road([[10454,497,15],[10458,494],[10465,490],[10469,486,25]]);
const cataract = road([
  [6455,560,14],[6471,560.5],[6483,557],[6501,546],
  [6512,542.5],[6525,540.4],[6548,539.5],[6554,537,19]
], [[6459,6460.5],[6463,6465],[6468,6469.5],[6473.5,6475.3]]);
const terrace = road([[3953,485,23],[3962,485],[3973,484],[3983,481,17]],
  [[3956.5,3957.5],[3978,3979]]);
const shore = road([
  [3657,525,22],[3666,527],[3685,532],[3700,533.5],[3745,534.5],
  [3770,535],[3793,535.5,18]
], [[3660.6,3663]]);
const grove = road([
  [2366,603,17],[2389,600],[2404,599],[2433,603],[2454,604],
  [2465,606],[2472,613.5],[2493,612],[2518,611.7,25]
], [[2380,2382],[2406,2407.4],[2429.4,2430.6],[2448,2450.6],
  [2452,2454.3],[2470,2471.6],[2476,2478],[2510,2512]]);
const pass = road([
  [1406,566,20],[1415,576],[1435,582],[1463,585],[1472,590],
  [1486,596],[1497,601],[1509,601,29]
], [[1409,1412],[1478,1486]]);

const walkers = [];
function traveller(path, height, speed, phase, coat, load = '', gap = 0, span = 0) {
  // Companions keep their spacing on the path even while stopped.
  const stops = path.nodes.filter(p => p.stop).map((p,i) => ({
    ...p, s:p.s + gap - (i ? span : 0), terminal:p === path.nodes[0] || p === path.nodes.at(-1)
  }));
  // The two directions use the same surveyed road, including every bend.
  const stages = [];
  let period = 0;
  for (const list of [stops,stops.slice().reverse()]) {
    for (let i=1;i<list.length;i++) {
      const a=list[i-1], b=list[i];
      const walk = Math.abs(a.s-b.s)/speed + .65;
      stages.push({a,b,start:period,walk});
      period += walk+b.stop;
    }
  }
  walkers.push({path,height,coat,load,stages,period,phase,gap,delay:0});
}

const flax='#e1cd9d', jade='#9eaf9b', mauve='#a38785', blue='#92a0a0', ivory='#e1dcc2';
traveller(inlet,5.9,3.65,16,flax,'staff');
traveller(covered,5.2,3.1,22,jade);
traveller(crossing,5.9,3.85,47,ivory,'staff');
traveller(crossing,5.5,3.55,12,blue);
traveller(crossing,5.3,3.4,190,flax,'yoke');
traveller(courtyard,4.7,2.4,8,ivory);
traveller(cataract,5.7,3.3,12,blue,'staff');
traveller(terrace,4.9,2.7,5,ivory);
traveller(shore,5.8,3.3,19,jade,'staff',0,11);
traveller(shore,4.7,3.3,19,mauve,'',11,11);
traveller(grove,5.7,3.7,26,blue);
traveller(pass,5.3,3.25,8,ivory,'',0,30);
traveller(pass,5.6,3.25,8,blue,'',7,30);
traveller(pass,5.1,3.25,8,flax,'staff',13,30);
traveller(pass,5.4,3.25,8,ivory,'',23,30);
traveller(pass,5.2,3.25,8,mauve,'yoke',30,30);

function line(ctx, colour, width, x,y, ...xy) {
  ctx.strokeStyle=colour;
  ctx.lineWidth=width;
  ctx.beginPath();
  ctx.moveTo(x,y);
  for (let i=0;i<xy.length;i+=2) ctx.lineTo(xy[i],xy[i+1]);
  ctx.stroke();
}
function dot(ctx, colour, x,y, rx,ry, angle=0) {
  ctx.fillStyle=colour;
  ctx.beginPath();
  ctx.ellipse(x,y,rx,ry,angle,0,TAU);
  ctx.fill();
}

// Stance travels back at exactly the speed of the torso. Only the lifted foot
// moves ahead. Coordinates below are tenths of the figure's painted height.
function step(ctx, phase, amount, slope, near) {
  const u = phase%1;
  const lift = u < .54 ? 0 : Math.sin((u-.54)/.46*PI);
  const x = mix(near ? .57 : -.57, 7*(.27-u+ease((u-.54)/.46)), amount);
  const y = x*slope-.27-lift*.82*amount;
  const k = x*.4+.19+lift*.75;
  line(ctx,'#4e4334',.98, 0,-4.1,k,-2.3,x,y);
  line(ctx,near?'#d6cdad':'#b4a480',.65, 0,-4.1,k,-2.3,x,y);
  line(ctx,'#352e25',.4,x-.1,y+.08,x+.45,y+.08);
}

// Render a tiny ink study before magnification. This keeps new strokes close
// to the optical resolution of the nearby pen lines, even on Retina displays.
const study=document.createElement('canvas');
study.width=study.height=56;
const brush=study.getContext('2d');
brush.lineCap=brush.lineJoin='round';
function figure(stage, person, p, dir, dist, moving, v) {
  if (!visible(v,p.x,p.y,10)) return;
  const {height,coat,path,load}=person, ink='#372e24';
  const gait=(dist+person.gap)/(.7*height), swing=Math.sin(TAU*gait)*moving;
  const rise=.16*Math.cos(2*TAU*gait)*moving;
  const slope = p.slope*dir;
  const lean = (slope < 0 ? .28 : .09)*moving;
  const breeze=v.wind(p.x,p.y)*dir;
  stage.save();
  if (path.foreground.length) {
    stage.beginPath();
    stage.rect(p.x-12,p.y-14,24,27);
    for (const [a,b] of path.foreground) {
      if (a < p.x+6 && b > p.x-6) stage.rect(a,p.y-12,b-a,20);
    }
    stage.clip('evenodd');
  }
  stage.translate(p.x,p.y);
  stage.scale(dir*height/10,height/10);
  stage.globalAlpha *= .81;
  const ctx=brush;
  ctx.resetTransform();
  ctx.clearRect(0,0,56,56);
  ctx.setTransform(3.6,0,0,3.6,28,44);
  dot(ctx,'rgba(53,39,24,.28)',0,0,2.3,.33,Math.atan(slope));
  step(ctx,gait+.5,moving,slope,false);
  step(ctx,gait,moving,slope,true);
  ctx.translate(lean,rise);
  const turn= .13*Math.sin(v.t*1.37+person.phase);
  const hem= .25*breeze-.11*swing-lean;
  // Long robe with a loose hem, an inner collar, sash and sleeve.
  ctx.beginPath();
  ctx.moveTo(-.08,-8.28);
  ctx.quadraticCurveTo(-1.35,-8.2,-1.18,-5.5);
  ctx.lineTo(-1.72+hem,-2.37);
  ctx.quadraticCurveTo(-.35,-1.78,1.44+hem,-2.65);
  ctx.lineTo(.9,-5.4);
  ctx.quadraticCurveTo(1.21,-7.9,-.08,-8.28);
  ctx.fillStyle=coat; ctx.fill();
  ctx.strokeStyle='#493a2b'; ctx.lineWidth=.31; ctx.stroke();
  line(ctx,'#7c6a4f',.43,-1,-5.54,.92,-5.78);
  line(ctx,'#dfd2ac',.34,-.6,-7.86,.72,-6.9);
  line(ctx,'rgba(73,56,36,.46)',.22,-.65,-5.2,-.78+hem,-2.58);
  dot(ctx,'#bd9565',turn+.27,-8.59,.69,.79);
  dot(ctx,ink,turn-.01,-9.15,.86,.63,-.13);
  dot(ctx,ink,turn-.27,-9.74,.38,.41);
  if (load==='yoke') {
    const pitch=.24*swing+.13*breeze;
    line(ctx,ink,.34,-5,-7.18+pitch,-.85,-7.59,4.66,-7.29-pitch);
    for (const side of [-1,1]) {
      const x=side*4.45-.17, q=x+.24*swing, y=-7.25-side*pitch;
      line(ctx,'#645137',.2,q-.77,y+3.6,x,y,q+.74,y+3.6);
      dot(ctx,'#6a4b30',q,y+4.02,1,.81);
      line(ctx,'#af8750',.47,q-.9,y+3.69,q+.83,y+3.62);
    }
  }
  const hand=load==='yoke'?1.75:load==='staff'?2.12+.54*swing:.63-1.28*swing;
  const wrist=load==='yoke'?-7.36:load==='staff'?-5.72:-4.59+.23*swing;
  if (load==='staff') {
    const tip=2.02+1.15*swing;
    line(ctx,ink,.29,hand+.04,wrist-1,tip,slope*tip-rise-.2);
  }
  line(ctx,'#554539',1.19,-.62,-7.22,-.18,-5.8,hand,wrist);
  line(ctx,coat,.84,-.62,-7.22,-.18,-5.8,hand,wrist);
  dot(ctx,'#d0a575',hand+.18,wrist,.34,.31);
  stage.drawImage(study,-14/1.8,-22/1.8,28/1.8,28/1.8);
  stage.restore();
}

function walk(ctx, person, v, dt) {
  const {stages,period,phase,path}=person;
  const time=(v.t+person.delay+phase)%period;
  let i=stages.length-1;
  while (time<stages[i].start) i--;
  const {a,b,start,walk}=stages[i], t=time-start;
  // Ramp into and out of a steady cadence without sliding through a stop.
  const end=walk-t, r=.65;
  const advance=t<r?t*t/(2*r):end<0?walk-r:end<r?walk-r-end*end/(2*r):t-r/2;
  const d=(b.s-a.s)*advance/(walk-r);
  const p=onRoad(path,a.s+d);
  const weather=person.gap ? onRoad(path,a.s+d-person.gap) : p;
  const wet=v.rain(weather.x,weather.y);
  const waiting=t>walk+.5 && t<walk+b.stop*.85;
  person.delay+=dt*(waiting && wet>.16 ? -1 : .28*wet);
  const dir=Math.sign(b.s-a.s)*(b.terminal && t>walk+b.stop*.7?-1:1);
  figure(ctx,person,p,dir,Math.abs(d),ease(Math.min(t,end)/r),v);
}

// Three formations in the scan. Within each formation small flights depart
// at different times. A pair of landing sites ties the arc to real ridgelines.
// [from, to, lift, travel seconds, rest seconds, time offset, number of birds]
const flocks = [
  {
    sky:[15172,293,152,100], traces:[
      15180,334,15185,333,15193,334,15200,328,15210,329,15215,330,15217,327,
      15218,333,15219,336,15220,328,15221,325,15222,335,15225,326,15230,324,
      15230,334,15240,335,15243,318,15245,321,15247,333,15248,337,15250,317,
      15261,314,15264,309,15266,313,15274,345,15285,308,15291,310,15295,309,
      15300,351,15302,348,15309,352,15316,352,15266,384,15273,383,15280,382,
      15294,381,15297,369,15300,370,15304,372,15306,375,15309,373,15313,375
    ],
    flights:[
      [[15198,434],[15347,325],77,9,38,3.5,6],
      [[15028,429],[15387,319],81,16,27,18,9],
      [[15207,434],[15358,324],39,8,24,36,5],
      [[15014,429],[15362,324],67,14,36,9,8],
      [[15047,437],[15382,320],91,15,25,53,7],
      [[15024,430],[15344,326],78,13,34,80,7]
    ]
  },
  {
    sky:[8564,248,209,99], traces:[
      8595,322,8601,324,8605,323,8606,320,8609,318,8613,324,8614,321,8617,317,
      8621,313,8625,324,8629,326,8630,323,8638,326,8643,324,8651,320,8654,317,
      8655,309,8659,314,8677,281,8682,282,8682,286,8682,303,8686,300,8687,296,
      8690,275,8695,273,8698,276,8704,275,8704,272,8708,271,8713,269,8716,269,
      8716,273,8721,273,8722,266,8722,270,8724,269,8725,272,8727,278
    ],
    flights:[
      [[8659,355],[8752,321],58,8,29,36,5],
      [[8384,516],[8671,339],115,15,25,6.6,8],
      [[8679,334],[8820,314],55,9,34,24,7],
      [[8363,514],[8660,354],122,14,44,66,10],
      [[8673,337],[8796,318],69,9,25,3,9]
    ]
  },
  {
    sky:[3424,275,129,72], traces:[
      3434,315,3440,315,3465,338,3468,340,3472,333,3499,310,3504,311,
      3513,315,3518,316,3518,301,3520,314,3523,297,3524,294,3527,315,
      3532,298,3532,300,3534,297,3535,299,3537,297,3539,296,3544,290,3547,286
    ],
    flights:[
      [[3489,386],[3571,304],60,9,32,45,5],
      [[3352,425],[3568,304],69,12,26,4,6],
      [[3342,424],[3579,303],57,14,37,57,6],
      [[3505,384],[3573,302],61,8,28,20,5]
    ]
  }
];

// Borrow from the same row of silk, as close to each dot as possible. Group
// dots by offset so that the full formation needs only a few texture reads.
function traceMasks(traces) {
  const masks=new Map();
  for (let i=0;i<traces.length;i+=2) {
    const x=traces[i],y=traces[i+1];
    let dx=3;
    for (let j=0;j<traces.length;j+=2) {
      if (Math.abs(traces[j]-x-dx)<2.95 && Math.abs(traces[j+1]-y)<2.95) {
        dx=dx>0 ? -dx : 3-dx;
        j=-2;
      }
    }
    if (!masks.has(dx)) masks.set(dx,new Path2D());
    const shape=masks.get(dx);
    shape.moveTo(x+1.52,y);
    shape.arc(x,y,1.52,0,TAU);
  }
  return masks;
}
function clearSky(ctx, v, flock) {
  const [x,y,w,h]=flock.sky;
  if (x>v.x+v.w || x+w<v.x || y>v.y+v.h || y+h<v.y) return;
  flock.masks ??= traceMasks(flock.traces);
  for (const [dx,shape] of flock.masks) {
    ctx.save();
    ctx.clip(shape);
    v.source(ctx,x+dx,y,w,h,x,y,w,h);
    ctx.restore();
  }
}

function bird(ctx,x,y,dir,airborne,phase,scale,pitch) {
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(dir*scale,scale);
  ctx.rotate(pitch);
  ctx.globalAlpha *= .71;
  const ink='#33291e';
  const flap=Math.sin(phase);
  // Glides interrupt the quicker beats. Each tip trails its wrist.
  const beat=.29+.71*ease(1.1*Math.cos(phase*.083)+.75);
  if (airborne>.02) {
    for (const side of [-1,1]) {
      const wrist=-(.29+.73*flap*beat)*airborne;
      const tip=-(.13+1.24*Math.sin(phase-.48)*beat)*airborne;
      const spread=(1.84-.42*Math.abs(flap))*airborne*side;
      ctx.fillStyle=side<0?'#493b2d':ink;
      ctx.beginPath();
      ctx.moveTo(-.34,0);
      ctx.quadraticCurveTo(spread*.52-.27,wrist,spread-.36,tip);
      ctx.quadraticCurveTo(spread*.55,wrist-.6,.26,-.01);
      ctx.fill();
    }
  }
  dot(ctx,ink,-.04,0,.69,.29,-.13);
  dot(ctx,ink,.51,-.13-.27*(1-airborne),.24,.23);
  if (airborne<.4) line(ctx,ink,.13,-.17,.09,-.18,.44,.1,.45);
  ctx.restore();
}
function birds(ctx,v,dt) {
  for (const flock of flocks) {
    clearSky(ctx,v,flock);
    for (const flight of flock.flights) {
      const [[ax,ay],[bx,by],lift,duration,rest,offset,n]=flight;
      const half=duration+rest;
      const t=(v.t+offset+flight.delay)%(half*2);
      const wet=v.rain((ax+bx)/2,(ay+by)/2);
      // Even outside the frame a flight must finish before settling for rain.
      const hold=t%half>duration+5 && t%half<half-2;
      if (wet>.12) flight.delay+=dt*(hold?-1:.33*wet);
      if (v.x>bx+24 || v.x+v.w<ax-24 || v.y>Math.max(ay,by)+12 ||
          v.y+v.h<Math.min(ay,by)-lift-20) continue;
      const breeze=v.wind((ax+bx)/2,(ay+by)/2);
      for (let i=0;i<n;i++) {
        const seed=offset+i*2.4;
        const at=(t-i*.24+half*2)%(half*2), dir=at<half ? 1 : -1;
        const u=Math.min(1,(at%half)/duration);
        const air=ease(Math.min(u,1-u)*10), arc=Math.sin(u*PI);
        const p=dir>0 ? u : 1-u;
        const s=i-(n-1)/2;
        const x=mix(ax,bx,p)+s*2.8+arc*(breeze*3.4+Math.sin(seed)*2.9-dir*s*4.8);
        const y=mix(ay,by,p)-arc*(lift+Math.cos(seed)*7+dir*6)
           +Math.sin(seed)*1.25+air*1.8*Math.sin(v.t*1.73+seed);
        if (!visible(v,x,y,5)) continue;
        const size=.87+.22*Math.sin(seed*1.68);
        const pitch=air*.38*(dir*(by-ay)-PI*lift*Math.cos(PI*u))/(bx-ax);
        bird(ctx,x,y,dir,air,seed+v.t*(17+1.5*Math.cos(seed)),size,Math.max(-.58,Math.min(.47,pitch)));
      }
    }
  }
}

let last = -1;
export function life(ctx,view) {
  let dt=view.t-last;
  if (last<0 || dt<0 || dt>=1) {
    // Seeking the exhibition clock must also seek the figures and birds.
    for (const walker of walkers) walker.delay=0;
    for (const flock of flocks) for (const flight of flock.flights) flight.delay=0;
    dt=0;
  }
  last=view.t;
  ctx.save();
  ctx.lineCap='round';
  ctx.lineJoin='round';
  uncover(ctx,view);
  for (const person of walkers) walk(ctx,person,view,dt);
  birds(ctx,view,dt);
  ctx.restore();
}
