// GameSphere 1 sound engine: every sound is synthesized live (no audio files needed).
const Sound = (() => {
  let ctx, master, reverb, musicBus, musicVerb, musicTimer = null, droneNodes = [];
  let sfxOn = true, musicOn = true, volume = 0.8;

  const hz = m => 440 * Math.pow(2, (m - 69) / 12);

  function impulse(sec, decay) {
    const len = Math.floor(ctx.sampleRate * sec);
    const b = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return b;
  }

  function init() {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 3;
    master = ctx.createGain(); master.gain.value = volume;
    master.connect(comp); comp.connect(ctx.destination);
    reverb = ctx.createConvolver(); reverb.buffer = impulse(4.5, 2.4);
    const rg = ctx.createGain(); rg.gain.value = 0.6; reverb.connect(rg); rg.connect(master);
    musicBus = ctx.createGain(); musicBus.gain.value = 0; musicBus.connect(master);
    musicVerb = ctx.createConvolver(); musicVerb.buffer = impulse(6, 2);
    musicVerb.connect(musicBus);
  }
  function resume() { init(); if (ctx.state === 'suspended') ctx.resume(); }

  // One synthesized note with an envelope, dry + reverb send.
  function tone({ freq, type = 'sine', at = 0, attack = 0.005, hold = 0, dur = 0.3, vol = 0.2, wet = 0.3,
                  detune = 0, out = null, send = null, filterFrom = 0, filterTo = 0, glideTo = 0 }) {
    const t = ctx.currentTime + at;
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t); o.detune.value = detune;
    if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t + attack + hold + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.setValueAtTime(vol, t + attack + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + hold + dur);
    let node = o;
    if (filterFrom) {
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 0.7;
      f.frequency.setValueAtTime(filterFrom, t);
      f.frequency.exponentialRampToValueAtTime(filterTo || filterFrom, t + attack + hold);
      o.connect(f); node = f;
    }
    node.connect(g);
    g.connect(out || master);
    const s = ctx.createGain(); s.gain.value = wet; g.connect(s); s.connect(send || reverb);
    o.start(t); o.stop(t + attack + hold + dur + 0.05);
  }

  function bell(m, at, vol = 0.08, dur = 2.5, out, send) {
    tone({ freq: hz(m), at, vol, dur, wet: 0.8, out, send });
    tone({ freq: hz(m) * 2.001, at, vol: vol * 0.35, dur: dur * 0.6, wet: 0.8, out, send });
    tone({ freq: hz(m) * 3.01, at, vol: vol * 0.12, dur: dur * 0.35, wet: 0.9, out, send });
  }

  function whoosh({ at = 0, dur = 2, vol = 0.15, from = 200, to = 3000, type = 'bandpass' }) {
    const t = ctx.currentTime + at;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = 1.2;
    f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(master);
    const s = ctx.createGain(); s.gain.value = 0.5; g.connect(s); s.connect(reverb);
    src.start(t); src.stop(t + dur + 0.05);
  }

  const api = {
    resume,
    get ready() { return ctx && ctx.state === 'running'; },
    configure({ sfx, music, vol }) {
      if (sfx !== undefined) sfxOn = sfx;
      if (vol !== undefined) { volume = vol; if (master) master.gain.value = vol; }
      if (music !== undefined) { musicOn = music; if (!music) api.stopMusic(); }
    },

    // Startup sound: slow swell, low impact, then a shimmering chime as the logo lands.
    boot() {
      resume();
      whoosh({ at: 0, dur: 2.6, vol: 0.12, from: 120, to: 2400 });
      const chord = [50, 57, 62, 66, 69, 73];
      chord.forEach((m, i) => {
        tone({ freq: hz(m), type: 'sine', at: 0.1 + i * 0.05, attack: 2.2, hold: 2.4, dur: 3.5, vol: 0.05, wet: 0.5, filterFrom: 300, filterTo: 3500 });
        tone({ freq: hz(m), type: 'triangle', detune: 7, at: 0.1 + i * 0.05, attack: 2.4, hold: 2.2, dur: 3.5, vol: 0.03, wet: 0.6, filterFrom: 300, filterTo: 3000 });
      });
      tone({ freq: 62, glideTo: 40, at: 2.25, attack: 0.02, dur: 2.2, vol: 0.35, wet: 0.2 });
      [86, 90, 93, 98, 102].forEach((m, i) => bell(m, 2.3 + i * 0.085, 0.06, 3));
    },
    // Pressing X at the start screen.
    start() {
      resume();
      whoosh({ at: 0, dur: 0.9, vol: 0.12, from: 400, to: 6000, type: 'highpass' });
      [74, 78, 81, 86, 90].forEach((m, i) => bell(m, 0.05 + i * 0.06, 0.07, 2.2));
      tone({ freq: hz(50), at: 0, attack: 0.3, dur: 2.5, vol: 0.08, wet: 0.6 });
    },
    login() { if (!sfxOn) return; resume(); [69, 73, 76, 81].forEach((m, i) => bell(m, i * 0.07, 0.06, 1.6)); },
    move() { if (!sfxOn || !ctx) return; tone({ freq: 2100, type: 'sine', dur: 0.045, vol: 0.035, wet: 0.08 }); },
    select() { if (!sfxOn || !ctx) return; tone({ freq: 1320, dur: 0.08, vol: 0.06, wet: 0.15 }); tone({ freq: 1980, at: 0.045, dur: 0.12, vol: 0.05, wet: 0.2 }); },
    back() { if (!sfxOn || !ctx) return; tone({ freq: 1400, dur: 0.07, vol: 0.05, wet: 0.15 }); tone({ freq: 930, at: 0.05, dur: 0.12, vol: 0.05, wet: 0.2 }); },
    open() { if (!sfxOn || !ctx) return; whoosh({ dur: 0.45, vol: 0.05, from: 600, to: 5000, type: 'highpass' }); },
    tab() { if (!sfxOn || !ctx) return; tone({ freq: 1600, type: 'triangle', dur: 0.06, vol: 0.04, wet: 0.1 }); },
    notify() { if (!sfxOn || !ctx) return; bell(88, 0, 0.05, 1.2); bell(93, 0.1, 0.05, 1.4); },
    error() { if (!sfxOn || !ctx) return; tone({ freq: 220, type: 'triangle', dur: 0.18, vol: 0.08 }); tone({ freq: 196, type: 'triangle', at: 0.1, dur: 0.25, vol: 0.08 }); },
    success() { if (!sfxOn) return; resume(); [76, 81, 85, 88].forEach((m, i) => bell(m, i * 0.06, 0.06, 1.8)); },

    // Calm generative home-screen music.
    startMusic() {
      if (!musicOn) return; resume();
      if (musicTimer) return;
      const t = ctx.currentTime;
      musicBus.gain.cancelScheduledValues(t);
      musicBus.gain.setValueAtTime(musicBus.gain.value, t);
      musicBus.gain.linearRampToValueAtTime(0.9, t + 4);
      [38, 45, 50].forEach((m, i) => {
        const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = hz(m); o.detune.value = i * 3;
        const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500;
        const lfo = ctx.createOscillator(); lfo.frequency.value = 0.05 + i * 0.03;
        const lg = ctx.createGain(); lg.gain.value = 0.012; lfo.connect(lg);
        const g = ctx.createGain(); g.gain.value = 0.02; lg.connect(g.gain);
        o.connect(f); f.connect(g); g.connect(musicBus);
        o.start(); lfo.start(); droneNodes.push(o, lfo);
      });
      const scale = [62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86];
      const play = () => {
        const n = scale[Math.floor(Math.random() * scale.length)];
        bell(n, 0, 0.025 + Math.random() * 0.02, 3.5, musicBus, musicVerb);
        if (Math.random() < 0.35) bell(scale[Math.floor(Math.random() * scale.length)], 0.4 + Math.random(), 0.02, 3, musicBus, musicVerb);
        musicTimer = setTimeout(play, 1800 + Math.random() * 3200);
      };
      musicTimer = setTimeout(play, 1500);
    },
    stopMusic() {
      if (!ctx) return;
      clearTimeout(musicTimer); musicTimer = null;
      const t = ctx.currentTime;
      musicBus.gain.cancelScheduledValues(t);
      musicBus.gain.setValueAtTime(musicBus.gain.value, t);
      musicBus.gain.linearRampToValueAtTime(0, t + 1.5);
      const nodes = droneNodes; droneNodes = [];
      setTimeout(() => nodes.forEach(n => { try { n.stop(); } catch (e) {} }), 1600);
    }
  };
  return api;
})();
