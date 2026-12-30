/* tools/square-shows.mjs · what stands on the pictures of Village Square, as fingerprints: the square, the park, the houses, everything that stands about (the fountain and its 13 too) and the colours of the light.
   tools/square-picture.mjs notes them beside the pictures, tests/check-v2-square-picture.js holds the note against today's files. */
import fs from "node:fs"; import path from "node:path"; import zlib from "node:zlib"; import { createHash } from "node:crypto";
const hash = b => createHash("sha256").update(b).digest("hex").slice(0, 16), open = b => b[0] === 0x1f && b[1] === 0x8b ? zlib.gunzipSync(b) : b;      // packed anew without a change is no change
export const MODELS = { "the ground and walls of the square": "square.w3d.gz", "the park round it": "square-park.w3d.gz", "the houses": "homes.gz", "what stands about, the fountain and its 13": "village-things.gz" };
export function shows(root) {
  const o = {}; for (const [k, f] of Object.entries(MODELS)) o[k] = hash(open(fs.readFileSync(path.join(root, "places3d", f))));
  const s = fs.readFileSync(path.join(root, "square3d.js"), "utf8"), m = /DAY = \{[^}]*\}[^;]*;/.exec(s); if (!m) throw new Error("the light's colours stand elsewhere now: tools/square-shows.mjs"); o["the light by day and by night"] = hash(m[0]); return o;
}
