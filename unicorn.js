(function () {
  "use strict";

  var SCRIPT_SRC =
    "https://cdn.jsdelivr.net/gh/hiunicornstudio/unicornstudio.js@v2.0.5/dist/unicornStudio.umd.js";
  var loadPromise = null;
  var initTimer = null;

  function libraryReady() {
    return window.UnicornStudio && typeof window.UnicornStudio.init === "function";
  }

  function loadLibrary() {
    if (libraryReady()) return Promise.resolve(window.UnicornStudio);
    if (loadPromise) return loadPromise;

    loadPromise = new Promise(function (resolve, reject) {
      var existing = document.querySelector('script[src*="unicornstudio"]');

      function finish() {
        if (libraryReady()) resolve(window.UnicornStudio);
        else reject(new Error("Unicorn Studio library did not expose init()"));
      }

      if (existing) {
        existing.addEventListener("load", finish);
        existing.addEventListener("error", function () {
          reject(new Error("Unicorn Studio library failed to load"));
        });
        if (libraryReady()) finish();
        return;
      }

      var script = document.createElement("script");
      script.src = SCRIPT_SRC;
      script.async = true;
      script.onload = finish;
      script.onerror = function () {
        reject(new Error("Unicorn Studio library failed to load"));
      };
      document.head.appendChild(script);
    });

    return loadPromise;
  }

  function pendingEmbeds() {
    return document.querySelectorAll(
      "[data-us-project]:not([data-us-initialized]), [data-us-project-src]:not([data-us-initialized])"
    );
  }

  function initScenes() {
    if (!document.querySelector("[data-us-project], [data-us-project-src]")) {
      return Promise.resolve();
    }

    return loadLibrary().then(function (us) {
      if (!pendingEmbeds().length && (us.scenes || []).length) return;
      // Do not await init(); Unicorn Studio's promise can hang if a scene fails.
      us.init();
    });
  }

  function scheduleInit() {
    if (initTimer) clearTimeout(initTimer);
    initTimer = setTimeout(function () {
      initScenes().catch(function (err) {
        console.warn(err && err.message ? err.message : err);
      });
    }, 0);
  }

  function start() {
    scheduleInit();
    window.addEventListener("load", scheduleInit);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
