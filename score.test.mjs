import assert from 'node:assert/strict';
import test from 'node:test';

test('the game safely runs without Web Audio or a browser', async () => {
  const {gameAudio} = await import('./dist/score.mjs');
  gameAudio.scene('play');
  gameAudio.configure({music:false});
  gameAudio.unlock();
  gameAudio.cue('vote');
});

test('music, cues, visibility and changing scenes share one audio session', async t => {
  const doc = new EventTarget();
  const notes = [];
  const rendered = new Set();
  let audio, schedule, count = 0;
  class Context {
    state = 'running';
    currentTime = 0;
    sampleRate = 44100;
    constructor() { count++; audio = this; }
    createGain() {
      const gain = {
        setTargetAtTime() {}, setValueAtTime() {}, linearRampToValueAtTime() {}
      };
      return {connect() {}, disconnect() {}, gain};
    }
    createConvolver() { return {connect() {}}; }
    createBuffer(channels, frames) {
      const data = Array.from({length:channels}, () => new Float32Array(frames));
      return {getChannelData: index => data[index]};
    }
    createBufferSource() {
      return {
        connect() {}, stop() {}, playbackRate:{},
        start(time) {
          assert.ok(Number.isFinite(time));
          assert.ok(Number.isFinite(this.playbackRate.value));
          rendered.add(this.buffer.getChannelData(0));
          notes.push(time);
        }
      };
    }
    async suspend() { this.state = 'suspended'; }
    async resume() { this.state = 'running'; }
  }
  t.after(() => {
    delete globalThis.AudioContext;
    delete globalThis.document;
  });
  globalThis.AudioContext = Context;
  globalThis.document = doc;
  t.mock.method(globalThis, 'setInterval', callback => { schedule = callback; return 123; });
  t.mock.method(globalThis, 'clearInterval', () => { schedule = null; });
  const {gameAudio} = await import('./dist/score.mjs?test');
  assert.equal(count, 0);
  gameAudio.configure({music:false, effects:false});
  doc.dispatchEvent(new Event('pointerdown'));
  assert.equal(count, 0);
  gameAudio.configure({music:true});
  doc.dispatchEvent(new Event('click'));
  const initial = notes.length;
  assert.ok(initial > 0);
  gameAudio.cue('vote');
  gameAudio.scene('title');
  assert.equal(notes.length, initial);
  for (const scene of ['title','play','ending']) {
    gameAudio.scene(scene);
    const before = notes.length;
    for (let i = 0; i < 350; i++) {
      audio.currentTime += .17;
      schedule();
    }
    assert.ok(notes.length - before > 90, scene);
  }
  gameAudio.configure({music:false, effects:true});
  assert.equal(schedule, null);
  for (const cue of ['tap','back','page','news','vote','start','success','alert']) {
    const before = notes.length;
    gameAudio.cue(cue);
    assert.ok(notes.length > before, cue);
  }
  const before = notes.length;
  doc.hidden = true;
  doc.dispatchEvent(new Event('visibilitychange'));
  gameAudio.cue('alert');
  assert.equal(audio.state, 'suspended');
  assert.equal(notes.length, before);
  doc.hidden = false;
  doc.dispatchEvent(new Event('visibilitychange'));
  assert.equal(audio.state, 'running');
  assert.equal(count, 1);
  for (const data of rendered) {
    assert.ok(data.every(Number.isFinite));
    assert.ok(data.some(sample => Math.abs(sample) > .01));
  }
});
