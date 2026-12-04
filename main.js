/* ============================================================
   main.js — rawaha.io
   Accessibility settings panel · theme switching · UX enhancements
   IIFE to avoid polluting the global scope.
============================================================ */

(function () {
  "use strict";

  /* ----------------------------------------------------------
     Constants
  ---------------------------------------------------------- */
  var STORAGE_KEY = "rawaha_a11y_prefs";

  /* ----------------------------------------------------------
     DOM refs
  ---------------------------------------------------------- */
  var html           = document.documentElement;
  var body           = document.body;
  var settingsBtn    = document.getElementById("settings-btn");
  var settingsDialog = document.getElementById("settings-dialog");
  var settingsClose  = document.getElementById("settings-close");
  var resetBtn       = document.getElementById("btn-reset");
  var announcer      = document.getElementById("a11y-announcer");
  var themeRadios    = document.querySelectorAll('input[name="theme"]');
  var highContrastCb = document.getElementById("pref-high-contrast");
  var reducedMotionCb= document.getElementById("pref-reduced-motion");
  var dyslexiaCb     = document.getElementById("pref-dyslexia");
  var swatches       = document.querySelectorAll(".swatch");

  /* ----------------------------------------------------------
     Preference defaults
     Read OS preferences at startup so the site respects them
     out of the box, before any user interaction.
  ---------------------------------------------------------- */
  var osReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var osHighContrast  = window.matchMedia("(prefers-contrast: more)").matches;

  /* Keep theme and highContrast in step with the script in index.html's <head> */
  var DEFAULTS = {
    theme:        "dark",
    highContrast: osHighContrast,
    reducedMotion: osReducedMotion,
    dyslexiaFont: false,
    lightBg:      "ccf8fe", /* temporary: see the colour picker below */
  };

  /* ----------------------------------------------------------
     Storage helpers — gracefully handle unavailable storage
     (e.g. private browsing, storage quota exceeded).
  ---------------------------------------------------------- */
  function loadPrefs() {
    try {
      var stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (stored && typeof stored === "object") {
        return Object.assign({}, DEFAULTS, stored);
      }
    } catch (_) { /* silent */ }
    return Object.assign({}, DEFAULTS);
  }

  function savePrefs(prefs) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch (_) { /* silent — private browsing, quota, etc. */ }
  }

  /* ----------------------------------------------------------
     Apply preferences to the DOM
  ---------------------------------------------------------- */
  function applyPrefs(prefs) {
    /* Theme — high-contrast takes precedence over light/dark */
    if (prefs.highContrast) {
      html.setAttribute("data-theme", "high-contrast");
    } else if (prefs.theme === "auto") {
      html.removeAttribute("data-theme");
    } else {
      html.setAttribute("data-theme", prefs.theme);
    }

    /* Light mode background — pressed only while it's the one on screen */
    html.setAttribute("data-light-bg", prefs.lightBg);
    swatches.forEach(function (swatch) {
      var active = !prefs.highContrast && prefs.theme === "light" &&
        swatch.getAttribute("data-bg") === prefs.lightBg;
      swatch.setAttribute("aria-pressed", String(active));
    });

    /* Reduced motion — set attribute so CSS kills animations */
    if (prefs.reducedMotion) {
      html.setAttribute("data-reduced-motion", "");
    } else {
      html.removeAttribute("data-reduced-motion");
    }

    /* Dyslexia font */
    body.classList.toggle("dyslexia-font", Boolean(prefs.dyslexiaFont));
  }

  /* ----------------------------------------------------------
     Sync settings panel UI to reflect current prefs
  ---------------------------------------------------------- */
  function syncUI(prefs) {
    themeRadios.forEach(function (radio) {
      radio.checked = radio.value === prefs.theme;
    });
    highContrastCb.checked  = Boolean(prefs.highContrast);
    reducedMotionCb.checked = Boolean(prefs.reducedMotion);
    dyslexiaCb.checked      = Boolean(prefs.dyslexiaFont);
  }

  /* ----------------------------------------------------------
     Announce a message to screen readers via the live region.
     Uses a double rAF to ensure AT picks up the change reliably.
  ---------------------------------------------------------- */
  function announce(msg) {
    announcer.textContent = "";
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        announcer.textContent = msg;
      });
    });
  }

  /* ----------------------------------------------------------
     Settings panel: open / close
  ---------------------------------------------------------- */
  function openDialog() {
    settingsDialog.showModal();
    settingsBtn.setAttribute("aria-expanded", "true");
    /* Focus the first interactive element inside the dialog */
    var first = settingsDialog.querySelector(
      "button, input, [href], [tabindex]:not([tabindex='-1'])"
    );
    if (first) first.focus();
  }

  function closeDialog() {
    settingsDialog.close();
    settingsBtn.setAttribute("aria-expanded", "false");
    settingsBtn.focus();
  }

  settingsBtn.addEventListener("click", openDialog);
  settingsClose.addEventListener("click", closeDialog);

  /* Close when clicking the backdrop (outside dialog box) */
  settingsDialog.addEventListener("click", function (e) {
    var rect = settingsDialog.getBoundingClientRect();
    var outsideX = e.clientX < rect.left || e.clientX > rect.right;
    var outsideY = e.clientY < rect.top  || e.clientY > rect.bottom;
    if (outsideX || outsideY) closeDialog();
  });

  /* Keep aria-expanded in sync when dialog is closed natively (Escape) */
  settingsDialog.addEventListener("close", function () {
    settingsBtn.setAttribute("aria-expanded", "false");
  });

  /* ----------------------------------------------------------
     Focus trap inside the dialog
     Native <dialog showModal()> already inerts the background,
     but we reinforce the Tab cycle for maximum compatibility.
  ---------------------------------------------------------- */
  settingsDialog.addEventListener("keydown", function (e) {
    if (e.key !== "Tab") return;

    var focusable = Array.prototype.slice.call(
      settingsDialog.querySelectorAll(
        "button:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex='-1'])"
      )
    );
    if (focusable.length === 0) return;

    var first = focusable[0];
    var last  = focusable[focusable.length - 1];

    if (e.shiftKey) {
      if (document.activeElement === first) {
        e.preventDefault();
        last.focus();
      }
    } else {
      if (document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  /* ----------------------------------------------------------
     Theme radio group
  ---------------------------------------------------------- */
  themeRadios.forEach(function (radio) {
    radio.addEventListener("change", function () {
      var prefs = loadPrefs();
      prefs.theme = radio.value;
      savePrefs(prefs);
      applyPrefs(prefs);
      announce("Theme set to " + radio.value + ".");
    });
  });

  /* ----------------------------------------------------------
     Temporary colour picker — compare light mode backgrounds.
     Picking one switches to light mode so it can be seen.
  ---------------------------------------------------------- */
  swatches.forEach(function (swatch) {
    swatch.addEventListener("click", function () {
      var prefs = loadPrefs();
      prefs.lightBg = swatch.getAttribute("data-bg");
      prefs.theme = "light";
      prefs.highContrast = false;
      savePrefs(prefs);
      syncUI(prefs);
      applyPrefs(prefs);
      announce("Light mode with " + swatch.getAttribute("aria-label") + " background.");
    });
  });

  /* ----------------------------------------------------------
     High-contrast toggle
  ---------------------------------------------------------- */
  highContrastCb.addEventListener("change", function () {
    var prefs = loadPrefs();
    prefs.highContrast = highContrastCb.checked;
    savePrefs(prefs);
    applyPrefs(prefs);
    announce("High contrast " + (prefs.highContrast ? "enabled" : "disabled") + ".");
  });

  /* ----------------------------------------------------------
     Reduced-motion toggle
  ---------------------------------------------------------- */
  reducedMotionCb.addEventListener("change", function () {
    var prefs = loadPrefs();
    prefs.reducedMotion = reducedMotionCb.checked;
    savePrefs(prefs);
    applyPrefs(prefs);
    announce("Reduce motion " + (prefs.reducedMotion ? "enabled" : "disabled") + ".");
  });

  /* ----------------------------------------------------------
     Dyslexia font toggle
  ---------------------------------------------------------- */
  dyslexiaCb.addEventListener("change", function () {
    var prefs = loadPrefs();
    prefs.dyslexiaFont = dyslexiaCb.checked;
    savePrefs(prefs);
    applyPrefs(prefs);
    announce(
      "Dyslexia-friendly font " + (prefs.dyslexiaFont ? "enabled" : "disabled") + "."
    );
  });

  /* ----------------------------------------------------------
     Reset to defaults
  ---------------------------------------------------------- */
  resetBtn.addEventListener("click", function () {
    var prefs = Object.assign({}, DEFAULTS);
    savePrefs(prefs);
    syncUI(prefs);
    applyPrefs(prefs);
    announce("Accessibility settings reset to defaults.");
  });

  /* ----------------------------------------------------------
     Smooth scroll — honours reduced-motion preference
  ---------------------------------------------------------- */
  document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
    anchor.addEventListener("click", function (e) {
      var targetId = anchor.getAttribute("href");
      var target = document.querySelector(targetId);
      if (!target) return;
      e.preventDefault();

      var prefs = loadPrefs();
      var reduceMotion =
        prefs.reducedMotion ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      target.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "start",
      });

      /* Move focus to the section for screen readers */
      if (!target.hasAttribute("tabindex")) {
        target.setAttribute("tabindex", "-1");
      }
      target.focus({ preventScroll: true });
    });
  });

  /* ----------------------------------------------------------
     Active nav highlight via IntersectionObserver
  ---------------------------------------------------------- */
  var sections  = document.querySelectorAll("main section[id]");
  var navLinks  = document.querySelectorAll(".main-nav a");

  if ("IntersectionObserver" in window) {
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          navLinks.forEach(function (link) {
            var isActive = link.getAttribute("href") === "#" + entry.target.id;
            link.classList.toggle("active", isActive);
            if (isActive) {
              link.setAttribute("aria-current", "true");
            } else {
              link.removeAttribute("aria-current");
            }
          });
        });
      },
      /* trigger when section occupies middle 20% of viewport */
      { rootMargin: "-40% 0px -55% 0px", threshold: 0 }
    );

    sections.forEach(function (section) { observer.observe(section); });
  }

  /* ----------------------------------------------------------
     Project "What is this?" dialogs
     Native <dialog showModal()> handles Escape, inerts the page
     and traps focus; we return focus to the button on close.
  ---------------------------------------------------------- */
  Array.prototype.forEach.call(
    document.querySelectorAll("[data-info-dialog]"),
    function (btn) {
      var dialog = document.getElementById(btn.getAttribute("data-info-dialog"));
      if (!dialog) return;

      btn.addEventListener("click", function () {
        dialog.showModal();
        btn.setAttribute("aria-expanded", "true");
        var closeBtn = dialog.querySelector(".info-close");
        if (closeBtn) closeBtn.focus();
      });

      dialog.querySelector(".info-close").addEventListener("click", function () {
        dialog.close();
      });

      /* Close on backdrop click */
      dialog.addEventListener("click", function (e) {
        if (e.target !== dialog) return;
        var r = dialog.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right ||
            e.clientY < r.top  || e.clientY > r.bottom) {
          dialog.close();
        }
      });

      dialog.addEventListener("close", function () {
        btn.setAttribute("aria-expanded", "false");
        btn.focus();
      });
    }
  );

  /* ----------------------------------------------------------
     Contact form — accessible validation, then submit to
     Web3Forms without leaving the page.
  ---------------------------------------------------------- */
  var contactForm = document.querySelector(".contact-form");

  if (contactForm) {
    var statusEl  = document.getElementById("contact-status");
    var fields    = contactForm.querySelectorAll(".form-field input, .form-field textarea");
    var submitBtn = contactForm.querySelector('button[type="submit"]');
    var sending   = false;

    // We show our own messages instead of the browser's bubbles
    contactForm.setAttribute("novalidate", "");

    function fieldError(field) {
      var label = contactForm.querySelector('label[for="' + field.id + '"]').textContent;
      if (field.validity.valueMissing || !field.value.trim()) {
        return "Please enter your " + label.toLowerCase() + ".";
      }
      if (field.validity.typeMismatch) {
        return "Please enter a valid email address, like name@example.com.";
      }
      if (field.validity.tooLong) {
        return label + " is too long.";
      }
      return "";
    }

    function showError(field, msg) {
      var errEl = document.getElementById(field.id + "-error");
      if (msg) {
        errEl.textContent = msg;
        errEl.hidden = false;
        field.setAttribute("aria-invalid", "true");
        field.setAttribute("aria-describedby", errEl.id);
      } else {
        errEl.textContent = "";
        errEl.hidden = true;
        field.removeAttribute("aria-invalid");
        field.removeAttribute("aria-describedby");
      }
    }

    function setStatus(msg, state) {
      statusEl.textContent = msg;
      if (state) statusEl.setAttribute("data-state", state);
      else statusEl.removeAttribute("data-state");
    }

    // Once a field has been flagged, re-check it as the user fixes it
    fields.forEach(function (field) {
      field.addEventListener("input", function () {
        if (field.getAttribute("aria-invalid") === "true") {
          showError(field, fieldError(field));
        }
      });
    });

    contactForm.addEventListener("submit", function (e) {
      e.preventDefault();
      if (sending) return;

      var firstInvalid = null;
      fields.forEach(function (field) {
        var msg = fieldError(field);
        showError(field, msg);
        if (msg && !firstInvalid) firstInvalid = field;
      });

      if (firstInvalid) {
        setStatus("", null);
        firstInvalid.focus();
        return;
      }

      // aria-disabled rather than disabled, so the button keeps focus
      sending = true;
      submitBtn.setAttribute("aria-disabled", "true");
      setStatus("Sending your message…", null);

      fetch(contactForm.action, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: new FormData(contactForm)
      })
        .then(function (res) {
          return res.json().then(function (data) {
            if (!res.ok || !data.success) throw new Error(data.message);
          });
        })
        .then(function () {
          contactForm.reset();
          setStatus("Thanks, your message has been sent.", "success");
        })
        .catch(function () {
          // Fields are left filled in so nothing has to be retyped
          setStatus(
            "Sorry, your message couldn't be sent. Please try again, or reach me on LinkedIn.",
            "error"
          );
        })
        .then(function () {
          sending = false;
          submitBtn.removeAttribute("aria-disabled");
        });
    });
  }

  /* ----------------------------------------------------------
     Stay up to date — GitHub Pages lets browsers reuse files for
     10 minutes. On each visit, compare the cached files with the
     server's and reload once if a new version is out.
  ---------------------------------------------------------- */
  var RELOAD_KEY = "rawaha_last_refresh";
  var interacted = false;

  ["pointerdown", "keydown", "input"].forEach(function (type) {
    document.addEventListener(type, function () { interacted = true; }, { once: true });
  });

  function readFile(url, cacheMode) {
    return fetch(url, { cache: cacheMode }).then(function (res) {
      if (!res.ok) throw new Error(res.status);
      return res.text();
    });
  }

  function isOutdated(url) {
    return readFile(url, "force-cache").then(function (cached) {
      // no-cache asks the server, and also updates the browser's copy
      return readFile(url, "no-cache").then(function (latest) {
        return cached !== latest;
      });
    });
  }

  window.addEventListener("load", function () {
    if (!/^https?:$/.test(location.protocol)) return;

    Promise.all([location.pathname, "style.css", "main.js"].map(isOutdated))
      .then(function (results) {
        // Never reload under someone who is already using the page;
        // they get the new version on their next page load
        if (interacted || results.indexOf(true) === -1) return;

        // At most one reload a minute, so this can never loop
        var last = Number(sessionStorage.getItem(RELOAD_KEY)) || 0;
        if (Date.now() - last < 60000) return;
        sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
        location.reload();
      })
      .catch(function () { /* offline or storage blocked: keep this version */ });
  });

  /* ----------------------------------------------------------
     Initialise — restore saved preferences on every page load
  ---------------------------------------------------------- */
  var prefs = loadPrefs();
  syncUI(prefs);
  applyPrefs(prefs);

}());
