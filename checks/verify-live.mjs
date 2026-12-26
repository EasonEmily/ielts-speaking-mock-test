import { chromium, webkit } from 'playwright';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const origin = new URL(process.env.SHIPSITE_URL).origin;
const chrome = process.env.SHIPSITE_BROWSER === 'chromium';
const result = {controls:[], realInput:[], overflow:[], consoleErrors:[], failedRequests:[]};
const good=(name,detail)=>result.controls.push({name,ok:true,detail});
const browser=await (chrome?chromium:webkit).launch(chrome?{args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-audio-capture='+path.resolve('public/reader.wav')]}:{});
async function exercise(mobile){
 const viewport=mobile?{width:390,height:844}:{width:1440,height:900};
 const p=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile});
 p.setDefaultTimeout(15000);
 if(mobile)await p.addInitScript(()=>{delete Navigator.prototype.gpu});
 p.on('console',m=>{if(m.type()==='error'&&!/report.only/i.test(m.text()))result.consoleErrors.push(m.text())});
 p.on('pageerror',e=>result.consoleErrors.push(e.message));
 p.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400)result.failedRequests.push(`${r.status()} ${r.url()}`)});
 p.on('requestfailed',r=>{if(r.url().startsWith(origin))result.failedRequests.push(r.url()+' '+r.failure()?.errorText)});
 const width=async()=>{if(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth))result.overflow.push(p.url()+' '+viewport.width)};
 await p.goto(origin+'/');await p.waitForLoadState('networkidle');await width();
 const primary=p.locator('[data-tool-primary]'),file=p.locator('input[type=file]'),rows=p.locator('.practice [data-take]');
 const click=async name=>p.getByRole('button',{name}).click();
 async function upload(filename){await file.setInputFiles(filename);await p.locator('.picked-file').waitFor();await primary.click()}
 async function listen(row){
  const button=row.locator('button'),audio=row.locator('audio'),slider=row.locator('input');
  assert.match(await button.innerText(),/Play/i);await button.click();
  await p.waitForFunction(a=>!a.paused&&a.currentTime>.15,await audio.elementHandle());
  assert.match(await button.innerText(),/Pause/i);
  const box=await slider.boundingBox();await slider.click({position:{x:box.width*.6,y:box.height/2}});
  await slider.press('ArrowRight');assert(await audio.evaluate(a=>a.currentTime/a.duration>.45));
  await button.click();await p.waitForFunction(a=>a.paused,await audio.elementHandle());
  assert.match(await button.innerText(),/Play/i);good(await button.innerText(),'Playback advances, seek by pointer and keyboard, pause');
 }
 if(chrome&&!mobile){
  const m=JSON.parse(readFileSync(process.env.SHIPSITE_FIXTURES,'utf8')),key=m.assignments.find(a=>a.tool==='speak').fixture,f=m.fixtures[key];
  const start=Date.now(),test={tool:'speak',fixtures:[key],ok:false,finished:false,seconds:0,detail:'No result'};result.realInput.push(test);
  await upload(path.join(process.cwd(),m.dir,f.file));await rows.first().waitFor({timeout:480000});
  test.seconds=(Date.now()-start)/1000; test.finished=true;
  await p.waitForFunction(()=>Number.isFinite(document.querySelector('.practice audio').duration));
  const seconds=await rows.first().locator('audio').evaluate(a=>a.duration);test.detail=`${seconds.toFixed(2)}s speech`;assert(Math.abs(seconds-(f.truth?.seconds??137))<2);test.ok=true;
 }else{await upload('public/reader.wav');await rows.first().waitFor()}
 await listen(rows.first());await upload('public/reader.wav');await rows.nth(1).waitFor();
 assert.equal(await rows.count(),2);await width();
 assert(await p.locator('.practice select,.practice [data-tool-primary],.practice .take').evaluateAll(els=>els.every(e=>e.getBoundingClientRect().bottom+scrollY<=innerHeight)));
 await listen(rows.nth(1));good('Two answers','Both players fit and first answer remains');
 await file.setInputFiles('public/reader.wav');await click(/Remove file/);assert.equal(await rows.count(),2);
 await click(/Next prompt/);assert.equal(await rows.count(),0);await click(/Previous/);assert.equal(await rows.count(),2);
 await click(/Next prompt/);await click(/Next prompt/);const prep=p.locator('.question button');await prep.click();await p.waitForTimeout(1250);assert.match(await prep.innerText(),/0:59/);await prep.click();
 await click(/Next prompt/);await click(/Next prompt/);await p.locator('.prompt-controls button').last().click();assert.equal(await rows.count(),2);
 const set=p.locator('select[data-tool-input]');await set.selectOption('skills');assert.equal(await rows.count(),0);good('Prompts','Preparation clock, back, next, restart, change set');
 if(chrome){for(let i=0;i<2;i++){
  await primary.click();await p.getByRole('button',{name:/Stop recording/}).waitFor();await p.waitForTimeout(2500);await primary.click();await rows.nth(i).waitFor();await listen(rows.nth(i));
 }good('Record','Captured both microphone takes')}
 await set.selectOption('places');assert.equal(await rows.count(),2);
 const sample=p.locator('.example');await sample.locator('button.quiet').click();await sample.locator('.take').waitFor();await listen(sample.locator('.take'));await sample.locator('button.quiet').click();assert.equal(await sample.locator('.take').count(),0);
 await p.goto(origin+'/contact/');await p.waitForLoadState('networkidle');await width();
 const form=p.locator('[data-shipsite-contact]');await form.locator('input').fill('qa@example.com');await form.locator('textarea').fill('Development verification: contact storage, no reply needed.');
 const sent=p.waitForResponse(r=>r.url().endsWith('/api/_site/contact'));await form.locator('button').click();assert((await (await sent).json()).ok);await form.locator('[role=status]').filter({hasText:/\S/}).waitFor();assert.equal(await form.locator('textarea').inputValue(),'');good('Contact','Stored and form reset');
 for(const route of ['about','pricing','privacy','refund','cookies','terms']){await p.goto(origin+'/'+route+'/');await p.locator('h1').waitFor();await width()}
 await p.close();
}
try{await exercise(false);if(chrome)await exercise(true)}catch(e){result.controls.push({name:'Visitor flow',ok:false,detail:String(e.stack).slice(0,500)})}finally{await browser.close()}
console.log('VERIFY_LIVE '+JSON.stringify(result));if(result.controls.some(c=>!c.ok)||result.overflow.length||result.consoleErrors.length||result.failedRequests.length)process.exitCode=1;
