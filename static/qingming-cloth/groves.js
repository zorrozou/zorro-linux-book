import {stands} from './flora.js';
import {rows} from './cast.js';
const crowns=stands.flatMap(([,,stiffness,areas])=>areas.map(a=>[...a,stiffness]));
const smooth=v=>{const x=Math.max(0,Math.min(1,v));return x*x*(3-2*x)};
function groveMap(){
  const field = new Uint8Array(4096*768*4);
  // Anchored to the art even as caches are evicted on a close pan.
  for(const [x,y,rx,ry,root,gain] of crowns){
    for(let j=Math.max(4,Math.floor((y-ry)/2));j<Math.min(380,(y+ry)/2);j++){
      for(let i=Math.floor((x-rx)/2);i<(x+rx)/2;i++){
        const a=(i*2+1-x)/rx,b=(j*2+1-y)/ry;
        const weight=Math.min(1,gain*smooth((1-a*a-b*b)*2.4)*smooth((root-j*2)/(root-y)*.85));
        const k=4*((j+(i>=4096?384:0))*4096+(i%4096));
        field[k]=Math.max(field[k],Math.round(255*weight));
        field[k+1]=Math.max(field[k+1],Math.round(255*weight*(1-b)*.49));
      }
    }
  }
  // Architecture, saddle trains, spars, ropes and seals over tree canopies.
  // Leave the fan of twigs *above* the sedan, the hedge between the
  // farmhouse posts and the foliage upstream of the first oarsman free.
  // The red seal at the little bridge starts to the right of the fork.
  const people=[];
  for(const [x,y,r,,,,,,limb] of rows){
    people.push([x-1.6*r,y-1.8*r,x+1.6*r,y+4.6*r]);
    if(limb)people.push([limb[0]-r,limb[1]-r,limb[0]+r,limb[1]+r]);
  }
  for(const [x,y,r,b] of [...people,[15851,0,16068,156],[15432,305,15731,443],[15272,277,15423,389],
      [14802,264,14976,348],[14891,348,14976,404],[14753,241,14910,282],[14364,289,14671,465],[13073,163,13297,284],[13162,91,13297,163],
      [12942,382,13120,501],[12772,422,12970,513],[12196,498,12259,680],
      [11421,210,11539,365],[9621,0,9723,100],[9179,211,9251,288],[9392,319,9557,455],
      [8636,370,8828,470],[8782,495,8964,549],[6860,393,7072,472],[6562,347,6647,405],
      [6018,413,6237,594],[5147,279,5335,410],[5172,0,5270,78],[4603,255,4880,414],
      [4107,138,4228,238],[3534,0,3620,141],[3275,415,3724,582],[955,255,1124,357],
      [391,512,596,562],[493,396,575,569],[290,0,386,759],[397,306,480,394],
      [518,85,590,327],[748,271,945,334],[770,30,829,170],[1070,24,1176,127],
      [970,297,1162,420],[1330,650,1424,700],[1733,42,1851,181],[1975,68,2029,195],
      [2327,33,2431,166],[2587,158,2649,283],[2777,117,2999,380],[3073,25,3198,367],
      [3495,17,3619,145],[3454,539,3892,675],[3906,403,4066,566],[3976,5,4033,51],
      [4216,314,4328,431],[4262,462,4540,622],[4457,173,4534,259],[4729,462,4970,609],
      [4865,144,5041,258],[4970,16,5074,119],[5169,213,5249,303],[5403,249,5701,367],
      [5595,78,5803,238],[5837,193,5907,398],[5996,243,6237,435],[6340,385,6442,457],
      [6554,242,6692,341],[6440,566,6926,641],[6773,414,6996,582],[6880,517,7372,647],
      [6985,99,7408,196],[7075,8,7242,58],[7165,224,7401,530],[7880,58,8042,149],
      [8416,189,8778,309],[8565,12,8690,132],[8660,445,8829,531],[8879,451,9043,568],
      [8949,318,9077,390],[9012,53,9283,167],[9282,437,9392,455],[9398,11,9534,25],
      [11300,99,11345,260],[11370,245,11487,341],[11532,130,11707,304],[11904,130,12306,221],
      [12102,548,12291,722],[12308,215,12939,344],[12548,55,12734,156],[12808,409,12973,504],
      [13118,438,13220,508],[13698,447,14180,701],[14326,320,14581,430],[14709,288,14827,390],
      [14959,273,15014,363],[15415,298,15740,427],[15913,12,16032,163],[15942,334,16064,469]]){
    for(let j=Math.max(0,(y-10)>>1);j<Math.min(384,(b+10)/2);j++)for(let i=(x-10)>>1;i<(r+10)/2;i++){
      const k=4*((j+(i>=4096?384:0))*4096+(i%4096));
      const f=smooth(Math.max(x-2*i,2*i-r,y-2*j,2*j-b)/10);
      field[k]*=f;field[k+1]*=f;
    }
  }
  return field;
}

