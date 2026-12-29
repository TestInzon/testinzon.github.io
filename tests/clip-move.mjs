// stage "move": running, jumping, climbing, sliding and swimming on foot (square-move.js), with everything somebody can wear, alone and in every pair that sits close
import { load, read } from "./clip-kit.mjs"; import { run as wear } from "./clip-wear.mjs";
export const files = /^(characters3d|shells\.js|square-move\.js|tests\/clip)/;
export const parts = async () => (await load("characters3d.js")).CHARACTER_IDS;
export async function run(id, o = {}) { for (const f of ["move-core.js", "move-ground.js"]) (0, eval)(read(f)); globalThis.TPMove = globalThis.TPMove || globalThis.window.TPMove; await load("square-move.js"); return wear(id, { ...o, only: /^mv[A-Z]/ }); }
