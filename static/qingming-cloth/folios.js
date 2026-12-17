// Unretouched photograph of the six columns on the first colophon paper.
// Coordinates are in the 1396 x 2715 reproduction credited in notes.html.
import {takes} from './program.js?v=bian2';

const ease=n=>(n=Math.min(1,Math.max(0,n)),n*n*(3-2*n));
const font='"Songti SC","STSong","Noto Serif CJK SC",serif';
const first=id=>takes[id][0],last=id=>takes[id][1];
const frames=[
  [first(2),698,1358,2715],
  [first(2)+4.6,429,1883,1410],
  [first(2)+8.3,391,1756,1460],
  [first(3)+.3,1138,496,982],
  [first(3)+2.32,1135,484,947],
  [first(3)+5.8,1117,1327,1394],
  [first(3)+8.6,1097,1490,1370],
  [first(4)+.5,948,987,1650],
  [first(4)+3.4,799,619,1206],
  [first(4)+5.7,800,633,1241],
  [first(4)+8.65,644,1920,1540],
  [last(4),692,1550,2120]
];
// Excerpts from the colophons, always in typeset characters. These are
// separate from the historical photograph and from the spoken paraphrases.
const excerpts=[
  [34,'元　杨准跋　·　1352','准闻语，即倾囊购之。'],
  [36,'明　李东阳再跋　·　1515','凡三见而后得也。'],
  [37,'明　冯保跋　·　1578','不觉心思爽然。']
];
export function folios(stage) {
  const page=document.createElement('canvas');
  page.className='folio';
  page.setAttribute('aria-hidden','true');
  page.hidden=true;
  const c=page.getContext('2d');
  const photo=new Image();
  photo.decoding='async';
  const load=()=>{
    stage.append(page);
    if(!photo.src)photo.src='./assets/zhang-zhu.jpg';
  };
  const hide=()=>{if(!page.hidden)page.hidden=true};
  if(!c)return {load(){},hide,draw(){}};
  function draw(t,still) {
    const opening=t>=first(2)-1.18&&t<=last(4)+1.27;
    const pair=t>=first(32)-.75&&t<=last(32)+.45;
    const note=excerpts.find(([id])=>t>=first(id)+.25&&t<=last(id));
    if(!note&&(!(opening||pair)||!photo.naturalWidth))return hide();
    const start=note?first(note[0])+.25:opening?first(2)-1.18:first(32)-.75;
    const end=note?last(note[0]):opening?last(4)+1.27:last(32)+.45;
    const w=stage.clientWidth,h=stage.clientHeight;
    if(!w||!h)return hide();
    const r=Math.min(2,devicePixelRatio,2800/w,2200/h);
    if(page.width!==Math.round(w*r)||page.height!==Math.round(h*r)){
      page.width=Math.round(w*r);page.height=Math.round(h*r);
    }
    page.hidden=false;
    page.style.opacity=String(ease(Math.min(t-start,end-t)/(note?1.4:1.15)));
    c.setTransform(r,0,0,r,0,0);
    c.clearRect(0,0,w,h);
    const narrow=w/h<1.2;
    function text(str,x,y,size,color) {
      c.fillStyle=color;
      c.font='400 '+size+'px '+font;
      c.textAlign='center';c.textBaseline='middle';
      c.fillText(str,x,y);
    }
    if(note) {
      const s=Math.min(w/20,h/13,38);
      const x=w*.066,y=h*.08;
      const wid=11.55*s;
      c.fillStyle='rgba(40,30,21,.9)';
      c.fillRect(x,y,wid,s*3.54);
      c.fillStyle='#ae7148';
      c.fillRect(x,y,s*.105,s*3.54);
      text(note[1],x+wid/2,y+s*1.05,.63*s,'#e7bd8b');
      text(note[2],x+wid/2,y+s*2.36,s,'#fff1d8');
      return;
    }
    c.fillStyle='#1e1916';c.fillRect(0,0,w,h);
    const area=narrow?[.044*w,.014*h,.912*w,.67*h]:[.04*w,.017*h,.546*w,.966*h];
    const [x,y,dw,dh]=area;
    let cx=698,cy=480,span=960;
    if(opening){
      const i=Math.max(1,frames.findIndex(([at])=>at>=t));
      const a=frames[i-1],b=frames[i];
      const u=ease((t-a[0])/(b[0]-a[0]));
      const f=k=>a[k]+(b[k]-a[k])*u;
      [cx,cy,span]=still?[698,1358,2715]:t>=last(4)?frames.at(-1).slice(1):[f(1),f(2),f(3)];
    }
    // Limit magnification and never trim either outside signature on phones.
    const scale=pair?Math.min(dw/1396,dh/920):Math.min(dh/span,dw/Math.min(1396,span*.76));
    const sw=Math.min(1396,dw/scale),sh=Math.min(2715,dh/scale);
    const left=Math.max(0,Math.min(1396-sw,cx-sw/2)),top=Math.max(0,Math.min(2715-sh,cy-sh/2));
    c.drawImage(photo,left,top,sw,sh,x+(dw-sw*scale)/2,y+(dh-sh*scale)/2,sw*scale,sh*scale);
    const title=pair?'一卷，两位张先生':t<first(3)-.5?'大定丙午，清明后一日':t<first(4)-.45?'翰林张择端，字正道':'尤嗜于舟车、市桥、郭径';
    const caption=pair?'左 · 张著题跋　　　右 · 张择端作画':t<first(3)-.5?'燕山张著跋':t<first(4)-.45?'东武人也':'《西湖争标图》与《清明上河图》';
    const tx=narrow?w/2:w*.775,ty=narrow?h*.835:h*.48;
    const unit=narrow?Math.min(h/21,w/15):Math.min(w/38,h/12);
    text('金　·　张 著 跋　　1186',tx,ty-unit*1.94,unit*.61,'#dbac75');
    c.fillStyle='#8f5f3b';c.fillRect(tx-unit*.72,ty-unit*1.03,unit*1.44,1);
    text(title,tx,ty+unit*.21,unit,'#fff0d4');
    text(caption,tx,ty+unit*1.78,unit*.64,'#d7c4a9');
  }
  function close(){
    hide();
    page.remove();
    page.width=page.height=1;
  }
  return {load,hide:close,draw};
}
