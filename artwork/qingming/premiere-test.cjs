// Use a fresh context. Exercise the real MP3 from beginning to end, with no
// time jumps. Test-only accelerated playback keeps the regression run short.
const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const url=process.argv[2]||'http://127.0.0.1:8786/qingming-cloth/';
const marker='qingming-cloth:premiere:v1:complete';
const isWebkit=!!process.env.WEBKIT;
const tag=isWebkit?'webkit':'chromium';
(async()=>{
  const browser=await (isWebkit?webkit:chromium).launch(isWebkit?{}:{
    channel:'chrome',args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']
  });
  try {
    const page=await browser.newPage(isWebkit?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:
      {viewport:{width:1270,height:780}});
    const errors=[];
    page.on('pageerror',e=>errors.push(String(e)));
    page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
    // Exercise a real play() rejection followed by a trusted user gesture.
    await page.addInitScript(()=>{
      const native=HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play=function(){
        if(!window.gesture)return Promise.reject(new DOMException('test','NotAllowedError'));
        return native.call(this);
      };
      addEventListener('click',()=>{window.gesture=true},true);
    });
    const audio=page.locator('#soundtrack'),begin=page.locator('#begin'),tools=page.locator('.pan-tools');
    const state=()=>audio.evaluate(a=>[a.currentTime,a.duration,a.paused,a.ended,a.playbackRate]);
    const saved=()=>page.evaluate(name=>localStorage.getItem(name),marker);
    await page.goto(url+'#bridge',{waitUntil:'domcontentloaded'});
    for(let visit=0;visit<2;visit++){
      await begin.waitFor({timeout:30000});
      assert.equal(await tools.isVisible(),false);
      assert.equal(await saved(),null);
      await begin.click();
      await page.waitForFunction(()=>document.querySelector('audio').currentTime>.3,null,{timeout:30000});
      if(!visit)await page.reload({waitUntil:'domcontentloaded'});
    }
    assert.equal(await page.locator('#stage').evaluate(s=>s.inert),true);
    assert.equal(await page.locator('button:visible, a:visible, input:visible, select:visible').count(),0);
    const total=(await state())[1];
    assert.ok(total>500 && total<600);
    await page.keyboard.press('Escape');
    await page.keyboard.press('End');
    await page.mouse.dblclick(300,360);
    if(isWebkit)await page.touchscreen.tap(155,430);
    else await page.mouse.wheel(0,1200);
    await page.evaluate(()=>{location.hash='village'});
    await audio.evaluate(a=>{a.currentTime=a.duration-3});
    await page.waitForTimeout(700);
    assert.ok((await state())[0]<20,JSON.stringify(await state()));
    assert.equal(await saved(),null);
    await page.evaluate(()=>{
      Object.defineProperty(document,'hidden',{value:true,configurable:true});
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await page.waitForTimeout(150);
    const frozen=(await state())[0];
    await page.waitForTimeout(320);
    assert.ok(Math.abs((await state())[0]-frozen)<.1);
    await page.evaluate(()=>{
      delete document.hidden;
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await page.waitForTimeout(350);
    if(await begin.isVisible())await begin.click();
    await page.waitForFunction(()=>!document.querySelector('audio').paused);
    await audio.evaluate((a,speed)=>a.playbackRate=speed,isWebkit?8:12);
    console.log(tag,'locked during playback, resume and seek guards passed',await state());
    await page.waitForFunction(()=>document.querySelector('audio').currentTime>document.querySelector('audio').duration/2,null,{timeout:140000});
    assert.equal(await tools.isVisible(),false);
    assert.equal(await saved(),null);
    console.log(tag,'midpoint',await state(),await page.locator('#speech').textContent());
    await page.waitForFunction(()=>document.querySelector('audio').ended,null,{timeout:165000});
    console.log(tag,'ended',await state());
    await tools.waitFor({timeout:5000});
    assert.equal(await saved(),'1');
    assert.equal(await page.locator('#stage').evaluate(s=>s.inert),false);
    await page.locator('#larger').click();
    await page.reload({waitUntil:'domcontentloaded'});
    await tools.waitFor();
    assert.equal(await page.locator('.film-text').isVisible(),false);
    assert.equal(await audio.getAttribute('src'),null);
    await page.locator('#replay').click();
    await page.waitForFunction(()=>document.querySelector('audio').currentTime>.05);
    assert.equal(await tools.isVisible(),false);
    assert.deepEqual(errors,[]);
    console.log(tag,'complete, return visit, hash, controls and replay passed');
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
