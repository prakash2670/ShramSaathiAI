// Browser APIs are simulated. This does NOT test physical microphones or ASR.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const Module = require('node:module');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, filename);
global.__DEV__ = false;
let states = [], cleanups = [];
const react = {
  useRef: value => ({ current: value }),
  useCallback: callback => callback,
  useState: value => { const index = states.push(value) - 1; return [value, next => { states[index] = next; }]; },
  useEffect: callback => { cleanups.push(callback()); },
};
const originalLoad = Module._load;
Module._load = function (name, ...args) { return name === 'react' ? react : originalLoad.call(this, name, ...args); };
let instances = [], capturing = 0, speaking = false, utterances = [];
class Recognition {
  constructor() { instances.push(this); this.live = false; this.aborts = 0; this.stops = 0; }
  start() { assert.equal(capturing, 0, 'capture never overlaps'); assert.equal(speaking, false, 'no capture during TTS'); capturing++; this.live = true; }
  end() { if (this.live) { this.live = false; capturing--; } this.onend?.(); }
  abort() { this.aborts++; setTimeout(() => this.end(), 5); }
  stop() { this.stops++; setTimeout(() => this.end(), 5); }
  result(text) { this.onresult?.({ results: [[{ transcript: text }]] }); }
  error(error = 'no-speech') { this.onerror?.({ error }); }
}
global.window = { SpeechRecognition: Recognition, speechSynthesis: {
  cancel() { speaking = false; },
  speak(utterance) { assert.equal(capturing, 0); speaking = true; utterances.push(utterance); },
} };
global.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
const { useVoiceRecorder } = require('../src/hooks/useVoiceRecorder.ts');
const { speakResponse, stopSpeaking } = require('../src/services/tts.ts');
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
(async () => {
  const voice = useVoiceRecorder();
  let results = [], failures = 0;
  const start = () => voice.startRecording('en', text => results.push(text), () => failures++);
  for (let i = 0; i < 25; i++) {
    await start();
    const r = instances.at(-1);
    r.result('synthetic answer'); r.end();
    assert.equal(r.onresult, null); assert.equal(r.onerror, null); assert.equal(r.onend, null);
    assert.equal(r.stops, 0); assert.equal(r.aborts, 0);
  }
  assert.equal(results.length, 25);
  await start();
  const missingEnd = instances.at(-1);
  missingEnd.result('guarded result'); // Browser omits natural onend.
  await delay(1550);
  assert.equal(missingEnd.aborts, 1);
  assert.equal(capturing, 0);
  assert.equal(results.at(-1), 'guarded result');
  await start();
  for (let i = 0; i < 3; i++) {
    const r = instances.at(-1); r.error();
    const count = instances.length;
    await delay(10); assert.equal(instances.length, count, 'wait for onend before retry');
    r.end(); await delay(380);
  }
  assert.equal(failures, 1);
  const count = instances.length; await delay(400); assert.equal(instances.length, count, 'bounded retries');
  assert.match(states[1], /No speech/);
  await start(); assert.equal(states[1], '');
  let old = instances.at(-1); const staleResult = old.onresult; const staleEnd = old.onend;
  await start(); staleResult({ results: [[{ transcript: 'stale' }]] }); staleEnd();
  assert.equal(capturing, 1); assert.equal(old.aborts, 1);
  instances.at(-1).result('manual recovery'); instances.at(-1).end();
  assert.equal(results.at(-1), 'manual recovery');
  await start(); old = instances.at(-1); old.error('not-allowed'); old.end();
  assert.equal(failures, 2);
  await start(); old = instances.at(-1); old.result('once'); old.error(); old.end(); old.end();
  assert.equal(results.filter(x => x === 'once').length, 1);
  await start(); old = instances.at(-1); voice.stopRecording(); voice.stopRecording();
  await voice.cancelRecording(); assert.equal(old.stops, 1); assert.equal(old.aborts, 0);
  const beforeCancel = instances.length; await delay(400); assert.equal(instances.length, beforeCancel);
  const cancelledSpeech = speakResponse('cancelled synthetic speech', 'en');
  await stopSpeaking(); await cancelledSpeech; assert.equal(utterances.length, 0, 'cancel before TTS microtask');
  await start(); await voice.cancelRecording();
  const playback = speakResponse('synthetic prompt', 'en'); await delay(0);
  assert.equal(speaking, true); assert.equal(capturing, 0);
  await start(); await playback; assert.equal(speaking, false);
  old = instances.at(-1); old.error(); old.end();
  for (const cleanup of cleanups) cleanup?.();
  await delay(400); assert.equal(capturing, 0); assert.equal(instances.at(-1), old, 'unmount cancels retry');
  console.log('PASS: 25 simulated sessions, bounded no-speech retries, manual recovery, stale callbacks, error/result races, single stop, TTS cancellation, cleanup. No real microphone tested.');
})().catch(error => { console.error(error); process.exitCode = 1; });
