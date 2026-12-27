/* impostor-rounds.js — how an Impostor round runs once the cards are out.
   ─────────────────────────────────────────────────────────────
   The owner, 25 Dec 2026: everyone writes a clue at once and the clues are
   then shown one by one; "a night and day system"; a second impostor from
   seven players; whoever is voted out watches and sees everything.

   One day:   night (Cinematic mode) → clues → reveal → debate → vote → stand (Cinematic mode) → decide
   One impostor: one day. Two: up to IMP_DAYS votes, a player out each time.

   Who may know what (every client downloads the whole room, so nothing
   secret is ever in it in plain text):
     · a clue is locked to the host's key when it is written, and the host
       publishes its key only when the writing is over;
     · a night pick is locked to the host alone. Everyone still in sends one on the
       same beats, the same size, whether they have picked or not, so the data says
       neither who has a part to play nor when somebody chose;
     · what the Watchman learns goes to their own card, locked, and everybody
       else gets a box of the same size at the same moment;
     · the impostors' names, the word and the key of the chat for those who are
       out go to a player only once they are out, locked to their own card key.
       The host judges "out" by its own record, never by the room.
   Moments (for the camera and the narrator): document gets "imp:moment"
   events, { name, … }: see impMoment. They never carry a secret.            */
"use strict";
// TUNABLE, all of them:
const IMP_TWO_MIN = 7;                  // a second impostor needs this many players
const IMP_TWO_PEOPLE = 3;               // and this many people, when bots can't be impostors: with two, both would be known
const IMP_DAYS = 4, IMP_DAYS_ONE = 2;   // votes in a round with two impostors, and with one: 45, 50, 47, 40 of 100 for the civilians with 7 to 10 players (three votes: 42, 46, 40, 36), bots only
const IMP_GUARD_MIN = 4;                // from here on, by who started the round, the night takes somebody out and one civilian is the Guardian
const IMP_WATCH_MIN = 7;                // and from here on another one is the Watchman
const IMP_NIGHT_MS = 15 * 1000, IMP_NIGHT_WATCH_MS = 20 * 1000;   // choosing in the night: always as long, so nothing tells who was quick
const IMP_BEAT_MS = 5000, IMP_BEAT_LAST_MS = 1200, IMP_BEAT_LATE_MS = 1500;   // when everybody's box is sent: every five seconds, just before the end; and what may still arrive
// The stand ("make it epic!"): whoever has the most votes speaks, then the others choose, all at once: Send away or Stay. More than half must send them away.
const IMP_STAND_MS = 15 * 1000, IMP_STAND_BOT_MS = 9 * 1000, IMP_DECIDE_MS = 10 * 1000;
const IMP_CHOICE_BYTES = 32, IMP_CHOICE_IN_MS = 1500;   // a choice, locked for the host; and the moment to change one's mind once everybody has chosen
const IMP_NIGHT_QUIET_MS = 4 * 1000;    // the night that is only a scene
const IMP_FALL_MS = 3500;               // room for: the first night falls. Every other scene says itself how long it lasts (ImpCine.dayEnds, dawns)
const IMP_CLUE_LATE_MS = 1500;          // a clue sent on the last second still arrives
// Padding: a length says nothing. Each box must hold the longest thing that can go into it, in Korean too (three bytes a letter), or it
// is never sent: 180 bytes lost a clue of 57 Korean letters, 256 the night picks of four people (tests/check-v2-boxes.js measures them all).
const IMP_CLUE_BYTES = 196, IMP_PICK_BYTES = 640, IMP_NEWS_BYTES = 96, IMP_GHOST_BYTES = 512, IMP_GCHAT_BYTES = 1200, IMP_GNIGHT_BYTES = 384;
const IMP_DAY_FIELDS = ["clues", "open", "revealOrder", "revealAt", "votes", "tie", "tiePick", "ready", "result", "stealPicks", "debateEndsAt", "voteEndsAt", "turnEndsAt", "stealEndsAt", "night", "gnight", "nightFrom", "nightEndsAt", "quiet", "taken", "saved", "morning", "stand", "standFrom", "standEndsAt", "decideFrom", "decideEndsAt", "choice", "will"];
const IMP_ROUND_FIELDS = ["day", "days", "count", "size", "nights", "past", "last", "out", "ghost", "gchat", "notes", "guess", "turnPid", "clueNudge", "lastImpostorId"];
function impClears(fields){ const u = {}; fields.forEach(function(f){ u["imp/" + f] = null; }); return u; }

