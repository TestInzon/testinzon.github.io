/* plan-words.js — v2.651.0 · a study plan said in plain words
   ─────────────────────────────────────────────────────────
   The owner, 28 Dec 2026: "can we allow plain english input that creates
   study plan according to it? (like an AI)", then "Yes, build the reader".
   It is no AI: rules written here, the same answer every time, English and
   Korean (also mixed), no request to anywhere. The study plan's window
   (review-page.js) gives it what somebody typed and fills its fields with
   what comes back. Nothing typed is kept, sent or counted.

   read(text, ctx) → { f, open, start, rest, any }
   · f      what was understood: passage {c1,v1,c2,v2}, end (day number),
            min, wd ("0123456"), mock (days before), tr, again
   · open   what was spoken of but can't be filled without asking:
            [{ f: field, k: reason, p: words for it, o: [values to choose] }]
   · start  somebody named a day to begin (a plan begins today)
   · pace   chapters a day or a week were named (a plan goes by minutes)
   · rest   pieces about a plan that it couldn't place, as they were typed
   · any    something about a plan was found at all
   ctx: today, day(ms), date(day), weekday(day) (review.js, goals.js), counts
   (verses of each chapter), minutes(n) (goals.js), tr (the version chosen now).

   How it reads. The text is walked through in passes. A pass turns what it
   knows into ONE sign: D a date, W days of the week, U a stretch of days, T
   minutes, P a passage, M mock tests, V a version, X something spoken of
   that can't be filled. The signs keep where they stood in the text. Then
   the few words between the signs say what each is for: "by D", "D 전까지",
   "not W". What no pass knew is left over, so it can be named.
   Never quietly: two readings, a date gone by, a chapter there isn't, are
   asked, not guessed. tests/plan-words-en.txt and -ko.txt hold the sentences,
   tests/check-v2-plan-words.js runs them. */
