import {loadJoints} from './gestures.js';
import {prepareScene} from './scene.js?v=bian2';
// The stable coordinate system is the site's original "看原图", in pixels from
// the top left. Strip edges have 4 extra source pixels for bilinear filtering.
export const W = 16384, H = 768;
const scanW = 38414, scanH = 1800, strip = 1024;
const ratio = scanW/W, end = Math.ceil(scanW/strip)-1;

async function read(url) {
  if(typeof createImageBitmap==='function' && url.endsWith('.webp') && !/^((?!chrome|android).)*safari/i.test(navigator.userAgent)) {
    const res=await fetch(url);
    if(!res.ok) throw Error('Unable to read '+url);
    return createImageBitmap(await res.blob());
  }
  const image = new Image();
  image.decoding = 'async';
  image.src = url;
  return image.decode().then(() => image);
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
  const [base] = await Promise.all([read(mobile ? './assets/painting_mobile.jpg' : './assets/painting.jpg'),mobile ? null : loadJoints()]);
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

  let detail=false, midOpacity=0;
  const midReveal=reveal();
  function request(view) {
    // While the browser is asking for a tap, the mobile scan covers frame zero.
    // Free exploration and autoplay both enter the normal request path immediately.
    if (mobile && view.awaitingPlay) return;
    if (!haveFull && !loading) {
      loading=true;
      // Refresh the background mask and moving strokes in the same frame.
      loadJoints().then(()=>revision++);
      read('./assets/painting.jpg').then(img=>{original=img;revision++;haveFull=true}).catch(()=>{});
    }
    const useDetail=view.zoom>1.15 && view.scale>1.05;
    if (useDetail!==detail) {detail=useDetail;revision++}
    const lo=Math.floor(view.x*ratio/strip),hi=Math.min(end,Math.floor((view.x+view.w)*ratio/strip));
    let ready=detail;
    for(let i=lo;i<=hi && ready;i++) ready=decoded.has(i);
    const medium=midReveal(ready);
    if(medium!==midOpacity) {midOpacity=medium;revision++}
    if (!detail && !view.ahead) {queue=[];return}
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
    ctx.drawImage(original,sx*r,sy*original.height/H,sw*r,sh*original.height/H,dx,dy,dw,dh);
    if (!detail || !midOpacity) return;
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
    ctx.globalAlpha=opacity;
  }
  // A slow connection can miss a shot. Keep a coherent lower level instead.
  function warmed(x,w) {
    const lo=Math.max(0,Math.floor((x-w*.5)*ratio/strip));
    const hi=Math.min(end,Math.floor((x+w*.5)*ratio/strip));
    for(let i=lo;i<=hi;i++) if(!decoded.has(i)) return false;
    return true;
  }
  return {request,source,warmed,get revision(){return revision},get resolution(){return midOpacity>0?ratio:original.width/W}};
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
    view.resolution=book.resolution;view.revision=book.revision;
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
      prepareScene(ctx,{x:sx,y:sy,w:width/s,h:height/s,scale:s,source:book.source,resolution:book.resolution,revision:book.revision});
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