// ── Who is in, who is out ──
// Two are still hidden (v2.178.0): the number is on every card, who was found is on every screen.
function impTwoHidden(imp){ const out = (imp && imp.out) || {}; return ((imp && imp.count) || 1) > 1 && !Object.keys(out).some(function(o){ return out[o].role === "impostor"; }); }
// "The impostors" or "The impostor": as many as every screen knows are still hidden (v2.471.0).
function impByWhom(imp, two, one){ return impTwoHidden(imp) ? two : one; }
// How many impostors a round has if it starts now (v2.505.0). Two is where every room starts; "few" and
// "people" say why it is one for now. A 1 that somebody picked stays, however many join. Nothing is
// written when players come and go, so the choice comes back by itself. A room without a choice is an older page's.
function impCountNow(room){
  const imp = (room && room.imp) || {}, seated = impDealSeatedIds(room);
  if (imp.impostors !== 2) return { n: 1, why: "" };
  if (seated.length < IMP_TWO_MIN) return { n: 1, why: "few", more: IMP_TWO_MIN - seated.length };
  const people = seated.filter(function(pid){ return !(room.players[pid] || {}).isBot; }).length;
  return imp.botsCanImpostor === false && people < IMP_TWO_PEOPLE ? { n: 1, why: "people" } : { n: 2, why: "" };
}
function impLong(imp){ return ((imp && imp.days) || 1) > 1; }
function impCinematic(room){ return ((room && room.imp) || {}).cinematic !== false; }
// The parts of a round, by how many started it: never by who is still in, or a missing call would tell.
function impParts(size, cine){ const on = cine !== false; return { guardian: on && size >= IMP_GUARD_MIN, watchman: on && size >= IMP_WATCH_MIN }; }
function impPartsOf(room){ return impParts(((room && room.imp) || {}).size || 0, impCinematic(room)); }
// The first night takes nobody (the owner, 26 Dec 2026), so without a Watchman it is only a scene.
function impNightCalls(parts, day){ return !parts.guardian || (day === 1 && !parts.watchman) ? [] : ["impostor", "guardian"].concat(parts.watchman ? "watchman" : []); }
// My own part, from my own card.
function impMyPart(room){ const v = impState.myReveal || {}; return v.round !== room.round || !v.role || v.role === "locked" ? "" : v.role === "faithful" ? v.job || "civilian" : "impostor"; }
function impDayKey(room){ return room.round + "." + (((room.imp || {}).day) || 1); }
function impIsOut(room, pid){ return !!(room && room.status === "playing" && room.imp && (room.imp.out || {})[pid]); }
// When somebody went, as a number to sort by: a night comes before the vote of its day.
function impOutAt(o){ return ((o && o.day) || 0) * 2 + (o && o.night ? 0 : 1); }
function impAliveIds(room){ return impSeatedIds(room).filter(function(pid){ return !impIsOut(room, pid); }); }
// Out, for good (v2.485.0): the frame they stood in is empty, a door stands open on it, and OUT is stamped on.
function impGone(img){ return '<span class="out-face">' + img + '<i class="out-sign" aria-hidden="true"></i></span>'; }
function impOutStamp(){ return '<span class="out-stamp">' + escapeHTML(RRG.t("imp.outTag").replace(/^[ ·]+/, "")) + "</span>"; }
function impFace(room, pid){ const img = avatarHTML(((room && room.players) || {})[pid] || {}); return impIsOut(room, pid) ? impGone(img) : img; }
// Whoever is out stands after everybody still in, in the order they went.
function impInFirst(room, ids){ const out = (room && room.status === "playing" && (room.imp || {}).out) || {}; return ids.filter(function(p){ return !out[p]; }).concat(ids.filter(function(p){ return out[p]; }).sort(function(a, b){ return out[a].day - out[b].day; })); }
function impVoterIds(room){ return impAliveIds(room); }
function impSaveDeal(){ try { sessionStorage.setItem("impDeal:" + impState.code, JSON.stringify(impState.deal)); } catch(e){} }
// ── The seat moves to my other page (v2.494.0, TPSeat.passed) ──
// What only this page knows goes along, locked for that page alone: the keys my cards and
// the clues were locked with, the clue I wrote, and for the host the round itself. Always
// the same length for whoever hasn't dealt, so the room learns nothing from it.
const IMP_HAND_BYTES = 6144, IMP_HAND_MS = 8000;
async function impHand(room, to){
  const me = impState.playerId, ref = impState.roomRef, pk = ((room.players || {})[me] || {}).cardKey;
  if (!impSubtle() || !pk || !ref) return;
  const on = room.status === "playing", keys = impOldKeys(me), deal = on && impIsHost() ? impHostDeal() : null;
  try { const k = JSON.parse(sessionStorage.getItem(IMP_KEY_STORE + me)); if (k) keys.unshift(k); } catch(e){}
  const what = { keys: keys.slice(0, 4), clue: on && impMyClue(room) ? impState.myClue : null, deal: deal && deal.round === room.round ? deal : null, note: on ? impNotes(room).last || "" : "", guess: on && impNotes(room).guess || null };
  const size = new TextEncoder().encode(JSON.stringify(what)).length, s = await impSeal(what, Math.ceil(size / IMP_HAND_BYTES) * IMP_HAND_BYTES, [pk]);
  ref.child("players/" + me + "/hand").set({ to: to, p: s.p, i: s.i, box: s.boxes[0] }).catch(function(){});
}
// A player went on to another device while the first one sleeps or is switched off: nobody
// there to hand over. The host locks their card again, for the page they are on now.
function impCardsAgain(room, deal){
  const locks = deal.locks || {};
  Object.keys(locks).forEach(function(pid){
    const pk = (room.players[pid] || {}).cardKey;
    if (!pk || pk === locks[pid] || !impSubtle()) return;
    const was = locks[pid], ref = impState.roomRef;
    locks[pid] = pk; impSaveDeal();
    impLockCards({ [pid]: impCardFor(deal, pid) }, room.players).then(function(c){
      const now = impState.room;
      if (impState.roomRef === ref && now && now.status === "playing" && now.round === deal.round) return ref.child("reveals/" + pid).set(c[pid]);
    }).catch(function(){ locks[pid] = was; });
  });
}
// The host's page was opened anew (or the seat came over from another page): what it wrote last may never have reached the
// room, because the line died in that moment. The room is what everybody saw, so the host's own list follows it, and the
// same step is taken once more. Without this somebody was out for the host alone: they got the card of those who are out,
// with the word and every part on it, while they went on playing, and the night could take a second person.
function impDealAgrees(room, deal){
  const shown = (room.imp || {}).out || {}, days = ((room.imp || {}).day || 1) - 1;
  Object.keys(deal.out).forEach(function(pid){ if (!shown[pid]) delete deal.out[pid]; });
  if (deal.votes.length > days) deal.votes.length = days;
  impSaveDeal();
}
function impHandComes(seat){ return seat && seat.page && seat.online !== false ? Date.now() + IMP_HAND_MS : 0; }
function impHandWaits(){ return impState.handBy > Date.now(); }
// It has come: from here on this page can do what the other one could.
function impTakeHand(room){
  const me = impState.playerId, h = ((room.players || {})[me] || {}).hand, ref = impState.roomRef;
  if (!h || !h.box || !impState.handBy || impState.handBox === h.box) return;
  impState.handBox = h.box;
  impUnseal(h.p, h.i, h.box).then(function(v){
    if (!v || impState.playerId !== me || impState.roomRef !== ref) return;
    impState.handBy = 0;
    impKeepKeys(me, v.keys || []);
    if (v.clue && v.clue.key){ impState.myClue = v.clue; try { sessionStorage.setItem("impMyClue", JSON.stringify(v.clue)); } catch(e){} }
    if (v.note && impState.room && !impNotes(impState.room).last){ impNotes(impState.room).last = v.note; impNotesKeep(); }
    if (v.deal && v.deal.round === (impState.room || {}).round){ impState.deal = v.deal; impState.dealFound = true; impSaveDeal(); }
    if (v.guess && impState.room && !impNotes(impState.room).guess){ impNotes(impState.room).guess = v.guess; impNotesKeep(); }
    ref.child("players/" + me + "/hand").remove().catch(function(){});
    impState.ghost = null; impState.news = null;   // tried before the key was here
    impReadCard();
    const now = impState.room;
    if (now){ impReadGhost(now); impReadNight(now); impReadMorning(now); impRenderRoom(); }
  });
}
function impOnce(key){ if (impState.hostProcessed[key]) return false; impState.hostProcessed[key] = true; return true; }
// The moments other parts of the game hook onto. Never a secret in here.
function impMoment(name, detail){
  const room = impState.room || {}, imp = room.imp || {};
  document.dispatchEvent(new CustomEvent("imp:moment", { detail: Object.assign({ name: name, round: room.round || 0, day: imp.day || 1, days: imp.days || 1, impostors: imp.count || 1, cinematic: impCinematic(room) }, detail || {}) }));
}

// ── Locked boxes: the cards' own lock (impLockCards), for smaller things ──
function impRandom(n){ return window.crypto.getRandomValues(new Uint8Array(n)); }
function impPad(obj, bytes){
  const out = new Uint8Array(bytes).fill(32);
  out.set(new TextEncoder().encode(JSON.stringify(obj)));
  return out;
}
// One thing locked for several readers. A reader without a key gets noise of
// the same length, so nobody can tell there was no reader.
async function impSeal(obj, bytes, readers){
  const sub = impSubtle(), pair = await sub.generateKey(IMP_EC, true, ["deriveKey"]), iv = impRandom(12), plain = impPad(obj, bytes), boxes = [];
  for (const pk of readers){
    if (!pk){ boxes.push(impB64(impRandom(bytes + 16))); continue; }
    const key = await impCardSecret(pair.privateKey, await sub.importKey("raw", impUnB64(pk), IMP_EC, false, []));
    boxes.push(impB64(await sub.encrypt({ name: "AES-GCM", iv: iv }, key, plain)));
  }
  return { p: impB64(await sub.exportKey("raw", pair.publicKey)), i: impB64(iv), boxes: boxes };
}
async function impUnseal(p, i, box){
  try {
    const from = await impSubtle().importKey("raw", impUnB64(p), IMP_EC, false, []);
    return JSON.parse(new TextDecoder().decode(await impWithKeys(impState.playerId, async function(k){ return impSubtle().decrypt({ name: "AES-GCM", iv: impUnB64(i) }, await impCardSecret(k, from), impUnB64(box)); })));
  } catch(e){ return null; }
}
async function impRawKey(b64){ return impSubtle().importKey("raw", impUnB64(b64), { name: "AES-GCM" }, false, ["encrypt", "decrypt"]); }
async function impBoxWith(key, obj, bytes){
  const iv = impRandom(12);
  return { i: impB64(iv), box: impB64(await impSubtle().encrypt({ name: "AES-GCM", iv: iv }, key, impPad(obj, bytes))) };
}
async function impUnboxWith(key, i, box){
  try { return JSON.parse(new TextDecoder().decode(await impSubtle().decrypt({ name: "AES-GCM", iv: impUnB64(i) }, key, impUnB64(box)))); } catch(e){ return null; }
}

