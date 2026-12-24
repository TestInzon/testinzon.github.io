/* safe.js — v2.107.0 · what other people write can never become part of the page.
   Loads straight after firebase-database-compat.js on every page that reads the
   database, and works at the one place all of it comes in: snapshot.val().
   · Free text (names, descriptions, chat, clues) arrives as it was typed; the
     pages escape it where they draw it (escapeHTML, tpEsc).
   · Every other string loses the characters that could open a tag or leave an
     attribute, and entries whose own key carries them are dropped. A score, a
     colour or a room setting has no use for them.
   Own data a page writes inside a transaction isn't touched.
   Also: a page shown inside somebody else's site hides itself, so nobody can
   lay their own buttons over ours. Checked by tests/check-v21070.js. */
(function(){
  "use strict";
  var FREE = { name: 1, displayName: 1, username: 1, description: 1, text: 1, from: 1 };
  var BAD = /[<>"`]/, BADS = /[<>"`]/g;
  function clean(v, key){
    if (typeof v === "string") return FREE[key] === 1 || !BAD.test(v) ? v : v.replace(BADS, "");
    if (!v || typeof v !== "object") return v;
    if (Array.isArray(v)){ for (var i = 0; i < v.length; i++) v[i] = clean(v[i], key); return v; }
    Object.keys(v).forEach(function(k){
      if (BAD.test(k) || k === "__proto__" || k === "constructor" || k === "prototype") delete v[k];
      else v[k] = clean(v[k], k);
    });
    return v;
  }
  window.TPSafe = { clean: clean };
  try {
    var P = window.firebase && firebase.database && firebase.database.DataSnapshot && firebase.database.DataSnapshot.prototype;
    if (P && !P.__tpSafe){
      var val = P.val;
      P.val = function(){ return clean(val.apply(this, arguments), this.key || ""); };
      P.__tpSafe = true;
    }
  } catch(e){}
  try {
    var framed = window.top !== window.self;
    if (framed){ try { framed = window.top.location.origin !== window.location.origin; } catch(e){ framed = true; } }
    if (framed) document.documentElement.style.setProperty("display", "none", "important");
  } catch(e){}
})();
