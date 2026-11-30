// =========================================================
// CUPCAKE KINGDOM — shared behaviour
// =========================================================

document.addEventListener("DOMContentLoaded", function () {
  initNavToggle();
  initCarousel();
  initScrollReveal();
  initContactForm();
  initHeroSprinkles();
  initSprinkleBurst();
  initFactsRibbon();
});

/* ---------------------------------------------------------
   Fun-facts ribbon
   Repeats the facts until they fill the screen, then
   doubles them so the CSS animation can loop seamlessly.
--------------------------------------------------------- */
function initFactsRibbon() {
  var ribbon = document.getElementById("factsRibbon");
  if (!ribbon || prefersReducedMotion()) return;

  var track = ribbon.querySelector(".ribbon-track");
  var set = track.querySelector(".ribbon-set");
  var original = Array.prototype.slice.call(set.children);

  function build() {
    // reset to the original facts
    track.querySelectorAll(".ribbon-set").forEach(function (el, i) { if (i > 0) el.remove(); });
    set.innerHTML = "";
    original.forEach(function (li) { set.appendChild(li); });

    // repeat facts until one set is wider than the ribbon
    var guard = 0;
    while (set.scrollWidth < ribbon.clientWidth && guard++ < 20) {
      original.forEach(function (li) {
        var copy = li.cloneNode(true);
        copy.setAttribute("aria-hidden", "true");
        set.appendChild(copy);
      });
    }

    // second identical set for the seamless loop
    var twin = set.cloneNode(true);
    twin.setAttribute("aria-hidden", "true");
    track.appendChild(twin);

    // keep a gentle, constant speed whatever the screen size (~45px per second)
    track.style.setProperty("--ribbon-duration", Math.round(set.scrollWidth / 45) + "s");
  }

  build();
  var lastWidth = window.innerWidth;
  window.addEventListener("resize", function () {
    if (window.innerWidth !== lastWidth) { lastWidth = window.innerWidth; build(); }
  });
}

var SPRINKLE_COLOURS = ["#FF3E9A", "#22CFCF", "#FFC94A", "#FF8CC6", "#FFFFFF", "#B57BFF"];

function prefersReducedMotion() {
  return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/* ---------------------------------------------------------
   Falling sprinkles in the hero
   Drawn on a canvas; pauses when the hero is off screen and
   is skipped entirely for visitors who prefer less motion.
--------------------------------------------------------- */
function initHeroSprinkles() {
  var canvas = document.getElementById("heroSprinkles");
  if (!canvas || !canvas.getContext || prefersReducedMotion()) return;

  var ctx = canvas.getContext("2d");
  var hero = canvas.parentElement;
  var sprinkles = [];
  var width = 0, height = 0, running = false, lastTime = 0;

  var MAX_TRAIL = 70;   // cap on extra sprinkles dropped by the mouse / taps
  var trailCount = 0, lastDrop = 0;

  function makeSprinkle(startAnywhere) {
    return {
      x: Math.random() * width,
      y: startAnywhere ? Math.random() * height : -20,
      len: 8 + Math.random() * 6,
      speed: 25 + Math.random() * 35,          // pixels per second
      drift: (Math.random() - 0.5) * 20,
      angle: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 2,
      colour: SPRINKLE_COLOURS[Math.floor(Math.random() * SPRINKLE_COLOURS.length)]
    };
  }

  function resize() {
    var ratio = window.devicePixelRatio || 1;
    width = hero.clientWidth;
    height = hero.clientHeight;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    var target = Math.round(Math.min(80, Math.max(35, width / 16)));
    sprinkles = sprinkles.filter(function (s) { return !s.trail; });
    trailCount = 0;
    while (sprinkles.length < target) sprinkles.push(makeSprinkle(true));
    sprinkles.length = target;
  }

  function frame(time) {
    if (!running) return;
    var dt = Math.min((time - lastTime) / 1000 || 0, 0.05);
    lastTime = time;
    ctx.clearRect(0, 0, width, height);
    for (var i = sprinkles.length - 1; i >= 0; i--) {
      var s = sprinkles[i];
      s.y += s.speed * dt;
      s.x += s.drift * dt;
      s.angle += s.spin * dt;
      if (s.y > height + 20) {
        if (s.trail) { sprinkles.splice(i, 1); trailCount--; continue; }
        sprinkles[i] = s = makeSprinkle(false);
      }
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.angle);
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = s.colour;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(-s.len / 2, -2, s.len, 4, 2);
      else ctx.rect(-s.len / 2, -2, s.len, 4);
      ctx.fill();
      ctx.restore();
    }
    requestAnimationFrame(frame);
  }

  function start() { if (!running) { running = true; lastTime = performance.now(); requestAnimationFrame(frame); } }
  function stop() { running = false; }

  // Drop sprinkles from a point (the mouse position, or where a finger taps)
  function dropAt(x, y, count) {
    for (var n = 0; n < count && trailCount < MAX_TRAIL; n++) {
      var s = makeSprinkle(false);
      s.x = x + (Math.random() - 0.5) * 14;
      s.y = y + (Math.random() - 0.5) * 14;
      s.speed = 60 + Math.random() * 60;
      s.drift = (Math.random() - 0.5) * 50;
      s.spin = (Math.random() - 0.5) * 6;
      s.trail = true;
      sprinkles.push(s);
      trailCount++;
    }
  }

  function localPoint(e) {
    var rect = hero.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  hero.addEventListener("pointermove", function (e) {
    if (e.pointerType !== "mouse") return;
    var now = performance.now();
    if (now - lastDrop < 35) return;   // a steady trail, not a flood
    lastDrop = now;
    var p = localPoint(e);
    dropAt(p.x, p.y, 1);
  });

  hero.addEventListener("pointerdown", function (e) {
    var p = localPoint(e);
    dropAt(p.x, p.y, e.pointerType === "mouse" ? 6 : 10);
  });

  resize();
  window.addEventListener("resize", resize);

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      entries[0].isIntersecting ? start() : stop();
    }).observe(hero);
  } else {
    start();
  }
}

