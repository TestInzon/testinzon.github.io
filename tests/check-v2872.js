// check-v2872 — calendar day markers line up on phones (v2.87.2).
// Seen on the v2.85.0 calendar: at phone width a day with three markers
// (reviews, new verses, estimated reviews) wrapped them onto two rows; they
// pressed against the date and sat out of line with the other days.
// Root cause: three pills (~60px) in a day about 32px wide inside at 360px,
// in a wrapping flex row. Fix: on phones each kind has its own fixed row.
// Fails if: the phone rule stops giving each marker kind its own grid row,
// the rows stop being fixed, a day gets too short to hold the date, the
// three rows and a gap, or the widest marker no longer fits a 360px day.
// node tests/check-v2872.js
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }

const css = read("review.css"), page = read("review-page.js");
// The phone block that holds the calendar rules.
const blocks = css.split("@media (max-width:600px){").slice(1).map(b => { let d = 1, i = 0; for (; i < b.length && d; i++){ if (b[i] === "{") d++; else if (b[i] === "}") d--; } return b.slice(0, i); });
const ph = blocks.find(b => /\.rs-day\{/.test(b)) || "";
const rule = sel => { const m = new RegExp("(?:^|\\n)\\s*" + sel.replace(/[.]/g, "\\.") + "\\{([^}]*)\\}").exec(ph); return m ? m[1] : ""; };
const px = (s, prop) => { const m = new RegExp("(?:^|;|\\s)" + prop + ":\\s*([\\d.]+)px").exec(s); return m ? +m[1] : NaN; };
check("there is a phone rule for the calendar", !!ph);

const marks = rule(".rs-marks");
check("markers are a grid on phones", /display:grid/.test(marks));
const rows = /grid-template-rows:repeat\(3, (\d+)px\)/.exec(marks);
check("three fixed-height rows", !!rows);
const rowH = rows ? +rows[1] : 0, rowGap = px(marks, "row-gap");
check("each kind has its own row: reviews 1, new verses 2, estimates 3",
  /grid-row:1\b/.test(rule(".rs-m-rv")) && /grid-row:2\b/.test(rule(".rs-m-new")) && /grid-row:3\b/.test(rule(".rs-m-est")));
check("markers are no taller than their row", ["rs-m-rv, .rs-m-new, .rs-m-est"].every(() => { const h = px(rule(".rs-m-rv, .rs-m-new, .rs-m-est"), "height"); return h > 0 && h <= rowH; }));
check("the marker block sits at the bottom of every day the same way", /align-content:end/.test(marks) && /justify-items:start/.test(marks));

// Height: date line + gap + three rows must fit the day's minimum height.
const day = rule(".rs-day"), minH = px(day, "min-height"), gap = px(day, "gap");
const pad = (/padding:(\d+)px (\d+)px (\d+)px/.exec(day) || []).slice(1).map(Number);
const dnum = rule(".rs-dnum"), dateH = 16 * parseFloat((/font-size:([\d.]+)rem/.exec(dnum) || [0, 1])[1]) * parseFloat((/line-height:([\d.]+)/.exec(dnum) || [0, 1.2])[1]);
const need = pad[0] + dateH + gap + 3 * rowH + 2 * rowGap + pad[2];
check("a day is tall enough for the date, a gap and three rows (" + need.toFixed(1) + "px ≤ " + minH + "px)", pad.length === 3 && gap >= 3 && need <= minH);
check("the month label stays hidden on phones", /\.rs-dnum small\{\s*display:none/.test(ph));

// Width at 360px: page side space 10px each, panel padding 16px each (grand
// pages on phones), the calendar's row gap and the day's padding and border.
const calGap = px(rule(".rs-cal-row"), "gap");
const inner = (360 - 2 * 10 - 2 * 16 - 6 * calGap) / 7 - pad[1] * 2 - 2;
// Widest marker: "+10" at the phone font size (digits ≈ 0.6em), its padding and a border each side.
const fs_ = 16 * parseFloat((/font-size:([\d.]+)rem/.exec(rule(".rs-m-rv, .rs-m-new, .rs-m-est")) || [0, 1])[1]);
const widest = 3 * 0.6 * fs_ + 2 * 3 + 2 * 1;
check("the widest marker fits a 360px day (" + widest.toFixed(1) + "px ≤ " + inner.toFixed(1) + "px)", calGap > 0 && widest <= inner);

// The page still draws the three kinds with these classes.
check("the page draws rs-m-rv, rs-m-new and rs-m-est", /rs-m-rv/.test(page) && /rs-m-new/.test(page) && /rs-m-est/.test(page));

const ver = (/review\.css\?v=([\d.]+)/.exec(read("review.html")) || [])[1];
check("review.html loads the new stylesheet (v2.87.2 or later)", !!ver && ver.split(".").map(Number).reduce((a, n) => a * 1000 + n, 0) >= 2087002);

console.log((fail ? "FAILED " : "OK ") + "check-v2872: " + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
