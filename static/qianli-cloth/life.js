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
// value gives the resting time. Mark open stops that cannot shelter from rain.
function road(points, foreground = []) {
  let length = 0;
  const nodes = points.map(([x,y,stop,open], i) => {
    if (i) length += Math.hypot(x-points[i-1][0], y-points[i-1][1]);
    return {x,y,stop,open,s:length};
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
  // The drover and his loaded animal already occupy the narrow western ramp.
  [15152,574.5,11,true],[15164,575.6],
  [15183,570.5],[15190,570],[15216,578],[15232,576],[15243,579],
  [15264,579],[15278,571],[15298,569],[15324,568],[15348,568,16]
], [[15324.3,15325.3]]);
const covered = road([
  [14473.5,566,17],[14483,565],[14505,566],[14521,570],[14536,565],
  [14550,560],[14567,559],[14578,549,22]
], [[14488.7,14490.4,561,568],[14496.5,14498],[14502,14503.6],[14506,14507.8],
  [14513.8,14516],[14521.8,14524],[14529,14532.2],[14538.3,14539.7],[14567,14569]]);
const courtyard = road([[10454,497,15],[10458,494],[10465,490],[10469,486,25]]);
const cataract = road([
  [6455,560,14],[6471,560.5],[6483,557],[6501,546],
  [6512,542.5],[6525,540.4],[6548,539.5],[6554,537,12,true]
], [[6459,6460.5],[6463,6465],[6468,6469.5],[6473.5,6475.3]]);
const terrace = road([[3953,485,23],[3962,485],[3973,484],[3983,481,17]],
  [[3956.5,3957.5],[3978,3979]]);
const shore = road([
  [3657,525,22],[3666,527],[3685,532],[3700,533.5],[3745,534.5],
  [3770,535],[3793,535.5,18,true]
], [[3660.6,3663]]);
const grove = road([
  [2366,603,17],[2389,600],[2404,599],[2433,603],[2454,604],
  [2465,606],[2472,613.5],[2493,612],[2518,611.7,25]
], [[2380,2382],[2406,2407.4],[2429.4,2430.6],[2448,2450.6],
  [2452,2454.3],[2470,2471.6],[2476,2478],[2510,2512]]);
const pass = road([
  [1406,566,20,true],[1415,576],[1435,582],[1463,585],[1472,590],
  [1486,599],[1497,601],[1509,601,29,true]
], [[1409,1412],[1478,1486]]);

const walkers = [];
function traveller(path, height, speed, phase, coat, load = '', gap = 0, span = 0, lane = 0) {
  // The three bridge visitors choose different gates/bays to rest in.
  const berth=path===crossing ? [[0,-4,-11],[5,1,-5],[10,9,0]][lane+1] : null;
  const stops = path.nodes.filter(p => p.stop).map((p,i) => ({
    ...p, s:p.s + (berth ? berth[i] : gap - (i ? span : 0)),
    terminal:p === path.nodes[0] || p === path.nodes.at(-1)
  }));
  // The two directions use the same surveyed road, including every bend.
  const stages = [];
  let period = 0;
  for (const list of [stops,stops.slice().reverse()]) {
    for (let i=1;i<list.length;i++) {
      const a=list[i-1], b=list[i];
      const walk = Math.abs(a.s-b.s)/speed + .65;
      // Those closest to the destination start first, and arrive first.
      const lag=.079*(a.s<b.s ? span-gap : gap);
      stages.push({a,b,start:period,walk,lag});
      period += walk+b.stop;
    }
  }
  walkers.push({path,height,speed,coat,load,stages,period,phase,gap,span,lane,delay:0});
}

const flax='#e1cd9d', jade='#9eaf9b', mauve='#a38785', blue='#92a0a0', ivory='#e1dcc2';
traveller(inlet,5.9,3.65,16,flax,'staff');
traveller(covered,5.2,3.1,22,jade);
traveller(crossing,5.3,3.4,158,flax,'yoke',0,0,-1);
traveller(crossing,5.5,3.55,300,blue);
traveller(crossing,5.9,3.85,47,ivory,'staff',0,0,1);
traveller(courtyard,4.7,2.4,8,ivory);
traveller(cataract,5.7,3.3,71,blue,'staff');
traveller(terrace,4.9,2.7,5,ivory);
traveller(shore,5.8,3.3,60,jade,'staff',0,11);
traveller(shore,4.7,3.3,60,mauve,'',11,11);
traveller(grove,5.7,3.7,26,blue);
traveller(pass,5.3,3.25,17,ivory,'',0,30);
traveller(pass,5.6,3.25,17,blue,'',7,30);
traveller(pass,5.1,3.25,17,flax,'staff',13,30);
traveller(pass,5.4,3.25,17,ivory,'',23,30);
traveller(pass,5.2,3.25,17,mauve,'yoke',30,30);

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

// Plant a foot or staff at a fixed distance on the actual path. Projecting
// horizontal strides onto steep slopes made people skate around bends.
function contact(person,p,phase,amount,dir,idle,reach=0) {
  const u = phase%1;
  const lift = u < .54 ? 0 : Math.sin((u-.54)/.46*PI);
  const scale=person.height/10;
  const advance=mix(idle,dir*(reach+7*(.27-u+ease((u-.54)/.46))),amount);
  const end=onRoad(person.path,p.s+advance*scale);
  return {x:(end.x-p.x)/scale,y:(end.y-p.y)/scale-.27-lift*.82*amount,lift:lift*amount};
}
function step(ctx, foot, face, near) {
  const {x,y,lift}=foot;
  const k=x*.4+face*(.19+lift*.75);
  line(ctx,'#4e4334',.98, 0,-4.1,k,-2.3,x,y);
  line(ctx,near?'#d6cdad':'#b4a480',.65, 0,-4.1,k,-2.3,x,y);
  line(ctx,'#352e25',.4,x-.1*face,y+.08,x+.45*face,y+.08);
}

// Render a tiny ink study before magnification. This keeps new strokes close
// to the optical resolution of the nearby pen lines, even on Retina displays.
const study=document.createElement('canvas');
study.width=study.height=56;
const brush=study.getContext('2d');
brush.lineCap=brush.lineJoin='round';
function figure(stage, person, p, dir, face, dist, moving, v) {
  if (!visible(v,p.x,p.y,10)) return;
  const {height,coat,path,load}=person, ink='#372e24';
  const gait=(dist+person.gap)/(.7*height), swing=Math.sin(TAU*gait)*moving;
  const rise=.16*Math.cos(2*TAU*gait)*moving;
  const lean=(p.slope*dir < 0 ? .28 : .09)*moving*dir;
  const breeze=v.wind(p.x,p.y);
  stage.save();
  if (path.foreground.length) {
    stage.beginPath();
    stage.rect(p.x-12,p.y-14,24,27);
    for (const [a,b,top=p.y-12,bottom=p.y+8] of path.foreground) {
      if (a < p.x+6 && b > p.x-6) stage.rect(a,top,b-a,bottom-top);
    }
    stage.clip('evenodd');
    if (path===covered && p.x<14516) {
      // Look through the near railing of the covered footbridge.
      stage.beginPath();
      stage.rect(p.x-8,p.y-11,16,18);
      stage.rect(14468,565.3,42,.42);
      stage.rect(14468,566.8,42,.41);
      stage.clip('evenodd');
    }
  }
  stage.translate(p.x,p.y+person.lane*.91);
  stage.scale(height/10,height/10);
  stage.globalAlpha *= .81;
  const ctx=brush;
  ctx.resetTransform();
  ctx.clearRect(0,0,56,56);
  ctx.setTransform(3.6,0,0,3.6,28,44);
  dot(ctx,'rgba(53,39,24,.28)',0,0,2.3,.33,Math.atan(p.slope));
  step(ctx,contact(person,p,gait+.5,moving,dir,-.57),face,false);
  step(ctx,contact(person,p,gait,moving,dir,.57),face,true);
  ctx.translate(lean,rise);
  const turn=.1*Math.sin(v.t*1.37+person.phase+person.gap);
  const hem=.25*breeze-.11*swing*face-lean;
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
  line(ctx,'#dfd2ac',.34,-.6*face,-7.86,.72*face,-6.9);
  line(ctx,'rgba(73,56,36,.46)',.22,-.65,-5.2,-.78+hem,-2.58);
  dot(ctx,'#bd9565',turn+.27*face,-8.59,.69,.79);
  dot(ctx,ink,turn-.01,-9.15,.86,.63,-.13*face);
  dot(ctx,ink,turn-.27*face,-9.74,.38,.41);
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
  const hand=face*(load==='yoke'?1.75:load==='staff'?2.12+.54*swing:.63-1.28*swing);
  const wrist=load==='yoke'?-7.36:load==='staff'?-5.72:-4.59+.23*swing;
  if (load==='staff') {
    const tip=contact(person,p,gait+.5,moving,dir,2.02*face,2.02);
    line(ctx,ink,.29,hand+.04,wrist-1,tip.x-lean,tip.y-rise-1.4*(1-face*face));
  }
  line(ctx,'#554539',1.19,-.62*face,-7.22,-.18*face,-5.8,hand,wrist);
  line(ctx,coat,.84,-.62*face,-7.22,-.18*face,-5.8,hand,wrist);
  dot(ctx,'#d0a575',hand+.18*face,wrist,.34,.31);
  stage.drawImage(study,-14/1.8,-22/1.8,28/1.8,28/1.8);
  stage.restore();
}

function walkingPose(person, clock) {
  const {stages,period,phase,path}=person;
  const time=(clock+phase)%period;
  let i=stages.length-1;
  while (time<stages[i].start) i--;
  const {a,b,start,walk,lag}=stages[i], t=Math.max(0,time-start-lag);
  // Ramp into and out of a steady cadence without sliding through a stop.
  const end=walk-t, r=.65;
  const advance=t<r?t*t/(2*r):end<0?walk-r:end<r?walk-r-end*end/(2*r):t-r/2;
  const d=(b.s-a.s)*advance/(walk-r);
  const p=onRoad(path,a.s+d);
  p.s=a.s+d;
  return {p,i,time,t,end,r,d,dir:Math.sign(b.s-a.s)};
}

const landmarks={bridge:[crossing,11830],stream:[cataract,6490],path:[pass,1444],
  inlet:[inlet,15232],shore:[shore,3725]};
const seeking=t=>last<0 || t<last || t-last>=1;

// Sample a future frame using the accumulated rain delays, without advancing
// them. Prefer a traveller who has room to walk before the next post or stop.
export function walkerAt(area,t,ahead=0) {
  const mark=landmarks[area];
  if (!mark) return null;
  let best=null, score=-Infinity;
  for (const person of walkers) {
    if (person.path!==mark[0]) continue;
    const clock=t+ahead+(seeking(t) ? 0 : person.delay);
    const {p,dir,t:elapsed,end,r}=walkingPose(person,clock);
    if (elapsed<r || end<r) continue;
    const speed=person.speed/Math.hypot(1,p.slope);
    const margin=person.load==='yoke' ? 3.2 : 1.5;
    let room=Math.min(4,end-r);
    for (const [a,b] of person.path.foreground) {
      if (p.x>=a-margin && p.x<=b+margin) {room=-1;break}
      const distance=dir>0 ? a-p.x : p.x-b;
      if (distance>0) room=Math.min(room,(distance-margin)/speed);
    }
    const rank=room-Math.abs(p.x-mark[1])/80;
    if (room>=0 && rank>score) {
      score=rank;
      best={x:p.x,y:p.y+person.lane*.91,dir,speed};
    }
  }
  return best;
}

function walk(ctx, person, v, dt) {
  const {phase,path}=person;
  const {p,i,time,t,end,r,d,dir}=walkingPose(person,v.t+person.delay);
  const {a,b,start,walk}=person.stages[i];
  // Companions share one weather clock, independent of their small start lags.
  const weather=person.span ? onRoad(path,mix(a.s,b.s,Math.min(1,(time-start)/walk))-person.gap) : p;
  const wet=v.rain(weather.x,weather.y);
  const waiting=time-start>walk+3 && time-start<walk+b.stop-.5;
  const hold=waiting && !b.open && wet>.16;
  // Shorten exposed stops in a shower, but leave the turn at walking tempo.
  const hurry=waiting && b.open && time-start<walk+b.stop*.4;
  person.delay+=dt*(hold ? -1 : hurry ? 2.4*wet : .28*wet);
  // Turn head, hands and staff through a frontal pose, one traveller at a time.
  const turnAt=.62+.18*Math.sin(person.gap*1.82+phase+i);
  const turn=b.terminal ? ease((t-walk-b.stop*turnAt)/1.15) : 0;
  figure(ctx,person,p,dir,dir*(1-2*turn),Math.abs(d),ease(Math.min(t,end)/r),v);
}

// Perches traced across each tree crown at 8×. Height follows the bough at
// each x, not a horizontal formation that would keep hovering at rest.
const crown=(x,interval,...y)=>y.map((h,i)=>[x+i*interval,h]);
// [from perches, to perches, lift, travel seconds, rest seconds, time offset]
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
      [crown(15176,3.7,442,433,434,440,435,431),
       crown(15340,2.2,327,325,328,329,327,324),77,9,38,3.5],
      [crown(15025,1.7,431,428,430,435,427,431,429,431,429),
       crown(15386,2.6,321,315,322,320,321,320,320,320,317),81,16,27,18],
      [crown(15202,3.8,440,443,445,441,439),
       crown(15358,2.2,327,323,322,326,325),39,8,24,36],
      [crown(15000,1.9,437,433,433,427,428,428,423,426),
       crown(15369,2.1,321,325,322,322,321,321,320,321),67,14,36,9],
      [crown(15043,3.6,427,432,427,424,424,430,428),
       crown(15385,3.2,323,322,320,323,322,322,322),91,15,25,53],
      [crown(15014,1.6,424,426,424,427,426,433,432),
       crown(15343,2.2,329,330,326,329,327,317,325),78,13,34,80]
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
      [crown(8649,3,356,356,356,359,363),
       crown(8744,4.2,320,321,322,320,323),58,8,29,36],
      [crown(8387,3.1,522,522,517,515,519,521,510,505),
       crown(8667,2,338,341,340,336,335,338,335,331),115,15,25,6.6],
      [crown(8692,3,333,329,331,330,331,328,332),
       crown(8814,3,308,311,306,306,303,306,307),55,9,34,24],
      [crown(8353,3.3,517,513,516,518,520,518,522,530,531,536),
       crown(8646,2,362,361,359,358,359,353,357,361,355,355),122,14,44,66],
      [crown(8666,3,339,337,342,339,340,333,333,331,333),
       crown(8784,3.1,325,324,321,320,317,319,317,313,314),69,9,25,3]
    ]
  },
  {
    sky:[3424,275,129,72], traces:[
      3434,315,3440,315,3465,338,3468,340,3472,333,3499,310,3504,311,
      3513,315,3518,316,3518,301,3520,314,3523,297,3524,294,3527,315,
      3532,298,3532,300,3534,297,3535,299,3537,297,3539,296,3544,290,3547,286
    ],
    flights:[
      [crown(3486,3.5,387,386,383,386,388),
       crown(3561,2.3,308,306,307,305,304),60,9,32,45],
      [crown(3356,3.2,419,423,420,420,420,421),
       crown(3564,2.4,308,311,309,302,303,302),69,12,26,4],
      [crown(3333,3.6,429,425,423,426,423,426),
       crown(3576,2.7,304,303,301,302,303,306),57,14,37,57],
      [crown(3502,3.5,387,390,391,390,389),
       crown(3579,2.4,308,308,300,301,303),61,8,28,20]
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

function bird(ctx,x,y,dir,airborne,phase,scale,pitch,face) {
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(dir*scale,scale);
  ctx.rotate(pitch);
  // At rest the belly and feet recede into the canopy.
  ctx.globalAlpha *= .43+.28*airborne;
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
  dot(ctx,ink,-.04*face,0,.69,.29,-.13*face);
  dot(ctx,ink,.51*face,-.13-(.25+.08*Math.sin(phase*.12))*(1-airborne),.24,.23);
  if (airborne<.4) line(ctx,ink,.13,-.17*face,.09,-.18*face,.44,.1*face,.45);
  ctx.restore();
}
// Ease just the take-off and flare. A prolonged slow glide near the ends
// would make the wingbeats look like hovering above a stationary branch.
function flightTime(u) {
  const r=.09;
  return (u<r ? u*u/(2*r) : u>1-r ? 1-r-(1-u)**2/(2*r) : u-r/2)/(1-r);
}
const takeoffLag=(i,seed)=>.32*i+.2*(1+Math.sin(seed));

export function birdsActive(t,ahead=0) {
  return flocks[0].flights.some(flight=>{
    const [from,,,duration,rest,offset]=flight, half=duration+rest;
    const clock=t+ahead+offset+(seeking(t) ? 0 : flight.delay);
    return from.some((_,i)=>{
      const elapsed=(clock-takeoffLag(i,offset+i*2.4)+half)%half;
      return elapsed>0 && elapsed<duration;
    });
  });
}

function birds(ctx,v,dt) {
  for (const flock of flocks) {
    clearSky(ctx,v,flock);
    for (const flight of flock.flights) {
      const [from,to,lift,duration,rest,offset]=flight;
      const n=from.length, middle=Math.floor(n/2);
      const [ax,ay]=from[middle], [bx,by]=to[middle];
      const half=duration+rest;
      const t=(v.t+offset+flight.delay)%(half*2);
      const wet=v.rain((ax+bx)/2,(ay+by)/2);
      // Even outside the frame a flight must finish before settling for rain.
      const hold=t%half>duration+5 && t%half<half-.15;
      if (wet>.12) flight.delay+=dt*(hold?-1:.33*wet);
      if (v.x>bx+40 || v.x+v.w<ax-40 || v.y>Math.max(ay,by)+28 ||
          v.y+v.h<Math.min(ay,by)-lift-40) continue;
      const breeze=v.wind((ax+bx)/2,(ay+by)/2);
      for (let i=0;i<n;i++) {
        const seed=offset+i*2.4, lag=takeoffLag(i,seed);
        const at=(t-lag+half*2)%(half*2), dir=at<half ? 1 : -1;
        const elapsed=at%half, u=Math.min(1,elapsed/duration);
        const air=ease(Math.min(u,1-u)*15), progress=flightTime(u);
        const arc=Math.sin(progress*PI), p=dir>0 ? progress : 1-progress;
        const [x0,y0]=from[i], [x1,y1]=to[i];
        const support=p<.5 ? from[i] : to[i];
        if (air<1 && !visible(v,...support,16)) continue;
        const branch=air<1 && v.branchAt ? v.branchAt(...support) : null;
        const height=lift+Math.cos(seed)*7+dir*6;
        const scatter=breeze*3.4+Math.sin(seed)*3.4-dir*(i-middle)*3.5;
        const size=.87+.22*Math.sin(seed*1.68);
        const x=mix(x0,x1,p)+arc*scatter+(1-air)*(branch?.dx||0);
        const y=mix(y0,y1,p)-arc*height+air*1.5*Math.sin(v.t*1.73+seed)
          +(1-air)*((branch?.dy||0)-size*.45);
        if (!visible(v,x,y,5)) continue;
        const pitch=air*.38*(dir*(y1-y0)-PI*height*Math.cos(PI*progress))/(x1-x0);
        const turnAt=duration+rest*(.48+.32*Math.sin(seed));
        const facing=1-2*ease((elapsed-turnAt)/.65);
        bird(ctx,x,y,dir,air,seed+v.t*(17+1.5*Math.cos(seed)),size,
          Math.max(-.58,Math.min(.47,pitch)),facing);
      }
    }
  }
}

// Figures who stay in place. Each outline encloses just the original brush
// marks above a belt, seat or sill. The offset locates clean silk in that
// same room or bank, leaving the painted feet, posts and railings untouched.
function piece(dx,dy,...points) {
  const path=new Path2D();
  let x=Infinity,y=Infinity,right=-Infinity,bottom=-Infinity;
  for(let i=0;i<points.length;i+=2) {
    const a=points[i],b=points[i+1];
    if(i)path.lineTo(a,b);else path.moveTo(a,b);
    x=Math.min(a,x);right=Math.max(a,right);
    y=Math.min(b,y);bottom=Math.max(b,bottom);
  }
  path.closePath();
  return {path,dx,dy,x:x-.25,y:y-.25,w:right-x+.5,h:bottom-y+.5};
}
function paintPiece(ctx,v,{x,y,w,h,path,dx,dy},erase=false) {
  ctx.save();
  ctx.clip(path);
  v.source(ctx,x+(erase?dx:0),y+(erase?dy:0),w,h,x,y,w,h);
  ctx.restore();
}
function pivot(ctx,x,y,angle) {
  ctx.translate(x,y);ctx.rotate(angle);ctx.translate(-x,-y);
}
// Different lengths for reaching, looking and returning. Rest between gestures.
const gesture=(t,period,up,hold,down)=>{
  const u=t%period;
  return ease(u/up)*ease((up+hold+down-u)/down);
};
function lean(ctx,v,body,x,y,angle,arm) {
  paintPiece(ctx,v,body,true);
  ctx.save();
  pivot(ctx,x,y,angle);
  paintPiece(ctx,v,body);
  if(arm)arm();
  ctx.restore();
}
// Irregular taper and interrupted ink under the cuff. Match the surrounding
// silk by keeping the painted shoulder visible through the new strokes.
function sleeve(ctx,tone,x,y,elbowX,elbowY,wristX,wristY,width=.47) {
  ctx.save();
  ctx.globalAlpha*=.54;
  line(ctx,'#4c3a24',width*.65,x-.08,y+.12,elbowX,elbowY+.16,wristX,wristY+.13);
  ctx.globalAlpha*=.84;
  line(ctx,tone,width,x,y,elbowX,elbowY);
  line(ctx,tone,width*.82,elbowX,elbowY,wristX,wristY);
  line(ctx,'#f1e7ca',.15,elbowX,elbowY-.095,mix(elbowX,wristX,.86),mix(elbowY,wristY,.86)-.07);
  ctx.globalAlpha*=1.4;
  dot(ctx,'#c5a480',wristX,wristY,.16,.13);
  ctx.restore();
}

const scout=piece(4,0,6443,470.6,6442.7,469.2,6443,468.4,6442.9,466.8,
  6443.8,466.4,6444.5,466.7,6444.2,468.1,6445.2,468,6445,469.2,6444.3,469.7,6444.4,470.7);
const guest=piece(-2.5,0,6441,471.8,6440.7,469.7,6440.9,467.9,6441.6,467.7,
  6442.2,468,6442.2,469.1,6442.8,469.5,6442.7,470.2,6442,470.5,6442.1,471.9);
const follower=piece(2.6,0,6436.6,472.7,6436.5,471.7,6436.9,470.2,6436.8,469.6,
  6437.5,469.2,6438,469.8,6438,470.3,6439,471,6439,471.5,6438,471.1,6438,472.8);

function falls(ctx,v,t) {
  const point=gesture(t+1,11.8,1.4,1.7,1.7);
  const follow=gesture(t,11.8,1.1,3,1.6);
  // The guide points upstream. The two below him look up in succession.
  lean(ctx,v,scout,6443.7,470.5,.07-.21*point,()=>{
    sleeve(ctx,'#b8a495',6443.7,468.65,6444.55,469.42-.72*point,6445.2,469.2-1.48*point);
    line(ctx,'#57422b9a',.14,6445.16,469.18-1.48*point,6445.8,469.07-1.73*point);
  });
  lean(ctx,v,guest,6441.7,471.65,.11-.25*follow+.05*gesture(t+4.5,11.8,.5,.2,.7));
  const look=gesture(t+10.35,11.8,1.3,2.4,1.6);
  const theta=.13-.22*look, x=6438.72, y=471.14-.33*look;
  lean(ctx,v,follower,6437.5,472.55,theta,()=>{
    sleeve(ctx,'#b6b8a4',6437.48,470.87,6438.1,471.58,x,y);
  });
  // The staff turns around a fixed point on the narrow ledge.
  const gripX=6437.5+(x-6437.5)*Math.cos(theta)-(y-472.55)*Math.sin(theta);
  const gripY=472.55+(x-6437.5)*Math.sin(theta)+(y-472.55)*Math.cos(theta);
  line(ctx,'#4d3825ac',.15,6439.2,474.56,gripX,gripY,gripX-.06,gripY-.48);
}

const miller=piece(-.5,-3.82,6127.4,557.2,6127.44,556.66,6128.23,555.63,
  6128.16,554.86,6128.79,554.51,6129.1,555.03,6129.02,555.62,
  6129.5,556.33,6128.86,557.16,6128.05,557.36);
const reader=piece(4.1,-.72,15232.76,499.81,15232.64,498.35,15233.26,497.52,
  15233.1,496.49,15233.98,496.1,15234.65,496.62,15234.64,497.65,15235.22,498.48,
  15234.53,499.02,15233.94,499.72);
const atRail=piece(3,0,11788.5,531.2,11788.3,530,11788.75,529.46,11788.7,528.86,
  11789.4,528.54,11789.92,529.13,11790.17,530.17,11789.52,530.9,11789.42,531.3);
const belowRail=piece(0,0,11788.52,530.8,11789.47,530.8,11789.52,532,11788.55,532);
const inBay=piece(-2.33,0,11816.5,537.42,11816.31,536.73,11816.72,535.99,11816.29,535.35,
  11816.9,534.65,11817.58,534.47,11818.28,535.18,11817.89,536.11,11818.14,537.4);

function indoors(ctx,v,t,spot) {
  if(spot===6128) {
    // Bend from the waist towards the work surface, draw the hand back.
    const bend=gesture(t+1.2,5.87,1.4,.5,1.8), reach=gesture(t+1,5.87,1.23,.8,1.44);
    lean(ctx,v,miller,6128.18,557.13,.31*bend-.15,()=>{
      sleeve(ctx,'#c5b389',6128.58,555.92,6129.01,556.61,6129.46+.81*reach,556.66-.33*reach,.38);
    });
  }
  if(spot===15234) {
    const rest=gesture(t+2.3,10.1,1.35,2.35,1.25);
    const hand=gesture(t+1.85,10.1,1.17,1.8,1.4);
    lean(ctx,v,reader,15233.58,499.59,.12-.29*rest,()=>{
      sleeve(ctx,'#d9cfb4',15233.4,498.1,15233.9,499.14,
        15235.17-.52*hand,498.78-1.35*hand,.48);
    });
  }
  if(spot===11803) {
    paintPiece(ctx,v,belowRail);
    lean(ctx,v,atRail,11789.1,531.07,.24*gesture(t+3.1,9.2,1.7,2,1.45)-.06);

    const talk=gesture(t,7.9,1.15,1.5,1.4);
    lean(ctx,v,inBay,11817.45,537.32,-.2*talk,()=>{
      sleeve(ctx,'#cfc5ae',11817.52,536.1,11817.2,536.92,11816.35-.46*talk,536.96-.95*talk,.41);
    });
  }
}

// The shore net has a fixed A-frame. The long lever swings at its foot,
// shortening the haul line. The four ribs trail the knot as it rises.
const haul=piece(2.25,0,3844.67,528.93,3845.35,528.67,3856.05,546.88,3854.64,547.15);
const spar=piece(9,0,3842.75,542.22,3855.94,546.23,3855.2,547.59,3842.75,543.51);
const ribs=piece(25,0,3843.05,549.32,3845.91,547.24,3851.2,546.05,3855.28,546.14,
  3860.79,547.13,3862.7,549.47,3859.81,549.24,3859.47,550.67,3854.67,548.39,
  3851.45,549.22,3850.18,548.62,3847.14,551.08,3846.9,550.28,3848.74,548.58,3843.32,550.13);
const angler=piece(-2.4,0,3824.22,535.74,3824.14,534.52,3824.51,533.84,3824.36,532.91,
  3825.36,532.54,3825.99,533.42,3826.26,534.31,3825.71,534.36,3825.69,535.72);
const helper=piece(2.88,.4,3829.42,535.03,3828.23,535.08,3828.15,534.68,3829.23,534.14,
  3828.53,533.28,3828.94,532.51,3829.91,532.88,3830.51,533.63,3830.72,534.49,3830.28,535.08);
function wash(ctx,x,y,factor,age) {
  const r=1.4+6*age;
  ctx.save();
  ctx.globalAlpha*=factor*Math.sin(PI*age);
  ctx.lineWidth=.19;
  ctx.strokeStyle='#d5c796';
  ctx.beginPath();
  ctx.ellipse(x,y,r,r*.16,0,.48,2.87);ctx.stroke();
  ctx.strokeStyle='#423c26';
  ctx.beginPath();
  ctx.ellipse(x,y+.27,r,r*.19,0,.3,2.68);ctx.stroke();
  ctx.restore();
}
function fishery(ctx,v,t) {
  const pull=gesture(t+1.8,13.1,2.35,2.15,2.8);
  const lift=gesture(t+1.23,13.1,2.34,2.25,2.86);
  if(visible(v,3851,541,17)) {
    for(const part of [haul,spar,ribs])paintPiece(ctx,v,part,true);
    const a=.319-.275*lift;
    const x=3842.64+12.92*Math.cos(a), y=542.58+12.92*Math.sin(a);
    ctx.save();ctx.globalAlpha*=.69;
    line(ctx,'#322d1c',.24,3845.06,528.83,x,y);
    line(ctx,'#282416',.42,3842.52,542.59,x,y);
    line(ctx,'#403326',.23,3842.62,542.85,x,y+.13);
    const tip=y+3.18+.6*lift;
    for(const [d,rise] of [[-11.5,.46],[-7.9,0],[4.1,0],[7,.46]]) {
      ctx.beginPath();ctx.moveTo(x,y);
      ctx.quadraticCurveTo(x+d*.78,y+.33,x+d,tip-rise);
      ctx.strokeStyle='#241f13';ctx.lineWidth=.28;ctx.stroke();
    }
    if(lift>.16) {
      ctx.globalAlpha*=lift;
      ctx.beginPath();ctx.moveTo(x-11.5,tip-.46);ctx.quadraticCurveTo(x-2,tip+3.2,x+7,tip-.46);
      ctx.quadraticCurveTo(x-1,tip-1.22,x-11.5,tip-.46);
      ctx.fillStyle='#38342140';ctx.fill();
      ctx.strokeStyle='#3b301db5';ctx.lineWidth=.18;ctx.stroke();
    }
    ctx.restore();
    wash(ctx,3852.8,549.72,.53,Math.min(1,(t+1.15)%13.1/2.61));
    wash(ctx,3853.6,549.18,.46,Math.min(1,(t+8.15)%13.1/2.95));
  }
  if(visible(v,3827,534,7)) {
    const reach=gesture(t+11.34,13.1,1.15,2.42,1.6);
    lean(ctx,v,helper,3830.06,534.93,.41*pull-.06,()=>{
      sleeve(ctx,'#d6c9aa',3830,533.58,3829.24,534.36,3828.3+.7*pull,534.85-.48*pull,.46);
    });
    lean(ctx,v,angler,3825.08,535.5,.3*reach-.06,()=>{
      sleeve(ctx,'#e1d7ba',3825.03,534,3825.21,534.92,3825.76+.88*reach,534.48+.57*reach,.43);
    });
  }
}

// The skiff stays between the closest bridge piles. Only the two passengers
// and the short scull move. The oar returns clear of the water.
const bow=piece(4.2,-1.1,1009.56,595.77,1008.18,595.53,1008.82,594.49,
  1008.51,593.23,1008.91,592.49,1009.94,592.5,1010.48,593.42,1011.1,594.68,1010.85,595.68);
const stern=piece(-3.23,0,999.75,591.84,999.53,590.8,999.9,589.95,999.72,588.91,
  1000.94,588.56,1001.15,589.47,1001.44,590.59,1001.46,591.24,1000.88,591.99);
const blade=piece(-.9,-.6,1004,597.89,1008.46,595.14,1008.61,595.58,1004.1,598.55);
function skiff(ctx,v,t) {
  const cycle=(t+1.6)%5.7;
  const power=gesture(cycle,5.7,1.8,.28,1.7);
  const air=gesture(cycle+3.94,5.7,.59,.91,.7);
  paintPiece(ctx,v,blade,true);
  lean(ctx,v,stern,1000.47,591.73,.27*gesture(t+2.3,8.7,1.2,1.4,1.9)-.05);
  lean(ctx,v,bow,1009.95,595.57,.34*power-.07);
  const x=1008.47+power*.74, y=595.22-.37*air;
  const end=1003.45+1.4*power;
  line(ctx,'#493724',.23,end,598.31-1.22*air,x,y,x+1.08,y-.69);
  sleeve(ctx,'#ded199',1009.68+.38*power,593.88,x+.42,594.61,x,y);
  wash(ctx,end-.13,598.5,.44,Math.min(1,cycle/2.35));
}
// Soften pen tips to the resolution of the painted figures when enlarged.
const studies=[
  [6441,471,falls],[6128,556,indoors],[15234,498,indoors],
  [11803,534,indoors],[3844,541,fishery],[1006,594,skiff]
];
const detail=document.createElement('canvas');
detail.width=528;detail.height=252;
const fineInk=detail.getContext('2d');
fineInk.lineCap=fineInk.lineJoin='round';
function neighbours(stage,v) {
  for(const [cx,cy,draw] of studies) {
    if(!visible(v,cx,cy,40))continue;
    if(v.scale<=6) {
      draw(stage,v,v.t,cx);
      continue;
    }
    const x=cx-44,y=cy-21;
    fineInk.setTransform(6,0,0,6,-6*x,-6*y);
    fineInk.clearRect(x,y,88,42);
    draw(fineInk,v,v.t,cx);
    stage.drawImage(detail,x,y,88,42);
  }
}

let last = -1;
export function life(ctx,view) {
  let dt=view.t-last;
  if (seeking(view.t)) {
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
  neighbours(ctx,view);
  birds(ctx,view,dt);
  ctx.restore();
}
