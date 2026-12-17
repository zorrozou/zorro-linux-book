// Verify physical action on the original painting with a frozen camera.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.argv[2]||'http://127.0.0.1:8692/qianli-cloth/';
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
        .replace("audio.src='./assets/river-song-v2.mp3';","started=true;return;")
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
        for(let i=0;i<16;i++){capture(t);await new Promise(r=>setTimeout(r,70))}
      };
      await settle(7806,328,1,392);
      const light=[393,401.8,404.2,408,425].map(t=>{
        capture(t);
        return [mean(rect(7830,373,128,46)),mean(rect(7668,519,87,37))];
      });
      const motion={};
      for(const [x,y,t,patches] of [
        [6450,461,461,{cascade:[6453,454,3,25],visitors:[6441,470,8,6],rock:[6478,444,7,12]}],
        [6131,565,505,{wheel:[6130,570,7,14],worker:[6129,556,6,4],post:[6145,563,2,12]}],
        [3839,539,549,{net:[3855,547,18,8],fisher:[3827,534,8,5]}],
        [400,330,381,{paper:[400,330,70,40]}]
      ]) {
        await settle(x,y,8,t);
        const refs={};
        for(let i=0;i<18;i++){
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
    assert.ok(light[1][0]>light[0][0]+4 && light[3][1]>light[1][1]+5,'Check cloud break on the river and hillside');
    assert.ok(motion.paper===0,'Sky light on the colophon');
    assert.ok(motion.cascade>motion.rock+1 && motion.wheel>motion.post+1,'Waterfall or wheel is stationary');
    for(const name of ['visitors','fisher','worker','net'])assert.ok(motion[name]>.3,name);
    for(const viewport of [{width:390,height:844},{width:1366,height:820}]) {
      await page.setViewportSize(viewport);
      await page.waitForTimeout(180);
      const missed=await page.evaluate(()=>{
        const points=[[95,15060,66],[208,13795,498],[270,11832,555],[400,7800,352],
          [462,6441,470],[484,6510,592],[515,6131,572],[555,3863,550],[601,1444,580],
          [609,1007,595],[709,367,278]];
        return points.filter(([t,x,y])=>{
          window.testTime=t;q.frame(1000*t);
          const v=q.view;
          return x<v.x+3||x>v.x+v.w-3||y<v.y+3||y>v.y+v.h-3;
        });
      });
      assert.deepEqual(missed,[],JSON.stringify(viewport));
    }
    assert.deepEqual(errors,[]);
    console.log('Flow, wheel, figures, sunlight, inscription and cue framing passed');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
