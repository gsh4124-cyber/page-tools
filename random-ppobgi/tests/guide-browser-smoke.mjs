import { newQaContext } from '../../.github/qa/browser.mjs';
import {chromium,firefox,webkit} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createServer} from 'node:http';

const product=fileURLToPath(new URL('../',import.meta.url)),root=path.join(product,'dist');
const local=process.argv.includes('--local'),output=process.env.GUIDE_TEST_EVIDENCE||path.join(product,'qa_evidence/local-game-contract/guides');
let server,base=process.env.GUIDE_TEST_BASE||'https://random-ppobgi.pages.dev';
if(local){
 server=createServer(async(req,res)=>{
  try{
   const candidate=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://local').pathname));
   if(candidate!==root&&!candidate.startsWith(root+path.sep)){res.writeHead(403).end();return;}
   const file=(await fs.stat(candidate)).isDirectory()?path.join(candidate,'index.html'):candidate;
   res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png'})[path.extname(file)]||'text/plain');
   res.end(await fs.readFile(file));
  }catch{res.writeHead(404).end('Not found');}
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));base=`http://127.0.0.1:${server.address().port}`;
}
await fs.mkdir(output,{recursive:true});
const routes={ladder:'ladder',roulette:'wheel',lots:'lot',pinball:'pinball',race:'race',capsule:'capsule',slot:'slot',bomb:'bomb',team:'team',order:'order',dice:'dice',coin:'coin',yut:'yut','guide/fair-draw':null,'guide/compare':null,'guide/giveaway':null,'guide/fairness-test':null,updates:null,'guide/classroom':'wheel'};
const results=[];
try{
 for(const engine of (process.env.GAME_CONTRACT_ENGINES||'chromium').split(',')){
  const browser=await ({chromium,firefox,webkit})[engine].launch({headless:true});
  try{
   const context=await newQaContext(browser, {viewport:{width:320,height:850},reducedMotion:'reduce'}),page=await context.newPage(),errors=[];
   page.on('pageerror',error=>errors.push(String(error)));
   await context.route(/googlesyndication|doubleclick|adtrafficquality|\/api\/events|supabase\.co/,route=>route.abort());
   for(const width of [320,1280]){
    await page.setViewportSize({width,height:850});
    for(const [route,target] of Object.entries(routes)){
     const response=await page.goto(`${base}/${route}/?qa=1`);assert.equal(response.status(),200);
     assert.equal(await page.locator('h1').count(),1);
     assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'),`https://random-ppobgi.pages.dev/${route}/`);
     assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${route} overflows at ${width}`);
     if(width===320)assert(await page.locator('.table-scroll').evaluateAll(tables=>tables.every(table=>table.scrollWidth<=table.clientWidth+1)),`${route} table needs sideways scrolling`);
     // Visible FAQs must agree with structured search data.
     const documents=await page.locator('script[type="application/ld+json"]').allTextContents();
     for(const document of documents){
      const schema=JSON.parse(document);
      if(schema['@type']==='FAQPage')for(const question of schema.mainEntity){
       assert(await page.locator('dt').filter({hasText:question.name}).count());
       assert((await page.locator('article').innerText()).includes(question.acceptedAnswer.text));
      }
     }
     // Check the article's actual internal destinations, including the real seat app.
     if(width===320){
      const links=await page.locator('main a[href^="/"]').evaluateAll(links=>[...new Set(links.map(a=>new URL(a.href).pathname))]);
      for(const link of links)assert.equal((await context.request.get(base+link)).status(),200,`${route} broken link ${link}`);
     }
     if(engine==='chromium'&&width===320&&['lots','pinball','race','capsule','slot','bomb','guide/fair-draw','guide/classroom','guide/compare','guide/giveaway','guide/fairness-test','updates'].includes(route))await page.screenshot({path:path.join(output,`${route.replaceAll('/','-')}-mobile.png`),fullPage:true});
     if(route==='team'){
      const demo=page.getByRole('button',{name:'12명으로 바로 해보기',exact:true});
      const names=page.getByLabel('참가자 이름',{exact:true});
      const teamCount=page.getByLabel('팀 수 또는 인원 제한',{exact:true});
      const submit=page.getByRole('button',{name:'명단으로 팀 나누기',exact:true});
      const results=page.locator('#team-page-groups');
      const capture=engine==='chromium'&&width===320;
      if(capture){
       await page.setViewportSize({width:480,height:790});
       await page.screenshot({path:path.join(output,'team-demo-before.png')});
       await page.setViewportSize({width,height:850});
      }
      const box=await demo.boundingBox();
      assert(box&&box.height>=44&&box.y+box.height<600,`team example is outside the first screen at ${width}`);
      await submit.click();
      assert.equal(await names.getAttribute('aria-invalid'),'true');
      const participants=['<b>참가자</b>',...Array.from({length:12},(_,index)=>'검수 '+(index+1))];
      const draft=participants.join('\n');
      await names.fill(draft);
      await teamCount.selectOption('4');
      await demo.click();
      assert.equal(new URL(page.url()).pathname,'/team/');
      await results.locator('li').last().waitFor({state:'visible'});
      assert.deepEqual(await results.locator('ul').evaluateAll(lists=>lists.map(list=>list.children.length)),[4,4,4]);
      assert.equal(await names.evaluate(field=>field.value),draft);
      assert.equal(await teamCount.evaluate(field=>field.value),'4');
      if(capture){
       await names.fill('');
       await teamCount.selectOption('3');
       await page.setViewportSize({width:480,height:790});
       await page.evaluate(()=>window.scrollTo(0,0));
       await page.screenshot({path:path.join(output,'team-demo-after.png')});
       await page.setViewportSize({width,height:850});
       await names.fill(draft);
      }
      await teamCount.selectOption('3');
      await submit.click();
      assert.deepEqual(await results.locator('ul').evaluateAll(lists=>lists.map(list=>list.children.length)),[5,4,4]);
      const sortedParticipants=[...participants].sort();
      assert.deepEqual((await results.locator('li').allTextContents()).sort(),sortedParticipants);
      assert.equal(await results.locator('li b').count(),0);
      await teamCount.selectOption('max-size');
      await page.getByLabel('팀당 최대 인원',{exact:true}).fill('3');
      await submit.click();
      assert.deepEqual(await results.locator('ul').evaluateAll(lists=>lists.map(list=>list.children.length)),[3,3,3,2,2]);
      assert.deepEqual((await results.locator('li').allTextContents()).sort(),sortedParticipants);
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
     }
     if(route==='order'){
      const names=page.locator('#order-participants');
      const draw=page.getByRole('button',{name:'순서 섞기',exact:true});
      const rows=page.locator('#order-list li');
      await draw.click();
      assert.equal(await names.getAttribute('aria-invalid'),'true');
      const roster='가람, 나래\n가람\n<b>다온</b>';
      await names.fill(roster);
      await page.locator('#order-example').click();
      assert.equal(await names.inputValue(),roster);
      assert.equal(await rows.count(),3);
      await draw.click();
      assert.deepEqual((await rows.allTextContents()).sort(),['가람','나래','가람','<b>다온</b>'].sort());
      assert.equal(await rows.locator('b').count(),0);
      const original = await rows.allTextContents();
      await page.locator('#order-done').click();
      await page.locator('#order-later').click();
      assert.deepEqual(await rows.allTextContents(),[original[0],original[2],original[3],original[1]]);
      assert.equal(await page.locator('#order-list .finished').count(),1);
      assert.ok((await page.locator('#order-record').inputValue()).includes('[완료] '+original[0]));
      await page.locator('#order-undo').click();
      assert.deepEqual(await rows.allTextContents(),original);
      await page.locator('#order-undo').click();
      assert.equal(await page.locator('#order-list .finished').count(),0);
      await names.fill('가람');
      assert.equal(await rows.count(),0);
     }
     if(route==='guide/classroom'){
      const start=page.getByRole('link',{name:'발표자 뽑기 시작',exact:true});
      assert.equal(await page.locator('h1').innerText(),'수업 발표자 랜덤 뽑기');
      assert.equal(await start.getAttribute('href'),'/#wheel');
      const box=await start.boundingBox();
      assert(box&&box.y>=0&&box.y+box.height<=850&&box.height>=44,`classroom start link is outside the first screen at ${width}`);
     }
     if(target&&width===320){
      await page.locator('article a.button').first().click();
      // The deferred tool entry can finish after the game core is ready.
      if(['ladder','wheel','lot','pinball','race','capsule','slot','bomb'].includes(target)){
       await page.locator(`.methods [data-method="${target}"][aria-checked="true"]`).waitFor({state:'visible',timeout:10000});
       if(target==='lot'){
        assert(!(await page.locator('#inputTabs').isVisible()));
        await page.locator('#totalPeople').fill('8');await page.locator('#totalPeople').dispatchEvent('input');
        await page.locator('#pickCount').fill('2');await page.locator('#pickCount').dispatchEvent('input');
        await page.locator('#pickBtn').click();assert.equal(await page.locator('.paper-lot').count(),8);
        await page.locator('#showAllBtn').click();assert.equal(await page.locator('.paper-lot.win').count(),2);
        assert(!(await page.locator('#excludeBtn').isVisible()));
       }
      }else{
       await page.locator(`#gameTools [data-tool="${target}"][aria-selected="true"]`).waitFor({state:'visible',timeout:10000});
       assert.equal(await page.locator('#showTools').getAttribute('aria-pressed'),'true');
       assert(await page.locator(`[data-panel="${target}"]`).isVisible());
      }
     }
     results.push({engine,route,width,pass:true});
    }
   }
   // The home page opens on the wheel, and each example must fill in its tool.
   await page.setViewportSize({width:390,height:844});
   await page.goto(`${base}/?qa=1`);
   const selected=page.locator('.methods [aria-checked="true"]');
   assert.equal(await selected.getAttribute('data-method'),'wheel');
   await page.locator('[data-example="number"]').click();
   await page.locator('.methods [data-method="lot"][aria-checked="true"]').waitFor({timeout:10000});
   assert.equal(await page.locator('#totalPeople').inputValue(),'30');
   assert.equal(await page.locator('#pickCount').inputValue(),'3');
   await page.locator('#resetBtn').click();
   assert.equal(await selected.getAttribute('data-method'),'wheel');
   await page.locator('[data-example="order"]').click();
   await page.locator('[data-panel="order"]').waitFor({state:'visible',timeout:10000});
   assert.equal(await page.locator('#orderNames').inputValue(),'가람\n나래\n다온');
   await page.goto(`${base}/number/?qa=1`);
   assert.equal(await page.locator('.hero p').innerText(),'당첨 번호와 예비 순번을 한 번에 정하고 추첨 기록을 복사하세요.');
   results.push({engine,phase:'home-examples',pass:true});
   for(const lang of ['ko','en','ar']){
    await page.setViewportSize({width:320,height:850});
    await page.goto(`${base}/${lang==='ko'?'':lang+'/'}?qa=1`);
    if(lang!=='ko')await page.waitForFunction(()=>window.__RANDOM_PICKER_I18N_READY__);
    const help=page.locator('[data-guide-link]');
    assert(await help.isVisible());
    assert(await page.locator('.hero p').isVisible());
    if(lang!=='ko')assert.equal(await help.innerText(),await page.evaluate(lang=>window.RandomPickerLocales[lang].footer.guide,lang));
    const box=await help.boundingBox();assert(box.height>=44);assert(box.x>=0&&box.x+box.width<=321);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    if(engine==='chromium')await page.screenshot({path:path.join(output,`help-${lang}-mobile.png`)});
    await help.click();assert.equal(new URL(page.url()).pathname,'/guide/');
    if(lang!=='ko')assert.equal(new URL(page.url()).searchParams.get('lang'),lang);
    results.push({engine,phase:'help-entry',lang,pass:true});
   }
   assert.deepEqual(errors,[]);await context.close();
  }finally{await browser.close();}
 }
 await fs.writeFile(path.join(output,'results.json'),JSON.stringify(results,null,2));
 console.log(`Guide browser checks passed: ${results.length}`);
}finally{if(server)await new Promise(resolve=>server.close(resolve));}
