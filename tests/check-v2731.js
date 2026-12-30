// check-v2731 — the Account page is its own page (v2.73.1).
// The owner, 23 Dec 2026: "put the Accounts page separate from Settings".
// Approved layout: reached from the player's picture (profile panel),
// with a link from Settings; it holds who you are signed in as, what
// follows you across devices, online status (the shared picker, once
// present), accounts on this device (add / switch / remove), password
// (v2.119.0), sign out, and delete account at the bottom. Settings
// keeps appearance, music, sound, privacy and notifications.
// Fails if: a section is missing or out of order; Settings still holds
// an account control; any link still points at settings.html#account;
// the profile panels (hub + Origin) don't reach the page; a new string
// lacks English or Korean; a data-i18n key on the page has no string;
// the page loads a different script set or version from Settings.
// node tests/check-v2731.js
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
let pass = 0, fail = 0;
function check(n, ok){ if (ok) pass++; else { fail++; console.log("FAIL  " + n); } }
const acc = read("account.html"), set = read("settings.html"), app = read("app-common.js"), org = read("origin.html");

// The page and its order.
const order = ['id="youPanel"', 'id="statusPanel"', 'id="accounts"', 'id="signOutPanel"', 'id="delete"'].map(k => acc.indexOf(k));
check("Account page has every section", order.every(i => i > 0));
check("sections run: signed in, online status, accounts, sign out, delete last", order.every((v, i) => i === 0 || v > order[i - 1]));
check("signed-in sections wait for the account (hidden until known)", /<div id="acctMain" class="cols hidden">/.test(acc) && acc.indexOf('id="acctMain"') < order[0]);
check("v2.73.2: signed-in sections paint at once from the device's account list (no blank page)", /function renderFromDeviceList\(\)[\s\S]{0,400}rrgActiveSlot\(\)[\s\S]{0,400}\$\("acctMain"\)\.classList\.remove\("hidden"\)/.test(acc) && acc.indexOf("renderFromDeviceList();\nRRG.init();") > 0);
check("v2.75.1: the sections show before the shared scripts load", (function(){ const i = acc.indexOf('document.getElementById("acctMain").classList.remove("hidden")'); return i > 0 && i < acc.indexOf('<script src="firebase-config.js'); })());
check("v2.73.2: delete is its own danger panel, last", /<div class="panel panel-danger" id="delete">/.test(acc) && /\.panel\.panel-danger\{/.test(read("app.css")));
check("guest and accounts-off notes exist", /id="acctGuestPanel"/.test(acc) && /id="acctOffPanel"/.test(acc));
["signOutBtn", "deleteBtn", "deleteConfirmInput", "addAccountBtn", "deviceAccountsList", "pwPanelForm", "pwPanelMailBtn", "acctEmailText"].forEach(id => {
  check("Account page has #" + id + " and wires it", acc.indexOf('id="' + id + '"') > 0 && acc.indexOf('$("' + id + '")') > 0);
  check("Settings no longer has #" + id, set.indexOf('id="' + id + '"') === -1 && set.indexOf('$("' + id + '")') === -1);
});
check("what follows you across devices is on the Account page", /data-i18n="set\.followNote"/.test(acc) && !/set\.followNote/.test(set));

// Online status: the shared picker, mounted when present; never an empty box.
// v2.89.0: it stands from the first paint, so nothing below it moves.
check("status panel stands from the start", /<div class="panel" id="statusPanel">/.test(acc));
check("the shared picker mounts before and after the account loads", /window\.TPStatusPicker/.test(acc) && /p\.mount\(mount, "account"\)/.test(acc) && (acc.match(/^    mountStatusPicker\(\);/gm) || []).length === 2);

// Settings keeps its own panels and points to the page.
["appearancePanel", "musicSettingsPanel", "sfxPanel", "privacyPanel", "notifyPanel"].forEach(id => check("Settings keeps #" + id, set.indexOf('id="' + id + '"') > 0));
check("Settings links to the Account page", /id="openAccountBtn"/.test(set) && /\$\("openAccountBtn"\)\.addEventListener\("click", function\(\)\{ rrgGo\("account\.html", true\); \}\)/.test(set));
check("old settings.html#account links go to the accounts list before paint", /window\.location\.hash === "#account"\) window\.location\.replace\("account\.html#accounts"\)/.test(set) && set.indexOf("#account\") window.location.replace") < set.indexOf("<body"));

