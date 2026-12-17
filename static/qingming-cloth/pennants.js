// Four cloth signs. The sloping top hem is stitched to a rigid crossbar.
// Only the two narrow strips exposed next to the cloth need a backing.
// [x left at top, x right at top, y on left, y on right, bottom offsets,
//  height, allowed lateral swing, folds along hem]
const signs=[
 [10555.5,10586.8,79,81,-.9,-.9,32.7,1.9,1.4],
 [7434.6,7493.1,394.8,391.9,.5,-2.2,85.5,4.75,2.9],
 [5073.5,5116.7,392.6,373.5,1.8,2.9,72,2.9,2],
 [1736,1793,228,272,3.2,1.1,77,2.45,2]
];
const {sin,PI}=Math;
function point(s,u,v) {
  const [a,b,y,z,l,r,h,,bend]=s;
  return [a+(b-a)*u+v*(l+(r-l)*u),y+(z-y)*u+h*v-bend*v*sin(u*PI*2)];
}
function visible(box,[a,b,y,z,,,h]){
  return a-10<box.x+box.w && b+10>box.x && Math.min(y,z)-12<box.y+box.h&&Math.max(y,z)+h+10>box.y;
}
function clipSign(ctx,s) {
  ctx.beginPath();ctx.moveTo(...point(s,0,0));ctx.lineTo(...point(s,1,0));
  for(let i=12;i>=0;i--)ctx.lineTo(...point(s,i/12,1));
  ctx.closePath();ctx.clip();
}
export function backing(c,box){
  for(const s of signs)if(visible(box,s)){
    const [x,b,y,z,,,h,amp]=s;
    const top=Math.min(y,z),height=h+Math.abs(y-z)+6;
    c.save();clipSign(c,s);
    // Replace narrow margins on the fixed scan, never a broad rectangle
    // behind the pole. Leave the top two pixels pinning the material.
    const d=Math.ceil(amp)+3;
    box.source(c,x-d-2,top,d,height,x-2,top,2*d,height);
    box.source(c,b+4,top,d,height,b-2*d+3,top,2*d,height);
    c.restore();
  }
}
const plates=new Map();
function sample(s,box){
  const [a,b,y,z,,,h]=s;
  const l=Math.floor(a)-6,u=Math.floor(Math.min(y,z))-5;
  const w=Math.ceil(b-a)+13,d=Math.ceil(h+Math.abs(y-z))+13;
  let plate=plates.get(s);
  if(!plate){
    const image=document.createElement('canvas');
    image.width=w*3;image.height=d*3;
    plate={l,u,w,d,image};
    plates.set(s,plate);
  }
  if(plate.rev===box.revision)return plate;
  const c=plate.image.getContext('2d');
  c.clearRect(0,0,w*3,d*3);
  c.save();c.setTransform(3,0,0,3,-l*3,-u*3);
  clipSign(c,s);
  box.source(c,l,u,w,d,l,u,w,d);
  c.restore();plate.rev=box.revision;
  return plate;
}
export function pennants(c,box){
  for(const s of signs)if(visible(box,s)){
    const [a,,y,z,,,height,amp]=s;
    const {l,u,w,d,image}=sample(s,box);
    const t=box.t, gust=box.wind(a,y,t-.22),k=t*3.37+a/70;
    // Adjacent strips share endpoints. Interpolate within a strip so the
    // shop lettering travels intact, retaining the original vertical grain.
    const displacement=j=>{
      const v=Math.min(1,Math.max(0,(u+j-(y+z)*.5)/height));
      return amp*v*v*(gust+.17*sin(k-v*5.7)+.08*sin(1.39*k-v*7.4));
    };
    const rows=Math.ceil(d/4);
    for(let j=0;j<rows;j++){
      const from=j*d/rows,to=(j+1)*d/rows;
      const left=displacement(from),right=displacement(to);
      c.save();c.translate(l+left,u+from);
      c.transform(1,0,(right-left)/(to-from),1,0,0);
      c.drawImage(image,0,from*3,3*w,3*(to-from+.3),0,0,w,to-from+.3);
      c.restore();
    }
  }
}
