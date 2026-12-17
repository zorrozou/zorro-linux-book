// Exercise the printed companion and the route back to the original silk.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.argv[2]||'http://127.0.0.1:8786/qingming-cloth/';
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try {
    const p=await browser.newPage();
    const errors=[];
    p.on('pageerror',e=>errors.push(String(e)));
    p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
    await p.addInitScript(()=>localStorage.setItem('qingming-cloth:premiere:v1:complete','1'));
    await p.goto(new URL('notes.html',base).href);
    const report=await p.evaluate(async()=>{
      const {sections,duration,lines}=await import('./program.js?v=bian2');
      const chapters=Array.from(document.querySelectorAll('article.chapter'));
      const plain=s=>s.replace(/[，。！？、\s「」《》]/g,'');
      const mismatches=chapters.map((chapter,i)=>{
        const spoken=lines.filter(([t])=>t>=sections[i][0]&&t<(sections[i+1]?.[0]??duration))
          .map(([,row])=>row).join('');
        const printed=[...chapter.querySelectorAll('div > p')].map(node=>node.innerText).join('');
        const time=chapter.querySelector('time').getAttribute('datetime');
        return plain(printed)===plain(spoken) && chapter.querySelector('h3').textContent===sections[i][1]
          && time==='PT'+Math.round(sections[i][0])+'S'?null:i+1;
      }).filter(Boolean);
      return {mismatches,chapters:chapters.length,
        anchors:[...document.querySelectorAll('a[href^="#"]')].filter(a=>!document.getElementById(a.hash.slice(1))).map(a=>a.hash),
        spots:[...document.querySelectorAll('.ink a.spot')].map(a=>a.hash.slice(1))};
    });
    assert.equal(report.chapters,14);
    assert.deepEqual(report.mismatches,[]);
    assert.deepEqual(report.anchors,[]);
    assert.equal(new Set(report.spots).size,16);
    for(const width of [1280,390,320]){
      await p.setViewportSize({width,height:780});
      assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
    }
    await p.locator('#seal9 a.spot').click();
    await p.waitForSelector('#stage.interactive');
    const places=await p.locator('option[data-scene^="seal-"]').evaluateAll(els=>els.map(e=>e.dataset.scene));
    assert.deepEqual(places,report.spots);
    assert.ok(await p.locator('#reset').textContent()!=='1×');
    assert.equal(await p.locator('#play-scroll').getAttribute('aria-pressed'),'false');
    assert.deepEqual(errors,[]);
    console.log('All 14 chapters agree with the spoken text and times. The 16 impressions link back to the painting.');
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
