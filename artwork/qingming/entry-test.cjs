// Local Chrome regression for the catalogue, transcripts and mobile waiting screen.
// node artwork/qingming/entry-test.cjs http://127.0.0.1:8786/
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.argv[2]||'http://127.0.0.1:8786/';
const mobile={viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true};
const works=['qianli','xishan','fuchun','zaochun','qingming'];
const extra=['/qianli-cloth/notes.html','/qingming-cloth/notes.html','/qingming-cloth/cast.html'];
const errors=[];
function monitor(page){
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400)errors.push(response.url())});
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']});
  try {
    const p=await browser.newPage({...mobile,javaScriptEnabled:false});
    monitor(p);
    const titles=new Set();
    for(const path of ['/paintings/',...works.map(k=>'/'+k+'-cloth/'),...extra]){
      await p.goto(new URL(path,base).href);
      assert.equal(await p.locator('h1').count(),1,path);
      const title=await p.title();
      assert.ok(title && !titles.has(title),path);
      titles.add(title);
      const canonical='https://zorrozou.online'+path;
      assert.equal(await p.locator('link[rel=canonical]').getAttribute('href'),canonical);
      const data=JSON.parse(await p.locator('script[type="application/ld+json"]').textContent());
      assert.equal(data.url,canonical);
      assert.equal(data.description,await p.locator('meta[name=description]').getAttribute('content'));
      assert.equal(data.breadcrumb.itemListElement.at(-1).item,canonical);
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),path);
      if(path==='/paintings/'){
        for(const page of extra)assert.ok(await p.locator('a[href="'+page+'"]').isVisible());
        assert.equal(data.mainEntity.itemListElement.length,works.length);
      }
      if(path.endsWith('cast.html')){
        assert.equal(await p.locator('.walk li').count(),3);
        assert.ok(await p.locator('.bridge').isVisible());
        assert.equal(await p.locator('.content').isVisible(),false);
      }
      if(path==='/qingming-cloth/notes.html'){
        const pictures=await p.locator('.crop img').evaluateAll(list=>list.map(el=>[el.currentSrc,el.naturalWidth,el.alt]));
        assert.equal(pictures.length,17);
        assert.ok(pictures.every(([src,w,alt])=>src.includes('/assets/guide/') && w>0 && alt));
      }
    }
    await p.close();
    console.log('Nine distinct, linked pages and all 17 image crops passed without JavaScript.');
    for(const work of ['qianli','qingming']){
      const page=await browser.newPage(mobile);
      monitor(page);
      const requests=[];
      page.on('request',r=>requests.push(new URL(r.url()).pathname));
      await page.addInitScript(()=>{
        const play=HTMLMediaElement.prototype.play;
        HTMLMediaElement.prototype.play=function(){
          if(!window.gesture)return Promise.reject(new DOMException('test','NotAllowedError'));
          return play.call(this);
        };
        addEventListener('click',()=>{window.gesture=true},true);
      });
      await page.goto(new URL('/'+work+'-cloth/',base).href);
      await page.locator('#begin').waitFor();
      await page.waitForTimeout(800);
      assert.ok(requests.some(r=>r.endsWith('/painting_mobile.jpg')));
      assert.deepEqual(requests.filter(r=>/\/(painting\.jpg|detail\/|joint-|zhang-zhu\.jpg)/.test(r)),[]);
      await page.locator('#begin').click();
      await page.waitForFunction(()=>document.querySelector('audio').currentTime>.5);
      const expected=['painting.jpg'];
      if(work==='qingming')expected.push('joint-ink.webp','joint-silk.webp','zhang-zhu.jpg');
      for(const file of expected)assert.ok(requests.some(r=>r.endsWith('/'+file)),file);
      await page.close();
      console.log(work,'loads its full scan after mobile playback starts.');
    }
    assert.deepEqual(errors,[]);
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
