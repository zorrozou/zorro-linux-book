import {moorings} from './boats.js?v=4';
// The stable coordinate system is the site's original "看原图", in pixels from
// the top left. Strip edges have 4 extra source pixels for bilinear filtering.
export const W = 16384, H = 656;
const scanW = 39974, scanH = 1600, strip = 1024;
const ratio = scanW/W, end = Math.ceil(scanW/strip)-1;

async function read(url) {
  if(typeof createImageBitmap==='function' && url.endsWith('.webp')) {
    const res=await fetch(url);
    if(!res.ok) throw Error('Unable to read '+url);
    return createImageBitmap(await res.blob());
  }
  const image = new Image();
  image.decoding = 'async';
  image.src = url;
  return image.decode().then(() => image);
}

// The last octave is a registered 8x pyramid. Bound both the decode queue and
// retained tiles. Fast pinches supersede requests for the previous view.
function fineLevel(mobile,changed) {
  const tiles=new Map(), busy=new Set(), retry=new Map();
  const limit=mobile?12:24;
  let wanted=[], visible=[], keys=new Set();
  function pump() {
    for (const id of wanted) {
      if (busy.size===3) break;
      if (busy.has(id)||tiles.has(id)||performance.now()<retry.get(id)) continue;
      busy.add(id);
      read('./assets/fine/'+id+'.webp').then(image=>{
        if(!keys.has(id)) {image.close?.();return}
        retry.delete(id);tiles.set(id,image);
        if(tiles.size>limit) {
          for(const id of tiles.keys()) if(!keys.has(id)) {tiles.get(id).close?.();tiles.delete(id);break}
        }
        if(visible.length && !visible.includes(id)) changed();
      }).catch(()=>retry.set(id,performance.now()+45000)).finally(()=>{busy.delete(id);pump()});
    }
  }
  let last='';
  function request(view,on) {
    // Warm the close-up while the wide camera is still approaching.
    // Nothing is shown until the whole visible rectangle has decoded.
    const upcoming=!on && view.ahead;
    const {x,y,w,h}=upcoming||view;
    const x0=Math.max(0,Math.floor((x-10)/128)),x1=Math.min(127,Math.floor((x+w+10)/128));
    const y0=Math.max(0,Math.floor((y-8)/164)),y1=Math.min(3,Math.floor((y+h+8)/164));
    const key=on||upcoming?[on,x0,x1,y0,y1].join('/'):'off';
    if(last===key) { if (retry.size) pump(); return }
    last=key;
    const order=[];
    if(on||upcoming) for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++)
      order.push({id:i+'-'+j,d:Math.hypot(i*128+64-x-w*.5,j*164+82-y-h*.5)});
    wanted=order.sort((a,b)=>a.d-b.d).slice(0,limit).map(tile=>tile.id);
    visible=on?wanted.slice():[];
    keys=new Set(wanted);
    pump();
  }
  function draw(ctx,x,y,w,h,dx,dy,dw,dh) {
    for(let j=Math.max(0,Math.floor(y/164));j<4 && j*164<y+h;j++) {
      for(let i=Math.max(0,Math.floor(x/128));i<128 && i*128<x+w;i++) {
        const id=i+'-'+j;
        // A moving hull can be in the viewport long after its original
        // mooring has left it. Fetch that small source crop at the same LOD.
        if (w<115 && h<60 && !keys.has(id) && wanted.length<limit) {
          keys.add(id);wanted.push(id);pump();
        }
        const image=tiles.get(id);
        if(!image) continue;
        const a=Math.max(x,i*128-.25), b=Math.min(x+w,(i+1)*128+.25);
        const c=Math.max(y,j*164-.25), d=Math.min(y+h,(j+1)*164+.25);
        ctx.drawImage(image,4+a*8-i*1024,4+c*8-j*1312,(b-a)*8,(d-c)*8,
          dx+(a-x)*dw/w,dy+(c-y)*dh/h,(b-a)*dw/w,(d-c)*dh/h);
      }
    }
  }
  return {
    request,draw,
    ready:()=>visible.length>0 && visible.every(id=>tiles.has(id)),
    fits:(w,h)=>(Math.ceil((w+20)/128)+1)*(Math.ceil((h+16)/164)+1)<=limit
  };
}

