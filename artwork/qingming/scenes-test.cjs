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
        .replace("audio.src='./assets/bian-journey.mp3?v=bian2';","started=true;return;")
        .replace('const t=elapsed;','const t=window.testTime;');
      await request.fulfill({response,body});
    });
    await page.goto(base,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>!!window.q);
    const result=await page.evaluate(async()=>{
      const {display,book,view:v,focus,mid,climateStep}=q;
      const {takes,lines}=await import('./program.js?v=bian2');
      const at=(i,f=0)=>takes[i][0]+f*(takes[i][1]-takes[i][0]);
      const line=(i,phrase)=>lines.find(([t,s])=>t>=at(i)&&t<at(i,1)&&s.includes(phrase))[0];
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
      await settle(6760,384,1,at(23)-6);
      const light=[at(23)-6,at(23,.5),at(24)+4].map(t=>{capture(t);return mean(rect(6725,242,118,35))});
      const motion={};
      for(const [x,y,t,patches] of [
        [15584,353,at(5),{train:[15585,355,115,65]}],
        [13785,218,at(7),{willow:[13785,218,90,70]}],
        [10425,165,at(12),{loads:[10425,165,112,75]}],
        [9457,396,at(13)-1,{scull:[9457,389,67,48]}],
        [9644,698,line(15,'哗')-.35,{pour:[9640,716,26,38]}],
        [8374,135,at(17),{spectators:[8351,94,104,52],bridge:[8355,154,52,9]}],
        [8567,148,line(18,'桅杆')-1.5,{spar:[8571,154,38,38]}],
        [7462,438,at(22),{banner:[7464,464,73,37],pole:[7456,386,40,4]}],
        [5830,326,at(24),{wheelwright:[5799,300,34,60]}],
        [2642,472,at(28),{camels:[2642,472,136,80]}],
        [1920,509,at(30),{sedan:[1920,509,100,54]}],
        [1595,366,at(30,.45),{crowd:[1595,366,97,75]}],
        [887,344,at(31),{well:[887,344,80,50]}],
        [196,380,at(38),{margin:[196,380,95,70]}]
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
      const missed=await page.evaluate(async()=>{
        const {takes}=await import('./program.js?v=bian2');
        const points=[
          [1,.4,15939,80],[5,.48,15590,352],[6,.76,15540,453],[7,.57,13178,206],[9,.45,12933,605],
          [10,.29,12010,289],[12,.38,10420,171],[13,.21,9450,385],[13,.76,9354,115],
          [15,.53,9644,716],[16,.6,8355,112],[17,.86,8353,92],[18,.72,8512,215],[19,.35,8387,279],
          [20,.27,8161,106],[22,.45,7262,687],[23,.35,6758,187],[24,.06,5617,591],[24,.46,5808,315],
          [25,.2,5441,111],[25,.36,5346,70],[25,.41,5424,119],[26,.48,4588,305],[27,.41,3548,79],
          [28,.21,3150,497],[28,.69,2641,497],[29,.22,1925,359],[30,.15,1930,431],[30,.4,1919,509],
          [30,.64,1806,408],[31,.35,888,344],[31,.67,679,460],[38,.34,55,686],[39,.27,342,196],
          [39,.52,345,340],[40,.19,152,105],[41,.29,15980,382],[41,.48,15979,533],
          [42,.64,16316,661],[45,.7,15584,344]
        ];
        for(const id of [2,3,4,32,34,36,37]) {
          const [start,end]=takes[id];
          window.testTime=(start+end)/2;q.frame(1000*window.testTime);
          const plate=document.querySelector('.folio');
          if(plate.hidden||plate.width<280||plate.height<280)throw Error('Missing colophon '+id);
        }
        return points.filter(([id,f,x,y])=>{
          const t=takes[id][0]+f*(takes[id][1]-takes[id][0]);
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