/* ---------------------------------------------------------
   Sprinkle burst on buttons marked data-sprinkle-burst
   (the "Get a Quote" button), then scroll to the link.
--------------------------------------------------------- */
function initSprinkleBurst() {
  document.querySelectorAll("[data-sprinkle-burst]").forEach(function (btn) {
    btn.addEventListener("click", function (e) {
      if (prefersReducedMotion() || !document.body.animate) return; // plain jump

      e.preventDefault();
      var rect = btn.getBoundingClientRect();
      var cx = rect.left + rect.width / 2;
      var cy = rect.top + rect.height / 2;

      for (var i = 0; i < 50; i++) {
        var bit = document.createElement("span");
        bit.className = "sprinkle-bit";
        bit.style.left = cx + "px";
        bit.style.top = cy + "px";
        bit.style.background = SPRINKLE_COLOURS[i % SPRINKLE_COLOURS.length];
        document.body.appendChild(bit);

        var angle = Math.random() * Math.PI * 2;
        var dist = 60 + Math.random() * 90;
        var dx = Math.cos(angle) * dist;
        var dy = Math.sin(angle) * dist - 30;
        var rot = Math.random() * 720 - 360;

        bit.animate([
          { transform: "translate(-50%, -50%) rotate(0deg)", opacity: 1 },
          { transform: "translate(calc(-50% + " + dx + "px), calc(-50% + " + (dy + 60) + "px)) rotate(" + rot + "deg)", opacity: 0 }
        ], { duration: 750 + Math.random() * 300, easing: "cubic-bezier(.2,.7,.4,1)" })
          .onfinish = (function (el) { return function () { el.remove(); }; })(bit);
      }

      var target = document.querySelector(btn.getAttribute("href"));
      setTimeout(function () {
        if (target) target.scrollIntoView({ behavior: "smooth" });
      }, 450);
    });
  });
}

/* ---------------------------------------------------------
   Mobile nav toggle
--------------------------------------------------------- */
function initNavToggle() {
  var toggle = document.getElementById("navToggle");
  var links = document.getElementById("navLinks");
  if (!toggle || !links) return;

  toggle.addEventListener("click", function () {
    var isOpen = links.classList.toggle("open");
    toggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
  });

  links.querySelectorAll("a").forEach(function (link) {
    link.addEventListener("click", function () {
      links.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
    });
  });
}

