import {reaches,plants} from './survey.js?v=4';

// Each texel covers 2 × 2 painting pixels below y=272. As in groveMap,
// fold the two halves into a 4096 × 384 texture for smaller GPUs.
const width=4096, rows=192, top=136;
const stride=4*width*2;
const directions=[-4,4,-stride,stride,-stride+4,stride-4,-stride-4,stride+4];
const feather=[0,0,.14,.47,.86,1];
const flexibility={reed:1,grass:.8,bamboo:.67,shrub:.38};

function maskIndex(x,y) {
  return 4*(x%width+width*(x<width?y:y+rows));
}

// Rasterize the whole river before folding so the distance to the bank
// stays continuous across the middle of the scroll.
function waterCoverage() {
  const canvas=document.createElement('canvas');
  canvas.width=2*width;
  canvas.height=rows;
  const ctx=canvas.getContext('2d');
  ctx.setTransform(.5,0,0,.5,0,-top);
  for(const {points,flow,depth} of reaches) {
    ctx.beginPath();
    ctx.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2) ctx.lineTo(points[i],points[i+1]);
    ctx.closePath();
    const weight=Math.round(255*depth);
    ctx.fillStyle=flow>0 ? `rgb(${weight},0,0)` : `rgb(0,${weight},0)`;
    ctx.fill();
  }
  const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
  canvas.width=canvas.height=0;
  return pixels;
}

// R and G store rightward and leftward flow respectively. Feather only
// inside the surveyed area to keep dry land and bridge piers motionless.
function markWater(out) {
  const data=waterCoverage();
  for(let y=0;y<rows;y++) for(let x=4;x<2*width-4;x++) {
    const i=stride*y+4*x;
    if(!data[i+3]) continue;
    const channel=data[i]>data[i+1]?0:1;
    let distance=5;
    for(const step of directions) {
      for(let d=1;d<distance;d++) {
        const j=i+step*d;
        if(j<0 || j>=data.length || !data[j+3]) {distance=d;break}
      }
    }
    if(distance===1) continue;
    // Blend adjacent depths only where the flow direction agrees.
    let count=0,total=0;
    for(let d=-4;d<=4;d++) {
      const h=data[i+channel+4*d], v=data[i+channel+stride*d];
      if(h) {count++;total+=h}
      if(v) {count++;total+=v}
    }
    if(count) out[maskIndex(x,y)+channel]=Math.round(total/count*(data[i+3]/255)*feather[distance]);
  }
}

// B and A are bending weights for dark stems and lighter green leaves.
// The root remains fixed. Plant silhouettes take precedence over water.
function markPlants(out) {
  for(const {x,y,base,r,tone,type} of plants) {
    const height=base-y;
    const flex=flexibility[type]*Math.min(1,Math.pow(height/21,.8));
    for(let row=Math.floor(y/2)-2;row<=Math.floor(base/2);row++) {
      const tip=Math.min(1,Math.max(0,(2*row+4-y)/3));
      const t=Math.min(1,Math.max(0,(base-2*row-1)/height));
      const lever=t*t*(3-2*t);
      for(let col=Math.floor((x-r-2)/2);col<=(x+r+2)/2;col++) {
        const tx=(2*col+1-x)/(r+2);
        const support=tip*Math.min(1,Math.max(0,(1-tx*tx)*2.2))*lever;
        if(!support) continue;
        const i=maskIndex(col,row-top);
        const strength=Math.round(255*flex*support);
        out[i+2]=Math.max(strength,out[i+2]);
        if(tone==='both') out[i+3]=Math.max(strength,out[i+3]);
        out[i]=out[i+1]=0;
      }
    }
  }
}

export function riverMask(THREE) {
  const data=new Uint8Array(4*width*rows*2);
  markWater(data);
  markPlants(data);
  const map=new THREE.DataTexture(data,width,rows*2,THREE.RGBAFormat);
  map.minFilter=map.magFilter=THREE.LinearFilter;
  map.needsUpdate=true;
  return map;
}
