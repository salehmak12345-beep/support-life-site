/* ============================================================
   supportlives.org. All the interactive behaviour on the site.
   Plain JavaScript, no framework, no build step.

   Runs once per visit
     1. Header: shadow, hides on the way down, returns on the way up
     2. Menus: Programs dropdown and the phone menu
     3. Desktop menu highlight that slides between items
     4. Floating donate button

   Runs for the page content (initPage)
     5. Benefit dinner: days to go, flyer tilt, hides after the event
     6. Headings and photos that settle in as you reach them
     7. Delivery truck that drives as you scroll
     8. Hub list and map
     9. Count-up numbers
    10. Copy buttons
    11. "What's in the box" carousel
    12. Forms

   Everything here respects "reduce motion", and the page is fully
   readable if this file never loads.
   ============================================================ */
(function () {
  "use strict";

  var reduced = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var hasIO = "IntersectionObserver" in window;

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function clamp(n, a, b) { return Math.min(b, Math.max(a, n)); }

  /* ============================================================
     1. Header
     ============================================================ */
  (function setupHeader() {
    var header = $(".site-header");
    if (!header) return;
    var last = window.scrollY, ticking = false;
    function update() {
      ticking = false;
      var y = window.scrollY;
      header.setAttribute("data-stuck", y > 44 ? "true" : "false");
      if (Math.abs(y - last) > 6) {
        var hide = y > last && y > 480 && !document.documentElement.classList.contains("menu-open");
        header.setAttribute("data-away", hide ? "true" : "false");
        last = y;
      }
    }
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    // Tabbing into the header always brings it back.
    header.addEventListener("focusin", function () { header.setAttribute("data-away", "false"); });
    update();
  })();

  /* ============================================================
     2. Menus
     ============================================================ */
  function setupDisclosure(triggerId, panelId, opts) {
    var trigger = document.getElementById(triggerId);
    var panel = document.getElementById(panelId);
    if (!trigger || !panel) return;
    opts = opts || {};

    var scrim;
    if (opts.fullPanel) {
      scrim = document.createElement("div");
      scrim.className = "nav-scrim";
      scrim.hidden = true;
      document.body.appendChild(scrim);
      // Rotating to a wide screen swaps in the desktop menu, so close this one.
      window.matchMedia("(min-width: 1024px)").addEventListener("change", function (e) {
        if (e.matches && isOpen()) close(false);
      });
    }

    function isOpen() { return trigger.getAttribute("aria-expanded") === "true"; }
    function setInert(on) {
      ["#main", ".site-footer", ".event-bar", ".float-cta"].forEach(function (sel) {
        var el = $(sel);
        if (el) el.inert = on;
      });
    }

    function open() {
      trigger.setAttribute("aria-expanded", "true");
      panel.hidden = false;
      if (!opts.fullPanel) return;
      // Keep the page behind the phone menu still, dimmed, and out of reach.
      setInert(true);
      document.documentElement.classList.add("menu-open");
      panel.style.maxHeight = (window.innerHeight - trigger.closest(".nav-bar").getBoundingClientRect().bottom) + "px";
      panel.scrollTop = 0;
      scrim.hidden = false;
      trigger.setAttribute("aria-label", "Close menu");
    }

    function close(returnFocus) {
      trigger.setAttribute("aria-expanded", "false");
      panel.hidden = true;
      if (opts.fullPanel) {
        setInert(false);
        document.documentElement.classList.remove("menu-open");
        scrim.hidden = true;
        trigger.setAttribute("aria-label", "Menu");
      }
      if (returnFocus) trigger.focus();
    }

    trigger.addEventListener("click", function () { isOpen() ? close(false) : open(); });

    // Escape closes and puts focus back on the button that opened it.
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && isOpen()) { e.preventDefault(); close(true); }
    });
    // A click anywhere outside closes it.
    document.addEventListener("pointerdown", function (e) {
      if (!isOpen() || panel.contains(e.target) || trigger.contains(e.target)) return;
      close(false);
    });
    // Following a link inside the panel closes it.
    panel.addEventListener("click", function (e) {
      if (e.target.closest("a")) close(false);
    });

    close(false);
  }
  setupDisclosure("programs-toggle", "programs-menu");
  setupDisclosure("menu-toggle", "menu-panel", { fullPanel: true });

  /* ============================================================
     3. Desktop menu highlight
     ============================================================ */
  (function setupGlow() {
    var list = $(".nav-list");
    if (!list || !window.matchMedia("(hover: hover)").matches) return;
    var glow = document.createElement("li");
    glow.className = "nav-glow";
    glow.setAttribute("aria-hidden", "true");
    list.appendChild(glow);
    $$(":scope > li:not(.nav-glow) > a, :scope > li:not(.nav-glow) > button", list).forEach(function (item) {
      item.addEventListener("pointerenter", function () {
        var li = item.parentElement;
        var fresh = glow.getAttribute("data-on") !== "true";
        if (fresh) glow.style.transition = "opacity .2s ease";
        glow.style.width = li.offsetWidth + "px";
        glow.style.transform = "translateX(" + li.offsetLeft + "px)";
        glow.setAttribute("data-on", "true");
        if (fresh) requestAnimationFrame(function () { requestAnimationFrame(function () { glow.style.transition = ""; }); });
      });
    });
    list.addEventListener("pointerleave", function () { glow.setAttribute("data-on", "false"); });
  })();

  /* ============================================================
     4. Floating donate button (steps aside for the footer)
     ============================================================ */
  (function setupFloatCta() {
    var bar = document.getElementById("float-cta");
    if (!bar) return;
    var link = $("a", bar);
    function update() {
      var y = window.scrollY || document.documentElement.scrollTop;
      var footer = $(".site-footer");
      var footerTop = footer ? footer.getBoundingClientRect().top : Infinity;
      var show = y > 520 && footerTop > window.innerHeight - 40 && !bar.hasAttribute("data-off");
      bar.setAttribute("data-on", show ? "true" : "false");
      bar.setAttribute("aria-hidden", show ? "false" : "true");
      if (link) link.setAttribute("tabindex", show ? "0" : "-1");
    }
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    update();
  })();

  /* ============================================================
     Page content
     ============================================================ */
  function onceSeen(nodes, options, fn) {
    if (!nodes.length) return;
    if (!hasIO) { nodes.forEach(fn); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        fn(e.target);
      });
    }, options);
    nodes.forEach(function (n) { io.observe(n); });
  }

  /* ---------- 5. Benefit dinner ---------- */
  function setupEvent() {
    // Hide event notices once the event is over.
    $$("[data-event-until]").forEach(function (el) {
      if (Date.now() >= Date.parse(el.getAttribute("data-event-until"))) el.hidden = true;
    });

    // Whole days left, counted on the California calendar.
    $$("[data-days-to]").forEach(function (el) {
      var today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(new Date());
      var days = Math.round((Date.parse(el.getAttribute("data-days-to")) - Date.parse(today)) / 86400000);
      if (!(days >= 0)) return;
      var big = $("strong", el), small = $("span", el);
      if (days === 0) { big.textContent = "Tonight"; small.textContent = "at 6 PM"; el.setAttribute("data-word", ""); }
      else if (days === 1) { big.textContent = "Tomorrow"; small.textContent = "at 6 PM"; el.setAttribute("data-word", ""); }
      else { big.textContent = days; small.textContent = "days to go"; }
      el.hidden = false;
    });

    // The flyer leans toward the pointer.
    var flyer = $(".event-flyer");
    if (!flyer || reduced || !window.matchMedia("(hover: hover)").matches) return;
    flyer.addEventListener("pointermove", function (e) {
      var r = flyer.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      flyer.style.setProperty("--ry", ((x - .5) * 9).toFixed(2) + "deg");
      flyer.style.setProperty("--rx", ((.5 - y) * 7).toFixed(2) + "deg");
      flyer.style.setProperty("--gx", (x * 100).toFixed(1) + "%");
      flyer.style.setProperty("--gy", (y * 100).toFixed(1) + "%");
    });
    flyer.addEventListener("pointerleave", function () {
      flyer.style.setProperty("--ry", "0deg");
      flyer.style.setProperty("--rx", "0deg");
    });
  }

  /* ---------- 6. Headings and photos ---------- */
  function splitWords(el) {
    var n = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 1) { walk(child); return; }
        if (child.nodeType !== 3 || !child.textContent.trim()) return;
        var frag = document.createDocumentFragment();
        child.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(" ")); return; }
          var w = document.createElement("span");
          w.className = "w";
          w.style.setProperty("--i", n++);
          w.textContent = part;
          frag.appendChild(w);
        });
        node.replaceChild(frag, child);
      });
    })(el);
  }
  function setupReveals(root) {
    if (reduced || !hasIO) {
      $$("[data-reveal]", root).forEach(function (n) { n.classList.add("is-in"); });
      return;
    }
    var heads = $$("h1:not(.sr-only), h2", root).filter(function (h) {
      return !h.closest(".gbox, [hidden]") && !h.classList.contains("is-in");
    });
    heads.forEach(splitWords);
    onceSeen(heads, { threshold: .2 }, function (h) { h.classList.add("is-in"); });
    onceSeen($$("[data-reveal]", root), { threshold: .12, rootMargin: "0px 0px -6% 0px" }, function (n) { n.classList.add("is-in"); });
    onceSeen($$(".steps", root), { threshold: .35 }, function (n) { n.classList.add("is-in"); });
  }

  /* ---------- 7. Delivery truck ----------
     The road is the curve y(t) = .8 - .55 sin(pi t). The same formula drew
     the hill, so the truck always sits on it at any screen width. */
  function setupRoute(root) {
    $$("[data-route]", root).forEach(function (scene) {
      var truck = $(".route-truck", scene), house = $(".route-house", scene), boxes = $(".route-boxes", scene);
      if (!truck || !house) return;
      var pos = 0, target = 0, W = 0, H = 0, tw = 0, th = 0, road = 16, from = 0, to = 0, running = false, visible = !hasIO;

      function measure() {
        // Drawn elements have no offsetWidth, so measure what is on screen.
        var s = scene.getBoundingClientRect(), css = getComputedStyle(truck);
        W = s.width; H = s.height;
        tw = parseFloat(css.width); th = parseFloat(css.height);
        road = parseFloat(getComputedStyle(scene).getPropertyValue("--road")) || 16;
        from = (boxes.getBoundingClientRect().right - s.left + tw / 2 + 8) / W;
        to = (house.getBoundingClientRect().left - s.left - tw / 2 - 2) / W;
      }
      function place(t) {
        var y = (.8 - .55 * Math.sin(Math.PI * t)) * H;
        var slope = Math.atan2(-.55 * Math.PI * Math.cos(Math.PI * t) * H, W);
        truck.style.transform = "translate(" + (t * W - tw / 2).toFixed(2) + "px," + (y - th - road * .22).toFixed(2) + "px) rotate(" + slope.toFixed(4) + "rad)";
        truck.style.setProperty("--spin", (t * W / (tw * .09)).toFixed(3) + "rad");
        scene.setAttribute("data-home", t >= to - .004 ? "true" : "false");
      }
      function read() {
        var r = scene.getBoundingClientRect(), vh = window.innerHeight;
        // Sets off as the road comes into view, arrives around mid-screen.
        var p = clamp((vh * .97 - r.top) / (vh * .52), 0, 1);
        p = p * p * (3 - 2 * p);
        target = from + (to - from) * p;
      }
      function step() {
        pos += (target - pos) * .13;
        if (Math.abs(target - pos) < .0004) pos = target;
        place(pos);
        if (pos !== target) requestAnimationFrame(step); else running = false;
      }
      function kick() {
        if (!visible) return;
        read();
        if (!running) { running = true; requestAnimationFrame(step); }
      }

      measure();
      if (reduced) { place(to); return; }
      pos = from; place(from);
      if (hasIO) {
        new IntersectionObserver(function (e) { visible = e[0].isIntersecting; kick(); }, { rootMargin: "80px" }).observe(scene);
      }
      window.addEventListener("scroll", kick, { passive: true });
      window.addEventListener("resize", function () { measure(); read(); pos = target; place(pos); }, { passive: true });
      if (scene.hasAttribute("data-route-auto")) {
        // No scrolling to do on a short page, so just drive.
        read = function () { target = to; };
      }
      kick();
    });
  }

  /* ---------- 8. Hubs (the list and the map drive each other) ---------- */
  function setupHubs(root) {
    var items = $$(".hub-item", root);
    if (!items.length) return;
    var pins = $$(".hub-pin", root);

    function currentIndex() {
      for (var i = 0; i < items.length; i++) {
        if (items[i].getAttribute("data-open") === "true") return i;
      }
      return -1;
    }
    function select(index) {
      items.forEach(function (li, i) {
        var btn = $(".hub-btn", li), detail = $(".hub-detail", li), on = i === index;
        li.setAttribute("data-open", on ? "true" : "false");
        if (btn) btn.setAttribute("aria-expanded", on ? "true" : "false");
        if (detail) detail.hidden = !on;
      });
      pins.forEach(function (pin, i) { pin.setAttribute("data-on", i === index ? "true" : "false"); });
    }

    var first = currentIndex();
    if (pins[first]) pins[first].setAttribute("data-on", "true");

    items.forEach(function (li, i) {
      var btn = $(".hub-btn", li);
      if (btn) btn.addEventListener("click", function () { select(currentIndex() === i ? -1 : i); });
      // Pointing at a city in the list lifts its pin on the map.
      li.addEventListener("pointerenter", function () { if (pins[i]) pins[i].setAttribute("data-near", "true"); });
      li.addEventListener("pointerleave", function () { if (pins[i]) pins[i].setAttribute("data-near", "false"); });
    });
    pins.forEach(function (pin, i) {
      pin.addEventListener("click", function () {
        select(i);
        // On phones the map and the open city stay on screen together.
        if (items[i].scrollIntoView && window.innerWidth >= 900) {
          items[i].scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "nearest" });
        }
      });
    });
  }

  /* ---------- 9. Count-up numbers ---------- */
  function setupStats(root) {
    var els = $$("[data-countup]", root);
    if (reduced || !hasIO) return;   // the final number is already in the HTML
    els.forEach(function (el) { el.setAttribute("aria-label", el.textContent); });
    onceSeen(els, { threshold: .6 }, function (el) {
      var to = Number(el.getAttribute("data-countup")), suffix = el.getAttribute("data-suffix") || "";
      el.style.minWidth = Math.ceil(el.getBoundingClientRect().width) + "px";   // so nothing beside it moves
      var start = performance.now(), dur = 2000;
      (function tick(now) {
        var p = clamp((now - start) / dur, 0, 1);
        var eased = p === 1 ? 1 : 1 - Math.pow(2, -10 * p);
        el.textContent = Math.round(to * eased).toLocaleString("en-US") + suffix;
        if (p < 1) requestAnimationFrame(tick);
        else el.style.minWidth = "";
      })(start);
    });
  }

  /* ---------- 10. Copy buttons ----------
     Any <button data-copy="..."> copies that text: the Zelle address
     and the stock transfer details on /donate/. */
  function setupCopy(root) {
    $$("button[data-copy]", root).forEach(function (btn) {
      var text = btn.getAttribute("data-copy") || "";
      var labelHTML = btn.innerHTML;   // keeps any screen-reader-only words
      var timer;
      function done() {
        btn.textContent = "Copied";
        btn.setAttribute("data-done", "true");
        clearTimeout(timer);
        timer = setTimeout(function () { btn.innerHTML = labelHTML; btn.removeAttribute("data-done"); }, 2400);
      }
      function fallback() {
        var ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand("copy"); done(); } catch (err) {}
        document.body.removeChild(ta);
      }
      btn.addEventListener("click", function () {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback);
        else fallback();
      });
    });
  }

  /* ---------- 11. "What's in the box" ----------
     Moves on its own, but stops on hover, on focus, when the tab is hidden,
     and entirely under reduced motion. There is a real pause button because
     moving content needs one. */
  function setupBoxroll(root) {
    $$("[data-boxroll]", root).forEach(function (box) {
      var slides = $$(".boxroll-slide", box);
      var dots = $$("[data-boxroll-dot]", box);
      var prev = $("[data-boxroll-prev]", box), next = $("[data-boxroll-next]", box), pauseBtn = $("[data-boxroll-pause]", box);
      if (slides.length < 2) return;
      var index = 0, timer = null, paused = reduced, DELAY = 5000;

      function show(i) {
        index = (i + slides.length) % slides.length;
        slides.forEach(function (s, n) { s.setAttribute("data-on", n === index ? "true" : "false"); });
        dots.forEach(function (d, n) {
          if (n === index) d.setAttribute("aria-current", "true"); else d.removeAttribute("aria-current");
        });
      }
      function stop() { if (timer) { clearInterval(timer); timer = null; } }
      function start() {
        stop();
        if (paused) return;
        timer = setInterval(function () {
          if (!box.isConnected) { stop(); return; }
          show(index + 1);
        }, DELAY);
      }
      function setPaused(on) {
        paused = on;
        if (pauseBtn) {
          pauseBtn.textContent = on ? "Play" : "Pause";
          pauseBtn.setAttribute("aria-label", on ? "Play the pictures" : "Pause the pictures");
        }
        on ? stop() : start();
      }

      if (prev) prev.addEventListener("click", function () { show(index - 1); start(); });
      if (next) next.addEventListener("click", function () { show(index + 1); start(); });
      dots.forEach(function (d, n) { d.addEventListener("click", function () { show(n); start(); }); });
      if (pauseBtn) {
        pauseBtn.addEventListener("click", function () { setPaused(!paused); });
        if (reduced) setPaused(true);
      }

      // Hovering or tabbing into it should not fight the reader.
      box.addEventListener("pointerenter", stop);
      box.addEventListener("pointerleave", start);
      box.addEventListener("focusin", stop);
      box.addEventListener("focusout", function (e) { if (!box.contains(e.relatedTarget)) start(); });
      document.addEventListener("visibilitychange", function () { document.hidden ? stop() : start(); });

      // Arrow keys and a swipe both move between pictures.
      box.addEventListener("keydown", function (e) {
        if (e.key === "ArrowLeft") { e.preventDefault(); show(index - 1); start(); }
        if (e.key === "ArrowRight") { e.preventDefault(); show(index + 1); start(); }
      });
      var x0 = null;
      box.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
      box.addEventListener("touchend", function (e) {
        if (x0 === null) return;
        var dx = e.changedTouches[0].clientX - x0;
        x0 = null;
        if (Math.abs(dx) > 40) { show(index + (dx < 0 ? 1 : -1)); start(); }
      }, { passive: true });

      show(0);
      start();
    });
  }

  /* ---------- 12. Forms ----------
     Volunteer and contact save to Netlify Forms, the same place the Zelle and
     stock forms go (see donation-backend.js). Netlify learns each form from the
     data-netlify attribute in the page, stores every submission, and emails it
     to the addresses set in the Netlify dashboard. */
  function sendForm(name, fields) {
    var host = window.location.hostname, body = new URLSearchParams();
    body.append("form-name", name);
    Object.keys(fields).forEach(function (k) { body.append(k, fields[k]); });
    body.append("website", "");
    if (host === "localhost" || host === "127.0.0.1" || host === "") {
      console.info("[" + name + "] PREVIEW ONLY, not sent anywhere:", body.toString());
      return new Promise(function (resolve) { setTimeout(resolve, 400); });
    }
    return fetch("/", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString()
    }).then(function (r) {
      if (!r.ok) throw new Error("Netlify Forms returned " + r.status);
    });
  }

  var FORMS = {
    volunteer: {
      fields: ["name", "email", "phone", "hub", "skill", "reason", "notes"],
      thanks: "Your sign-up is in. We'll reach out with your hub's volunteer days."
    },
    contact: {
      fields: ["name", "email", "message"],
      thanks: "We got your message and we'll reply as soon as we can."
    }
  };

  function setupForms(root) {
    $$("form[data-form]", root).forEach(function (form) {
      var kind = FORMS[form.getAttribute("data-form")];
      var status = $(".form-status", form), button = $('button[type="submit"]', form);
      if (!kind) return;

      function finish(first) {
        var done = document.createElement("div");
        done.className = "form-done";
        done.setAttribute("role", "status");
        done.tabIndex = -1;
        done.innerHTML = '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="32"/><path pathLength="1" d="M19 33.5l9 9L46 23"/></svg><h2></h2><p></p>';
        $("h2", done).textContent = "Thanks" + (first ? ", " + first : "") + "!";
        $("p", done).textContent = kind.thanks;
        form.replaceChildren(done);
        done.focus({ preventScroll: true });
        done.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
      }

      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var data = new FormData(form), out = {};
        var first = (data.get("name") || "").trim().split(/\s+/)[0];
        if (data.get("website")) { finish(first); return; }   // spam trap
        kind.fields.forEach(function (k) {
          out[k] = data.getAll(k).map(function (x) { return String(x).trim(); }).filter(Boolean).join(", ");
        });
        button.disabled = true;
        status.removeAttribute("data-tone");
        status.textContent = "Sending…";
        sendForm(form.getAttribute("data-form"), out).then(function () { finish(first); }, function () {
          button.disabled = false;
          status.setAttribute("data-tone", "warn");
          status.textContent = "That didn't go through. Please call (510) 541-6293 or email sal@supportlives.org and we'll get right back to you.";
          status.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
        });
      });
    });
  }

  function initPage() {
    var root = document.getElementById("main") || document;
    setupEvent();
    setupReveals(root);
    setupRoute(root);
    setupHubs(root);
    setupStats(root);
    setupCopy(root);
    setupBoxroll(root);
    setupForms(root);
  }
  window.SupportLife = { initPage: initPage };
  initPage();
})();
