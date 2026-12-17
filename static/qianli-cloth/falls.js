// Trace the two banks of each separate strand on the registered fine scan.
// A row is [absolute y, left x, right x], with x relative to the group's
// origin. Gaps between drops leave foreground rocks, trees and bridges fixed.
const cascades=[
  {x:6440, spray:[[6451.8,492.4,2.3]], pine:[459,463], drops:[
    // The two tall curtains beside the three travellers. A pine crosses the right one.
    [428,6,9, 431,8.3,11.5, 434,9.5,13, 440,10,14, 454,10,15, 469,9.8,15.8,
      485,9.9,16.1, 490,10,15.2, 495,10.5,13],
    [429,16.7,18, 433,17.6,20.6, 440,18.4,21.8, 451,18.4,22.8, 456,18.2,23, 459,18.2,19.5,
      463,18.3,19.5, 466,18.3,23, 474,18.3,24, 479,18,22.6, 485,18,19.8],
    [498,7,10.5, 501,4.8,10, 506,3.1,8.4, 511,.2,5.8, 514,-2,3],
    [522,1.5,6, 524,6,12, 528,10.2,14.5, 529,12,15],
    [530.5,10,15.2, 534,11.1,15.5, 540,12.2,14.3]
  ]},
  {x:6490, spray:[[6511,603.4,6.2],[6539,602.8,4.8],[6524,619.5,4.2],[6569,629.3,5]], drops:[
    // Three ledges below the wooden bridge. The front rock hides part of the last lip.
    [582,2.5,8, 585,5.2,13, 589,7,16.7, 594,9,18.7, 600,10,20, 605,10.4,20.2],
    [590.5,17.8,18.7, 594.2,20.7,21.4, 599.7,23.1,24, 603,24.2,25],
    [581,31,37, 584,33.6,43.5, 588,35,45.2, 595,36,46.4, 602,36.2,47.4],
    [588.5,46.2,46.9, 593.4,48,48.7, 601.6,49.5,50.4],
    [608,21,27.8, 610,24,31.4, 614,26.4,33.8, 620,27.5,35.3],
    [608,50,60, 611,54,65, 614,55.1,67.6, 618.7,57,69.6],
    [622,31,37, 624,35,41.5, 627,40.3,44.8, 630,43,46.2],
    [620.5,47,56, 623,51,62.3, 627,53.2,65.1, 630,54.1,66],
    [620,62,72, 623,65,77, 629,66.8,80.2]
  ]},
  {x:10010, spray:[[10022,394.2,6],[10020,421.1,1.9]], drops:[
    // Two short fans, flowing towards the left bank.
    [377.2,14.8,16, 380,11,12, 384,8.4,9.5, 394,5.3,6.5],
    [377.8,15,18, 383,12,13, 390,10,11, 394,9.5,10.4],
    [377.2,23,26, 380,17.2,21, 385,14.5,16.8, 394,11.7,14.2],
    [377.8,28.5,30.2, 381,22.4,25.6, 387,18.2,21, 394,16,18.8],
    [377,30.5,31.8, 381,26.3,28, 388,22.6,24.9, 395,21.4,24.5],
    [399,10.5,15, 402,7.1,11.7, 406,5,9.3, 410,4.5,8.2, 415,6,8, 418,7,8],
    [400,23,27.3, 404,18.5,24, 410,16,21.6, 417,14.9,20.4, 422,14.1,16.4],
    [401.4,27,28.2, 405,24.1,25.3, 411,22,24, 414,21.4,22.3]
  ]},
  {x:11150, drops:[
    // Upper falls behind the gallery, then four separate ribbons below the piles.
    [374,1,2.9, 376,2.8,4.5, 383,3.4,5, 384,3.8,4.9],
    [374,4.5,5.9, 377,6,7.5, 384,7.5,8.9],
    [374,15.2,17.6, 377,18.4,19.6, 381.2,18.6,20.2],
    [396.5,25,27.6, 399,27.3,30.9, 404.5,29.4,32.8],
    [396.7,39,40.4, 399,40,42.9, 403,40.2,43.6],
    [395.8,43.2,45.7, 399,46.1,48.8, 402.4,47,49.8],
    [405,31.5,32.5, 408,32.9,33.6, 420,34.1,34.9],
    [404,34.2,35.4, 409,36.9,37.8, 423.5,37.4,38.4],
    [404.8,44.3,45.6, 407,45.6,47.6, 414,46.3,48.7, 429,46.4,49.2, 441,46.6,49.1],
    [404.6,47.6,49.1, 407,50.6,51.4, 418,52.2,53.2, 437,52.9,54.2],
    [446,52.1,53.6, 450,53.5,55.6, 459,54.3,58.1, 475,54.6,58.9, 478,57.2,58.9],
    [445.5,67.9,69.6, 451,70.6,73.6, 459,71.6,75.2, 472,71.9,75.8, 481.5,72,75.9]
  ]},
  {x:11220, drops:[
    // The footbridge and its piers are upstream of this shelf.
    [511.5,65.6,81.4, 514,67,85.5, 519.8,68.7,87.7],
    [530,31.5,34.8, 533,30,33.3, 538.6,28.8,31.6],
    [529.8,45.9,50.1, 533,41.4,48, 540,37.7,46.8],
    [530,59.8,61.6, 534,55.9,59.2, 541,51.9,56.9],
    [531,69.9,73.9, 534,64.7,71.6, 538,61.7,70.4, 542,60.2,70],
    [544,15,17.7, 548,10.8,15.8, 555.4,8,15],
    [545,34.8,36.6, 549,31,34.8, 555,29.5,34.1],
    [546,40.3,44, 549,37.6,41.7, 555.5,35,39.6],
    [548,47.5,49.4, 552,44.2,46.7, 557,42.1,44.5],
    [549,57.3,61.8, 552,54.4,60, 557.5,52.4,59.4]
  ]},
  {x:12800, drops:[
    // The stair of tiny cascades between blue boulders below the courtyard.
    [451,5.1,7.5, 454,5.4,10, 459.4,5.6,10.4],
    [461,5.4,7, 463,6.8,9, 466.1,7.4,10.3],
    [460.8,11.8,12.7, 463,12.4,14.6, 466,13.2,15.9],
    [460.7,14.5,16.8, 463,16.2,19.3, 466.6,17,20.1],
    [471,0,1.1, 473,.4,3, 476,1.1,4],
    [469.7,13.4,15.7, 471.4,14.4,17.9, 475.6,15.3,19.5],
    [467.5,18.6,20, 470,21,24, 474.2,23.9,26.5],
    [468.7,26.4,27.4, 472,28,30.2, 474.5,28.9,30.7],
    [478.3,7,8.5, 481.4,8.5,11.3, 486,9.4,12.4],
    [477.4,17.2,20, 479.3,18.5,24.7, 483.6,20,27, 486.4,23.4,28.1],
    [477,30.2,32.3, 480,32.1,37.2, 484.4,34.7,38.1],
    [494.8,19.4,23, 497,22.6,25.5, 501.3,23,28],
    [493.1,30.6,32.6, 496,30.9,33.2, 501,33.5,36.2],
    [494.8,40,44.7, 498,42.5,47.6, 501,44,49.9],
    [494.2,51.5,56.1, 498,54.9,60.4, 500.4,55.9,62.4]
  ]}
];

