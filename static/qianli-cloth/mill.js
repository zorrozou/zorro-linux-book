// Registration of the water mill. The narrow ellipse is a vertical wheel
// seen almost end-on. One horizontal radius recedes up the millrace.
const hubX=6131.36, hubY=571.45, radius=8.25;
const across=.444, rise=-.263, tau=Math.PI*2, count=16, pitch=tau/count;
const gate=new Path2D('M-6 -7.96 L4.46 -8.23 4.46 6.87 1.7 8.96 -1.5 9.48 -4.29 8.89 -6 7.45Z');
// Keep the journal, horizontal shaft and the beam above the wheel stationary.
const journal=new Path2D('M-.76 -.84 Q-.19 -2.05 1 -2.24 L3.05 -2.49 5.1 -3.21 5.1 -.78 2.44 -.48 Q1.26 .65 .07 .63 Q-.94 .61 -.76 -.84Z');
const surfaceLine=new Path2D('M-5.46 8.19 Q-4.5 7.77 -3.44 8.12 T-1 8.18 Q.21 7.94 1.25 8.39 V10 H-5.46Z');

function surface(n) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=n;
  return canvas;
}

let cached;
// Bring the front face back to a circle once per scan resolution. Separate
// the spoke strokes from the wash and grain of the stationary sluice.
function layers(v,revision) {
  if(cached && cached.revision===revision && cached.source===v.source) return cached;
  const size=160, half=size/2, s=8;
  const rotor=surface(size), back=surface(size);
  const c=rotor.getContext('2d'), g=back.getContext('2d');
  c.setTransform(s/across,-s*rise/across,0,s,half,half);
  v.source(c,hubX-6,hubY-14,12,28,-6,-14,12,28);
  const scan=c.getImageData(0,0,size,size), face=scan.data;
  // The stationary layer keeps the change in light between the arch
  // and the water. Use adjacent shadowed timber for the fine texture.
  const wash=surface(7);
  wash.getContext('2d').drawImage(rotor,0,0,7,7);
  g.drawImage(wash,0,0,size,size);
  g.globalAlpha=.42;
  v.source(g,6136,571,8.5,10,0,0,size,size);
  const under=g.getImageData(0,0,size,size), base=under.data;
  // A stationary spoke must not be visible through the openings. Recover
  // silk grain from the neighbouring sluice rather than the painted wheel.
  const grain=surface(size), fiber=grain.getContext('2d');
  v.source(fiber,6136,571,9,17,0,0,size,size);
  const speck=fiber.getImageData(0,0,size,size).data;
  for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
    const i=4*(y*size+x), u=x+.5-half, w=y+.5-half;
    const r=Math.hypot(u,w)/s;
    const t=Math.atan2(w,u);
    const edge=Math.max(0,Math.min(1,(radius-r)*.8));
    const ink=(face[i+1]-base[i+1]);
    // Tapered radial cuts leave open water between successive timbers.
    const spoke=Math.round(t/pitch);
    const distance=(t-spoke*pitch)*r+.038*Math.sin(r*.8+spoke);
    const timber=Math.max(0,Math.min(1,(.5-Math.abs(distance))*4.1));
    const hoop=Math.max(0,1-Math.abs(r-radius+.25)*2.4);
    const wood=Math.max(timber,hoop);
    const relief=Math.min(1,Math.max(0,(-distance+.08)*3.7));
    const value=Math.min(155,Math.max(13,32+ink*.96+73*relief+14*hoop));
    face[i]=value*1.06;
    face[i+1]=value*.94;
    face[i+2]=value*.71;
    face[i+3]=179*wood*Math.max(0,Math.min(1,r-1.4))*Math.max(0,Math.min(1,(radius+.17-r)*3));
    const stride=size*4;
    if(x>=4 && x<size-4 && y>=2 && y<size-2) {
      const residual=speck[i+1]-.25*(speck[i+17]+speck[i-15]+speck[i+1+stride*2]+speck[i+1-stride*2]);
      const inkNoise=Math.min(18,Math.max(-18,residual*1.12));
      for(let j=i;j<i+3;j++)base[j]+=inkNoise;
    }
    base[i+3]=255*edge;
  }
  c.putImageData(scan,0,0);
  g.putImageData(under,0,0);
  const planks=surface(48), wood=planks.getContext('2d');
  v.source(wood,6125.92,570.9,1.63,6.7,0,0,48,48);
  wood.fillStyle='rgba(35,22,14,.36)';
  wood.fillRect(0,0,48,48);
  return cached={revision,source:v.source,rotor,back,planks};
}

