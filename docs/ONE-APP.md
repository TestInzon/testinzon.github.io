# The site as one app (one-app.js)

The owner, 26 December 2026: "make it so that the game runs like a seamless app instead of separate webpages".

One page stays open from the first tap to the last and holds a frame. Every page of the site is still its own file and runs in
that frame exactly as it runs by itself. Going somewhere: the next page is made ready out of sight, then the two change places.

You can go on writing pages as before. What to know:

## Always
1. **A new page** gets `<script src="one-app.js?v=...">` right before `keyboard.js`, and its name in `PAGES` in one-app.js. If it has to stay outside (Google's sign-in, the page an email opens), put it in `OUTSIDE` in tests/check-v2-one-app.js with the reason.
2. **Go to a page** with a plain link, `rrgGo(url)` or `location.href = url`. All three work inside and outside.
3. **Nothing at the start of a page may reach out before the page is shown.** A page can be made ready long before somebody sees it, or for nothing. While `document.prerendering` is true: no Firebase, no count, no sound, no film, nothing written that says "I'm here". RRG.init waits by itself. For anything else: do it on `prerenderingchange`. (`document.hidden` is true as well, and `requestAnimationFrame` waits.)
4. **Say goodbye on `pagehide`**, never on `unload`. Inside, a page that is left hears beforeunload, pageswap, pagehide and visibilitychange, in this order, then its connection is closed, then it is gone with all its timers, listeners and 3D.
5. **Something that has to go on from page to page** (today: the speaker and the tune) lives in `TPStay`, the one place that stays. Hand it over with `TPStay.hand(fn)`. Never start music with an AudioContext or an Audio of your own: use sfx.js and music.js.
   Hand over what belongs to the speaker, never an object, a function or a listener of your page: one of them kept outside keeps the whole page in memory. Take your listeners off what stays (tests/one-app.mjs, `long`, finds it).
6. **`window.top`, `window.parent`, `history.length`** mean something else inside. Don't use them.
7. `position: fixed`, `100vh`, `innerWidth`, the keyboard, `localStorage`, `sessionStorage`, back and forward (`history.pushState`, `popstate`), CloseWatcher and `location.reload()` work as always.

## The switch
`ON` at the top of one-app.js: `"all"`, `"ask"` or `"off"`. One push. Whoever is inside comes out at the next page.
iPhones and iPads keep the separate pages, also at `"all"`, until somebody has tried it on a real one with `?one=1`: they don't shorten a page for the keyboard, and only the page outside would hear of it.
On one device: open any address with `?one=1` (inside) or `?one=0` (separate pages).
If the frame can't open, that tab goes on with the separate pages by itself.

## Checks
- `node tests/check-v2-one-app.js` reads the pages and says at once if a new page or script would break it.
- `node tests/one-app.mjs` plays it in a browser.
- Checks of ours on their own computer (127.0.0.1) see the separate pages, so nothing changes for them. On Test our browser is inside like everybody. To run one inside: set localStorage `tp_one` to "1" first and talk to the frame `TPOne.now().f`.

## The first picture, and nothing twice (30 Dec 2026)

- The page that stays has the ground of the page inside: its theme, and the blue at the top where the page has one (`GRAND` in one-app.js: a new page with `body.grand` goes in there).
- The page inside is shown once it is whole (`first`). A page by itself, as on an iPhone, waits the same way (`hold`), 2.5 seconds at most.
- `html.came`: this page was open in this tab before, so nothing fades in a second time. A new entrance animation goes into that line in app.css.
- Whatever is drawn while a page opens, or again at a word from the account, goes through `RRG.draw(element, html, made)`: the same elements stay and only what differs changes. Never `innerHTML` there.
- What the device knew the last time stands there at once (`RRG.friendsNow`, `tp_today` in review.js), for the account in the bar only (`RRG.bootOwner()`).
- `node tests/loading.mjs [page] film` opens a page and loads it again, and looks at every picture.