// ── Clues: written together, shown one by one ──
function impShowStep(imp){ return impState.room && !impCinematic(impState.room) ? 1900 : (imp.revealOrder || []).length <= 6 ? 3000 : 2400; }
function impShown(imp){
  if (imp.phase !== "reveal") return (imp.revealOrder || []).length;
  return Math.max(0, Math.min((imp.revealOrder || []).length, Math.floor((impNowMs() - (imp.revealAt || 0)) / impShowStep(imp)) + 1));
}
// What the room holds is a locked box; from here on the page reads .text only
// where the host has given its key. Same record, same reading code after it.
const impOpened = {};
function impReadClues(room){
  const imp = room.imp || {}, clues = imp.clues || {}, open = imp.open || {};
  Object.keys(clues).forEach(function(pid){
    const c = clues[pid];
    if (!c || !c.p) return;
    c.box = c.text; delete c.text;
    const known = impOpened[c.box];
    if (typeof known === "string"){ c.text = known; return; }
    if (!open[pid] || known) return;
    impOpened[c.box] = 1;   // on its way
    const all = impUnB64(c.box);
    impRawKey(open[pid]).then(function(key){ return impUnboxWith(key, impB64(all.slice(0, 12)), impB64(all.slice(12))); }).then(function(v){
      impOpened[c.box] = (v && typeof v.t === "string") ? v.t.slice(0, 80) : "";
      const now = impState.room;
      if (now){ impReadAgain(now); impRenderRoom(); }
    });
  });
}
function impReadAgain(room){
  const clues = (room.imp || {}).clues || {};
  Object.keys(clues).forEach(function(pid){ const c = clues[pid]; if (c && c.box && typeof impOpened[c.box] === "string") c.text = impOpened[c.box]; });
}
function impMyClue(room){
  const key = impState.code + ":" + impDayKey(room);
  if (impState.myClue && impState.myClue.key === key) return impState.myClue.text;
  try { const s = JSON.parse(sessionStorage.getItem("impMyClue") || "null"); if (s && s.key === key){ impState.myClue = s; return s.text; } } catch(e){}
  return "";
}
function impPastClues(imp){
  const out = [], past = imp.past || {};
  Object.keys(past).forEach(function(d){ const c = (past[d] || {}).clues || {}; Object.keys(c).forEach(function(pid){ out.push({ text: c[pid].text || "", ko: c[pid].ko || "", by: pid, day: Number(d) }); }); });
  return out;
}
function impCanWrite(room){
  const imp = (room && room.imp) || {};
  return imp.phase === "clues" && !impWatching(room, impState.playerId) && !(imp.clues || {})[impState.playerId];
}
// quiet: the clock ran out on a clue still in the box. It goes if it may.
function impSubmitClue(quiet){
  const room = impState.room, key = room && impState.code + ":" + impDayKey(room), quietly = quiet === true;
  if (!impCanWrite(room) || impState.clueSending === key) return;
  const text = $("impClueInput").value.trim().replace(/\s+/g, " ");
  const mine = impState.myReveal && impState.myReveal.round === room.round && impState.myReveal.role === "faithful" ? impState.myReveal.word : null;
  const rude = containsProfanity(text), err = rude ? "" : impClueError(text, mine ? impClueFormsOf(mine) : null, impPastClues(room.imp));
  if (rude || err){
    if (!quietly){ $("impClueNote").textContent = rude ? RRG.t("imp.chatKind") : impClueErrText(err); }   // v2.466.0: every no is read, not heard. Only those who know the word can meet "too close", and while that one was silent and the others weren't, the silence said it
    return;
  }
  impState.clueSending = key;
  $("impClueNote").textContent = "";
  const ref = impState.roomRef, me = impState.playerId, hostKey = ((room.players || {})[room.hostId] || {}).cardKey;
  const box = impSubtle() && hostKey ? impSeal({ t: text }, IMP_CLUE_BYTES, [hostKey]).then(function(s){
    const iv = impUnB64(s.i), ct = impUnB64(s.boxes[0]), all = new Uint8Array(iv.length + ct.length);
    all.set(iv); all.set(ct, iv.length);
    return { text: impB64(all), p: s.p, at: Date.now() };
  }) : Promise.resolve({ text: text, at: Date.now() });
  box.then(function(rec){ return ref.child("imp/clues/" + me).set(rec); }).then(function(){
    impState.myClue = { key: key, text: text };
    try { sessionStorage.setItem("impMyClue", JSON.stringify(impState.myClue)); } catch(e){}
    $("impClueInput").value = "";
    if (impState.room) impRenderRound();
  }).catch(function(){ impState.clueSending = ""; $("impClueNote").textContent = RRG.t("imp.clueRetry"); });
}
// The writing is over: publish the keys and the bots' clues, and count down
// to the first one. Those who wrote nothing come last.
async function impShowClues(room, deal){
  const imp = room.imp, clues = imp.clues || {}, alive = impAliveIds(room), updates = {}, wrote = [], none = [];
  for (const pid of alive){
    const c = clues[pid], p = room.players[pid] || {};
    if (p.isBot){
      const b = impBotClue(room, deal, pid);
      updates["imp/clues/" + pid] = { text: b.t, ko: b.k || "", bot: true, at: Date.now() };
      wrote.push(pid);
    } else if (c && c.box && impSubtle()){
      try {
        // the key that opens it, not simply the newest: this seat may have changed pages since (impHand)
        const from = await impSubtle().importKey("raw", impUnB64(c.p), IMP_EC, false, []), all = impUnB64(c.box);
        const key = await impWithKeys(impState.playerId, async function(k){
          const s = await impCardSecret(k, from, true);
          await impSubtle().decrypt({ name: "AES-GCM", iv: all.slice(0, 12) }, s, all.slice(12));
          return s;
        });
        updates["imp/open/" + pid] = impB64(await impSubtle().exportKey("raw", key));
        wrote.push(pid);
      } catch(e){ none.push(pid); }
    } else if (c && c.text) wrote.push(pid);
    else none.push(pid);
  }
  const now = impState.room;
  if (!now || !impIsHost() || !now.imp || now.imp.phase !== "clues" || impDayKey(now) !== impDayKey(room)) return;
  none.forEach(function(pid){
    updates["imp/clues/" + pid] = { passed: true, at: Date.now() };
    impChatPushEventT("imp.eventCluePassed", { name: impPlayerName(room, pid) });
  });
  for (let i = wrote.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)), t = wrote[i]; wrote[i] = wrote[j]; wrote[j] = t; }
  updates["imp/revealOrder"] = wrote.concat(none);
  updates["imp/revealAt"] = impNowMs() + 1500;
  updates["imp/turnEndsAt"] = null;
  updates["imp/phase"] = "reveal";
  return impState.roomRef.update(updates);
}