function stroke(c,color,alpha,width,x,y,u,w,a,b) {
  c.globalAlpha=alpha;
  c.strokeStyle=color;
  c.lineWidth=width;
  c.beginPath();
  c.moveTo(x,y);
  c.quadraticCurveTo(u,w,a,b);
  c.stroke();
}

function paddles(c,angle,planks) {
  for(let i=0;i<count;i++) {
    const a=angle+i*pitch, cos=Math.cos(a), sin=Math.sin(a);
    if(cos>.08) continue;
    // These are the end faces of the paddles spanning the two wheel rims.
    const x=radius*across*cos,y=radius*(sin+rise*cos);
    const light=Math.min(1,(.08-cos)*3), z=sin+rise*cos;
    const bx=x+.14*cos, by=y+.36*z;
    const dx=1.8+.13*Math.sin(i*4.2),dy=.22;
    c.save();
    c.globalAlpha=.66*light;
    c.transform(-dx,-dy,-.45*cos,-1.12*z,bx,by);
    c.drawImage(planks,0,(i%6)*8,48,8,0,0,1,1);
    c.restore();
    stroke(c,'#291f12',.43*light,.2,bx,by,bx-.87,by-.11,bx-dx,by-dy);
    stroke(c,'#cfbe93',.22*light,.17,bx-.14,by-.17,x-.98,by-.25,bx-dx+.22,by-.33);
  }
}

// A paddle breaks the surface under the arch. Ejected drops follow the
// downstream blade leftwards, then settle into the drawn horizontal ripples.
function outflow(c,angle,scale) {
  const ochre='#ccc090';
  for(let i=0;i<3;i++) {
    const age=((angle-1.92)/pitch+20)%1+i;
    const fade=Math.sin(Math.PI*age/3)*(1-age/3);
    const x=-2.49-age*.98, y=9.25+age*1.8, r=1.3+age*1.22;
    stroke(c,'#3a3822',fade*.49,.21,x-r,y,x-.3,y+.22*r,x+r*.75,y+.32);
    stroke(c,ochre,fade*.41,.18,x-r*.96,y-.18,x-.3,y+.21*r,x+r*.33,y+.16);
  }
  if(scale<1.4) return;
  for(let i=0;i<17;i++) {
    const a=i*2.4;
    const t=((angle-2.25)/pitch+20-i*.071)%1;
    const x=-3.04+.79*Math.cos(a)-t*(2.37+.91*Math.sin(a));
    const y=7.3+t*((5.6+.95*Math.sin(a))*t-1.65-1.15*Math.cos(a));
    const fade=Math.sin(t*Math.PI);
    stroke(c,ochre,.48*fade,.12+.068*Math.cos(a),x,y,x-.08,y+.15*t,x-.11,y+.65*t-.13);
  }
}

export function mill(c,v,revision) {
  if(v.x>6140 || v.x+v.w<6119 || v.y>589 || v.y+v.h<563) return;
  const {back,rotor,planks}=layers(v,revision);
  const angle=(v.t*tau/21+.011*Math.sin(v.t*1.7))%tau;
  c.save();
  c.translate(hubX,hubY);
  c.lineCap='round';
  c.save();
  c.clip(gate);
  c.save();
  c.transform(across,rise,0,1,0,0);
  c.drawImage(back,-10,-10,20,20);
  c.rotate(angle);
  c.drawImage(rotor,-10,-10,20,20);
  c.restore();
  paddles(c,angle,planks);
  c.clip(journal);
  c.globalAlpha=1;
  v.source(c,hubX-1,hubY-4,7,5,-1,-4,7,5);
  c.restore();
  c.save();
  c.clip(surfaceLine);
  v.source(c,hubX-6,hubY+7,8,4,-6,7,8,4);
  c.restore();
  outflow(c,angle,v.scale);
  c.restore();
}
