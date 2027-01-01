// House sound kit: every sound is generated in code with Web Audio (no files, no licences), so every game gets the same
// meaning sounds the way it gets the same meaning colours. Sound starts on the first tap (browsers block it before),
// the speaker button mutes and the choice is remembered, and no sound is ever the only signal: every cue keeps its visual.
// SND.play(name, { pitch, vol }); SND.amb(name) / SND.amb(null) for one quiet loop under the scene;
// SND.stretch(0..1) while a band is pulled, SND.stretchEnd(); SND.button(stageEl) adds the speaker button.
// Tests: set window.__sndLog = [] before load to record every cue played.
(function (G) {
  const KEY = 'snd.muted';
  let ac = null, master = null, noiseBuf = null, muted = false, ambNode = null, ambName = null, str = null;
  try { muted = localStorage.getItem(KEY) === '1'; } catch (e) { }
  function ctx() {
    if (ac) return ac;
    const AC = G.AudioContext || G.webkitAudioContext; if (!AC) return null;
    ac = new AC(); master = ac.createGain(); master.gain.value = muted ? 0 : 0.7; master.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ac;
  }
  function unlock() { const a = ctx(); if (a && a.state === 'suspended') a.resume(); if (ambName && !ambNode) startAmb(ambName); }
  if (typeof document !== 'undefined') { for (const ev of ['pointerdown', 'keydown', 'touchstart']) document.addEventListener(ev, unlock, { passive: true }); document.addEventListener('visibilitychange', () => { if (!ac) return; document.hidden ? ac.suspend() : ac.resume(); }); }
  const live = () => ac && ac.state === 'running' && !muted;
  // building blocks
  function env(g, t, a, peak, dur) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
  function tone(type, f0, f1, dur, vol, at, delay) {
    const t = ac.currentTime + (delay || 0), o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    env(g, t, at || 0.005, vol, dur); o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(dur, vol, ftype, f0, f1, q, delay, at) {
    const t = ac.currentTime + (delay || 0), s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; s.loop = true; f.type = ftype || 'lowpass'; f.frequency.setValueAtTime(f0, t); if (f1 && f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + dur); f.Q.value = q || 0.7;
    env(g, t, at || 0.004, vol, dur); s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  }
  // the sounds, by meaning first, then by world
  const R = {
    // meaning sounds (every game)
    reward: p => { tone('sine', 1320 * p, 1320 * p, 0.12, 0.25); tone('sine', 1760 * p, 1760 * p, 0.22, 0.2, 0.004, 0.06); },
    coin: p => { tone('triangle', 2100 * p, 2050 * p, 0.09, 0.22); tone('sine', 2900 * p, 2850 * p, 0.25, 0.12, 0.003, 0.03); noise(0.03, 0.08, 'highpass', 5000, 5000); },
    silver: p => R.coin(p * 0.82),
    aimOk: p => tone('sine', 880 * p, 1240 * p, 0.08, 0.12),
    hurt: p => { tone('square', 220 * p, 90 * p, 0.28, 0.12); noise(0.12, 0.15, 'lowpass', 900, 200); },
    miss: p => { noise(0.08, 0.12, 'bandpass', 1400 * p, 700 * p, 2); tone('sine', 300 * p, 220 * p, 0.08, 0.06); },
    wrong: p => { tone('square', 330 * p, 320 * p, 0.09, 0.08); tone('square', 247 * p, 240 * p, 0.16, 0.08, 0.004, 0.09); },
    clear: p => [523, 659, 784, 1047].forEach((f, i) => tone('triangle', f * p, f * p, 0.22, 0.16, 0.005, i * 0.09)),
    lose: p => [392, 330, 262].forEach((f, i) => tone('triangle', f * p, f * 0.97 * p, 0.3, 0.14, 0.005, i * 0.16)),
    tap: p => tone('sine', 660 * p, 660 * p, 0.04, 0.08),
    // throwing (slingshot): the snap of the band, the coin flying
    snap: p => { tone('sawtooth', 420 * p, 90 * p, 0.12, 0.14); noise(0.06, 0.12, 'bandpass', 2400, 900, 1.2); },
    whoosh: p => noise(0.35, 0.14, 'bandpass', 500 * p, 2600 * p, 1.4, 0, 0.08),
    // the Admiral Benbow
    mug: p => { tone('triangle', 180 * p, 120 * p, 0.12, 0.25); noise(0.05, 0.12, 'lowpass', 1200, 400); },
    pour: p => noise(0.45, 0.07, 'bandpass', 900 * p, 1500 * p, 3, 0, 0.05),
    windup: p => noise(0.9, 0.12, 'bandpass', 300 * p, 1800 * p, 2, 0, 0.6),
    knife: p => noise(0.25, 0.16, 'bandpass', 2600 * p, 900 * p, 2.5, 0, 0.02),
    thunk: p => { tone('sine', 140 * p, 70 * p, 0.12, 0.3); noise(0.04, 0.15, 'lowpass', 1500, 300); },
    // the Sea-chest
    stick: p => { tone('sine', 900 * p, 700 * p, 0.03, 0.2); noise(0.025, 0.12, 'bandpass', 2200 * p, 2200 * p, 4); },
    whistle: p => { tone('sine', 1100 * p, 1700 * p, 0.35, 0.1, 0.06); tone('sine', 1700 * p, 1250 * p, 0.3, 0.1, 0.02, 0.38); },
    // Beach the Hispaniola
    pistol: p => { noise(0.22, 0.35, 'lowpass', 4000, 300, 0.6, 0, 0.002); tone('sine', 160 * p, 50 * p, 0.18, 0.3); },
    splash: p => noise(0.5, 0.18, 'lowpass', 2600 * p, 300 * p, 0.8, 0, 0.01),
    creak: p => { const t = ac.currentTime, o = ac.createOscillator(), l = ac.createOscillator(), lg = ac.createGain(), g = ac.createGain(), f = ac.createBiquadFilter();
      o.type = 'sawtooth'; o.frequency.value = 85 * p; l.frequency.value = 23; lg.gain.value = 18; l.connect(lg); lg.connect(o.frequency); f.type = 'bandpass'; f.frequency.value = 600; f.Q.value = 3;
      env(g, t, 0.05, 0.18, 0.5); o.connect(f); f.connect(g); g.connect(master); o.start(t); l.start(t); o.stop(t + 0.55); l.stop(t + 0.55); },
    squawk: p => { tone('sawtooth', 1400 * p, 900 * p, 0.12, 0.12); tone('sawtooth', 1600 * p, 1000 * p, 0.16, 0.12, 0.005, 0.16); noise(0.1, 0.06, 'bandpass', 2500, 2500, 3, 0.16); },
    murmur: p => noise(0.35, 0.05, 'bandpass', 320 * p, 420 * p, 2.5, 0, 0.08),
    misfire: p => { tone('square', 1800 * p, 1700 * p, 0.015, 0.08); tone('square', 900 * p, 850 * p, 0.02, 0.06, 0.002, 0.05); },
    stab: p => { R.thunk(p); R.hurt(p); },
    shoveRock: p => { noise(0.3, 0.2, 'lowpass', 500 * p, 150, 0.7); tone('sine', 70, 45, 0.3, 0.25); },
  };
  function play(name, o) { if (G.__sndLog) G.__sndLog.push(name); if (!live() || !R[name]) return; o = o || {}; try { R[name](o.pitch || 1); } catch (e) { } }
  // one quiet loop under the scene: wind, fire, sea
  function startAmb(name) {
    if (!live()) return; stopAmb(true);
    const t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain();
    s.buffer = noiseBuf; s.loop = true;
    const cfg = { sea: ['lowpass', 500, 0.05, 0.09, 0.025], wind: ['bandpass', 700, 0.04, 0.18, 0.02], fire: ['lowpass', 260, 0.06, 1.3, 0.03] }[name] || ['lowpass', 400, 0.04, 0.1, 0.02];
    f.type = cfg[0]; f.frequency.value = cfg[1]; g.gain.value = cfg[2]; lfo.frequency.value = cfg[3]; lg.gain.value = cfg[4];
    lfo.connect(lg); lg.connect(g.gain); s.connect(f); f.connect(g); g.connect(master); s.start(t); lfo.start(t);
    let crackle = null; if (name === 'fire') crackle = setInterval(() => { if (live() && Math.random() < 0.5) noise(0.015, 0.04 + Math.random() * 0.05, 'highpass', 2500, 2500); }, 140);
    ambNode = { stop: () => { try { s.stop(); lfo.stop(); } catch (e) { } if (crackle) clearInterval(crackle); } };
  }
  function stopAmb(keepName) { if (ambNode) ambNode.stop(); ambNode = null; if (!keepName) ambName = null; }
  function amb(name) { if (name === ambName && ambNode) return; ambName = name || null; if (!name) return stopAmb(); if (live()) startAmb(name); }
  // a band pulled back: a rubbery creak that rises as it stretches, with small ticks as the pull grows
  function stretch(k) {
    if (!live()) return; k = Math.max(0, Math.min(1, k));
    if (!str) {
      const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; f.type = 'bandpass'; f.Q.value = 6; g.gain.value = 0.0001;
      o.connect(f); f.connect(g); g.connect(master); o.start(); str = { o, f, g, last: 0 };
    }
    const t = ac.currentTime; str.o.frequency.setTargetAtTime(70 + 190 * k, t, 0.03); str.f.frequency.setTargetAtTime(500 + 1400 * k, t, 0.03); str.g.gain.setTargetAtTime(0.02 + 0.07 * k, t, 0.03);
    const step = Math.floor(k * 6); if (step > str.last) tone('sine', 500 + step * 90, 500 + step * 90, 0.03, 0.06); str.last = step;
  }
  function stretchEnd() { if (!str) return; const s = str; str = null; try { s.g.gain.setTargetAtTime(0.0001, ac.currentTime, 0.02); s.o.stop(ac.currentTime + 0.1); } catch (e) { } }
  function setMuted(m) {
    muted = !!m; try { localStorage.setItem(KEY, muted ? '1' : '0'); } catch (e) { }
    if (master) master.gain.setTargetAtTime(muted ? 0 : 0.7, ac.currentTime, 0.02);
    if (muted) { stopAmb(true); stretchEnd(); } else { unlock(); if (ambName) startAmb(ambName); }
    for (const b of buttons) draw(b);
  }
  // the speaker button: top right, under the score bar, on every game
  const buttons = [];
  const ICON_ON = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>';
  const ICON_OFF = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16.5 9.5l5 5M21.5 9.5l-5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  function draw(b) { b.innerHTML = muted ? ICON_OFF : ICON_ON; b.setAttribute('aria-label', muted ? 'Sound off. Turn sound on' : 'Sound on. Turn sound off'); b.setAttribute('aria-pressed', muted ? 'true' : 'false'); }
  function button(stage) {
    if (!stage || typeof document === 'undefined') return null;
    if (getComputedStyle(stage).position === 'static') stage.style.position = 'relative';
    const b = document.createElement('button'); b.type = 'button'; b.className = 'snd-btn';
    b.style.cssText = 'position:absolute;right:10px;top:58px;width:38px;height:38px;border-radius:50%;border:0;background:rgba(27,23,38,.62);color:#fff;display:grid;place-items:center;cursor:pointer;padding:0;-webkit-tap-highlight-color:transparent';
    b.addEventListener('pointerdown', e => e.stopPropagation()); b.addEventListener('click', e => { e.stopPropagation(); setMuted(!muted); });
    draw(b); const ov = stage.querySelector('.over'); if (ov) stage.insertBefore(b, ov); else stage.appendChild(b); buttons.push(b); return b;
  }
  // effects the engines announce (s.fx), each heard once
  const heardFx = new WeakSet();
  function fx(list, map) { for (const f of list || []) { if (heardFx.has(f)) continue; heardFx.add(f); const n = typeof map === 'function' ? map(f) : map[f.k]; if (n) play(n); } }
  G.SND = { play, amb, stretch, stretchEnd, button, fx, get muted() { return muted; }, setMuted, unlock };
})(typeof window !== 'undefined' ? window : globalThis);
