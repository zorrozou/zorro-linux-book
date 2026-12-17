// Run with Playwright and the static site served at the supplied URL.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const url=process.argv[2]||'http://127.0.0.1:8786/qingming-cloth/';

(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try {
    const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'no-preference'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(/Shader Error|WebGL: INVALID/.test(m.text()))errors.push(m.text())});
    // Drive time explicitly. Keep the real renderer and asynchronous decoders.
    await page.route('**/scroll.js*',async r=>{
      const response=await r.fetch();
      const body=(await response.text()).replace('requestAnimationFrame(frame);','')
        .replace('frame(performance.now());',`
          let now=1;
          window.tick=(seconds)=>{
            for(let i=0;i<Math.round(seconds*4);i++) frame(now+=250);
            return [view.zoom,view.x,view.y,view.t,camera.center,view.wet];
          };
          window.tourState={view,book,camera};
          frame(now);`);
      await r.fulfill({response,body});
    });
    await page.addInitScript(()=>localStorage.setItem('qingming-cloth:premiere:v1:complete','1'));
    await page.goto(url,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.tick);
    const play=page.locator('#play-scroll'),pano=page.locator('#panorama');
    const step=dt=>page.evaluate(n=>window.tick(n),dt);
    assert.equal(await play.getAttribute('aria-pressed'),'true');
    assert.equal(await pano.getAttribute('aria-pressed'),'false');
    await page.waitForFunction(()=>{
      const {view,book}=tourState, a=view.ahead;
      return a && book.warmed(a.x+a.w*.5,a.w);
    },null,{timeout:25000});
    const close=await step(9);
    assert.ok(Math.abs(close[4]-15583)<150);
    assert(close[0]>4);
    await play.click();
    const paused=await step(1);
    assert.deepEqual(paused.slice(0,3),close.slice(0,3));
    assert(paused[3]>close[3],'Time froze with the camera');
    await play.click();
    const returning=await step(1);
    assert(returning[0]<close[0] && returning[0]>1);
    assert.equal((await step(4))[0],1);
    await pano.click();
    assert.equal(await pano.getAttribute('aria-pressed'),'true');
    for(let i=0;i<6;i++)assert.equal((await step(5))[0],1);
    await pano.click();
    const c=await page.locator('#stage canvas').boundingBox();
    await page.mouse.click(c.x+c.width*.5,c.y+c.height*.5);
    assert.equal(await play.getAttribute('aria-pressed'),'false');
    await page.selectOption('#landmark',{index:11});
    assert.equal((await step(.5))[0],7);
    await play.click();
    const resumed=await step(.25);
    assert(resumed[0]>6 && resumed[0]<7);
    await pano.click();
    assert.equal((await step(5))[0],1);
    await pano.click();
    await step(59);
    const shower=await step(3);
    assert(shower[5]>.05 && shower[0]===1,'Expected panoramic rain');
    await page.selectOption('#landmark',{index:27});
    assert.equal((await step(.25))[0],5.6);
    const places=await page.locator('#landmark option[data-scene]').evaluateAll(all=>all.map(e=>e.value));
    assert.equal(places.length,44);
    assert.equal(await page.locator('#landmark option[data-scene^="seal-"]').count(),16);
    for(const val of places) {
      await page.selectOption('#landmark',{value:val});
      const [zoom,x,y]=await step(.25);
      assert.equal(zoom,Number(val.split(',')[2]));
      assert.ok(Number.isFinite(x+y));
    }
    assert.deepEqual(errors,[]);
    console.log('Guided opening, pause, resume, panoramic mode, handover and rain passed');
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
