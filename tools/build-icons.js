// The site's drawn icon kit (v2.65.4, grown in v2.67.0). One source for
// every drawn label icon outside the lobby: 24×24 line glyphs in the
// lobby's style (stroke 2.2, round ends), masked in the text colour so
// they follow light and dark mode. Emoji draw differently on each device
// (Apple's 📅 always reads "Jul 17"), so labels use these instead.
// Writes icons.css (loaded by every page):
//   node tools/build-icons.js         (write)
//   node tools/build-icons.js --check (exit 1 if icons.css is stale)
const fs = require("fs"), path = require("path");
function gear(){
  const p = (r, d) => { const a = (d - 90) * Math.PI / 180; return (12 + r * Math.cos(a)).toFixed(2) + " " + (12 + r * Math.sin(a)).toFixed(2); };
  let d = "";
  for (let i = 0; i < 8; i++){ const c = i * 45; d += (i ? "L" : "M") + p(7.3, c - 16) + "L" + p(10, c - 8) + "L" + p(10, c + 8) + "L" + p(7.3, c + 16); }
  return "<path d='" + d + "Z'/><circle cx='12' cy='12' r='3'/>";
}
const ICONS = {
  calendar: "<rect x='3' y='5' width='18' height='16' rx='2.5'/><path d='M3 10h18M8 3v4M16 3v4'/><path d='M7.5 14h.01M12 14h.01M16.5 14h.01M7.5 17.5h.01M12 17.5h.01'/>",
  shield:   "<path d='M12 3l7.5 3v5.5c0 4.6-3.2 8.3-7.5 9.5-4.3-1.2-7.5-4.9-7.5-9.5V6z'/><path d='M8.5 12.2l2.4 2.4 4.6-4.8'/>",
  outside:  "<path d='M5.5 20.5V10a6.5 6.5 0 0 1 13 0v10.5M2.8 20.5h18.4'/><path d='M5.5 17.2c2.2-3 4.3-3.3 6.5-1.5s4.3 1.8 6.5 0'/><circle cx='12' cy='9.3' r='1.7'/>",
  signpost: "<path d='M2.5 20.5c3.2-4.6 15.8-4.6 19 0z'/><path d='M12 17V3.5'/><path d='M12 4.2h6.2l2.3 2.1-2.3 2.1H12zM12 9.8H5.8l-2.3 2 2.3 2H12z'/>",      // out into 13 Overworld (the menu, Home)
  garage:   "<path d='M3 10.5L12 4l9 6.5V20H3z'/><path d='M7.5 20v-7.5h9V20M7.5 16.2h9'/>",
  village:  "<path d='M2.5 20.5V12.2L8 7l5.5 5.2v8.3z'/><path d='M6.2 20.5v-4.6h3.6v4.6'/><path d='M12.2 7.6L15.5 4.5l6 5.7v10.3h-8'/>",
  home:     "<path d='M3.5 11L12 4l8.5 7'/><path d='M5.5 9.5V20h4.5v-5.5h4V20h4.5V9.5'/>",
  user:     "<circle cx='12' cy='8' r='4'/><path d='M4 21a8 8 0 0 1 16 0'/>",
  users:    "<circle cx='9' cy='8' r='3.5'/><path d='M2.5 20.5a6.5 6.5 0 0 1 13 0'/><path d='M15.5 4.7a3.5 3.5 0 0 1 0 6.6'/><path d='M18 14.3a6.5 6.5 0 0 1 3.5 6.2'/>",
  userplus: "<circle cx='10' cy='8' r='4'/><path d='M3 21a7 7 0 0 1 12.5-4.3'/><path d='M19 14v6M16 17h6'/>",
  book:     "<path d='M12 6.5C10.3 5 7.8 4.5 3 4.5v14c4.8 0 7.3.5 9 2 1.7-1.5 4.2-2 9-2v-14c-4.8 0-7.3.5-9 2z'/><path d='M12 6.5v14'/>",
  gamepad:  "<path d='M7 8h10a5 5 0 0 1 5 5v1.5a3.5 3.5 0 0 1-6.2 2.2L14.5 15h-5l-1.3 1.7A3.5 3.5 0 0 1 2 14.5V13a5 5 0 0 1 5-5z'/><path d='M7.5 10.5v3.5M5.75 12.25h3.5'/><path d='M15.5 11.5h.01M18 13.5h.01'/>",
  stamp:    "<path d='M12 3a2.6 2.6 0 0 1 1.6 4.6V11h-3.2V7.6A2.6 2.6 0 0 1 12 3z'/><path d='M4.5 14.5a3 3 0 0 1 3-3h9a3 3 0 0 1 3 3V17h-15z'/><path d='M5 21h14'/>",
  mask:     "<path d='M3 7.5c3-1.6 6-1.6 9 .2 3-1.8 6-1.8 9-.2V10c0 4.3-2.7 7-5.2 7-2 0-2.5-2-3.8-2s-1.8 2-3.8 2C5.7 17 3 14.3 3 10z'/><path d='M6.8 11.2c.8-.7 1.9-.7 2.7 0M14.5 11.2c.8-.7 1.9-.7 2.7 0'/>",
  gear:     gear(),
  sun:      "<circle cx='12' cy='12' r='4'/><path d='M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4'/>",
  moon:     "<path d='M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a7 7 0 0 0 11 11z'/>",
  contrast: "<circle cx='12' cy='12' r='9'/><path d='M12 3a9 9 0 0 1 0 18z' fill='%23000'/>",
  globe:    "<circle cx='12' cy='12' r='9'/><path d='M3 12h18'/><path d='M12 3c2.5 2.6 3.7 5.6 3.7 9s-1.2 6.4-3.7 9c-2.5-2.6-3.7-5.6-3.7-9S9.5 5.6 12 3z'/>",
  music:    "<path d='M9 18V5.5l11-2V16'/><circle cx='6.5' cy='18' r='2.5'/><circle cx='17.5' cy='16' r='2.5'/>",
  mute:     "<path d='M11 5L6 9H2.5v6H6l5 4z'/><path d='M21.5 9.5l-5 5'/><path d='M16.5 9.5l5 5'/>",
  sound:    "<path d='M11 5L6 9H2.5v6H6l5 4z'/><path d='M15.5 8.5a5 5 0 0 1 0 7'/><path d='M18.5 5.5a9.2 9.2 0 0 1 0 13'/>",
  bell:     "<path d='M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z'/><path d='M10 20.5a2.2 2.2 0 0 0 4 0'/>",
  key:      "<circle cx='7.5' cy='15.5' r='4'/><path d='M10.4 12.6L20 3'/><path d='M16.5 6.5l2.5 2.5M14 9l2 2'/>",
  signout:  "<path d='M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4'/><path d='M15 8l4 4-4 4'/><path d='M19 12H9.5'/>",
  // signs that stand alone in a button: drawn, because a typed sign sits where the device's font puts it
  menu:     "<path d='M4 6.5h16M4 12h16M4 17.5h16'/>",
  dots:     "<g fill='%23000' stroke='none'><circle cx='4.5' cy='12' r='2.1'/><circle cx='12' cy='12' r='2.1'/><circle cx='19.5' cy='12' r='2.1'/></g>",
  left:     "<path d='M15.25 5.5L8.75 12l6.5 6.5'/>",
  right:    "<path d='M8.75 5.5l6.5 6.5-6.5 6.5'/>",
  minus:    "<path d='M5 12h14'/>",
  expand:   "<path d='M13.8 10.2L20 4M14.5 4H20v5.5M10.2 13.8L4 20M9.5 20H4v-5.5'/>",
  plus:     "<path d='M12 5v14M5 12h14'/>",
  trash:    "<path d='M4 6.5h16'/><path d='M9 6.5V4.5h6v2'/><path d='M6 6.5l1 13a1.5 1.5 0 0 0 1.5 1.5h7a1.5 1.5 0 0 0 1.5-1.5l1-13'/><path d='M10 10.5v6M14 10.5v6'/>",
  phone:    "<rect x='6.5' y='2.5' width='11' height='19' rx='2.5'/><path d='M10.5 18h3'/>",
  // the iPhone's own Share sign, as people see it in Safari
  share:    "<path d='M12 14.5V2.8M8.2 6.4L12 2.6l3.8 3.8'/><path d='M8 10H6.5a1.5 1.5 0 0 0-1.5 1.5v8A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5v-8a1.5 1.5 0 0 0-1.5-1.5H16'/>",
  copy:     "<rect x='8.5' y='8.5' width='12' height='12' rx='2'/><path d='M15.5 8.5V5.5a2 2 0 0 0-2-2h-8a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h3'/>",
  send:     "<path d='M21 3L10.5 13.5'/><path d='M21 3l-6.5 18-4-7.5L3 9.5z'/>",
  folder:   "<path d='M3 7.5A2.5 2.5 0 0 1 5.5 5h4l2.2 2.5h6.8A2.5 2.5 0 0 1 21 10v7a2.5 2.5 0 0 1-2.500 2.5h-13A2.5 2.5 0 0 1 3 17z'/>",      // where photos keep themselves (photos.js)
  cube:     "<path d='M12 3l8 4.4v9.200L12 21l-8-4.4V7.4z'/><path d='M4.300 7.6L12 12l7.700-4.4M12 12v8.700'/>",      // step into it
  picture:  "<rect x='3' y='4.5' width='18' height='15' rx='2.5'/><circle cx='8.5' cy='9.5' r='1.4'/><path d='M3.8 17.6l5-4.6 3.4 3 3.6-4 4.6 4.6'/>",
  inbox:    "<path d='M3 13.5h5l1.5 2.5h5l1.5-2.5h5'/><path d='M5.5 5h13l2.5 8.5V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-5.5z'/>",
  outbox:   "<path d='M3 13.5h5l1.5 2.5h5l1.5-2.5h5V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z'/><path d='M12 11V3M8.5 6.5L12 3l3.5 3.5'/>",
  lock:     "<rect x='4.5' y='10.5' width='15' height='10.5' rx='2'/><path d='M8 10.5V7.5a4 4 0 0 1 8 0v3'/>",
  pencil:   "<path d='M16.5 3.5l4 4L8 20H4v-4z'/><path d='M14 6l4 4'/>",
  repeat:   "<path d='M17 2.5l3.5 3.5L17 9.5'/><path d='M3.5 11.5V9.5a3.5 3.5 0 0 1 3.5-3.5h13.5'/><path d='M7 21.5L3.5 18 7 14.5'/><path d='M20.5 12.5v2a3.5 3.5 0 0 1-3.5 3.5H3.5'/>",
  undo:     "<path d='M9.5 14.5L4.5 9.5l5-5'/><path d='M5 9.5h9.2a5.3 5.3 0 0 1 0 10.6H9.5'/>",
  turn:     "<path d='M20.5 12a8.5 8.5 0 1 1-2.9-6.4l2.9 2.6'/><path d='M20.5 3.4v4.8h-4.8'/>",
  restart:  "<path d='M3.5 12a8.5 8.5 0 1 0 2.9-6.4L3.5 8.2'/><path d='M3.5 3.4v4.8h4.8'/>",
  search:   "<circle cx='10.5' cy='10.5' r='6.5'/><path d='M15.5 15.5L21 21'/>",
  download: "<path d='M12 3.5v11.5'/><path d='M7 10.2l5 5 5-5'/><path d='M3.5 16.5v2.5a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-2.5'/>",
  save:     "<path d='M5 3.5h11l4.5 4.5v11a2 2 0 0 1-2 2H5.5a2 2 0 0 1-2-2v-13a2 2 0 0 1 1.5-2.5z'/><path d='M7.5 3.5v5h8v-5'/><path d='M7.5 20.5v-6.5h9v6.5'/>",
  star:     "<path d='M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z'/>",
  chart:    "<path d='M3.5 20.5h17'/><path d='M7 20.5v-7M12 20.5v-13M17 20.5v-9.5'/>",
  trend:    "<path d='M3 17l6-6 4 4 8-8'/><path d='M15 7h6v6'/>",
  trophy:   "<path d='M7.5 4h9v5.5a4.5 4.5 0 0 1-9 0z'/><path d='M7.5 6H4.5v1.5a3 3 0 0 0 3 3M16.5 6h3v1.5a3 3 0 0 1-3 3'/><path d='M12 14v4M8 21h8M9.5 18h5'/>",
  flag:     "<path d='M5 21V3.5'/><path d='M5 4h13l-2.5 4.5L18 13H5'/>",
  medal:    "<circle cx='12' cy='15' r='6'/><path d='M8.5 3l2.5 6.3M15.5 3L13 9.3'/><path d='M12 12.3l.9 1.8 2 .3-1.4 1.4.3 2L12 16.9l-1.8.9.3-2-1.4-1.4 2-.3z'/>",
  chat:     "<path d='M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-6.4A8 8 0 1 1 21 12z'/>",
  mail:     "<rect x='3' y='5' width='18' height='14' rx='2'/><path d='M3.5 6.5l8.5 6.5 8.5-6.5'/>",
  help:     "<circle cx='12' cy='12' r='9'/><path d='M9.6 9.6a2.5 2.5 0 1 1 3.6 2.3c-.8.4-1.2.9-1.2 1.8M12 16.8h.01'/>",
  warn:     "<path d='M12 3.5l9.5 16.5h-19z'/><path d='M12 10v4.5M12 17.5h.01'/>",
  dice:     "<rect x='3.5' y='3.5' width='17' height='17' rx='3.5'/><path d='M8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01'/>",
  bot:      "<rect x='3' y='9' width='18' height='12' rx='3'/><path d='M12 9V5'/><circle cx='12' cy='4' r='1'/><path d='M8.5 15h.01M15.5 15h.01' stroke-width='3.2'/>",   // the robot on the lobby's Add bot button (lobby.css); botSignDraw (app-common.js) draws the same one on a canvas
  pictureoff: "<path d='M3 3l18 18'/><path d='M8.4 4.5h10.1A2.5 2.5 0 0 1 21 7v10.1M18.6 19.4H5.5A2.5 2.5 0 0 1 3 17V7c0-.8.4-1.5 1-2'/><path d='M4.4 16.6l4.4-3.6 3.4 3 1.4-1.6'/>",      // the garage behind Home put away (home-room.js)
  turnoff:  "<path d='M3 3l18 18'/><path d='M9.2 4A8.5 8.5 0 0 1 17.6 5.6l2.9 2.6M20.5 12a8.5 8.5 0 0 1-.8 3.5M17.7 18.3A8.5 8.5 0 0 1 6 6'/><path d='M20.5 3.4v4.8h-4.8'/>",      // reviews switched off (review.js)
  walk:     "<path d='M8 3.5c1.9 0 2.8 2 2.6 4.3-.1 1.6-.8 2.7-.9 4.2H5.9C5.6 10.4 5 9.3 5.1 7.4 5.2 5 6.3 3.5 8 3.5z'/><path d='M6 14.8h3.6V16a1.8 1.8 0 0 1-3.6 0z'/><path d='M16 7.2c-1.9 0-2.8 2-2.6 4.3.1 1.6.8 2.7.9 4.2h3.8c.3-1.6.9-2.7.8-4.6-.1-2.4-1.2-3.9-2.9-3.9z'/><path d='M14.4 18.5H18v1.2a1.8 1.8 0 0 1-3.6 0z'/>",
  eye:      "<path d='M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z'/><circle cx='12' cy='12' r='3'/>",
  eyeoff:   "<path d='M3 3l18 18'/><path d='M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.2M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a9.8 9.8 0 0 0 5.4-1.6'/>",
  hourglass:"<path d='M6.5 3h11M6.5 21h11'/><path d='M7.5 3v2.5a4.5 4.5 0 0 0 2 3.7L12 11l2.5-1.8a4.5 4.5 0 0 0 2-3.7V3'/><path d='M7.5 21v-2.5a4.5 4.5 0 0 1 2-3.7L12 13l2.5 1.8a4.5 4.5 0 0 1 2 3.7V21'/>",
  clock:    "<circle cx='12' cy='12' r='9'/><path d='M12 7v5l3 2'/>",
  play:     "<path d='M7 4.5v15l12.5-7.5z'/>",
  stop:     "<rect x='5.5' y='5.5' width='13' height='13' rx='2'/>",
  pause:    "<path d='M8 5v14M16 5v14'/>",
  check:    "<path d='M4.5 12.5l5 5L20 7'/>",
  x:        "<path d='M6 6l12 12M18 6L6 18'/>",
  puzzle:   "<path d='M4 8h3.5a2 2 0 1 1 4 0H15v3.5a2 2 0 1 1 0 4V20H4v-4a2 2 0 1 0 0-4z'/>",
  vote:     "<path d='M4 13h16v7.5H4z'/><path d='M8 13V5.5a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1V13'/><path d='M10 8.5l1.5 1.5 3-3'/>",
  heart:    "<path d='M12 20s-8-4.7-8-10.5A4.5 4.5 0 0 1 12 6.6a4.5 4.5 0 0 1 8 2.9C20 15.3 12 20 12 20z'/>",
  online:   "<circle cx='12' cy='12' r='8.5'/><circle cx='12' cy='12' r='4' fill='%23000'/>",
  crown:    "<path d='M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z' fill='%23000'/>",
  hand:     "<path d='M8 13V5.5a1.5 1.5 0 0 1 3 0V11M11 10.5V4a1.5 1.5 0 0 1 3 0v6.5M14 10.5V5.5a1.5 1.5 0 0 1 3 0V13'/><path d='M17 9.5a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-7 7h-1.3a6 6 0 0 1-4.4-1.9L4 15.5a1.6 1.6 0 0 1 2.3-2.2L8 15'/>",
  dot:      "<circle cx='12' cy='12' r='6' fill='%23000' stroke='none'/>",
  grid:     "<rect x='3.5' y='3.5' width='7' height='7' rx='1.6'/><rect x='13.5' y='3.5' width='7' height='7' rx='1.6'/><rect x='3.5' y='13.5' width='7' height='7' rx='1.6'/><rect x='13.5' y='13.5' width='7' height='7' rx='1.6'/>",
  letters:  "<path d='M3 18l4-11 4 11M4.5 14h5'/><path d='M14 7v11h3.5a3 3 0 0 0 0-6H14M14 12h3a2.5 2.5 0 0 0 0-5h-3'/>"
};
const enc = s => s.replace(/</g, "%3C").replace(/>/g, "%3E").replace(/#/g, "%23").replace(/"/g, "'");
const HEAD = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='#000' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'>";
// How far each drawing's middle is from the middle of its square (measured as painted): it is
// moved back by that much, so an icon alone in a button stands in the middle. Not play: a
// triangle looks centred when its point is a little further out.
const OFF = { user:[0,.5], users:[0,.5], userplus:[.5,.5], book:[0,.5], gamepad:[0,1], bell:[0,1.4], key:[-.25,-.75], signout:[-.5,0], trash:[0,.75], inbox:[0,1],
  search:[.5,.5], star:[0,-.55], chart:[0,2], trophy:[0,.5], flag:[-.5,.25], chat:[0,1.07], puzzle:[-1.5,1], vote:[0,.5], heart:[0,.45], letters:[-.25,.5] };
const mid = k => OFF[k] ? "<g transform='translate(" + -OFF[k][0] + " " + -OFF[k][1] + ")'>" + ICONS[k] + "</g>" : ICONS[k];
function svg(k){ return HEAD + mid(k).replace(/%23/g, "#") + "</svg>"; }
function css(){
  const vars = Object.keys(ICONS).map(k => "  --tp-i-" + k + ":url(\"data:image/svg+xml," + enc(svg(k)) + "\");").join("\n");
  const cls = Object.keys(ICONS).map(k => ".tp-ic-" + k + "{ --tp-i:var(--tp-i-" + k + "); }").join("\n");
  return "/* icons.css — generated by tools/build-icons.js; edit there, not here.\n" +
    "   The site's drawn label icons: <span class=\"tp-ic tp-ic-NAME\" aria-hidden=\"true\"></span>\n" +
    "   (RRG.ic / TPIcons.html draw one). Labels never carry emoji. */\n:root{\n" + vars + "\n}\n" +
    "/* The paint is !important: pages style \"X span\" for pills and buttons (a gradient\n" +
    "   on .tile-cta span hid the Play icon), and an icon must never take those. */\n" +
    ".tp-ic{ display:inline-block; flex:none; width:1.1em; height:1.1em; margin-right:.42em; vertical-align:-.17em;\n" +
    "  background:currentColor !important; border:0 !important; border-radius:0 !important; box-shadow:none !important; padding:0 !important;\n" +
    "  -webkit-mask:var(--tp-i) center / contain no-repeat; mask:var(--tp-i) center / contain no-repeat; }\n" +
    cls + "\n" +
    "/* v2.361.0 (the owner, 25 Dec 2026: \"do bots have indicators when theyre in the game?\"):\n" +
    "   the robot beside a bot's name, in the ink of that name (botSign, app-common.js) */\n" +
    ".tp-bot{ display:inline-block; flex:none; width:1.08em; height:1.08em; min-width:13px; min-height:13px; margin:0 0 0 .3em; vertical-align:-.15em; opacity:.82;\n" +
    "  background:currentColor !important; border:0 !important; border-radius:0 !important; box-shadow:none !important; padding:0 !important;\n" +
    "  -webkit-mask:var(--tp-i-bot) center / contain no-repeat; mask:var(--tp-i-bot) center / contain no-repeat; }\n" +
    ".tp-nm{ display:inline-flex; align-items:baseline; max-width:100%; vertical-align:baseline; white-space:nowrap; } .tp-nm > :first-child{ min-width:0; overflow:hidden; text-overflow:ellipsis; padding-right:.12em; margin-right:-.12em; }\n" +   // the padding: a slanted last letter leans past its box
    ".tp-nm > .tp-bot{ align-self:center; }\n" +
    "/* colour for a status dot (bot level, the results legend, the race crown) */\n" +
    ".tp-c-green{ background:#12B76A !important; } .tp-c-amber{ background:#F5A524 !important; } .tp-c-orange{ background:#F97316 !important; }\n" +
    ".tp-c-red{ background:#E5484D !important; } .tp-c-gold{ background:#E8B007 !important; }\n" +
    "/* An icon alone in a button has no label beside it, so no gap (the owner, 25 Dec 2026:\n" +
    "   a gap for a label that isn't there pushed the chat icon to the left). A button that\n" +
    "   shows only an icon always carries an aria-label: that is how it is known here, so\n" +
    "   nobody has to add it to a list. tests/check-v21930.js holds both sides to it. */\n" +
    ":is(button, a, summary, kbd, [role=\"button\"])[aria-label] > .tp-ic:is(:only-child, :has(+ [class*=\"count\"]), :has(+ [class*=\"badge\"]), :has(+ [class*=\"unread\"])){ display:block; margin:0 auto; pointer-events:none; }\n" +
    "/* circles that aren't buttons and hold only an icon */\n" +
    ".sb-icon > .tp-ic, .ob-mail > .tp-ic, .big > .tp-ic, .track-art-wrap > .tp-ic, .pp-identity-arrow > .tp-ic{ margin-right:0; }\n" +
    "/* flex rows that already space their children with gap (Home's grand headings) */\n" +
    "body.grand .panel > h2 > .tp-ic{ margin-right:0; }\n" +
    "h1 > .tp-ic:has(+ .gold){ color:var(--accent, #0A5BD3); }\n" +
    "/* drawn badge art (achievements, Fast & Victorious titles): TPIcons.badge */\n" +
    ".tp-badge{ display:inline-block; flex:none; width:1.5em; height:1.5em; margin-right:.35em; vertical-align:-.45em; border:0; padding:0; background:none; box-shadow:none; user-select:none; }\n" +
    ".ach-badge .tp-badge, .ach-pop-badge .tp-badge{ display:block; width:40px; height:40px; margin:0; }\n" +
    ".ach-tile.locked .tp-badge{ filter:grayscale(1); }\n" +
    "#rrgToast .tp-badge, #achToast .tp-badge{ width:1.7em; height:1.7em; vertical-align:-.55em; }\n" +
    "/* several unlocked together (ach-toast.js): the badges stand in a row above the names */\n" +
    "#rrgToast, #achToast{ width:max-content; }\n" +
    "#rrgToast.many, #achToast.many{ border-radius:18px; max-width:min(92vw, 420px); }\n" +
    ".toast-badges{ display:flex; justify-content:center; gap:6px; margin-bottom:6px; }\n" +
    ".toast-badges .tp-badge{ width:2.4em !important; height:2.4em !important; margin:0; }\n" +
    ".sb-icon > .tp-ic{ vertical-align:-.2em; }\n.track-art-wrap > .tp-ic{ width:22px; height:22px; color:var(--ink-mid, #5B6573); }\n";
}
if (require.main === module){
  const file = path.join(__dirname, "..", "icons.css");
  const want = css(), have = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
  if (process.argv.includes("--check")){ if (want !== have){ console.log("icons.css is stale: run node tools/build-icons.js"); process.exit(1); } process.exit(0); }
  if (process.argv.includes("--sheet")){ // a contact sheet of every icon, for a look
    const names = Object.keys(ICONS), cols = 10, s = 56;
    let out = "<svg xmlns='http://www.w3.org/2000/svg' width='" + cols * s * 2 + "' height='" + Math.ceil(names.length / cols) * s * 2 + "' style='background:#fff'>";
    names.forEach((n, i) => { out += "<g transform='translate(" + ((i % cols) * s * 2 + 20) + "," + (Math.floor(i / cols) * s * 2 + 10) + ") scale(2.6)'>" + svg(n).replace(HEAD, "<g fill='none' stroke='#16202B' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'>").replace(/#000/g, "#16202B").replace("</svg>", "</g>") + "</g><text x='" + ((i % cols) * s * 2 + 10) + "' y='" + (Math.floor(i / cols) * s * 2 + 92) + "' font-size='13' font-family='sans-serif'>" + n + "</text>"; });
    process.stdout.write(out + "</svg>"); process.exit(0);
  }
  fs.writeFileSync(file, want);
}
module.exports = { ICONS };
