// Hold the camera fixed. Measure pigment changes on the real layered
// actors before the lighting pass. A panning shot cannot pass this test.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.argv[2]||'http://127.0.0.1:8786/qingming-cloth/';
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try{
    const p=await browser.newPage({viewport:{width:1280,height:850}});
    const errors=[];
    p.on('pageerror',e=>errors.push(String(e)));
    p.on('console',m=>{if(m.type()==='error'||m.text().includes('gestures unavailable'))errors.push(m.text())});
    await p.goto(new URL('cast.html',base).href);
    await p.waitForSelector('#list button');
    const report=await p.evaluate(async()=>{
      const {rows,layout}=await import('./cast.js'),{catalogue}=await import('./index-data.js');
      const {prepareScene,drawScene}=await import('./scene.js?v=bian2'),{climate}=await import('./air.js?v=bian2');
      const {width,height,list}=layout();
      const ref=new Image();ref.src='./assets/painting.jpg';await ref.decode();
      const [silk,ink]=await Promise.all(['silk','ink'].map(async s=>{
        const img=new Image();img.src='./assets/joint-'+s+'.webp';await img.decode();return img;
      }));
      if([silk,ink].some(img=>img.naturalWidth!==width||img.naturalHeight!==height))throw Error('Stale atlas');
      const source=(c,...args)=>c.drawImage(ref,...args);
      const s=2,w=768,h=768,margin=96;
      const buffer=()=>{const a=new OffscreenCanvas(s*(w+margin*2),s*h);return a.getContext('2d',{willReadFrequently:true})};
      const ground=buffer(),live=buffer();
      const result=[];
      for(let start=0;start<16384;start+=w){
        const items=rows.filter(([x,y,r,,,act])=>x>=start&&x<start+w&&act!=='still')
          .map(row=>({row,peak:0}));
        if(!items.length)continue;
        const v={x:start-margin,y:0,w:w+margin*2,h,zoom:2,t:0,source,scale:s,resolution:1,revision:0};
        const update=climate(v);
        const coords=c=>c.setTransform(s,0,0,s,-v.x*s,0);
        coords(ground);source(ground,v.x,0,v.w,h,v.x,0,v.w,h);prepareScene(ground,v);
        for(let n=0;n<42;n++){
          live.resetTransform();live.drawImage(ground.canvas,0,0);coords(live);
          v.t=(start===4608||start===5376?592:0)+n*.33;update();drawScene(live,v);
          for(const q of items){
            const [x,y,r]=q.row,d=Math.max(3,Math.round(r*1.48*s));
            const data=live.getImageData(Math.round(s*(x-v.x))-d,Math.round(s*y)-d,d*2,d*2).data;
            if(n===0){q.data=data;continue}
            let change=0;
            for(let j=1;j<data.length;j+=4)change+=Math.abs(q.data[j]-data[j]);
            q.peak=Math.max(q.peak,change/(4*d*d));
          }
        }
        for(const {row,peak} of items){
          const [x,y,r,name,,act]=row;
          result.push({x,y,name,act,peak:+peak.toFixed(4)});
        }
      }
      return {frames:42,rows:rows.length,joints:list.length,entries:catalogue.length,
        motion:result.length,quiet:result.filter(i=>i.peak<.2),missing:result.filter(i=>!i.peak)};
    });
    console.log(JSON.stringify(report,null,2));
    assert.deepEqual(report.missing,[]);
    assert.deepEqual(errors,[]);
    assert.equal(await p.locator('#list button').count(),report.entries);
    await p.fill('#term','架下系马');
    assert.equal(await p.locator('#role').textContent(),'架下系马');
    await p.click('#compare');assert.ok(await p.isVisible('#ring'));
    await p.click('#compare');await p.click('#freeze');await p.click('#freeze');
    await p.fill('#term','');
    await p.setViewportSize({width:390,height:844});
    await p.selectOption('#kind','舟船');
    await p.click('#next');await p.click('#prev');
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=390));
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
