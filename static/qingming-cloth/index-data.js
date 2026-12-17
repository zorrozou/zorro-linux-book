import {rows,vessels,isBeast} from './cast.js';
import {stands} from './flora.js';
export const region=x=>x>=12750?'郊野村舍':x>=9650?'汴河码头':x>=7340?'虹桥上下':x>=6000?'河湾酒楼':x>=3420?'城外车行':x>=2500?'城门内外':'十字街头';
export const catalogue=[
  ...rows.map(row=>({kind:isBeast(row)?'动物':'人物',row})),
  ...vessels.map(row=>({kind:'舟船',row})),
  ...stands.map(([name,story,,crowns])=>{
    const [x,y,r]=crowns.reduce((a,b)=>a[2]*a[3]>=b[2]*b[3]?a:b);
    return {kind:'草木',row:[x,y,r,name,story,'wind'],crowns};
  })
].sort((a,b)=>b.row[0]-a.row[0]||a.row[1]-b.row[1]);
catalogue.forEach((e,i)=>e.id=String(i+1).padStart(3,'0'));