// ── The days: one update moves the room on ──
function impDawn(updates, lead){
  updates["imp/phase"] = "clues";
  updates["imp/turnEndsAt"] = impNowMs() + lead + IMP_CLUE_MS;
  return updates;
}
// size: how many started the round; day: the one that begins.
function impDusk(updates, lead, size, day){
  const parts = impParts(size, true), quiet = !impNightCalls(parts, day).length, from = impNowMs() + lead;
  updates["imp/phase"] = "night";
  updates["imp/quiet"] = quiet;
  updates["imp/nightFrom"] = from;
  updates["imp/nightEndsAt"] = from + (quiet ? IMP_NIGHT_QUIET_MS : impNightMs(size));
  return updates;
}
function impNightMs(size){ return size >= IMP_WATCH_MIN ? IMP_NIGHT_WATCH_MS : IMP_NIGHT_MS; }
// The first day opens: the cards, then night falls.
function impDayOpen(updates, room, lead, size, day){ return impCinematic(room) ? impDusk(updates, lead + IMP_FALL_MS, size, day) : impDawn(updates, lead); }
function impOutLine(imp){ const o = {}, out = (imp && imp.out) || {}; Object.keys(out).forEach(function(k){ o[k] = out[k]; }); return o; }
// A vote is over.
function impVoteOver(room, imp, deal, accusedId, tied){
  const day = imp.day || 1, isImp = !!accusedId && deal.impostorIds.indexOf(accusedId) !== -1;
  deal.votes.push(Object.assign({}, imp.votes || {}));
  const left = impAliveIds(room).filter(function(pid){ return pid !== accusedId; });
  const over = impRoundOver(left, deal.impostorIds, day, imp.days);
  const said = deal.said && deal.said.day === day ? deal.said : null;   // who stood there, and what everybody answered
  const note = said && said.also || {}; if (said) delete said.also;
  if (over === "caught"){ impSaveDeal(); impOpenGuess(room, accusedId, tied, said, note); return; }   // still in: the word must not reach them before their guess
  const updates = Object.assign({}, note);
  if (accusedId){
    deal.out[accusedId] = { day: day, role: isImp ? "impostor" : "innocent" };
    updates["imp/out/" + accusedId] = deal.out[accusedId];
    impChatPushEventT(isImp ? "imp.eventOutImp" : "imp.eventOutInnocent", { name: impPlayerName(room, accusedId) });
  }
  impSaveDeal();
  // Who goes and how the round ended reach every screen in one piece: sent one after the other, the list said OUT
  // and the seat stood empty for a moment before the count had begun (tests/goes.mjs).
  if (over){ impFinishRound(room, Object.assign({}, imp, { out: Object.assign(impOutLine(imp), accusedId ? { [accusedId]: deal.out[accusedId] } : {}) }), deal, accusedId, [], over, tied, updates); return; }
  const clues = {};
  Object.keys(imp.clues || {}).forEach(function(pid){ if (imp.clues[pid].text) clues[pid] = { text: imp.clues[pid].text, ko: imp.clues[pid].ko || "" }; });
  Object.assign(updates, impClears(IMP_DAY_FIELDS));
  updates["imp/past/" + day] = { clues: clues, votes: imp.votes || {} };
  updates["imp/last"] = { day: day, votes: imp.votes || {}, accusedId: accusedId || null, role: accusedId ? deal.out[accusedId].role : null, tied: tied || null, said: said };
  updates["imp/day"] = day + 1;
  const cine = impCinematic(room), next = Object.assign({}, room, { imp: Object.assign({}, imp, { day: day + 1, last: updates["imp/last"], out: deal.out, taken: null, saved: null, stand: null, phase: cine ? "night" : "clues" }) }), lead = ImpCine.dayEnds(next);
  impState.roomRef.update(cine ? impDusk(updates, lead, imp.size || 0, day + 1) : impDawn(updates, lead));
}
// Someone left in the middle of a round. Returns true when
// that ended it.
function impLeavers(room, imp, deal){
  const now = impServerNow(), updates = {};
  deal.impostorIds.forEach(function(pid){
    if (deal.out[pid] || (room.players[pid] && !impAbsentPastGrace(room.players[pid], now))) return;
    deal.out[pid] = { day: imp.day || 1, role: "impostor", left: true };
    updates["imp/out/" + pid] = deal.out[pid];
    impChatPushEventT("imp.eventImpGone", { name: impPlayerName(room, pid) });
  });
  const gone = Object.keys(updates).length > 0;
  if (gone){ impSaveDeal(); impState.roomRef.update(updates); }
  // Whoever a vote or the night has just sent out counts as in until the room says so: the round's own end is on its way
  // then, with who it was in it, and a second end from here wrote over that and told the lobby the result twice.
  const shown = imp.out || {}, alive = impSeatedIds(room).filter(function(pid){ return !deal.out[pid] || !(deal.out[pid].left || shown[pid]); }), left = alive.filter(function(pid){ return deal.impostorIds.indexOf(pid) !== -1; }).length;
  const over = !left ? "caught" : left >= alive.length - left ? "equal" : "";
  if (!over || !impOnce("leavers:" + room.round)) return !!over;
  const caughtByVote = deal.impostorIds.filter(function(pid){ return deal.out[pid] && !deal.out[pid].left; });
  const at = Object.assign({}, imp, { out: Object.assign({}, deal.out) });
  if (over === "equal") impFinishRound(room, at, deal, null, [], "equal");
  else if (caughtByVote.length) impFinishRound(room, at, deal, caughtByVote[caughtByVote.length - 1], [], "caught");
  else impVoidRound(room, at, deal, "left");
  return true;
}

