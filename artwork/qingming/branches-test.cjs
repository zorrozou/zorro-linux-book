// Hold the camera still. Strip out lighting and the people/boat overlay in
// this browser only. Measure wind response and nearby fixed ink separately.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.argv[2]||'http://127.0.0.1:8786/qingming-cloth/';
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try {
    const page=await browser.newPage({viewport:{width:1224,height:808}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(/Shader Error|WebGL: INVALID/.test(m.text()))errors.push(m.text())});
    await page.route(/\/(scroll|premiere|silk)\.js\b/,async request=>{
      const response=await request.fetch(),src=await response.text();
      const body=src.replace("if(living)c.rgb=illumination(p,c.rgb);","")
        .replace("drawScene(ctx,view);","")
        .replace('requestAnimationFrame(frame);','')
        .replace('frame(performance.now());','window.q={view,display,book,focus,mid,climateStep,frame};')
        .replace("audio.src='./assets/bian-journey.mp3?v=bian2';","started=true;return;")
        .replace('const t=elapsed;','const t=window.testTime;');
      await request.fulfill({response,body});
    });
    await page.goto(base,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>!!window.q);
    const result=await page.evaluate(async()=>{
      const {display,view:v,focus,mid,climateStep}=q;
      if(display.flat)throw Error('Unexpected fallback');
      const {canvas,render}=display;
      const out=new OffscreenCanvas(canvas.width,canvas.height);
      const ctx=out.getContext('2d',{willReadFrequently:true});
      const capture=(time,live=true)=>{
        v.t=time;climateStep();render(v,.016,live);
        ctx.drawImage(canvas,0,0);
      };
      const rect=(x,y,w,h)=>{
        const x0=Math.round((x-w/2-v.x)*canvas.width/v.w),y0=Math.round((y-h/2-v.y)*canvas.height/v.h);
        return ctx.getImageData(x0,y0,Math.max(1,Math.round(w*canvas.width/v.w)),Math.max(1,Math.round(h*canvas.height/v.h))).data;
      };
      const {stands}=await import('./flora.js');
      const c=stands.flatMap(([name,,,a])=>a.map(([x,y,w,h])=>({name,x,y,w:Math.min(w,90),h:Math.min(h,85),score:0})));
      const guards=[
        ['farmhouse eave',14865,331,47,14],
        ['sedan',13174,210,21,16],
        ['first rower',9424,372,14,24],
        ['tiles',6120,302,43,32],
        ['red seal',3546,83,59,56]
      ].map(([name,x,y,w,h])=>({name,x,y,w,h,score:0}));
      const windows=c.concat(guards);
      for(let i=0;i<16384;i+=830){
        const batch=windows.filter(o=>o.x>=i&&o.x<i+830);
        if(!batch.length)continue;
        focus(1,mid,{x:i+415,y:384});
        capture(0);
        for(let j=0;j<14;j++){
          capture(1.5*j);
          for(const o of batch){
            const data=rect(o.x,o.y,o.w,o.h);
            if(!j){o.first=data;continue}
            let d=0;
            for(let k=1;k<data.length;k+=4)d+=Math.abs(data[k]-o.first[k]);
            o.score=Math.max(o.score,d/(data.length/4));
          }
        }
      }
      return {tested:c.length,controls:guards.map(o=>[o.name,o.score]),
        groups:stands.map(([name])=>[name,Math.max(...c.filter(a=>a.name===name).map(a=>a.score))]),
        noSignal:c.filter(a=>a.score<=.0001).map(a=>[a.x,a.y,a.name])};
    });
    console.log(result);
    assert.deepEqual(errors,[]);
    assert.deepEqual(result.noSignal,[]);
    assert.ok(result.controls.every(([,v])=>v===0));
    assert.ok(result.groups.every(([,v])=>v>.01));
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
