// Verify physical action on the original painting with a frozen camera.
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
    await page.route(/\/(scroll|premiere)\.js\b/,async request=>{
      const response=await request.fetch(),src=await response.text();
      const body=src.replace('requestAnimationFrame(frame);','')
        .replace('frame(performance.now());','window.q={view,display,book,focus,mid,climateStep,frame};')
        .replace("audio.src='./assets/bian-journey.mp3';","started=true;return;")
        .replace('const t=elapsed;','const t=window.testTime;');
      await request.fulfill({response,body});
    });
    await page.goto(base,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>!!window.q);
    const result=await page.evaluate(async()=>{
      const {display,book,view:v,focus,mid,climateStep}=q;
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
      const mean=a=>{
        let sum=0;for(let i=1;i<a.length;i+=4)sum+=a[i];
        return sum/(a.length/4);
      };
      const settle=async(x,y,z,t)=>{
        focus(z,mid,{x,y});
        for(let i=0;i<9;i++){capture(t);await new Promise(r=>setTimeout(r,70))}
      };
      v.screening=true;
      await settle(6760,384,1,521);
      const light=[522,541,566].map(t=>{capture(t);return mean(rect(6725,242,118,35))});
      const motion={};
      for(const [x,y,t,patches] of [
        [15584,353,18,{train:[15585,355,115,65]}],
        [13785,218,99,{willow:[13785,218,90,70]}],
        [10425,165,247,{loads:[10425,165,112,75]}],
        [9457,396,290,{scull:[9457,389,67,48]}],
        [9644,698,347,{pour:[9640,716,26,38]}],
        [8374,135,391,{spectators:[8351,94,104,52],bridge:[8355,154,52,9]}],
        [8567,148,408,{spar:[8571,154,38,38]}],
        [7462,438,475,{banner:[7464,464,73,37],pole:[7456,386,40,4]}],
        [5830,326,575,{wheelwright:[5799,300,34,60]}],
        [2642,472,666,{camels:[2642,472,136,80]}],
        [1920,509,740,{sedan:[1920,509,100,54]}],
        [1595,366,755,{crowd:[1595,366,97,75]}],
        [887,344,821,{well:[887,344,80,50]}],
        [196,380,205,{margin:[196,380,95,70]}]
      ]) {
        await settle(x,y,8,t);
        const refs={};
        for(let i=0;i<14;i++){
          capture(t+i*.39);
          for(const [name,patch] of Object.entries(patches)){
            const pixels=rect(...patch);
            if(!i){refs[name]=pixels;motion[name]=0;continue}
            let delta=0;
            for(let k=1;k<pixels.length;k+=4)delta+=Math.abs(pixels[k]-refs[name][k]);
            motion[name]=Math.max(motion[name],delta/(pixels.length/4));
          }
        }
      }
      return {light,motion};
    });
    console.log(result);
    const {light,motion}=result;
    assert.ok(light[1]<light[0]-2 && light[1]<light[2]-2,'Shower on the river bend');
    assert.ok(motion.margin===0,'Light on the unpainted mounting');
    for(const name of Object.keys(motion)){
      if(['margin','bridge','pole'].includes(name))continue;
      assert.ok(motion[name]>.38,'Inactive '+name);
    }
    assert.ok(motion.spectators>motion.bridge+1,'Bridge timber must be stable');
    assert.ok(motion.banner>motion.pole+.5,'Fixed crossbar under a moving banner');
    for(const viewport of [{width:390,height:844},{width:1366,height:820}]) {
      await page.setViewportSize(viewport);
      await page.waitForTimeout(180);
      const missed=await page.evaluate(()=>{
        const points=[[23,15594,352],[69,15540,453],[121,13178,206],[136,12933,605],
          [180,12010,289],[250,10420,171],[279,9741,451],[294,9450,385],[310,9354,115],
          [350,9644,716],[369,8355,112],[393,8353,92],[410,8512,215],[423,8387,279],
          [439,8161,106],[493,7789,435],[517,7262,687],[530,6822,570],[542,6758,187],
          [562,5697,578],[580,5808,315],[594,5441,111],[596,5346,70],[598,5424,119],[606,4588,305],[635,2942,103],[652,3150,497],
          [668,2641,497],[711,1925,359],[744,1930,431],[746,1919,509],[748,1806,408],[763,1594,364],[791,1529,173],
          [829,888,344],[845,679,460],[865,9644,697],[916,15584,344]];
        return points.filter(([t,x,y])=>{
          window.testTime=t;q.frame(1000*t);
          const v=q.view;
          return x<v.x+3||x>v.x+v.w-3||y<v.y+3||y>v.y+v.h-3;
        });
      });
      assert.deepEqual(missed,[],JSON.stringify(viewport));
    }
    assert.deepEqual(errors,[]);
    console.log('Actions, still edges, weather and shot framing passed');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
