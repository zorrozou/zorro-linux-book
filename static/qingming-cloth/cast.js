// Shared by the renderer, the studio atlas builder and the visitor's index.
// Coordinates refer to the immutable scan. An articulated ship or a porter
// walking out of the frame can be away from its reference point.
import {west} from './register-west.js';
import {road} from './register-road.js';
import {bridge} from './register-bridge.js';
import {east,vessels} from './register-east.js';
export {vessels};
export const rows=[...east,...bridge,...road,...west];
export const stock=new Set(['animal','ear','graze','bird','wing']);
export const isBeast=([,,,name,,act])=>stock.has(act) ||
  (['existing','still'].includes(act) && /^(?!.*(?:骑手|骑者|赶|牵|人|客|夫|随从|领队|脚力|驭者|驼背上)).*(?:驴|骡|坐骑|牲口|驼|牛|马|犬|狗|鸟|羊|牲畜|挽畜|驮畜)/.test(name));

// Body parts are packed independently so a sleeve and a face can turn
// around different joints. Round only the atlas bounds, never the hinges.
export function layout(){
  let u=2,v=2,deep=0;
  const list=[];
  const add=(row,hand)=>{
    const [x,y,r,,,act,d,,joint]=row;
    const animal=stock.has(act);
    const [cx,cy]=hand?joint:row;
    const reach=hand?Math.min(1.12*r,7.8):r;
    const rx=reach*(hand?1.26:animal?1.64:1.39);
    const ry=reach*(hand?1.19:animal?1.56:1.72);
    const xx=Math.floor((cx-rx-1)*38414/16384),yy=Math.floor((cy-ry-1)*1800/768);
    const w=Math.ceil((cx+rx+1)*38414/16384)-xx,h=Math.ceil((cy+ry+1)*1800/768)-yy;
    if(u+w+3>2048){v+=deep+3;deep=0;u=2}
    list.push({row,cx,cy,rx,ry,hand,animal,xx,yy,u,v,w,h,left:xx*16384/38414,top:yy*768/1800,width:w*16384/38414,height:h*768/1800});
    u+=w+3;deep=Math.max(h,deep);
  };
  for(const row of rows){
    if(row[5]==='still'||row[5]==='existing')continue;
    add(row,false);
    if(row[8])add(row,true);
  }
  return {width:2048,height:v+deep+2,list};
}
