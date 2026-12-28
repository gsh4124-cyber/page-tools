const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const script = fs.readFileSync(require.resolve('../tools/ai-entry.js'),'utf8');
const sites = ['random-ppobgi.pages.dev','bible-reader-1iz.pages.dev','pc-checkup.pages.dev','gsh4124-cyber.github.io'];
function visit({hostname=sites[0],referrer='https://chatgpt.com/?q=secret',search='',type='navigate',navigator={}}={}) {
  const calls = [];
  const window = {};
  window.top=window;
  const context = vm.createContext({window,URL,URLSearchParams,navigator:{userAgent:'browser',...navigator},
    location:{protocol:'https:',hostname,search},document:{referrer},
    performance:{getEntriesByType:()=>[{type}]},fetch:async (...args)=>calls.push(args)});
  for(let i=0;i<2;i++) vm.runInContext(script,context);
  return calls;
}
test('one minimal request per entry on all four sites, including a second document load',()=>{
  for(const hostname of sites){
    const calls=visit({hostname,search:'?utm_source=claude&q=secret'});
    assert.equal(calls.length,1);
    const [url,options]=calls[0];
    assert.equal(new URL(url).search,'?event=ai_entry');
    assert.equal(options.body,'chatgpt');
    assert.equal(options.credentials,'omit');
    assert.equal(options.referrerPolicy,'no-referrer');
    assert.ok(!JSON.stringify(calls).includes('secret'));
  }
});
test('match service domains and tagged links without referrers',()=>{
  for(const [domain,key] of [['www.perplexity.ai','perplexity'],['claude.ai','claude'],['gemini.google.com','gemini'],['copilot.microsoft.com','copilot'],['grok.com','grok'],['chat.openai.com','chatgpt']]){
    assert.equal(visit({referrer:'https://'+domain})[0][1].body,key);
    assert.equal(visit({referrer:'',search:'?utm_source='+key})[0][1].body,key);
  }
});
test('skip internal, QA, private, unrelated, spoofed and history visits',()=>{
  for(const opts of [{hostname:'localhost'},{referrer:''},{referrer:'https://notchatgpt.com'},{referrer:'https://chatgpt.com.example.org'},
    {type:'reload'},{type:'back_forward'},{search:'?qa=1'},{search:'?code=secret'},{navigator:{webdriver:true}},
    {navigator:{globalPrivacyControl:true}},{navigator:{userAgent:'Googlebot'}},{referrer:'https://google.com'},
    {referrer:'https://'+sites[0],search:'?utm_source=chatgpt'}])assert.equal(visit(opts).length,0);
});
