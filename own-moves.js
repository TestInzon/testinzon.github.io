/* own-moves.js · the move that only one's own character can do: the list of all ten, words and pictures and nothing else, so that any page can load it alone
   ─────────────────────────────────────────────────────────────────
   The owner, 29 Dec 2026: "It will be good if every avatar has a shstick of their own, not just birds and water dwellers"; 30 Dec: "Maybe a quirky villager can inform about what each avatar can do?
   As their specialty moves". One button does it for everybody, beside Jump (world-screen.js, X.second; Q on a computer). Races and jobs stay the same for all ten, and no place needs a certain one.
     TPOwnMoves.LIST        { kangaroo: { … }, … } by avatar id, in the order they are told
        who       the character's short id, as characters3d.js has it ("roo")        move   the move's own id ("spring")
        name      what the move is called            line    what it does, one sentence            button   the word on the button            each [EN, KO]
        how       how one does it: { touch: [EN, KO], keys: [EN, KO] }
        needs     what has to be there: "ground", "climb" (a tree or a wall), "air", "water", "friend", or "" for anywhere
        icon      the paths of a 24 by 24 line picture, as the buttons draw them (stroke, no fill)
        poses     what it looks like on a character that stands anywhere: [[pose, seconds, turns], …]; poses are those of characters3d.js and square-move.js (load square-move.js for the "mv…" ones),
                  turns: how often the whole body goes round meanwhile, forwards (+) or backwards (-)
        ready     false until it can be done in the world; whoever tells about the moves leaves those out
     TPOwnMoves.of(avatarId)            one of them, or null
     TPOwnMoves.did(avatarId, move)     somebody at this device has done theirs (square.js says so)          TPOwnMoves.when(fn) → stop      told of it: fn({ avatar, move, first }), first: never before on this device
   Checked by tests/check-v2-own-moves.js. */
