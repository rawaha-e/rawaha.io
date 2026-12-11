/* ============================================================
   EXPERIMENTAL — text size picker
   A temporary device for stakeholders to try text sizes.
   To remove: delete this file and text-size-picker.css, and
   their <script>/<link> tags in index.html's <head>.
============================================================ */

(function () {
  "use strict";

  var KEY = "rawaha_text_size_picker";
  var html = document.documentElement;

  var SLIDERS = [
    { id: "base",     label: "Text",     prop: null,     min: 100, max: 200, step: 5 },
    { id: "headings", label: "Headings", prop: "--tsp-h", min: 100, max: 200, step: 5 }
  ];

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) { return {}; }
  }

  function save(values) {
    try { localStorage.setItem(KEY, JSON.stringify(values)); } catch (_) {}
  }

  function apply(values) {
    var base = values.base || 100;
    // Scales every rem on the page, as a larger browser font setting would
    html.style.fontSize = base === 100 ? "" : base + "%";
    html.style.setProperty("--tsp-h", (values.headings || 100) / 100);
  }

  // Apply before first paint so the page doesn't jump
  var values = load();
  apply(values);

  function px(selector) {
    var el = document.querySelector(selector);
    return el ? Math.round(parseFloat(getComputedStyle(el).fontSize) * 10) / 10 + "px" : "";
  }

  function build() {
    var settingsBtn = document.getElementById("settings-btn");
    if (!settingsBtn) return;

    var box = document.createElement("div");
    box.className = "tsp";
    box.setAttribute("role", "group");
    box.setAttribute("aria-label", "Text size picker (experimental)");

    var outputs = {};

    SLIDERS.forEach(function (s) {
      var inputId = "tsp-" + s.id;
      var row = document.createElement("div");
      row.className = "tsp-row";

      var label = document.createElement("label");
      label.htmlFor = inputId;
      label.textContent = s.label;

      var input = document.createElement("input");
      input.type = "range";
      input.id = inputId;
      input.min = s.min;
      input.max = s.max;
      input.step = s.step;
      input.value = values[s.id] || s.min;

      var out = document.createElement("output");
      out.htmlFor = inputId;
      outputs[s.id] = { out: out, input: input };

      input.addEventListener("input", function () {
        values[s.id] = Number(input.value);
        apply(values);
        save(values);
        refresh();
      });

      row.appendChild(label);
      row.appendChild(input);
      row.appendChild(out);
      box.appendChild(row);
    });

    // Readouts show the percentage and the resulting size in pixels,
    // so a chosen setting can be written straight into style.css
    function refresh() {
      var base = values.base || 100;
      var h = values.headings || 100;
      outputs.base.out.textContent = base + "% · " + px("body");
      outputs.headings.out.textContent = h + "% · " + px(".section-title");
      outputs.base.input.setAttribute("aria-valuetext", base + " percent, body text " + px("body"));
      outputs.headings.input.setAttribute("aria-valuetext", h + " percent, section headings " + px(".section-title"));
    }

    var reset = document.createElement("button");
    reset.type = "button";
    reset.className = "tsp-reset";
    reset.textContent = "Reset";
    reset.addEventListener("click", function () {
      values = {};
      apply(values);
      save(values);
      SLIDERS.forEach(function (s) { outputs[s.id].input.value = s.min; });
      refresh();
    });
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
