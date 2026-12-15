// An original score for the governor's three acts, synthesized entirely on device.
// A row is one bar: left hand, two sustained string voices, then the piano line
// in eighth notes. Silence at the ends of bars gives the phrases room to breathe.
export const gameAudio = (() => {
  const scores = {
    title: { bpm: 73, beats: 4, bars: [
      'D2 F3 A3   A4 - E4 F4 - A4 D5',
      'Bb2 F3 C4  C5 - - A4 - F4 - E4',
      'A2 F3 C4   F4 - C4 - A3 - C4',
      'C3 G3 D4   G4 - - - E4',
      'G2 Bb3 D4  A4 - D4 G4 - A4 Bb4',
      'A2 E3 G3   A4 - - F4 E4 - C#4',
      'D2 F3 A3   D4 - A3 - E4 - F4',
      'C3 G3 A3   E4 - - - - - F4 G4',
      'Bb2 F3 A3  A4 - - C5 - D5 F5',
      'C3 G3 D4   E5 - - G4 - D5 C5',
      'D3 F3 A3   A4 - F4 E4 D4 - F4',
      'A2 E3 C4   E4 - - - C4 - - E4',
      'G2 F3 Bb3  G4 - - A4 - F4 D4',
      'Bb2 F3 D4  C5 - Bb4 - - A4 G4',
      'A2 E3 A3   E4 - D4 - A3 - E4',
      'A2 G3 C#4  C#4 - - - - - - E4'
    ]},
    play: { bpm: 81, beats: 4, bars: [
      'D2 A2 F3   - A3 - E4 - - A3',
      'D2 C3 E3   - A3 - D4 - - A3',
      'Bb2 D3 F3  - A3 - C4 - F3',
      'C3 E3 G3   - G3 - - D4',
      'A2 E3 C4   - E4 - G4 - E4',
      'Bb2 F3 A3  - D4 - F4 - C4',
      'G2 D3 Bb3  - A3 - D4 - - A3',
      'A2 E3 A3   - D4 - - C#4',
      'D2 A2 F3   A4 - - E4 - F4',
      'F2 C3 A3   - - E4 - - C4',
      'G2 Bb2 F3  D4 - - A3 - D4',
      'C3 E3 G3   - - G3',
      'F2 C3 A3   - C4 - A3 - G3',
      'E2 Bb2 G3  - D4 - Bb3 - G3',
      'A2 E3 A3   - E4 - D4 - A3',
      'A2 E3 G3   C#4'
    ]},
    ending: { bpm: 68, beats: 3, bars: [
      'F2 C3 A3   C5 - G4 A4 - C5',
      'C3 G3 E4   G5 - - E5 D5',
      'D3 F3 A3   A4 - - C5 - D5',
      'Bb2 F3 D4  F5 - - - D5',
      'G2 D3 Bb3  C5 - A4 - G4',
      'C3 E3 Bb3  E4 - - G4 - C5',
      'F2 C3 A3   A4 - G4 - F4',
      'A2 E3 C4   E4 - - - - C4',
      'Bb2 F3 A3  D4 - C4 D4 - F4',
      'C3 G3 D4   G4 - - - E4',
      'F2 C3 A3   F4 - A3 - C4',
      'F2 C3 G3   A3'
    ]}
  };
  const midi = name => 12 * (1 + Number(name.at(-1))) +
    ({C:0,D:2,E:4,F:5,G:7,A:9,B:11})[name[0]] + (name[1] === 'b' ? -1 : name[1] === '#' ? 1 : 0);
  // Even the highest piano overtone stays below 6 kHz in this score.
  const rate = 16000;
  const page = globalThis.document;
  const samples = new Map();
  let ctx, musicBus, fxBus, space, phrase, timer, idleTimer;
  let scene = 'title', music = true, effects = true, hidden = !!page?.hidden;
  let step = 0, nextTime = 0, lastTap = -1;

  // A damped sinusoid using complex rotation. Render just once per sample,
  // with no background workers, downloads or per-frame synthesis.
  function partial(data, hz, amplitude, decay, phase = 0) {
    const angle = Math.PI * 2 * hz / rate;
    const fall = Math.exp(-1 / (rate * decay));
    const cos = Math.cos(angle) * fall, sin = Math.sin(angle) * fall;
    let x = amplitude * Math.cos(phase), y = amplitude * Math.sin(phase);
    const end = Math.min(data.length, Math.ceil(rate * decay * 9));
    for (let i = 0; i < end; i++) {
      data[i] += y;
      const prev = x;
      x = x * cos - y * sin;
      y = prev * sin + y * cos;
    }
  }

  function sample(name, root = 0) {
    const key = name + root;
    if (samples.has(key)) return samples.get(key);
    const seconds = {piano:3.8, strings:7, paper:.29, key:.09, stamp:.33}[name];
    const buffer = ctx.createBuffer(1, Math.ceil(rate * seconds), rate);
    const data = buffer.getChannelData(0);
    const f = 440 * 2 ** ((root - 69) / 12);
    if (name === 'piano') {
      // The strings in a piano course beat slightly against each other.
      // Higher partials land progressively sharp and decay more quickly.
      const sustain = 1.04 - (root - 40) * .011;
      const spectrum = [.55, .31, .13, .081, .035, .031, .018, .011];
      spectrum.forEach((amp, i) => {
        const n = i + 1, hz = f * n * Math.sqrt(1 + .00012 * (n*n - 1));
        const decay = sustain / (1 + i * .51);
        partial(data, hz, amp * .65, decay, i * 1.1);
        partial(data, hz * 1.0017, amp * .35, decay * 1.08, i * 1.1 + .2);
      });
      partial(data, 92, .043, .025); // felt and key bed
      for (let i = 0; i < rate * .008; i++) data[i] *= i / (rate * .008);
    } else if (name === 'strings') {
      // Three desks with independent tuning, phases, and overtones.
      for (const detune of [.9954, 1, 1.004]) {
        [.25, .11, .067, .036, .02, .016].forEach((amp, i) =>
          partial(data, f * detune * (i + 1), amp, 20, (detune - 1) * 362 + i * i));
      }
    } else if (name === 'paper') {
      let previous = 0, seed = 171;
      for (let i = 0; i < data.length; i++) {
        seed = (1664525 * seed + 1013904223) >>> 0;
        const noise = seed / 2147483648 - 1;
        const t = i / rate;
        const rustle = Math.exp(-((t-.074)**2)/.0011) + .6*Math.exp(-((t-.155)**2)/.0027);
        data[i] = (noise - previous) * .38 * rustle * (.8 + .2*Math.sin(160*t));
        previous = noise;
      }
    } else if (name === 'stamp') {
      partial(data, 112, .58, .076);
      partial(data, 213, .33, .031);
      partial(data, 612, .17, .019);
      partial(data, 1850, .11, .008);
    } else {
      partial(data, 476, .42, .015);
      partial(data, 938, .24, .008);
      partial(data, 2230, .12, .004);
    }
    const end = Math.min(data.length, rate * .05);
    for (let i = 0; i < end; i++) data[data.length - 1 - i] *= i / end;
    samples.set(key, buffer);
    return buffer;
  }

  function bus(output) {
    const gain = ctx.createGain();
    gain.connect(output);
    return gain;
  }

  function play(buffer, speed, volume, time, output, bow = 0) {
    const source = ctx.createBufferSource(), level = bus(output);
    source.buffer = buffer;
    source.playbackRate.value = speed;
    source.connect(level);
    if (bow) {
      level.gain.setValueAtTime(0, time);
      level.gain.linearRampToValueAtTime(volume, time + .76);
      level.gain.linearRampToValueAtTime(volume * .76, time + bow - .4);
      level.gain.linearRampToValueAtTime(0, time + bow + .64);
    } else level.gain.value = volume;
    source.start(time);
    if (bow) source.stop(time + bow + .65);
  }

  function note(name, volume, time, output, bow) {
    const pitch = midi(name), root = Math.round(pitch / 6) * 6;
    play(sample(bow ? 'strings' : 'piano', root), 2 ** ((pitch - root) / 12),
      volume, time, output, bow);
  }

  // Schedule only a small window ahead. A blocked main thread skips elapsed
  // rests and notes, instead of replaying them all on the next frame.
  function schedule() {
    if (!phrase || ctx.state !== 'running') return;
    const {bpm, beats, bars} = scores[scene], eighth = 30 / bpm;
    const now = ctx.currentTime;
    if (nextTime < now - .1) {
      const missed = Math.ceil((now - nextTime) / eighth);
      step += missed;
      nextTime += missed * eighth;
    }
    while (nextTime < now + .38) {
      const index = Math.floor(step / (beats * 2)), part = step % (beats * 2);
      const notes = bars[index % bars.length].split(/\s+/);
      const time = Math.max(now, nextTime);
      if (part === 0) {
        note(notes[0], .128, time, phrase);
        note(notes[1], .061, time, phrase, eighth * beats * 2);
        note(notes[2], .047, time + .09, phrase, eighth * beats * 2);
      }
      const melody = notes[part + 3];
      if (melody && melody !== '-') {
        const strength = (scene === 'play' ? .094 : .148) * (part % 2 ? .74 : 1);
        note(melody, strength, time + (part % 2 ? .031 : .01), phrase);
      }
      nextTime += eighth;
      step++;
    }
  }

  function endPhrase() {
    if (!phrase) return;
    clearInterval(timer);
    const fading = phrase;
    fading.gain.setTargetAtTime(0, ctx.currentTime, .08);
    setTimeout(() => fading.disconnect(), 600);
    phrase = null;
  }

  function update() {
    if (!ctx) return;
    clearInterval(timer);
    if (hidden || ctx.state !== 'running' || !music) return;
    if (!phrase) {
      phrase = bus(musicBus);
      phrase.connect(space);
      step = 0;
      nextTime = ctx.currentTime + .055;
    }
    schedule();
    timer = setInterval(schedule, 170);
  }

  function initialize(Context) {
    ctx = new Context();
    musicBus = bus(ctx.destination);
    fxBus = bus(ctx.destination);
    musicBus.gain.value = music ? 1 : 0;
    fxBus.gain.value = effects ? 1 : 0;
    space = ctx.createConvolver();
    const response = ctx.createBuffer(2, Math.floor(ctx.sampleRate * .86), ctx.sampleRate);
    let seed = 1977;
    for (let side = 0; side < 2; side++) {
      const channel = response.getChannelData(side);
      let reflected = 0;
      for (let i = Math.floor(ctx.sampleRate * .024); i < channel.length; i++) {
        seed = (1664525 * seed + 1013904223) >>> 0;
        reflected = reflected * .74 + (seed / 4294967296 - .5);
        channel[i] = reflected * (1 - i / channel.length) ** 3;
      }
    }
    space.buffer = response;
    const room = bus(musicBus);
    room.gain.value = .64;
    space.connect(room);
    ctx.onstatechange = update;
  }

  function unlock() {
    if (hidden || (!music && !effects)) return;
    const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Context) return;
    try {
      if (!ctx) initialize(Context);
      if (ctx.state !== 'running') ctx.resume().then(update).catch(() => {});
      else if (!phrase && music) update();
    } catch {
      // A denied audio session must never interrupt a game.
      ctx = null;
    }
  }

  function pause() {
    if (!ctx) return;
    clearInterval(timer);
    if (ctx.state !== 'closed') ctx.suspend?.()?.catch(() => {});
  }
  function visibility(isHidden) {
    hidden = isHidden;
    if (hidden) pause();
    else if (ctx) unlock();
  }
  for (const event of ['pointerdown', 'touchend', 'keydown', 'click']) {
    page?.addEventListener?.(event, unlock, {capture:true, passive:true});
  }
  page?.addEventListener?.('visibilitychange', () => visibility(page.hidden));
  globalThis.addEventListener?.('pagehide', () => visibility(true));
  globalThis.addEventListener?.('pageshow', () => visibility(!!page?.hidden));

  return {
    unlock,
    configure(settings = {}) {
      music = settings.music ?? music;
      effects = settings.effects ?? effects;
      if (!ctx) return;
      clearTimeout(idleTimer);
      musicBus.gain.setTargetAtTime(music ? 1 : 0, ctx.currentTime, .014);
      fxBus.gain.setTargetAtTime(effects ? 1 : 0, ctx.currentTime, .009);
      if (!music) endPhrase();
      if (!music && !effects) idleTimer = setTimeout(pause, 110);
      else unlock();
    },
    scene(next) {
      if (next === scene || !Object.hasOwn(scores, next)) return;
      scene = next;
      endPhrase();
      update();
    },
    cue(kind) {
      if (hidden || !effects) return;
      unlock();
      if (!ctx) return;
      const now = ctx.currentTime;
      if (kind === 'tap' && now - lastTap < .045) return;
      if (kind === 'tap') lastTap = now;
      const hit = (name, speed, volume, offset = 0) =>
        play(sample(name), speed, volume, now + offset, fxBus);
      const chime = (pitches, spacing) =>
        pitches.forEach((pitch, i) => note(pitch, .134, now + i * spacing, fxBus));
      switch (kind) {
        case 'tap': hit('key', 1.02, .19); break;
        case 'back': hit('key', .72, .17); break;
        case 'page': hit('paper', 1, .08); break;
        case 'vote': hit('stamp', .89, .34); hit('key', .66, .15, .1); break;
        case 'news': hit('paper', .84, .09); chime(['A4', 'E5'], .16); break;
        case 'start': hit('key', .9, .16); chime(['D4', 'A4', 'E5'], .11); break;
        case 'success': chime(['F4', 'A4', 'C5', 'F5'], .115); break;
        case 'call': chime(['A4','E5','A4','E5'],.16); break;
        case 'alert': hit('stamp', .71, .21); chime(['E4', 'D4'], .19); break;
      }
    }
  };
})();
