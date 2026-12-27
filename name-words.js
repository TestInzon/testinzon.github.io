/* name-words.js · written by tools/name-words.js out of app-common.js: change it there, then run the tool.
   Fetched only when somebody without a name joins friends on Origin (study-room.js). */
(function(){
"use strict";
const PROFANITY_BLOCKLIST = [
  "fuck", "shit", "bitch", "bastard", "whore", "slut", "dick", "cock",
  "pussy", "cunt", "asshole", "arsehole", "wanker", "bollocks", "twat",
  "prick", "tits", "boobs", "penis", "vagina", "jizz", "dildo", "boner",
  "blowjob", "handjob", "masturbate", "porn",
  "nigger", "nigga", "faggot", "chink", "spic", "kike", "coon", "wetback",
  "tranny", "retard",
  "nazi", "hitler", "pedo", "paedo", "rapist",
  "cocksucker", "motherfucker", "dickhead", "shithead", "fuckface",
  "fuckwit", "dumbass", "jackass", "skank", "scumbag", "tosser",
  "gook", "beaner", "raghead", "spastic",
  "molester", "pervert", "nonce",
  "son of a bitch", "piece of shit", "full of shit", "go to hell",
  "is a liar", "is a thief", "is a cheat", "is a criminal"
];
const KO_ANYWHERE = [
  "씨발", "씨팔", "시발놈", "시발년", "시발새끼", "썅", "쌍년", "쌍놈",
  "병신", "븅신", "지랄", "개새끼", "개새키", "개색기", "좆", "씹새", "씹년", "씹할",
  "창녀", "창년", "미친년", "느금마", "니애미", "엠창", "포르노", "강간범",
  "히틀러", "짱깨", "쪽바리", "깜둥이", "호로새끼", "후레자식",
  "ㅅㅂ", "ㅆㅂ", "ㅂㅅ", "ㅄ", "ㅈㄹ"
];
const KO_ALONE = ["시발", "시팔"];
const KO_WHOLE = ["보지", "자지", "새끼", "섹스"];
const KO_SPACED = new RegExp("(^| )(" + KO_ANYWHERE.concat(KO_ALONE).map(function(w){ return w.split("").join(" ?"); }).join("|") + ")(?= |$)");
function containsKoreanProfanity(text){
  const ko = String(text || "").normalize("NFC").replace(/[^\uAC00-\uD7A3\u3131-\u3163\s]/g, "").replace(/\s+/g, " ").trim();
  if (!ko) return false;
  return KO_WHOLE.indexOf(ko.replace(/ /g, "")) !== -1 || KO_SPACED.test(ko) ||
    KO_ANYWHERE.some(function(w){ return ko.indexOf(w) !== -1; });
}
function normaliseNameForFilter(name){
  const leet = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", "$": "s" };
  let out = "";
  const lower = String(name || "").toLowerCase();
  for (let i = 0; i < lower.length; i++){
    const mapped = leet[lower[i]] || lower[i];
    if (/[a-z0-9]/.test(mapped)) out += mapped;
  }
  return out;
}
function collapseRepeatedLetters(s){ return s.replace(/(.)\1+/g, "$1"); }
function collapseWithMap(s){
  const chars = [], starts = [], runs = [];
  for (let i = 0; i < s.length; i++){
    if (i > 0 && s[i] === s[i - 1]) runs[runs.length - 1]++;
    else { chars.push(s[i]); starts.push(i); runs.push(1); }
  }
  return { text: chars.join(""), starts: starts, runs: runs };
}
const PROFANITY_TERMS = PROFANITY_BLOCKLIST.map(function(term){
  const flat = normaliseNameForFilter(term);
  return { flat: flat, collapsed: collapseRepeatedLetters(flat), phrase: term.indexOf(" ") !== -1 };
});
const SATAN_CONTEXT = /satan|devil|demon|lucifer/;
function containsProfanity(name){
  if (containsKoreanProfanity(name)) return true;
  const flat = normaliseNameForFilter(name);
  if (!flat) return false;
  const satanContext = SATAN_CONTEXT.test(flat);
  for (let t = 0; t < PROFANITY_TERMS.length; t++){
    if (PROFANITY_TERMS[t].phrase && satanContext) continue;
    if (flat.indexOf(PROFANITY_TERMS[t].flat) !== -1) return true;
  }
  const col = collapseWithMap(flat);
  return PROFANITY_TERMS.some(function(term){
    if (term.phrase && satanContext) return false;
    let from = 0, idx = -1;
    while ((idx = col.text.indexOf(term.collapsed, from)) !== -1){
      for (let k = idx; k < idx + term.collapsed.length; k++){
        if (col.runs[k] >= 2) return true;
      }
      from = idx + 1;
    }
    return false;
  });
}
const USERNAME_CHARS = /^[A-Za-z0-9 _\-\uAC00-\uD7A3\u3131-\u3163]+$/;
function tidyUsername(raw){ return String(raw || "").normalize("NFC").trim().replace(/\s+/g, " "); }
function usernameCharsOk(name){ return USERNAME_CHARS.test(name); }
function rrgComposing(ev){ return !!(ev && (ev.isComposing || ev.keyCode === 229)); }
window.TPNames = { tidy: tidyUsername, wrong: function(name){
  return !name ? "val.choose" : name.length < 2 ? "val.min" : name.length > 20 ? "val.max" : !usernameCharsOk(name) ? "val.chars" : containsProfanity(name) ? "val.notAllowed" : ""; } };
})();
