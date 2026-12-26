/* release.js: which release this is, in one small file, asked for by sw.js whenever a page opens.
   The number is raised with all the others (every "?v=" in the site's scripts and pages).
   files: "idle" = the site's files are kept on the device; "idle" = nothing is kept or answered; "off" = every device throws
     the kept files and the worker away. Set with: node tools/files.js on|idle|off
   plays_with: the oldest release that can still share a room with this one. Raise it when a change to the rooms would leave
     older open pages behind: they are then asked, in the lobby and on the results, to refresh (device.js). */
self.TPRelease = { at: "?v=2.566.0", files: "on", plays_with: "2.0.0" };
