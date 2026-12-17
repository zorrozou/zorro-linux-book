// node tiles.cjs <path to the original JPEG>. Requires sharp 0.34.
// Adjacent strips overlap by 8 pixels for interpolation. Never enlarge the scan.
const sharp = require('sharp');
const fs = require('node:fs');
const path = require('node:path');
const image = fs.readFileSync(process.argv[2]);
const sha = require('node:crypto').createHash('sha1').update(image).digest('hex');
if (sha !== '5adcde2072c563ba48a4f2a8758f2b466e0e540b') throw Error('Unexpected scan, check registration first');
const dest = path.join(__dirname,'../../static/qingming-cloth/assets/detail');
fs.mkdirSync(dest, {recursive:true});
(async () => {
  const {data,info} = await sharp(image).raw().toBuffer({resolveWithObject:true});
  for (let x = 0; x < info.width; x += 1024) {
    const left = Math.max(x-4,0), width = Math.min(info.width,x+1028)-left;
    await sharp(data, {raw:info}).extract({left,top:0,width,height:info.height})
      .webp({quality:96, effort:5, smartSubsample:true})
      .toFile(path.join(dest, (x/1024)+'.webp'));
  }
})();