const clamp=t=>Math.max(0,Math.min(1,t));
const fade=t=>(t=clamp(t),t*t*(3-2*t));
const random=n=>{const a=Math.sin(n*117.37+9.12)*43251.72;return a-Math.floor(a)};

// Smooth, irregular variations of discharge at the lip. Sample a history in
// seconds, independent of refresh rate, including after a camera cut.
const hz=128, mask=8191;
const pulse=Float32Array.from({length:mask+1},(_,i)=>{
  let q=0;
  for(const step of [32,16,8]) {
    const x=Math.floor(i/step),a=random(x+557*step),b=random((x+1)%(8192/step)+557*step);
    q+=(a+(b-a)*fade(i%step/step)-.5)*step/17;
  }
  return q;
});

for(const group of cascades) {
  let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;
  for(const d of group.drops)for(let j=0;j<d.length;j+=3) {
    l=Math.min(l,d[j+1]);r=Math.max(r,d[j+2]);
    t=Math.min(t,d[j]);b=Math.max(b,d[j]);
  }
  group.left=group.x+Math.floor(l)-1;
  group.top=Math.floor(t)-1;
  group.width=group.x+Math.ceil(r)+1-group.left;
  group.height=Math.ceil(b)+1-group.top;
}

// Parameterise each ribbon by distance down its curved midline. Invert
// s = v0*t + g*t²/2 so a disturbance accelerates and stretches as it falls.
// The second delay follows narrow filaments across the width of the sheet.
function build(group,scale) {
  const {left,top,width,height}=group;
  const canvas=document.createElement('canvas');
  const w=canvas.width=width*scale,h=canvas.height=height*scale;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  const layer=ctx.createImageData(w,h);
  const samples=[];
  for(const d of group.drops) {
    const seed=d[0]+d[1]*7.73+group.x;
    const phase=8192*random(seed),speed=9+3*random(seed+2);
    let distance=0;
    for(let k=3;k<d.length;k+=3) {
      const y0=d[k-3],y1=d[k],a=d[k-2],b=d[k-1];
      const run=.5*(d[k+1]+d[k+2]-a-b);
      const length=Math.hypot(y1-y0,run);
      for(let row=Math.ceil((y0-top)*scale-.5);row<(y1-top)*scale-.5;row++) {
        const y=top+(row+.5)/scale,u=(y-y0)/(y1-y0);
        const l=a+(d[k+1]-a)*u,r=b+(d[k+2]-b)*u;
        const s=distance+length*u;
        const delay=2*s/(speed+Math.sqrt(speed*speed+84*s));
        let vertical=fade(Math.min(y-d[0],d[d.length-3]-y)/1.25);
        // Time continues behind the tree so the jet keeps its speed.
        if(group.pine && a>16)vertical*=fade(Math.max(group.pine[0]-y,y-group.pine[1]));
        if(!vertical)continue;
        for(let col=Math.ceil((l+group.x-left)*scale-.5);col<(r+group.x-left)*scale-.5;col++) {
          const x=left-group.x+(col+.5)/scale;
          const edge=vertical*fade(Math.min(x-l,r-x)/Math.min(.65,(r-l)*.38));
          const p=(row*w+col)*4;
          // Some of the stationary silk grain remains visible through each tongue.
          layer.data[p+3]=Math.round(186*edge);
          const q=(x-l)/(r-l), strand=q*(d[2]-d[1]+1);
          const travel=phase+hz*delay;
          // Shear near the edges, with the centre of the sheet running ahead.
          samples.push(p,Math.round(travel+12*(q-.45)**2+3*Math.sin(5*strand+seed)),
            Math.round(phase*3.1+hz*delay*1.49+12*strand+9*Math.cos(4*strand+phase)));
        }
      }
      distance+=length;
    }
  }
  return {scale,canvas,ctx,layer,index:Int32Array.from(samples)};
}

