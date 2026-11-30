const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'), {compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,filename);
const memory = new Map();
Object.defineProperty(globalThis,'localStorage',{value:{getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)},configurable:true});
const {registerWorker,getCurrentWorker,switchProfile}=require('../src/services/auth.ts');
const {sendMessageToAgent:send,decide,detectDecision,startNewConversation}=require('../src/services/agent.ts');
const {readDemo}=require('../src/services/demoStore.ts');
const {getWorkspace}=require('../src/services/workspace.ts');
(async()=>{
  const worker=await registerWorker({fullName:'Demo Tara',language:'en'});
  const ask=(s,l='en')=>send(s,l,worker);
  const before=JSON.stringify(readDemo());
  for(const s of ['add job','Lotus','5000','09:00','Cleaning']) assert.equal((await ask(s)).approvals.length,0);
  await ask('daily'); await ask('Third of every month'); let response=await ask('today'); assert.equal(response.approvals.length,1);
  assert.equal(JSON.stringify(readDemo()),before,'drafts never mutate records');
  await decide(response.approvals[0],'reject',worker.id);
  for (const [language, time, payment, date] of [
    ['en', 'Two in the afternoon.', 'Third of every month.', 'First December.'],
    ['hi', 'सुबह आठ बजे', 'तीसरी', 'पहली दिसंबर'],
    ['te', 'ఉదయం ఎనిమిది గంటలకు', 'మూడో', 'మొదటి డిసెంబర్'],
  ]) {
    for (const answer of ['add job', 'Synthetic House', '5000', time, 'Cleaning', 'Monday to Friday', payment, date]) {
      response = await ask(answer, language);
    }
    assert.equal(response.approvals.length, 1, `natural registration: ${language}`);
    const fields = JSON.parse(response.approvals[0].arguments);
    assert.equal(fields.start_time, language === 'en' ? '14:00' : '08:00');
    assert.equal(fields.date_of_payment, 3);
    assert.match(fields.start_date, /-12-01$/);
    assert.equal(fields.work_days.length, 5);
    response = await ask(language === 'en' ? 'yes' : language === 'hi' ? 'हाँ' : 'అవును', language);
    assert.equal(response.approvals.length, 0, 'spoken approval command accepted');
    // Keep the existing financial/isolation fixture independent.
    const data = readDemo(); data.jobs = data.jobs.filter(j => j.household_name !== 'Synthetic House');
    require('../src/services/demoStore.ts').writeDemo(data);
  }
  assert.equal(JSON.stringify(readDemo()),before,'rejection never mutates records');
  for(const s of ['add job','Lotus','5000','Eight in the morning','Cleaning','daily','Third of every month','today']) response=await ask(s);
  await decide(response.approvals[0],'approve',worker.id);
  await assert.rejects(()=>decide(response.approvals[0],'approve',worker.id));
  assert.equal((await getWorkspace()).todayJobs.length,1);
  response=await ask('attendance at Lotus'); await decide(response.approvals[0],'approve',worker.id);
  assert.equal(readDemo().logs[0].status,'present');
  response=await ask('completed work at Lotus'); await decide(response.approvals[0],'approve',worker.id);
  assert.equal((await getWorkspace()).completedIds.size,1);
  response=await ask('attendance at Lotus'); await decide(response.approvals[0],'approve',worker.id);
  assert.equal(readDemo().logs.length,1);assert.equal(readDemo().logs[0].completed,true);
  response=await ask('advance 500 from Lotus');
  const snapshot=JSON.stringify(readDemo());
  await decide(response.approvals[0],'reject',worker.id);assert.equal(JSON.stringify(readDemo()),snapshot);
  response=await ask('Lotus से अग्रिम ५००','hi'); await decide(response.approvals[0],'approve',worker.id);
  response=await ask('Lotus అదనపు ౨౦౦','te'); await decide(response.approvals[0],'approve',worker.id);
  assert.equal((await getWorkspace()).estimatedBalance,4700);
  response=await ask('advance -20 from Lotus');assert.equal(response.approvals.length,0);assert.match(response.text,/How much advance/);
  response=await ask('100');assert.equal(response.approvals.length,1);await decide(response.approvals[0],'reject',worker.id);
  response=await ask('advance 100 from Unknown');assert.equal(response.approvals.length,0);await startNewConversation(worker.id);
  assert.equal((await ask('build a spaceship')).approvals.length,0);
  assert.match((await ask('build a spaceship')).text,/Try:/);
  assert.equal((await ask('date and time')).approvals.length,0);
  response=await ask('advance 100 from Lotus');
  const second=await registerWorker({fullName:'Demo Ravi',language:'te'});
  await assert.rejects(()=>decide(response.approvals[0],'approve',second.id));
  assert.equal((await getWorkspace()).jobs.length,0);
  switchProfile(null);assert.equal(await getCurrentWorker(),null);
  switchProfile(worker.id);assert.equal((await getCurrentWorker()).full_name,'Demo Tara');
  assert.equal((await getWorkspace()).estimatedBalance,4700);
  const originalSet=localStorage.setItem; localStorage.setItem=()=>{throw new Error('Quota exceeded');};
  await assert.rejects(()=>decide(response.approvals[0],'approve',worker.id),/Quota/);
  localStorage.setItem=originalSet; assert.equal((await getWorkspace()).estimatedBalance,4700);
  await decide(response.approvals[0],'reject',worker.id);
  for(const [s,d] of [['approve','approve'],['हाँ','approve'],['ఆమోదించు','approve'],['do not approve','reject'],['रद्द','reject'],['వద్దు','reject']]) assert.equal(detectDecision(s),d);
  console.log('PASS: registration, restoration, profile isolation, missing fields, multilingual amounts, approvals, rejection, replay, attendance, completion, summaries, unsupported commands, storage failure.');
})().catch(e=>{console.error(e);process.exitCode=1;});
