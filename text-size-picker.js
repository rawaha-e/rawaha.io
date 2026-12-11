/* ============================================================
   EXPERIMENTAL — text size picker
   A temporary device for stakeholders to try text sizes, one
   targeted section at a time.
   To remove: delete this file and text-size-picker.css, and
   their <script>/<link> tags in index.html's <head>.
============================================================ */

(function () {
  "use strict";

  var KEY = "rawaha_text_size_picker_v4"; // new key per target, so old saved scales don't carry over
  var html = document.documentElement;

  /* The section under test. --tsp-scale is used in text-size-picker.css */
  var TARGET = {
    label: "Get in touch",
    min: 100,
    max: 250,
    step: 5,
    titleSelector: ".form-field label",
    textSelector: ".contact-intro"
  };

  function load() {
    try { return Number(JSON.parse(localStorage.getItem(KEY)).scale) || TARGET.min; }
    catch (_) { return TARGET.min; }
  }

  function save(scale) {
    try { localStorage.setItem(KEY, JSON.stringify({ scale: scale })); } catch (_) {}
  }

  function apply(scale) {
    html.style.setProperty("--tsp-scale", scale / 100);
  }

  // Apply before first paint so the page doesn't jump
  var scale = load();
  apply(scale);

  function px(selector) {
    var el = document.querySelector(selector);
    return el ? Math.round(parseFloat(getComputedStyle(el).fontSize) * 10) / 10 + "px" : "?";
  }

  function build() {
    var settingsBtn = document.getElementById("settings-btn");
    if (!settingsBtn) return;

    var box = document.createElement("div");
    box.className = "tsp";
    box.setAttribute("role", "group");
    box.setAttribute("aria-label", "Text size picker (experimental)");

    var label = document.createElement("label");
    label.htmlFor = "tsp-scale";
    label.textContent = TARGET.label;

    var input = document.createElement("input");
    input.type = "range";
    input.id = "tsp-scale";
    input.min = TARGET.min;
    input.max = TARGET.max;
    input.step = TARGET.step;
    input.value = scale;

    var out = document.createElement("output");
    out.htmlFor = "tsp-scale";

    // Shows the percentage and the resulting sizes in pixels,
    // so a chosen setting can be written straight into style.css
    function refresh() {
      var title = px(TARGET.titleSelector);
      var text = px(TARGET.textSelector);
      out.textContent = scale + "% · intro " + text + " · form " + title;
      input.setAttribute("aria-valuetext", scale + " percent, intro " + text + ", form " + title);
    }

    input.addEventListener("input", function () {
      scale = Number(input.value);
      apply(scale);
      save(scale);
      refresh();
    });

    var reset = document.createElement("button");
    reset.type = "button";
    reset.className = "tsp-reset";
    reset.textContent = "Reset";
    reset.addEventListener("click", function () {
      scale = TARGET.min;
      input.value = scale;
      apply(scale);
      save(scale);
      refresh();
    });

    box.appendChild(label);
    box.appendChild(input);
    box.appendChild(out);
    box.appendChild(reset);

    // Sit directly to the left of the Accessibility button
    var actions = document.createElement("div");
    actions.className = "tsp-actions";
    settingsBtn.parentNode.insertBefore(actions, settingsBtn);
    actions.appendChild(box);
    actions.appendChild(settingsBtn);

    refresh();
    window.addEventListener("resize", refresh);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", build);
  } else {
    build();
  }
}());
