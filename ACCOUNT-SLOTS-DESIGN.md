# Account slots — design note (v2.13.0)

The owner approved a proper multi-account switcher on 19 Dec 2026: accounts
stay signed in side by side on one device, and switching is a tap, not
a fresh sign-in. Firebase Auth holds ONE current user per app
instance, so each account gets its own Firebase **app instance**
("slot"). This note maps every place that touches Firebase
initialisation today and how v2.13.0 changes it. It was written
BEFORE the code, and the code follows it.

## The slot model

- **Slot 0 = the default app instance** (`firebase.initializeApp(cfg)`
  with no name), exactly as before v2.13.0. Every existing session,
  sign-in and behaviour on slot 0 is untouched.
- **Slots 1–4** are named instances `"acct1"`…`"acct4"`, initialised
  from the same `window.FIREBASE_CONFIG`. Each has its own Auth (its
  own persistence namespace — sessions survive independently) and its
  own Realtime Database handle. Cap: **5 accounts per device**.
- **Registry (UI mirror only):** localStorage `tp_accounts` =
  `[{slot, email, uid, username, avatarId}]`, and `tp_active_slot`
  (absent = 0). Each slot's Auth state is the truth; the registry is
  reconciled at boot: the boot slot's entry is upserted from the live
  user + profile when signed in, and dropped when that slot's Auth
  reports signed-out. An upsert also dedupes by uid — an account
  lives in exactly one slot; the displaced slot is signed out.
- **Add-mode flag:** `tp_add_slot` in localStorage names the slot an
  in-progress "Add account" is signing into.

## Touchpoint map — before → after

### firebase-config.js
- Before: exports `window.FIREBASE_CONFIG` only.
- After: **unchanged.** Slots initialise from the same object.

### app-common.js (loaded by index, home, messages, settings, showdown, impostor)
- `RRG.init` was the ONLY binding site for hub pages:
  `firebase.initializeApp(cfg)` (default app, if none) →
  `RRG._db = firebase.database()`, `RRG._auth = firebase.auth()`.
- After: a slot layer sits in front of it —
  `rrgActiveSlot()`, `rrgBootSlot()` (on the sign-in page a pending
  `tp_add_slot` wins over the active slot; everywhere else the boot
  slot IS the active slot), and `rrgSlotApp(slot)` (returns the
  existing instance of that name or initialises it; slot 0 returns
  the default app, initialising it exactly as the old code did).
  `RRG.init` binds `RRG._app/_db/_auth` from the boot slot's app and
  records `RRG._slot`. For slot 0 the calls resolve to the identical
  default app, database and auth objects as before.
- The account cache (`rrgAccountCache`) becomes slot-keyed so a
  switch never paints the previous account's profile: slot 0 keeps
  the legacy key `rrgAccountCache` byte-for-byte; named slots use
  `rrgAccountCache_acct<N>`.
- `rrgSetPresence` already registers `onDisconnect` on the user's
  presence ref, so a switch (a page reload) marks the old account
  offline when its connection closes. No change.
- New surface: `RRG.accountsList()`, `RRG.refreshActiveAccountEntry()`,
  `RRG.beginAddAccount()`, `RRG.switchAccount(slot)`,
  `RRG.removeAccount(slot)`, `RRG.addSlot()`, and the shared row
  renderer `rrgAccountRowHTML(entry)` used by the profile panel.
- The profile panel's Account section gains, for signed-in players
  only, one tappable row per OTHER account on the device (avatar +
  name, `data-switch-slot`), under the existing actions. Rows are
  built by `rrgAccountRowHTML` so Settings and the panel can never
  drift apart in shape.

