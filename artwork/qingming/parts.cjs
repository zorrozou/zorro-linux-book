// Rebuild separate, registered pigment and silk for the small joints.
// node parts.cjs /path/to/Alongtheriver_QingMing.jpg
const sharp=require('sharp'),fs=require('node:fs'),path=require('node:path');
const page=path.resolve(__dirname,'../../static/qingming-cloth');
const clamp=x=>Math.min(1,Math.max(0,x));
const smooth=x=>clamp(x)**2*(3-2*clamp(x));
const byte=x=>Math.max(0,Math.min(255,Math.round(x)));
const src=fs.readFileSync(process.argv[2]);
if(require('crypto').createHash('sha1').update(src).digest('hex')!=='5adcde2072c563ba48a4f2a8758f2b466e0e540b')throw Error('Wrong plate');
(async()=>{
  const {layout}=await import(path.join(page,'cast.js'));
  const {width,height,list}=layout();
  const raw={width,height,channels:4};
  const ground=Buffer.alloc(width*height*4),ink=Buffer.alloc(ground.length);
  const {data,info}=await sharp(src).removeAlpha().raw().toBuffer({resolveWithObject:true});
  const {width:W,height:H}=info;
  const px=(x,y)=>3*(Math.max(0,Math.min(H-1,y))*W+Math.max(0,Math.min(W-1,x)));
  const light=i=>data[i]*.29+data[i+1]*.6+data[i+2]*.11;
  // At crossings of two contours assign each pixel to the nearest joint.
  // Keep the original dark edging on the side of the unmoving neighbour.
  for(const part of list){
    const {cx,cy,rx,ry,xx,yy,u,v,w,h,hand}=part;
    const near=list.filter(p=>p!==part && Math.abs(p.cx-cx)<p.rx+rx && Math.abs(p.cy-cy)<p.ry+ry);
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const x=xx+i,y=yy+j;
      const a=(x+.5)*16384/W,b=(y+.5)*768/H;
      const e=((a-cx)/rx)**2+((b-cy)/ry)**2;
      if(e>=1 || y<6 || y>=H-18)continue;
      let mask=smooth((1-e)/.58);
      for(const p of near){
        const f=((a-p.cx)/p.rx)**2+((b-p.cy)/p.ry)**2;
        mask*=smooth(.5+(f-e)*3.3);
      }
      if(mask<.003)continue;
      const key=px(x,y),k=4*((v+j)*width+u+i);
      const l=light(key);
      // Sample both sides of strokes, downweight single bright fibres.
      // Paper colour is inferred locally, never copied from another face.
      let r=0,g=0,bl=0,z=0;
      for(let n=0;n<20;n++){
        const angle=2.399963*n,range=(.18+(n%5)*.13);
        const dx=Math.round(Math.cos(angle)*range*w*.5),dy=Math.round(Math.sin(angle)*range*h*.5);
        const index=px(x+dx,y+dy);
        const h0=light(index),h1=light(px(x+dx+1,y+dy));
        const weight=1+Math.min(31,Math.exp((.6*h0+.4*h1-l)/13));
        z+=weight;r+=weight*data[index];g+=weight*data[index+1];bl+=weight*data[index+2];
      }
      const wash=[r/z,g/z,bl/z];
      const diff=(.29*r+.6*g+.11*bl)/z-l;
      // Separate the dry ink of a cap, fine brush lines and a little of
      // the paler cheek wash. Protect paper fibres beside each silhouette.
      const strength=smooth((diff-3)/15);
      const opacity=mask*strength;
      if(opacity<.004)continue;
      let alpha=opacity*(.44+.5*smooth((diff-8)/24));
      for(let c=0;c<3;c++){
        const channel=data[key+c];
        const base=channel+opacity*(wash[c]-channel);
        ground[k+c]=byte(wash[c]);
        alpha=Math.max(alpha,1-channel/Math.max(1,base),1-(255-channel)/Math.max(1,255-base));
      }
      ground[k+3]=byte(255*opacity);
      ink[k+3]=byte(255*alpha);
      // C = moving pigment over the washed ground at the neutral pose.
      for(let c=0;c<3;c++){
        const channel=data[key+c];
        const base=channel+opacity*(ground[k+c]-channel);
        ink[k+c]=byte((channel-(1-alpha)*base)/alpha);
      }
    }
  }
  console.log(list.length,'separate parts',width,height);
  for(const [name,buffer] of [['joint-silk',ground],['joint-ink',ink]]){
    await sharp(buffer,{raw}).webp({lossless:true,effort:5}).toFile(path.join(page,'assets',name+'.webp'));
  }
})().catch(e=>{console.error(e);process.exitCode=1});
