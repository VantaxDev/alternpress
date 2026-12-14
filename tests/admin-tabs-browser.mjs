// Offline browser fixture, using production editor JS. No login or HTTP.
import {execFileSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,copyFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const dir=mkdtempSync(join(tmpdir(),'alternpress-tabs-'));
let total=0;
try {
 copyFileSync(process.env.ADMIN_JS || new URL('../assets/admin.js',import.meta.url),join(dir,'admin.js'));
 for(const languages of [['it','en'],['it','en','de'],['en']]) {
  const html=`<!doctype html><meta charset="utf-8"><body data-ui="en"><form data-editor>
  <div role="tablist">${languages.map(l=>`<button type="button" role="tab" data-tab="${l}">${l}</button>`).join('')}</div>
  ${languages.map(l=>`<section data-panel="${l}"><textarea>${l} unchanged</textarea></section>`).join('')}
  </form><pre id="result">PENDING</pre><script src="admin.js"></script><script>
  let checks=0; const tabs=[...document.querySelectorAll('[data-tab]')];
  const panels=[...document.querySelectorAll('[data-panel]')];
  function check(ok,label){if(!ok)throw Error(label);checks++;}
  function state(index){tabs.forEach((t,i)=>{check(t.getAttribute('aria-selected')===String(i===index),'aria');check(t.tabIndex===(i===index?0:-1),'tab stop');check(panels[i].hidden===(i!==index),'panel');});}
  function key(k,index){const e=new KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true});document.activeElement.dispatchEvent(e);check(e.defaultPrevented,'handled '+k);check(document.activeElement===tabs[index],'focus '+k);state(index);}
  try {const initial=tabs.findIndex(t=>t.dataset.tab==='en');state(initial);tabs[initial].focus();
  key('Home',0);key('End',tabs.length-1);key('ArrowRight',0);key('ArrowLeft',tabs.length-1);
  key('Home',0);const e=new KeyboardEvent('keydown',{key:'PageDown',bubbles:true,cancelable:true});tabs[0].dispatchEvent(e);check(!e.defaultPrevented,'unrelated key');state(0);
  tabs[tabs.length-1].click();state(tabs.length-1);
  check([...document.querySelectorAll('textarea')].every((t,i)=>t.value===tabs[i].dataset.tab+' unchanged'),'content retained');
  check(!document.querySelector('[data-save-status]'),'no save UI required');
  document.getElementById('result').textContent='PASS '+checks;
  }catch(e){document.getElementById('result').textContent='FAIL '+e.message;}
  </script>`;
  const file=join(dir,'test.html');writeFileSync(file,html);
  const out=execFileSync(process.env.CHROMIUM||'chromium',['--headless','--no-sandbox','--disable-gpu','--disable-background-networking',`--user-data-dir=${join(dir,'profile'+languages.length)}`,'--dump-dom',pathToFileURL(file).href],{encoding:'utf8',stdio:['ignore','pipe','pipe']});
  const match=out.match(/id="result">PASS (\d+)/);if(!match)throw Error(out.match(/id="result">[^<]*/)?.[0]||out);
  total+=Number(match[1]);console.log(languages.join('/')+': PASS '+match[1]);
 }
 console.log('PASS '+total+' browser assertions');
} finally {rmSync(dir,{recursive:true,force:true});}