// A patchwork of sharp and soft silk is particularly noticeable on slow
// connections. Wait for the entire view, then reveal its detail in one wash.
// A missing tile leaves the previous resolution intact across the whole view.
function reveal() {
  let since=null;
  return ready=>{
    if (!ready) {since=null;return 0}
    const now=performance.now();
    if (since===null) since=now;
    const u=Math.min(1,Math.floor((now-since)/28)/9);
    return u*u*(3-2*u);
  };
}

export async function atlas(mobile) {
  const base = await read(mobile ? './assets/painting_mobile.jpg' : './assets/painting.jpg');
  let original=base, revision=0, haveFull=!mobile, loading=false, target=0;
  const decoded = new Map(), pending = new Set(), failure = new Map();
  let queue=[];
  function pump() {
    while (queue.length && pending.size<3) {
      const i=queue.shift();
      if (decoded.has(i) || pending.has(i) || performance.now()<failure.get(i)) continue;
      pending.add(i);
      read('./assets/detail/'+i+'.webp').then(img=>{
        decoded.set(i,img);
        if (decoded.size>(mobile ? 8 : 12)) {
          const farthest=[...decoded.keys()].sort((a,b)=>Math.abs(b-target)-Math.abs(a-target))[0];
          decoded.get(farthest).close?.();decoded.delete(farthest);
        }
        if(detail && midOpacity>0) revision++;
      }).catch(()=>failure.set(i,performance.now()+45000)).finally(()=>{
        pending.delete(i);
        pump();
      });
    }
  }

  const fine=fineLevel(mobile,()=>revision++);
  let detail=false,sharp=false, midOpacity=0, fineOpacity=0;
  const midReveal=reveal(), fineReveal=reveal();
  function request(view) {
    // While the browser is asking for a tap, the mobile scan covers frame zero.
    // Free exploration and autoplay both enter the normal request path immediately.
    if (mobile && view.awaitingPlay) return;
    if (!haveFull && !loading) {
      loading=true;
      read('./assets/painting.jpg').then(img=>{original=img;revision++;haveFull=true}).catch(()=>{});
    }
    const useDetail=view.zoom>1.15 && view.scale>1.05;
    if (useDetail!==detail) {detail=useDetail;revision++}
    const useFine=detail && view.zoom>2 && view.scale>2.52 && fine.fits(view.w,view.h);
    if (sharp!==useFine) {sharp=useFine;revision++}
    fine.request(view,sharp);
    const lo=Math.floor(view.x*ratio/strip),hi=Math.min(end,Math.floor((view.x+view.w)*ratio/strip));
    let ready=detail;
    for(let i=lo;i<=hi && ready;i++) ready=decoded.has(i);
    const medium=midReveal(ready), high=fineReveal(sharp && fine.ready());
    if(medium!==midOpacity || high!==fineOpacity) {
      midOpacity=medium;fineOpacity=high;revision++;
    }
    if ((!detail && !view.ahead) || sharp) {queue=[];return}
    const subject=detail?view:view.ahead;
    const from=Math.max(0, Math.floor(subject.x*ratio/strip)-1);
    const to=Math.min(end, Math.floor((subject.x+subject.w)*ratio/strip)+1);
    target=(from+to)/2;
    queue=Array.from({length:to-from+1},(_,i)=>i+from)
      .sort((a,b)=>Math.abs(a-target)-Math.abs(b-target));
    pump();
  }

  function source(ctx,sx,sy,sw,sh,dx,dy,dw,dh) {
    const r=original.width/W;
    ctx.drawImage(original,sx*r,sy*r,sw*r,sh*r,dx,dy,dw,dh);
    if (!detail || (!midOpacity && !fineOpacity)) return;
    const opacity=ctx.globalAlpha;
    ctx.globalAlpha=opacity*midOpacity;
    if(midOpacity) for(let i=Math.floor(sx*ratio/strip);i*strip<(sx+sw)*ratio;i++) {
      const image=decoded.get(i);
      if (!image) continue;
      const a=Math.max(sx,i*strip/ratio),b=Math.min(sx+sw,(i+1)*strip/ratio,W);
      if (a>=b) continue;
      // Overscan up to two pixels into the next tile. Both draw the same scan.
      const left=Math.max(sx,a-2/ratio), right=Math.min(sx+sw,b+2/ratio);
      ctx.drawImage(image,left*ratio-Math.max(i*strip-4,0),sy*scanH/H,
        (right-left)*ratio,sh*scanH/H,dx+(left-sx)*dw/sw,dy,(right-left)*dw/sw,dh);
    }
    if(sharp && fineOpacity) {
      ctx.globalAlpha=opacity*fineOpacity;
      fine.draw(ctx,sx,sy,sw,sh,dx,dy,dw,dh);
    }
    ctx.globalAlpha=opacity;
  }
  // A slow connection can miss a shot. Carry on at full height in that case.
  function warmed(x,w) {
    const lo=Math.max(0,Math.floor((x-w*.5)*ratio/strip));
    const hi=Math.min(end,Math.floor((x+w*.5)*ratio/strip));
    for(let i=lo;i<=hi;i++) if(!decoded.has(i)) return false;
    return true;
  }
  return {request,source,warmed,get revision(){return revision},get resolution(){return sharp?8:detail?ratio:original.width/W}};
}

