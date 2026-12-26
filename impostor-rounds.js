/* impostor-rounds.js — how an Impostor round runs once the cards are out.
   ─────────────────────────────────────────────────────────────
   The owner, 25 Dec 2026: everyone writes a clue at once and the clues are
   then shown one by one; "a night and day system"; a second impostor from
   seven players; whoever is voted out watches and sees everything.

   One day:   night (Cinematic mode) → clues → reveal → debate → vote
   One impostor: one day. Two: up to IMP_DAYS votes, a player out each time.

   Who may know what (every client downloads the whole room, so nothing
   secret is ever in it in plain text):
     · a clue is locked to the host's key when it is written, and the host
       publishes its key only when the writing is over;
     · a night pick is locked to the host (and to the other impostor). Everyone
       still in sends one, the same size, so the data doesn't say who chose;
     · the impostors' names, the word and the key of the chat for those who are
       out go to a player only once they are out, locked to their own card key.
       The host judges "out" by its own record, never by the room.
   Moments (for the camera and the narrator): document gets "imp:moment"
   events, { name, … }: see impMoment. They never carry a secret.            */
"use strict";
// TUNABLE, all of them:
const IMP_TWO_MIN = 7;                  // a second impostor needs this many players
const IMP_TWO_PEOPLE = 3;               // and this many people, when bots can't be impostors: with two, both would be known
const IMP_DAYS = 4;                     // votes in a round with two impostors
const IMP_SILENCE_MIN = 5;              // with fewer still in, a night is only a scene
const IMP_NIGHT_MS = 20 * 1000;         // choosing in the night
const IMP_NIGHT_LEAST_MS = 6 * 1000;    // it never ends sooner, however fast everyone picks
const IMP_NIGHT_QUIET_MS = 4 * 1000;    // the night that is only a scene
const IMP_FALL_MS = 3500;               // room for: the first night falls. Every other scene says itself how long it lasts (ImpCine.dayEnds, dawns)
const IMP_CLUE_LATE_MS = 1500;          // a clue sent on the last second still arrives
const IMP_CLUE_BYTES = 180, IMP_PICK_BYTES = 64, IMP_GHOST_BYTES = 512, IMP_GCHAT_BYTES = 1200;   // padding: a length says nothing
const IMP_DAY_FIELDS = ["clues", "open", "revealOrder", "revealAt", "votes", "tie", "tiePick", "ready", "result", "stealPicks", "debateEndsAt", "voteEndsAt", "turnEndsAt", "stealEndsAt", "silenced", "night", "gnight", "nightFrom", "nightEndsAt", "quiet"];
const IMP_ROUND_FIELDS = ["day", "days", "count", "past", "last", "out", "ghost", "gchat", "turnPid", "clueNudge", "lastImpostorId"];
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
function impDayKey(room){ return room.round + "." + (((room.imp || {}).day) || 1); }
function impIsOut(room, pid){ return !!(room && room.status === "playing" && room.imp && (room.imp.out || {})[pid]); }
function impAliveIds(room){ return impSeatedIds(room).filter(function(pid){ return !impIsOut(room, pid); }); }
// Silenced by night: they write a clue, but don't talk or vote that day.
function impSilenced(room, pid){ const imp = (room && room.imp) || {}; return !!imp.silenced && room.status !== "lobby" && imp.silenced === pid && imp.phase !== "results" && imp.phase !== "night"; }
// The one mark of a silenced player (v2.471.0), the same wherever they show: the portrait at night
// with the crossed speech bubble (the 3D film hangs the same one over their seat), and the word as a
// stamp. impostor-cine.css draws both. Made anew with each list, so it is gone when the next night falls.
function impHushed(img){ return '<span class="hush-face">' + img + '<i class="hush-sign" aria-hidden="true"></i></span>'; }
// Out, for good (v2.485.0): the frame they stood in is empty, a door stands open on it, and OUT is stamped on.
function impGone(img){ return '<span class="out-face">' + img + '<i class="out-sign" aria-hidden="true"></i></span>'; }
function impOutStamp(){ return '<span class="out-stamp">' + escapeHTML(RRG.t("imp.outTag").replace(/^[ ·]+/, "")) + "</span>"; }
function impFace(room, pid){ const img = avatarHTML(((room && room.players) || {})[pid] || {}); return impIsOut(room, pid) ? impGone(img) : impSilenced(room, pid) ? impHushed(img) : img; }
// Whoever is out stands after everybody still in, in the order they went.
function impInFirst(room, ids){ const out = (room && room.status === "playing" && (room.imp || {}).out) || {}; return ids.filter(function(p){ return !out[p]; }).concat(ids.filter(function(p){ return out[p]; }).sort(function(a, b){ return out[a].day - out[b].day; })); }
function impHushStamp(){ return '<span class="hush-stamp">' + escapeHTML(RRG.t("imp.silencedTag").replace(/^[ ·]+/, "")) + "</span>"; }
function impVoterIds(room){ return impAliveIds(room).filter(function(pid){ return !impSilenced(room, pid); }); }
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
  const what = { keys: keys.slice(0, 4), clue: on && impMyClue(room) ? impState.myClue : null, deal: deal && deal.round === room.round ? deal : null };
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
    if (v.deal && v.deal.round === (impState.room || {}).round){ impState.deal = v.deal; impSaveDeal(); }
    ref.child("players/" + me + "/hand").remove().catch(function(){});
    impState.ghost = null; impState.matePick = null;   // tried before the key was here
    impReadCard();
    const now = impState.room;
    if (now){ impReadGhost(now); impReadNight(now); impRenderRoom(); }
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
  const rude = containsProfanity(text), err = rude ? "" : impClueError(text, mine ? impWordFormsOf(mine) : null, impPastClues(room.imp));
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
function impDusk(updates, lead, alive){
  const quiet = alive < IMP_SILENCE_MIN, from = impNowMs() + lead;
  updates["imp/phase"] = "night";
  updates["imp/quiet"] = quiet;
  updates["imp/nightFrom"] = from;
  updates["imp/nightEndsAt"] = from + (quiet ? IMP_NIGHT_QUIET_MS : IMP_NIGHT_MS);
  return updates;
}
function impDayOpen(updates, room, lead, alive){ return impCinematic(room) ? impDusk(updates, lead + IMP_FALL_MS, alive) : impDawn(updates, lead); }
function impOutLine(imp){ const o = {}, out = (imp && imp.out) || {}; Object.keys(out).forEach(function(k){ o[k] = out[k]; }); return o; }
// A vote is over in a round with two impostors.
function impVoteOver(room, imp, deal, accusedId, tied){
  const day = imp.day || 1, isImp = !!accusedId && deal.impostorIds.indexOf(accusedId) !== -1;
  deal.votes.push(Object.assign({}, imp.votes || {}));
  const left = impAliveIds(room).filter(function(pid){ return pid !== accusedId; });
  const over = impRoundOver(left, deal.impostorIds, day, imp.days);
  if (over === "caught"){ impSaveDeal(); impOpenGuess(room, accusedId, tied); return; }   // still in: the word must not reach them before their guess
  const updates = {};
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
  updates["imp/last"] = { day: day, votes: imp.votes || {}, accusedId: accusedId || null, role: accusedId ? deal.out[accusedId].role : null, tied: tied || null, silenced: imp.silenced || null };
  updates["imp/day"] = day + 1;
  const next = Object.assign({}, room, { imp: Object.assign({}, imp, { day: day + 1, last: updates["imp/last"], out: deal.out, phase: impCinematic(room) ? "night" : "clues" }) }), lead = ImpCine.dayEnds(next);
  impState.roomRef.update(impCinematic(room) ? impDusk(updates, lead, left.length) : impDawn(updates, lead));
}
// Someone left in the middle of a round with two impostors. Returns true when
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
  const alive = impSeatedIds(room).filter(function(pid){ return !deal.out[pid]; }), left = alive.filter(function(pid){ return deal.impostorIds.indexOf(pid) !== -1; }).length;
  const over = !left ? "caught" : left >= alive.length - left ? "equal" : "";
  if (!over || !impOnce("leavers:" + room.round)) return !!over;
  const caughtByVote = deal.impostorIds.filter(function(pid){ return deal.out[pid] && !deal.out[pid].left; });
  const at = Object.assign({}, imp, { out: Object.assign({}, deal.out) });
  if (over === "equal") impFinishRound(room, at, deal, null, [], "equal");
  else if (caughtByVote.length) impFinishRound(room, at, deal, caughtByVote[caughtByVote.length - 1], [], "caught");
  else impVoidRound(room, at, deal, "left");
  return true;
}

