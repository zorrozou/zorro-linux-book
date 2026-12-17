import * as THREE from 'three';
import {createGroves} from './groves.js?v=bian2';
import {ground, texture} from './atlas.js?v=bian2';
import {prepareScene,drawScene} from './scene.js?v=bian2';

// Under tension the silk is a damped membrane with a fixed border. Only
// displacement is simulated. A flat mesh has exactly uniform sampling.
function springs(mesh,nx,ny) {
  const pos=mesh.geometry.attributes.position;
  const rest=pos.array.slice(), d=new Float32Array(rest.length), velocity=d.slice();
  const row=(nx+1)*3;
  let held,active=false,elapsed=0;
  const release=()=>{held=null};
  const start=(u,v)=>{held={u,v,dx:0,dy:0,lift:0};active=true};
  function pull(u,v) {
    if (!held) return;
    const dx=u-held.u,dy=held.v-v;
    const scale=1/Math.max(1,Math.hypot(dx*mesh.scale.x,dy)/.24);
    held.dx=dx*scale;held.dy=dy*scale;
    held.lift=Math.min(.16,Math.hypot(dx*mesh.scale.x,dy)*.75);
  }
  function step() {
    const ax=Math.min(1,(nx/ny/mesh.scale.x)**2);
    let energy=0;
    for(let j=1;j<ny;j++) for(let i=1;i<nx;i++) {
      const index=j*row+i*3;
      const tension=held ? Math.exp(-((i/nx-held.u)**2*mesh.scale.x**2+(j/ny-held.v)**2)/.008)*.082 : 0;
      for(let k=index;k<index+3;k++) {
        const curvature=ax*(d[k-3]+d[k+3]-2*d[k])+d[k-row]+d[k+row]-2*d[k];
        let force=.213*curvature-.003*d[k];
        if (tension>.00001) {
          const target=k===index?held.dx:k===index+1?held.dy:held.lift;
          force+=tension*(target-d[k]);
        }
        velocity[k]=.958*velocity[k]+force;
        energy=Math.max(energy,Math.abs(velocity[k]),Math.abs(d[k]));
      }
    }
    if (!held && energy<.00008) {
      active=false;d.fill(0);velocity.fill(0);
    } else for(let i=0;i<d.length;i++) d[i]+=velocity[i];
  }
  function advance(dt) {
    if(!active) return false;
    elapsed+=Math.min(.06,dt);
    while(elapsed>=1/120 && active) {step();elapsed-=1/120}
    for(let i=0;i<d.length;i++) pos.array[i]=rest[i]+d[i];
    pos.needsUpdate=true;
    mesh.geometry.computeVertexNormals();
    return true;
  }
  return {start,pull,release,advance};
}