// Keep the painted ground in a slightly wider cache. Ordinary exhibition
// movement changes only a uniform, never uploads the whole handscroll.
export function ground(THREE,book,uniforms) {
  const paper=document.createElement('canvas');
  const ctx=paper.getContext('2d',{alpha:false});
  const rect=uniforms.paperBounds.value;
  let version=-1, lastScale,wasLive;
  return (view,live)=>{
    book.request(view);
    // Reserve one canvas and a pair of layer textures per display size.
    // Only the bounds and sampling density change during a camera move.
    const {x,y,w,h}=view;
    const width=64*Math.min(64,Math.ceil((1.43*w*view.scale+144)/64));
    const height=64*Math.min(64,Math.ceil((1.27*h*view.scale+144)/64));
    const s=Math.min(view.scale*1.08,book.resolution,(width-144)/(w*1.25));
    // Reuse the overscan during a slow push. Reallocating a full GPU
    // framebuffer for every fractional zoom step would stall the animation.
    const scaleFits=lastScale===s || (view.travelling && s>=lastScale*.72 && s<=lastScale*1.14);
    if (wasLive===live && version===book.revision && scaleFits && x>=rect.x+5 && y>=rect.y+5 &&
        x+w<=rect.x+rect.z-5 && y+h<=rect.y+rect.w-5) return false;
    lastScale=s;
    version=book.revision;
    const sx=Math.floor((x+w*.5)*s-width*.5)/s, sy=Math.floor((y+h*.5)*s-height*.5)/s;
    if (paper.width!==width || paper.height!==height || !uniforms.paper.value) {
      uniforms.paper.value?.dispose();
      paper.width=width;paper.height=height;
      uniforms.paper.value=texture(THREE,paper);
    }
    rect.set(sx,sy,width/s,height/s);
    ctx.fillStyle='#756f4c';
    ctx.fillRect(0,0,width,height);
    book.source(ctx,sx,sy,width/s,height/s,0,0,width,height);
    wasLive=live;
    if(live){
      ctx.save();ctx.setTransform(s,0,0,s,-sx*s,-sy*s);
      moorings(ctx,{x:sx,y:sy,w:width/s,h:height/s,source:book.source});
      ctx.restore();
    }
    uniforms.paper.value.needsUpdate=true;
    return true;
  };
}

// Canvas and scan are already display-referred sRGB. The fragment shader
// explicitly converts to linear light for compositing and encodes once.
export function texture(THREE,canvas) {
  const tex=new THREE.CanvasTexture(canvas);
  tex.generateMipmaps=false;
  tex.minFilter=tex.magFilter=THREE.LinearFilter;
  tex.flipY=false;
  return tex;
}