(function(){
"use strict";
var DAY = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 }, KDAY = { "일": 0, "월": 1, "화": 2, "수": 3, "목": 4, "금": 5, "토": 6 };
var MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
var MON = "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\b\\.?";
var DOW = "(?:sun(?:day)?|mon(?:day)?|tue(?:s(?:day)?)?|wed(?:s|nesday)?|thu(?:r(?:s(?:day)?)?)?|fri(?:day)?|sat(?:urday)?)";
var NTH = "(?:st|nd|rd|th)";
var LEAST = 5, MOST = 480;
var KIND = "DWUTPMVXSC";                          // each kind of sign has 256 places of its own, from E000 on
function cls(k){ var i = KIND.indexOf(k), h = (0xE0 + i).toString(16); return "[\\u" + h + "00-\\u" + h + "ff]"; }
var D = cls("D"), W = cls("W"), U = cls("U"), T = cls("T"), P = cls("P"), M = cls("M"), X = cls("X"), ANY = "[\\ue000-\\ue9ff]";

// ── Words: slips of the finger, numbers in words ──
var VOCAB = ("wednesday wednesdays revelation chapter chapters verse verses minutes minute hours month months weeks weekday weekdays weekend weekends sunday sundays monday mondays tuesday tuesdays " +
  "thursday thursdays friday fridays saturday saturdays january february march april august september october november december easter christmas pentecost valentines before until every everyday " +
  "except tomorrow tests eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty ninety hundred seven eight three first second third fourth fifth sixth seventh " +
  "eighth ninth tenth twentieth thirtieth ephesus smyrna pergamum thyatira sardis philadelphia laodicea letter letters church churches korean whole through without finish already eleventh twelfth thirteenth fourteenth fifteenth sixteenth seventeenth eighteenth nineteenth again standard english version times").split(" ");
var FINE = {};                                    // real words that lie one letter from one of those
("match party marsh reach teach peach batch watch whose while where there these those threw thee tree free seen even event events never ever very verge nurse worse horse reverse chapel charter minus " +
 "mouth mouths honours hoard hours ours yours tours fours weekly weeds week weekend sunny money monkey tuesdays market marches arch lunch easier eastern faster master sister older " +
 "belief beyond becomes became expect excepts accept texts rests bests guests eight weight height sight right night light fight might tight eighty seventh seventy sixty sixteen wife fifths " +
 "further father farther search march starch hole wholly those fiftieth later better latter litter lettuce matter bitter enter church thorough though thought throw within starring staring " +
 "sting finished finishes fishing korea koreans verses versus version versions minutes hearty heart early yearly learn learnt seconds beside besides believe evening evenings severn severe several " +
 "thirsty thirst thirteenth think thing things threes trees forth fortune month mother another monthly mondays march everyone everything anyway fried friend friends fridge satisfy sundae sundry minute christian christians christa leaders standing standards sharing hundreds teeth revolution regulation relation relegation revocation chamber chambers handled steven cheaper honored tires lottery stanford whale thirds monkeys whore chester weakened weekend versa tiles coaster coasters monte timer timers verizon chargers charger lenders lester leavers looters timed tents augusta auguste augusto excerpt monty twenties thirties fifties sixties seventies eighties nineties tides changer changers sandals subways trough eater evasion filth chatter semen chopper emery jaguars verde charters charted chatted chanted cheater cheaters forte forts alain koran merch sevens versed hindered huddled hunched chalmers firth clutches crutches couches crunches saudis sever valentino valentina spaniard foray footy weakens craters casters chasers frida tenths firsts marcy captors minster horus revocation clapper verne avril venison chapels pentecostal verve chaucer chipper everyman hundredth weeps fourths stoddard evers ester").split(" ").forEach(function(w){ FINE[w] = 1; });
var SLIP = { b4: "before", aprl: "april", mrch: "march", mokc: "mock", mcok: "mock", wekk: "week", huors: "hours", tset: "test", tsts: "tests", execpt: "except", wensday: "wednesday", wendsday: "wednesday", lern: "learn", hr: "hour", hrs: "hours", dozen: "12", ov: "of", wkly: "weekly", nxt: "next", wed: "wed", hangeul: "hangul", daay: "day", nite: "night", mth: "month", mths: "months", moth: "month", moths: "months", tho: "though", befor: "before", frm: "from", til: "till", untl: "until", chs: "chs", tmrw: "tomorrow", tmr: "tomorrow", tomoz: "tomorrow", teh: "the", hte: "the", adn: "and", nad: "and", dya: "day", dyas: "days", wek: "week", weks: "weeks", mok: "mock", moks: "mocks", ot: "to", fo: "of", tets: "tests",
  huor: "hour", huor2: "hour", evey: "every", evry: "every", mn: "min", mns: "mins", wkend: "weekend", wkends: "weekends", wkday: "weekday", wkdays: "weekdays", xmas: "christmas", pls: "please", plz: "please", minits: "minutes", minuets: "minutes", mintues: "minutes",
  chp: "chapter", chpt: "chapter", chpts: "chapters", apocalypse: "revelation", fortnight: "2 weeks", daliy: "daily", rve: "rev", teh: "the", whit: "pentecost", whitsun: "pentecost" };
var VSET = {}; VOCAB.forEach(function(w){ VSET[w] = 1; });
// How far two words are apart: a letter more, less, other, or two that changed places. Over `most` it stops counting.
function apart(a, b, most){
  if (Math.abs(a.length - b.length) > most) return most + 1;
  var p2 = null, p = [], i, j;
  for (j = 0; j <= b.length; j++) p[j] = j;
  for (i = 1; i <= a.length; i++){
    var c = [i], low = i;
    for (j = 1; j <= b.length; j++){
      var v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (p2 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1);
      c[j] = v; if (v < low) low = v;
    }
    if (low > most) return most + 1;
    p2 = p; p = c;
  }
  return p[b.length];
}
function mend(w){
  if (VSET[w] || FINE[w]) return w;
  if (Object.prototype.hasOwnProperty.call(SLIP, w)) return SLIP[w];
  if (/^rev(?:el|al|il|le)/.test(w) && !/^reve(?:l|ls|al|als|aled|aling|lled|lling)$/.test(w)) return "revelation";
  if (w.length < 5) return w;
  var best = null, far = 9;
  VOCAB.forEach(function(v){
    var most = v.length >= 7 ? 2 : 1;
    if (v[0] !== w[0] && !(v[1] === w[0] && v[0] === w[1])) return;
    if (v.length < 5) return;
    var d = apart(w, v, most);
    if (d <= most && d < far){ far = d; best = v; }
  });
  return best && far < Math.max(2, w.length / 3) ? best : w;
}
var ONES = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
var TENS = { twenty: 20, thirty: 30, forty: 40, fourty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
var ORDS = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10, eleventh: 11, twelfth: 12, thirteenth: 13, fourteenth: 14, fifteenth: 15, sixteenth: 16, seventeenth: 17, eighteenth: 18, nineteenth: 19, twentieth: 20, thirtieth: 30 };
function nth(n){ return n + (n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th"); }
// Korean: 한 두 세 count things, 일 이 삼 number them. "세 장" is three chapters, "삼 장" is chapter 3.
var KCOUNT = { "한": 1, "하나": 1, "두": 2, "둘": 2, "세": 3, "서": 3, "석": 3, "셋": 3, "네": 4, "넉": 4, "넷": 4, "다섯": 5, "여섯": 6, "일곱": 7, "여덟": 8, "여덜": 8, "아홉": 9, "열": 10, "열한": 11, "열두": 12, "열세": 13, "열네": 14, "열다섯": 15, "스무": 20, "서른": 30, "마흔": 40, "쉰": 50 };
var KD = { "영": 0, "공": 0, "일": 1, "이": 2, "삼": 3, "사": 4, "오": 5, "육": 6, "륙": 6, "칠": 7, "팔": 8, "구": 9 }, KP = { "십": 10, "백": 100, "천": 1000 };
function sino(s){
  var sum = 0, d = -1;
  for (var i = 0; i < s.length; i++){
    if (KP[s[i]]){ sum += (d < 0 ? 1 : d) * KP[s[i]]; d = -1; }
    else if (d >= 0) return -1;                    // two digits side by side: not a number people say
    else d = KD[s[i]];
  }
  return sum + (d < 0 ? 0 : d);
}
// Korean slips: a key word with one stroke off (게시록, 부할절, 모이고사)
var KEYS = ["요한계시록", "계시록", "부활절", "오순절", "종려주일", "크리스마스", "모의고사", "모의시험", "개역한글", "추수감사절", "어린이날", "어버이날", "성금요일", "빌라델비아", "라오디게아", "두아디라", "에베소", "서머나", "버가모", "일주일", "일요일", "월요일", "화요일", "수요일", "목요일", "금요일", "토요일"];
function jamo(s){
  var out = "";
  for (var i = 0; i < s.length; i++){
    var c = s.charCodeAt(i) - 0xAC00;
    if (c < 0 || c > 11171){ out += s[i]; continue; }
    out += String.fromCharCode(0x1100 + Math.floor(c / 588), 0x1161 + Math.floor(c % 588 / 28)) + (c % 28 ? String.fromCharCode(0x11A7 + c % 28) : "");
  }
  return out;
}
var KJ = KEYS.map(jamo);
function mendKo(run){
  for (var k = 0; k < KEYS.length; k++) if (run.indexOf(KEYS[k]) >= 0) return null;
  for (k = 0; k < KEYS.length; k++){
    var n = KEYS[k].length, most = n >= 5 ? 2 : 1;
    for (var i = 0; i + n <= run.length; i++){
      var w = run.slice(i, i + n);
      if (/모으고|개시|다시|며칠|몇일/.test(w)) continue;
      if (apart(jamo(w), KJ[k], most) <= most) return { at: i, n: n, w: KEYS[k] };
    }
  }
  return null;
}

// ── The text with its signs ──
function Text(raw){ this.s = ""; this.a = []; this.b = []; for (var i = 0; i < raw.length; i++){ this.s += raw[i]; this.a.push(i); this.b.push(i + 1); } }
// fn(match, before, after) → the text to stand there instead, or null to leave it
Text.prototype.sub = function(re, fn){
  var g = new RegExp(re.source, re.flags.indexOf("g") < 0 ? re.flags + "g" : re.flags), m, at = 0, s = "", a = [], b = [], src = this.s;
  while ((m = g.exec(src))){
    if (!m[0].length){ g.lastIndex++; continue; }
    var end = m.index + m[0].length, r = typeof fn === "string" ? fn : fn(m, src.slice(0, m.index), src.slice(end));
    if (r === null || r === undefined){ g.lastIndex = m.index + 1; continue; }
    s += src.slice(at, m.index); a = a.concat(this.a.slice(at, m.index)); b = b.concat(this.b.slice(at, m.index));
    for (var i = 0; i < r.length; i++){ s += r[i]; a.push(this.a[m.index]); b.push(this.b[end - 1]); }
    at = end; g.lastIndex = end;
  }
  this.s = s + src.slice(at); this.a = a.concat(this.a.slice(at)); this.b = b.concat(this.b.slice(at));
};
function rx(s){ return new RegExp(s, "g"); }

function read(raw, ctx){
  raw = String(raw || "").slice(0, 600);
  try { raw = raw.normalize("NFC"); } catch(e){}
  var t = new Text(raw), ko = /[가-힣]/.test(raw), today = ctx.today, counts = ctx.counts, LAST = counts.length;
  var vals = {}; KIND.split("").forEach(function(k){ vals[k] = []; });
  function sign(k, v){ vals[k].push(v); return String.fromCharCode(0xE000 + KIND.indexOf(k) * 256 + vals[k].length - 1); }
  function val(ch){ var c = ch.charCodeAt(0) - 0xE000; return vals[KIND[c >> 8]][c & 255]; }
  function all(k){ var out = []; for (var i = 0; i < t.s.length; i++){ var c = t.s.charCodeAt(i) - 0xE000; if (c >= 0 && c < KIND.length * 256 && KIND[c >> 8] === k) out.push({ at: i, v: val(t.s[i]), l: t.s.slice(0, i), r: t.s.slice(i + 1), ch: t.s[i] }); } return out; }
  function said(i, j){ return raw.slice(t.a[i], t.b[j === undefined ? i : j]).trim(); }

  // ── Dates by the person's own calendar ──
  function dayOf(y, m, d){ return ctx.day(new Date(y, m - 1, d, 12).getTime()); }
  function real(y, m, d){ var x = new Date(y, m - 1, d, 12); return m >= 1 && m <= 12 && d >= 1 && x.getMonth() === m - 1; }
  var now = ctx.date(today), Y = now.getFullYear(), MO = now.getMonth() + 1, wdNow = ctx.weekday(today);
  function lastOf(y, m){ return new Date(y, m, 0, 12).getDate(); }
  function pt(a, more){ var v = { a: a, b: a }; for (var k in more || {}) v[k] = more[k]; return v; }
  function bad(k, p){ return { bad: k, p: p || {} }; }
  // the next 31 March; with a year, that one
  function md(m, d, y){
    if (y && y < 100) y += 2000;
    if (y) return real(y, m, d) ? pt(dayOf(y, m, d)) : bad("noDay");
    for (var i = 0; i < 5; i++) if (real(Y + i, m, d) && dayOf(Y + i, m, d) >= today) return pt(dayOf(Y + i, m, d));
    return bad("noDay");
  }
  function month(m, y){ y = y || (m < MO ? Y + 1 : Y); return { a: dayOf(y, m, 1), b: dayOf(y, m, lastOf(y, m)), span: "month", y: y, m: m }; }
  function ahead(w){ return today + ((w - wdNow + 7) % 7 || 7); }                   // the coming Sunday
  function monday(n){ return today - (wdNow + 6) % 7 + 7 * n; }                     // of this week, or n weeks on
  function inWeek(w, n){ return monday(n) + (w + 6) % 7; }
  function addMonths(n, from){
    var x = ctx.date(from === undefined ? today : from), y = x.getFullYear(), m = x.getMonth() + 1 + n;
    y += Math.floor((m - 1) / 12); m = (m - 1) % 12 + 1; if (m < 1) m += 12;
    return dayOf(y, m, Math.min(x.getDate(), lastOf(y, m)));
  }
  function plus(from, u, sgn){ return u.unit === "m" ? addMonths(sgn * u.n, from) : from + sgn * u.n * (u.unit === "w" ? 7 : 1); }
  function easter(y){ var a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114; return dayOf(y, Math.floor(n / 31), n % 31 + 1); }
  function nthDow(y, m, n, w){ var f = dayOf(y, m, 1), x = f + (w - ctx.weekday(f) + 7) % 7 + 7 * (n - 1); if (n > 0) return x; var l = dayOf(y, m, lastOf(y, m)); return l - (ctx.weekday(l) - w + 7) % 7; }
  function yearly(fn, y){ if (y) return pt(fn(y)); var x = fn(Y); if (x === null) return bad("when"); return pt(x >= today ? x : fn(Y + 1)); }
  // a day of the lunar calendar (설날, 추석), from the browser's own calendar
  function lunar(m, d, from, to){ return function(y){
    try { var f = new Intl.DateTimeFormat("en-u-ca-dangi", { month: "numeric", day: "numeric", timeZone: "UTC" });
      for (var x = Date.UTC(y, from[0] - 1, from[1], 12), z = Date.UTC(y, to[0] - 1, to[1], 12); x <= z; x += 864e5){ var p = f.formatToParts(new Date(x)), g = function(k){ return (p.filter(function(q){ return q.type === k; })[0] || {}).value; }; if (g("month") === String(m) && g("day") === String(d)){ var o = new Date(x); return dayOf(y, o.getUTCMonth() + 1, o.getUTCDate()); } }
    } catch(e){} return null; }; }
  var SEOL = lunar(1, 1, [1, 20], [2, 22]), CHU = lunar(8, 15, [9, 5], [10, 10]);

  // ── 1. The same marks for all, slips mended, numbers as figures ──
  t.sub(/[A-Z]/, function(m){ return m[0].toLowerCase(); });
  t.sub(/[’‘´`]/, "'"); t.sub(/[“”„"]/, " "); t.sub(/[–—−‒―〜～∼~]/, "-"); t.sub(/[０-９]/, function(m){ return String.fromCharCode(m[0].charCodeAt(0) - 0xFEE0); });
  t.sub(/：/, ":"); t.sub(/[．。]/, "."); t.sub(/[，、]/, ","); t.sub(/[·・•]/, ","); t.sub(/[\n\r]+/, ". "); t.sub(/[\t\u00a0]/, " "); t.sub(/…|\.{2,}/, " ; "); t.sub(/\|/, ";");
  t.sub(/[\ud800-\udfff\u2500-\u2bff\ufe0f\ue000-\uf8ff]/, " ");
  t.sub(/(\d)o(?=\d|\s*(?:min|m\b))/, function(m){ return m[1] + "0"; });
  t.sub(/([a-z])(\d)/, function(m, l){ return /(?:^|[^a-z])[bvd]$/.test(l + m[1]) ? null : m[1] + " " + m[2]; });
  t.sub(/(\d)([a-z]+)/, function(m){ return /^(?:st|nd|rd|th|h|hr|hrs|m|min|mins|x|am|pm|mn|k|s)$/.test(m[2]) ? null : m[1] + " " + mend(m[2]); });
  t.sub(/\b[a-z][a-z0-9]*/, function(m){ var w = mend(m[0]); return w === m[0] ? null : w; });
  t.sub(/\bhole (?=of|book|thing|lot)/, "whole "); t.sub(/\ban our\b/, "an hour"); t.sub(/\bun hour/, "an hour"); t.sub(/\ban(?= \d)/, "and"); t.sub(/\btoo(?= (?:weeks|months|days|hours))/, "2"); t.sub(/(\d) too(?= \d)/, function(m){ return m[1] + " to"; }); t.sub(/\b666\b/, " "); t.sub(/\b(?:half )?a 12\b/, function(m){ return /^h/.test(m[0]) ? "6" : "12"; }); t.sub(/(\d);(?=\d)/, function(m){ return m[1] + ":"; }); t.sub(/mins? ?a ?day\b/, "min a day"); t.sub(/\btoo(?= (?:sun|mon|tue|wed|thu|fri|sat))/, "to"); t.sub(/\b(?:half|quarter) (?:of )?an our\b/, "half an hour");
  t.sub(/\b(rev[a-z]*|chapters?|ch)(\.? )([ivx]+)(?:( ?(?:-|to|and|,|through) ?)([ivx]+))?\b/, function(m){ var a = roman(m[3]), b = m[5] ? roman(m[5]) : 0; return !a || (m[5] && !b) || (m[3] === "i" && !m[5]) ? null : m[1] + m[2] + a + (b ? m[4] + b : ""); });
  function roman(s){ var v = { i: 1, v: 5, x: 10 }, n = 0; for (var i = 0; i < s.length; i++) n += v[s[i]] < (v[s[i + 1]] || 0) ? -v[s[i]] : v[s[i]]; return n <= LAST && ["", "i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x", "xi", "xii", "xiii", "xiv", "xv", "xvi", "xvii", "xviii", "xix", "xx", "xxi", "xxii"][n] === s ? n : 0; }
  // tens and ones, hundreds, "twenty eighth"
  t.sub(/\b([a-z]+)[ -](one|two|three|four|five|six|seven|eight|nine|first|second|third|fourth|fifth|sixth|seventh|eighth|ninth)\b/, function(m){ return TENS[m[1]] ? m[2] in ONES ? String(TENS[m[1]] + ONES[m[2]]) : nth(TENS[m[1]] + ORDS[m[2]]) : null; });
  t.sub(/\b[a-z]+\b/, function(m, l, r){ var w = m[0]; if (w === "second" && /^s?\b.{0,3}(?:thought|half)/.test(r)) return null; if (own(ONES, w)) return String(ONES[w]); if (own(TENS, w)) return String(TENS[w]); if (own(ORDS, w)) return nth(ORDS[w]); return null; });
  t.sub(/\b(\d|a) hundred(?: and)?(?: (\d{1,2})\b)?/, function(m){ return String((+m[1] || 1) * 100 + (+m[2] || 0)); });
  t.sub(/\b(\d) thousand(?: and)?(?: (\d{1,3})\b)?/, function(m){ return String(+m[1] * 1000 + (+m[2] || 0)); });
  t.sub(/\b(?:the )?(\d{1,2})(?:st|nd|rd|th) (chapter)s?\b/, function(m){ return "chapter " + m[1]; });
  t.sub(/\bchapter the (\d{1,2})(?:st|nd|rd|th)/, function(m){ return "chapter " + m[1]; });

  if (ko){
    t.sub(/계시록|요한계시록/, null_);
    t.sub(/않(?= ?[되돼됩해할하합])/, "안"); t.sub(/(\d) ?[뷴븐뿐]/, function(m){ return m[1] + "분"; }); t.sub(/(\d) ?윌/, function(m){ return m[1] + "월"; }); t.sub(/교[헤해훼]/, "교회"); t.sub(/전[채쳬]/, "전체"); t.sub(/요환/, "요한"); t.sub(/필라델피아/, "빌라델비아"); t.sub(/(\d+|[일이삼사오육칠팔구십]+)( ?장) ?끝까지/, function(m){ return m[1] + m[2] + "까지"; });
    t.sub(/이스터/, "부활절"); t.sub(/레[벌빌]레이션/, "계시록"); t.sub(/챕터/, "chapter"); t.sub(/반 ?년/, "6개월"); t.sub(/스물(한|두|둘|세|셋|네|넷|다섯|여섯|일곱|여덟|아홉)? ?(?=장|분|절|일)/, function(m, l, r){ return String(20 + (m[1] ? KCOUNT[m[1]] : 0)) + (/^[장절]/.test(r) ? "개" : ""); });
    t.sub(/계시[룩룍록]/, "계시록"); t.sub(/(장|절|일|날) ?붜/, function(m){ return m[1] + "부터"; }); t.sub(/업[서써]요|업슴|없어여/, "없어요");
    t.sub(/욜/, function(m, l){ return /[월화수목금토일]$/.test(l) ? "요일" : null; });
    t.sub(/깢/, "까지"); t.sub(/(장|절|일|월|말|날|주) ?가지/, function(m){ return m[1] + "까지"; }); t.sub(/(장|절|일) ?부텨/, function(m){ return m[1] + "부터"; }); t.sub(/([\d일이삼사오육칠팔구십] ?)쟝/, function(m){ return m[1] + "장"; }); t.sub(/동안만?여/, "동안"); t.sub(/([십오\d]) ?뿐(?=만|씩|이|요| |$)/, function(m){ return m[1] + "분"; }); t.sub(/담(?= ?[주달])/, "다음");
    t.sub(/[가-힣]{3,}/, function(m){ var x = m[0].length < 40 && mendKo(m[0]); return x ? m[0].slice(0, x.at) + x.w + m[0].slice(x.at + x.n) : null; });
    t.sub(/요한 ?계 ?시 ?록|요 ?계(?= ?[\d전일이삼사오육칠팔구십])|계 ?시 ?록/, function(m, l, r){ return /^ /.test(r) ? "rev" : "rev "; });
    t.sub(/계(?= ?\d| ?전체)/, function(m, l){ return /[가-힣]$/.test(l) ? null : "rev "; });
    t.sub(/스무 ?장|유월|시월/, function(m, l){ return m[0] === "유월" ? "6월" : m[0] === "시월" && !/[가-힣]$/.test(l) ? "10월" : null; });
  }
  function null_(){ return null; }
  function own(o, k){ return Object.prototype.hasOwnProperty.call(o, k); }

  // feasts and named days, before their syllables could pass for numbers
  function feast(re, fn){ t.sub(re, function(m, l, r){
    var y = 0, q = /^,? ?(20\d\d)(?!\d)/.exec(r); if (q) y = +q[1]; if (/내년 ?$|next year'?s? $/.test(l)) y = Y + 1;
    var v = yearly(fn, y); v.feast = 1; return v.bad ? sign("X", { f: "end", k: "when" }) : sign("D", v); }); }
  function fixed(m, d){ return function(y){ return dayOf(y, m, d); }; }
  function fromEaster(n){ return function(y){ return easter(y) + n; }; }
  t.sub(/when(?: is|'s) (?:easter|christmas|pentecost)[^.?!]*\??|(?:부활절|크리스마스|추석|설날)이? ?언제[^.?!]*/, " ");
  feast(/new year'?s? eve|송구영신(?: ?예배)?|섣달그믐/, fixed(12, 31)); feast(/easter monday|부활절 ?(?:다음 ?날|월요일)/, fromEaster(1)); feast(/good fri(?:day)?\b|성 ?금요일/, fromEaster(-2)); feast(/palm sun(?:day)?\b|종려 ?주일/, fromEaster(-7));
  feast(/maundy thursday|holy thursday|세족 ?목요일/, fromEaster(-3)); feast(/holy saturday/, fromEaster(-1)); feast(/ash wednesday|재의 ?수요일/, fromEaster(-46)); feast(/pentecost(?: sunday)?\b|오순절|성령 ?강림(?:절|주일)/, fromEaster(49)); feast(/ascension(?: day)?\b|승천(?:일|절)/, fromEaster(39));
  feast(/easter(?: sun(?:day)?)?\b|부활(?:절|주일| 주일)/, fromEaster(0));
  feast(/christmas eve|크리스마스 ?이브|성탄(?:절)? ?(?:전야|이브)/, fixed(12, 24)); feast(/christmas(?: day)?\b|크리스마스|성탄절?|성탄주일/, fixed(12, 25)); feast(/boxing day/, fixed(12, 26));
  feast(/(?:lunar|korean|chinese) new year(?:'?s day)?|seollal|설날|구정|설(?= ?(?:까지|전|연휴))/, SEOL); feast(/chuseok|추석|한가위/, CHU);
  feast(/new year'?s?(?: day)?(?! resolution)|신정|새해(?= ?(?:까지|전|첫))/, fixed(1, 1)); feast(/valentine'?s?(?:'? ?day)?|발렌타인(?: ?데이)?/, fixed(2, 14)); feast(/anzac day/, fixed(4, 25)); feast(/australia day/, fixed(1, 26)); feast(/halloween/, fixed(10, 31));
  feast(/thanksgiving(?: day)?/, function(y){ return nthDow(y, 11, 4, 4); }); feast(/추수 ?감사(?:절|주일)/, function(y){ return nthDow(y, 11, 3, 0); }); feast(/mother'?s'? day/, function(y){ return nthDow(y, 5, 2, 0); });
  feast(/삼일절|3\.1절/, fixed(3, 1)); feast(/어린이 ?날/, fixed(5, 5)); feast(/어버이 ?날/, fixed(5, 8)); feast(/스승의 ?날/, fixed(5, 15)); feast(/현충일/, fixed(6, 6)); feast(/광복절/, fixed(8, 15)); feast(/개천절/, fixed(10, 3)); feast(/한글날/, fixed(10, 9));
  t.sub(/(?:올해|금년|이번 해|올) ?(?:연말|말|안|중|까지|내)(?:에|으로|까지)?|연말|(?:the )?end of (?:the|this) year|year'?s? end|이번 ?해 ?안/, function(m){ return sign("D", pt(dayOf(Y, 12, 31), { hard: 1 })); });
  t.sub(/(?:올해 ?)?상반기(?: ?(?:말|안))?/, function(){ return sign("D", md(6, 30)); });

  if (ko){
    t.sub(/(열다섯|열한|열두|열세|열네|다섯|여섯|일곱|여덟|여덜|아홉|스무|서른|마흔|쉰|한|두|세|서|석|네|넉|열)( ?)(시간|개월|구절|주일|주|달|장|절|번|분|날|개|회)/, function(m, l){ if (/[가-힣]$/.test(l) && !/(?:하루|매일|에|만|을|를|은|는|씩|주말|평일|동안|한|일곱)$/.test(l)) return null; var n = KCOUNT[m[1]]; if (m[3] === "번" && !/(?:주일에|주에|주|주일|에) ?(?:딱 |약 |한 )?$/.test(l)) return null; return n + (m[3] === "장" || m[3] === "절" || m[3] === "구절" ? "개" : "") + (m[3] === "구절" ? "절" : m[3]); });
    t.sub(/보름|열흘|아흐레|여드레|이레|엿새|닷새|나흘|사흘|이틀/, function(m, l, r){ if (m[0] === "이레" && !/^ ?(?:안|동안|전|후|뒤)/.test(r)) return null; return { "보름": 15, "열흘": 10, "아흐레": 9, "여드레": 8, "이레": 7, "엿새": 6, "닷새": 5, "나흘": 4, "사흘": 3, "이틀": 2 }[m[0]] + "일간"; });
    t.sub(/([영공일이삼사오육륙칠팔구십백천]+)( ?)(장|절|월|일|분|주|개월|시간|년|회|편|번)/, function(m, l, r){
      var n = sino(m[1]); if (n < 0) return null;
      if (/\d$/.test(l) || /[가-힣]$/.test(l) && !/(?:하루|매일|에|씩|까지|부터|에서|월|장|절|일|시간|하고|이랑|주말|평일|는|은|을|를|만|로)$/.test(l)) return null;
      if (m[1] === "구" && m[3] === "절" && !m[2]) return null;                     // 구절
      if (m[3] === "일" && /^(?:요일|주)/.test(m[1] + m[3])) return null;
      if (m[3] === "일" && /^요/.test(r)) return null;
      if (m[3] === "일" && n > 366) return null;
      if (m[3] === "일" && n <= 31 && !/월 ?$|기간[은이]? ?$/.test(l) && !/^ ?(?:안|동안|까지|간|전|후|뒤|내|이내|만|부터|마감|에|날|씩)/.test(r)) return null;
      if (m[3] === "주" && m[1] === "이" && !m[2] && !/^ ?(?:안|동안|뒤|후|내|만|간|전)/.test(r)) return null;
      if (m[3] === "주" && m[1] === "이" && m[2] && /^ ?(?:[월화수목금토일]요일|까지)/.test(r)) return null;   // 이 주 토요일
      if (m[3] === "번" || m[3] === "회") return /주/.test(l.slice(-6)) ? n + m[3] : null;
      if (m[3] === "년" && n < 1900) return null;
      return n + m[3];
    });
    t.sub(/(?:이천십일|천구백팔십사)/, function(m){ return m[0] === "이천십일" ? "2011" : "1984"; });
    t.sub(/첫(?:번?째|째| 번째)?(?= ?장)/, "1"); t.sub(/(둘|두 ?번|셋|세 ?번|넷|네 ?번) ?째(?= ?장)/, function(m){ return { "둘": "2", "두": "2", "셋": "3", "세": "3", "넷": "4", "네": "4" }[m[1][0]]; });
  }

  // ── 2. The version ──
  t.sub(/(?:엔 ?아이 ?브이|엔아이비|niv|new international(?: version)?)/, "niv");
  t.sub(/(?:korean (?:church|friends?|class|school|new|food|service|family|speaker|speaking|man|woman|group|grandm\w+|grandp\w+)|(?:my|speak|know|read|good|bad) korean|한국어[가는도를])/, " ");
  t.sub(/(?:\b(?:19 ?)?84\b[^.;\ue000-\ue9ff]{0,18}?\bniv\b|\bniv\b[^.;\d\ue000-\ue9ff]{0,14}(?:19 ?)?84(?!\d)(?: ?(?:년(?:도)?)? ?판)?|(?:19 ?84|1984) ?(?:년)? ?(?:판|version|edition))/, function(){ return sign("V", "niv1984"); });
  t.sub(/(?:\b20 ?11\b(?! ?(?:장|chapter|[:.\/]\d))[^.;\d\ue000-\ue9ff]{0,18}?\bniv\b|\bniv\b[^.;\d\ue000-\ue9ff]{0,14}(?:20 ?)?11(?![\d:]| ?장)(?: ?(?:년(?:도)?)? ?판)?|2011 ?(?:년)? ?(?:판|version|edition))/, function(){ return sign("V", "niv2011"); });
  t.sub(/개역 ?한글(?:판| ?성경| ?버전)?|개한\b|\bhangul(?: (?:bible|version))?|한글 ?성경|(?:in |the )?korean(?: (?:bible|version|translation|text))?\b|한국[어말] ?(?:로|성경|버전)|한글(?!날)(?:로)?|우리말로/, function(){ return sign("V", "korean"); });
  t.sub(/\b(?:n?kjv|esv|nasb?|nlt|nrsv|rsv|csb|cev|net bible|asv|amp|gnt|msg|king james|new living|the message (?:bible|version)|amplified|good news|(?:english|new american|christian|revised|american) standard|new revised|new international reader'?s|living bible|passion)\b(?: (?:bible|version|translation))*|\b(?:in |the )?(?:spanish|french|german|chinese|mandarin|cantonese|japanese|vietnamese|tagalog|filipino|indonesian|hindi|arabic|italian|portuguese|greek|latin|russian|thai|dutch)\b(?: (?:bible|version|translation))?|킹 ?제임스|흠정역|메시지 ?성경|가톨릭 ?성경|(?:중국어|일본어|스페인어|독일어|프랑스어|베트남어)(?:로|성경| 성경)|개역 ?개정(?:판)?|쉬운 ?성경|새 ?번역|표준 ?새번역|공동 ?번역|현대인의? ?성경|우리말 ?성경|바른 ?성경/, function(m){ return sign("X", { f: "tr", k: "other", hard: 1 }); });
  t.sub(/\bniv\b/, function(){ return sign("X", { f: "tr", k: "two", o: ["niv2011", "niv1984"] }); });
  t.sub(/\bin english\b|영어(?:로|성경| 성경)/, function(){ return ctx.tr === "korean" ? sign("X", { f: "tr", k: "two", o: ["niv2011", "niv1984"] }) : " "; });

  // ── 3. Mock tests ──
  t.sub(/(?:\b(?:full |some |any |the |my |a )?(?:mocks?|(?:practi[cs]e|trial|sample|dummy)(?= (?:test|exam|quiz)))(?:[ -](?:tests?|exams?|testing|papers?|quizz?(?:es)?))?\b|모의 ?(?:고사|시험|테스트|평가)|모의고사)/, function(){ return sign("M", 1); });

  // "모의시험 D-5부터", D-20
  t.sub(rx("(" + M + "[은는]? ?)d ?- ?(\\d{1,3})\\b"), function(m){ return m[1] + sign("U", { n: +m[2], unit: "d" }) + " 전"; });
  t.sub(/\bd ?- ?(\d{1,3})\b|디데이 ?(\d{1,3})일/, function(m){ return sign("D", pt(today + +(m[1] || m[2]))); });

  // ── 4. How long a day ──
  t.sub(/(\d+ ?(?:분|시간))(?:이나|이|을|를|은|정도|동안|쯤)? ?(?:늦|지각|기다|걸려|걸리|걸렸)|\b\d+ (?:minutes?|mins?|hours?) (?:late|ago|away)\b/, " ");
  function time(n, more){ var v = { min: Math.round(n) }; for (var k in more || {}) v[k] = more[k]; return sign("T", v); }
  var HR = "(?:hours?|hrs?|h|시간)", MI = "(?:minutes?|mins?|min|m|mn|분)(?![a-z])", TO = "(?: ?- ?| ?to ?| ?or ?| ?에서 ?|이?나 | ?부터 ?)";
  // 밤 10시부터 10시 반까지, "from 7 to 7:30 pm"
  t.sub(/(?:from |between )?\b(\d{1,2})(?::(\d\d))? ?(?:am|pm)? ?(?:to|-|until|till|and) ?(\d{1,2})(?::(\d\d))? ?(?:am|pm)\b|(\d{1,2})시 ?(?:(반)|(\d{1,2})분)? ?(?:부터|에서|-) ?(?:[가-힣]{2} )?(\d{1,2})시 ?(?:(반)|(\d{1,2})분)?(?:까지)?/, function(m){ var a = (+(m[1] || m[5])) * 60 + (m[6] ? 30 : +(m[2] || m[7] || 0)), b = (+(m[3] || m[8])) * 60 + (m[9] ? 30 : +(m[4] || m[10] || 0)); if (b <= a) b += 720; return b - a >= LEAST && b - a <= MOST ? time(b - a) : null; });
  t.sub(/(?:at |around |about )?\b\d{1,2}(?::\d\d)? ?(?:am|pm|a\.m\.|p\.m\.|o'?clock)|\bat \d{1,2}:\d\d\b|(?:아침|저녁|오전|오후|새벽|밤|낮)? ?\d{1,2}시(?!간)(?: ?\d{1,2}분| ?반)?(?: ?(?:이후|이전|전|부터|까지|쯤))?(?:에)?/, " ");   // the time of the day
  t.sub(/여섯 ?시|일곱 ?시|여덟 ?시|아홉 ?시|열 ?시|다섯 ?시(?!간)/, " ");
  t.sub(rx("(\\d+(?:\\.\\d+)?) ?" + "(?:" + HR + "|" + MI + ")?" + TO + "(\\d+(?:\\.\\d+)?) ?(" + HR + "|" + MI + ")(?! ?(?:chapter|verse))"), function(m, l){
    if (/(?:chapters?|rev|verses?|[:\d\/.-]) ?$/.test(l)) return null;
    var f = /^(?:h|시간)/.test(m[3]) ? 60 : 1, a = +m[1], b = +m[2], g = /^\d+(?:\.\d+)? ?(?:h|시간)/.test(m[0]) ? 60 : f; a *= g; b *= f;
    return a < b ? sign("X", { f: "min", k: "two", o: [a, b], hard: 1 }) : null; });
  t.sub(/\b(?:3 )?quarters? of an hour\b/, function(m){ return time(/^3/.test(m[0]) ? 45 : 15); });
  t.sub(/\b(?:a |1 )?half (?:of )?(?:an |a )?(?:hours?|hrs?)\b|반 ?시간|반시간/, function(){ return time(30); });
  t.sub(/\ba (?:full|whole|good|solid) hour\b/, "an hour");
  t.sub(/\b(an|a|\d+) (?:hours? and (?:a|1) quarter|and (?:a|1) quarter hours?)\b|\b(an|a|\d+) hours? and (?:3 )quarters\b/, function(m){ return time((+(m[1] || m[2]) || 1) * 60 + (m[2] ? 45 : 15)); });
  t.sub(/\b(an|a|\d+)(?: and a half| 1\/2) ?hours?\b|\b(an|a|\d+) (?:hours?|hrs?) and a half\b/, function(m){ return time(((+(m[1] || m[2])) || 1) * 60 + 30); });
  t.sub(rx("(^|[^\\d.a-z])(an? |\\d+(?:\\.\\d+)? ?)" + HR + "(?![a-z])(?: ?(반)| ?(?:and )?(\\d{1,2}) ?" + MI + "| ?(30|15|45)(?![\\d:\\/]| ?(?:min|st|nd|rd|th|[장절월일])))?"), function(m){ return (m[1] || "") + time((m[2][0] === "a" ? 1 : +m[2]) * 60 + (m[3] ? 30 : +(m[4] || m[5] || 0))); });
  t.sub(rx("(\\d+) ?" + MI), function(m, l){ return /[.\d]$/.test(l) ? null : time(+m[1]); });
  t.sub(/(\d+) ?(?:seconds?|secs?|초)\b/, function(m){ return time(+m[1] / 60); });
  t.sub(rx("(" + T + ") ?(?:a|per|each|every|\\/|in a|in the) ?(?:week|wk)\\b|(" + T + ") ?weekly\\b|(?:일주일에|1주일에|1주에|주에|한 ?주에|매주) ?(?:총 |약 |한 )?(" + T + ")"), function(m, l, r){ return sign("X", { f: "min", k: "week", hard: 1 }); });
  t.sub(rx("(" + T + ") ?중에?서?(?= )"), " ");                                              // 60분 중에 25분만
  t.sub(rx("(" + T + ")((?: ?a day)?[^.!?;\\ue000-\\ue9ff]{0,14}(?:sorry|i mean(?:t)?|make (?:it|that)|rather|no)[ ,]+(?:i meant? |make it )?)(\\d{1,3})(?=,|\\.|$| (?:a|per|for|on|with)\\b)"), function(m){ return m[1] + m[2] + time(+m[3]); });
  t.sub(rx("(" + T + ") (?:in|on|for) (?:1|a|each|every|a single)(?: single)? day\\b(?! (?:of|except|but))"), function(m){ return m[1]; });
  // "15 minutes in the morning and another 15 at night"
  t.sub(rx("(" + T + ")((?: (?:in|at|before|after|on|over)(?: the| my)? \\w+| each \\w+)?,? (?:and|plus|then|\\+) )(?:another |a further )?(" + T + "|\\d{1,3}(?= (?:at|in the|before|after|more|on the)\\b))(?: more)?"), function(m){
    var a = val(m[1]).min, two = /[\ue300-\ue3ff]/.test(m[3]), b = two ? val(m[3]).min : +m[3], sum = /another|further|more|plus|\+/.test(m[0]); return sum ? time(a + b) : two && !/morning|lunch|breakfast/.test(m[2]) ? null : sign("X", { f: "min", k: "two", o: [a, a + b], hard: 1 }); });
  t.sub(rx("(?:아침|점심|낮|오전)[가-힣 ]{0,6}(" + T + ")[^" + "\\ue300-\\ue3ff.!?]{0,12}(?:저녁|밤|오후|자기 ?전)[가-힣 ]{0,6}(" + T + ")(?:씩)?(?:[^\\ue300-\\ue3ff.!?]{0,8}(?:합|총|모두|전부)[^\\ue300-\\ue3ff.!?]{0,8}(" + T + "))?"), function(m){ return m[3] || sign("X", { f: "min", k: "two", o: [val(m[1]).min, val(m[1]).min + val(m[2]).min], hard: 1 }); });
  // verses a day are minutes, by the plan's own rule; chapters a day or a week a plan can't hold
  t.sub(/(?:\b(\d+|a|an) (?:new )?(?:verses?|vv?)(?: each| a| per| every| \/|\/) ?(?:single )?(?:day|dya)\b|\b(\d+|a) verses? daily\b|(?:하루에?|매일|날마다|1일) ?(?:딱 |약 |한 |최소 )?(\d+)개?절(?:씩)?|(\d+)개?절씩 ?(?:하루|매일)?)/, function(m){ var n = m[1] || m[2] || m[3] || m[4]; n = +n || 1; var every = /매일|날마다/.test(m[0]) ? sign("W", { d: "0123456", every: 1 }) : ""; return every + (n > 48 ? sign("X", { f: "min", k: "most" }) : time(ctx.minutes(n), { verses: n })); });
  t.sub(/\b(?:\d+|a|half a) chapters?(?: each| a| per| every|\/) ?(?:day|week|month|sitting)\b|(?:하루에?|매일|일주일에|한 ?주에|1주일에|1주에|(?:한|1) ?(?:달|개월)에) ?(?:\d+개장(?:씩|만)?|\d+장씩)(?! ?\d)|\d+개?장씩/, function(){ return sign("S", { pace: 1 }); });

  // ── 5. The passage ──
  var BOOKS = "genesis|exodus|leviticus|numbers|deuteronomy|joshua|judges|ruth|samuel|kings|chronicles|ezra|nehemiah|esther|job|psalms?|proverbs|ecclesiastes|isaiah|jeremiah|lamentations|ezekiel|daniel|hosea|joel|amos|obadiah|jonah|micah|nahum|habakkuk|zephaniah|haggai|zechariah|malachi|matthew|mark|luke|john|acts|romans|corinthians|galatians|ephesians|philippians|colossians|thessalonians|timothy|titus|philemon|hebrews|james|peter|jude";
  var KBOOKS = "창세기|출애굽기|레위기|민수기|신명기|여호수아|사사기|룻기|사무엘[상하]|열왕기[상하]|역대[상하]|에스라|느헤미야|에스더|욥기|시편|잠언|전도서|아가서?|이사야|예레미야(?:애가)?|에스겔|다니엘|호세아|요엘|아모스|오바댜|요나|미가|나훔|하박국|스바냐|학개|스가랴|말라기|마태복음|마가복음|누가복음|요한복음|사도행전|로마서|고린도[전후]서|갈라디아서|에베소서|빌립보서|골로새서|데살로니가[전후]서|디모데[전후]서|디도서|빌레몬서|히브리서|야고보서|베드로[전후]서|요한[일이삼123]서|유다서";
  t.sub(rx("\\b(?:[123] )?(?:" + BOOKS + ")(?: chapters?)? \\d+(?:[:\\d]*)(?: ?(?:-|to|and|,) ?\\d+(?::\\d+)?)*|(?:" + KBOOKS + ")(?: ?\\d+(?::\\d+)? ?(?:-|,|부터|에서|장|절|편|까지|하고|\\d| )*(?:장|절|편))?"), function(m){ return sign("X", { f: "passage", k: "book", hard: 1 }); });
  // the letters: each opens with "To the angel of the church in", so where they begin and end is the text's own
  var CHURCH = [["ephesus", "에베소", 2, 1, 7], ["smyrna", "서머나", 2, 8, 11], ["pergamum|pergamos", "버가모", 2, 12, 17], ["thyatira", "두아디라", 2, 18, 29], ["sardis", "사데", 3, 1, 6], ["philadelphia", "빌라델비아", 3, 7, 13], ["laodicea", "라오디게아", 3, 14, 22]];
  function piece(c1, v1, c2, v2, more){ var o = { c1: c1, v1: v1, c2: c2, v2: v2 }; for (var k in more || {}) o[k] = more[k]; return sign("P", o); }
  t.sub(/(?:the )?(?:letters? to (?:the )?|all )?7 church(?:es)?\b(?: letters)?|letters to (?:the |all )?(?:the )?church(?:es)?\b(?! (?:in|of|at) [a-z])|(?:the )?7 letters(?: to the churches)?|7(?:개)? ?교회(?:에 ?보낸 ?편지|들)?|일곱 ?교회(?:에 ?보낸 ?편지)?/, function(){ return piece(2, 1, 3, 22); });
  CHURCH.forEach(function(c){ t.sub(rx("(?:(?:the )?(?:letters? )?(?:to |of )?(?:the )?church (?:in|of|at) |(?:the )?letters? to )?\\b(?:" + c[0] + ")\\b(?:'s letter| letter)?|" + c[1] + "(?: ?교회)?(?:에 ?보낸 ?편지| ?편지|의 ?편지)?"), function(){ return piece(c[2], c[3], c[2], c[4]); }); });
  t.sub(/(?:the )?7 (?:seals?|trumpets?|bowls?|plagues|stars|lampstands)|\b(?:seals|trumpets|bowls)\b|(?:the )?(?:beast|dragon|new jerusalem|2 witnesses|rider|four horsemen|4 horsemen)\b|(?:7|일곱) ?(?:인|나팔|대접|재앙)(?= |을|를|의|부|심|까|이|$)|새 ?예루살렘|두 ?증인|짐승|(?:인|나팔|대접) ?(?:심판|재앙)/, function(){ return sign("X", { f: "passage", k: "scene", weak: 1 }); });
  function whole(){ return piece(1, 1, LAST, counts[LAST - 1], { all: 1 }); }
  t.sub(/(?:the )?(?:whole|entire|full|complete) (?:of )?(?:the )?(?:book(?: of (?:the )?rev(?:elations?)?)?|thing|lot|rev(?:elation)?\b)|(?:every single|all(?: of)?(?: the)?) (?:(?:22 )?chapters\b(?! ?\d| of \d)|(?:book of )?revelation\b(?! ?(?:chapters? )?\d)|book)|all 22\b|every chapter|revelation (?:cover to cover|from (?:start|beginning) to (?:finish|end))|(?:from )?(?:start|beginning) to (?:finish|end)\b|(?:the )?book from (?:start|beginning) to end|\b22 chapters\b/, function(){ return whole(); });
  t.sub(/\b(finish|learn|memori[sz]e|know|do|study|read|complete)( the book of) rev(?:elations?)?\b(?! ?(?:chapters? ?|ch ?)?[\d:])/, function(m){ return m[1] + " " + whole(); });
  t.sub(/\b(?:some|parts?|a bit|bits) of (?:the (?:book of )?)?rev(?:elation)?\b(?! ?(?:chapters? ?|ch ?)?\d)/, function(){ return sign("X", { f: "passage", k: "which", weak: 1 }); });
  t.sub(/revelation(?= (?:in full|completely|entirely)\b)/, function(){ return whole(); });
  t.sub(/(?:rev ?)(?:나머지 ?|말씀 ?|책 ?|을 ?|를 ?|은 ?|는 ?)?(?:한 권|1권)?(?:을 ?|를 ?)?(?:전체|전부|통째로?|전장|다(?= (?:외|암))|모두|전권|풀)|rev ?(?:을 ?)?한 ?권|처음부터 끝까지|1장부터 (?:끝|마지막)(?: ?장)?까지|(?:22|스물두) ?개?장(?:을)? ?(?:전체|전부|다|모두)/, function(m, l){ return /장 ?$/.test(l) ? null : whole(); });
  t.sub(/(?:전체|전부)(?= ?(?:\(|\/|,|;|를|을|요|예|다|$))/, function(m, l){ return /[장절] ?$|\d ?$/.test(l) ? " " : whole(); });
  function firstN(n){ return n >= 1 && n <= LAST ? piece(1, 1, n, counts[n - 1]) : sign("X", { f: "passage", k: "beyond", hard: 1 }); }
  function lastN(n){ return n >= 1 && n <= LAST ? piece(LAST - n + 1, 1, LAST, counts[LAST - 1]) : sign("X", { f: "passage", k: "beyond", hard: 1 }); }
  t.sub(/(?:the )?(?:very )?(?:1st|opening|initial) (\d+) chapters|chapters? (?:the )?1st (\d+)\b/, function(m){ return firstN(+(m[1] || m[2])); });
  t.sub(/(?:the )?(?:very )?(?:last|final|closing) (?:(\d+) )?chapters?(?: of (?:the bible|the book|revelation|rev))?|(?:the )?end chapter/, function(m){ return lastN(+m[1] || 1); });
  t.sub(/(?:맨 ?)?(?:처음|첫|앞(?:의|에서)?) ?(\d+)(?:개)? ?장/, function(m){ return firstN(+m[1]); });
  t.sub(/(?:맨 ?)?(?:마지막|끝|뒤(?:의|에서)?) ?(?:(\d+)(?:개)? ?)?장/, function(m){ return lastN(+m[1] || 1); });
  t.sub(/\b(?:the )?(1st|last|final|opening) (\d+) verses (?:of|in|from) (?:rev[a-z]* |the )?(?:chapters? |ch\.? )?(\d{1,2})\b|(\d{1,2}) ?장(?:의)? ?(?:(처음|첫|앞)|마지막|끝|맨 ?끝|뒤) ?(\d+)(?:개)? ?절/, function(m){ var c = +(m[3] || m[4]), n = +(m[2] || m[6]), top = /1st|opening/.test(m[1] || "") || !!m[5], all = counts[c - 1]; return !all || n < 1 || n > all ? sign("X", { f: "passage", k: "verses", p: { c: c, n: all || 0 }, hard: 1 }) : top ? piece(c, 1, c, n) : piece(c, all - n + 1, c, all); });
  t.sub(/\b(\d{1,2})(?:'s| is) (?:the |my )?chapter\b(?! ?\d)/, function(m){ return "chapter " + m[1]; });
  t.sub(/\b144 ?,? ?000\b|십 ?사 ?만 ?사 ?천/, function(){ return sign("X", { f: "passage", k: "scene", weak: 1 }); });
  t.sub(/\b\d+ (?:years? old|yo\b)|\d+ ?(?:살|학년)/, " ");
  t.sub(/\b\d+ (?:chapters|verses?)\b(?! ?\d)/, function(m, l){ return /(?:chapters?|ch|rev(?:elation)?|[-:,]|to|and) ?$/.test(l) ? null : sign("X", { f: "passage", k: "which", weak: 1 }); });
  t.sub(/\b(?:begin|start)(?:ing)? (?:at|with|from) (\d{1,2})(?:,? and| then|,)? (?:stop|finish|end|go)\w*(?: (?:at|with|up to|to|on))?(?: the end of)? (\d{1,2})\b/, function(m){ return "chapter " + m[1] + " to " + m[2]; });
  refs();
  function refs(){
    var CH = "\\b(?:chapters?|chaps?|chs?)\\b\\.?", RV = "(?:the book of )?\\b(?:revelations?|revs?|rv)\\b\\.?", VS = "\\b(?:verses?|vrs|vs|vv|v)(?![a-z])\\.?", N = "\\d{1,3}(?!\\d)";
    // what a bare number may not be followed by: then it belongs to something else
    var NOT = "(?! ?(?:st|nd|rd|th)\\b)(?![\\d]|[\\/.]\\d)(?! ?(?:월|일|분|시|주|달|개|년|번|회|세|살|" + MON + "(?! ?\\d)|(?:days?|weeks?|wks?|months?|years?|times?|more|x|am|pm|minutes?|mins?|hours?|verses a|verses per|people|players)\\b))";
    var LINK = "(?:[ ,&+(:-]|(?:to|through|thru|till|until|up|right|all|way|go|going|on|and|then|also|plus|the|of|from|in|at|start|beginning|end|finish|only)\\b|부터|에서|시작해서?|하고|이랑|랑|와|과|및|그리고|그다음|까지|의|만){0,12}";
    var ONE = "(?:" + RV + "|" + CH + "|" + VS + "|" + N + " ?: ?" + N + "(?!\\d)|" + N + " ?[장절]|" + N + NOT + ")";
    t.sub(rx("(?:from |up to |(?:the )?(?:start|beginning) of )?" + ONE + "(?:" + LINK + ONE + ")*" + "(?:" + LINK + "(?:the end(?: of (?:the )?(?:book|bible|revelation)|(?! of))|the last chapter|끝까지|끝(?![가-힣]))(?!\\w))?"), function(m, l, r){
      var s = m[0];
      if (/\d ?[\/.] ?$/.test(l) && /^\d/.test(s) || /^\d{1,3}[ ,&-]+(?:rev|ch|rv)/.test(s)) return null;
      if (!/rev|chap|\bch|rv|verse|\bv|장|절|\d ?: ?\d/.test(s) || !/\d/.test(s)) return null;
      // links at the edges aren't part of it
      var tail = /[ ,&+(:]*(?:(?:-|and|to|the|of|from|then|also|plus|까지|에서|부터|start|end|in|on|at|go|going|only|만)?[ ,&+(:]*)*$/.exec(s)[0]; if (tail && !/(?:the end|끝)[^\d]*$/.test(s)) s = s.slice(0, s.length - tail.length);
      if (/^ ?(?:to|-|부터|from|through)? ?[ .…]*$/.test(m[0].slice(s.length) + r) && /-|to|부터|through/.test(m[0].slice(s.length) + r)) return sign("X", { f: "passage", k: "half", hard: 1 });   // "chapter 3 to"
      return parse(s, l, r) + (m[0].length > s.length ? m[0].slice(s.length) : "");
    });
  }
  // One run of references: "chapter 3 verse 14 to 22", "1:1-3:22", "2장 8절부터 11절", "21,22장"
  function parse(s, before, after){
    var tk = [], re = /(rev(?:elations?|s)?\.?|rv\.?|the book of)|(chapters|chaps|chs|chapter|chap|ch)\.?|(verses?|vrs|vs|vv|v)\.?|(\d+) ?: ?(\d+)|(\d+) ?(장)|(\d+) ?(절)|(\d+)|(the end of (?:the )?(?:book|bible|revelation)|the last chapter|끝까지|끝(?![가-힣])|the end(?! of))|((?:the )?(?:start|beginning) of)|(the end of|end of)|(-|\bto\b|through|thru|till|until|up to|부터|에서)|(,|and|&|\+|하고|이랑|랑|와|과|및|then|plus|그리고)|(\bof\b|\bin\b|의)/g, m;
    while ((m = re.exec(s))){
      if (m[1]) tk.push({ k: "R" }); else if (m[2]) tk.push({ k: "C", many: /s$/.test(m[2]) }); else if (m[3]) tk.push({ k: "V" });
      else if (m[4]) tk.push({ k: "cv", c: +m[4], v: +m[5] }); else if (m[6]) tk.push({ k: "c", n: +m[6] }); else if (m[8]) tk.push({ k: "v", n: +m[8] });
      else if (m[10]) tk.push({ k: "n", n: +m[10], at: m.index }); else if (m[11]) tk.push({ k: "END" }); else if (m[12]) tk.push({ k: "HEAD" }); else if (m[13]) tk.push({ k: "TAIL" });
      else if (m[14]) tk.push({ k: "-" }); else if (m[15]) tk.push({ k: "," }); else if (m[16]) tk.push({ k: "of" });
    }
    // a bare number is what the word before it says, or, in Korean, the mark after it
    var mode = "", many = false, prev = "", items = [], i, x, next;
    for (i = 0; i < tk.length; i++){
      x = tk[i];
      if (x.k === "R"){ mode = "c"; prev = "R"; continue; }
      if (x.k === "C"){ mode = "c"; many = x.many; prev = "C"; continue; }
      if (x.k === "V"){ mode = "v"; prev = "V"; continue; }
      if (x.k === "cv"){ items.push({ c: x.c, v: x.v }); mode = "v"; }
      else if (x.k === "c"){ items.push({ c: x.n, mark: 1 }); mode = "k"; }
      else if (x.k === "v"){ items.push({ v: x.n, mark: 1 }); mode = "k"; }
      else if (x.k === "n"){
        var kind = mode;
        if (!kind || kind === "k"){ kind = ""; for (var j = i + 1; j < tk.length; j++) if (tk[j].k === "c" || tk[j].k === "v"){ kind = tk[j].k; break; } if (!kind) kind = "c"; }
        // "revelation 3 20", "chapter 3 14 to 22": said without "verse"
        else if (kind === "c" && prev === "n" && !(many || (i > 1 && tk[i - 2].k === "," )) && items.length && items[items.length - 1].v === undefined && x.n <= (counts[items[items.length - 1].c - 1] || 0) && x.n !== items[items.length - 1].c + 1 && items.length === 1){ kind = "v"; mode = "v"; }
        items.push(kind === "c" ? { c: x.n } : { v: x.n, mark: prev === "V" ? 1 : 0 });
      }
      else if (x.k === "END") items.push({ c: LAST, v: counts[LAST - 1], end: 1 });
      else items.push({ link: x.k });
      prev = x.k;
    }
    // verses named before their chapter: "verses 1 to 8 of chapter 2"
    var vs = [], ch = 0;
    for (i = 0; i < items.length; i++){ if (items[i].c) { ch = items[i].c; break; } if (items[i].v !== undefined) vs.push(items[i]); }
    if (vs.length && ch && /\d[^\d]*(?:of|in|의)[^\d]*(?:chapter|ch|rev|rv)/.test(s)){ vs.forEach(function(y){ y.c = ch; }); items.splice(i, 1); }
    if (!items.some(function(y){ return y.c !== undefined; })) return sign("X", { f: "passage", k: "which", weak: 1 });
    // pieces: from … to …
    var out = [], cur = 0, open = null, head = null, wrong = null;
    items.forEach(function(y){
      if (y.link){ if (y.link === "-") open = "-"; else if (y.link === "HEAD" || y.link === "TAIL") head = y.link; else if (y.link === ",") open = ","; return; }
      var c = y.c !== undefined ? y.c : cur, v = y.v;
      if (!(c >= 1 && c <= LAST)){ wrong = wrong || { k: "beyond", c: c }; cur = c; return; }
      if (v !== undefined && !(v >= 1 && v <= counts[c - 1])){ wrong = wrong || { k: "verses", c: c, n: counts[c - 1] }; if (v < 1) return; }
      if (v === undefined && head) v = head === "HEAD" ? 1 : counts[c - 1];
      head = null;
      var last = out[out.length - 1];
      if (open === "-" && last && !last.shut){ last.c2 = c; last.v2 = v === undefined ? counts[c - 1] : v; last.shut = 1; if (last.c2 < last.c1 || (last.c2 === last.c1 && last.v2 < last.v1)){ var a = last.c1, b = last.v1; last.c1 = last.c2; last.v1 = v === undefined ? 1 : v; last.c2 = a; last.v2 = last.one ? b : counts[a - 1]; } }
      // "2장 8절": the verse belongs to the chapter just named
      else if (y.c === undefined && last && last.c1 === c && last.bare && !last.shut && open !== ","){ last.v1 = v; last.v2 = v; last.bare = 0; last.one = 1; }
      else if (y.c === undefined && last && last.shut && last.c2 === c && last.vend !== 1 && open !== "," && y.mark){ last.v2 = v; last.vend = 1; }
      else out.push({ c1: c, v1: v === undefined ? 1 : v, c2: c, v2: v === undefined ? counts[c - 1] : v, bare: v === undefined ? 1 : 0, one: v === undefined ? 0 : 1 });
      cur = c; open = null;
    });
    if (wrong) return sign("X", { f: "passage", k: wrong.k, p: { c: wrong.c, n: wrong.n || LAST }, hard: 1, o: wrong.k === "verses" && out.length === 1 && out[0].c1 <= LAST ? [{ c1: out[0].c1, v1: Math.min(out[0].v1, counts[out[0].c1 - 1]), c2: out[0].c2, v2: counts[out[0].c2 - 1] }] : undefined });
    if (/up to(?: and including)? $|^up to|(?:until|as far as) $/.test(before.slice(-22) + (/^up to/.test(s) ? "" : "")) || /^up to/.test(s)){ if (/everything|all|start|beginning/.test(before) || !/[\d\ue400-\ue4ff]/.test(before)){ out[0].c2 = out[out.length - 1].c2; out[0].v2 = out[out.length - 1].v2; out = [out[0]]; out[0].c1 = 1; out[0].v1 = 1; } }
    return out.map(function(p){ return piece(p.c1, p.v1, p.c2, p.v2); }).join(",");
  }
  t.sub(/\b(\d+|a few|some|a couple of) (?:chapters|verses)\b|\d+개 ?(?:장|절)/, function(m){ return sign("X", { f: "passage", k: "which", weak: 1 }); });

  // ── 6. Days of the week ──
  var SEP = "(?: ?(?:,|and|&|\\+|\\/|;|n) ?(?:and )?(?:on )?| )";
  function days(list){ return list.split("").sort().filter(function(d, i, a){ return a.indexOf(d) === i; }).join(""); }
  function span(a, b){ var s = "", i = a; for (;;){ s += i; if (i === b) break; i = (i + 1) % 7; } return days(s); }
  function dw(w){ return DAY[w.slice(0, 3)]; }
  var DS = DOW + "s?(?!\\w)";
  t.sub(/\b(?:sunday|lord's day)s?\b(?= (?:school|service|lunch|best|roast))/, " "); t.sub(/주일 ?학교/, " ");
  // dates that name a day of the week come first: "this Sunday", "Sunday week", 다음 주 일요일, 3월 셋째 주일
  t.sub(rx("(?:the )?(\\d)" + NTH + " (" + DOW + ") (?:in|of) (" + MON + ")(?:,? ?(20\\d\\d))?|(?:the )?last (" + DOW + ") (?:in|of) (" + MON + ")(?:,? ?(20\\d\\d))?"), function(m){ var mo = MONTHS.indexOf((m[3] || m[6]).slice(0, 3)) + 1, n = m[1] ? +m[1] : 0, w = dw(m[2] || m[5]), y = +(m[4] || m[7]) || 0; return sign("D", yearly(function(q){ return nthDow(q, mo, n, w); }, y)); });
  t.sub(/(\d{1,2})월 ?(?:의 ?)?(첫|1|둘|2|셋|3|넷|4|다섯|5|마지막)(?:째| ?번째)? ?(?:주 ?)?(?:([월화수목금토일])요일|주일)/, function(m){ var n = { "첫": 1, "둘": 2, "셋": 3, "넷": 4, "다섯": 5, "마지막": 0 }[m[2]]; if (n === undefined) n = +m[2]; return sign("D", yearly(function(q){ return nthDow(q, +m[1], n, m[3] ? KDAY[m[3]] : 0); })); });
  t.sub(rx("\\b(?:a|1) week (?:from|on|after) (?:this |next )?(" + DOW + ")\\b|\\b(" + DOW + ") week\\b|\\b(" + DOW + ") (?:after next|of next week|next week)\\b"), function(m){ return sign("D", pt(m[3] ? inWeek(dw(m[3]), 1) : ahead(dw(m[1] || m[2])) + 7)); });
  t.sub(rx("\\b(?:this coming|coming|this|the coming) (" + DOW + ")\\b"), function(m){ return sign("D", pt(ahead(dw(m[1])))); });
  t.sub(rx("\\bnext (" + DOW + ")\\b"), function(m){ var a = ahead(dw(m[1])); return sign("D", { a: a, b: a + 7, two: 1 }); });
  t.sub(rx("\\blast (" + DOW + "|week|month|year|night)\\b|yesterday|어제|그저께|그제|지난 ?(?:주|달|해)(?: ?[월화수목금토일]요일)?|작년"), function(m, l, r){ return /^번/.test(r) ? null : sign("D", bad("past")); });
  t.sub(/(?:이번|요번|금|이) ?주 ?(?:([월화수목금토일])요일|주일(?!에|간|동))/, function(m){ return sign("D", pt(inWeek(m[1] ? KDAY[m[1]] : 0, 0))); });
  t.sub(/(다다음|다음|내|차) ?주 ?(?:의 )?(?:([월화수목금토일])요일|주일(?!에|간|동))/, function(m){ return sign("D", pt(inWeek(m[2] ? KDAY[m[2]] : 0, m[1] === "다다음" ? 2 : 1))); });
  t.sub(/다음 ?(?:([월화수목금토일])요일|주일)/, function(m){ var a = ahead(m[1] ? KDAY[m[1]] : 0); return sign("D", { a: a, b: a + 7, two: 1 }); });
  t.sub(/(?:이번|오는|요번|돌아오는) ?(?:([월화수목금토일])요일|주일)/, function(m){ return sign("D", pt(ahead(m[1] ? KDAY[m[1]] : 0))); });
  t.sub(/(이번|요번|다음) ?주말/, function(m){ return sign("D", pt(monday(m[1] === "다음" ? 1 : 0) + 6)); });
  t.sub(/\b(?:the|this|next) weekend of\b/, " ");
  t.sub(/\b(?:by|before|until|till) (?:the|this|the coming|this coming) weekend\b/, function(m){ return m[0].split(" ")[0] + " " + sign("D", pt(monday(0) + 5 > today ? monday(0) + 5 : monday(1) + 5)); });
  t.sub(/\b(?:the )?end of (?:the|this) week\b|\bthis week\b|이번 ?주(?!말)|요번 ?주(?!말)|이 ?주(?= ?까지)/, function(m, l){ return /[가-힣]$/.test(l) && /^이 ?주/.test(m[0]) ? null : sign("D", pt(monday(0) + 6 > today ? monday(0) + 6 : monday(1) + 6)); });
  t.sub(/\b(?:the )?end of next week\b|다다음 ?주|다음 ?주(?!말)/, function(m){ return sign("D", pt(monday(/다다/.test(m[0]) ? 2 : 1) + 6)); });
  t.sub(rx("(?:the )?(\\d)" + NTH + " (" + DOW + ") (?:in|of) next month|(이번|다음) ?달 ?(첫|1|둘|2|셋|3|넷|4|마지막)(?:째|번째)? ?(?:주 ?)?(?:([월화수목금토일])요일|주일)"), function(m){ var nx = !m[3] || m[3] === "다음", y = nx && MO === 12 ? Y + 1 : Y, mo = nx ? MO % 12 + 1 : MO, n = m[1] ? +m[1] : { "첫": 1, "둘": 2, "셋": 3, "넷": 4, "마지막": 0 }[m[4]]; if (n === undefined) n = +m[4]; return sign("D", pt(nthDow(y, mo, n, m[2] ? dw(m[2]) : m[5] ? KDAY[m[5]] : 0))); });
  // every day, weekdays, weekends
  function wk(d, more){ var v = { d: d }; for (var k in more || {}) v[k] = more[k]; return sign("W", v); }
  t.sub(/\b(?:every ?(?:single )?(?:other|2nd)|alternate) days?\b|\b(?:once|twice|\d+ ?(?:times|x)|a couple of times|a few times) ?(?:a|per|each|every|\/|in a) ?(?:week|wk)\b|\b(?:\d+|a couple of|a few|some|most) (?:days|evenings|nights|mornings) ?(?:a|per|each|\/|out of the|of the|in the) ?(?:week|wk)\b|\b\d ?x ?(?:a |\/ ?)?(?:week|wk)(?:ly)?\b|격일(?:로|제)?|하루 ?걸러(?: ?하루)?|2일간?에 ?(?:한|1) ?번|(?:일주일|한 ?주|1주일|1주|매주|주)(?:에|당)? ?(?:딱 |약 |한 |적어도 )?\d ?(?:번|회|일)(?: ?정도)?(?!까지)/, function(m){
    if (/^7 days/.test(m[0]) || /(?:주|주일)에? ?7/.test(m[0])) return wk("0123456", { every: 1 }); return sign("X", { f: "days", k: "which", weak: 1 }); });
  t.sub(/\bno days? off\b/, function(){ return wk("0123456", { every: 1 }); });
  t.sub(/(?:저녁|밤|아침|새벽)마다/, function(){ return wk("0123456", { every: 1 }); });
  t.sub(/\bevery(?: single)? ?day\b(?! (?:of|in) the (?:week|weekend)end)|\bdaily\b(?! (?:limit|max|time|goal|target))|\b(?:all|the whole) (?:of the )?week\b|\beach and every day|매일(?:매일)?|날마다|\bany day\b|하루도 ?(?:안 ?)?(?:빼먹|빠짐|빠지|거르|쉬지)[가-힣]*|월화수목금토일/, function(){ return wk("0123456", { every: 1 }); });
  t.sub(/\b(?:week ?days?|work(?:ing)? ?days?|business days|school (?:days|nights))\b|평일|주중/, function(){ return wk("12345"); });
  t.sub(/\bweek ?ends?\b|주말/, function(){ return wk("06"); });
  t.sub(rx("\\b(" + DOW + ")s? ?(?:-|to|through|thru|till|until) ?(" + DOW + ")s?(?!\\w)(?! \\d)"), function(m, l){ return /\d ?$/.test(l) ? null : wk(span(dw(m[1]), dw(m[2]))); });
  t.sub(/([월화수목금토일])(?:요일)?(?: ?- ?| ?(?:요일)?부터 ?|에서 ?)([월화수목금토일])(?:요일(?:까지)?|까지)?(?![요])/, function(m, l){ return /[가-힣\d]$/.test(l) || !/요일|-/.test(m[0]) ? null : wk(span(KDAY[m[1]], KDAY[m[2]])); });
  t.sub(/\bm(?:o)? ?- ?fr?\b/, function(){ return wk("12345"); }); t.sub(/\bm(?:o)? ?- ?sa?\b/, function(){ return wk("123456"); });
  t.sub(/\bm ?\/? ?w ?\/? ?f\b/, function(){ return wk("135"); }); t.sub(/\bt(?:u)? ?\/? ?th\b/, function(){ return wk("24"); });
  t.sub(rx("\\b" + DS + "(?:" + SEP + DS + ")*"), function(m, l, r){
    var s = "", q = m[0].match(rx("\\b" + DOW)) || []; q.forEach(function(w){ s += dw(w); });
    if (q.length === 1 && /^(?:sun|sat|mon|wed)$/.test(m[0]) && /\b(?:the|i|we|he|she|they) $/.test(l)) return null;
    return wk(days(s), { single: q.length === 1 && !/[a-z]s$/.test(m[0].replace(/^(?:tues|weds|thurs)$/, "")) && !/^ (?:mornings|evenings|nights|afternoons)/.test(r) && !/(?:every|each) $/.test(l) }); });
  t.sub(/(?:[월화수목금토일](?:요일)?(?: ?(?:,|\/|하고|이랑|랑|와|과|및|그리고) ?| ))*[월화수목금토일]요일(?:들)?(?:마다)?/, function(m, l){
    if (/\d$/.test(l) || /[가-힣]$/.test(l) && !/(?:은|는|에|매주|만|을|를|씩|까지|시험)$/.test(l)) return null;
    var c = m[0].replace(/요일/g, "").match(/[월화수목금토일]/g); return wk(days(c.map(function(x){ return KDAY[x]; }).join("")), { single: c.length === 1 && !/마다/.test(m[0]) && !/매주 ?$/.test(l) }); });
  // 월수금, 화목, "월, 목", "토일"
  t.sub(/(?:[월화수목금토일] ?[,\/]? ?){2,7}/, function(m, l, r){
    if (/ $/.test(m[0])) r = " " + r;
    if (/[가-힣\d]$/.test(l) || !/^(?:$|[^가-힣]|만|에|은|는|이나|으로|로|을|엔|이|날|마다|요|밖)/.test(r)) return null;
    var c = m[0].match(/[월화수목금토일]/g), tailSpace = / $/.test(m[0]) ? " " : ""; var u = days(c.map(function(x){ return KDAY[x]; }).join("")); if (u.length !== c.length || /^(?:일월|월일|일일|수일|금일|화수금일)$/.test(m[0].trim())) return null;
    return wk(u) + tailSpace; });
  t.sub(/주일(?:날)?(?!간)/, function(m, l){ return /(?:\d ?|일|[한두세네] ?|몇 ?)$/.test(l) ? null : wk("0", { single: 1 }); });

  // ── 7. Dates ──
  function slash(m, d, y){                       // two numbers: one day or two
    var A = md(m, d, y), B = md(d, m, y);
    if (ko || A.bad || B.bad || m === d) return ko || !A.bad ? A : B;
    return { a: Math.min(A.a, B.a), b: Math.max(A.a, B.a), two: 1 };
  }
  t.sub(/(20\d\d) ?[-.\/년] ?(\d{1,2}) ?[-.\/월] ?(\d{1,2})(?!\d) ?일?/, function(m){ return sign("D", md(+m[2], +m[3], +m[1])); });
  t.sub(/(^|[^\d:.\/])(\d{1,2})([.\/-])(\d{1,2})\3((?:20)?\d\d)(?![\d:])/, function(m){ return m[1] + sign("D", slash(+m[2], +m[4], +m[5])); });
  t.sub(rx("\\b(?:the )?ides of (" + MON + ")"), function(m){ var q = MONTHS.indexOf(m[1].slice(0, 3)) + 1; return sign("D", md(q, /^(?:3|5|7|10)$/.test(q) ? 15 : 13)); });
  t.sub(rx("(?:\\bthe )?\\b(\\d{1,2})(?:" + NTH + ")? ?(?:of |-)?(?:the )?(" + MON + ")(?:,? ?(20 ?\\d\\d)(?!\\d| ?min))?"), function(m, l){ return /[:\d]$/.test(l) ? null : sign("D", md(MONTHS.indexOf(m[2].slice(0, 3)) + 1, +m[1], +String(m[3] || 0).replace(" ", ""))); });
  t.sub(rx("\\b(" + MON + ") ?(?:the )?(\\d{1,2})(?:" + NTH + ")?(?![\\d:])(?:,? ?(20 ?\\d\\d)(?!\\d))?"), function(m){ return sign("D", md(MONTHS.indexOf(m[1].slice(0, 3)) + 1, +m[2], +String(m[3] || 0).replace(" ", ""))); });
  t.sub(/(?:(내년|올해|후년) ?)?(\d{1,2}) ?월 ?(\d{1,2}) ?일(?!간)/, function(m){ return sign("D", md(+m[2], +m[3], m[1] === "내년" ? Y + 1 : m[1] === "올해" ? Y : m[1] ? Y + 2 : 0)); });
  // a month's end, middle, start
  var EDGE = "(?:the )?(?:very )?(end|last day|mid|middle|half ?way through|start|beginning|early|1st day|late)(?:[ -]of)?[ -](?:the )?";
  function edge(w, mo){ return /^end|^last|말|하순/.test(w) ? pt(mo.b) : /^mid|^half|중순/.test(w) ? pt(mo.a + 14) : /^late/.test(w) ? { a: mo.a + 20, b: mo.b, two: 1 } : pt(mo.a); }
  t.sub(rx("\\b" + EDGE + "(?:(" + MON + ")(?:,? ?(20\\d\\d))?|(next|this|the) month|month)"), function(m){ var mo = m[2] ? month(MONTHS.indexOf(m[2].slice(0, 3)) + 1, +m[3] || 0) : m[4] === "next" ? month(MO % 12 + 1, MO === 12 ? Y + 1 : Y) : month(MO, Y), e = edge(m[1], mo); if (!m[3] && e.b < today && m[2]) e = edge(m[1], month(mo.m, mo.y + 1)); return sign("D", e); });
  t.sub(/(?:(내년|올해) ?)?(?:(\d{1,2})월|(이번|이|요번) ?달|(다음|내|담) ?달) ?(말일|말|초|중순|하순|상순)(?:쯤|경)?/, function(m){ var mo = m[2] ? month(+m[2], m[1] === "내년" ? Y + 1 : 0) : m[3] ? month(MO, Y) : month(MO % 12 + 1, MO === 12 ? Y + 1 : Y), e = edge(m[5], mo); if (e.b < today && m[2]) e = edge(m[5], month(mo.m, mo.y + 1)); return sign("D", e); });
  t.sub(/(이번|이|요번|다음|내) ?달 ?(\d{1,2})일(?!간)/, function(m){ var n = /다음|내/.test(m[1]) ? 1 : 0, y = Y + Math.floor((MO + n - 1) / 12), mo = (MO + n - 1) % 12 + 1; return sign("D", real(y, mo, +m[2]) ? pt(dayOf(y, mo, +m[2])) : bad("noDay")); });
  t.sub(/(?:the )?(\d{1,2})(?:st|nd|rd|th) of (next|this) month/, function(m){ var n = m[2] === "next" ? 1 : 0, y = Y + Math.floor((MO + n - 1) / 12), mo = (MO + n - 1) % 12 + 1; return sign("D", real(y, mo, +m[1]) ? pt(dayOf(y, mo, +m[1])) : bad("noDay")); });
  t.sub(/(?:내일 ?모레|모레|the day after tomorrow|day after tomorrow)/, function(){ return sign("D", pt(today + 2)); }); t.sub(/글피/, function(){ return sign("D", pt(today + 3)); }); t.sub(/tomorrow|내일/, function(){ return sign("D", pt(today + 1)); });
  t.sub(/\b(?:the )?other \d days\b/, " ");
  // stretches of days: "6 weeks", 두 달, "the next month"
  t.sub(/\b(?:the |my )?(?:next|coming|following) (?=\d+ (?:days?|weeks?|wks?|months?)\b)/, "the ");
  t.sub(/\b(for|in|over|within|during|the) (?:the )?(?:next|coming) (week|month|year)\b/, function(m, l, r){ if (m[1] === "the" && !/(?:for|in|over|within|during) $/.test(l)) return null; return m[1] + " " + sign("U", { n: m[2] === "year" ? 12 : 1, unit: m[2] === "week" ? "w" : "m" }); });
  t.sub(/\b(\d+|an?|a couple of|couple of) ?(days?|weeks?|wks?|months?|years?)\b|\bthe day (?=before|after)/, function(m, l, r){
    if (/^ ?(?:a|per|each|\/) ?(?:week|day|month)/.test(r)) return null;
    if (/^an? day$/.test(m[0]) && !/^ (?:before|after|or|earlier|ahead)/.test(r)) return null;
    if (/^a (?:week|day)/.test(m[0]) && /(?:once|twice|times|days|hours?|minutes?|[\ue300-\ue3ff]) ?$/.test(l)) return null;
    var n = /^\d/.test(m[1] || "") ? +m[1] : /couple/.test(m[1] || "") ? 2 : 1, u = m[2] || "day"; return sign("U", { n: /^y/.test(u) ? n * 12 : n, unit: /^d/.test(u) ? "d" : /^w/.test(u) ? "w" : "m" }) + (m[2] ? "" : " "); });
  t.sub(/(\d+) ?(일간|주일간|주간|주일|주|개월간|개월|달간|달|일)(?!요일|학교|차)/, function(m, l, r){
    if (/^일$/.test(m[2]) && +m[1] <= 31 && !/기간[은이]? ?$/.test(l) && !/^ ?(?:안|동안|간|전|후|뒤|내|이내|만에|이면|정도|밖에)/.test(r)) return null;
    return sign("U", { n: +m[1], unit: /^일/.test(m[2]) ? "d" : /^주/.test(m[2]) ? "w" : "m" }); });
  t.sub(/전날/, function(m, l){ return sign("U", { n: 1, unit: "d" }) + " 전"; });
  t.sub(/(\d{1,2})일(?= ?(?:까지|에 |이 |마감|전까지))/, function(m, l){ var d = +m[1]; for (var i = 0; i < 3; i++){ var x = addMonths(i, dayOf(Y, MO, 1)), q = ctx.date(x); if (real(q.getFullYear(), q.getMonth() + 1, d) && x + d - 1 >= today) return sign("D", pt(x + d - 1)); } return null; });
  t.sub(/\b(?:the )?(\d{1,2})(?:st|nd|rd|th)\b(?! (?:chapter|verse|week|time|grade|year))/, function(m, l){ var d = +m[1]; if (/verses? $/.test(l)) return null; for (var i = 0; i < 3; i++){ var x = dayOf(Y + Math.floor((MO - 1 + i) / 12), (MO - 1 + i) % 12 + 1, 1), q = ctx.date(x); if (real(q.getFullYear(), q.getMonth() + 1, d) && x + d - 1 > today) return sign("D", pt(x + d - 1, { dom: d })); } return null; });
  t.sub(/(^|[^\d:.\/])(\d{1,2}) ?\/ ?(\d{1,2})(?![\d\/:]|\.\d)/, function(m){ var v = slash(+m[2], +m[3]); return v.bad && (+m[2] > 31 || +m[3] > 31) ? null : m[1] + sign("D", v); });
  t.sub(/(^|[^\d:.\/])(\d{1,2})\.(\d{1,2})\.?(?!\d)/, function(m){ var v = slash(+m[2], +m[3]); return v.bad ? null : m[1] + sign("D", v); });
  // months and weeks as a whole
  t.sub(/(?:(내년|올해) ?)?(\d{1,2})월(?!요일)/, function(m){ return +m[2] < 1 || +m[2] > 12 ? null : sign("D", month(+m[2], m[1] === "내년" ? Y + 1 : 0)); });
  t.sub(/(이번|요번|다음|내) ?달|\b(next|this) month\b/, function(m){ return sign("D", /다음|내|next/.test(m[1] || m[2]) ? month(MO % 12 + 1, MO === 12 ? Y + 1 : Y) : month(MO, Y)); });
  t.sub(rx("(" + D + ") (?:on )?(?:the )?(" + D + ")"), function(m){ var a = val(m[1]), b = val(m[2]); return a.span === "month" && !b.bad && b.a === b.b && b.a >= a.a && b.a <= a.b ? m[2] : null; });   // "next month 5th february"
  t.sub(/\bnext week\b/, function(){ return sign("D", { a: monday(1), b: monday(1) + 6, span: "week" }); });
  t.sub(/\bnext year\b|내년|\bthis year\b/, function(m){ return /this/.test(m[0]) ? " " : sign("D", { a: dayOf(Y + 1, 1, 1), b: dayOf(Y + 1, 12, 31), span: "year" }); });
  t.sub(rx("\\b(" + MON + ")(?:,? ?(20\\d\\d))?"), function(m, l){ var w = m[1].replace(".", ""), after = /(?:by|before|until|till|in|end|for|during|since|of) (?:the )?$/.test(l); if (/^(?:may|mar|march)$/.test(w) && !after) return null; return sign("D", month(MONTHS.indexOf(w.slice(0, 3)) + 1, +m[2] || 0)); });
  t.sub(/\b(?:by )?(?:january |jan )?(20\d\d)\b(?! ?(?:niv|version))/, function(m, l){ return /by $/.test(l) || /^by/.test(m[0]) ? "by " + sign("D", pt(dayOf(+m[1], 1, 1))) : null; });
  t.sub(/\b(?:today|tonight)\b|오늘/, function(m, l){ return /(?:by|until|before|due|test|exam) $/.test(l) || (m[0] === "오늘") ? sign("D", pt(today)) : " "; });
  t.sub(/\b(?:my|his|her|our|their|the|mum's|mom's|dad's|\w+'s)?\s?(?:birthday|anniversary|wedding|graduation|confirmation|baptism)\b|\b(?:spring|summer|autumn|winter|the fall|the holidays|school holidays|term|semester)\b|\b(?:as )?soon(?: as possible)?\b|\basap\b|생일|기념일|수련회|집회|개강|개학|여름|겨울|가을|봄(?= |까|전|이|에|방)|방학|빨리|곧(?= )/, function(m){ return sign("X", { f: "end", k: "when", weak: 1 }); });

  t.sub(rx("(" + D + ") ?(" + D + ")"), function(m){ var y = val(m[1]), d = val(m[2]); return y.span === "year" && !d.bad && d.a >= y.a && d.b <= y.b ? m[2] : null; });   // 내년 부활절
  // a passage said by numbers alone: "1-3 by easter", "redo 1-3"
  if (!all("P").length && !all("X").some(function(x){ return x.v.f === "passage"; })) t.sub(/(^|[\s,;(])(\d{1,2})(?: ?(?:-|to|부터) ?(\d{1,2}))(?![\d:.\/%]|(?:st|nd|rd|th)\b)/, function(m){
    var a = +m[2], b = +m[3]; if (a > b){ var z = a; a = b; b = z; } return a >= 1 && b <= LAST ? m[1] + piece(a, 1, b, counts[b - 1]) : m[1] + sign("X", { f: "passage", k: "beyond", p: { n: LAST } }); });
  if (/^\s*\d{1,2}(?=\s|,|$)/.test(t.s) && !all("P").length && !all("X").some(function(x){ return x.v.f === "passage"; }) && /[\ue000-\ue9ff]/.test(t.s)) t.sub(/^\s*(\d{1,2})(?=\s|,)/, function(m){ var a = +m[1]; return a >= 1 && a <= LAST ? piece(a, 1, a, counts[a - 1]) : null; });

  // ── What each sign is for ──
  var f = {}, open = [], start = false, pace = all("S").length > 0;
  function ask(field, k, o, p){ open.push({ f: field, k: k, o: o || [], p: p || {} }); }
  function uniq(list, key){ var seen = {}; return list.filter(function(x){ var k = key ? key(x) : JSON.stringify(x); if (seen[k]) return false; return (seen[k] = true); }); }
  var FIX = /\bno,? (?:wait|sorry|i mean|make)|\bi meant?\b|\bsorry\b|\bmake (?:that|it)\b|\bactually\b|\bscratch that\b|\brather\b|\boops\b|\bcorrection\b|아니다|아니 |아 참|정정|(?:^|\s)말고|^ ?말고/;
  function between(a, b){ return t.s.slice(a.at + 1, b.at); }
  function xs(field){ return all("X").filter(function(x){ return x.v.f === field; }); }

  // the version
  var V = all("V"), vv = uniq(V.map(function(x){ return x.v; })), vx = xs("tr");
  if (vx.some(function(x){ return x.v.hard; }) && !vv.length) ask("tr", "other");
  else if (vv.length > 1) ask("tr", "two", vv);
  else if (vv.length === 1 && vx.length && /둘 ?다|\bboth\b/.test(t.s)) ask("tr", "two", uniq(vv.concat(vx[0].v.o || [])));
  else if (vv.length) f.tr = vv[0];
  else if (vx.length) ask("tr", vx[0].v.k, vx[0].v.o);

  // minutes
  var dropped = [];
  t.sub(rx("(" + T + ")(?: ?(?:은|는) ?무리(?:고|라|예요|이고)?|(?:은|는)? ?말고)"), function(m){ dropped.push(val(m[1]).min); return " "; });   // "30분은 무리고 15분"
  var TT = all("T").filter(function(x){ return dropped.indexOf(x.v.min) < 0; }), tx = xs("min");
  if (TT.some(function(x){ return !x.v.verses; })) TT = TT.filter(function(x){ return !x.v.verses; });
  for (var i = TT.length - 1; i > 0; i--) if (FIX.test(between(TT[i - 1], TT[i]))) { TT = TT.slice(i); break; }
  var mins = uniq(TT.map(function(x){ return x.v.min; }));
  if (tx.length && !mins.length) ask("min", tx[0].v.k, tx[0].v.o);
  else if (mins.length > 1 || (tx.length && mins.length)) ask("min", "two", mins.filter(function(m){ return m >= LEAST && m <= MOST; }));
  else if (mins.length){ if (mins[0] < LEAST) ask("min", "least", [LEAST]); else if (mins[0] > MOST) ask("min", "most", [MOST]); else { f.min = mins[0]; if (TT[0].v.verses) f.verses = TT[0].v.verses; } }

  // days: on their own, or left out
  var NEGL = /(?:\b(?:no|not|never|except(?:ing)?|excluding|without|skip(?:ping)?|minus|apart from|aside from|other than|besides|bar|all but|any day but|every day but|days but|everything but|leav(?:e|es|ing) out|drop(?:s|ping)?|miss(?:es|ing)?|avoid(?:ing)?|busy|rest(?:ing)?|i work(?: (?!from home)\w+){0,2}|away|off|can(?:'t|not| not)|don'?t|won'?t|unable to|but not)\b(?: (?:study(?:ing)?|do|work(?:ing)?|on|any|for|the|a|an|at|in|to|it|anything|be|available|during|make|learn)\b| ?: ?| ?[\ue200-\ue2ff])*) ?$/;
  var NEGR = /^(?:'s)?(?: (?:mornings|evenings|nights|afternoons))? ?(?:(?:is|are|as|being|and [\ue100-\ue1ff]) )?(?:(?:a |my |our |the |his |her |also )*(?:rest(?: day)?\b|day off|days off|day of rest|off\b|busy\b|sabbath|no\b|family (?:day|time))|(?:is |are )?for (?!th|rev|stud|learn|me\b|\d|[\ue300-\ue4ff]|a \w+ (?:minutes|hour))[a-z]|excluded|out\b|free of|is no good|are no good|don'?t work|doesn'?t work|won'?t work|not included|impossible)/;
  var NEGK = /^ ?(?!에?만 ?쉬는 (?!날))(?:[은는을를엔도만]|에는?|이|이랑)? ?[^.!?;\ue000-\ue7ff]{0,24}?(?:빼|쉬|쉴|쉽|쉰|제외|말고|안 ?(?:돼|되|됨|됩|할|해|하|합)|못|불가|패스|휴무|휴식|휴일|외엔|외에는|이외|시간이? ?(?:없|안)|x(?![a-z])|어렵|힘들|바빠|바쁘)/;
  var inc = "", exc = "", WW = all("W"), onDays = [], neg = [], orDays = false, endW = [];
  WW.forEach(function(w, i){
    var l = w.l, r = w.r, n = NEGL.test(l) || NEGR.test(r) || /쉬는 ?날[은이]? ?$/.test(l) || /\bkeep(?:ing)? (?:my |the )?$/.test(l) && /^ free/.test(r);
    if (!n && !/^ ?밖에|^ ?에?만(?! ?(?:빼|쉬|쉴|제외|안 ?|못|말고))/.test(r) && NEGK.test(r)) n = true;
    // "no Sundays and Wednesdays"; "토요일하고 일요일은 빼고"
    if (!n && i && neg[i - 1] && /^ ?(?:and|or|,|nor|하고|이랑|랑|와|과) ?$/.test(between(WW[i - 1], w))) n = true;
    if (!n && WW[i + 1] && /^ ?(?:,|하고|이랑|랑|와|과)? ?$/.test(between(w, WW[i + 1])) && NEGK.test(WW[i + 1].r) && !/^ ?밖에|^ ?에?만(?! ?(?:빼|쉬|쉴|제외|안 ?|못|말고))/.test(WW[i + 1].r) && !w.v.every) n = true;
    neg.push(n); w.neg = n;
    if (/\b(?:start(?:ing|s)?|begin(?:ning)?|from|as of|since)(?: (?:me|on|from|this))* $/.test(l) && w.v.single || w.v.single && /^ ?부터/.test(r)){ start = true; return; }
    if (w.v.single && beside(w)){ w.tells = 1; return; }
    if (!n && w.v.single && rx(M + "(?: (?:on|is|for|at|the))* ?$|" + M + "[은는을를]? ?$").test(l)){ endW.push(w); return; }
    // one day named once: "by Sunday", 일요일까지, "the test is on Sunday"
    if (!n && w.v.single){
      var due = /\b(?:by|before|until|till|due|b4)(?: on| the)? $/.test(l) || /^ ?(?:전)?까지|^ ?전/.test(r) || /(?:test|exam|quiz|assessment|final|finals|deadline|recital|competition|시험|대회|마감|기한|발표|과제)(?:'s| is| on| this|이|은|는| ?:|,)*(?: (?:on|this))? ?$/.test(l) || /^ ?(?:에|이|날)? ?(?:이?)?(?:시험|대회|마감|발표|test\b|exam\b|quiz\b|is the (?:test|exam|quiz))/.test(r);
      var on = /\bon $/.test(l) && !/\b(?:only|study|free|learn|work|me|days?) on $/.test(l);
      if (due || (on && WW.length === 1 && !all("D").length && !all("U").length)){ w.due = 1; endW.push(w); return; }
    }
    onDays.push(w);
  });
  onDays.forEach(function(w){ if (w.neg) exc += w.v.d; });
  var plain = onDays.filter(function(w){ return !w.neg; }), some = plain.filter(function(w){ return !w.v.every; });
  // a day of the week that only explains a date ("Friday the 5th") was not said for studying
  function beside(w){ return !/^ ?에?만|^마다|^ only/.test(w.r) && (rx("^ (?:before|after|following) (?:the )?" + D).test(w.r) || /^ ?(?:,|\(|the|on|인|에|이|,? ?which is|\ue000)? ?(?:the )?[\ue000-\ue0ff]/.test(w.r) && w.v.single || /[\ue000-\ue0ff] ?(?:,|\(|인|이고|이 )? ?$/.test(w.l) && w.v.single); }
  for (i = 1; i < onDays.length; i++) if (onDays[i].v.d !== onDays[i - 1].v.d && /^ ?or |[,?]? or (?:maybe )?$|^이나|아니면|또는|혹은|^ ?나 /.test(between(onDays[i - 1], onDays[i])) && !NEGL.test(onDays[i - 1].l)) orDays = true;
  // "weekdays only": what else was named only explains it; two different "only" are two answers
  var sole = some.filter(function(w){ return /^ ?(?:only\b|에?만(?! ?(?:빼|쉬|쉴|제외)))/.test(w.r) || /\bonly(?: (?!not\b)[a-z']+){0,2} $/.test(w.l); });
  if (sole.length === 1 && some.some(function(w){ return w.at > sole[0].at && /\b(?:so|that is|that's|meaning)(?: on)? $/.test(w.l) && w.v.d.split("").some(function(d){ return sole[0].v.d.indexOf(d) < 0; }); })) orDays = true;
  if (sole.length){ if (uniq(sole.map(function(w){ return w.v.d; })).length > 1 && !/\band ?$|,? ?$^/.test(between(sole[0], sole[1]))) orDays = true; else some = sole.concat(some.filter(function(w){ return sole.indexOf(w) < 0 && /^ ?(?:,|and|하고|이랑|와|과) ?$/.test(between(w, sole[0]) || "x"); })); }
  (some.length ? some : plain.filter(function(w){ return w.v.every; })).forEach(function(w){ inc += w.v.d; });
  inc = days(inc); exc = days(exc);
  var unsure = neg.some(Boolean) && /할지|고민|or maybe|not sure which/.test(t.s) && onDays.filter(function(w){ return w.neg; }).length > 1;
  var dx = xs("days");
  if (exc.length === 7) exc = "";                       // "not every day": which ones isn't said
  if (orDays || unsure) ask("days", "two", uniq(onDays.map(function(w){ return unsure ? days("0123456".split("").filter(function(d){ return w.v.d.indexOf(d) < 0; }).join("")) : w.v.d; })));
  else if (inc || exc){
    var left = (inc || "0123456").split("").filter(function(d){ return exc.indexOf(d) < 0; }).join("");
    if (!left || (some.length && exc && some.some(function(w){ return w.v.single !== undefined && w.v.d.split("").some(function(d){ return exc.indexOf(d) >= 0; }); }))) ask("days", "none"); else if (dx.length && !some.length && !exc) ask("days", "which"); else f.wd = left;
  } else if (dx.length) ask("days", "which");

  // dates
  endW.forEach(function(w){ var a = ahead(+w.v.d); t.s = t.s.slice(0, w.at) + sign("D", pt(a, { dow: 1 })) + t.s.slice(w.at + 1); });
  // "Friday the 5th", "28 March, Sunday": the two must agree
  t.sub(rx("(" + W + ")( ?(?:,|the|which is|\\()* ?(?:the )?)(" + D + ")"), function(m){ return two(val(m[3]), val(m[1]), m[3]); });
  t.sub(rx("(" + D + ") ?(?:,|\\(|인|이)? ?(" + W + ")\\)?"), function(m, l, r){ return !val(m[2]).single || /^ ?에?만|^마다|^ only/.test(r) ? null : two(val(m[1]), val(m[2]), m[1]); });
  function two(d, w, ch){
    if (!w.single && w.single !== undefined || w.d.length !== 1 || d.bad || d.a !== d.b || d.dow) return null;
    if (ctx.weekday(d.a) === +w.d) return ch;
    var near = d.a + ((+w.d - ctx.weekday(d.a) + 10) % 7 - 3);
    return sign("D", { a: Math.min(d.a, near), b: Math.max(d.a, near), two: 1, says: d.a }); }
  // counted from a day: "2 weeks before Easter", "the day before easter", 부활절 1주 전, "before then"
  var MOCKNEAR = rx(M + "[^.!?;\\ue000-\\ue0ff\\ue400-\\ue4ff]*$");
  t.sub(rx("(" + U + ") ?(?:before|prior to|ahead of) (?:the )?(" + D + ")"), function(m, l){ var d = val(m[2]); if (new RegExp(MOCKNEAR.source).test(l) || d.bad) return null; return sign("D", pt(plus(d.a, val(m[1]), -1), { hard: 1 })); });
  t.sub(rx("(?:the )?(" + W + ") (before|after|following) (?:the )?(" + D + ")"), function(m){ var d = val(m[3]), w = val(m[1]); if (d.bad || w.d.length !== 1) return null; var up = (+w.d - ctx.weekday(d.a) + 7) % 7 || 7; return sign("D", pt(m[2] === "before" ? d.a - (7 - up || 7) : d.b + up, { hard: 1 })); });
  t.sub(rx("(" + U + ") ?(?:after|from) (" + D + ")"), function(m){ var d = val(m[2]); return d.bad ? null : sign("D", pt(plus(d.b, val(m[1]), 1), { hard: 1 })); });
  t.sub(rx("(" + D + ") ?(?:딱 |정확히 |꼭 |약 )?(" + U + ") ?전(?!부터)"), function(m, l, r){ var d = val(m[1]); if (d.bad || new RegExp(M).test(l.slice(-12)) || new RegExp("^[^.!?;]{0,8}" + M).test(r)) return null; return sign("D", pt(plus(d.a, val(m[2]), -1), { hard: 1 })); });
  t.sub(rx("(" + D + ") ?(" + U + ") ?(?:후|뒤)"), function(m){ var d = val(m[1]); return d.bad ? null : sign("D", pt(plus(d.b, val(m[2]), 1), { hard: 1 })); });
  t.sub(rx("(" + D + ") ?다음 ?날"), function(m){ var d = val(m[1]); return d.bad ? null : sign("D", pt(d.b + 1, { hard: 1 })); });

  // mock tests
  var MM = all("M"), mocks = [], MW = "(?:the |my |our |that |it|then|this |real |actual |big )*(?:date|day|exam|test|end|quiz|deadline|final|it|that|then)?";
  function toDays(u){ return u.n * (u.unit === "m" ? 30 : u.unit === "w" ? 7 : 1); }
  if (MM.length){
    all("U").forEach(function(u){
      var tail = new RegExp("^ ?(?:before|prior|earlier|ahead|out\\b|beforehand|전)").test(u.r), near = MM.some(function(m){ var a = Math.min(m.at, u.at), b = Math.max(m.at, u.at); return !/[.!?;]/.test(t.s.slice(a, b)) || b - a < 12; });
      var of = new RegExp("^ ?(?:of|for) ?" + M).test(u.r) || new RegExp(M + "(?: for| in| during| on|은|는|을|를)*(?: the)?(?: last| final)?(?: 마지막)? ?$").test(u.l) && !/^ ?(?:동안|안에)/.test(u.r) || new RegExp("(?:last|final|마지막) ?$").test(u.l) && new RegExp("^ ?(?:은|는|동안|에|for|are|should be)* ?" + M).test(u.r);
      if (near && (tail || of)){ mocks.push(toDays(u.v)); u.v.mock = 1; }
    });
    if (rx(M + "[^.!?;\\ue000-\\ue4ff]{0,30}(?:on the (?:very |exam |same )?day(?: itself| of)?|당일)|당일[^.!?;]{0,12}" + M).test(t.s)) mocks.push(0);
    if (rx("(?:\\bno|without(?: any)?|(?:don'?t|do not|won'?t) (?:want|need|give me|like|add|include|bother with|do|have|make me do|put in)(?: any| the| to do| to have)*|not|skip(?: the)?|leave out(?: the)?|leave off(?: the)?|drop(?: the)?|omit(?: the)?|never|zero|0|minus) ?" + M).test(t.s) || rx(M + "[은는을를도이가]? ?(?:x(?![a-z])|없|안 ?(?:볼|봐|보|할|해|하)|필요 ?없|빼|제외|생략|말고|싫| ?[:=-]? ?(?:no|none|nope|zero|0)\\b| not needed|off\\b|are not|aren'?t)").test(t.s)) mocks.push(0);
    // mock tests on a date of their own
    all("D").forEach(function(d){ if (!d.v.bad && d.v.a === d.v.b && (rx(M + "(?: (?:on|from|start(?:ing|s)?|begin(?:ning|s)?|should|to|be|the|at|:))* ?$").test(d.l) || rx(M + " ?(?:시작)?(?:일|날)?[은는을를도:]? ?$").test(d.l) && /^ ?(?:부터|에|,|이)/.test(d.r))) d.v.mockOn = 1; });
  }

  // the date to know it by
  // "before then", 그 전까지, 그날까지: the day just named
  t.sub(/\b(?:before|by|until) (?:then|that(?: day| date)?)\b|그 ?전(?:까지|에)|(?:그날|그때|그 날|그 때)(?:까지)/, function(m, l){ var q = l.match(rx(D)); if (!q || new RegExp(U + " ?$").test(l)) return null; var d = val(q[q.length - 1]); if (d.bad || d.a !== d.b) return null; d.used = 1; return sign("D", pt(d.a - (/^before|전/.test(m[0]) ? 1 : 0), { hard: 1 })); });
  // stretches from today: "in 6 weeks", 6주 안에, "6 weeks"
  all("U").forEach(function(u){
    if (u.v.mock) return;
    if (/^ ?(?:before|prior|earlier|전|ago)/.test(u.r)) return;
    var far = /\b(?:in|within|over|for|during|under|have|after|next|got|inside)(?: about| the| only| around| just| exactly| next)* $/.test(u.l) || /^ ?(?:안|이내|내|동안|만에|후|뒤|간|from (?:now|today|[\ue000-\ue0ff])|left|to go|time|until)/.test(u.r);
    u.v.far = pt(plus(today, u.v, 1), { level: far ? 2 : 0 });
  });
  var DD = all("D").filter(function(d){ return !d.v.mockOn && !d.v.used; });
  var cand = [];
  var EXAM = /test|exam|quiz|assess|final|deadline|due|competition|recital|reading|recite|perform|present|finish|done|ready|complete|시험|대회|마감|기한|발표|암송|끝/;
  DD.forEach(function(d, i){
    var l = d.l, r = d.r, v = d.v, clauseL = /[^.!?;]*$/.exec(l)[0], clauseR = /^[^.!?;]*/.exec(r)[0];
    if (/\b(?:start(?:ing|s|ed)?|begin(?:ning)?|commenc\w+|from|as of|since)(?: (?:me|on|from|it|this|the|with|off|studying|learning|again))* $/.test(l) && !new RegExp(M + "[^.;]*$").test(l) || /^ ?(?:부터|이후)/.test(r) || (/^ ?(?:to|-|until|till) ?[\ue000-\ue0ff]/.test(r))){ if (!v.bad || v.bad !== "past") start = true; return; }
    if (/\b(?:busy|away|holiday|travel)/.test(clauseR.slice(0, 20)) || /^ ?[은는]? ?(?:여행|바빠|바쁘|휴가)/.test(r)) return;
    var q = { v: v, at: d.at, level: 0 };
    if (/(?:\b(?:by|until|till|before|due|deadline|up to(?: and including)?|no later than|b4|to finish|end(?:s|ing)?|exam|test|quiz)|마감|기한|시험(?:일|날)?|까지)(?: on| the| is|'s|은|는|이| ?:| ?=| ?-)* ?(?:the )?$/.test(l) || /^ ?(?:말)?(?:[에]?(?:까지|마감|시험|안에|안으로|전)|에? ?(?:시험|마감)|(?:이|은|는)? ?(?:the )?(?:test|exam|quiz|is the))/.test(r) || v.hard) q.level = 2;
    else if (/\b(?:its|it's|says|said|maybe|or)(?: on)?(?: the)? $/.test(l) && i) q.level = 2;
    else if (EXAM.test(clauseL + clauseR)) q.level = 1;
    var before = /\b(?:before|b4|prior to)(?: the)? $/.test(l) || /^ ?(?:이 ?되기 ?|되기 ?|오기 ?|들어가기 ?)?전(?!부터|체)/.test(r);
    if (v.bad){ q.bad = v.bad; cand.push(q); return; }
    if (before && !v.two){ q.day = v.a - 1; }
    else if (v.two) q.o = [v.a, v.b];
    else if (v.span){
      if (v.span === "month" && ko && /^ ?(?:까지|안|중|내|이내)/.test(r)) q.day = v.b;
      else if (v.span === "year" && ko && /^ ?(?:까지|안|중|내)/.test(r)) q.day = v.b;
      else if (/^(?:in|this)/.test("") ) q.day = v.b;
      else q.o = [v.a, v.b];
    } else q.day = v.a;
    cand.push(q);
  });
  all("U").forEach(function(u){ if (u.v.far) cand.push({ v: u.v.far, day: u.v.far.a, level: u.v.far.level, at: u.at, u: 1 }); });
  xs("end").forEach(function(x){ var strong = /\b(?:by|before|until|till)(?: \w+){0,2} $/.test(x.l) || /^ ?(?:까지|전)/.test(x.r); cand.push({ bad: "when", level: strong ? 2 : 0, at: x.at, weak: 1, from: x }); });
  cand.sort(function(a, b){ return a.at - b.at; });
  if (cand.some(function(c){ return !c.weak; })) cand = cand.filter(function(c){ return !c.weak || c.level === 2 && !cand.some(function(o){ return !o.weak && o.level > 0; }); });
  // said to be one day: "palm sunday which is the 28th of march", "부활절인 4월 4일"
  for (i = 1; i < cand.length; i++) if (cand[i].at > cand[i - 1].at && /^ ?(?:,? ?(?:which|that) is|,? ?\(?that'?s|\(|=|인|이)? ?(?:on )?(?:the )?$/.test(t.s.slice(cand[i - 1].at + 1, cand[i].at)) && !cand[i].u && !cand[i - 1].u || i === 1 && cand.length === 2 && cand[0].v && cand[0].v.feast && /^ ?, ?$/.test(t.s.slice(cand[0].at + 1, cand[1].at))){
    if (cand[i].v && cand[i].v.dom && cand[i - 1].day !== undefined && ctx.date(cand[i - 1].day).getDate() === cand[i].v.dom){ cand.splice(i--, 1); continue; }   // "the ides of March, that's the 15th"
    cand[i].level = cand[i - 1].level = Math.max(cand[i].level, cand[i - 1].level); }
  if (cand.length > 1 && !cand.some(function(c){ return c.level === 2 && !c.u; })) cand.forEach(function(c){ if (!c.u && !c.bad && /\bon (?:the )?$/.test(t.s.slice(0, c.at))) c.level = 2; });
  for (i = 1; i < cand.length; i++) if (!cand[i].u && !cand[i].bad && FIX.test(t.s.slice(cand[i - 1].at + 1, cand[i].at))) cand[i].level = Math.max(cand[i].level, cand[i - 1].level);   // "by the 1st, actually make that the 15th"
  var top = Math.max.apply(null, [0].concat(cand.map(function(c){ return c.level; })));
  var pick = cand.filter(function(c){ return c.level === top; });
  if (/헷갈|이었나|였나|not sure|can't remember|모르겠/.test(t.s) && cand.length > 1) pick = cand.filter(function(c){ return !c.u; });
  else for (i = pick.length - 1; i > 0; i--) if (FIX.test(t.s.slice(pick[i - 1].at + 1, pick[i].at))) { pick = pick.slice(i); break; }
  if (pick.length){
    var ds = uniq(pick.map(function(c){ return c.bad ? c.bad : c.o ? c.o.join() : c.day; })), good = pick.filter(function(c){ return c.day !== undefined; });
    if (ds.length === 1 && good.length){ if (good[0].day <= today) ask("end", "past"); else f.end = good[0].day; }
    else if (ds.length === 1 && pick[0].o) ask("end", "two", pick[0].o.filter(function(d){ return d > today; }));
    else if (ds.length === 1) ask("end", pick[0].bad, [], pick[0].from ? { q: said(pick[0].from.at) } : { q: said(pick[0].at) });
    else ask("end", "two", uniq([].concat.apply([], pick.map(function(c){ return c.bad ? [] : c.o || [c.day]; }))).filter(function(d){ return d > today; }).sort(function(a, b){ return a - b; }));
  }
  all("D").forEach(function(d){ if (d.v.mockOn && f.end) { if (d.v.a <= f.end) mocks.push(f.end - d.v.a); } else if (d.v.mockOn) ask("mock", "when"); });
  mocks = uniq(mocks);
  if (mocks.length > 1) ask("mock", "two", mocks); else if (mocks.length && mocks[0] <= 365) f.mock = mocks[0];

  // the passage
  var PP = all("P"), px = xs("passage"), out = [], keep = [];
  PP.forEach(function(p, i){
    var no = /\b(?:not|except(?:ing)?|without|skip(?:ping)?|excluding|apart from|minus|but not)(?: for)?(?: the)? $/.test(p.l) || /^ ?(?:만|은|는|을|를)? ?(?:빼|제외|말고)/.test(p.r) || /^ ?(?:까지)?(?:는|은|이|가)? ?(?:아니고|아니라)/.test(p.r) || (/\b(?:already|have) (?:know|learn\w*|done|finished|memori[sz]ed)(?: the)? $/.test(p.l) && PP.length > 1);
    (no ? out : keep).push(p);
  });
  if (!keep.length && out.length && /나머지|everything|the rest|\ball\b|others|전부|다 /.test(t.s)) keep.push({ at: -1, l: "", r: "", v: { c1: 1, v1: 1, c2: LAST, v2: counts[LAST - 1], all: 1 } });
  else if (!keep.length && out.length) px.push({ v: { k: "which" } });
  var again = /\b(?:learn|do|study|studying|memori[sz]e|go over|go through|go back over|review|recite|start|include|refresh)\b[^.!?]{0,60}\bagain\b|\bredo\b|\bre-?learn|\bre-?do\b|\brefresh\b|\bfrom scratch\b|\bonce more\b|\b1 more time\b|\b(?:put|add|repeat)\b[^.!?]{0,40}\bagain\b|\bover again\b|\balready (?:know|learn\w*|memori\w+|done)\b[^.!?]{0,50}\b(?:as well|too|also|again|included?)\b|\b(?:as well as|including|also|even)\b[^.!?]{0,20}\balready (?:know|learn\w*)|(?:외운|아는|배운|했던|외웠던)[^.!?]{0,20}(?:다시|또)|다시(?: ?(?:한 ?번|1번|처음부터))?(?: ?(?:외우|외울|외워|하고|할|해 ?보|시작|공부|복습|암송|배우))|한 ?번 ?더 ?(?:하|외|배|공|보)|처음부터 다시/.test(t.s);
  if (again){ f.again = true; keep = keep.concat(out.filter(function(p){ return /already|know/.test(p.l.slice(-20)); })); }
  function pos(c, v){ var n = v; for (var k = 0; k < c - 1; k++) n += counts[k]; return n; }
  function at(n){ for (var c = 1; c <= LAST; c++){ if (n <= counts[c - 1]) return [c, n]; n -= counts[c - 1]; } return [LAST, counts[LAST - 1]]; }
  var seg = keep.map(function(p){ return { a: pos(p.v.c1, p.v.v1), b: pos(p.v.c2, p.v.v2), at: p.at, whole: p.v.v1 === 1 && p.v.v2 === counts[p.v.c2 - 1], all: p.v.all }; });
  for (i = seg.length - 1; i > 0; i--) if (/no,? (?:wait|sorry|i mean)|i mean|make that|scratch that|(?:^| )말고/.test(t.s.slice(seg[i - 1].at + 1, seg[i].at)) && !/\bnot\b/.test(t.s.slice(seg[i - 1].at + 1, seg[i].at))) { seg = seg.slice(i); break; }
  // a chapter known already that lies within what is asked for
  seg = seg.filter(function(s, i){ var p = PP.filter(function(q){ return q.at === s.at; })[0]; return !p || !(/(?:이미|벌써|already (?:know|learn\w*)) ?$/.test(p.l) || /^ ?(?:[은는을를])? ?(?:이미|벌써|다)? ?외(?:웠|워서|운|워 ?[놨둔])/.test(p.r)) || !seg.some(function(o){ return o !== s && o.a <= s.a && o.b >= s.b; }); });
  // the whole book and a part of it: the part is what is meant ("of all of Revelation, chapters 1 to 3"), unless both are the book
  var book = seg.filter(function(s){ return s.all; })[0], part = seg.filter(function(s){ return !s.all; })[0], twice = !!book && !!part && book.at >= 0 && part.b - part.a < 390 && !again && /[.!?]/.test(t.s.slice(Math.min(book.at, part.at), Math.max(book.at, part.at)));
  if (!twice && seg.some(function(s){ return !s.all; }) && seg.some(function(s){ return s.all; }) && !seg.some(function(s){ return !s.all && s.b - s.a > 390; })) seg = seg.filter(function(s){ return !s.all; });
  var clash = false; seg.sort(function(x, y){ return x.a - y.a || y.b - x.b; });
  var uni = uniq(seg, function(s){ return s.a + "-" + s.b; }), fine = [];
  uni.forEach(function(s){
    var l = fine[fine.length - 1];
    if (!l || s.a > l.b + 1) return fine.push({ a: s.a, b: s.b, whole: s.whole });
    if (s.a > l.b) { l.b = s.b; l.whole = l.whole && s.whole; return; }
    // one inside the other: verses of a chapter named before are the closer word; two whole stretches that overlap are two answers
    if (l.whole && !s.whole && s.b <= l.b){ l.a = s.a; l.b = s.b; l.whole = false; return; }
    if (l.whole && s.whole && !(s.b <= l.b && s.a >= l.a && keep.length > 2)) clash = true;
    l.b = Math.max(l.b, s.b);
  });
  out.filter(function(p){ return keep.indexOf(p) < 0; }).forEach(function(p){ var a = pos(p.v.c1, p.v.v1), b = pos(p.v.c2, p.v.v2), next = []; fine.forEach(function(s){ if (b < s.a || a > s.b) return next.push(s); if (a > s.a) next.push({ a: s.a, b: a - 1 }); if (b < s.b) next.push({ a: b + 1, b: s.b }); }); fine = next; });
  function range(s){ var a = at(s.a), b = at(s.b); return { c1: a[0], v1: a[1], c2: b[0], v2: b[1] }; }
  var hardX = px.filter(function(x){ return x.v.hard; });
  if (twice || clash || (uni.length > 1 && /\bor\b|\bthat is\b|\bi\.e|아님|아니면|또는|혹은/.test(t.s.slice(keep[0].at, keep[keep.length - 1].at)))) ask("passage", "two", uni.map(range));
  else if (fine.length > 1) ask("passage", "gap", [range(fine[0]), range({ a: fine[0].a, b: fine[fine.length - 1].b })]);
  else if (hardX.length && (!fine.length || hardX[0].v.k !== "book")) ask("passage", hardX[0].v.k, hardX[0].v.o, hardX[0].v.p);
  else if (fine.length) f.passage = range(fine[0]);
  else if (px.length) ask("passage", px[0].v.k, px[0].v.o, px[0].v.p);

  // nothing of a passage, a test or a version, and the sentence is about something else
  if (Object.keys(f).length + open.length < 2 && !all("P").length && !all("M").length && !all("V").length && !px.length && !/learn|stud(?:y|ies)|memori|\bplan|revis|recit|\bknow\b|exam|test|quiz|ready|goal|deadline|\bday|a week|minutes|\bcan\b|could|want|\bi'd\b|free|busy|\boff\b|only|\bnot?\b|외[우울워]|공부|계획|암송|시험|끝|하루|매일|씩|가능|할|하고|하려|마감|목표|빼|쉬|만|준비/.test(t.s) &&
    t.s.replace(/[^a-z가-힣' ]/g, " ").replace(/\b(?:by|on|the|a|an|in|for|until|till|before|and|of|at|to|i|my|it|is|please|every|starting|from|because|so|with|me|we)\b/g, " ").trim().split(/\s+/).filter(Boolean).length > 1 ||
    /^\s*(?:what|when|where|who|why|is|are|does|how much|how many)\b[^]*\?/.test(t.s) && !all("P").length){ f = {}; open = []; }
  // a question about the Bible or a story isn't a plan
  if (!Object.keys(f).length && open.every(function(o){ return o.k === "scene" || o.k === "past" || o.k === "when" || o.k === "which"; }) && (open.every(function(o){ return o.k === "past" || o.k === "when"; }) || /\b(?:what|who|why|when|where|meaning|mean)\b|무슨|무엇|뜻|누구|누가|왜|어디/.test(t.s))) open = [];

  // ── What is left over and still speaks of a plan ──
  var rest = [], any = Object.keys(f).length > 0 || open.length > 0;
  t.s.split(/[.!?;,\ue000-\uf8ff]/).reduce(function(p, s){
    var q = s.trim(), i = p + s.length + 1;
    if (q && (/\d/.test(q) || /\b(?:days?|weeks?|months?|hours?|minutes?|chapters?|verses?|deadline|by (?!heart|the|myself|then|that|it|my|a|an)\w+)\b/.test(q) && q.split(" ").length < 9 && !/\b(?:a day|each day|per day|days? off|which day|the day|chapters?|verses?|the verses?)\b/.test(q))) { var a = p + s.search(/\S/), b = p + s.replace(/\s+$/, "").length - 1; rest.push(said(a, b).slice(0, 60)); }
    return i;
  }, 0);
  if (!Object.keys(f).length && !open.length) rest = [];
  return { f: f, open: open, start: start, pace: pace, rest: rest.slice(0, 2), any: any, _: t.s };
}
var API = { read: read, LEAST: LEAST, MOST: MOST };
if (typeof window !== "undefined") window.TPPlanWords = API;
if (typeof module !== "undefined" && module.exports) module.exports = API;
})();
