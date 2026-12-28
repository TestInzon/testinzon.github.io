// clip-allow.js — what may touch, how deep and why (clip.mjs). The first rule that fits counts; everything else may go 0.03 deep (somebody is
// about 1.9 high, so that is less than two hundredths of them). A new allowance: look at the place enlarged first, from the side too; name the two
// parts as narrowly as you can, write the depth that looks right and the reason. Never a whole piece let off, never more than what is there now.
const ARM = "^(hand|forearm|arm)[LR]$", BODY = "^(trunk|neck|head|jaw)$";
export const ALLOW = [
  /* air under what somebody wears: how far it may stand off (seats in clip-kit.mjs); these come first */
  { a: "^stands off$", who: "wally", b: "^own$", deep: .012, why: "the wattle is pressed into the corner between ear and head" },
  { a: "^stands off$", b: "^ear piece koala-sign$", deep: .030, why: "a sign swings on its string, and the string hangs over the ear" },
  { a: "^stands off$", b: "^ear piece turtle-snail$", deep: .019, why: "a snail with a round house stands on its narrow foot" },
  { a: "^stands off$", who: "finn", b: "^own$", say: "^dolphin-lifevest", deep: .043, why: "the neckerchief lies over the collar of the life vest" },
  { a: "^stands off$", b: "^ear piece ", deep: .016, why: "a flower, a pin or a pencil touches with its middle" },
  { a: "^stands off$", who: "koda", b: "^own$", deep: .058, why: "the wide brim of a bucket hat is cut open round big ears" },
  { a: "^stands off$", who: "maggie", b: "^head piece magpie-paperhat$", deep: .052, why: "a folded paper hat is long and narrow, a head is round: it touches in front and behind" },
  { a: "^stands off$", deep: .034, why: "a brim or a cord with a little room, less than the thickness of a finger", b: "." },
  /* one character, one place: these come first */
  { s: "helper", a: "^(foot|leg|tail)$", b: "^ground$", deep: .12, why: "a sole rolls over its toes as somebody walks, dances or lands; looked at from the side at foot height, on the village's stones they stand on top" },
  { s: "helper", a: "^lantern$", b: "^off the hand$", deep: .036, why: "between two poses the fingers open for a moment before the ring lies in them again" },
  { s: "helper", a: "^handL$", b: "^lantern$", deep: .07, why: "the hand closes round the ring of its lantern, and nothing but the ring" },
  { s: "helper", a: "^(hand|forearm)[LR]$", b: " (hand|forearm)[LR]$", deep: .085, why: "a high five: two soft palms press against each other" },
  { s: "helper", a: "^(hand|forearm)[LR]$", b: "^(head|trunk)$", say: "(dance|high five)$", deep: .185, why: "claps and crawl strokes of the dance pass cheek and tummy, as in the garage" },
  { s: "helper", a: "^(tail|foot|leg)$", b: " (tail|foot|leg)$", deep: .125, why: "a long tail brushes a foot for a moment as somebody turns beside a friend" },
  { s: "helper", who: "kiki", a: "^(hand|forearm)[LR]$", b: "^(head|crest)$", say: "in the photo$", deep: .18, why: "a wing raised for the photo goes along the crest" },
  { s: "helper", a: "^(trunk|foot|leg|tail)$", b: "^lantern( glass)?$", deep: .068, why: "somebody with a wide shell or long feet turns: the lantern swings against them for a moment and off again" },
  { s: "helper", a: "^(hand|forearm)[LR]$", b: " arm[LR]$", say: "dance$", deep: .04, why: "fingertips brush in a dance side by side" },
  { s: "helper", a: "^arm[LR]$", b: " arm[LR]$", say: "high five$", deep: .04, why: "two broad wings side by side" },
  { s: "helper", who: "maggie", a: "^hand[LR]$", b: "^tail$", deep: .12, why: "the tips of the wings brush the long tail as Maggie walks" },
  { s: "helper", who: "roo|wally", a: "^hand[LR]$", b: "^(leg|trunk)$", deep: .2, why: "short arms resting on round hips, a little deeper as they swing" },
  { s: "impostor|podium", a: "^head$", b: "^clothes on the head$", deep: .3, why: "a cap and a roll are closed bodies: their lower half is in the head. That none sinks in too far is measured by check-v25200" },
  { s: "impostor|podium", who: "wommy", a: "^ear$", b: "^clothes on the head$", deep: .17, why: "the same cap goes round the root of an ear; its edge keeps clear (check-v25200)" },
  { s: "impostor", say: ", (stand|stays|leave),", a: "^(foot|leg|tail)$", b: "^(place|ground)", deep: .13, why: "on the way up and down the steps of the stand a sole passes the edge of a step for a moment" },
  { s: "impostor|podium", who: "koda", a: "^ear$", b: "^clothes on the head$", deep: .09, why: "big round ears come out through the openings of a hat and touch the hem when the head turns" },
  { s: "impostor|podium", who: "koda", a: ARM, b: "^clothes on the head$", deep: .085, why: "a hand goes up to the round glasses, which lie wide on a broad head" },
  { s: "impostor|podium", a: ARM, b: "^clothes on the head$", deep: .07, why: "a hand goes up to the brim" },
  { s: "impostor", a: "^foot$", b: "^place", deep: .055, why: "feet rest against the stool" },
  { s: "home|race", who: "paddy", a: "^(head|jaw|trunk)$", b: "^clothes on the chest$", deep: .30, why: "lying in the glider the platypus lays the big cheeks over the collar of the flying jacket" },
  { s: "home", a: "^feet above the ground$", say: "cheering", deep: .045, why: "a small hop for joy, three centimetres" },
  { s: "home", who: "koda|koki", a: "^(ear|crest)$", b: "^vehicle glider$", say: "^the pose .* on the glider", deep: .05, why: "one moment as a somersault begins straight after another one: a soft ear or a feather brushes the frame" },
  { s: "home", who: "koda", a: "^ear$", b: "^vehicle glider$", deep: .035, why: "the frame runs close behind a big round ear" },
  { s: "home", who: "lumi", a: "^clothes on the chest$", b: "^vehicle glider$", say: "^the pose .* on the glider", deep: .035, why: "the jacket against the straps that hold it up" },
  { s: "home|race", who: "roo|koda|kiki|wally", a: "^(leg|trunk|tail)$", b: "^clothes on the chest$", deep: .21, why: "round hips lie over the lower edge of the flying jacket" },
  { who: "paddy", a: "^(hand|forearm)[LR]$", b: "^trunk$", deep: .16, why: "short arms resting on a round tummy" },
  { who: "kiki", a: "^crest$", b: "^(head|head piece .*)$", deep: .08, why: "the soft crest is folded under a hat" },
  { who: "maggie", a: "^ear$", b: "^(head|ear|ear piece .*)$", deep: .06, why: "a ticket is stuck in the feathers beside the head" },
  { s: "podium", who: "paddy", a: "^(foot( in the ground)?|leg|tail)$", b: "^(ground|podium|stage)", deep: .082, why: "Paddy's dance: he drums the floor with a flat, soft tail and stamps with webbed feet" },
  { s: "podium", who: "finn", a: "^tail$", b: "^(ground|podium|stage)", deep: .078, why: "Finn lands from a backflip on his tail, and it bends" },
  { s: "podium", who: "maggie", a: "^(arm|forearm|hand)[LR]$", b: "^(ground|podium|stage)", deep: .046, why: "Maggie's deep bow: the wing feathers brush the floor for a moment" },
  { s: "podium", a: "^(foot( in the ground)?|leg|tail)$", b: "^(ground|podium|stage)", deep: .062, why: "whoever lands from a jump goes down in the knees, and soft soles give way" },
  { s: "impostor", who: "paddy", a: "^(head|jaw)$", b: "^place", deep: .04, why: "a long bill bent over the card and the pencil" },
  /* what is worn lies on somebody: its inside is in the fur or the feathers, where nobody sees it */
  { a: "^(head|jaw)$", b: "^(head|ear|own|clothes on the head|(head|ear) piece .*)$", deep: .15, why: "a hat, a strap or a flower sits on the head" },
  { who: "koda", a: "^ear$", b: "^head piece koala-beanie$", deep: .15, why: "the root of a round ear begins under the wool, the same depth in every movement; the ear itself comes out through an opening and keeps clear of its hem" },
  { who: "koda", a: "^ear$", b: "^(head|own|head piece koala-crown)$", deep: .11, why: "the twig with leaves is stuck behind an ear" },
  { who: "kiki|maggie|koki", a: ARM, b: "^(head|jaw|trunk|hand[LR])$", deep: .17, why: "wings are broad and soft: they brush cheek and chest on their way up" },
  { a: "^ear$", b: "^(head|ear|own|clothes on the head|(head|ear) piece .*)$", deep: .05, why: "a strap or a twig goes by at the root of an ear" },
  { a: "^(trunk|neck|head|jaw|leg|tail)$", b: "^(neck|body|own|clothes on the (chest|hips)|(neck|body) piece .*)$", deep: .16, why: "clothes and scarves lie on the body and give way when somebody bends" },
  { a: ARM, b: "^(neck|body|own|clothes on the (chest|hips)|(neck|body) piece .*)$", deep: .16, why: "an arm presses into the cloth it lies on" },
  /* somebody touches themselves */
  { a: ARM, b: "^(trunk|hand[LR]|forearm[LR]|arm[LR]|leg|foot|neck)$", deep: .13, why: "soft bodies: folded hands, a hand on the tummy, wings laid on" },
  { a: ARM, b: "^(head|jaw|ear)$", deep: .15, why: "a hand at the cheek or before the eyes" },
  /* sitting and riding */
  { s: "home", who: "wally", a: "^tail$", b: "^plate$", deep: .042, why: "the tip of his long tail lies on the floor and gives way when he lands from a hop" },
  { s: "home", a: "^(trunk|leg|tail|foot)$", b: "^(beanbag|bath)$", deep: .36, why: "one sinks into a beanbag, and into the foam of a bath" },
  { s: "home", a: "^(trunk|leg|tail|foot|head|hand[LR]|forearm[LR])$", b: "^armchair$", deep: .20, why: "an armchair's cushion, back and arms give way, less than a beanbag" },
  { s: "home", a: "^(trunk|leg|tail|foot)$", b: "^(salonstool|cornerstool)$", deep: .125, why: "one sinks into the padded seat of a stool, and legs hang down over its edge" },
  { s: "home", a: ARM, b: "^(beanbag|bath)$", deep: .34, why: "arms lie in the beanbag, or in the foam" },
  { s: "home", a: "^(trunk|leg|tail|foot)$", b: "^vehicle (motorbike|glider)$", deep: .26, why: "a saddle and a harness give way" },
  { s: "home", a: "^foot$", b: "^vehicle (skateboard|hoverboard)$", deep: .055, why: "soles press into the rubber of the deck when a trick lands" },
  { s: "home", who: "wommy", say: "^the pose wommy ", a: ".", b: "^(home (room|rug)|thing)$", deep: .45, why: "this joke is a wombat digging itself into the ground: a hole and flying earth are drawn there" },
  { s: "home", a: ARM, b: "^vehicle ", deep: .13, why: "a hand closes round a bar, and the harness has shoulders" },
  { s: "race", who: "maggie", a: "^(hips|tail) outside$", b: "^the car$", deep: .055, why: "round hips reach a little below the floor between the wheels, in the dark under the car" },
  { s: "race", a: " outside$", b: "^the car$", deep: .012, why: "nothing of a driver shows through the car's skin from outside" },
  { s: "race", a: "^(trunk|leg|tail|foot|neck)$", b: "^car$", deep: .27, why: "one sits in the seat; what is under the rim isn't seen" },
  { s: "race", a: "^(head|jaw|hand[LR]|forearm[LR])$", b: "^car$", deep: .06, why: "a hand closes round the wheel, a chin rests on the rim" },
  { s: "stamp", a: "^(trunk|leg|tail|foot)$", b: "^stool$", deep: .14, why: "one sinks into the thick red cushion, down there nobody sees it" },
  { s: "stamp", a: "^(trunk|neck)$", b: "^desk$", deep: .04, why: "a round soft tummy leans against the edge of the desk" },
  { s: "stamp", a: ARM, b: "^desk$", deep: .045, why: "a hand and the soft tip of a wing lie on the desk" },
  { s: "stamp|impostor", a: ARM, b: "^(hall|place)", deep: .065, why: "a hand lies on the desk or the table" }
];
/* faults that are known and wait for somebody: no deeper than when they were found. Mended: take the line out */
export const KNOWN = [];
const R = [...KNOWN, ...ALLOW].map(r => ({ ...r, s_: r.s && new RegExp("^(" + r.s + ")$"), t_: r.say && new RegExp(r.say), w_: r.who && new RegExp("^(" + r.who + ")$"), a_: new RegExp(r.a), b_: new RegExp(r.b) }));
export const limit = (s, q) => { const i = R.findIndex(r => (!r.s_ || r.s_.test(s)) && (!r.w_ || r.w_.test(q.who)) && (!r.t_ || r.t_.test(q.say)) && r.a_.test(q.a) && r.b_.test(q.b)); return i < 0 ? [.03, -1] : [R[i].deep, i]; };