export function silk(stage, mobile, book, onLost) {
  const renderer=new THREE.WebGLRenderer({alpha:true,antialias:false,powerPreference:'high-performance'});
  const canvas=renderer.domElement;
  canvas.setAttribute('aria-hidden','true');
  stage.append(canvas);
  const camera=new THREE.PerspectiveCamera(34,1,.1,10);
  camera.position.z=.5/Math.tan(17*Math.PI/180);
  const scene=new THREE.Scene(),groves=createGroves(THREE,renderer);
  const actors=document.createElement('canvas');
  const ctx=actors.getContext('2d');
  const uniforms={
    paper:{value:null},marks:{value:null},paperBounds:{value:new THREE.Vector4()},
    frame:{value:new THREE.Vector4()},living:{value:true},
    skyTime:{value:new THREE.Vector2()},
    cloud:{value:new THREE.Vector4()},
    ...groves.uniforms
  };
  const cache=ground(THREE,book,uniforms);
  const material=new THREE.ShaderMaterial({
    uniforms,side:THREE.DoubleSide,
    vertexShader:`
      varying vec2 st;
      varying vec3 norm;
      void main() {
        st=vec2(uv.x,1.-uv.y);
        norm=normalMatrix*normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform sampler2D paper,marks;
      uniform vec4 paperBounds,frame;
      uniform bool living;
      varying vec2 st;
      varying vec3 norm;
      ${groves.glsl}
      uniform vec2 skyTime;
      uniform vec4 cloud;
      vec3 illumination(vec2 p,vec3 c) {
        float zone=smoothstep(347.,390.,p.x)*(1.-smoothstep(15940.,16031.,p.x));
        float t=skyTime.x;
        float wet=skyTime.y*smoothstep(.0,.65,1.-length((p-cloud.xy)*vec2(1.,.68))/cloud.z);
        float penumbra=smoothstep(-.82,.86,sin(p.x*.005-p.y*.0033+t*.081)+
                     .37*sin(p.x*.012-p.y*.004+t*.169));
        float diffuse=.013*(.45-penumbra)-wet*.052;
        return c+c*zone*diffuse*vec3(1.05,1.,.82);
      }
      vec4 sRGBTransferEOTF(vec4 c) {
        return vec4(mix(pow((c.rgb+.055)/1.055,vec3(2.4)),c.rgb/12.92,lessThanEqual(c.rgb,vec3(.04045))),c.a);
      }
      void main() {
        vec2 p=frame.xy+st*frame.zw;
        p=clamp(p,vec2(.6),vec2(16383.4,767.4));
        vec4 c=living ? vec4(groveColor(paper,paperBounds,p),1.)
            : texture2D(paper,(p-paperBounds.xy)/paperBounds.zw);
        vec4 ink=living?texture2D(marks,st):vec4(0.);
        vec3 n=normalize(norm);
        float light=clamp(.60*n.z+.40-.27*n.x+.25*n.y,.46,1.14);
        if (ink.a>0. || abs(light-1.)>.00001) {
          vec3 rgb=mix(sRGBTransferEOTF(c).rgb,sRGBTransferEOTF(ink).rgb,ink.a);
          c=LinearTosRGB(vec4(rgb*light,1.));
        }
        if(living)c.rgb=illumination(p,c.rgb);
        gl_FragColor=vec4(c.rgb,1.);
      }`
  });
  const ny=mobile?36:50, nx=mobile?54:110;
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(1,1,nx,ny),material);
  scene.add(mesh);
  const cloth=springs(mesh,nx,ny);
  let changed=true, lost=false;
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();lost=true;onLost();
  });
  function resize() {
    const width=Math.max(1,stage.clientWidth),height=Math.max(1,stage.clientHeight);
    const aspect=Math.max(.83,Math.min(2.85,width/height));
    const w=Math.max(1,Math.round(Math.min(width,height*aspect)*.965));
    const h=Math.max(1,Math.round(w/aspect));
    const ratio=Math.min(devicePixelRatio,mobile?2:2.25,3200/w,1760/h);
    renderer.setPixelRatio(ratio);
    renderer.setSize(w,h);
    camera.aspect=mesh.scale.x=w/h;
    camera.updateProjectionMatrix();
    const aw=Math.min(mobile?1600:2304,canvas.width);
    const ah=Math.round(aw*h/w);
    if(!uniforms.marks.value || actors.width!==aw || actors.height!==ah) {
      uniforms.marks.value?.dispose();
      actors.width=aw;actors.height=ah;
      uniforms.marks.value=texture(THREE,actors);
    }
    changed=true;
    return w/h;
  }
  function render(view,dt,living) {
    if(lost) return;
    view.scale=canvas.width/view.w;
    const refresh=cache(view,living);
    const moved=cloth.advance(dt);
    const bounds=uniforms.frame.value;
    if (!living && !uniforms.living.value && !refresh && !changed && !moved &&
        bounds.x===view.x && bounds.y===view.y && bounds.z===view.w) return;
    bounds.set(view.x,view.y,view.w,view.h);
    const separate=refresh || !uniforms.living.value;
    uniforms.living.value=living;
    if(living) {
      groves.prepare(view,uniforms,separate);
      uniforms.skyTime.value.set(view.t,view.wet);
      uniforms.cloud.value.set(view.cloudX,view.valley[1],view.valley[2],0);
      ctx.resetTransform();ctx.clearRect(0,0,actors.width,actors.height);
      ctx.setTransform(actors.width/view.w,0,0,actors.height/view.h,0,0);
      ctx.translate(-view.x,-view.y);
      drawScene(ctx,view);
      uniforms.marks.value.needsUpdate=true;
    }
    renderer.render(scene,camera);
    changed=false;
  }
  return {canvas,resize,render,cloth};
}

// A GPU reset must not restart the narration. Keep the camera, tiles, smoke
// and shower running on the 2D canvas until the next visit.
export function paperView(stage,book) {
  const canvas=document.createElement('canvas');
  canvas.setAttribute('aria-hidden','true');
  stage.querySelector('canvas')?.remove();
  stage.append(canvas);
  const ctx=canvas.getContext('2d');
  if(!ctx)throw Error('No canvas context');
  let last='';
  function resize() {
    const w=Math.max(1,stage.clientWidth),h=Math.max(1,stage.clientHeight);
    const ratio=Math.max(.83,Math.min(2.85,w/h));
    const width=Math.max(1,Math.min(w,h*ratio)*.965);
    canvas.style.width=width+'px';
    canvas.style.height=width/ratio+'px';
    canvas.width=Math.min(2048,Math.round(width*devicePixelRatio));
    canvas.height=Math.round(canvas.width/ratio);
    last='';
    return ratio;
  }
  function render(v,dt,live) {
    v.scale=canvas.width/v.w;
    book.request(v);
    const id=[v.x,v.y,v.w,book.revision,live].join('/');
    if(!live && id===last)return;
    last=id;
    ctx.resetTransform();
    book.source(ctx,v.x,v.y,v.w,v.h,0,0,canvas.width,canvas.height);
    if(live) {
      ctx.setTransform(canvas.width/v.w,0,0,canvas.height/v.h,0,0);
      ctx.translate(-v.x,-v.y);
      v.resolution=book.resolution;v.revision=book.revision;
      prepareScene(ctx,v);
      drawScene(ctx,v);
    }
  }
  return {canvas,resize,render,flat:true,cloth:{release(){}}};
}