// ── On the stand (the owner, 26 Dec 2026, from two ideas: "Let's do first two but make it epic!") ──
// Whoever the vote chose stands in the light and speaks; what they write shows large on every screen. Then everybody else
// still in chooses, at once, and nobody sees a choice before all are in: each one is locked for the host's page. In Fast
// mode there is no speech. Nothing here looks at a role.
function impStandPid(room){ return (((room && room.imp) || {}).stand || {}).pid || ""; }
function impDeciders(room){ const pid = impStandPid(room); return impAliveIds(room).filter(function(x){ return x !== pid; }); }
function impCallStand(room, accusedId, tied){
  const cine = impCinematic(room), bot = !!(room.players[accusedId] || {}).isBot, imp = Object.assign({}, room.imp, { phase: cine ? "stand" : "decide", stand: { pid: accusedId, tied: tied || null } });
  const from = impNowMs() + ImpCine.called(Object.assign({}, room, { imp: imp }));
  const u = { "imp/phase": imp.phase, "imp/stand": imp.stand, "imp/voteEndsAt": null };
  if (cine){ u["imp/standFrom"] = from; u["imp/standEndsAt"] = from + (bot ? IMP_STAND_BOT_MS : IMP_STAND_MS); }
  else { u["imp/decideFrom"] = from; u["imp/decideEndsAt"] = from + IMP_DECIDE_MS; }
  impState.roomRef.update(u);
  impChatPushEventT("imp.eventStand", { name: impPlayerName(room, accusedId) });
}
// The host's page while somebody stands there.
function impStandHost(room, deal){
  const imp = room.imp, pid = impStandPid(room), p = room.players[pid], key = impDayKey(room), now = impNowMs();
  // They left the room: nobody to answer for. The vote is used up, the round goes on.
  if (!p || deal.out[pid]){ if (impOnce("stood:" + key)) impVoteOver(room, imp, deal, null, null); return; }
  if (imp.phase === "stand"){
    if (p.isBot && now >= imp.standFrom + 1500 && impOnce("speech:" + key)) impBotSpeaks(room, pid);
    if ((now >= imp.standEndsAt || imp.stand.done && now >= imp.standFrom) && impOnce("decide:" + key)) impState.roomRef.update({ "imp/phase": "decide", "imp/decideFrom": now + 600, "imp/decideEndsAt": now + 600 + IMP_DECIDE_MS });
    return;
  }
  const who = impDeciders(room), choice = imp.choice || {};
  who.forEach(function(x){ if ((room.players[x] || {}).isBot && !choice[x] && impOnce("botchoice:" + key + ":" + x)) impBotChooses(room, deal, x); });
  const all = impVoteRequiredIds(room, who, impServerNow()).every(function(x){ return !!choice[x]; });
  if (!all) impState.choseAt = 0; else if (!impState.choseAt) impState.choseAt = now;
  if ((all && now >= impState.choseAt + IMP_CHOICE_IN_MS || now >= imp.decideEndsAt + IMP_BEAT_LATE_MS) && impOnce("stood:" + key))
    impDecided(room, deal).catch(function(){ impState.hostProcessed["stood:" + key] = false; });
}
// The answers, in the order they turn over: the one that settles it as late as it can be. Whoever didn't answer, or whose
// line is gone, said Stay.
function impAnswersInOrder(answers, away){
  const mix = function(l){ for (let i = l.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)), x = l[i]; l[i] = l[j]; l[j] = x; } return l; };
  const won = mix(answers.filter(function(a){ return a.away === away; })), rest = mix(answers.filter(function(a){ return a.away !== away; })), out = [], last = won.pop();
  while (won.length || rest.length) out.push(rest.length && (!won.length || Math.random() < rest.length / (rest.length + won.length)) ? rest.pop() : won.pop());
  return last ? out.concat(last) : out;
}
async function impDecided(room, deal){
  const pid = impStandPid(room), choice = room.imp.choice || {}, now = impServerNow(), answers = [];
  for (const x of impDeciders(room)){
    const p = room.players[x], c = choice[x];
    if (!c && impAbsentPastGrace(p, now)) continue;   // gone: they no longer count
    const v = p.isBot ? { v: ((deal.choice || {}).day === (room.imp.day || 1) && deal.choice[x]) ? 1 : 0 } : c && c.a ? await impUnseal(c.p, c.i, c.a) : c;
    answers.push({ pid: x, away: !!(v && v.v) });
  }
  const w = room.imp.will, will = w && !(room.players[pid] || {}).isBot ? await impUnseal(w.p, w.i, w.a) : null, at = impState.room;
  if (!at || !impIsHost() || !at.imp || at.imp.phase !== "decide" || impDayKey(at) !== impDayKey(room)) return;
  const away = answers.filter(function(a){ return a.away; }).length * 2 > answers.length;
  deal.said = { day: room.imp.day || 1, pid: pid, away: away, order: impAnswersInOrder(answers, away) };
  if (away){ deal.said.also = {}; at.imp.notes = Object.assign({}, at.imp.notes, { [pid]: impNoteOpens(deal.said.also, at, pid, will && will.n) }); }
  if (!away) impChatPushEventT("imp.eventStays", { name: impPlayerName(at, pid) });
  impVoteOver(at, at.imp, deal, away ? pid : null, null);
}
// My own answer. It can be changed until everybody has given theirs.
function impMyChoice(room){
  const key = impState.code + ":" + impDayKey(room); let c = impState.choice;
  if (!c || c.key !== key){ try { c = JSON.parse(sessionStorage.getItem("impChoice") || "null"); } catch(e){} impState.choice = c = c && c.key === key ? c : null; }
  return c;
}
function impChoose(away){
  const room = impState.room, imp = (room && room.imp) || {}, me = impState.playerId, mine = room && impMyChoice(room);
  if (!room || imp.phase !== "decide" || impNowMs() < imp.decideFrom || impDeciders(room).indexOf(me) === -1 || mine && mine.away === away) return;
  impState.choice = { key: impState.code + ":" + impDayKey(room), away: away };
  try { sessionStorage.setItem("impChoice", JSON.stringify(impState.choice)); } catch(e){}
  ImpCine.sfx("stamp");
  impChoiceWrite(away, 0); impRenderStand(room, imp, "decide");
}
function impChoiceWrite(away, tries){
  const ref = impState.roomRef, room = impState.room, me = impState.playerId, key = impDayKey(room), pk = (room.players[room.hostId] || {}).cardKey;
  const box = impSubtle() && pk ? impSeal({ v: away ? 1 : 0 }, IMP_CHOICE_BYTES, [pk]).then(function(s){ return { p: s.p, i: s.i, a: s.boxes[0] }; }) : Promise.resolve({ v: away ? 1 : 0 });
  const still = function(){ const now = impState.room, c = now && impMyChoice(now); return impState.roomRef === ref && !!now && (now.imp || {}).phase === "decide" && impDayKey(now) === key && !!c && c.away === away; };
  box.then(function(b){ if (still()) return ref.child("imp/choice/" + me).set(b); }).catch(function(){ if (tries < 4) setTimeout(function(){ if (still()) impChoiceWrite(away, tries + 1); }, 1200); });
}
// The words of whoever stands there: the last line they sent since the light came on.
function impStandSays(room){
  const imp = room.imp || {}, pid = impStandPid(room), chat = room.chat || {}; let best = null;
  Object.keys(chat).forEach(function(id){ const m = chat[id]; if (!m.event && m.from === pid && m.at >= (imp.standFrom || Infinity) - 1500 && (!best || m.at >= best.at)) best = m; });
  const line = best ? impChatLine(best) : ""; return best && best.key ? line.charAt(0).toUpperCase() + line.slice(1) : line;   // a bot types small in the chat; large on the screen its sentence begins like one
}
function impSpeak(){
  const room = impState.room, box = $("impStandInput"), text = box.value.trim().replace(/\s+/g, " ").slice(0, 120), say = function(k){ $("impStandNote").textContent = RRG.t(k); impState.standNote = performance.now(); };
  if (!room || !text || (room.imp || {}).phase !== "stand" || impStandPid(room) !== impState.playerId || impNowMs() < room.imp.standFrom) return;
  if (containsProfanity(text)) return say("imp.chatKind");
  if (impChatNamesWord(room, text)) return say("imp.chatWord");   // what was typed stays in the box
  impChatPush(impState.roomRef, { from: impState.playerId, name: impPlayerName(room, impState.playerId), text: text, event: false });
  box.value = ""; box.focus({ preventScroll: true });
}
function impSpoken(){ const room = impState.room; if (room && (room.imp || {}).phase === "stand" && impStandPid(room) === impState.playerId && impNowMs() >= room.imp.standFrom) impState.roomRef.child("imp/stand/done").set(true).catch(function(){}); }
// The bots speak and answer from what everybody can see. When they do it says nothing about who they are.
function impBotSpeaks(room, pid){
  const day = impDayKey(room), lines = (ImpTalk.speech && ImpTalk.speech(room, pid)) || [{ key: "imp.qNotMe" }, { key: "imp.standClue" }];
  lines.slice(0, 2).forEach(function(l, i){ setTimeout(function(){ const now = impState.room; if (now && impIsHost() && (now.imp || {}).phase === "stand" && impDayKey(now) === day && now.players[pid]) impBotSays(pid, impPlayerName(now, pid), l.key, l.params); }, i * 3600); });
}
function impBotChooses(room, deal, pid){
  const day = room.imp.day || 1, kept = deal.choice = deal.choice && deal.choice.day === day ? deal.choice : { day: day }, on = impStandPid(room), stay = ImpTalk.stay ? ImpTalk.stay(room, pid, on) : null;
  if (!(pid in kept)) kept[pid] = typeof stay === "boolean" ? !stay : impBotSendsAway(room, deal, pid, on);
  impSaveDeal();
  setTimeout(function(){ const now = impState.room; if (now && impIsHost() && (now.imp || {}).phase === "decide" && impDayKey(now) === impDayKey(room)) impState.roomRef.child("imp/choice/" + pid).set({ d: 1 }).catch(function(){}); }, Math.max(0, room.imp.decideFrom - impNowMs()) + 1200 + Math.random() * 4300);
}

