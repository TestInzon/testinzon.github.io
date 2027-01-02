/* sfx.js — v2.50.0 · sound effects, made in the browser
   ─────────────────────────────────────────────────────
   The owner, 23 Dec 2026: "It will be good if everything has a sound effect
   in the games", then "do as suggested": on by default at 60%, and
   Origin gets quiet sounds too.
   · The short sounds are synthesised here with the Web Audio API. Where a
     recorded one fits the moment better it plays first (KEN, below), and
     the synthesised one stands in until its file has loaded.
   · Its own switch and volume, apart from music: localStorage
     "tpSfxEnabled" ("0" = off; anything else, or nothing, = on) and
     "tpSfxVol" (0–1, default 0.6). Music settings don't touch it; the
     speakers in the bars open both switches (sound.js; TPSound, at the foot).
   · Easy on repeat: every sound is short; pitch varies by up to ±2%
     each time, but for the ones that say something good (TRUE); frequent sounds (key, tap) are the quietest and are
     rate-limited so they can't pile up; every note is in C major
     pentatonic (C D E G A), so effects sit with the music.
   · A sound never plays before the player has touched the page
     (browsers block that anyway), never while the tab is hidden, and
     never in a prerender.
   · TPSfx.play(name, opts) is the only entry point. Shared with the
     3D race: its start lights use "count" and "go", so the race and
     the game countdown sound the same. */
