// icons.js (v2.67.0) — which label carries which drawn icon.
// The icons themselves are in icons.css (tools/build-icons.js). Labels
// never carry emoji: each device draws emoji its own way (Apple's 📅
// always reads "Jul 17"), and the owner chose a glossy look without them.
// A string key listed here gets its icon in front of its text wherever
// the page paints it through data-i18n / data-i18n-html (app-common's
// rrgApplyI18n, Origin's tpApplyI18n) or TPIcons.label(). English and
// Korean share the key, so both languages carry the same icon.
(function(){
  var KEY = {
    // shell, profile panel, settings
    "panel.settings": "gear", "panel.house": "garage", "panel.gameMusic": "music", "panel.account": "user", "panel.signin": "key",
    "panel.signout": "signout", "panel.addSwitch": "plus", "panel.accountPage": "user",
    "theme.section": "contrast", "theme.light": "sun", "theme.dark": "moon", "theme.auto": "contrast", "lang.section": "globe",
    "ach.title": "medal", "set.appearanceH": "contrast", "set.hsH": "phone", "set.musicH": "music", "set.sfxH": "sound", "set.hbH": "help", "bd.h": "picture", "house.title": "garage", "set.stop": "stop",
    "set.privacyH": "chart", "set.versesT": "book", "set.wordsT": "search", "set.achT": "medal",
    "set.statusT": "online", "set.blockedT": "shield", "set.notifyH": "bell", "set.notifyT": "bell",
    "set.accountH": "user", "set.reportH": "flag", "panel.admin": "shield", "acct.youH": "key", "acct.statusH": "online", "status.section": "online", "fo.title": "users", "fo.all": "users", "fo.invite": "plus", "fo.addFriend": "plus", "acct.signOutH": "signout", "set.openAccount": "user", "set.devicesH": "users", "set.addAccount": "plus",
    "set.dangerH": "warn", "set.deleteBtn": "trash",
    // sign-in
    "signin.benefit1": "chart", "signin.benefit2": "book", "signin.benefit3": "users", "signin.benefit4": "star",
    "pw.resetBtn": "mail", "pw.panelH": "lock", "pw.setBtn": "lock", "pw.changeBtn": "lock", "signin.goHome": "home",
    // Home, Friends, Profile
    "home.studyH": "book", "home.gamesH": "gamepad", "home.openOrigin": "book", "home.whereGo": "search", "home.play": "play", "home.profileH": "user",
    "home.signOut": "signout", "home.settings": "gear", "home.saveProfile": "save", "home.statsH": "chart",
    "home.invitesH": "gamepad", "home.friendsH": "users", "home.sendRequest": "send", "fl.share": "share", "fl.shareLink": "share", "fl.copyLink": "copy", "fl.copyCode": "copy", "add.btn": "userplus", "add.toFriends": "users", "home.requestsLabel": "inbox",
    "home.sentLabel": "outbox", "home.statGames": "gamepad", "home.statWins": "trophy", "home.statBest": "star",
    "home.statAvg": "trend", "home.statWords": "letters", "home.inviteToGame": "gamepad", "home.viewProfile": "user", "fp.visit": "garage", "fr.cheer": "heart",
    "home.removeFriend": "trash", "home.pickShowdown": "gamepad", "home.pickImpostor": "mask", "home.pickStamp": "stamp",
    "home.requestsCount": "inbox", "home.sentCount": "outbox",
    "profile.title": "user", "photos.title": "picture", "profile.editMode": "pencil", "profile.changeChar": "repeat", "profile.cementH": "star",
    "trackers.verses": "book", "trackers.holding": "shield", "trackers.words": "search", "home.guestCounters": "book", "game.playNow": "play", "set.preview": "play",
    // Fast & Victorious and Stamp the Word
    "sd.chosenPassage": "book", "sd.randomDraw": "dice", "sd.mpH": "users", "sd.createMatch": "plus", "sd.joinWithCode": "key",
    "sd.lobbyH": "users", "sd.sessionBoard": "trophy", "sd.addBot": "bot", "sd.startMatch": "play", "sd.inviteFriends": "userplus",
    "sd.sendInvites": "send", "sd.leaderboardH": "trophy", "sd.hidePre": "eyeoff", "sd.gradeMe": "check", "sd.peek": "eye",
    "sd.previewPassage": "eye", "sd.tryAgain": "repeat", "sd.retryRound": "repeat", "sd.retryAll": "restart", "sd.playAgain": "restart", "rd.btn": "check", "rd.toLobby": "users", "sd.changeVerses": "book", "sd.changePassage": "pencil",
    "sd.chooseMusic": "music", "sd.guestSetupH": "user", "sd.waitingTitle": "hourglass", "sd.raceH": "flag", "gh.switch": "flag",
    "sd.endRound": "stop", "sd.closeGame": "x", "fr.accept": "check", "fr.decline": "x", "sd.leaveGame": "signout", "sd.roundsSetting": "repeat",
    "sd.liveCounterT": "chart", "sd.recapH": "trophy", "sd.gameRecapH": "trophy",
    "st.mpH": "users", "st.settingsH": "gear", "st.hidePre": "eyeoff", "st.lenLabel": "clock", "st.timeSoFar": "clock", "st.roundsLabel": "repeat",
    "st.matchBoard": "trophy", "st.standingsH": "trophy", "st.recapH": "trophy", "st.gameRecapH": "trophy",
    // Impostor
    "imp.setupH": "mask", "imp.createRoom": "plus", "imp.sessionTally": "trophy",
    "imp.hideCard": "eyeoff", "imp.showCard": "eye", "imp.cluesH": "pencil", "imp.voteH": "vote",
    "imp.again": "play",
    // Origin
    "org.sealedBtn": "heart",
    // bot levels keep their colour as a drawn dot
    "sd.botEasy": "dot-green", "sd.botMedium": "dot-amber", "sd.botHard": "dot-red",
    "sd.botBadge.easy": "dot-green", "sd.botBadge.medium": "dot-amber", "sd.botBadge.hard": "dot-red"
  };
  // "dot-green" is the dot icon in a colour; any other name is one icon.
  function html(name){
    var n = String(name).replace(/[^a-z0-9-]/g, ""), m = n.match(/^dot-(green|amber|orange|red|gold)$/);
    return '<span class="tp-ic ' + (m ? "tp-ic-dot tp-c-" + m[1] : "tp-ic-" + n) + '" aria-hidden="true"></span>';
  }
  // Puts the key's icon in front of an element's freshly painted text.
  function decorate(el, key){
    var n = KEY[key];
    if (!n || !el || !el.insertAdjacentHTML) return;
    var f = el.firstElementChild;
    if (f && f.classList && f.classList.contains("tp-ic")) return;
    el.insertAdjacentHTML("afterbegin", html(n));
  }
  // Drawn badge art (badges/<art>.svg, built by tools/build-badges.js) for
  // achievements and Fast & Victorious titles. alt is empty: the name
  // always stands beside the picture, so a reader hears it once.
  var BADGE_V = "2.91.0";
  function badge(art, cls){
    var a = String(art || "").replace(/[^A-Za-z0-9_]/g, "");
    if (!a) return "";
    return '<img class="tp-badge' + (cls ? " " + String(cls).replace(/[^a-z0-9 -]/g, "") : "") + '" src="badges/' + a + '.svg?v=' + BADGE_V + '" alt="" width="128" height="128" decoding="async" draggable="false">';
  }
  window.TPIcons = { KEY: KEY, html: html, decorate: decorate, badge: badge, forKey: function(k){ return KEY[k] || null; } };
})();