// ── Night ──
function impNightTargets(room){
  return impAliveIds(room).filter(function(pid){ return pid !== impState.playerId; });   // v2.255.0: the other impostor too, or one tile fewer tells the room
}
// Whether a pick at night counts for anything now: Cinematic mode, and enough still in.
function impHushes(room){ return !!(room && room.players) && impCinematic(room) && impAliveIds(room).length >= IMP_SILENCE_MIN; }
// v2.505.0 (the owner, 27 Dec 2026, as a civilian: "it looks like I can ... select who to silence. maybe don't make it
// seem like I can"). Everybody is asked the same: who do you suspect? The answer stays on the player's own card, never
// beside a name by day: an impostor's would always lie on whoever is silenced, for the whole room to see.
//
// Private marks (the owner, the same night: "for civilians allow them a chance to mark people as suspicious or innocent
// (but it's only visible to them). allow impostors to mark people as well"). Two signs, the same for every role: an eye
// (Suspicious, or Target) and a shield (Innocent, or Onto me). Only the small word in the little window differs.
// All of it stays in this tab: nothing is written to the room, not even locked, and live.js tells nobody that a seat was pressed.
function impNotes(room){
  const key = impState.code + ":" + room.round; let n = impState.notes;
  if (!n || n.key !== key){ try { n = JSON.parse(sessionStorage.getItem("impNotes") || "null"); } catch(e){} impState.notes = n = n && n.key === key && n.marks ? n : { key: key, day: {}, marks: {}, hushed: {} }; }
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
// How many were right, once the round is over. Suspicious: an impostor. Innocent: not one. Target: out or silenced. Onto me: voted for me.
function impMarksRight(room, ids){
  const imp = room.imp || {}, n = impNotes(room), me = impState.playerId, wolf = ids.indexOf(me) !== -1, votes = Object.keys(imp.past || {}).map(function(d){ return (imp.past[d] || {}).votes || {}; }).concat(imp.votes || {});
  const at = Object.keys(n.marks), nights = wolf ? [] : Object.keys(n.day), is = function(pid){ return ids.indexOf(pid) !== -1; };
  return { total: at.length, nights: nights.length, nightsRight: nights.filter(function(d){ return is(n.day[d]); }).length, right: at.filter(function(pid){
    if (!wolf) return n.marks[pid] === "eye" ? is(pid) : !is(pid);
    return n.marks[pid] === "eye" ? !!(imp.out || {})[pid] || (room.imp.result || {}).accusedId === pid || Object.keys(n.hushed).some(function(d){ return n.hushed[d] === pid; }) : votes.some(function(v){ return v[pid] === me; });
  }).length };
}
function impNightPick(pid){
  const room = impState.room, imp = (room && room.imp) || {}, me = impState.playerId;
  if (imp.phase !== "night" || imp.quiet || impWatching(room, me) || impNightTargets(room).indexOf(pid) === -1) return;
  // v2.466.0: the same tile again says nothing, whoever's it is. It went by the pick, and the other impostor never becomes one: pressed twice, that tile sounded twice, and in one room that was heard.
  if (impNowMs() < (imp.nightFrom || 0) || (impState.nightTap && impState.nightTap.key === impDayKey(room) && impState.nightTap.pid === pid)) return;
  impState.nightTap = { key: impDayKey(room), pid: pid };
  const with2 = (impState.myReveal || {}).round === room.round && (impState.myReveal || {}).partners || [];   // only an impostor's card has any
  impState.nightMate = with2.indexOf(pid) !== -1 ? impDayKey(room) : "";
  const again = impState.nightMate && impState.nightPick && impState.nightPick.key === impDayKey(room);   // said in words, and an earlier pick stays what it was
  if (!impState.nightMate){ impState.nightPick = { key: impDayKey(room), pid: pid }; impNoteDown(room, pid); }
  ImpCine.sfx("ready");
  impRenderNight(room, imp, "night");
  if (again) return;
  const rev = impState.myReveal || {}, mate = rev.role === "impostor" && (rev.partners || [])[0], ref = impState.roomRef;
  if (!impSubtle()) return;
  impSeal({ to: impState.nightMate ? me : pid }, IMP_PICK_BYTES, [(room.players[room.hostId] || {}).cardKey, mate && (room.players[mate] || {}).cardKey]).then(function(s){
    if (impState.roomRef === ref && ((impState.room || {}).imp || {}).phase === "night") return ref.child("imp/night/" + me).set({ p: s.p, i: s.i, a: s.boxes[0], b: s.boxes[1] });
  }).catch(function(){});
}
// What this page may read of the night: the other impostor's pick, or, for
// those who are out, everything the host shows them.
function impReadNight(room){
  const imp = room.imp || {}, rev = impState.myReveal || {}, mate = rev.role === "impostor" && (rev.partners || [])[0];
  if (imp.phase !== "night"){ impState.matePick = null; impState.ghostNight = null; return; }
  const n = mate && !impIsOut(room, mate) && !impIsOut(room, impState.playerId) && (imp.night || {})[mate];
  if (n && n.b && (impState.matePick || {}).box !== n.b){
    impState.matePick = { box: n.b, pid: "" };
    impUnseal(n.p, n.i, n.b).then(function(v){ if (v && impState.matePick && impState.matePick.box === n.b){ impState.matePick.pid = v.to === mate ? "" : v.to; if (impState.room) impRenderRound(); } });
  }
  const g = impState.ghost;
  if (g && g.aes && imp.gnight && (impState.ghostNight || {}).box !== imp.gnight.box){
    impState.ghostNight = { box: imp.gnight.box, picks: (impState.ghostNight || {}).picks || {} };
    impUnboxWith(g.aes, imp.gnight.i, imp.gnight.box).then(function(v){ if (v && impState.ghostNight){ impState.ghostNight.picks = v.picks || {}; if (impState.room) impRenderRound(); } });
  }
}
async function impNightPicks(room, deal){
  const night = room.imp.night || {}, picks = {};
  for (const pid of deal.impostorIds){
    if (deal.out[pid]) continue;
    const p = room.players[pid];
    if (p && p.isBot){ if (deal.botPick && deal.botPick[pid]) picks[pid] = deal.botPick[pid]; continue; }
    const n = night[pid], v = n && await impUnseal(n.p, n.i, n.a);
    if (v && v.to && v.to !== pid) picks[pid] = v.to;   // themselves: they only pressed the other impostor, and the others see their tick all the same
  }
  return picks;
}
async function impNightOver(room, deal){
  const picks = room.imp.quiet ? {} : await impNightPicks(room, deal), now = impState.room;
  if (!now || !impIsHost() || !now.imp || now.imp.phase !== "night" || impDayKey(now) !== impDayKey(room)) return;
  const may = impAliveIds(now).filter(function(pid){ return deal.impostorIds.indexOf(pid) === -1 && pid !== deal.lastSilenced; });
  const to = impNightChoice(Object.keys(picks).map(function(pid){ return { to: picks[pid], bot: !!(room.players[pid] || {}).isBot }; }), may, Math.random);
  deal.lastSilenced = to || null; deal.botPick = {};
  impSaveDeal();
  const updates = impClears(["night", "gnight", "nightFrom", "nightEndsAt"]);
  updates["imp/silenced"] = to || null;
  impState.roomRef.update(impDawn(updates, ImpCine.dawns(now, to)));
  if (to) impChatPushEventT(impByWhom(now.imp, "imp.eventSilenced", "imp.eventSilencedOne"), { name: impPlayerName(room, to) });
}
// The host's page in the night: the bots send what everyone sends, and those
// who are out are shown the picks, on a steady beat that says nothing.
function impNightHost(room, deal){
  const imp = room.imp, key = impDayKey(room), now = impNowMs(), alive = impAliveIds(room);
  if (!imp.quiet) alive.forEach(function(pid){
    const p = room.players[pid];
    if (!p || !p.isBot || !impOnce("botnight:" + key + ":" + pid)) return;
    setTimeout(function(){
      const r = impState.room;
      if (!r || !impIsHost() || !r.imp || r.imp.phase !== "night" || impDayKey(r) !== key || !impSubtle()) return;
      const isImp = deal.impostorIds.indexOf(pid) !== -1, may = impAliveIds(r).filter(function(x){ return deal.impostorIds.indexOf(x) === -1 && x !== deal.lastSilenced; });
      let to = pid, mate = "";
      if (isImp){
        to = impBotNightPick(may, deal.votes, deal.impostorIds, Math.random);
        deal.botPick = Object.assign({}, deal.botPick, { [pid]: to }); impSaveDeal();
        mate = deal.impostorIds.filter(function(x){ return x !== pid && !deal.out[x]; })[0];
      }
      impSeal({ to: to }, IMP_PICK_BYTES, [(r.players[r.hostId] || {}).cardKey, mate && (r.players[mate] || {}).cardKey]).then(function(s){
        if (((impState.room || {}).imp || {}).phase === "night") impState.roomRef.child("imp/night/" + pid).set({ p: s.p, i: s.i, a: s.boxes[0], b: s.boxes[1] });
      }).catch(function(){});
    }, Math.max(0, imp.nightFrom - now) + 1500 + Math.random() * 6500);
  });
  if (!imp.quiet && deal.ghostKey && Object.keys(deal.out).length && now - (impState.gnightAt || 0) > 2500 && now > imp.nightFrom){
    impState.gnightAt = now;
    impNightPicks(room, deal).then(function(picks){ return impRawKey(deal.ghostKey).then(function(k){ return impBoxWith(k, { picks: picks }, 256); }); }).then(function(b){
      if (((impState.room || {}).imp || {}).phase === "night") impState.roomRef.child("imp/gnight").set(b);
    }).catch(function(){});
  }
  const need = impVoteRequiredIds(room, alive, impServerNow()), all = !imp.quiet && need.every(function(pid){ return !!(imp.night || {})[pid]; });
  if ((now >= imp.nightEndsAt + (imp.quiet ? 0 : 600) || (all && now >= imp.nightFrom + IMP_NIGHT_LEAST_MS)) && impOnce("dawn:" + key))
    impNightOver(room, deal).catch(function(){ impState.hostProcessed["dawn:" + key] = false; });
}

// ── Those who are out ──
// Sent by the host from its own list. Kept for a refresh; opens on their
// device alone.
function impGhostCards(room, deal){
  Object.keys(deal.out).forEach(function(pid){
    const p = room.players[pid], key = "ghost:" + room.round + ":" + pid;
    if (!p || p.isBot || !p.cardKey || ((room.imp.ghost || {})[pid] || {}).round === room.round || !impSubtle() || !impOnce(key)) return;
    impSeal({ impostors: deal.impostorIds, word: deal.word, key: deal.ghostKey }, IMP_GHOST_BYTES, [p.cardKey]).then(function(s){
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
    g.impostors = v.impostors; g.word = v.word; g.aes = await impRawKey(v.key);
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