### index.html (sign-in page)
- Its `<head>` pre-paint bootstrap reads `rrgAccountCache` and
  redirects signed-in players home. After: it returns early when
  `tp_add_slot` is set (an add must never be bounced home by the
  ACTIVE account's cache), and otherwise reads the ACTIVE slot's
  cache key.
- After: when `tp_add_slot` is set, the page is in **add-mode** —
  it has booted the ADD slot's instance via `rrgBootSlot()`, so
  `RRG.sendLink`, `RRG.signInWithGoogle`, `RRG.completeEmailLink`
  and the profile flow all act on the add slot with no code changes
  inside them. Add-mode hides the guest path (button + note), shows
  an "Adding another account" bar with a Cancel (clears the flag,
  goes home), and on completion (signed in + complete profile)
  finalises: clear `tp_add_slot`, make the add slot active, go home.
- The v2.5.16 Google-linking flow in add-mode: `consumePendingGoogleLink`
  is SKIPPED (the stash belongs to slot 0's linking story; it is left
  untouched for slot 0's next ordinary sign-in). `resolveGoogleRedirect`
  still runs — a popup-blocked Google add surfaces its result through
  the add slot's Auth, which is what `RRG._auth` is in add-mode.
- Known shape (documented, not solved): an add-mode email link
  completes against the add slot only when opened in the browser
  that requested it (the flag is in that browser's localStorage).
  Opened elsewhere, the flag is absent and the link completes
  against the default/active slot exactly as before v2.13.0.

### home.html
- Its `<head>` pre-paint bootstrap reads the account cache. After:
  it reads the ACTIVE slot's cache key. Nothing else changes —
  everything else rides on `RRG`.

### settings.html
- No Firebase init of its own (rides on `RRG`). After: the Account
  panel gains "👥 Accounts on this device" — the registry list
  (avatar, name, email, Active marker, Switch + Remove per
  non-active account) and an "➕ Add account" button — rendered by
  `renderDeviceAccounts()` from `RRG.accountsList()` with the active
  entry refreshed from live data. The pre-existing email-link switch
  block stays (it serves the cross-device case) and is retitled
  "📧 Switch by email link" with a note that it REPLACES the active
  account, unlike Add account.

### origin.html (standalone — mirrored logic, per the shell discipline)
- It carries its own inline `FIREBASE_CONFIG` copy and
  `tpBootFirebase()` bound the default app; eight call sites used
  `firebase.auth()` / `firebase.database()` directly (achievement
  unlock write, theme pref write/read, tracker-pref write, panel
  sign-out, DM badge sync/attach, and the boot itself).
- After: `tpBootFirebase()` resolves the ACTIVE slot's app via a
  mirrored `tpSlotApp()` (Origin never runs add-mode — the sign-in
  page is index.html), stores it in `tpApp`, and the call sites go
  through mirrored `tpAuth()` / `tpDB()` helpers that resolve to
  that app. With slot 0 active these return the identical default
  app's services as before. `firebase.database.ServerValue` is a
  namespace static and stays as written.
- Its mirrored profile panel gains the same other-account rows as
  the hub panel (same `rrgAccountRowHTML` shape, mirrored as
  `tpAccountRowHTML`), wired to a mirrored `tpSwitchAccount(slot)`
  (set `tp_active_slot`, reload). Origin reads the registry from
  localStorage directly; hub boots reconcile it.

### impostor.html
- It initialised the default app itself in `impInit()` and bound
  `impState.db = firebase.database()` — under a named slot that
  database would carry the WRONG (or no) auth, and its per-player
  `reveals` writes would fail the rules.
- After: `impInit()` binds the boot slot's app via app-common's
  `rrgSlotApp(rrgBootSlot())` (impostor.html loads app-common.js),
  falling back to the old default-app lines if the helper is absent.

### showdown.html / messages.html
- No Firebase init of their own; both ride on `RRG._db`/`RRG._auth`.
  **Unchanged** — they inherit the slot binding from `RRG.init`.

### database.rules.json
- **Unchanged.** Auth is auth per instance; the rules see the same
  uids.

## Invariants

- No registry and no `tp_active_slot` ⇒ every boot, cache key,
  sign-in and write is the pre-v2.13.0 behaviour, object for object.
- Guest state and device prefs (`tp_theme`, music, sidebar) stay
  device-level and are not slot-keyed.
- Switching never signs anything out; removing a non-active account
  signs out only that slot; removing slot 0 remains the existing
  Sign out button.
