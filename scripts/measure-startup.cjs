// Dependency-free Chrome DevTools startup benchmark. Use a dedicated headless profile.
// Start Chrome with --headless=new --remote-debugging-port=9333 --user-data-dir=<project>/.perf/chrome
// node scripts/measure-startup.cjs before|after
const fs = require('node:fs');
const pause = ms => new Promise(resolve => setTimeout(resolve,ms));
(async () => {
  const target = await (await fetch('http://127.0.0.1:9333/json/new?about:blank',{method:'PUT'})).json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise(resolve=>ws.addEventListener('open',resolve,{once:true}));
  let sequence=0; const waiting=new Map();
  ws.addEventListener('message',e=>{const m=JSON.parse(e.data); if(m.id) {const p=waiting.get(m.id); waiting.delete(m.id); m.error ? p.reject(new Error(JSON.stringify(m.error))) : p.resolve(m.result);}});
  const call=(method,params={})=>new Promise((resolve,reject)=>{const id=++sequence;waiting.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}));});
  const evaluate=async expression=>(await call('Runtime.evaluate',{expression,returnByValue:true})).result.value;
  try {
    await call('Page.enable');await call('Network.enable');await call('Performance.enable');
    const rows=[];
    for (const profile of ['new','returning']) {
      const injected = await call('Page.addScriptToEvaluateOnNewDocument',{source:`
        if (location.origin === 'http://localhost:3000') {
          localStorage.clear();
          ${profile === 'returning' ? `localStorage.setItem('shramsaathi.demo.v1',JSON.stringify({version:1,activeId:'perf',workers:[{id:'perf',full_name:'Demo Performance',preferred_language:'English'}],jobs:[],logs:[],advances:[],extras:[]})); localStorage.setItem('shram_saathi_language','en');` : ''}
          window.__startup={storage:[],longTasks:[],ready:0};
          for(const method of ['getItem','setItem']) {const original=Storage.prototype[method]; Storage.prototype[method]=function(...args){const start=performance.now();try{return original.apply(this,args);}finally{window.__startup.storage.push({method,key:args[0],start,duration:performance.now()-start});}};}
          new PerformanceObserver(list=>window.__startup.longTasks.push(...list.getEntries().map(e=>({start:e.startTime,duration:e.duration})))).observe({type:'longtask',buffered:true});
          const observer=new MutationObserver(()=>{if(document.body?.innerText.includes(${JSON.stringify(profile==='new'?'Choose your language':'Expected monthly salary')})){window.__startup.ready=performance.now();observer.disconnect();}});
          observer.observe(document,{subtree:true,childList:true,characterData:true});
        }
      `});
      for(const mode of ['local-cold','mobile-cold','mobile-warm']) {
        const mobile=mode.startsWith('mobile');
        await call('Emulation.setCPUThrottlingRate',{rate:mobile?4:1});
        await call('Network.emulateNetworkConditions',{offline:false,latency:mobile?40:0,downloadThroughput:mobile?1250000:-1,uploadThroughput:mobile?625000:-1});
        await call('Network.setCacheDisabled',{cacheDisabled:mode!=='mobile-warm'});
        for(let sample=0;sample<3;sample++) {
          if(mode!=='mobile-warm') await call('Network.clearBrowserCache');
          await call('Page.navigate',{url:'about:blank'});
          await call('Page.navigate',{url:'http://localhost:3000/'});
          let ready=false;
          for(let i=0;i<400;i++){await pause(50);ready=await evaluate('!!window.__startup?.ready');if(ready)break;}
          if(!ready) throw new Error('UI did not become ready within 20 seconds');
          await pause(150);
          const metrics=await evaluate(`({...window.__startup,paint:performance.getEntriesByType('paint').map(e=>({name:e.name,start:e.startTime})),resources:performance.getEntriesByType('resource').map(r=>({name:r.name,start:r.startTime,end:r.responseEnd,duration:r.duration,transfer:r.transferSize,decoded:r.decodedBodySize,encoded:r.encodedBodySize})),ttfb:performance.getEntriesByType('navigation')[0].responseStart})`);
          rows.push({profile,mode,sample,...metrics});
        }
      }
      await call('Page.removeScriptToEvaluateOnNewDocument',{identifier:injected.identifier});
    }
    fs.mkdirSync('.perf',{recursive:true});fs.writeFileSync(`.perf/${process.argv[2]||'sample'}.json`,JSON.stringify(rows,null,2));
    for(const profile of ['new','returning'])for(const mode of ['local-cold','mobile-cold','mobile-warm']) {
      const group=rows.filter(r=>r.profile===profile&&r.mode===mode);
      const median=values=>values.sort((a,b)=>a-b)[Math.floor(values.length/2)];
      console.log(JSON.stringify({profile,mode,readyMs:Math.round(median(group.map(r=>r.ready))),fcpMs:median(group.map(r=>r.paint.find(p=>p.name==='first-contentful-paint')?.start||0)),jsBytes:median(group.map(r=>r.resources.filter(r=>r.name.endsWith('.js')).reduce((s,r)=>s+r.encoded,0))),storageMs:median(group.map(r=>r.storage.reduce((s,r)=>s+r.duration,0))),longTaskMs:Math.round(median(group.map(r=>r.longTasks.reduce((s,r)=>s+r.duration,0))))}));
    }
  } finally { ws.close(); await fetch('http://127.0.0.1:9333/json/close/'+target.id); }
})().catch(e=>{console.error(e);process.exitCode=1;});
