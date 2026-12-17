// With Playwright on NODE_PATH, run node water-test.cjs [page URL].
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
    // Freeze the camera. Omit canvas actors so hulls, wakes and rain cannot
    // make still water pass. Keep the actual scan, climate and WebGL passes.
    let omitted=0;
    await page.route(/\/(scroll|silk|atlas)\.js\b/,async route=>{
      const response=await route.fetch();
      const body=(await response.text())
        // Hold incident light constant to isolate geometry from cloud shadows.
        .replace('if(living)c.rgb=illumination(p,c.rgb);','')
        .replace('frame(performance.now());','window.test={view,book,display,focus,mid,climateStep};')
        .replace(/(boats|smoke|life|rain)\(ctx,view\);/g,()=>{omitted++;return ''})
        .replace('return {request,source,','return {request,source,get loaded(){return fineOpacity===1},');
      await route.fulfill({response,body});
    });
    await page.addInitScript(()=>localStorage.setItem('qianli-cloth:premiere:v1:complete','1'));
    await page.goto(url,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.test);
    assert.equal(omitted,4,'Could not isolate the background shader');
    // Camera, time, then crop centres and dimensions in registered art pixels.
    for(const [x,y,z,t,areas] of [
      [8912,590,8,2.1,{water:[8930,568,42,17]}],
      [11840,567,6,7,{water:[11815,604,48,12],pier:[11826,545,11,8],roof:[11810,530,13,4]}],
      [8870,546,3,11,{water:[8870,546,128,36],boulder:[8740,476,22,12]}],
      [3764,532,8,12,{reed:[3768,540,20,6],roots:[3768,551,22,3],bank:[3714,532,15,6]}],
      [3764,532,3,12,{reed:[3768,540,20,6],roots:[3768,551,22,3],bank:[3714,532,15,6]}],
      [7106,554,6,8,{bamboo:[7112,532,11,7],stone:[7064,540,8,6]}],
      [1474,590,8,12,{grass:[1427,605,11,6],ground:[1427,613,11,3]}]
    ]) {
      const stats=await page.evaluate(async ({x,y,z,t,areas})=>{
        const {view:v,book,display:{canvas,render},focus,mid,climateStep}=window.test;
        focus(z,mid,{x,y});
        v.scale=canvas.width/v.w;
        const deadline=performance.now()+20000;
        for(book.request(v);!book.loaded;book.request(v)) {
          if(performance.now()>deadline)throw Error('Missing fine tiles at '+x);
          await new Promise(r=>setTimeout(r,30));
        }
        const ctx=new OffscreenCanvas(canvas.width,canvas.height).getContext('2d',{willReadFrequently:true});
        function sample(time) {
          v.t=time;climateStep();render(v,.016,true);
          ctx.drawImage(canvas,0,0);
          const pixels={};
          for(const [name,[cx,cy,w,h]] of Object.entries(areas)){
            const col=(cx-w/2-v.x)*v.scale,row=(cy-h/2-v.y)*v.scale;
            pixels[name]=ctx.getImageData(col,row,w*v.scale,h*v.scale).data;
          }
          return pixels;
        }
        const a=sample(t),b=sample(t+3),result={};
        for(const name in a) {
          let total=0,bias=0,active=0;
          const n=a[name].length/4;
          for(let i=1;i<4*n;i+=4) {
            const d=a[name][i]-b[name][i]; // Green channel carries the strongest ink response.
            total+=Math.abs(d);bias+=d;
            if(Math.abs(d)>=3)active++;
          }
          result[name]={mean:total/n,bias:bias/n,fraction:active/n};
        }
        return result;
      },{x,y,z,t,areas});
      for(const [name,{mean,bias,fraction}] of Object.entries(stats)) {
        const label=x+' at '+z+'× '+name+' change '+mean.toFixed(2)+', bias '+bias.toFixed(2)+', active '+(fraction*100).toFixed(1)+'%';
        console.log(label);
        // Require distributed motion without a uniform brightness shift.
        if(name==='water')assert(mean>.55 && mean<6 && fraction>.08 && Math.abs(bias)<.25*mean,label);
        else if(['reed','grass','bamboo'].includes(name))assert(mean>.5 && fraction>.06,label);
        else assert(mean<.06,label);
      }
    }
    assert.deepEqual(errors,[]);
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
