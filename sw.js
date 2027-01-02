/* sw.js, switched off (node tools/files.js off): whoever still has the worker gets this one in its place. It throws the
   kept files away and removes itself. Leave it here: a missing sw.js would leave the old worker on people's devices. */
self.addEventListener("install", function(e){ e.waitUntil(self.skipWaiting()); });
self.addEventListener("activate", function(e){
  e.waitUntil(Promise.all(["tp-files", "tp-files-meta"].map(function(k){ return caches.delete(k); })).catch(function(){}).then(function(){
    var here = new URL("./", self.location.href).href;   // the browser keeps a page for ten minutes: these are asked for anew
    return Promise.all(["", "index.html", "home.html"].map(function(p){ return fetch(here + p, { cache: "reload" }).catch(function(){}); }));
  }).then(function(){ return self.registration.unregister(); }));
});