const mapSource=`
uniform sampler2D groveMap;
vec2 maskAt(vec2 p){
  return texture2D(groveMap,vec2(fract(p.x/8192.),.5*step(8192.,p.x)+clamp(p.y/1536.,.001,.499))).rg;
}`;
// With ink on warm silk the darkest part of the *local* mark is more useful
// than a colour key. Sample across a fine line, keep the strongest pair of
// light neighbours as its backing. Two layers sum to the scan at rest.
const isolate=` ${mapSource}
uniform sampler2D paper;
uniform vec4 paperBounds;
varying vec2 coord;
layout(location=0) out vec4 base;
layout(location=1) out vec4 brush;
float lum(vec3 c){return dot(c,vec3(.3,.6,.1));}
vec3 at(vec2 d){return texture2D(paper,coord+d/paperBounds.zw).rgb;}
void pair(vec2 d,inout vec3 wash,inout float total){
  vec3 a=at(d),b=at(-d);
  float w=pow(min(lum(a),lum(b)),7.);
  wash+=(a+b)*w*.5;
  total+=w;
}
void main(){
  vec2 p=paperBounds.xy+coord*paperBounds.zw;
  vec2 mask=maskAt(p);
  vec3 c=at(vec2(0));
  base=vec4(c,1.);
  brush=vec4(0.);
  if(mask.r<.002 || p.y<0. || p.y>768.)return;
  vec3 wash=vec3(0.);
  float total=.0000001;
  pair(vec2(1.5,.2),wash,total);
  pair(vec2(.42,1.7),wash,total);
  pair(vec2(1.8,-1.9),wash,total);
  pair(vec2(2.5,1.6),wash,total);
  pair(vec2(3.2,.4),wash,total);
  pair(vec2(1.,3.4),wash,total);
  wash/=total;
  vec3 h=(at(vec2(-.6,0.))+at(vec2(.6,0.)))*.5;
  vec3 v=(at(vec2(0.,-.65))+at(vec2(0.,.65)))*.5;
  float line=lum(wash)-min(lum(c),lum(v*.65+c*.35));
  float matte=smoothstep(.023,.077,line)*smoothstep(.015,.26,mask.r);
  matte*=1.-.83*smoothstep(.016,.078,lum(v-h));
  matte*=smoothstep(.012,.056,lum(wash-c));
  vec3 ground=mix(c,wash,matte);
  float alpha=clamp(max(matte*.85,max(0.,1.-min(c.r/max(.01,ground.r),c.b/max(.01,ground.b)))),0.,1.);
  base=vec4(ground,1.);
  brush=vec4(max(vec3(0.),c-(1.-alpha)*ground),alpha);
}`;
const glsl=` ${mapSource}
uniform sampler2D background,canopy;
uniform float windOrigin;
uniform sampler2D response;
vec3 groveColor(sampler2D tex,vec4 b,vec2 p){
  vec2 uv=(p-b.xy)/b.zw;
  vec2 w=maskAt(p);
  if(w.x<.001)return texture2D(tex,uv).rgb;
  float s=(p.x-windOrigin)*.125;
  vec2 i=vec2((floor(s)+.5)/320.,.5);
  vec2 f=mix(texture2D(response,i).xy,texture2D(response,i+vec2(1./320.,0.)).xy,fract(s));
  float dx=dot(w,f);
  vec4 ink=texture2D(canopy,uv-vec2(dx,.018*dx*dx)/b.zw);
  return texture2D(background,uv).rgb*(1.-ink.a)+ink.rgb;
}`;
export function createGroves(THREE,renderer) {
  // On WebGL 1 retain the still painting and the canvas actors.
  if(!renderer.capabilities.isWebGL2) return {
    uniforms:{},prepare(){},
    glsl:`vec3 groveColor(sampler2D tex,vec4 b,vec2 p) {
      return texture2D(tex,(p-b.xy)/b.zw).rgb;
    }`
  };

  const field=groveMap();
  const map=new THREE.DataTexture(field,4096,768,THREE.RGBAFormat);
  map.minFilter=map.magFilter=THREE.LinearFilter;
  map.needsUpdate=true;
  const layer=new THREE.WebGLMultipleRenderTargets(1,1,2,{depthBuffer:false,stencilBuffer:false});
  const lens=new THREE.Camera(), pass=new THREE.Scene();
  const extract=new THREE.ShaderMaterial({
    uniforms:{groveMap:{value:map},paper:{value:null},paperBounds:{value:null}},
    vertexShader:`varying vec2 coord;
      void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    glslVersion:THREE.GLSL3,fragmentShader:isolate,blending:THREE.NoBlending,depthTest:false,depthWrite:false
  });
  const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),extract);
  quad.frustumCulled=false;
  pass.add(quad);
  const table=new Float32Array(320*4);
  const response=new THREE.DataTexture(table,320,1,THREE.RGBAFormat,THREE.FloatType);
  const uniforms={
    groveMap:{value:map},background:{value:layer.texture[0]},canopy:{value:layer.texture[1]},
    response:{value:response},windOrigin:{value:0}
  };
  function prepare(view,scan,refresh) {
    if(refresh) {
      const {width,height}=scan.paper.value.image;
      layer.setSize(width,height);
      extract.uniforms.paper.value=scan.paper.value;
      extract.uniforms.paperBounds.value=scan.paperBounds.value;
      renderer.setRenderTarget(layer);
      renderer.render(pass,lens);
      renderer.setRenderTarget(null);
    }
    const x0=8*Math.floor(view.x/8)-16;
    uniforms.windOrigin.value=x0;
    for(let i=0;i<320;i++){
      const x=x0+8*i,w=view.wind,t=view.t;
      const a=w(x,310),b=w(x,310,t-.28),c=w(x,310,t-.56);
      table[4*i]=2.74*(a*.41+b*.36+c*.23);
      table[4*i+1]=2.3*(a*.72+b*.28);
    }
    response.needsUpdate=true;
  }
  return {uniforms,glsl,prepare};
}
