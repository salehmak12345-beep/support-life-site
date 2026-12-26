/* ============================================================
   /donate/ : the give box.
   Loaded after donation-backend.js (submitZelleDonation and
   submitStockDonation live there).

   1. Tabs (Card · PayPal · Venmo / Zelle / Stock), #zelle and #stock open them
   2. Card preview form + "make it monthly?" nudge (only until Givebutter is on)
   3. Shared validation helpers
   4. Zelle: form first, address after
   5. Stock: form first (several stocks), transfer details after
   ============================================================ */
(function () {
  "use strict";

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function num(v) {
    var n = Number(String(v).replace(/[$,\s]/g, ""));
    return isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : 0;
  }
  function money(n) { return "$" + (Math.round(n) === n ? n : n.toFixed(2)); }
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  /* ---------- 1. Tabs ---------- */
  var tabs = $$(".gbox-tab");
  var panels = $$(".gbox-panel");
  if (!tabs.length) return;

  function showTab(name, focusPanel) {
    tabs.forEach(function (t) { t.setAttribute("aria-pressed", t.getAttribute("data-tab") === name ? "true" : "false"); });
    panels.forEach(function (p) { p.hidden = p.getAttribute("data-panel") !== name; });
    if (focusPanel) {
      var first = $("#panel-" + name + " input:not([type=hidden]):not([tabindex='-1']), #panel-" + name + " button");
      if (first) first.focus();
    }
  }
  tabs.forEach(function (t) {
    t.addEventListener("click", function () { showTab(t.getAttribute("data-tab"), false); });
  });
  function scrollToBox() {
    var box = document.getElementById("give");
    // "instant": the site's smooth scrolling gets cut short while the
    // Givebutter form is still loading and changing the page height.
    if (box && box.scrollIntoView) box.scrollIntoView({ block: "start", behavior: "instant" });
  }
  function fromHash() {
    var h = (window.location.hash || "").replace("#", "");
    if (h === "zelle" || h === "stock") {
      showTab(h, false);
      scrollToBox();
      return true;
    }
    return false;
  }
  window.addEventListener("hashchange", fromHash);
  // Arriving from a link like /donate/#stock: open the tab now, and scroll
  // again once images have loaded and the layout has settled.
  if (fromHash() && document.readyState !== "complete") {
    window.addEventListener("load", function () { setTimeout(scrollToBox, 50); });
  }

  /* ---------- 2. Card preview form + nudge ---------- */
  (function card() {
    var form = document.getElementById("givebox");
    if (!form) return;                       // Givebutter widget is on instead
    var go = document.getElementById("givebox-go");
    var amounts = $(".amounts", form);
    var otherBox = document.getElementById("amount-other");
    var otherInput = document.getElementById("amount-other-input");
    var otherError = document.getElementById("amount-other-error");
    var otherPer = document.getElementById("amount-other-per");
    var hint = document.getElementById("monthly-hint");
    var nudge = document.getElementById("card-nudge");
    var paypal = form.getAttribute("data-paypal");

    function checked(name) { var el = $('input[name="' + name + '"]:checked', form); return el ? el.value : ""; }
    function freq() { return checked("frequency"); }
    function amount() { var a = checked("amount"); return a === "other" ? num(otherInput.value) : Number(a); }

    function relabel() {
      var list = amounts.getAttribute(freq() === "monthly" ? "data-monthly" : "data-once").split(",");
      $$('input[name="amount"]', form).forEach(function (input, i) {
        if (input.value === "other" || i >= list.length) return;
        input.value = list[i];
        input.nextElementSibling.textContent = "$" + list[i];
      });
    }
    function update() {
      var isOther = checked("amount") === "other";
      var monthly = freq() === "monthly";
      otherBox.hidden = !isOther;
      otherPer.textContent = monthly ? "(each month)" : "";
      hint.hidden = !monthly;
      var a = amount();
      go.textContent = a ? "Give " + money(a) + (monthly ? " a month" : "") : "Give";
    }

    form.addEventListener("change", function (e) {
      if (e.target.name === "frequency") {
        relabel();
        var second = $$('input[name="amount"]', form)[1];
        if (second) second.checked = true;
      }
      update();
      if (e.target.name === "amount" && e.target.value === "other") otherInput.focus();
    });
    otherInput.addEventListener("input", function () {
      otherError.hidden = true;
      otherInput.removeAttribute("aria-invalid");
      update();
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var a = amount();
      if (!a) {
        otherError.textContent = "Please enter an amount above zero, like 40.";
        otherError.hidden = false;
        otherInput.setAttribute("aria-invalid", "true");
        otherInput.focus();
        return;
      }
      if (freq() === "once") {
        var m = Math.max(10, Math.round(a / 3 / 5) * 5);
        $$("[data-nudge-amount]", nudge).forEach(function (el) { el.textContent = money(m); });
        $$("[data-nudge-year]", nudge).forEach(function (el) { el.textContent = money(m * 12); });
        $$("[data-once-amount]", nudge).forEach(function (el) { el.textContent = money(a); });
        form.hidden = true;
        nudge.hidden = false;
        nudge.focus();
        return;
      }
      window.location.href = paypal;
    });
    // Both nudge answers go to checkout. With Givebutter on, its own form handles this.
    document.getElementById("nudge-yes").addEventListener("click", function () { window.location.href = paypal; });
    document.getElementById("nudge-no").addEventListener("click", function () { window.location.href = paypal; });

    update();
  })();

  /* ---------- 3. Validation helpers ---------- */
  function messageFor(input) {
    var v = input.value.trim();
    if (input.required && v === "") return input.getAttribute("data-msg") || "This field is required.";
    if (input.type === "email" && v !== "" && !EMAIL_RE.test(v))
      return "That email doesn't look right. Please check it, like name@example.com.";
    if (input.hasAttribute("data-positive") && v !== "" && !num(v))
      return "Please enter a number above zero.";
    return "";
  }
  function showError(input, msg) {
    var err = document.getElementById(input.id + "-error");
    if (msg) { input.setAttribute("aria-invalid", "true"); if (err) { err.textContent = msg; err.hidden = false; } }
    else { input.removeAttribute("aria-invalid"); if (err) { err.textContent = ""; err.hidden = true; } }
  }
  function validate(form) {
    var firstBad = null;
    $$("input[required], input[data-positive]", form).forEach(function (input) {
      var msg = messageFor(input);
      showError(input, msg);
      if (msg && !firstBad) firstBad = input;
    });
    return firstBad;
  }
  function liveFix(form) {
    form.addEventListener("input", function (e) {
      if (form.getAttribute("data-tried") && e.target.matches("input[required], input[data-positive]"))
        showError(e.target, messageFor(e.target));
    });
  }
  function val(id) { var el = document.getElementById(id); return el ? el.value.trim() : ""; }

  // Shared "form first, details after" behaviour.
  function formFirst(opts) {
    var form = document.getElementById(opts.form);
    var reveal = document.getElementById(opts.reveal);
    var status = document.getElementById(opts.status);
    var warn = document.getElementById(opts.warn);
    var honeypot = $('input[name="website"]', form);
    var submit = $('button[type="submit"]', form);
    liveFix(form);

    function open(saved) {
      opts.fill();
      warn.hidden = saved;
      form.hidden = true;
      reveal.hidden = false;
      reveal.focus();
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      form.setAttribute("data-tried", "1");
      status.textContent = "";
      status.removeAttribute("data-tone");
      if (honeypot && honeypot.value !== "") { open(true); return; }    // spam trap
      var bad = validate(form);
      if (bad) {
        status.setAttribute("data-tone", "warn");
        status.textContent = "Please fill in the highlighted fields to continue.";
        bad.focus();
        return;
      }
      submit.disabled = true;
      status.textContent = "Saving…";
      opts.send(opts.collect()).then(function () {
        submit.disabled = false; status.textContent = ""; open(true);
      }, function () {
        // Not connected (or failed): still show the details, and ask them to email us.
        submit.disabled = false; status.textContent = ""; open(false);
      });
    });

    $$('[data-back="' + opts.name + '"]').forEach(function (b) {
      b.addEventListener("click", function () {
        reveal.hidden = true;
        form.hidden = false;
        var first = $("input", form);
        if (first) first.focus();
      });
    });
  }

  /* ---------- 4. Zelle ---------- */
  if (document.getElementById("zelle-form")) {
    formFirst({
      name: "zelle", form: "zelle-form", reveal: "zelle-reveal", status: "zelle-status", warn: "zelle-warn",
      send: function (data) { return submitZelleDonation(data); },
      collect: function () {
        return {
          name: val("zg-name"), email: val("zg-email"), amount: num(val("zg-amount")),
          date: val("zg-date"), fund: val("zg-fund"),
          monthly: document.getElementById("zg-monthly").checked,
          anonymous: document.getElementById("zg-anonymous").checked,
          source: "donate-page", submittedAt: new Date().toISOString(), page: window.location.href
        };
      },
      fill: function () {
        var first = val("zg-name").split(/\s+/)[0];
        $$("[data-first-name]").forEach(function (el) { el.textContent = first ? ", " + first : ""; });
        $$("[data-zelle-amount]").forEach(function (el) { el.textContent = money(num(val("zg-amount"))); });
        $$("[data-zelle-email]").forEach(function (el) { el.textContent = val("zg-email"); });
      }
    });
  }

  /* ---------- 5. Stock ---------- */
  (function stock() {
    var form = document.getElementById("quick-stock-form");
    if (!form) return;
    var list = document.getElementById("qs-rows");
    var addBtn = document.getElementById("qs-add");
    var rowsStatus = document.getElementById("qs-rows-status");
    var seq = 1;

    function rows() { return $$("[data-stock-row]", list); }
    function relabel() {
      var all = rows();
      all.forEach(function (row, i) {
        var suffix = all.length > 1 ? " (" + (i + 1) + ")" : "";
        $('label[for^="qs-ticker"]', row).textContent = "Stock or ticker" + suffix;
        $('label[for^="qs-shares"]', row).textContent = "Shares" + suffix;
        var rm = $(".remove-row-btn", row);
        if (rm) rm.setAttribute("aria-label", "Remove stock " + (i + 1));
      });
      addBtn.hidden = all.length >= 20;
    }
    addBtn.addEventListener("click", function () {
      var row = rows()[0].cloneNode(true);
      seq++;
      $$("input", row).forEach(function (input) {
        var id = "qs-" + input.name + "-" + seq;
        var label = $('label[for="' + input.id + '"]', row);
        var err = $("#" + input.id + "-error", row);
        if (label) label.setAttribute("for", id);
        if (err) { err.id = id + "-error"; err.hidden = true; err.textContent = ""; }
        input.id = id;
        input.value = "";
        input.removeAttribute("aria-invalid");
        input.setAttribute("aria-describedby", id + "-error");
      });
      var old = $(".remove-row-btn", row);
      if (old) old.remove();
      var rm = document.createElement("button");
      rm.type = "button";
      rm.className = "remove-row-btn";
      rm.textContent = "Remove";
      row.appendChild(rm);
      list.appendChild(row);
      relabel();
      $("input", row).focus();
      rowsStatus.textContent = "Stock " + rows().length + " added.";
    });
    list.addEventListener("click", function (e) {
      var btn = e.target.closest(".remove-row-btn");
      if (!btn) return;
      btn.closest("[data-stock-row]").remove();
      relabel();
      addBtn.focus();
      rowsStatus.textContent = "Stock removed. " + rows().length + " listed.";
    });

    function stocks() {
      return rows().map(function (row) {
        return {
          ticker: $('input[name="ticker"]', row).value.trim().toUpperCase(),
          shares: num($('input[name="shares"]', row).value)
        };
      });
    }

    formFirst({
      name: "stock", form: "quick-stock-form", reveal: "stock-reveal", status: "qs-status", warn: "stock-warn",
      send: function (data) { return submitStockDonation(data); },
      collect: function () {
        return {
          name: val("qs-name"), email: val("qs-email"), phone: "",
          address: { street: val("qs-street"), city: val("qs-city"), state: val("qs-state"), zip: val("qs-zip") },
          stocks: stocks(), brokerage: val("qs-brokerage"),
          transferDate: "", notes: "", anonymous: false,
          source: "donate-page", submittedAt: new Date().toISOString(), page: window.location.href
        };
      },
      fill: function () {
        var ul = document.getElementById("stock-summary");
        ul.innerHTML = "";
        stocks().forEach(function (s) {
          var li = document.createElement("li");
          li.textContent = s.ticker + ": " + s.shares + (s.shares === 1 ? " share" : " shares");
          ul.appendChild(li);
        });
        $$("[data-stock-email]").forEach(function (el) { el.textContent = val("qs-email"); });
        // Show the steps for the brokerage they typed; fall back to the general steps.
        var typed = val("qs-brokerage").toLowerCase();
        var found = false;
        $$("[data-broker]").forEach(function (box) {
          var words = (box.getAttribute("data-broker-match") || "").split("|").filter(Boolean);
          var hit = !found && words.some(function (w) { return typed.indexOf(w) !== -1; });
          box.hidden = !hit;
          if (hit) found = true;
        });
        var generic = $("[data-broker-generic]");
        if (generic) generic.hidden = found;
      }
    });
    relabel();
  })();
})();