(function(){
  "use strict";
  var LS_ON = "tpSfxEnabled", LS_VOL = "tpSfxVol", LS_VOICE = "tpVoiceOn";
  function lsGet(k){ try { return localStorage.getItem(k); } catch(e){ return null; } }
  function lsSet(k, v){ try { localStorage.setItem(k, v); } catch(e){} }
  function enabled(){ return lsGet(LS_ON) !== "0"; }
  /* Dec 30, 2026 (the owner, 30 Dec 2026: recorded voices for the moments that suit them): the people's voices, that is the race's announcer,
     Impostor's narrator and whoever says hello in 13 Overworld (world-voice.js), have a switch of their own, Voices, and a way of
     their own to the speaker. Until somebody touches it, it goes with Sound effects, as it always did; the volume is the effects'. */
  function voices(){ var v = lsGet(LS_VOICE); return v === null ? enabled() : v === "1"; }
  function isVoice(name){ return /^(nar|vo)-/.test(name); }
  function may(name){ return isVoice(name) ? voices() : enabled(); }
  function volume(){ var v = parseFloat(lsGet(LS_VOL)); return isFinite(v) ? Math.min(1, Math.max(0, v)) : 0.6; }

  var ctx = null, master = null, vox = null, unlocked = false;
  /* The site as one app (one-app.js): the speaker belongs to the page that stays, so a tune goes on while the page inside changes,
     and nobody has to touch each new page first. Without it there is no stay, and each page has a speaker of its own. */
  var stay = window.TPStay || null; if (stay && stay.ctx && stay.ctx.state === "running") unlocked = true;
  function ensure(){
    if (ctx) return ctx;
    var AC = stay ? stay.AC : window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = stay && stay.ctx && stay.ctx.state !== "closed" ? stay.ctx : new AC(); if (stay) stay.ctx = ctx;
      master = ctx.createGain();
      /* A gentle limiter so stacked sounds never clip. */
      var comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14; comp.knee.value = 12; comp.ratio.value = 6;
      comp.attack.value = 0.003; comp.release.value = 0.12;
      vox = ctx.createGain();
      master.connect(comp); vox.connect(comp); comp.connect(ctx.destination);
      master.gain.value = vox.gain.value = volume();
    } catch(e){ ctx = null; }
    return ctx;
  }
  /* The first touch. A finger only counts for the browser once it lifts
     (pointerup, touchend, click), a mouse and a key as they go down, so every
     one of them is a chance; a phone call or a locked phone leaves the sound
     "interrupted", and the next touch takes it up again. */
  var TOUCHES = ["pointerdown", "keydown", "touchstart", "pointerup", "touchend", "click"];
  function resume(){ if (ctx && ctx.state !== "running" && ctx.state !== "closed" && ctx.resume) { try { var p = ctx.resume(); if (p && p.catch) p.catch(function(){}); } catch(e){} } }
  function unlock(){
    unlocked = true;
    if (ensure()) resume();
  }
  TOUCHES.forEach(function(ev){
    window.addEventListener(ev, unlock, { capture: true, passive: true });
  });
  /* A page opened by a press on the one before (Play on Home): most browsers
     let that press count here too. Where one doesn't, nothing is queued up:
     the first touch starts it, as everywhere else. */
  function wake(done){
    if (unlocked || document.prerendering) return;
    var c = ensure(); if (!c) return;
    var on = function(){ if (c.state !== "running" || unlocked) return; unlocked = true; if (done) done(); };
    try { c.addEventListener("statechange", on); if (stay) stay.hand(function(){ c.removeEventListener("statechange", on); }); } catch(e){}      // the speaker outlives this page
    resume(); on();
  }

  /* C major pentatonic, by name. */
  var N = { C4:261.63, D4:293.66, E4:329.63, G4:392.00, A4:440.00,
            C5:523.25, D5:587.33, E5:659.25, G5:783.99, A5:880.00,
            C6:1046.50, D6:1174.66, E6:1318.51, G6:1567.98, A6:1760.00,
            C3:130.81, G3:196.00, A3:220.00, E3:164.81 };

  /* v2.449.0 (the owner, 26 Dec 2026: "the bell sound sometimes plays a minor note, can we make sure only cheerful sound"):
     a sound that says something good is a piece of C major, goes up, and is always at its true pitch: two per cent either way is
     a third of a semitone, which sits askew on the music. The wobble is for thuds, clicks and what is heard many times over. */
  var TRUE = { chapelBell: 1, bell: 1, bellOff: 1, shell: 1, confirm: 1, toggleOn: 1, toggleOff: 1, join: 1, chat: 1, seal: 1, racePass: 1, raceBoost: 1, raceUp: 1, raceGift: 1, stSeal: 1, stBest: 1 };
  function jitter(name){ return TRUE[name] ? 1 : 1 + (Math.random() * 0.04 - 0.02); }
  /* And these are heard alone: the music steps back for them and comes up again. Laid over Impostor's tune, which is in A minor,
     the bell's C and E are two thirds of a minor chord. */
  var ALONE = { bell: 1, bellOff: 1, shell: 1 }, floor = null;
  function underMusic(){ if (!floor){ floor = stay && stay.floor; if (!floor){ floor = ctx.createGain(); floor.connect(ctx.destination); if (stay) stay.floor = floor; } } return floor; }
  function stepBack(name){
    if (!ALONE[name]) return;
    if (floor) try { var t = ctx.currentTime; floor.gain.cancelScheduledValues(t); floor.gain.setTargetAtTime(0.04, t, 0.012); floor.gain.setTargetAtTime(1, t + 0.42, 0.13); } catch(e){}
    if (window.TPMusic && TPMusic.stepBack) TPMusic.stepBack();
  }

  /* One voice: an oscillator through its own envelope. */
  function tone(freq, start, dur, opts){
    opts = opts || {};
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = opts.type || "sine";
    o.frequency.setValueAtTime(freq, start);
    if (opts.to) o.frequency.exponentialRampToValueAtTime(opts.to, start + dur);
    var peak = opts.gain == null ? 0.3 : opts.gain, a = opts.attack || 0.004;
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(peak, start + a);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    o.connect(g);
    if (opts.filter){
      var f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = opts.filter;
      g.connect(f); f.connect(master);
    } else g.connect(master);
    o.start(start); o.stop(start + dur + 0.02);
  }
  /* a comic sound begins and ends on the nearest note of the scale all the others keep to (C D E G A), so a wobble, a creak or a quack never sounds sour over the music: check-v2500 */
  function near(f){ var n = Math.round(12 * Math.log(f / 261.63) / Math.LN2), o = [0, 1, -1, 2, -2].map(function(d){ return n + d; }).filter(function(k){ return [0, 2, 4, 7, 9].indexOf((k % 12 + 12) % 12) >= 0; }).map(function(k){ return 261.63 * Math.pow(2, k / 12); }); return o.sort(function(a, b){ return Math.abs(Math.log(a / f)) - Math.abs(Math.log(b / f)); })[0]; }
  function wee(f, t, d, o){ o = Object.assign({}, o); if (o.to) o.to = near(o.to); tone(near(f), t, d, o); }
  /* a quack: a reed that drops, with the mouth round it */
  function quack(t, f, d){ d = d || .17; wee(f * 1.12, t, d, { to: f * .84, gain: 0.10, type: "sawtooth", attack: .012, filter: 1900 }); wee(f * 3.1, t, d * .8, { to: f * 2.4, gain: 0.05, type: "square", attack: .012, filter: 2400 }); noise(t, d * .6, { freq: 1150, q: 3, gain: 0.07, attack: .01 }); }
  /* A short burst of filtered noise: stamps, flicks, whooshes. */
  var noiseBuf = null;
  function noise(start, dur, opts){
    opts = opts || {};
    if (!noiseBuf){
      noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.6), ctx.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    var s = ctx.createBufferSource(); s.buffer = noiseBuf;
    s.loop = dur > 0.3;   /* the burst is 0.6s long; a riser is longer */
    var f = ctx.createBiquadFilter(); f.type = opts.kind || "bandpass";
    f.frequency.setValueAtTime(opts.freq || 1800, start);
    if (opts.to) f.frequency.exponentialRampToValueAtTime(opts.to, start + dur);
    f.Q.value = opts.q || 1.2;
    var g = ctx.createGain(), peak = opts.gain == null ? 0.25 : opts.gain;
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(peak, start + (opts.attack || 0.003));
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    s.connect(f); f.connect(g); g.connect(master);
    s.start(start, Math.random() * 0.3); s.stop(start + dur + 0.02);
  }

  /* The sound book. Each entry: [min gap between plays in ms, player].
     Volumes are relative; the player's volume scales them all. */
  var BOOK = {
    /* everywhere */
    tap:      [45,  function(t, j){ tone(N.G5 * j, t, 0.05, { type: "triangle", gain: 0.07 }); }],
    toggleOn: [60,  function(t, j){ tone(N.G5 * j, t, 0.06, { type: "triangle", gain: 0.12 }); tone(N.C6 * j, t + 0.05, 0.08, { type: "triangle", gain: 0.12 }); }],
    toggleOff:[60,  function(t, j){ tone(N.C6 * j, t, 0.06, { type: "triangle", gain: 0.1 }); tone(N.G5 * j, t + 0.05, 0.08, { type: "triangle", gain: 0.1 }); }],
    open:     [80,  function(t, j){ noise(t, 0.12, { freq: 700, to: 2600, gain: 0.08, q: 0.8 }); }],
    close:    [80,  function(t, j){ noise(t, 0.12, { freq: 2600, to: 700, gain: 0.07, q: 0.8 }); }],
    error:    [200, function(t, j){ tone(N.A3, t, 0.11, { type: "square", gain: 0.06, filter: 900 }); tone(N.G3, t + 0.1, 0.16, { type: "square", gain: 0.06, filter: 900 }); }],
    confirm:  [120, function(t, j){ tone(N.C5 * j, t, 0.09, { gain: 0.16 }); tone(N.G5 * j, t + 0.07, 0.16, { gain: 0.16 }); }],
    copy:     [120, function(t, j){ tone(N.D6 * j, t, 0.05, { type: "triangle", gain: 0.1 }); tone(N.A6 * j, t + 0.04, 0.08, { type: "triangle", gain: 0.1 }); }],
    /* lobby */
    join:     [150, function(t, j){ tone(N.G4 * j, t, 0.09, { gain: 0.16 }); tone(N.C5 * j, t + 0.08, 0.09, { gain: 0.16 }); tone(N.E5 * j, t + 0.16, 0.16, { gain: 0.16 }); }],
    leave:    [150, function(t, j){ tone(N.E5 * j, t, 0.09, { gain: 0.13 }); tone(N.C5 * j, t + 0.08, 0.09, { gain: 0.13 }); tone(N.G4 * j, t + 0.16, 0.14, { gain: 0.13 }); }],
    bot:      [150, function(t, j){ tone(N.C5, t, 0.05, { type: "square", gain: 0.05, filter: 2200 }); tone(N.G5, t + 0.06, 0.05, { type: "square", gain: 0.05, filter: 2200 }); tone(N.C6, t + 0.12, 0.08, { type: "square", gain: 0.05, filter: 2200 }); }],
    ready:    [100, function(t, j){ tone(N.A5 * j, t, 0.1, { type: "triangle", gain: 0.12 }); }],
    chat:     [400, function(t, j){ tone(N.C6 * j, t, 0.07, { gain: 0.08 }); tone(N.E6 * j, t + 0.07, 0.1, { gain: 0.07 }); }],
    start:    [300, function(t, j){ [N.C5, N.E5, N.G5, N.C6].forEach(function(f, i){ tone(f, t + i * 0.07, 0.14, { type: "triangle", gain: 0.14 }); }); }],
    /* countdown (shared with the 3D race's start lights) */
    count:    [300, function(t, j){ tone(N.G4, t, 0.16, { type: "square", gain: 0.09, filter: 2400 }); }],
    go:       [300, function(t, j){ tone(N.G5, t, 0.32, { type: "square", gain: 0.11, filter: 3200 }); tone(N.C6, t, 0.32, { type: "triangle", gain: 0.1 }); }],
    /* playing */
    key:      [35,  function(t, j){ noise(t, 0.025, { freq: 3800 * j, gain: 0.035, q: 2 }); }],
    correct:  [50,  function(t, j, o){ var f = [N.C5, N.D5, N.E5, N.G5, N.A5][(o && o.step || 0) % 5]; tone(f * j, t, 0.08, { type: "triangle", gain: 0.09 }); }],
    wrong:    [80,  function(t, j){ tone(N.E3 * j, t, 0.1, { type: "sine", gain: 0.2, to: N.C3 }); }],
    streak:   [300, function(t, j, o){ var lvl = (o && o.level) || 1, base = [N.C6, N.D6, N.E6][Math.min(2, lvl - 1)]; tone(base, t, 0.08, { gain: 0.12 }); tone(base * 1.5, t + 0.06, 0.16, { gain: 0.12 }); }],
    warn:     [600, function(t, j){ tone(N.A5, t, 0.06, { type: "square", gain: 0.05, filter: 2000 }); }],
    handin:   [300, function(t, j){ noise(t, 0.28, { freq: 400, to: 4000, gain: 0.12, q: 0.7, attack: 0.04 }); tone(N.G5, t + 0.18, 0.14, { gain: 0.1 }); }],
    tick:     [40,  function(t, j){ tone(N.C6 * j, t, 0.03, { type: "triangle", gain: 0.05 }); }],
    win:      [800, function(t, j){ [[N.C5,0],[N.E5,.1],[N.G5,.2],[N.C6,.32]].forEach(function(p){ tone(p[0], t + p[1], 0.22, { type: "triangle", gain: 0.15 }); });
                                    tone(N.E6, t + 0.32, 0.5, { gain: 0.09 }); tone(N.G6, t + 0.32, 0.5, { gain: 0.06 }); }],
    finish:   [800, function(t, j){ tone(N.G4, t, 0.16, { type: "triangle", gain: 0.13 }); tone(N.C5, t + 0.13, 0.16, { type: "triangle", gain: 0.13 }); tone(N.E5, t + 0.26, 0.34, { type: "triangle", gain: 0.12 }); }],
    /* v2.131.0: passing someone on the road, and being passed */
    racePass: [1500, function(t, j){ noise(t, 0.26, { freq: 500, to: 3200, gain: 0.07, q: 0.8, attack: 0.05 }); tone(N.G5 * j, t + 0.1, 0.09, { type: "triangle", gain: 0.08 }); tone(N.C6 * j, t + 0.18, 0.13, { type: "triangle", gain: 0.08 }); }],
    /* v2.270.0: somebody finishes from far back and their car shoots to the line */
    raceZoom: [600, function(t, j){ noise(t, 0.62, { freq: 320, to: 3400, gain: 0.12, q: 0.7, attack: 0.3 }); tone(N.C3, t, 0.6, { type: "sawtooth", gain: 0.07, to: 262, filter: 700 }); }],
    /* v2.900.0: a push on the road (level 1 to 3): a breath of wind and notes that climb, a leap, a gift */
    raceBoost:[140, function(t, j, o){ var l = o && o.level || 1, L = [[N.G4, N.C5], [N.G4, N.C5, N.E5], [N.C5, N.E5, N.G5, N.C6]][l - 1]; noise(t, 0.2 + l * 0.14, { freq: 420, to: 1800 + l * 900, gain: 0.05 + l * 0.022, q: 0.7, attack: 0.05 }); L.forEach(function(f, i){ tone(f, t + i * 0.055, i === L.length - 1 ? 0.2 : 0.09, { type: "triangle", gain: 0.075 + l * 0.012 }); }); }],
    raceUp:   [300, function(t, j){ noise(t, 0.34, { freq: 700, to: 2600, gain: 0.07, q: 0.8, attack: 0.1 }); tone(N.C5, t, 0.3, { type: "triangle", gain: 0.09, to: N.G5 }); }],
    raceMud:  [300, function(t, j){ noise(t, 0.16, { freq: 420, to: 130, gain: 0.16, q: 0.9 }); noise(t + 0.13, 0.22, { freq: 300, to: 90, gain: 0.13, q: 0.8 }); noise(t + 0.3, 0.2, { freq: 360, to: 120, gain: 0.09, q: 0.9 }); }],
    raceGift: [200, function(t, j){ noise(t, 0.12, { freq: 2200, to: 5200, gain: 0.08, q: 0.8 }); [N.E5, N.G5, N.C6].forEach(function(f, i){ tone(f, t + 0.03 + i * 0.05, 0.16, { type: "triangle", gain: 0.09 }); }); }],
    racePassed:[1500,function(t, j){ noise(t, 0.3, { freq: 2600, to: 420, gain: 0.07, q: 0.8, attack: 0.05 }); }],
    /* Stamp the Word */
    stamp:    [60,  function(t, j){ noise(t, 0.07, { kind: "lowpass", freq: 900, gain: 0.3 }); tone(N.G5 * j, t + 0.01, 0.09, { type: "triangle", gain: 0.1 }); }],
    stampBad: [60,  function(t, j){ noise(t, 0.09, { kind: "lowpass", freq: 380, gain: 0.32 }); tone(N.C3, t, 0.12, { gain: 0.14 }); }],
    streakLost:[300,function(t, j){ tone(N.E5, t, 0.09, { type: "triangle", gain: 0.1 }); tone(N.C5, t + 0.08, 0.09, { type: "triangle", gain: 0.1 }); tone(N.A4, t + 0.16, 0.18, { type: "triangle", gain: 0.09 }); }],
    /* Stamp the Word's film (v2.101.0, stamp-film.js) */
    stSlam:   [70,  function(t, j, o){ var g = o && o.soft ? 0.6 : 1; noise(t, 0.16, { kind: "lowpass", freq: 620, to: 160, gain: 0.42 * g }); tone(N.G3 * j, t, 0.24, { gain: 0.3 * g, to: 62 }); tone(N.E4 * j, t, 0.06, { type: "triangle", gain: 0.1 * g }); }],
    stSeal:   [120, function(t, j){ noise(t + 0.1, 0.18, { kind: "lowpass", freq: 700, to: 150, gain: 0.45 }); tone(N.G3, t + 0.1, 0.28, { gain: 0.32, to: 58 });
                                    [N.C5, N.E5, N.G5].forEach(function(f, i){ tone(f, t + 0.2 + i * 0.05, 0.42, { type: "triangle", gain: 0.08 }); }); tone(N.C6 * 2, t + 0.34, 0.35, { gain: 0.03 }); }],
    stOpen:   [800, function(t, j){ noise(t, 0.44, { freq: 240, to: 1900, gain: 0.16, q: 0.7, attack: 0.36 }); noise(t + 0.42, 0.2, { kind: "lowpass", freq: 620, to: 140, gain: 0.46 }); tone(N.G3, t + 0.42, 0.42, { gain: 0.34, to: 52 }); }],
/* v2.394.0: time's up: two low brass notes over the stamp, down onto the home note, like the close of a match (it was the church bell the owner found eerie) */
    stTime:   [800, function(t, j){ noise(t + 0.06, 0.16, { kind: "lowpass", freq: 520, gain: 0.36 }); [[N.G3, 0, 0.2, 0.12], [N.D4, 0, 0.2, 0.07], [N.C3, 0.17, 0.7, 0.12], [N.C4, 0.17, 0.7, 0.12], [N.G4, 0.17, 0.7, 0.04]].forEach(function(p){ tone(p[0], t + 0.06 + p[1], p[2], { type: "triangle", gain: p[3], attack: 0.012 }); }); }],
    stTock:   [300, function(t, j, o){ tone(o && o.hi ? N.G4 : N.D4, t, 0.05, { type: "triangle", gain: 0.13 }); noise(t, 0.05, { kind: "lowpass", freq: 420, gain: 0.2 }); tone(82, t + 0.14, 0.12, { gain: 0.16, to: 55 }); }],
    stHeat:   [300, function(t, j){ noise(t, 0.3, { freq: 500, to: 4200, gain: 0.13, q: 0.6, attack: 0.18 }); tone(N.E6, t + 0.26, 0.16, { type: "triangle", gain: 0.1 }); }],
    stBest:   [800, function(t, j){ noise(t + 0.1, 0.12, { kind: "lowpass", freq: 900, gain: 0.4 }); tone(N.G3, t + 0.1, 0.25, { gain: 0.26, to: 65 }); [N.C5, N.E5, N.G5, N.C6, N.E6].forEach(function(f, i){ tone(f, t + 0.22 + i * 0.07, 0.4, { type: "triangle", gain: 0.1 }); }); }],
    stPage:   [200, function(t, j){ noise(t + 0.22, 0.2, { freq: 1500, to: 5200, gain: 0.09, q: 0.7, attack: 0.09 }); }],
    /* Impostor: suspense. Low notes carry a knock or an octave above, so a
       phone's small speaker still has something to play. */
    deal:     [400, function(t, j){ noise(t + 0.12, 0.26, { freq: 500, to: 3600, gain: 0.14, q: 0.7, attack: 0.05 }); noise(t + 0.62, 0.06, { kind: "lowpass", freq: 1100, gain: 0.26 }); tone(N.A3, t + 0.62, 0.5, { type: "triangle", gain: 0.12 }); }],
    flip:     [200, function(t, j){ noise(t, 0.2, { freq: 900, to: 5200, gain: 0.13, q: 0.8, attack: 0.03 }); noise(t + 0.24, 0.05, { kind: "lowpass", freq: 1500, gain: 0.2 }); }],
    reveal:   [400, function(t, j){ [N.C5, N.E5, N.G5].forEach(function(f, i){ tone(f, t + i * 0.05, 0.5, { type: "triangle", gain: 0.1 }); }); tone(N.C6, t + 0.15, 0.7, { gain: 0.07 }); }],
    sting:    [400, function(t, j){ [N.A3, N.C4, N.E4].forEach(function(f){ tone(f, t, 1.1, { type: "sawtooth", gain: 0.06, filter: 900, attack: 0.02 }); }); tone(N.A3 / 2, t, 0.9, { gain: 0.22 }); }],
    debate:   [400, function(t, j){ tone(N.A3, t, 0.3, { type: "triangle", gain: 0.15 }); tone(N.E4, t + 0.14, 0.3, { type: "triangle", gain: 0.13 }); tone(N.A4, t + 0.28, 0.5, { type: "triangle", gain: 0.11 }); }],
    hush:     [600, function(t, j){ noise(t, 1.7, { freq: 260, to: 2400, gain: 0.07, q: 1.6, attack: 1.4 }); tone(N.A3, t, 1.8, { type: "sawtooth", gain: 0.05, filter: 600, attack: 0.9, to: N.C4 }); }],
    heart:    [300, function(t, j, o){ var v = o && o.soft ? 0.6 : 1;
                                    tone(110, t, 0.16, { gain: 0.42 * v, to: 52 }); noise(t, 0.05, { kind: "lowpass", freq: 420, gain: 0.3 * v });
                                    tone(98, t + 0.2, 0.18, { gain: 0.3 * v, to: 48 }); noise(t + 0.2, 0.05, { kind: "lowpass", freq: 340, gain: 0.2 * v }); }],
    unmask:   [600, function(t, j){ tone(N.E3, t, 0.8, { gain: 0.45, to: 42 }); noise(t, 0.3, { kind: "lowpass", freq: 900, gain: 0.34 }); noise(t, 0.7, { kind: "highpass", freq: 4200, gain: 0.05 });
                                    [N.A3, N.C4, N.E4, N.A4].forEach(function(f){ tone(f, t + 0.02, 1.4, { type: "sawtooth", gain: 0.055, filter: 1500, attack: 0.01 }); }); }],
    /* Origin: quiet */
    flick:    [40,  function(t, j){ noise(t, 0.05, { kind: "highpass", freq: 2400 * j, gain: 0.04, q: 0.6 }); }],
    seal:     [300, function(t, j){ tone(N.G5, t, 0.3, { gain: 0.08 }); tone(N.C6, t + 0.08, 0.4, { gain: 0.06 }); }],
    milestone:[800, function(t, j){ [N.G5, N.C6, N.E6].forEach(function(f, i){ tone(f, t + i * 0.09, 0.4, { gain: 0.08 }); }); }],
    /* v2.279.0: shells land: two soft drops of a marimba, like something small put down */
    /* v2.279.0: My house, each vehicle as it is tried */
    rideCar:       [300, function(t, j){ tone(65.41 * j, t, 0.5, { type: "sawtooth", gain: 0.12, filter: 620, to: N.C3 * j }); tone(98 * j, t + 0.42, 0.42, { type: "sawtooth", gain: 0.08, filter: 480, to: 65.41 * j }); }],
    rideMotorbike: [300, function(t, j){ [0, 0.3].forEach(function(d, i){ tone(82.41 * j, t + d, 0.3, { type: "sawtooth", gain: 0.12, filter: 900, to: (i ? N.C4 : N.G3) * j }); tone(41.2 * j, t + d, 0.3, { type: "square", gain: 0.05, filter: 420, to: 98 * j }); }); tone(N.G3 * j, t + 0.6, 0.45, { type: "sawtooth", gain: 0.07, filter: 700, to: 65.41 * j }); }],
    rideSkateboard:[300, function(t, j){ noise(t, 0.05, { freq: 1500 * j, gain: 0.26, q: 1.4 }); noise(t + 0.09, 0.05, { freq: 1100 * j, gain: 0.2, q: 1.4 }); noise(t + 0.14, 0.62, { freq: 520 * j, to: 900 * j, gain: 0.13, q: 0.9, attack: 0.08 }); }],
    rideHoverboard:[300, function(t, j){ tone(110 * j, t, 0.9, { type: "sine", gain: 0.16, to: N.C4 * j }); tone(N.A3 * j, t, 0.9, { type: "triangle", gain: 0.06, to: N.C5 * j }); noise(t + 0.1, 0.8, { freq: 900, to: 2600, gain: 0.05, q: 0.8, attack: 0.3 }); }],
    rideGlider:    [300, function(t, j){ noise(t, 0.16, { freq: 420 * j, gain: 0.16, q: 1 }); noise(t + 0.12, 1.2, { freq: 500 * j, to: 1300 * j, gain: 0.17, q: 0.8, attack: 0.45 }); }],
    /* a helper comes in its puff of sparkles, and goes (helper3d.js): small glass notes up, and down again */
    helperCome: [200, function(t, j){ noise(t, 0.3, { freq: 2400, to: 6200, gain: 0.05, q: 0.8, attack: 0.06 }); [N.G5, N.C6, N.E6, N.G5 * 2].forEach(function(f, i){ tone(f * j, t + i * 0.055, 0.22, { type: "sine", gain: 0.09 }); }); }],
    /* a feeling shared with those around (feelings.js): three small notes each, up or level, never a minor one; sad and praying are two soft low ones */
    feHello:  [160, function(t, j){ [N.G5, N.C6].forEach(function(f, i){ tone(f, t + i * 0.09, 0.2, { type: "sine", gain: 0.11 }); }); }],
    feJoy:    [160, function(t, j){ [N.C5, N.E5, N.G5, N.C6].forEach(function(f, i){ tone(f, t + i * 0.06, 0.22, { type: "triangle", gain: 0.1 }); }); }],
    feLaugh:  [160, function(t, j){ [N.G5, N.E5, N.G5, N.C6].forEach(function(f, i){ tone(f, t + i * 0.085, 0.09, { type: "triangle", gain: 0.11 }); }); }],
    feThanks: [160, function(t, j){ [N.E5, N.G5, N.C6].forEach(function(f, i){ tone(f, t + i * 0.1, 0.34, { type: "sine", gain: 0.1 }); }); }],
    feWow:    [160, function(t, j){ tone(N.C5, t, 0.2, { type: "sine", gain: 0.12, to: N.C6 }); tone(N.E6, t + 0.18, 0.24, { type: "sine", gain: 0.07 }); }],
    feGo:     [160, function(t, j){ [[N.G4, 0], [N.C5, 0.1], [N.C5, 0.2], [N.G5, 0.3]].forEach(function(p){ tone(p[0], t + p[1], p[1] === 0.3 ? 0.3 : 0.09, { type: "triangle", gain: 0.12 }); }); }],
    feSoft:   [160, function(t, j){ [N.C4, N.G4].forEach(function(f, i){ tone(f, t + i * 0.16, 0.6, { type: "sine", gain: 0.13, attack: 0.05 }); tone(f * 2, t + i * 0.16, 0.5, { type: "sine", gain: 0.03, attack: 0.05 }); }); }],
    feLove:   [160, function(t, j){ [N.C5, N.G5, N.E6].forEach(function(f, i){ tone(f, t + i * 0.12, 0.45, { type: "sine", gain: 0.09, attack: 0.02 }); }); }],
    /* two or more feel the same: the chord they make together */
    /* a crust breaks (bread.js): six dry cracks, the loaf gives way, and a warm third under it */ breadBreak: [500, function(t, j){ [0, .035, .06, .10, .13, .19].forEach(function(d, i){ noise(t + d, .03 + .012 * (i % 3), { freq: (i % 2 ? 2100 : 3400) * j, to: 900, gain: .15 - .012 * i, q: 1.4 }); }); noise(t + .02, .22, { freq: 620, to: 260, gain: .11, q: .7 }); [N.C5, N.E5].forEach(function(f, i){ tone(f, t + .2 + i * .09, .5, { type: "sine", gain: .07, attack: .02 }); }); }],
    /* energised (energy.js): a warm run up, held at the top */ energised: [600, function(t, j){ [N.C5, N.E5, N.G5, N.C6].forEach(function(f, i){ tone(f, t + i * 0.085, 0.62 - i * 0.06, { type: "triangle", gain: 0.085, attack: 0.01 }); }); [N.E6, N.G5 * 2].forEach(function(f, i){ tone(f, t + 0.38 + i * 0.07, 0.8, { type: "sine", gain: 0.05, attack: 0.02 }); }); }],
    /* a sip of water (world-well.js): drawn in softly, then it goes down */ sip: [140, function(t, j){ noise(t, 0.17, { freq: 950 * j, to: 2300 * j, gain: 0.045, q: 2.6, attack: 0.05 }); tone(N.G3 * j, t + 0.18, 0.1, { type: "sine", gain: 0.17, to: N.E4 * j }); tone(N.G4 * j, t + 0.255, 0.06, { type: "sine", gain: 0.06, to: N.C4 * j }); }],
    feWith:   [160, function(t, j){ [N.C5, N.E5, N.G5, N.C6].forEach(function(f, i){ tone(f, t + i * 0.025, 0.7, { type: "sine", gain: 0.085 }); }); tone(N.E6, t + 0.2, 0.5, { type: "sine", gain: 0.05 }); }],
    helperGo:   [200, function(t, j){ noise(t, 0.34, { freq: 5200, to: 1800, gain: 0.05, q: 0.8, attack: 0.05 }); [N.G5 * 2, N.E6, N.C6].forEach(function(f, i){ tone(f * j, t + i * 0.06, 0.2, { type: "sine", gain: 0.075 }); }); }],
    shell:    [500, function(t, j){ tone(N.G5 * j, t, 0.16, { type: "sine", gain: 0.16 }); tone(N.G5 * j * 4, t, 0.04, { type: "sine", gain: 0.03 }); tone(N.C6 * j, t + 0.1, 0.24, { type: "sine", gain: 0.13 }); tone(N.E5 * j, t + 0.1, 0.24, { type: "sine", gain: 0.08 }); tone(N.C6 * j * 4, t + 0.1, 0.04, { type: "sine", gain: 0.025 }); }],
    /* The bell at the top right opens and closes its list: only ever the recorded pair (KEN below), up the C major
       chord, and up again onto the high C, softer. v2.410.0: nothing stands in for them (null). A stand-in in triangle tones played for the first press on every
       game page, and the owner, for whom Home rang right, asked why Fast & Victorious still sounded "eerie". */
    bell:     [120, null],
    bellOff:  [120, null],
    walk:     [200, function(t, j){ noise(t, 0.08, { kind: "lowpass", freq: 420 * j, gain: 0.05, q: 0.7 }); }],
    /* friends together in a garage (v2.692.0): recordings only, ready before they are needed */
    knock:    [600, null],
    doorUp:   [900, null],
    clap:     [140, null],
    shutter:  [300, null],
    /* Paddy's copies (mime3d.js): copied; leaves beating like mad for as long as he flaps; down he comes on a slide whistle; and sits, boing */
    copyGot: [600, function(t){ [523.25, 659.25, 783.99, 1046.5].forEach(function(f, i){ tone(f, t + i * .07, 0.20, { gain: 0.10 }); tone(f * 2, t + i * .07, 0.09, { gain: 0.03 }); }); }],
    mimeFlap: [500, function(t){ for (var i = 0; i < 8; i++){ noise(t + i * .109, 0.085, { freq: 900 + i * 90, to: 2200, q: .9, gain: 0.11, attack: .012 }); wee(260 + i * 26, t + i * .109, 0.075, { to: 420 + i * 30, gain: 0.05, type: "triangle" }); } }],
    mimeFall: [400, function(t){ wee(1180, t, 0.42, { to: 392, gain: 0.10, type: "triangle", attack: .02 }); }],
    mimeSit:  [400, function(t){ wee(130, t, 0.16, { to: 70, gain: 0.22 }); [0, .10, .19, .27].forEach(function(d, i){ wee(300 - i * 20, t + .03 + d, 0.10, { to: 520 - i * 50, gain: 0.09 - i * .018, type: "triangle" }); }); [783.99, 1046.5, 1318.5].forEach(function(f, i){ wee(f, t + .36 + i * .11, 0.16, { gain: 0.035 }); }); }],
    /*   can copy again; not yet; upside down, huh?; quack, and a last big one; a spring pressed, let go, and wobbling on; round and round; a thin stem bends; out of the hole; a ring blown up, sat on, and let go; a pot set down, and rattling */
    copyReady:[520, function(t){ [659.25, 880, 1318.5].forEach(function(f, i){ tone(f, t + i * .08, 0.20, { gain: 0.08 }); tone(f * 2, t + i * .08, 0.10, { gain: 0.02 }); }); }],
    copyWait: [260, function(t){ [523.25, 659.25].forEach(function(f, i){ tone(f, t + i * .09, 0.11, { gain: 0.07, type: "triangle" }); }); }],
    mimeHuh:  [420, function(t){ wee(392, t, 0.12, { gain: 0.09, type: "triangle" }); wee(440, t + .15, 0.24, { to: 784, gain: 0.10, type: "triangle" }); }],
    mimeQuack:  [260, function(t){ quack(t, 262); }], mimeQuack2: [260, function(t){ quack(t, 330); }], mimeQuack3: [260, function(t){ quack(t, 392); }],
    mimeHonk: [620, function(t){ quack(t, 196, .30); quack(t + .30, 262, .16); }],
    mimeCreak:[560, function(t){ for (var i = 0; i < 7; i++) wee(150 + i * 34, t + i * .060, 0.05, { to: 190 + i * 40, gain: 0.05, type: "square" }); }],
    mimeSpring: [760, function(t){ for (var i = 0; i < 9; i++) wee(210 + (i % 2 ? 190 : 0) + i * 26, t + i * .068, 0.10, { to: 420 - (i % 2 ? 120 : 0) + i * 26, gain: 0.13 * (1 - i * .085), type: "triangle" }); }],
    mimeTwang:[520, function(t){ for (var i = 0; i < 6; i++) wee(300 + (i % 2 ? 120 : 0), t + i * .072, 0.09, { to: 380 - (i % 2 ? 60 : 0), gain: 0.07 * (1 - i * .13), type: "triangle" }); }],
    mimeWhirl:[900, function(t){ for (var i = 0; i < 5; i++) wee(880 - i * 90, t + i * .17, 0.16, { to: 620 - i * 60, gain: 0.07, type: "triangle", attack: .03 }); }],
    mimeBend: [900, function(t){ wee(720, t, 0.82, { to: 240, gain: 0.08, type: "triangle", attack: .05 }); for (var i = 0; i < 6; i++) noise(t + i * .12, 0.03, { freq: 1500 - i * 130, q: 3, gain: 0.07 }); }],
    mimePop:  [300, function(t){ wee(180, t, 0.12, { to: 880, gain: 0.17 }); noise(t, 0.05, { freq: 1600, q: 1, gain: 0.08 }); }],
    mimePuff: [420, function(t){ [0, .15].forEach(function(d, i){ noise(t + d, 0.11, { freq: 700 + i * 200, to: 1900, q: .8, gain: 0.10, attack: .03 }); wee(330 + i * 110, t + d, 0.11, { to: 440 + i * 130, gain: 0.04, type: "triangle" }); }); }],
    mimeFlop: [420, function(t){ wee(170, t, 0.16, { to: 75, gain: 0.22 }); [0, .09, .17].forEach(function(d, i){ wee(420 - i * 50, t + .05 + d, 0.08, { to: 640 - i * 90, gain: 0.08 - i * .02, type: "triangle" }); }); }],
    mimeHiss: [760, function(t){ noise(t, 0.66, { freq: 2600, to: 900, q: 1.1, gain: 0.09, attack: .02 }); for (var i = 0; i < 7; i++) wee(520 - i * 34, t + i * .088, 0.07, { to: 430 - i * 28, gain: 0.055, type: "sawtooth" }); }],
    mimeClang:[420, function(t){ [523.25, 1318.5, 1567.98, 2637].forEach(function(f, i){ wee(f, t, 0.34 - i * .06, { gain: 0.07 - i * .013 }); }); noise(t, 0.03, { freq: 3000, q: 1, gain: 0.09 }); }],
    mimeRattle:[820, function(t){ for (var i = 0; i < 7; i++){ wee(1046.5 + (i % 2) * 272, t + i * .105, 0.07, { gain: 0.05 * (1 - i * .08) }); noise(t + i * .105, 0.03, { freq: 2200, q: 2, gain: 0.04 }); } }],
    /* and something hidden: three notes that twinkle upwards */ senseHid: [520, function(t){ [783.99, 1046.5, 1318.5].forEach(function(f, i){ tone(f, t + i * .085, 0.26, { gain: 0.09 }); tone(f * 2, t + i * .085, 0.12, { gain: 0.03 }); }); }],
    /* Paddy's Sense: the wave goes out, and up the scale for each thing it finds (sense3d.js) */
    senseGo:  [420, function(t, j){ tone(196, t, 0.34, { gain: 0.10, to: 392 }); tone(294, t + 0.05, 0.30, { gain: 0.05, to: 587 }); }],
    sense1:   [240, function(t){ tone(523.25, t, 0.20, { gain: 0.10 }); tone(1046.5, t, 0.10, { gain: 0.03 }); }], sense2: [240, function(t){ tone(587.33, t, 0.20, { gain: 0.10 }); tone(1174.7, t, 0.10, { gain: 0.03 }); }], sense3: [240, function(t){ tone(659.25, t, 0.20, { gain: 0.10 }); tone(1318.5, t, 0.10, { gain: 0.03 }); }],
    sense4:   [240, function(t){ tone(783.99, t, 0.20, { gain: 0.10 }); tone(1568, t, 0.10, { gain: 0.03 }); }], sense5: [240, function(t){ tone(880, t, 0.20, { gain: 0.10 }); tone(1760, t, 0.10, { gain: 0.03 }); }], sense6: [260, function(t){ tone(1046.5, t, 0.24, { gain: 0.10 }); tone(2093, t, 0.10, { gain: 0.03 }); }],
    walkOut:  [200, function(t, j){ noise(t, 0.1, { freq: 1300 * j, gain: 0.03, q: 0.6 }); }],
    /* the same steps on other ground (world-tracks.js) */
    stepStone: [200, function(t, j){ noise(t, 0.08, { freq: 1700 * j, gain: 0.028, q: 0.7 }); }],
    stepWood:  [220, function(t, j){ noise(t, 0.09, { freq: 620 * j, gain: 0.035, q: 1.1 }); }],
    stepSnow:  [300, function(t, j){ noise(t, 0.16, { freq: 2300 * j, gain: 0.022, q: 0.5 }); }],
    stepSand:  [280, function(t, j){ noise(t, 0.14, { freq: 950 * j, gain: 0.026, q: 0.5 }); }],
    wade:     [230, function(t, j){ noise(t, 0.2, { freq: 900 * j, gain: 0.04, q: 0.8 }); }],
    /* riding through the world (ride3d.js, v2.731.0): only ever the recorded ones; the toot when a called ride has come is two notes on a small horn */
    /* a body on the run in the village (square-move.js): drawn by code, tools/move-sounds.py; landing and hands on an edge are Kenney's */
    mvJump: [150, null], mvJump2: [150, null], mvJump3: [300, null], mvLeap: [200, null], mvKick: [140, null], mvBounce: [200, null], mvLand: [160, null], mvSkid: [300, null], mvSlide: [700, null], mvGrab: [160, null],
    /* the coach on the grass (coach3d.js): its whistle, a laugh, Maggie's song; drawn by code, tools/coach-sounds.py */
    coachWhistle: [1200, null], coachPip: [250, null], coachLaugh: [900, null], coachSong: [2500, null], mvSing: [0, null],
    rideBump:    [260, null],
    rideKnock:   [160, null],
    rideThump:   [240, null],
    rideOn:      [200, null],
    rideOff:     [200, null],
    rideLift:    [500, null],
    rideOpen:    [400, null],
    seaWave:  [900, function(t){ noise(t, 3.4, { freq: 700, gain: 0.03, q: 0.4 }); }],
    chapelBell:  [500, null],   /* the bell of the village's chapel */
    rideSplash:  [260, null],
    rideCall: [400, function(t, j){ tone(N.G5, t, 0.09, { type: "triangle", gain: 0.10 }); tone(N.C6, t + 0.10, 0.20, { type: "triangle", gain: 0.11 }); }],
    rideCame: [900, function(t, j){ [0, 0.17].forEach(function(at, i){ tone(N.C5, t + at, i ? 0.16 : 0.09, { type: "square", gain: 0.028 }); tone(N.E5, t + at, i ? 0.16 : 0.09, { type: "square", gain: 0.024 }); }); }],
    /* things for two (two.js): the beat, a push on it, the windlass, a splash, the water shooting in, the old wheel. Recorded ones that are here already */
    twoBeat: [300, null], twoTok: [120, null], twoCreak: [300, null], twoSplash: [300, null], twoWater: [2000, null], twoWheel: [2000, null],
    /* the village's tree (tree.js): the water out of the can, and the tree that grows */
    treePour: [600, null], treeUp: [900, null],
    /* fishing and the rental boats (waterside.js): only ever the recorded ones */
    fishCast: [300, null],
    fishPlop: [120, null],
    fishBite: [400, null],
    fishHook: [300, null],
    fishPull: [300, null],
    fishSlip: [300, null],
    fishTick: [60, null],
    fishOut: [500, null],
    fishKept: [400, null],
    fishBack: [300, null],
    fishCall: [900, null],
    fishTip: [300, null],
    diveIn: [300, null], diveUp: [300, null], diveBreath: [900, null], divePearl: [200, null], diveSet: [90, null], diveLow: [900, null], diveGate: [900, null],      // under water (reef.js)
    boatOn: [300, null],
    boatOff: [300, null],
    boatBump: [400, null],
    /* achievements */
    achievement:[800,function(t, j){ tone(N.C6, t, 0.12, { type: "triangle", gain: 0.13 }); tone(N.G6, t + 0.09, 0.12, { type: "triangle", gain: 0.12 });
                                    tone(N.C6 * 2, t + 0.18, 0.4, { gain: 0.08 }); noise(t + 0.18, 0.3, { kind: "highpass", freq: 6000, gain: 0.03 }); }]
  };

  var lastAt = {}, pendingTap = null, lastAny = 0;
  function play(name, opts){
    try {
      var entry = BOOK[name];
      if (!entry || !enabled() || !unlocked) return false;
      if (document.hidden || document.prerendering) return false;
      if (volume() <= 0) return false;
      var now = (window.performance && performance.now()) || Date.now();
      if (lastAt[name] && now - lastAt[name] < entry[0]) return false;
      var c = ensure(); if (!c) return false;
      if (c.state === "suspended" && c.resume) { try { c.resume(); } catch(e){} }
      lastAt[name] = now;
      stepBack(name);
      if (name !== "tap"){
        lastAny = name === "bellOff" ? now + 400 : now;   /* a press beside the list closes it before the click comes: one sound, no tap on top */
        if (pendingTap){ clearTimeout(pendingTap); pendingTap = null; }
      }
      if (kenPlay(name, opts || {})) return true;
      if (!entry[1]) return kenSoon(name, opts || {});
      master.gain.setValueAtTime(volume(), c.currentTime);
      entry[1](c.currentTime + 0.005, jitter(name), opts || {});
      return true;
    } catch(e){ return false; }
  }

  /* Taps and switches, everywhere: a button press plays the tap
     unless something more specific played for the same press. */
  document.addEventListener("click", function(e){
    var el = e.target && e.target.closest && e.target.closest("button, a.btn, a.button, [role=button], .mode-choice");
    if (!el || el.disabled) return;
    if (el.id === "sbToggleBtn") return;   /* the menu plays open/close itself, below */
    var at = (window.performance && performance.now()) || Date.now();
    if (pendingTap) clearTimeout(pendingTap);
    pendingTap = setTimeout(function(){ pendingTap = null; if (lastAny < at) play("tap"); }, 0);
  }, true);
  document.addEventListener("change", function(e){
    var el = e.target;
    if (el && el.type === "checkbox" && !el.hasAttribute("data-sfx-quiet")) play(el.checked ? "toggleOn" : "toggleOff");
  }, true);
  document.addEventListener("click", function(e){
    var b = e.target && e.target.closest && e.target.closest("#sbToggleBtn");
    if (!b) return;
    setTimeout(function(){ play(b.getAttribute("aria-expanded") === "true" ? "open" : "close"); }, 0);
  }, false);

  /* v2.65.0 · the race announcer (the owner, 23 Dec 2026: an announcer on the
     countdown, voiced in ElevenLabs). Ten recorded lines live in
     assets/announcer/: en-* is "David - Sports Arena Announcer", ko-* is
     "Junho - Energetic and Fun", each with its leading silence trimmed.
     TPSfx.say(line, lang): line is "ready", "3", "2", "1" or "go"; lang
     "ko" picks Korean, anything else English, so the two always come as a
     pair. Same switch, volume, first-touch and hidden-tab rules as every
     other effect. A new line fades out the one before it, so the count
     never talks over itself. A line that isn't decoded in time is
     skipped, never played late. */
  var VOICE_LINES = ["ready", "3", "2", "1", "go"];
  var VOICE_V = "2.65.0", VOICE_GAIN = 0.9, VOICE_LATE_MS = 250;
  var shut = {};   // put away by letGo(): a tap doesn't open it again, only somebody who needs it does
  var voiceRaw = {}, voiceBuf = {}, voiceBusy = {}, voiceWait = {}, voiceNow = null;
  function voiceKey(line, lang){ return (lang === "ko" ? "ko" : "en") + "-" + line; }
  /* v2.410.0: a short recording is made ready the moment it lands, also before the first touch: that needs no speaker, so no
     touch (an OfflineAudioContext). All of a game's were made ready together at the first touch, and whatever that
     touch was to play came too early and had its stand-in. */
  var SHORT = 45000, quietCtx = null;
  function maker(){
    if (ctx || unlocked) return ensure();
    var O = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    try { return quietCtx = quietCtx || (O ? new O(1, 1, 44100) : null); } catch(e){ return null; }
  }
  function voiceDecode(key, done){
    var c = maker();
    if (!c || !voiceRaw[key]) return;
    if (voiceBusy[key]){ if (done) (voiceWait[key] = voiceWait[key] || []).push(done); return; }
    voiceBusy[key] = true; delete shut[key];
    var copy = voiceRaw[key].slice(0);
    var ok = function(b){ voiceBuf[key] = b; voiceBusy[key] = false; if (done) done(); (voiceWait[key] || []).splice(0).forEach(function(f){ f(); }); };
    var bad = function(){ voiceBusy[key] = false; };
    try { var p = c.decodeAudioData(copy, ok, bad); if (p && p.catch) p.catch(bad); } catch(e){ bad(); }
  }
  /* v2.316.0: the long loops (music, the sound of a place) are big. Fetched ahead they wait for the small sounds
     and go one by one, so that on a slow line the count and the stamps aren't held up behind a song. A loop that
     is due now (soon) goes at once. */
  var LONG = /^sfx\/((fv2|st2|imp-bed|i3-bed|rp)-|hs-[a-z]+$|ow-[a-z]+(-n)?$)/, small = 0, long = 0, queue = [];
  function more(){ if (small || long) return; var k = queue.shift(); if (k) voiceFetch(k); }
  function voiceFetch(key, done, soon){
    if (voiceRaw[key] || !window.fetch) return more();
    var big = LONG.test(key);
    if (big && !soon && !voiceBusy["f" + key] && (small || long)){ if (queue.indexOf(key) < 0) queue.push(key); return; }
    if (voiceBusy["f" + key]){ if (done) (voiceWait["f" + key] = voiceWait["f" + key] || []).push(done); return; }   /* already on its way: told when it lands */
    voiceBusy["f" + key] = true; if (big) long++; else small++;
    var over = function(){ if (big) long--; else small--; more(); };
    fetch("assets/" + (key.slice(0, 4) === "sfx/" ? key + ".mp3?v=" + CLIP_V : "announcer/" + key + ".mp3?v=" + VOICE_V), big && !soon ? { priority: "low" } : undefined).then(function(r){
      if (!r.ok) throw new Error(r.status);
      return r.arrayBuffer();
    }).then(function(ab){
      voiceRaw[key] = ab; voiceBusy["f" + key] = false; over();
      if (unlocked || ab.byteLength < SHORT) voiceDecode(key, done);
      (voiceWait["f" + key] || []).splice(0).forEach(function(f){ f(); });
    }).catch(function(){ if (voiceBusy["f" + key]){ voiceBusy["f" + key] = false; over(); } });
  }
  function preloadVoice(lang){
    VOICE_LINES.forEach(function(l){ voiceFetch(voiceKey(l, lang)); });
  }
  function voiceStart(buf){
    var c = ctx, t = c.currentTime;
    if (voiceNow){
      try { voiceNow.g.gain.setTargetAtTime(0.0001, t, 0.03); voiceNow.s.stop(t + 0.15); } catch(e){}
      voiceNow = null;
    }
    var s = c.createBufferSource(), g = c.createGain();
    s.buffer = buf; g.gain.value = VOICE_GAIN;
    s.connect(g); g.connect(vox);
    vox.gain.setValueAtTime(volume(), t);
    s.start(t);
    var me = { s: s, g: g };
    s.onended = function(){ if (voiceNow === me) voiceNow = null; };
    voiceNow = me;
  }
  function say(line, lang){
    try {
      if (VOICE_LINES.indexOf(line) < 0 || !voices() || !unlocked) return false;
      if (document.hidden || document.prerendering) return false;
      var c = ensure();
      if (!c) return false;
      if (c.state === "suspended" && c.resume) { try { c.resume(); } catch(e){} }
      var key = voiceKey(line, lang);
      if (voiceBuf[key]){ voiceStart(voiceBuf[key]); return true; }
      var asked = Date.now();
      var late = function(){ if (Date.now() - asked <= VOICE_LATE_MS && voiceBuf[key] && voices() && !document.hidden) voiceStart(voiceBuf[key]); };
      if (voiceRaw[key]) voiceDecode(key, late); else voiceFetch(key, late);
      return false;
    } catch(e){ return false; }
  }
  /* Decode whatever was fetched before the first touch, as soon as it lands. */
  ["pointerdown", "keydown", "touchstart"].forEach(function(ev){
    window.addEventListener(ev, function(){
      Object.keys(voiceRaw).forEach(function(k){ if (!voiceBuf[k] && !shut[k]) voiceDecode(k); });
    }, { capture: true, passive: true });
  });

  /* v2.102.0 · recorded scenes (the owner, 24 Dec 2026: "satisfying sound", "cinematic"):
     longer clips in assets/sfx/NAME.mp3, any game may add its own.
     TPSfx.preloadClips(names) fetches early; TPSfx.clip(name, { gain, at })
     plays one, from `at` seconds in; TPSfx.stopClip(name) fades it out (no
     name: all). Same switch, volume, first-touch and hidden-tab rules as the
     rest, and switching effects off or leaving the tab stops a clip midway. A
     clip that isn't ready within a quarter second is skipped, never late. */
  var CLIP_V = "2.194.0", clipOn = [];
  function clipKey(name){ return "sfx/" + name; }
  /* loops of minutes, open in memory: open() has them ready to start on the beat, letGo() frees the ones
     nobody needs now (the file itself stays, so nothing is fetched twice; one that is playing plays on) */
  function open(names){ names.forEach(function(n){ var k = clipKey(n); if (unlocked && voiceRaw[k] && !voiceBuf[k]) voiceDecode(k); }); }
  function letGo(names){ names.forEach(function(n){ var k = clipKey(n); if (voiceBuf[k]){ delete voiceBuf[k]; shut[k] = 1; } }); }
  function preloadClips(names){ (names || []).forEach(function(n){ if (/^[a-z0-9-]+$/.test(n)) voiceFetch(clipKey(n)); }); preload(names); }

  /* v2.192.0 · Kenney's recorded sounds first (the owner, 25 Dec 2026:
     "prioritise Kenney's sounds but make sure they do fit the scenes").
     One line for each moment that has one: its files in assets/sfx/, taken
     in turn, and how loud. The moments keep their names, so no game page
     changes; until a file has loaded, or if it never does, the sound we
     made plays as before. To go back to ours for a moment, take its line
     out. Cut by tools/kenney-sounds.py; Kenney's packs are CC0. */
  var KEN = {
    /* Stamp the Word */
    stamp:      [["k-stamp-1", "k-stamp-2", "k-stamp-3", "k-stamp-4"], 1.25],
    stampBad:   [["k-miss-1", "k-miss-2", "k-miss-3"], 0.8],
    stSlam:     [["k-slam"], 0.7],
    stSeal:     [["k-seal"], 0.7],
    stOpen:     [["k-open"], 0.65],
    stTime:     [["k-over"], 0.85],
    stTock:     [["k-tock"], 0.8],
    stTockHi:   [["k-tock-hi"], 0.85],
    stBest:     [["k-best"], 0.8],
    stPage:     [["k-page-1", "k-page-2", "k-page-3"], 0.45],
    /* Impostor */
    "imp-deal":  [["k-card-in"], 1.35],
    "imp-flip":  [["k-card-turn"], 1.3],
    "imp-vote":  [["k-vote-1", "k-vote-2", "k-vote-3"], 1],
    "imp-ready": [["k-ready"], 1.8],
    "i3-page":   [["k-lib-page"], 0.7],
    "i3-creak":  [["k-lib-creak"], 0.65],
    "i3-thud":   [["k-lib-thud"], 0.8],
    /* Fast & Victorious, and the podium */
    boom:       [["k-boom"], 1.1],
    /* the bell at the top right */
    bell:       [["k-bell-in"], 1],
    bellOff:    [["k-bell-out"], 1],
    /* one's own steps through the garage, in the house and outside it (v2.560.0) */
    walk:       [["k-walk-1", "k-walk-2", "k-walk-3"], 1],
    walkOut:    [["k-out-1", "k-out-2", "k-out-3"], 1],
    stepStone:  [["k-st-stone-1", "k-st-stone-2", "k-st-stone-3"], 1],
    stepWood:   [["k-st-wood-1", "k-st-wood-2", "k-st-wood-3"], 1],
    stepSnow:   [["k-st-snow-1", "k-st-snow-2", "k-st-snow-3"], 1],
    stepSand:   [["k-st-sand-1", "k-st-sand-2", "k-st-sand-3"], 1],
    wade:       [["w-wade-1", "w-wade-2", "w-wade-3"], 0.5],   /* a step through shallow water, drawn by code (tools/world-sounds.py) */
    seaWave:    [["w-wave"], 0.62],   /* one wave up the sand of the beach road and back, drawn by code too */
    /* friends together in a garage: a knock, the door, a high five, the photo (v2.692.0) */
    knock:      [["k-knock-1", "k-knock-2"], 1],
    doorUp:     [["k-door-up"], 0.8],
    clap:       [["k-five-1", "k-five-2"], 0.9],
    shutter:    [["k-shutter"], 0.9],
    /* riding through the world (v2.731.0) */
    mvJump: [["mv-jump-1"], 0.34], mvJump2: [["mv-jump-2"], 0.36], mvJump3: [["mv-jump-3"], 0.40], mvLeap: [["mv-leap"], 0.40], mvKick: [["mv-kick"], 0.38], mvBounce: [["mv-bounce"], 0.42], mvSkid: [["mv-skid"], 0.30], mvSlide: [["mv-slide"], 0.30], mvLand: [["k-out-1", "k-out-2", "k-out-3"], 1], mvGrab: [["mv-climb-1", "mv-climb-2"], 0.42],
    coachWhistle: [["coach-whistle"], 0.42], coachPip: [["coach-pip-1", "coach-pip-2"], 0.36], coachLaugh: [["coach-laugh"], 0.5], coachSong: [["coach-song"], 0.4], mvSing: [["sing-1", "sing-2", "sing-3", "sing-4", "sing-5", "sing-6", "sing-7"], 0.42],      /* Maggie, note by note: TPSfx.sing (tools/sing-sounds.py) */
    rideBump:   [["k-ride-bump-1", "k-ride-bump-2"], 1],
    rideKnock:  [["k-ride-knock-1", "k-ride-knock-2", "k-ride-knock-3"], 1],
    rideThump:  [["k-ride-thump-1", "k-ride-thump-2"], 1],
    rideOn:     [["k-ride-on"], 1],
    rideOff:    [["k-ride-off"], 1],
    rideLift:   [["k-ride-lift"], 1],
    rideOpen:   [["e-ride-open"], 0.8],          /* the glider's wings, and wheels into water: ElevenLabs, made for this */
    chapelBell: [["w-bell"], 0.62],   /* drawn by code (tools/world-sounds.py), a major chord */
    rideSplash: [["e-ride-splash"], 0.7],
    twoBeat: [["k-tock"], 0.35], twoTok: [["k-lib-thud"], 0.55], twoCreak: [["k-lib-creak"], 0.45], twoSplash: [["k-fish-plop-1", "k-fish-plop-2"], 0.9], twoWater: [["k-fish-out"], 1], twoWheel: [["k-lib-creak"], 0.8],
    treePour: [["k-tree-pour"], 0.9], treeUp: [["k-tree-up"], 0.9],
    /* fishing and the rental boats */
    diveIn: [["k-dive-in"], 1], diveUp: [["k-dive-up"], 1], diveBreath: [["k-dive-breath-1", "k-dive-breath-2"], 0.8], divePearl: [["k-dive-pearl"], 1], diveSet: [["k-dive-set"], 0.9], diveLow: [["k-dive-low"], 0.9], diveGate: [["k-dive-gate"], 1],
    fishCast: [["k-fish-cast"], 0.9], fishPlop: [["k-fish-plop-1", "k-fish-plop-2"], 0.9], fishBite: [["k-fish-bite"], 1], fishHook: [["k-fish-hook"], 0.9], fishPull: [["k-fish-pull"], 0.9], fishSlip: [["k-fish-slip"], 0.9], fishTick: [["k-fish-tick-1", "k-fish-tick-2"], 1], fishOut: [["k-fish-out"], 0.9], fishKept: [["k-fish-kept"], 0.9], fishBack: [["k-fish-back"], 0.9], fishCall: [["k-fish-call"], 1], fishTip: [["k-fish-tip"], 1], boatOn: [["k-boat-on"], 0.9], boatOff: [["k-boat-off"], 0.9], boatBump: [["k-boat-bump-1", "k-boat-bump-2"], 0.9]
  }, kenLast = {};
  /* v2.213.0: some recordings begin with a silence before their hit. That much of it
     is left out (seconds), so the hit falls where the seal, the word or the page does.
     tests/beats.mjs measures every one against the screen. */
  var LEAD = { "k-seal": 0.045, "k-best": 0.045, "k-over": 0.06, "k-page-1": 0.214 }, kenLead = 0;
  function has(o, k){ return Object.prototype.hasOwnProperty.call(o, k); }
  function preload(names){ (names || []).forEach(function(n){ if (has(KEN, n)) KEN[n][0].forEach(function(f){ voiceFetch(clipKey(f)); }); }); }
  /* The next take that is in memory, never the one just heard if there is another. */
  function kenBuf(name){
    if (!has(KEN, name)) return null;
    var f = KEN[name][0], from = has(kenLast, name) ? kenLast[name] : -1;
    for (var i = 1; i <= f.length; i++){ var k = (from + i) % f.length, b = voiceBuf[clipKey(f[k])]; if (b){ kenLast[name] = k; kenLead = LEAD[f[k]] || 0; return b; } }
    return null;
  }
  function kenPlay(name, o){
    var key = name === "stTock" && o.hi ? "stTockHi" : name, buf = kenBuf(key);
    if (!buf) return false;
    clipStart(name, buf, { gain: KEN[key][1] * (o.soft ? 0.55 : 1) * (o.loud || 1), rate: jitter(name) * (o.rate || 1), at: kenLead });
    return true;
  }
  /* One that has no stand-in and isn't ready: a moment later is fine for a button, after that it stays silent. */
  function kenSoon(name, o){
    var asked = Date.now(); preload([name]); KEN[name][0].forEach(function(f){ var k = clipKey(f); if (voiceRaw[k] && !voiceBuf[k]) voiceDecode(k); });
    (function look(){ if (Date.now() - asked > VOICE_LATE_MS || document.hidden || !enabled()) return; if (!kenPlay(name, o)) setTimeout(look, 25); })();
    return true;
  }
  function clipStart(name, buf, o){
    var t = ctx.currentTime, s = ctx.createBufferSource(), g = ctx.createGain(), me = { name: name, s: s, g: g };
    s.buffer = buf; g.gain.value = o.gain == null ? 0.7 : o.gain;
    if (o.rate) s.playbackRate.value = o.rate;
    var out = isVoice(name) ? vox : master;
    s.connect(g); g.connect(out);
    out.gain.setValueAtTime(volume(), t);
    s.start(t, Math.min(Math.max(0, o.at || 0), Math.max(0, buf.duration - 0.05)));
    clipOn.push(me);
    s.onended = function(){ clipOn = clipOn.filter(function(x){ return x !== me; }); };
  }
  /* A song, note by note (sing-core.js): n is 1 to 7, always at its true pitch. One voice for each singer: the note before it goes out softly as the next begins, however fast they come. */
  var singing = {};
  function sing(who, n, gain){
    if (!enabled() || !unlocked || document.hidden || document.prerendering || !(gain > 0.01)) return false;
    var c = ensure(); if (!c) return false;
    if (c.state === "suspended" && c.resume) { try { c.resume(); } catch(e){} }
    lastAny = (window.performance && performance.now()) || Date.now();
    var key = clipKey("sing-" + n), was = singing[who], t = c.currentTime;
    if (!voiceBuf[key]){ if (voiceRaw[key]) voiceDecode(key); else voiceFetch(key); return false; }
    if (was) try { was.g.gain.setTargetAtTime(0.0001, t, 0.035); was.s.stop(t + 0.25); } catch(e){}
    clipStart("mvSing", voiceBuf[key], { gain: KEN.mvSing[1] * Math.min(1, gain) }); singing[who] = clipOn[clipOn.length - 1];
    return true;
  }
  function clip(name, o){
    o = o || {};
    try {
      if (!/^[a-z0-9-]+$/.test(name) || !may(name) || !unlocked || document.hidden || document.prerendering) return false;
      var c = ensure(); if (!c) return false;
      if (c.state === "suspended" && c.resume) { try { c.resume(); } catch(e){} }
      lastAny = (window.performance && performance.now()) || asked;   /* a press that plays a clip needs no tap */
      var key = clipKey(name), asked = Date.now();
      var ken = kenBuf(name);
      if (ken){ clipStart(name, ken, { gain: (o.gain == null ? 0.7 : o.gain) * KEN[name][1], at: (o.at || 0) + kenLead }); return true; }
      if (voiceBuf[key]){ clipStart(name, voiceBuf[key], o); return true; }
      if (has(KEN, name)){ KEN[name][0].forEach(function(f){ var k = clipKey(f); if (voiceRaw[k]) voiceDecode(k); else voiceFetch(k); }); return false; }   // v2.316.0: it has takes, and no file of its own to ask for
      var late = function(){ var w = Date.now() - asked; if (w <= VOICE_LATE_MS && voiceBuf[key] && may(name) && !document.hidden) clipStart(name, voiceBuf[key], { gain: o.gain, at: (o.at || 0) + w / 1000 }); };
      if (voiceRaw[key]) voiceDecode(key, late); else voiceFetch(key, late);
    } catch(e){}
    return false;
  }
  /* v2.130.0 · is this clip in memory? A game can then play its code-made
     sound at once instead, never both. */
  function clipReady(name){ return !!voiceBuf[clipKey(name)] || (has(KEN, name) && KEN[name][0].some(function(f){ return !!voiceBuf[clipKey(f)]; })); }
  /* v2.130.0 · a bed: one quiet loop under a game (Impostor's suspense). It
     is background music, so it follows the Music switch, mute and volume the
     page hands it, not the effects': bed(name, volume) each time something
     changes, bed("") to end it. A new name crossfades. Silent in a hidden
     tab and before the first touch, like everything here. The files hold
     their loop with a margin of itself at both ends, so where a browser
     starts reading makes no gap. */
  /* v2.149.0: two of them. bed is music and follows the Music switch; amb is
     the sound of a place (Impostor's rain, wind, fire) and follows the
     effects' switch and volume, like every other sound of the scene. */
  function loop(effects){
    var on = null, want = null, again = null, line = null, held = null /* a place's song that was paused, or the page put aside: it goes on where it stopped */;   // line: since when the tune of how.along has been running
    /* a file that didn't come (a bad line) is asked for again while it's wanted */
    function ask(key){ voiceFetch(key, sync, true); if (!again) again = setTimeout(function(){ again = null; if (want && (!on || on.name !== want.name)) sync(); }, 6000); }
    /* how.hit: a new loop comes in at once, on its first beat (GO!). how.bar:
       it waits for the next bar of the one before it, so many seconds long, and comes
       in on its own first beat: the two may be of different speeds. how.along: the
       two are the same tune by other players (My house): it goes on at the very note
       where the one before it stopped, or, after a silence, where that would be now.
       how.blend: so many seconds in which one runs into the other, on the way from place to place (13 Overworld).
       how.tune: whose version it is; another version of the same tune (night falls) goes on at the same bar. */
    function set(name, vol, loopSec, how){
      if (name && !/^[a-z0-9-]+$/.test(name)) return;
      want = name && vol > 0 ? { name: name, vol: Math.min(1.5, vol), sec: loopSec, how: how || {} } : null;   /* over 1: a loop mastered quiet (peaks at .62) */
      sync();
    }
    /* From one page of the app to the next: the tune that runs is handed over, and the next page goes on with it, lets it run into
       its own, or, if it has none, lets it fade out. It gets a moment to say so. A page that is out of sight takes nothing: the one that
       has just handed it over took it back, and stopped it. */
    function hand(){ if (on){ stay.bed = on; stay.line = line; } on = want = null; }
    function take(){ if (on || document.hidden || document.prerendering || !stay.bed) return; on = stay.bed; stay.bed = null; line = stay.line; on.got = on.had = Date.now(); on.tick = on.calm = 0; if (ensure()){ underMusic(); voiceBuf[clipKey(on.name)] = voiceBuf[clipKey(on.name)] || on.s.buffer; } }
    if (stay && !effects) stay.hand(hand);
    /* The moment: six looks, a fifth of a second apart, once the page is all there. Looks and not the clock, because a slow
       phone may be busy for longer than that before it gets to say which tune it has, and the tune stopped and began again. */
    function quietly(o){ if (!o.tick) o.tick = setTimeout(function(){ o.tick = 0; o.calm = document.readyState === "complete" || Date.now() - o.had >= 8000 ? (o.calm || 0) + 1 : 0; sync(); }, 200); }
    function sync(){
      if (stay && !effects){ take(); if (on && on.got && !want && !document.hidden && (on.calm || 0) < 6){ quietly(on); return; } if (on && want) on.got = 0; }
      try {
        var w = document.hidden || document.prerendering || (effects && !enabled()) ? null : want;
        /* the next part of a game's music that isn't here yet: the one that plays goes on till it is */
        if (on && w && w.name !== on.name && !voiceBuf[clipKey(w.name)]){ var nk = clipKey(w.name); if (voiceRaw[nk]) voiceDecode(nk, sync); else ask(nk); return; }
        var wait = 0, along = !!w && !!w.how.along, soft = along && on && on.along, blend = w && on && w.how.blend || 0, from = blend && w.how.tune && on.tune === w.how.tune && on.sec === w.sec ? (ctx.currentTime - on.t0 + on.from) % w.sec : 0;
        if (on && (!w || w.name !== on.name)){
          var old = on, bar = w && w.how.bar; on = null; held = !w && old.tune ? { name: old.name, sec: old.sec, at: Math.max(0, ctx.currentTime - old.t0 + (old.from || 0)) % old.sec } : null; if (bar) wait = bar - Math.max(0, ctx.currentTime - old.t0) % bar;
          old.g.gain.cancelScheduledValues(ctx.currentTime); old.g.gain.setTargetAtTime(0, ctx.currentTime + wait, wait ? 0.03 : soft ? 0.16 : blend ? blend / 3 : 0.25); old.s.stop(ctx.currentTime + wait + Math.max(1.5, blend * 2));
        }
        if (!w) return;
        var key = clipKey(w.name);
        if (!unlocked){ ask(key); return; }   /* here already when the first touch comes */
        var c = ensure(); if (!c) return;
        resume();
        if (!voiceBuf[key]){ if (voiceRaw[key]) voiceDecode(key, sync); else ask(key); return; }
        if (!on){
          var s = c.createBufferSource(), g = c.createGain();
          s.buffer = voiceBuf[key]; s.loop = true; s.loopStart = 0.2; s.loopEnd = 0.2 + w.sec;
          if (held && held.name === w.name && held.sec === w.sec && !along && !wait) from = held.at; held = null;
          g.gain.value = 0; s.connect(g); g.connect(effects ? veiled() : underMusic());
          if (along && line === null) line = c.currentTime;
          s.start(c.currentTime + wait, 0.2 + (along ? (c.currentTime - line) % w.sec : from));
          on = { name: w.name, s: s, g: g, vol: -1, t0: c.currentTime + wait, fresh: !!w.how.hit || !!wait, along: along, soft: soft, from: from, tune: w.how.tune || "", sec: w.sec, blend: from ? blend * 2 : blend /* the same bars of one tune add up: in as slowly as the other goes */ };
        }
        if (on.vol !== w.vol){ on.vol = w.vol; on.g.gain.cancelScheduledValues(c.currentTime); on.g.gain.setTargetAtTime(w.vol, c.currentTime, on.fresh ? 0.02 : on.soft ? 0.12 : on.blend ? on.blend / 6 : 0.35); on.fresh = on.soft = false; on.blend = 0; }
      } catch(e){}
    }
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("pageshow", sync);
    TOUCHES.forEach(function(ev){ window.addEventListener(ev, function(){ if (want && !on) sync(); }, { capture: true, passive: true }); });
    return { set: set, sync: sync, name: function(){ return on ? on.name : ""; }, at: function(){ return on && ctx ? [Math.max(0, ctx.currentTime - on.t0 + (on.from || 0)) % on.sec, on.sec] : null; } };
  }
  /* the sound of a place, heard through something (a waterfall between you and it): dull(0) as it is, dull(1) muffled */
  var veil = null;
  function veiled(){ if (!veil){ veil = ctx.createBiquadFilter(); veil.type = "lowpass"; veil.frequency.value = 20000; veil.Q.value = 0.4; veil.connect(master); } return veil; }
  function dull(k){ if (veil) veil.frequency.setTargetAtTime(20000 * Math.pow(0.034, Math.min(1, Math.max(0, +k || 0))), ctx.currentTime, 0.07); }
  if (stay) stay.hand(function(){ [master, vox].forEach(function(m){ if (m){ try { m.gain.cancelScheduledValues(ctx.currentTime); m.gain.setTargetAtTime(0, ctx.currentTime, 0.06); } catch(e){} stay.drop(m, 900); } }); });
  var bedLoop = loop(false), ambLoop = loop(true), closeLoop = loop(true) /* what one stands right beside, a fire that crackles, over the sound of the place */, bed = bedLoop.set, amb = ambLoop.set;
  function stopClip(name){
    clipOn.forEach(function(x){ if (typeof name === "function" ? !name(x.name) : name && x.name !== name) return;
      try { x.g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.06); x.s.stop(ctx.currentTime + 0.35); } catch(e){} });
  }
  document.addEventListener("visibilitychange", function(){ if (document.hidden) stopClip(); });

  /* where a sound that goes on and on (an engine, the wind; ride-sound.js) may be put: null while nothing may sound, so it stops with the switch, in a hidden tab and before the first touch */
  function line(){ if (!enabled() || !unlocked || document.hidden || volume() <= 0) return null; var c = ensure(); if (!c) return null; if (c.state !== "running") resume(); master.gain.setValueAtTime(volume(), c.currentTime); return { ctx: c, out: master }; }
  /* is somebody speaking just now? One voice at a time: whoever is not needed waits (world-voice.js) */
  function talking(){ return !!voiceNow || clipOn.some(function(x){ return isVoice(x.name); }); }
  window.TPSfx = {
    CLIP_V: CLIP_V,
    play: play,
    clip: clip,
    clipReady: clipReady,
    wake: wake,
    bed: bed,
    bedName: bedLoop.name,
    bedAt: bedLoop.at,
    amb: amb,
    close: closeLoop.set,
    dull: dull,
    line: line,
    ambName: ambLoop.name,
    stopClip: stopClip,
    preloadClips: preloadClips,
    open: open,
    letGo: letGo,
    preload: preload,
    sing: sing,
    recorded: function(){ var r = {}; Object.keys(KEN).forEach(function(k){ r[k] = KEN[k][0].slice(); }); return r; },
    say: say,
    preloadVoice: preloadVoice,
    voiceLines: function(){ return VOICE_LINES.slice(); },
    talking: talking,
    voices: voices,
    enabled: enabled,
    volume: volume,
    set: function(patch, fromAccount){
      if (patch.enabled !== undefined) lsSet(LS_ON, patch.enabled ? "1" : "0");
      if (patch.voice !== undefined) lsSet(LS_VOICE, patch.voice ? "1" : "0");
      heard();
      if (patch.volume !== undefined) lsSet(LS_VOL, String(Math.min(1, Math.max(0, +patch.volume || 0))));
      if (master && ctx && enabled()) master.gain.setValueAtTime(volume(), ctx.currentTime);
      if (vox && ctx && voices()) vox.gain.setValueAtTime(volume(), ctx.currentTime);
      // v2.65.0: a signed-in player's choice is saved to their account
      // (prefs/sfx) so it follows them to other devices; a value that
      // just came FROM the account (fromAccount) isn't written back.
      // Hub pages save through app-common's rrgSavePref, Origin through
      // its own window.tpSavePref.
      if (fromAccount) return;
      var v = { enabled: enabled(), volume: volume() }; if (lsGet(LS_VOICE) !== null) v.voice = voices();
      try {
        if (typeof rrgSavePref === "function") rrgSavePref("sfx", v);
        else if (typeof window.tpSavePref === "function") window.tpSavePref("sfx", v);
      } catch(e){}
    },
    names: function(){ return Object.keys(BOOK); }
  };
  /* The switches, heard at once: a voice, a clip or the sound of a place that is on its way falls silent,
     and the place comes back with it. */
  function heard(){
    if (!voices()){
      stopClip(isVoice);
      if (voiceNow){ try { voiceNow.s.stop(ctx.currentTime + 0.06); } catch(e){} voiceNow = null; }
      if (vox && ctx) vox.gain.setTargetAtTime(0, ctx.currentTime, 0.015);
    } else if (vox && ctx){ vox.gain.cancelScheduledValues(ctx.currentTime); vox.gain.setValueAtTime(volume(), ctx.currentTime); }
    if (!enabled()){
      stopClip(function(n){ return !isVoice(n); });
      if (master && ctx) master.gain.setTargetAtTime(0, ctx.currentTime, 0.015);
    } else if (master && ctx){ master.gain.cancelScheduledValues(ctx.currentTime); master.gain.setValueAtTime(volume(), ctx.currentTime); }
    ambLoop.sync(); closeLoop.sync();
  }

  /* v2.428.0 · ALL SOUND AS ONE. The owner, 26 Dec 2026: "the sound button that appears at the top there should share
     state as the sound in the top right pill's modal". Until then the speaker had a mute of its own for the music
     (rrgMusicMuted), which neither the panel nor Settings knew of. Now there are three switches and nothing else,
     Music, Sound effects (places with them) and Voices (Dec 30, 2026), kept with the account:
       TPSound.on()       is anything on? A speaker is crossed out only when all are off.
       TPSound.set({ music, sfx, voice })   a switch: in the speakers' small window (sound.js), the panel or Settings
     Whoever shows a speaker or a switch draws it again on "tp-sound-change"; other tabs hear of it too. */
  var LS_MUSIC = "rrgMusicEnabled", LS_MVOL = "rrgMusicVol", LS_MUTE = "rrgMusicMuted";
  function musicOn(){ return lsGet(LS_MUSIC) !== "0"; }
  function tell(kind){ try { document.dispatchEvent(new CustomEvent("tp-sound-change", { detail: { kind: kind || "all" } })); } catch(e){} }
  function musicSet(patch){
    try {
      if (typeof window.musicPrefSet === "function") return window.musicPrefSet(patch);
      if (patch.enabled !== undefined) lsSet(LS_MUSIC, patch.enabled ? "1" : "0");
      if (patch.volume !== undefined) lsSet(LS_MVOL, String(patch.volume));
      if (typeof window.tpSavePref === "function" && window.tpMusicPrefNow) window.tpSavePref("music", window.tpMusicPrefNow());
    } catch(e){}
  }
  window.TPSound = {
    on: function(){ return musicOn() || enabled() || voices(); }, music: musicOn, sfx: enabled, voice: voices,
    /* how loud, 0 to 1: the music, and the effects with the voices; set() takes them as musicVol and sfxVol (13 Universe's own Settings, world-settings.js) */
    level: function(){ var m = parseFloat(lsGet(LS_MVOL)); return { music: isNaN(m) ? 0.5 : Math.min(1, Math.max(0, m)), sfx: volume() }; },
    /* on, with the slider at nought, would be on and silent: it comes back at the usual level */
    set: function(p){
      var m = p.music, s = p.sfx, v = p.voice;
      if (m !== undefined && !!m !== musicOn()) musicSet(m && lsGet(LS_MVOL) !== null && !(parseFloat(lsGet(LS_MVOL)) > 0) ? { enabled: true, volume: 0.5 } : { enabled: !!m });
      if (s !== undefined && !!s !== enabled()) TPSfx.set(s && !(volume() > 0) ? { enabled: true, volume: 0.6 } : { enabled: !!s });
      if (v !== undefined && !!v !== voices()) TPSfx.set(v && !(volume() > 0) ? { voice: true, volume: 0.6 } : { voice: !!v });
      if (p.musicVol !== undefined) musicSet({ volume: p.musicVol }); if (p.sfxVol !== undefined) TPSfx.set({ volume: p.sfxVol });
      tell();
    }
  };
  try {
    window.addEventListener("storage", function(e){ if ([LS_MUSIC, LS_MVOL, LS_ON, LS_VOL, LS_VOICE, "rrgMusicTrack", "tp_acct_musicFor"].indexOf(e.key) >= 0){ heard(); tell(); } });
    window.addEventListener("pageshow", function(e){ if (e.persisted){ heard(); tell(); } });   /* back to a page that slept while the switch was pressed */
  } catch(e){}
  /* The speaker's old mute, once: whoever had muted the music keeps it silent, now with the Music switch off,
     where everybody can see it and put it on again. */
  if (lsGet(LS_MUTE) !== null){
    if (lsGet(LS_MUTE) === "1" && musicOn()){
      lsSet(LS_MUSIC, "0");
      var owe = function(){ musicSet({ enabled: false }); };
      if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", owe); else setTimeout(owe, 0);
    }
    try { localStorage.removeItem(LS_MUTE); } catch(e){}
  }
})();