// ── The last note (the owner, 26 Dec 2026: "make it epic!") ──
// One small private note for everybody, all round long. It stays on this device: writing it sends nothing and shows
// nowhere. It leaves, locked for the host's page, only when it may be needed, and with everybody else's: in the box each
// player sends at night anyway, and when somebody stands there, note or not, always the same size. It opens for all when
// its writer is out, and everybody's at the results. Keyed by player, so it is there for whoever comes in later too.
const IMP_NOTE_MAX = 140;
function impNoteMine(room){ const s = impNotes(room).last || ""; return typeof s === "string" && s && !impNoteWrong(room, s) ? s.slice(0, IMP_NOTE_MAX) : ""; }
// The chat's own two rules: kind words, and none of the words on the board.
function impNoteWrong(room, text){ return containsProfanity(text) ? "imp.chatKind" : impChatNamesWord(room, text) ? "imp.chatWord" : ""; }
function impNoteLine(n){ return !n ? "" : n.key ? impChatText(n.key, n.params) : String(n.text || "").slice(0, IMP_NOTE_MAX); }
// What a scene is told: the words, "" for none.
function impNoteOf(room, pid){ return impNoteLine((((room && room.imp) || {}).notes || {})[pid]); }
// Out: the host puts it in the room, in the same piece as everything else that says so.
function impNoteOpens(updates, room, pid, text){
  const p = room.players[pid] || {}, bot = p.isBot ? (ImpTalk.note ? ImpTalk.note(room, pid) : { key: impPickRandom(["imp.botNote1", "imp.botNote2", "imp.botNote3", "imp.botNote4"], Math.random) }) : null;
  const n = bot ? { key: bot.key, params: bot.params || {} } : text && !p.isBot ? { text: String(text).slice(0, IMP_NOTE_MAX) } : null;
  updates["imp/notes/" + pid] = n; return n;
}
// Whoever stands there sends theirs twice, as everybody would: when the choosing opens and just before it ends.
function impWillBeat(room){
  const imp = room.imp || {}, me = impState.playerId, ref = impState.roomRef, key = impDayKey(room), now = impNowMs();
  if (imp.phase !== "decide" || impStandPid(room) !== me || !impSubtle() || !ref) return;
  const beat = now >= imp.decideEndsAt - 1500 ? 2 : 1;
  if ((impState.willSent || {}).key === key && impState.willSent.beat >= beat) return;
  impState.willSent = { key: key, beat: beat };
  impSeal({ n: impNoteMine(room) }, IMP_PICK_BYTES, [(room.players[room.hostId] || {}).cardKey]).then(function(s){ if (impState.roomRef === ref && ((impState.room || {}).imp || {}).phase === "decide") return ref.child("imp/will").set({ p: s.p, i: s.i, a: s.boxes[0] }); }).catch(function(){});
}
// ── A guess in secret (v2.579.0) ──
// Whoever is out may say who they think it is, once, before they look. Only civilians: an impostor who is out
// knows, and that they are one is on every screen by then. It stays on their own device and is never answered: no sign,
// no sound and nothing in the room tells that somebody guessed, or whether it was right, until the results.
function impHiddenCount(imp){ const out = (imp && imp.out) || {}; return Math.max(0, ((imp && imp.count) || 1) - Object.keys(out).filter(function(o){ return out[o].role === "impostor"; }).length); }
function impMayGuess(room){
  const imp = (room && room.imp) || {}, me = impState.playerId, mine = (imp.out || {})[me], n = impHiddenCount(imp);
  return impIsOut(room, me) && mine.role === "innocent" && imp.phase !== "results" && imp.phase !== "steal" && !impNotes(room).guess && n > 0 && impAliveIds(room).length > n;
}
// Who is picked so far: only players still in, never more than are hidden.
function impGuessPicks(room){ const g = impNotes(room).guessing || [], n = impHiddenCount(room.imp); return g.filter(function(pid){ return impAliveIds(room).indexOf(pid) !== -1; }).slice(-n); }
function impGuessTap(room, pid){
  if (!impMayGuess(room) || impAliveIds(room).indexOf(pid) === -1) return false;
  const had = impGuessPicks(room), n = impHiddenCount(room.imp);
  impNotes(room).guessing = had.indexOf(pid) !== -1 ? had.filter(function(x){ return x !== pid; }) : had.concat(pid).slice(-n); impNotesKeep(); return true;
}
// Sealed: from here on it can't be changed. With nobody picked it only says that they looked first.
function impGuessSeal(room, look){
  const pids = look ? [] : impGuessPicks(room);
  if (!impMayGuess(room) || (!look && pids.length !== impHiddenCount(room.imp))) return false;
  const n = impNotes(room); n.guess = { pids: pids }; delete n.guessing; impNotesKeep(); return true;
}
// At the results: what somebody guessed, or nothing. It came from another page, so only real players count.
function impGuessOf(room, pid){
  const imp = (room && room.imp) || {}, g = (imp.guess || {})[pid], seated = impSeatedIds(room);
  if (imp.phase !== "results" || !g || typeof g !== "object") return [];
  return Object.keys(g).map(function(k){ return g[k]; }).filter(function(x, i, all){ return typeof x === "string" && x !== pid && seated.indexOf(x) !== -1 && all.indexOf(x) === i; }).slice(0, imp.count || 1);
}
// The round is over: every note and every guess may be read. Each player's page puts its own there, the host's the bots'.
function impNotesOpenAll(room){
  const imp = room.imp || {}, me = impState.playerId, have = imp.notes || {}, key = "notes:" + impState.code + ":" + room.round, u = {};
  if (imp.phase !== "results" || !imp.result || imp.result.voided || impState.notesSent === key) return;
  impState.notesSent = key;
  const mine = impNotes(room).last || "";
  if (mine && !have[me] && impSeatedIds(room).indexOf(me) !== -1 && !containsProfanity(mine)) u["imp/notes/" + me] = { text: mine.slice(0, IMP_NOTE_MAX) };
  const guess = (impNotes(room).guess || {}).pids || [];
  if (guess.length && !(imp.guess || {})[me]) u["imp/guess/" + me] = guess;
  if (Object.keys(u).length) impState.roomRef.update(u).catch(function(){ impState.notesSent = ""; });
}