// No stale links anywhere.
const stale = fs.readdirSync(root).filter(f => /\.(html|js)$/.test(f)).filter(f => /settings\.html#account|HUB_SETTINGS \+ '#account'/.test(read(f).split("\n").filter(l => !/^\s*\/\//.test(l)).join("\n")));
check("nothing links to settings.html#account any more" + (stale.length ? " (" + stale.join(", ") + ")" : ""), !stale.length);

// The picture's panel reaches it — hub and Origin alike.
check("hub panel: Account page and Add / switch (accounts list)",
  /href="account\.html">' \+ rrgLabel\("panel\.accountPage"\)/.test(app) && /href="account\.html#accounts">' \+ rrgLabel\("panel\.addSwitch"\)/.test(app));
check("Origin panel mirrors it", /var HUB_ACCOUNT = HUB \+ "account\.html";/.test(org) && /HUB_ACCOUNT \+ '">' \+ tpLabel\("panel\.accountPage"\)/.test(org) && /HUB_ACCOUNT \+ '#accounts">' \+ tpLabel\("panel\.addSwitch"\)/.test(org));
// The owner, 26 Dec 2026: "remove Delete Account from top right pills modal (it exists elsewhere anywhere right)". It ends an
// account, so it stands in one place only, the Account page, for everybody signed in, with a password or with Google.
const whole = fs.readdirSync(root).filter(f => /\.(html|js|css)$/.test(f)), other = whole.filter(f => /panel\.delete|pp-danger|account\.html#delete|HUB_ACCOUNT \+ '#delete/.test(read(f)));
check("no window, menu or page links to deleting the account" + (other.length ? " (" + other.join(", ") + ")" : ""), !other.length);
const holders = whole.filter(f => /"set\.deleteBtn"/.test(read(f)) && f.endsWith(".html")), main = acc.slice(acc.indexOf('id="acctMain"')), danger = main.indexOf('id="delete"');
check("the button to delete an account stands on the Account page alone: " + holders.join(", "), holders.join() === "account.html" && danger > 0 && /id="deleteBtn" class="danger"/.test(main) && !/\$\("delete"\)|getElementById\("delete"\)/.test(acc));
check("Settings leads there too", /id="openAccountBtn"/.test(set) && /"openAccountBtn"\)\.addEventListener\("click", function\(\)\{ rrgGo\("account\.html", true\); \}\)/.test(set));
check("the page has its own page name and preloads", /if \(\/account\\\.html\$\/\.test\(p\)\) return "account";/.test(app) && /PRELOAD_PAGES = \[[^\]]*"account\.html"/.test(app));

// Strings: every key the page uses exists; the new ones in English and Korean.
const keys = [...acc.matchAll(/data-i18n(?:-html)?="([^"]+)"/g)].map(m => m[1]).concat([...set.matchAll(/data-i18n="(set\.(?:accountMoved|openAccount))"/g)].map(m => m[1]));
const missing = [...new Set(keys)].filter(k => app.indexOf('"' + k + '":') === -1);
check("every data-i18n key on the page has a string" + (missing.length ? " (" + missing.join(", ") + ")" : ""), !missing.length);
const fresh = ["panel.accountPage", "set.accountMoved", "set.openAccount", "acct.pageTitle", "acct.youH", "acct.statusH", "acct.signOutH", "acct.signOutNote", "acct.off"];
fresh.forEach(k => {
  const m = new RegExp('"' + k.replace(/\./g, "\\.") + '":\\s*\\{ en: "([^"]+)", ko: "([^"]+)" \\}').exec(app);
  check(k + " has English and Korean", !!m && /[\uac00-\ud7a3]/.test(m[2]));
});
check("Origin knows panel.accountPage in both languages", /"panel\.accountPage": \{ en: "Account page", ko: "계정 페이지" \}/.test(org));

// Same shell as Settings: the same shared files at the same version.
const assets = s => [...s.matchAll(/(?:src|href)="([a-z0-9-]+\.(?:js|css))\?v=([0-9.]+)"/g)].map(m => m[1] + "@" + m[2]).sort().join(",");
check("the page loads the same shared files and version as Settings", assets(acc) === assets(set.replace(/<(?:script src="music\.js|script src="world-songs\.js|script src="report\.js|script src="download\.js|script src="smooth\.js|link rel="stylesheet" href="report\.css|script src="backdrop(?:-view)?\.js|link rel="stylesheet" href="backdrop(?:-view)?\.css)[^>]*>/g, "")));
check("no emoji labels on the page (drawn icons only)", !/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u.test(acc.replace(/<!--[\s\S]*?-->/g, "")));
console.log("check-v2731: " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