/* ---------------------------------------------------------
   "See My Work" carousel
   One big centre photo, a smaller photo on each side, and
   arrows that step through every photo in the collection.
--------------------------------------------------------- */
function initCarousel() {
  var root = document.getElementById("workCarousel");
  if (!root) return;

  var photos = JSON.parse(root.getAttribute("data-photos"));
  var current = 0;

  var mainImg = document.getElementById("carouselMain");
  var prevImg = document.getElementById("carouselPrev");
  var nextImg = document.getElementById("carouselNext");
  var caption = document.getElementById("carouselCaption");
  var dotsWrap = document.getElementById("carouselDots");
  var prevBtn = document.getElementById("carouselPrevBtn");
  var nextBtn = document.getElementById("carouselNextBtn");

  photos.forEach(function (_, i) {
    var dot = document.createElement("span");
    dot.className = "carousel-dot" + (i === 0 ? " active" : "");
    dot.addEventListener("click", function () { goTo(i); });
    dotsWrap.appendChild(dot);
  });

  function render() {
    var len = photos.length;
    var prevIndex = (current - 1 + len) % len;
    var nextIndex = (current + 1) % len;

    mainImg.src = photos[current].src;
    mainImg.alt = photos[current].alt;
    prevImg.src = photos[prevIndex].src;
    prevImg.alt = photos[prevIndex].alt;
    nextImg.src = photos[nextIndex].src;
    nextImg.alt = photos[nextIndex].alt;
    caption.textContent = photos[current].caption;

    dotsWrap.querySelectorAll(".carousel-dot").forEach(function (dot, i) {
      dot.classList.toggle("active", i === current);
    });
  }

  function goTo(index) {
    var len = photos.length;
    current = (index + len) % len;
    render();
  }

  prevBtn.addEventListener("click", function () { goTo(current - 1); });
  nextBtn.addEventListener("click", function () { goTo(current + 1); });
  prevImg.addEventListener("click", function () { goTo(current - 1); });
  nextImg.addEventListener("click", function () { goTo(current + 1); });

  // Swipe left/right on touch screens
  var touchX = null, touchY = null;
  root.addEventListener("touchstart", function (e) {
    touchX = e.touches[0].clientX;
    touchY = e.touches[0].clientY;
  }, { passive: true });
  root.addEventListener("touchend", function (e) {
    if (touchX === null) return;
    var dx = e.changedTouches[0].clientX - touchX;
    var dy = e.changedTouches[0].clientY - touchY;
    touchX = touchY = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      goTo(dx < 0 ? current + 1 : current - 1);
    }
  }, { passive: true });

  root.addEventListener("keydown", function (e) {
    if (e.key === "ArrowLeft") goTo(current - 1);
    if (e.key === "ArrowRight") goTo(current + 1);
  });

  render();
}

/* ---------------------------------------------------------
   Scroll reveal — sections fade and rise into place
--------------------------------------------------------- */
function initScrollReveal() {
  var items = document.querySelectorAll(".reveal");
  if (!items.length) return;

  if (!("IntersectionObserver" in window)) {
    items.forEach(function (el) { el.classList.add("in-view"); });
    return;
  }

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add("in-view");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });

  items.forEach(function (el) { observer.observe(el); });
}

/* ---------------------------------------------------------
   Contact form
   No backend is wired up yet, so submitting opens the
   visitor's email app with the details pre-filled.
--------------------------------------------------------- */
function initContactForm() {
  var form = document.getElementById("contactForm");
  if (!form) return;

  form.addEventListener("submit", function (e) {
    e.preventDefault();

    var name = form.name.value.trim();
    var email = form.email.value.trim();
    var subject = form.subject.value.trim() || "Cupcake order enquiry";
    var message = form.message.value.trim();

    var body =
      "Name: " + name + "\n" +
      "Email: " + email + "\n\n" +
      message;

    var mailto =
      "mailto:orders.cupcakekingdom@gmail.com" +
      "?subject=" + encodeURIComponent(subject) +
      "&body=" + encodeURIComponent(body);

    window.location.href = mailto;
  });
}