// ── Night ──
// Everybody still in, me too: only the Guardian has a use for their own picture, so on every other
// screen it means "nobody tonight" and stands in the same place.
function impNightTargets(room){ return impAliveIds(room); }
// v2.505.0 (the owner, 26 Dec 2026, as a civilian: "it looks like I can ... select who to silence. maybe don't make it
// seem like I can"), and "no one is meant to know who is the guardian while they're having their time to choose who to
// guard or else impostor will know. Same for Watchman": one screen for all, one tap, the same time. The answer stays on
// the player's own card, never beside a name by day.
//
// Private marks (the owner, the same night: "for civilians allow them a chance to mark people as suspicious or innocent
// (but it's only visible to them). allow impostors to mark people as well"). Two signs, the same for every role: an eye
// (Suspicious, or Target) and a shield (Innocent, or Onto me). Only the small word in the little window differs.
// All of it stays in this tab: nothing is written to the room, not even locked, and live.js tells nobody that a seat was pressed.
function impNotes(room){
  const key = impState.code + ":" + room.round; let n = impState.notes;
  if (!n || n.key !== key){ try { n = JSON.parse(sessionStorage.getItem("impNotes") || "null"); } catch(e){} impState.notes = n = n && n.key === key && n.marks ? n : { key: key, day: {}, marks: {}, news: {}, seen: {} }; }
  return n;
}
function impNotesKeep(){ try { sessionStorage.setItem("impNotes", JSON.stringify(impState.notes)); } catch(e){} }
function impNoteDown(room, pid){ impNotes(room).day[(room.imp || {}).day || 1] = pid; impNotesKeep(); }
function impMarkable(room, pid){
  const phase = room && room.status === "playing" && (room.imp || {}).phase, me = impState.playerId;
  return !!phase && phase !== "results" && pid !== me && !impWatching(room, me) && impAliveIds(room).indexOf(pid) !== -1;
}
function impMarkSet(pid, sign){
  const room = impState.room;
  if (!impMarkable(room, pid)) return;
  const m = impNotes(room).marks;
  if (m[pid] === sign) delete m[pid]; else m[pid] = sign;
  impNotesKeep();
  try { localStorage.setItem("impMarkKnown", "1"); } catch(e){}
  impRenderPlayers(room, room.imp || {}, false); impRenderRound();
}
const IMP_SIGNS = { eye: "imp.signEye", shield: "imp.signShield" };
function impSignHTML(sign){ return '<i class="imp-mark ' + sign + '" role="img" aria-label="' + escapeHTML(RRG.t(IMP_SIGNS[sign])) + '">' + RRG.ic(sign) + "</i>"; }
function impMarkHTML(room, pid){ const s = impMarkable(room, pid) && impNotes(room).marks[pid]; return s ? impSignHTML(s) : ""; }
// The words of the two signs, for this player's part. A card that isn't here yet, or is locked, reads like anybody's.
function impMarkWords(room){
  const rev = impState.myReveal || {}, wolf = rev.round === room.round && rev.role === "impostor";
  return { eye: RRG.t(wolf ? "imp.markTarget" : "imp.markSuspicious"), shield: RRG.t(wolf ? "imp.markOnto" : "imp.markInnocent") };
}
// How many were right, once the round is over. Suspicious: an impostor. Innocent: not one. Target: out. Onto me: voted for me.
function impMarksRight(room, ids){
  const imp = room.imp || {}, n = impNotes(room), me = impState.playerId, wolf = ids.indexOf(me) !== -1, votes = Object.keys(imp.past || {}).map(function(d){ return (imp.past[d] || {}).votes || {}; }).concat(imp.votes || {});
  const at = Object.keys(n.marks), nights = wolf || (room.imp.result || {}).guardianId === me || (room.imp.result || {}).watchmanId === me ? [] : Object.keys(n.day).filter(function(d){ return n.day[d] !== me; }), is = function(pid){ return ids.indexOf(pid) !== -1; };
  return { total: at.length, nights: nights.length, nightsRight: nights.filter(function(d){ return is(n.day[d]); }).length, right: at.filter(function(pid){
    if (!wolf) return n.marks[pid] === "eye" ? is(pid) : !is(pid);
    return n.marks[pid] === "eye" ? !!(imp.out || {})[pid] || (room.imp.result || {}).accusedId === pid : votes.some(function(v){ return v[pid] === me; });
  }).length };
}
// A tap at night: kept here, nothing is sent for it (impNightBeat does, on its beats).
function impNightPick(pid){
  const room = impState.room, imp = (room && room.imp) || {}, me = impState.playerId, key = room && impDayKey(room);
  if (imp.phase !== "night" || imp.quiet || impWatching(room, me) || impNightTargets(room).indexOf(pid) === -1) return;
  if (impNowMs() < (imp.nightFrom || 0) || (impState.nightPick && impState.nightPick.key === key && impState.nightPick.pid === pid)) return;
  impState.nightPick = { key: key, pid: pid }; impNoteDown(room, pid);
  ImpCine.sfx("ready");
  impRenderNight(room, imp, "night");
}
// The beats of a night, in ms from when choosing opens: the last one just before it ends.
function impNightBeats(ms){ const b = []; for (let t = IMP_BEAT_MS; t < ms - IMP_BEAT_LAST_MS - 500; t += IMP_BEAT_MS) b.push(t); return b.concat(ms - IMP_BEAT_LAST_MS); }
// Everybody still in sends a box on every beat, picked or not, the impostors like the others.
function impNightBeat(room){
  const imp = (room && room.imp) || {}, me = impState.playerId, key = room && impDayKey(room), ref = impState.roomRef;
  if (!room || imp.phase !== "night" || imp.quiet || !imp.nightFrom || impWatching(room, me) || !impSubtle() || !ref) return;
  const gone = impNowMs() - (imp.nightFrom || 0), beat = impNightBeats((imp.nightEndsAt || 0) - (imp.nightFrom || 0)).filter(function(t){ return t <= gone; }).length;
  if (!beat || (impState.nightSent || {}).key === key && impState.nightSent.beat >= beat) return;
  impState.nightSent = { key: key, beat: beat };
  const pick = impState.nightPick && impState.nightPick.key === key ? impState.nightPick.pid : impNotes(room).day[imp.day || 1] || "";   // the note, after a refresh
  impSeal({ to: pick, n: impNoteMine(room) }, IMP_PICK_BYTES, [(room.players[room.hostId] || {}).cardKey]).then(function(s){
    if (impState.roomRef === ref && ((impState.room || {}).imp || {}).phase === "night") return ref.child("imp/night/" + me).set({ p: s.p, i: s.i, a: s.boxes[0] });
  }).catch(function(){});
}
// What those who are out may read of the night: what the host shows them.
function impReadNight(room){
  const imp = room.imp || {}, g = impState.ghost;
  if (imp.phase !== "night"){ impState.ghostNight = null; return; }
  if (g && g.aes && imp.gnight && (impState.ghostNight || {}).box !== imp.gnight.box){
    impState.ghostNight = { box: imp.gnight.box, picks: (impState.ghostNight || {}).picks || {} };
    impUnboxWith(g.aes, imp.gnight.i, imp.gnight.box).then(function(v){ if (v && impState.ghostNight){ impState.ghostNight.picks = v.picks || {}; if (impState.room) impRenderRound(); } });
  }
}
// The picks that do something: the impostors', the Guardian's, the Watchman's. The host reads them, nobody else can.
async function impNightPicks(room, deal){
  const night = room.imp.night || {}, picks = {}, day = room.imp.day || 1;
  for (const pid of deal.impostorIds.concat(deal.guardianId || [], deal.watchmanId || [])){
    if (deal.out[pid]) continue;
    const p = room.players[pid];
    if (p && p.isBot){ picks[pid] = impBotNight(room, deal, pid, day); continue; }
    const n = night[pid], v = n && await impUnseal(n.p, n.i, n.a);
    if (v && v.to) picks[pid] = v.to;
  }
  return picks;
}
// A bot's pick, drawn once and kept with the deal. Nothing about it is ever written to the room.
function impBotNight(room, deal, pid, day){
  const kept = deal.botNight = deal.botNight && deal.botNight.day === day ? deal.botNight : { day: day }, alive = impAliveIds(room), saved = deal.saved || [];
  if (kept[pid]) return kept[pid];
  if (deal.impostorIds.indexOf(pid) !== -1) kept[pid] = impBotNightPick(alive.filter(function(x){ return deal.impostorIds.indexOf(x) === -1; }), deal.votes, deal.impostorIds, Math.random, saved);
  else if (pid === deal.guardianId) kept[pid] = impBotGuards(alive, pid, saved, Math.random);
  else kept[pid] = impBotWatches(alive.filter(function(x){ return x !== pid && !(x in (deal.known || {})); }), function(may){ return impBotPoints(room, deal, pid, may); }, Math.random);
  impSaveDeal();
  return kept[pid];
}
async function impNightOver(room, deal){
  const picks = room.imp.quiet ? {} : await impNightPicks(room, deal), now = impState.room, day = room.imp.day || 1;
  if (!now || !impIsHost() || !now.imp || now.imp.phase !== "night" || impDayKey(now) !== impDayKey(room)) return;
  const alive = impAliveIds(now), may = alive.filter(function(pid){ return deal.impostorIds.indexOf(pid) === -1; }), bots = function(pid){ return !!(room.players[pid] || {}).isBot; };
  const aim = day === 1 ? null : impNightChoice(deal.impostorIds.filter(function(pid){ return picks[pid]; }).map(function(pid){ return { to: picks[pid], bot: bots(pid) }; }), may, Math.random);   // an own picture, or the other impostor's: nobody
  const saved = aim && picks[deal.guardianId] === aim ? aim : null, taken = aim && !saved ? aim : null, seen = picks[deal.watchmanId];
  const night = room.imp.night || {}, updates = impClears(["night", "gnight", "nightFrom", "nightEndsAt"]), after = Object.assign({}, now.imp);
  if (saved && (deal.saved = deal.saved || []).indexOf(saved) === -1) deal.saved.push(saved);
  if (seen && seen !== deal.watchmanId && alive.indexOf(seen) !== -1) (deal.known = deal.known || {})[seen] = deal.impostorIds.indexOf(seen) !== -1;
  if (taken){
    const n = night[taken], v = !(room.players[taken] || {}).isBot && n ? await impUnseal(n.p, n.i, n.a) : null;
    after.notes = Object.assign({}, now.imp.notes, { [taken]: impNoteOpens(updates, now, taken, v && v.n) });
  }
  if (taken){ updates["imp/out/" + taken] = { day: day, role: "innocent", night: true }; after.out = Object.assign(impOutLine(now.imp), { [taken]: updates["imp/out/" + taken] }); }
  updates["imp/taken"] = after.taken = taken; updates["imp/saved"] = after.saved = saved;
  if (taken || saved) updates["imp/nights/" + day] = taken ? { t: taken } : { s: saved };
  // Everybody who was in gets a morning's word, locked for them: the same size, at the same moment. Only the Watchman's says something.
  if (!room.imp.quiet && impSubtle()) for (const pid of alive){
    const p = now.players[pid];
    if (!p || p.isBot || !p.cardKey) continue;
    const mine = pid === deal.watchmanId && seen && seen in (deal.known || {}), s = await impSeal(mine ? { d: day, who: seen, bad: deal.known[seen] ? 1 : 0 } : { d: day }, IMP_NEWS_BYTES, [p.cardKey]);
    updates["imp/morning/" + pid] = { p: s.p, i: s.i, box: s.boxes[0] };
  }
  const again = impState.room;   // the boxes took a moment
  if (!again || !impIsHost() || !again.imp || again.imp.phase !== "night" || impDayKey(again) !== impDayKey(room)) return;
  if (taken) deal.out[taken] = updates["imp/out/" + taken];   // only now: from here to the room nothing waits any more
  impSaveDeal();
  if (taken) impChatPushEventT(impByWhom(now.imp, "imp.eventTaken", "imp.eventTakenOne"), { name: impPlayerName(room, taken) });
  if (saved) impChatPushEventT("imp.eventSaved", { name: impPlayerName(room, saved) });
  const over = taken && impRoundOver(alive.filter(function(pid){ return pid !== taken; }), deal.impostorIds, 0, now.imp.days);
  if (over){ impFinishRound(now, after, deal, null, [], over, null, updates); return; }
  return impState.roomRef.update(impDawn(updates, ImpCine.dawns(now, Object.assign({}, after, { phase: "clues" }))));
}
// The host's page in the night. Those who are out are shown the picks, on a steady beat that says nothing.
// It never ends early: that would tell that everybody has picked.
function impNightHost(room, deal){
  const imp = room.imp, key = impDayKey(room), now = impNowMs();
  if (!imp.quiet && deal.ghostKey && Object.keys(deal.out).length && now - (impState.gnightAt || 0) > 2500 && now > imp.nightFrom + IMP_BEAT_MS + 1000){
    impState.gnightAt = now;
    impNightPicks(room, deal).then(function(picks){ return impRawKey(deal.ghostKey).then(function(k){ return impBoxWith(k, { picks: picks }, IMP_GNIGHT_BYTES); }); }).then(function(b){
      if (((impState.room || {}).imp || {}).phase === "night") impState.roomRef.child("imp/gnight").set(b);
    }).catch(function(){});
  }
  if (now >= imp.nightEndsAt + (imp.quiet ? 0 : IMP_BEAT_LATE_MS) && impOnce("dawn:" + key))
    impNightOver(room, deal).catch(function(){ impState.hostProcessed["dawn:" + key] = false; });
}
// The morning's word for me. Kept with my notes, so a refresh still has it.
function impReadMorning(room){
  const imp = room.imp || {}, rec = (imp.morning || {})[impState.playerId], day = imp.day || 1;
  if (!rec || room.status !== "playing" || (impState.news && impState.news.box === rec.box)) return;
  impState.news = { box: rec.box };
  impUnseal(rec.p, rec.i, rec.box).then(function(v){
    const now = impState.room;
    if (!v || !now || now.round !== room.round) return;
    if (v.who) impNotes(now).news[day] = { who: v.who, bad: !!v.bad };
    impNotesKeep(); impRenderRound();
  });
}
// Everybody's card has news after a night of choosing, until they look: the same small dot for all.
function impCardNews(room){ const imp = room.imp || {}, day = imp.day || 1; return !!(imp.morning || {})[impState.playerId] && !impNotes(room).seen[day] && !impIsOut(room, impState.playerId) && imp.phase !== "results"; }