function shade(group,v,revision) {
  const {left,top,width,height,patch}=group;
  const {canvas,ctx,layer,index,scale}=patch;
  if(!patch.ink||patch.revision!==revision) {
    // Read only the registered crop when its scan resolution changes.
    v.source(ctx,left,top,width,height,0,0,canvas.width,canvas.height);
    patch.ink=ctx.getImageData(0,0,canvas.width,canvas.height).data;
    patch.revision=revision;
  }
  const original=patch.ink,out=layer.data;
  const tick=Math.round(v.t*hz),fine=Math.round(v.t*hz*1.49);
  const offset=4*Math.max(1,Math.round(scale*.26));
  for(let i=0;i<index.length;i+=3) {
    const p=index[i];
    const front=index[i+1]-tick,tail=index[i+2]-fine;
    const body=pulse[front&mask]-.45*pulse[(front+23)&mask];
    const ripple=pulse[tail&mask]-.34*pulse[(tail+19)&mask];
    // Transport the painted cross-section a fraction of a stroke. Both
    // bright and shadowed water retain the hue of the local mineral wash.
    const flow=.5*body+.44*ripple;
    const gain=flow*(.28+.085*clamp((original[p+1]-65)/68));
    const shift=.54*ripple+.15*body;
    const neighbor=shift>0?p+offset:p-offset;
    for(let j=p;j<p+3;j++) {
      const a=original[j],b=original[neighbor+j-p];
      out[j]=a*(1+gain)+(b-a)*Math.abs(shift);
    }
  }
  ctx.putImageData(layer,0,0);
}

// Restrict spray to the small clusters of pale stippling in the original.
// Short ballistic arcs share the falling water's gravity and disappear
// where they meet the pool. At exhibition scale they are below one pixel.
function spindrift(ctx,v,sites) {
  ctx.save();
  ctx.fillStyle='#e4d6a9';
  for(const [x,y,radius] of sites) {
    for(let i=0;i<radius*2;i++) {
      const cycle=v.t*(1.12+.6*random(x+i))+random(x-i);
      const seed=x+13*i+Math.floor(cycle)*421;
      const age=(cycle%1)*.65,life=.26+.29*random(seed+7);
      if(age>=life)continue;
      const r=.086+.084*random(seed+8);
      const dx=(random(seed)-.5)*radius*1.6,dy=(random(seed+4)-.5)*.75;
      ctx.globalAlpha=fade((v.scale-2)/3)*.46*Math.sin(Math.PI*age/life);
      ctx.beginPath();
      ctx.ellipse(x+dx*(1+age*.56),y+dy-21*age*(life-age),r,r*(1+2*Math.abs(life-2*age)),0,0,Math.PI*2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function falls(ctx,v,revision) {
  for(const group of cascades) {
    const {left,top,width,height}=group;
    if(left>v.x+v.w||left+width<v.x||top>v.y+v.h||top+height<v.y)continue;
    const scale=v.scale>6?8:v.scale>4?6:v.scale>2?4:2;
    if(group.patch?.scale!==scale)group.patch=build(group,scale);
    shade(group,v,revision);
    ctx.drawImage(group.patch.canvas,left,top,width,height);
    if(group.spray && v.scale>2)spindrift(ctx,v,group.spray);
  }
}
