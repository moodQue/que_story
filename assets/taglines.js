// assets/taglines.js — the moodQue tagline pair, defined ONCE for the whole site.
//
// Approved 2026-12-23. Two lines, used as a pair:
//   invitation — at entry (scan page header, landing page under the name)
//   sendoff    — after participation (only once a scan has actually been saved/scored)
//
// Keep the exact wording, punctuation and capitalization. Change it here and every
// page that loads this file follows. Plain text only (no emoji, no HTML).
//
// How pages use it: any element with data-tagline="invitation" or data-tagline="sendoff"
// gets its text filled in on load. Scripts that need the words can read
// window.MOODQUE_TAGLINES.invitation / .sendoff.
(function () {
  "use strict";

  var TAGLINES = Object.freeze({
    invitation: "Find your balance.",
    sendoff: "You found your balance, now leave the territory better than when you found it.",
  });
  window.MOODQUE_TAGLINES = TAGLINES;

  /** This function is for filling every [data-tagline] element with its line. */
  function fill() {
    var els = document.querySelectorAll("[data-tagline]");
    for (var i = 0; i < els.length; i++) {
      var line = TAGLINES[els[i].getAttribute("data-tagline")];
      if (line) els[i].textContent = line;
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", fill);
  } else {
    fill();
  }
})();
