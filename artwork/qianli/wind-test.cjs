// With Playwright on NODE_PATH, run node wind-test.cjs [page URL].
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const url=process.argv[2]||process.env.URL||'http://127.0.0.1:8692/qianli-cloth/';
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try {
    const page=await browser.newPage({viewport:{width:1600,height:1010}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(/Shader Error|WebGL: INVALID/.test(m.text()))errors.push(m.text())});
    // Freeze the camera and clock. Leave scan decoding, wind and WebGL shaders intact.
    await page.route(/\/(silk|scroll|atlas)\.js\b/,async route=>{
      const response=await route.fetch();
      const body=(await response.text())
        // Hold incident light constant to isolate geometry from cloud shadows.
        .replace('if(living)c.rgb=illumination(p,c.rgb);','')
        .replace('frame(performance.now());','window.test={view,book,display,focus,mid,climateStep};')
        .replace(/(boats|smoke|rain|life)\(ctx,view\);/g,'')
        .replace('return {canvas,resize,render,cloth};',
          'return {canvas,resize,render,cloth,wind:v=>groves.prepare(v,uniforms,false)};')
        .replace('return {request,source,','return {request,source,get loaded(){return fineOpacity===1},');
      await route.fulfill({response,body});
    });
    await page.addInitScript(()=>localStorage.setItem('qianli-cloth:premiere:v1:complete','1'));
    await page.goto(url,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.test);
    for(const [x,y,areas] of [
      [14167,494,{left:[14130,475],right:[14185,478],water:[14215,475],roof:[14214,525]}],
      [11689,522,{bridge:[11685,555],pier:[11741,549]}],
      [15268,448,{village:[15244,473],slope:[15323,444]}]
    ]) {
      const {diff,gust,shift}=await page.evaluate(async ({x,y,areas})=>{
        const {view:v,book,display:{canvas,render,wind},focus,mid,climateStep}=window.test;
        focus(8,mid,{x,y});
        v.scale=canvas.width/v.w;
        const deadline=performance.now()+20000;
        for(book.request(v);!book.loaded;book.request(v)) {
          if(performance.now()>deadline)throw Error('Missing 8× tiles at '+x);
          await new Promise(r=>setTimeout(r,30));
        }
        const ctx=new OffscreenCanvas(canvas.width,canvas.height).getContext('2d');
        function pixels(t){
          v.t=t;climateStep();render(v,.016,true);
          ctx.drawImage(canvas,0,0);
          return ctx.getImageData(0,0,canvas.width,canvas.height).data;
        }
        const a=pixels(11.65),b=pixels(14.65),diff={},gust=[],shift={};
        for(const [name,[cx,cy]] of Object.entries(areas)){
          const col=Math.round((cx-v.x)*v.scale),row=Math.round((cy-v.y)*v.scale);
          function difference(dx) {
            let delta=0;
            for(let j=row-36;j<row+36;j++)for(let i=col-36;i<col+36;i++){
              const k=4*(j*canvas.width+i);
              for(let c=0;c<3;c++)delta+=Math.abs(a[k+4*dx+c]-b[k+c]);
            }
            return delta/(72*72*3);
          }
          diff[name]=difference(0);
          // Match the late frame's crown in the gust frame on both sides of centre.
          if(name==='left'||name==='right') {
            const scores=Array.from({length:81},(_,i)=>difference(i-40));
            shift[name]=scores.indexOf(Math.min(...scores))-40;
          }
        }
        if(areas.left)for(let i=0;i<=140;i++) {
          v.t=8+i/20;climateStep();wind(v);
          gust.push([areas.left,areas.right,[14141,567],[14179,554]].map(p=>v.branchAt(...p).dx));
        }
        return {diff,gust,shift};
      },{x,y,areas});
      console.log('Mean absolute RGB change at 8×',diff);
      for(const [name,d] of Object.entries(diff))
        assert(['left','right'].includes(name)?d>1:d<.1,name+' delta '+d);
      if(gust.length) {
        console.log('Downwind crown displacement (px)',shift);
        assert(shift.left>0&&shift.right>0,'Rendered crowns did not move downwind');
        assert(gust.every(([l,r,u,v])=>l>0&&r>0&&u===0&&v===0),'Wind direction or root drift');
        const peaks=[0,1].map(k=>{
          const series=gust.map(row=>row[k]);
          return series.indexOf(Math.max(...series));
        });
        console.log('Crown peaks (s)',peaks.map(i=>8+i/20));
        assert(peaks[0]>0&&peaks[1]<gust.length-1&&peaks[1]>peaks[0]&&peaks[1]-peaks[0]<10);
      }
    }
    assert.deepEqual(errors,[]);
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
