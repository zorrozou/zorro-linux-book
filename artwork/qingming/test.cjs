// Run with NODE_PATH pointing to Playwright and the static directory served at URL.
const assert = require('node:assert/strict');
const {chromium,webkit} = require('playwright');
const base=process.argv[2]||'http://127.0.0.1:8786/qingming-cloth/';
const errors=[];
async function check(browser,mobile){
  const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1440,height:900},
    deviceScaleFactor:mobile?2:1,hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce'});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(/Shader Error|WebGL: INVALID/.test(m.text()))errors.push(m.text())});
  await page.addInitScript(()=>localStorage.setItem('qingming-cloth:premiere:v1:complete','1'));
  await page.goto(base,{waitUntil:'domcontentloaded'});
  const stage=page.locator('#stage'), canvas=stage.locator('canvas');
  const slide=page.locator('#scroll-position'), play=page.locator('#play-scroll');
  const life=page.locator('#animate-scene'), zoom=page.locator('#reset');
  await page.waitForSelector('#stage.interactive',{timeout:20000});
  assert.equal(await play.getAttribute('aria-pressed'),'false');
  assert.equal(await life.getAttribute('aria-pressed'),'false');
  assert.equal(await slide.inputValue(),'0');
  const size=await canvas.boundingBox();
  const x=size.x+size.width*.5,y=size.y+size.height*.5;
  if(mobile){
    if(browser.browserType().name()==='chromium'){
      const session=await page.context().newCDPSession(page);
      const send=(type,pts)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([x,y],i)=>({x,y,id:i+1}))});
      await send('touchStart',[[x-90,y]]);
      await send('touchMove',[[x+40,y]]);await send('touchEnd',[]);
      assert(+await slide.inputValue()>0);
      await page.tap('#touch-mode');
      await send('touchStart',[[x-45,y]]);
      await send('touchMove',[[x+14,y+54]]);
      assert(await stage.evaluate(s=>s.classList.contains('dragging')));
      await send('touchCancel',[]);
      await send('touchStart',[[x-35,y],[x+35,y]]);
      for(let i=0;i<6;i++)await send('touchMove',[[x-35-14*i,y],[x+35+14*i,y]]);
      await send('touchEnd',[]);
      assert(parseFloat(await zoom.textContent())>2);
      await page.tap('#reset');
      await page.tap('#touch-mode');
    }
    await page.touchscreen.tap(x,y);await page.touchscreen.tap(x,y);
    assert.equal(await zoom.textContent(),'2×');
    await page.tap('#reset');
  } else {
    await stage.focus();await page.keyboard.press('End');assert.equal(await slide.inputValue(),'1000');
    await page.keyboard.press('Home');assert.equal(await slide.inputValue(),'0');
    await page.mouse.move(x,y);await page.mouse.wheel(0,320);await page.waitForTimeout(200);
    assert(+await slide.inputValue()>0);
    await page.mouse.down();await page.mouse.move(x+100,y+55,{steps:6});
    assert(await stage.evaluate(s=>s.classList.contains('dragging')));
    await page.mouse.up();
    await page.mouse.dblclick(x-200,y+110);
    assert.equal(await zoom.textContent(),'2×');
    await page.mouse.wheel(0,-80);await page.waitForTimeout(200);
    assert(parseFloat(await zoom.textContent())>2);
    await page.keyboard.press('Escape');
  }
  assert.equal(await zoom.textContent(),'1×');
  for(const expected of ['2×','4×','8×']) {
    await page.click('#larger');assert.equal(await zoom.textContent(),expected);
  }
  assert(await page.locator('#larger').isDisabled());
  await slide.fill('1000');await stage.focus();
  for(let i=0;i<40;i++)await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Home');
  for(let i=0;i<40;i++)await page.keyboard.press('ArrowUp');
  assert.equal(await slide.inputValue(),'0');
  await life.click();assert.equal(await life.getAttribute('aria-pressed'),'true');
  await page.selectOption('#landmark',{index:11});assert.equal(await zoom.textContent(),'7×');
  await page.waitForTimeout(550);
  assert((await page.evaluate(()=>performance.getEntriesByType('resource').some(e=>e.name.includes('/assets/detail/')))));
  const frame=await canvas.screenshot();
  await page.waitForTimeout(500);
  assert(!frame.equals(await canvas.screenshot()),'No scene movement');
  await play.click();
  assert.equal(await zoom.textContent(),'1×');
  const before=await slide.inputValue();
  await page.waitForTimeout(1400);
  assert(+await slide.inputValue()>+before,'No auto scroll');
  await play.click();
  for(const [width,height] of [[320,690],[390,844],[844,390],[768,1024],[1280,720],[1920,1080]]) {
    await page.setViewportSize({width,height});
    await page.waitForTimeout(130);
    const bad=await page.evaluate(()=>[...document.querySelectorAll('button,select,input,canvas,.label-strip')].filter(e=>{
      const b=e.getBoundingClientRect();return b.left<-.5||b.right>innerWidth+1||b.bottom>innerHeight+1;
    }).map(e=>e.id||e.tagName));
    assert.deepEqual(bad,[],JSON.stringify({width,height,bad}));
  }
  console.log(browser.browserType().name(),mobile?'phone':'desktop','gestures, motion, corners, resize and HD requests passed');
  await page.close();
}
(async()=>{
  const engine=process.env.WEBKIT?webkit:chromium;
  const browser=await engine.launch(engine===webkit?{}:{channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try{
    for(const mobile of [false,true])await check(browser,mobile);
    const page=await browser.newPage({javaScriptEnabled:false});
    await page.goto(base,{waitUntil:'domcontentloaded'});
    assert(await page.locator('.fallback').isVisible());
    assert(await page.locator('.full-image').isVisible());
    assert(!(await page.locator('.pan-tools').isVisible()));
    assert.deepEqual(errors,[]);
  } finally {await browser.close()}
})().catch(e=>{console.error(e,errors);process.exitCode=1});