(function(root){
"use strict";
var LIST = {
  kangaroo: { who: "roo", move: "spring", needs: "ground", name: ["Sky spring", "하늘 높이 뛰기"], button: ["Spring", "힘껏 뛰기"], line: ["Crouches down low, then springs higher than anybody else.", "몸을 낮게 웅크렸다가 누구보다 높이 뛰어올라요."],
    how: { touch: ["Hold Spring, then let go", "힘껏 뛰기를 꾹 눌렀다가 놓아요"], keys: ["Hold Q, then let go", "Q를 꾹 눌렀다가 놓아요"] }, icon: "<path d='M12 14V3.500M7.500 8L12 3.500 16.500 8'/><path d='M6 14.500h12M7.500 17.500h9M6 20.500h12'/>", poses: [["mvCrouch", .7, 0], ["mvSpring", .8, 0], ["mvDown", .4, 0]] },
  wallaby: { who: "wally", move: "zigzag", needs: "ground", name: ["Zigzag hops", "요리조리 뛰기"], button: ["Zigzag", "요리조리"], line: ["Bounces left and right at full speed, even straight up steep rock.", "왼쪽 오른쪽으로 쌩쌩 뛰고, 가파른 바위도 뛰어 올라가요."],
    how: { touch: ["Hold Zigzag while you run", "달리면서 요리조리를 눌러요"], keys: ["Hold Q while you run", "달리면서 Q를 눌러요"] }, icon: "<path d='M4 19l5-6 3 4 4-8 2.500 3.500'/><path d='M15.500 5.500L19.500 4l.8 4.200'/>", poses: [["mvHopL", .24, 0], ["mvHopR", .24, 0], ["mvHopL", .24, 0], ["mvHopR", .24, 0]] },
  koala: { who: "koda", move: "scramble", needs: "climb", name: ["Tree racer", "나무 타기 선수"], button: ["Climb", "오르기"], line: ["Races up trees and walls, then naps in the branches.", "나무와 벽을 순식간에 오르고, 나뭇가지 위에서 낮잠을 자요."],
    how: { touch: ["Press Climb beside a tree or a wall. Up in a tree it says Nap", "나무나 벽 옆에서 오르기를 눌러요. 나무 위에서는 낮잠으로 바뀌어요"], keys: ["Press Q beside a tree or a wall, and again up in the tree for a nap", "나무나 벽 옆에서 Q를 눌러요. 나무 위에서 또 누르면 낮잠을 자요"] }, icon: "<path d='M12 21v-8'/><path d='M12 13.500c-4.500 0-7-2.200-7-5S8 3.500 12 3.500s7 2.200 7 5-2.500 5-7 5z'/><path d='M9.500 10L12 7.500 14.500 10'/>", poses: [["mvClimb", 1.2, 0], ["mvNap", 2.2, 0]] },
  wombat: { who: "wommy", move: "dig", needs: "ground", name: ["Tunnel digger", "땅굴 파기"], button: ["Dig", "땅 파기"], line: ["Digs in and pops up somewhere else. On the run it rolls along in a ball.", "땅속으로 쏙 들어가 다른 곳에서 나와요. 달릴 때는 공처럼 데굴데굴 굴러가요."],
    how: { touch: ["Hold Dig and steer. Press it on the run to roll", "땅 파기를 누른 채 방향을 잡아요. 달리다가 누르면 굴러요"], keys: ["Hold Q and steer. Press it on the run to roll", "Q를 누른 채 방향을 잡아요. 달리다가 누르면 굴러요"] }, icon: "<path d='M2.500 17.500h4.200c.6-4 2.500-6 5.300-6s4.700 2 5.300 6h4.200'/><path d='M9 17.500c.3-1.800 1.300-2.800 3-2.800s2.700 1 3 2.800'/><path d='M7 8.500L5.500 6M12 7.500v-3M17 8.500L18.500 6'/>", poses: [["mvDig", .6, 0], ["mvBall", .8, 2], ["mvUp", .4, 0]] },
  cockatoo: { who: "koki", move: "loop", needs: "air", name: ["Loop the loop", "공중돌기"], button: ["Fly", "날기"], line: ["Flies a whole loop with the crest up.", "볏을 활짝 세우고 하늘에서 한 바퀴 돌아요."],
    how: { touch: ["Tap Fly twice in the air", "하늘에서 날기를 두 번 톡톡 눌러요"], keys: ["Press Q twice in the air", "하늘에서 Q를 두 번 눌러요"] }, icon: "<path d='M4 18.500h8a6 6 0 1 0-6-6c0 3.300 3 6 7 6h7'/><path d='M17.500 16l2.700 2.500-2.700 2.500'/>", poses: [["mvLeap", .3, 0], ["mvLeap", .9, -1], ["mvDown", .3, 0]] },
  kookaburra: { who: "kiki", move: "swoop", needs: "air", name: ["Swoop and laugh", "쌩 내려오며 깔깔"], button: ["Fly", "날기"], line: ["Swoops down fast, sweeps up again and laughs out loud.", "빠르게 내려왔다가 휙 올라가며 크게 웃어요."],
    how: { touch: ["Tap Fly twice in the air", "하늘에서 날기를 두 번 톡톡 눌러요"], keys: ["Press Q twice in the air", "하늘에서 Q를 두 번 눌러요"] }, icon: "<path d='M3 5c2.500 9 6 13 10 13 3.500 0 6-3 7.500-8'/><path d='M17.300 11.500L20.700 9.700l1 3.700'/>", poses: [["mvSwoop", .7, 0], ["mvUp", .4, 0], ["mvLaugh", 1.4, 0]] },
  magpie: { who: "maggie", move: "glide", needs: "air", name: ["Singing glide", "노래하며 활공"], button: ["Fly", "날기"], line: ["Glides on and on without a beat, singing on the way.", "날갯짓 없이 노래하며 가장 멀리 미끄러져 날아요."],
    how: { touch: ["Tap Fly twice in the air", "하늘에서 날기를 두 번 톡톡 눌러요"], keys: ["Press Q twice in the air", "하늘에서 Q를 두 번 눌러요"] }, icon: "<path d='M2.500 13.500c4-3.500 7.500-3.500 9.500 0 2-3.500 5.500-3.500 9.500 0'/><path d='M14.500 7.800V3.500l4-1v4.300'/><circle cx='13.200' cy='7.800' r='1.300'/><circle cx='17.200' cy='6.800' r='1.300'/>", poses: [["mvGlide", 2.4, 0]] },
  dolphin: { who: "finn", move: "flips", needs: "water", name: ["Somersault leap", "공중제비 점프"], button: ["Flip", "공중제비"], line: ["Shoots out of the water and turns somersaults in the air.", "물 위로 솟구쳐 공중에서 빙글빙글 돌아요."],
    how: { touch: ["Press Flip while you swim", "헤엄치면서 공중제비를 눌러요"], keys: ["Press Q while you swim", "헤엄치면서 Q를 눌러요"] }, icon: "<path d='M3 19.500c1.500-1.200 3-1.200 4.500 0s3 1.200 4.500 0 3-1.200 4.500 0 3 1.200 4.500 0'/><path d='M6 14.500a6.300 6.300 0 1 1 11.500-.5'/><path d='M14.700 12.800l2.900 1.500 1.500-2.900'/>", poses: [["mvDart", .4, 0], ["mvTuck", .9, 2], ["mvLeap", .4, 0]] },
  turtle: { who: "lumi", move: "carry", needs: "friend", name: ["Shell ride", "등딱지 태워 주기"], button: ["Hop on", "태워 주기"], line: ["Carries a friend on the shell, on land and in the water.", "친구를 등딱지에 태우고 땅에서도 물에서도 다녀요."],
    how: { touch: ["Press Hop on beside a friend. They get on with their own button", "친구 옆에서 태워 주기를 눌러요. 친구가 버튼을 누르면 올라타요"], keys: ["Press Q beside a friend. They get on with their own button", "친구 옆에서 Q를 눌러요. 친구가 버튼을 누르면 올라타요"] }, icon: "<path d='M4 17.500c0-4.500 3.300-7 8-7s8 2.500 8 7z'/><path d='M9 17.500l1.500-7M15 17.500l-1.500-7'/><circle cx='12' cy='5' r='2.300'/>", poses: [["mvCarry", 2, 0]] },
  platypus: { who: "paddy", move: "sense", needs: "", name: ["Secret sense", "비밀 감각"], button: ["Sense", "감지하기"], line: ["Feels fish and hidden things nearby, even under water.", "가까이 있는 물고기와 숨은 것을 물속에서도 느껴요."],
    how: { touch: ["Press Sense and look where it glows", "감지하기를 누르고 빛나는 곳을 봐요"], keys: ["Press Q and look where it glows", "Q를 누르고 빛나는 곳을 봐요"] }, icon: "<circle cx='12' cy='12' r='2'/><path d='M7.800 16.200a6 6 0 0 1 0-8.400M16.200 7.800a6 6 0 0 1 0 8.400M5 19a10 10 0 0 1 0-14M19 5a10 10 0 0 1 0 14'/>", poses: [["mvSense", 1.6, 0]] }
};
var READY = "kangaroo wallaby koala wombat cockatoo kookaburra magpie dolphin", KEY = "tp_own_moves", L = [];      /* what can be done already, by avatar id, with spaces between */
Object.keys(LIST).forEach(function(k){ LIST[k].avatar = k; LIST[k].ready = (" " + READY + " ").indexOf(" " + k + " ") >= 0; });
function known(){ try { return String(root.localStorage.getItem(KEY) || "").split(" "); } catch(e){ return []; } }
root.TPOwnMoves = { LIST: LIST, of: function(a){ return LIST[a] || null; },
  did: function(a, move){ var K = known(), first = K.indexOf(a) < 0; if (first){ try { root.localStorage.setItem(KEY, K.concat(a).filter(Boolean).join(" ")); } catch(e){} } L.slice().forEach(function(f){ try { f({ avatar: a, move: move || (LIST[a] || {}).move, first: first }); } catch(e){} }); },
  when: function(f){ L.push(f); return function(){ L = L.filter(function(g){ return g !== f; }); }; } };
if (typeof module === "object" && module.exports) module.exports = root.TPOwnMoves;
})(typeof window !== "undefined" ? window : globalThis);
