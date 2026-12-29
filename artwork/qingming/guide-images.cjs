// Run with Node and sharp after tiles.cjs. These are delivery sizes for notes.html
// only. The deep-zoom viewer and links to the full colophon use the originals.
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const assets = path.join(__dirname,'../../static/qingming-cloth/assets');
const dest = path.join(assets,'guide');
const output = name=>path.join(dest,name+'.webp');

// Centres and side lengths in the exhibition's 16384 × 768 coordinate system,
// in the same right-to-left order as the sixteen impressions in the guide.
const seals = [
  [16315,661,132], [16119,100,83], [16117,538,66], [16117,630,80],
  [15939,80,145], [15980,382,112], [15979,533,111], [15998,715,91],
  [3554,79,119], [342,196,165], [345,340,122], [152,105,162],
  [269,474,99], [269,611,174], [55,568,104], [55,686,104]
];

async function crop(cx,cy,w,h=w) {
  const x0 = Math.round((cx-w/2)*38414/16384);
  const top = Math.round((cy-h/2)*1800/768);
  const width = Math.round(w*38414/16384), height = Math.round(h*1800/768);
  const pieces = [];
  for (let x=x0; x<x0+width;) {
    // Each strip contains four extra source pixels on either side of the join.
    const i = Math.floor(x/1024), left = x-Math.max(0,i*1024-4);
    const count = Math.min((i+1)*1024,x0+width)-x;
    const {data,info} = await sharp(path.join(assets,'detail',i+'.webp'))
      .extract({left,top,width:count,height}).raw().toBuffer({resolveWithObject:true});
    pieces.push({input:data,raw:info,top:0,left:x-x0});
    x += count;
  }
  const {data,info} = await sharp({create:{width,height,channels:3,background:'#e6decd'}})
    .composite(pieces).raw().toBuffer({resolveWithObject:true});
  return sharp(data,{raw:info}).removeAlpha();
}

(async()=>{
  fs.mkdirSync(dest,{recursive:true});
  const bridge = await crop(8387,197,954,290);
  for (const width of [768,1280,2048]) {
    await bridge.clone().resize({width,withoutEnlargement:true}).webp({quality:87,effort:5})
      .toFile(output('bridge-'+width));
  }
  for (const [i,region] of seals.entries()) {
    // Preserve every source pixel so the seal script remains legible.
    const seal = await crop(...region);
    await seal.webp({lossless:true,effort:5}).toFile(output('seal-'+(i+1)));
  }
  await sharp(path.join(assets,'zhang-zhu.jpg')).resize({width:720,withoutEnlargement:true})
    .webp({quality:90,effort:5}).toFile(output('zhang-zhu-720'));
})().catch(error=>{console.error(error);process.exitCode=1});