// ── Those who are out ──
// Sent by the host from its own list. Kept for a refresh; opens on their
// device alone.
function impGhostCards(room, deal){
  Object.keys(deal.out).forEach(function(pid){
    const p = room.players[pid], key = "ghost:" + room.round + ":" + pid;
    if (!p || p.isBot || !p.cardKey || ((room.imp.ghost || {})[pid] || {}).round === room.round || !impSubtle() || !impOnce(key)) return;
    impSeal({ impostors: deal.impostorIds, word: deal.word, key: deal.ghostKey, g: deal.guardianId || "", w: deal.watchmanId || "" }, IMP_GHOST_BYTES, [p.cardKey]).then(function(s){
      return impState.roomRef.child("imp/ghost/" + pid).set({ round: room.round, p: s.p, i: s.i, box: s.boxes[0] });
    }).catch(function(){ impState.hostProcessed[key] = false; });
  });
}
function impReadGhost(room){
  const rec = ((room.imp || {}).ghost || {})[impState.playerId];
  if (!rec || rec.round !== room.round || room.status !== "playing"){ if (impState.ghost){ impState.ghost = null; } return; }
  if (impState.ghost && impState.ghost.box === rec.box){
    const n = Object.keys((room.imp || {}).gchat || {}).length;   // a new line from someone who is out
    if (impState.ghost.lines !== n){ impState.ghost.lines = n; impChatRender(room.chat || {}); }
    return;
  }
  const g = impState.ghost = { box: rec.box, round: rec.round };
  impUnseal(rec.p, rec.i, rec.box).then(async function(v){
    if (!v || impState.ghost !== g) return;
    g.impostors = v.impostors; g.word = v.word; g.guardian = v.g; g.watchman = v.w; g.aes = await impRawKey(v.key);
    if (impState.room){ impRenderRoom(); impChatRender(impState.room.chat || {}); }
  });
}
function impGhostTalks(room){ return !!(impState.ghost && impState.ghost.aes && impIsOut(room, impState.playerId) && (room.imp || {}).phase !== "results"); }
function impGhostSend(msg){
  const g = impState.ghost, ref = impState.roomRef, me = impState.playerId;
  impBoxWith(g.aes, msg, IMP_GCHAT_BYTES).then(function(b){
    return ref.child("imp/gchat").push({ from: me, i: b.i, box: b.box, at: firebase.database.ServerValue.TIMESTAMP });
  }).catch(function(){});
}
// Their lines, opened, among the others: { id: message }.
const impGhostLines = {};
function impGhostChat(room){
  const g = impState.ghost, chat = (room && room.imp && room.imp.gchat) || {}, out = {};
  if (!g || !g.aes) return out;
  Object.keys(chat).forEach(function(id){
    const m = chat[id], known = impGhostLines[m.box];
    if (known && known !== 1){ out[id] = Object.assign({ from: m.from, name: impPlayerName(room, m.from), at: m.at, ghost: true }, known); return; }
    if (known) return;
    impGhostLines[m.box] = 1;
    impUnboxWith(g.aes, m.i, m.box).then(function(v){
      impGhostLines[m.box] = v && typeof v.text === "string" ? { text: v.text.slice(0, 300) } : { text: "" };
      if (impState.room) impChatRender(impState.room.chat || {});
    });
  });
  return out;
}
