/* typed.js — v2.369.0 · every race is won by typing: pasted and spoken words stay out of the box.
   ─────────────────────────────────────────────────────────────────
   A browser says when something is pasted or dropped. It never says that something was spoken:
   to a page, a voice looks like a keyboard. So speech is known only by what no hand does:
   · MANY words or more land at one stroke, or within one word that is still being put together.
     A swipe, a suggestion or a correction brings one word, now and then two or three.
   · whole words, not letters, come faster than PACE. The fastest text message on record, 26 words
     in 18.19 seconds (Guinness, 2014), is 86 words a minute; the line here is 150.
   Whatever is below that goes in, also slow speech in twos and threes: better one voice too many
   than one honest typist stopped. Letters are never counted, however fast they come.
   What you deleted or moved is yours: undo, a keyboard's own "put back", cut and paste elsewhere.
   A copy of words that still stand in the box is a paste.
   Where studying isn't a race (v2.397.0: reviews and mock tests) the box takes a voice: only what is
   pasted or dropped stays out there.
   Script writing into the box (a new round, a draft brought back) is not a player's hand and is
   left alone. Nothing here is sent or kept. */
(function(root){
  "use strict";
  var MANY = 4, PACE = { words: 10, ms: 3600 }, TAIL = 700, KEEP = 30;
  var PASTED = /^insertFrom(Paste|PasteAsQuotation|Drop|Yank)$/;
  function words(s){ return (s.match(/\S*[\p{L}\p{N}]\S*/gu) || []).length; }
  function letters(s){ return (s.match(/[\p{L}\p{N}]/gu) || []).length; }
  function times(part, s){ var n = 0, i = -1; while ((i = s.indexOf(part, i + 1)) >= 0) n++; return n; }
  /* what stands in b that didn't in a */
  function added(a, b){
    var i = 0, k = 0, most = Math.min(a.length, b.length);
    while (i < most && a[i] === b[i]) i++;
    while (k < most - i && a[a.length - 1 - k] === b[b.length - 1 - k]) k++;
    return b.slice(i, b.length - k);
  }
  /* whole words that arrived between a and b: a letter that opens a new word isn't one, a letter with its space is */
  function whole(a, b){ var n = words(b) - words(a), l = letters(b) - letters(a); return n > 0 && (l >= 2 || (l === 1 && /\s/.test(added(a, b)))) ? n : 0; }

  /* o: { now: a clock, told: called once a round when something stayed out, voice: speech may go in }. The judge knows no page. */
  function judge(o){
    var held = "", had = [], run = [], comp = null, cut = null, tail = 0, told = false;
    function fresh(v){ held = v; had = []; run = []; comp = null; cut = null; tail = 0; told = false; }
    function own(part, b){
      part = part.trim();
      return had.some(function(s){ return s === b || s.trim() === b.trim() || (part && times(part, b) <= times(part, s)); });
    }
    function remember(v){ if (had[had.length - 1] !== v){ had.push(v); if (had.length > KEEP) had.shift(); } }
    function out(v, spoken){ held = v; run = []; if (spoken) tail = o.now() + TAIL; if (!told){ told = true; o.told(); } return v; }
    return {
      /* somebody else wrote into the box: start anew */
      sync: function(v){ if (v !== held) fresh(v); },
      begin: function(v){ comp = { base: v, dead: false }; },
      end: function(){ comp = null; },
      /* before a paste or a drop: may it go in? b is the box as it would be */
      paste: function(a, b, part){ if (part.trim() && own(part, b)) return true; out(a); return false; },
      /* after any change by hand: null when it stands, else what the box should hold */
      change: function(type, a, b){
        var t = o.now(), n = whole(a, b), part;
        if (/^delete/.test(type)){
          if (cut === null) cut = a;
          if (/ByCut|ByDrag/.test(type) || (words(cut) > words(b) && letters(cut) - letters(b) >= 2)) remember(cut);
          held = b; return null;
        }
        cut = null;
        if (/^history/.test(type)){ held = b; run = []; return null; }
        if (comp && comp.dead) return out(comp.base, true);
        if (words(b) < words(a)) remember(a);
        part = added(a, b);
        if ((n || PASTED.test(type)) && part.trim() && own(part, b)){ held = b; return null; }
        if (PASTED.test(type)) return out(a);
        if (o.voice){ held = b; return null; }
        if (/dictat/i.test(type)) return out(a, true);
        if (n >= MANY) return comp ? (comp.dead = true, out(comp.base, true)) : out(a, true);
        if (comp && n && whole(comp.base, b) >= MANY && !own(added(comp.base, b), b)){ comp.dead = true; return out(comp.base, true); }
        if (n){
          if (t < tail) return out(a, true);
          run = run.filter(function(x){ return t - x.t <= PACE.ms; }); run.push({ t: t, n: n, a: a });
          if (run.reduce(function(s, x){ return s + x.n; }, 0) >= PACE.words) return out(run[0].a, true);
        }
        held = b; return null;
      }
    };
  }

  /* The box itself. Goes on before anything else listens to it, so that what stayed out counts nowhere.
     may: { voice: true } where speaking the words is as good as typing them */
  function watch(box, told, may){
    var J = judge({ now: function(){ return performance.now(); }, told: told, voice: !!(may && may.voice) }), was = null, clip = "", log = [], seen = [];
    function look(){ var l = { v: box.value, s: box.selectionStart, e: box.selectionEnd }; seen.push(l); if (seen.length > 40) seen.shift(); return l; }
    box.setAttribute("writingsuggestions", "false");   // the browser's own half sentences; a keyboard's suggestions stay
    box.addEventListener("paste", function(e){ try { clip = e.clipboardData.getData("text/plain"); } catch(x){ clip = ""; } });
    box.addEventListener("compositionstart", function(){ look(); J.sync(box.value); J.begin(box.value); });
    box.addEventListener("compositionend", function(){ J.end(); });
    box.addEventListener("beforeinput", function(e){
      was = look(); J.sync(was.v);
      if (!PASTED.test(e.inputType) || !e.cancelable) return;
      var part = e.data || clip || "", b = was.v.slice(0, was.s) + part.replace(/\r\n?/g, "\n") + was.v.slice(was.e);
      if (!J.paste(was.v, b, part)){ e.preventDefault(); was = null; }
    });
    box.addEventListener("input", function(e){
      if (!e.isTrusted){ J.sync(box.value); return; }
      if (!e.isComposing) J.end();   // Chrome ends a word that a script took back without saying so
      var a = was || { v: box.value, s: 0, e: 0 }, back = was ? J.change(e.inputType || "", a.v, box.value) : (J.sync(box.value), null);
      log.push([e.inputType || "?", words(box.value) - words(a.v), letters(box.value) - letters(a.v), e.isComposing ? 1 : 0, back === null ? 0 : 1, Math.round(performance.now())]); if (log.length > 12) log.shift();
      was = null;
      if (back === null) return;
      box.value = back;
      var then = seen.filter(function(l){ return l.v === back; }).pop(), at = then ? then.e : back.length;   // the cursor where it stood, after what was marked
      try { box.setSelectionRange(at, at); } catch(x){}
      e.stopImmediatePropagation();
      box.dispatchEvent(new Event("input", { bubbles: true }));   // the counters, the race and the draft go by what stands there now
    });
    api.log = function(){ return log.slice(); };   // for ?numbers: how the last changes came, never what they said
  }
  var api = { watch: watch, judge: judge, MANY: MANY, PACE: PACE, log: function(){ return []; } };
  root.TPTyped = api; if (typeof module !== "undefined" && module.exports) module.exports.TPTyped = api;
})(typeof window !== "undefined" ? window : globalThis);
