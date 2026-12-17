// impostor-bank.js — the Impostor word bank (v2.11.0).
//
// Drawn from the revealed Word, per the owner's draft
// (~/workspace/impostor/DRAFT.md). Structure per word:
//   w     — the grid word itself
//   tier  — familiarity: 1 well-known, 2 mid, 3 deep-cut. The bot
//           brain uses it as its familiarity proxy (BOT-IMPOSTOR.md
//           §1a) and the steal tie-break leans on it.
//   tags  — exactly 5 attribute tags. They power the bot's decoy
//           scoring, overlap detection, voting and steal guess —
//           the shared machinery of BOT-IMPOSTOR.md §1–§2.
//   clues — at least 5 faithful clues, each with a strength:
//           s:1 generic (fits the whole category), s:2 mid (fits a
//           few grid words — the bridge clues), s:3 specific (fits
//           this word nearly alone).
//
// BANK HYGIENE RULE: no clue may contain the word itself or any
// part of it (the game's anti-giveaway rule, RESEARCH.md §2) —
// check-v2110.js validates every clue against its own word with
// the game's real validator, so a clue that would be rejected in
// play can never sit in the bank. Lampstand is deliberately NOT
// a word here (the owner's ruling, 18 Dec 2026: the lampstands
// represent the chosen people who betrayed — refrained from in
// the Project's imagery, and kept out of the bank too).
//
// This is a STARTER bank (4 categories × 12 words). Add a word by
// adding an entry; add a category by adding to `categories`.
// The lobby offers every category here plus a random pick.
window.IMPOSTOR_BANK = {
  categories: [
    {
      id: "titles",
      name: "Names & Titles of Jesus",
      words: [
        { w: "Morningstar", tier: 2, tags: ["light", "morning", "sky", "title", "promise"],
          clues: [
            { t: "shines", s: 1 }, { t: "bright", s: 2 }, { t: "first light of day", s: 2 },
            { t: "seen before sunrise", s: 3 }, { t: "heralds the dawn", s: 3 }, { t: "in the sky", s: 1 }
          ] },
        { w: "Alpha and Omega", tier: 1, tags: ["beginning", "end", "letters", "greek", "eternity"],
          clues: [
            { t: "eternal", s: 1 }, { t: "first and last", s: 2 }, { t: "starts and finishes", s: 2 },
            { t: "two greek letters", s: 3 }, { t: "from start to finish", s: 3 }, { t: "no one before him", s: 2 }
          ] },
        { w: "Lamb of God", tier: 1, tags: ["sacrifice", "animal", "passover", "gentle", "sin"],
          clues: [
            { t: "meek", s: 1 }, { t: "offered up", s: 2 }, { t: "woolly", s: 2 },
            { t: "takes away sin", s: 3 }, { t: "led to slaughter", s: 3 }, { t: "spotless", s: 2 }
          ] },
        { w: "King of Kings", tier: 1, tags: ["royalty", "crown", "authority", "throne", "ruler"],
          clues: [
            { t: "royal", s: 1 }, { t: "majesty", s: 2 }, { t: "crowned", s: 2 },
            { t: "rules over rulers", s: 3 }, { t: "above every ruler", s: 3 }, { t: "on his thigh", s: 3 }
          ] },
        { w: "Lion of Judah", tier: 2, tags: ["animal", "tribe", "strength", "roar", "king"],
          clues: [
            { t: "fierce", s: 1 }, { t: "roars", s: 2 }, { t: "mane", s: 2 },
            { t: "king of beasts", s: 2 }, { t: "of the tribe", s: 3 }, { t: "can open the scroll", s: 3 }
          ] },
        { w: "Bridegroom", tier: 2, tags: ["wedding", "bride", "feast", "waiting", "joy"],
          clues: [
            { t: "celebration", s: 1 }, { t: "wedding", s: 2 }, { t: "feast", s: 2 },
            { t: "comes for his beloved", s: 3 }, { t: "she waits for him", s: 3 }, { t: "oil lamps ready", s: 3 }
          ] },
        { w: "Root of David", tier: 3, tags: ["david", "root", "lineage", "plant", "king"],
          clues: [
            { t: "ancient", s: 1 }, { t: "lineage", s: 2 }, { t: "planted", s: 2 },
            { t: "from the king's family", s: 3 }, { t: "grows from a stump", s: 3 }, { t: "offspring", s: 2 }
          ] },
        { w: "The Amen", tier: 3, tags: ["prayer", "end", "agreement", "truth", "word"],
          clues: [
            { t: "truthful", s: 1 }, { t: "agreement", s: 2 }, { t: "said at the end", s: 3 },
            { t: "so be it", s: 3 }, { t: "seals the prayer", s: 3 }, { t: "faithful witness", s: 2 }
          ] },
        { w: "Son of God", tier: 1, tags: ["son", "father", "heaven", "beloved", "divine"],
          clues: [
            { t: "heaven", s: 1 }, { t: "beloved", s: 2 }, { t: "divine", s: 2 },
            { t: "the father's own", s: 2 }, { t: "only begotten", s: 3 }, { t: "voice from heaven", s: 3 }
          ] },
        { w: "Immanuel", tier: 2, tags: ["name", "birth", "presence", "prophecy", "hebrew"],
          clues: [
            { t: "present", s: 1 }, { t: "hebrew", s: 2 }, { t: "name from prophecy", s: 2 },
            { t: "god with us", s: 3 }, { t: "born of a virgin", s: 3 }, { t: "a sign to ahaz", s: 3 }
          ] },
        { w: "Word of God", tier: 2, tags: ["word", "sword", "mouth", "name", "written"],
          clues: [
            { t: "spoken", s: 1 }, { t: "scripture", s: 2 }, { t: "sharper than swords", s: 2 },
            { t: "his name is written", s: 3 }, { t: "came from his mouth", s: 3 }, { t: "on his robe", s: 3 }
          ] },
        { w: "True Witness", tier: 3, tags: ["witness", "truth", "testimony", "faithful", "court"],
          clues: [
            { t: "faithful", s: 1 }, { t: "reliable", s: 2 }, { t: "never lies", s: 2 },
            { t: "testimony", s: 2 }, { t: "stands and testifies", s: 3 }, { t: "firstborn of creation", s: 3 }
          ] }
      ]
    },
    {
      id: "tabernacle",
      name: "Things in the Tabernacle",
      words: [
        { w: "Ark of the Covenant", tier: 1, tags: ["box", "gold", "covenant", "carried", "holy"],
          clues: [
            { t: "sacred", s: 1 }, { t: "golden", s: 2 }, { t: "chest", s: 2 },
            { t: "carried on poles", s: 3 }, { t: "the tablets rest inside", s: 3 }, { t: "never touched", s: 2 }
          ] },
        { w: "Mercy Seat", tier: 2, tags: ["gold", "lid", "atonement", "cherubim", "blood"],
          clues: [
            { t: "golden", s: 1 }, { t: "atonement", s: 2 }, { t: "lid of the ark", s: 3 },
            { t: "blood sprinkled here", s: 3 }, { t: "between the cherubim", s: 3 }, { t: "god spoke there", s: 2 }
          ] },
        { w: "Veil", tier: 2, tags: ["curtain", "separation", "torn", "temple", "colours"],
          clues: [
            { t: "curtain", s: 2 }, { t: "barrier", s: 2 }, { t: "torn in two", s: 3 },
            { t: "kept people out", s: 2 }, { t: "blue and purple", s: 3 }, { t: "thick woven work", s: 2 }
          ] },
        { w: "Holy of Holies", tier: 2, tags: ["room", "innermost", "priest", "once", "sacred"],
          clues: [
            { t: "sacred", s: 1 }, { t: "hidden", s: 2 }, { t: "innermost room", s: 3 },
            { t: "entered once a year", s: 3 }, { t: "high priest only", s: 3 }, { t: "behind the curtain", s: 2 }
          ] },
        { w: "Bronze Altar", tier: 2, tags: ["altar", "bronze", "sacrifice", "fire", "courtyard"],
          clues: [
            { t: "sacrifice", s: 1 }, { t: "fire", s: 2 }, { t: "where offerings burned", s: 3 },
            { t: "stood in the courtyard", s: 3 }, { t: "horns at its corners", s: 3 }, { t: "smoke rose daily", s: 2 }
          ] },
        { w: "Altar of Incense", tier: 3, tags: ["altar", "incense", "prayer", "fragrance", "gold"],
          clues: [
            { t: "golden", s: 1 }, { t: "fragrance", s: 2 }, { t: "smoke", s: 2 },
            { t: "prayers rising", s: 2 }, { t: "burned morning and evening", s: 3 }, { t: "before the veil", s: 3 }
          ] },
        { w: "Table of Showbread", tier: 3, tags: ["table", "bread", "twelve", "priests", "sabbath"],
          clues: [
            { t: "bread", s: 2 }, { t: "twelve loaves", s: 3 }, { t: "eaten by priests", s: 3 },
            { t: "fresh every sabbath", s: 3 }, { t: "stood in the holy place", s: 2 }, { t: "golden dishes", s: 2 }
          ] },
        { w: "Laver", tier: 3, tags: ["bronze", "water", "washing", "priests", "basin"],
          clues: [
            { t: "water", s: 2 }, { t: "washing", s: 2 }, { t: "basin", s: 2 },
            { t: "priests washed here", s: 3 }, { t: "made from mirrors", s: 3 }, { t: "hands and feet", s: 3 }
          ] },
        { w: "Aaron's Rod", tier: 3, tags: ["rod", "almond", "budded", "aaron", "sign"],
          clues: [
            { t: "staff", s: 2 }, { t: "wooden", s: 1 }, { t: "budded overnight", s: 3 },
            { t: "almonds", s: 3 }, { t: "a sign to rebels", s: 3 }, { t: "kept as a reminder", s: 2 }
          ] },
        { w: "Ten Commandments", tier: 1, tags: ["stone", "law", "moses", "tablets", "commands"],
          clues: [
            { t: "law", s: 2 }, { t: "tablets", s: 2 }, { t: "written on stone", s: 3 },
            { t: "given to moses", s: 3 }, { t: "rules for life", s: 2 }, { t: "finger of god", s: 3 }
          ] },
        { w: "Cherubim", tier: 2, tags: ["angels", "wings", "gold", "guardians", "ark"],
          clues: [
            { t: "angels", s: 1 }, { t: "wings", s: 2 }, { t: "golden", s: 2 },
            { t: "guard the way", s: 2 }, { t: "over the ark", s: 3 }, { t: "faces turned down", s: 3 }
          ] },
        { w: "Breastplate", tier: 3, tags: ["priest", "stones", "twelve", "chest", "gold"],
          clues: [
            { t: "jewels", s: 2 }, { t: "colourful", s: 1 }, { t: "worn by the priest", s: 2 },
            { t: "twelve stones", s: 3 }, { t: "over the heart", s: 3 }, { t: "names of the tribes", s: 3 }
          ] }
      ]
    },
    {
      id: "jerusalem",
      name: "The New Jerusalem",
      words: [
        { w: "New Jerusalem", tier: 1, tags: ["city", "heaven", "bride", "descending", "holy"],
          clues: [
            { t: "holy", s: 1 }, { t: "city", s: 2 }, { t: "comes down from heaven", s: 3 },
            { t: "prepared as a bride", s: 3 }, { t: "god dwells there", s: 2 }, { t: "no more tears", s: 2 }
          ] },
        { w: "Mount Zion", tier: 2, tags: ["mountain", "city", "god", "gathering", "height"],
          clues: [
            { t: "promised", s: 1 }, { t: "holy hill", s: 2 }, { t: "heights", s: 2 },
            { t: "where god gathers his own", s: 2 }, { t: "city on a hill", s: 2 }, { t: "the lamb stands there", s: 3 }
          ] },
        { w: "Tree of Life", tier: 1, tags: ["tree", "fruit", "leaves", "healing", "river"],
          clues: [
            { t: "garden", s: 1 }, { t: "fruit", s: 2 }, { t: "by the river", s: 2 },
            { t: "leaves for healing", s: 3 }, { t: "twelve kinds of fruit", s: 3 }, { t: "guarded by a sword", s: 3 }
          ] },
        { w: "River of Life", tier: 2, tags: ["river", "water", "throne", "clear", "life"],
          clues: [
            { t: "living", s: 1 }, { t: "water", s: 2 }, { t: "flows from the throne", s: 3 },
            { t: "clear as crystal", s: 3 }, { t: "runs down the street", s: 3 }, { t: "trees on both banks", s: 2 }
          ] },
        { w: "Jasper Wall", tier: 3, tags: ["wall", "jasper", "stone", "city", "great"],
          clues: [
            { t: "shining", s: 1 }, { t: "around the city", s: 2 }, { t: "precious stone", s: 2 },
            { t: "great and high", s: 2 }, { t: "guards the city", s: 2 }, { t: "measured by an angel", s: 3 }
          ] },
        { w: "Sea of Glass", tier: 3, tags: ["sea", "glass", "throne", "fire", "standing"],
          clues: [
            { t: "still", s: 1 }, { t: "calm", s: 2 }, { t: "like a mirror", s: 2 },
            { t: "before the throne", s: 3 }, { t: "mingled with fire", s: 3 }, { t: "victors stand on it", s: 3 }
          ] },
        { w: "Twelve Gates", tier: 2, tags: ["gates", "twelve", "angels", "tribes", "pearl"],
          clues: [
            { t: "each a pearl", s: 3 }, { t: "named for the tribes", s: 3 }, { t: "angels at each", s: 3 },
            { t: "never shut", s: 3 }, { t: "three on each side", s: 3 }, { t: "names written on them", s: 2 }
          ] },
        { w: "Golden Street", tier: 3, tags: ["street", "gold", "transparent", "city", "walking"],
          clues: [
            { t: "precious", s: 1 }, { t: "through the city", s: 2 }, { t: "you walk on it", s: 2 },
            { t: "main road of the city", s: 2 }, { t: "transparent shine", s: 3 }, { t: "purer than glass", s: 3 }
          ] },
        { w: "Throne of God", tier: 1, tags: ["throne", "god", "worship", "centre", "glory"],
          clues: [
            { t: "glory", s: 1 }, { t: "worship", s: 2 }, { t: "seat", s: 2 },
            { t: "centre of the city", s: 2 }, { t: "the lamb is there", s: 3 }, { t: "a rainbow around it", s: 3 }
          ] },
        { w: "Temple of God", tier: 2, tags: ["temple", "worship", "presence", "city", "dwelling"],
          clues: [
            { t: "dwelling", s: 2 }, { t: "worship", s: 2 }, { t: "his presence fills it", s: 2 },
            { t: "no building needed", s: 3 }, { t: "seen in the city", s: 2 }, { t: "the lamb is it", s: 3 }
          ] },
        { w: "Twelve Foundations", tier: 3, tags: ["foundations", "twelve", "apostles", "stones", "wall"],
          clues: [
            { t: "jewels", s: 2 }, { t: "under the wall", s: 2 }, { t: "precious stones", s: 2 },
            { t: "names of the apostles", s: 3 }, { t: "the city's base", s: 2 }, { t: "every kind of gem", s: 3 }
          ] },
        { w: "The Bride", tier: 2, tags: ["bride", "wife", "lamb", "prepared", "city"],
          clues: [
            { t: "beloved", s: 1 }, { t: "prepared", s: 2 }, { t: "wedding", s: 2 },
            { t: "wife of the lamb", s: 3 }, { t: "dressed in fine linen", s: 3 }, { t: "righteous acts", s: 3 }
          ] }
      ]
    },
    {
      id: "signs",
      name: "Seals, Signs & Wonders",
      words: [
        { w: "Seven Seals", tier: 2, tags: ["seals", "scroll", "lamb", "opened", "seven"],
          clues: [
            { t: "broken", s: 2 }, { t: "on the scroll", s: 2 }, { t: "opened one by one", s: 3 },
            { t: "only the lamb could", s: 3 }, { t: "each brings an event", s: 2 }, { t: "in the right hand", s: 3 }
          ] },
        { w: "Seven Trumpets", tier: 2, tags: ["trumpets", "angels", "sound", "judgements", "heaven"],
          clues: [
            { t: "blast", s: 2 }, { t: "loud in heaven", s: 2 }, { t: "sounded by angels", s: 3 },
            { t: "each brings a plague", s: 3 }, { t: "after the silence", s: 3 }, { t: "woes follow them", s: 2 }
          ] },
        { w: "Seven Bowls", tier: 3, tags: ["bowls", "wrath", "poured", "angels", "plagues"],
          clues: [
            { t: "golden", s: 1 }, { t: "wrath", s: 2 }, { t: "poured out on the earth", s: 3 },
            { t: "full of plagues", s: 3 }, { t: "emptied one by one", s: 2 }, { t: "it is done", s: 3 }
          ] },
        { w: "Two Witnesses", tier: 2, tags: ["witnesses", "two", "prophecy", "sackcloth", "jerusalem"],
          clues: [
            { t: "pair", s: 2 }, { t: "stand before the lord", s: 2 }, { t: "prophesy in sackcloth", s: 3 },
            { t: "killed and raised", s: 3 }, { t: "olive trees", s: 3 }, { t: "fire from their mouths", s: 3 }
          ] },
        { w: "White Stone", tier: 2, tags: ["stone", "white", "name", "reward", "hidden"],
          clues: [
            { t: "small", s: 1 }, { t: "reward", s: 2 }, { t: "given to the overcomer", s: 3 },
            { t: "a new name on it", s: 3 }, { t: "only the receiver knows", s: 3 }, { t: "with the hidden manna", s: 2 }
          ] },
        { w: "Hidden Manna", tier: 2, tags: ["manna", "hidden", "food", "reward", "heaven"],
          clues: [
            { t: "bread", s: 2 }, { t: "sweet", s: 2 }, { t: "food from heaven", s: 2 },
            { t: "kept in secret", s: 2 }, { t: "for the overcomer", s: 3 }, { t: "a golden jar held it", s: 3 }
          ] },
        { w: "New Name", tier: 3, tags: ["name", "new", "written", "forehead", "identity"],
          clues: [
            { t: "identity", s: 2 }, { t: "written on him", s: 2 }, { t: "no one else has it", s: 2 },
            { t: "given by god", s: 2 }, { t: "renamed", s: 3 }, { t: "on the forehead", s: 3 }
          ] },
        { w: "Book of Life", tier: 1, tags: ["book", "life", "names", "lamb", "judgement"],
          clues: [
            { t: "record", s: 2 }, { t: "names are written in it", s: 2 }, { t: "opened at the judgement", s: 3 },
            { t: "belongs to the lamb", s: 3 }, { t: "decides who enters", s: 3 }, { t: "never blotted out", s: 3 }
          ] },
        { w: "Seal of God", tier: 2, tags: ["seal", "forehead", "servants", "protection", "god"],
          clues: [
            { t: "sign", s: 1 }, { t: "protection", s: 2 }, { t: "on the forehead", s: 3 },
            { t: "marks his servants", s: 3 }, { t: "kept from harm", s: 2 }, { t: "before the winds blow", s: 3 }
          ] },
        { w: "The Harvest", tier: 2, tags: ["harvest", "earth", "ripe", "angels", "sickle"],
          clues: [
            { t: "fields", s: 1 }, { t: "ripe at last", s: 2 }, { t: "sickle", s: 3 },
            { t: "gathered by angels", s: 3 }, { t: "end of the age", s: 3 }, { t: "grapes and grain", s: 2 }
          ] },
        { w: "Firstfruits", tier: 3, tags: ["firstfruits", "lamb", "redeemed", "multitude", "offering"],
          clues: [
            { t: "offering", s: 2 }, { t: "the earliest portion", s: 2 }, { t: "redeemed from the earth", s: 3 },
            { t: "follow the lamb", s: 3 }, { t: "no lie in their mouths", s: 3 }, { t: "sing a new song", s: 2 }
          ] },
        { w: "144,000", tier: 2, tags: ["number", "sealed", "tribes", "multitude", "standing"],
          clues: [
            { t: "numbered", s: 2 }, { t: "a counted multitude", s: 2 }, { t: "from every tribe", s: 3 },
            { t: "stand on mount zion", s: 3 }, { t: "sing a new song", s: 3 }, { t: "first to be redeemed", s: 2 }
          ] }
      ]
    }
  ]
};
