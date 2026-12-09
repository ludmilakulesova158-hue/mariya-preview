/* ==========================================================================
   Электроэпиляция Марии — поведение страницы
   Без внешних библиотек. Все эффекты деградируют безопасно.
   ========================================================================== */

(function () {
  "use strict";

  var header = document.querySelector("[data-header]");
  var navToggle = document.querySelector("[data-nav-toggle]");
  var mobileNav = document.getElementById("mobile-nav");
  var main = document.getElementById("main");
  var footer = document.getElementById("footer");
  var navOpen = false;
  var closeTimer = null;
  var lastScrollY = window.scrollY || 0;

  /* ----------------------------------------------------------------------
     Шапка: тень при скролле
     ---------------------------------------------------------------------- */
  function updateHeader() {
    if (!header) return;
    var y = window.scrollY || window.pageYOffset;
    header.classList.toggle("is-scrolled", y > 8);
    lastScrollY = y;
  }

  updateHeader();
  window.addEventListener("scroll", updateHeader, { passive: true });

  /* ----------------------------------------------------------------------
     Мобильное меню
     ---------------------------------------------------------------------- */
  function setPageInert(value) {
    [main, footer].forEach(function (el) {
      if (!el) return;
      try {
        el.inert = value;
      } catch (e) {
        /* старые браузеры — просто игнорируем */
      }
    });
  }

  function openNav() {
    if (!mobileNav || !navToggle) return;
    window.clearTimeout(closeTimer);
    mobileNav.hidden = false;
    /* принудительный reflow, чтобы сработал переход */
    void mobileNav.offsetHeight;
    mobileNav.classList.add("is-open");
    navToggle.setAttribute("aria-expanded", "true");
    navToggle.setAttribute("aria-label", "Закрыть меню");
    document.body.classList.add("nav-open");
    setPageInert(true);
    navOpen = true;

    var first = mobileNav.querySelector("a");
    if (first) {
      try {
        first.focus({ preventScroll: true });
      } catch (e) {
        first.focus();
      }
    }
  }

  function closeNav(returnFocus) {
    if (!mobileNav || !navToggle || !navOpen) return;
    mobileNav.classList.remove("is-open");
    navToggle.setAttribute("aria-expanded", "false");
    navToggle.setAttribute("aria-label", "Открыть меню");
    document.body.classList.remove("nav-open");
    setPageInert(false);
    navOpen = false;

    window.clearTimeout(closeTimer);
    closeTimer = window.setTimeout(function () {
      if (!navOpen) mobileNav.hidden = true;
    }, 320);

    if (returnFocus !== false) {
      try {
        navToggle.focus({ preventScroll: true });
      } catch (e) {
        navToggle.focus();
      }
    }
  }

  if (navToggle && mobileNav) {
    navToggle.addEventListener("click", function () {
      if (navOpen) {
        closeNav(true);
      } else {
        openNav();
      }
    });

    mobileNav.addEventListener("click", function (event) {
      var link = event.target.closest("a");
      if (link) closeNav(false);
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && navOpen) {
        event.preventDefault();
        closeNav(true);
      }
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth >= 1040 && navOpen) closeNav(false);
    });
  }

  /* ----------------------------------------------------------------------
     FAQ: одновременно открыт один пункт (фолбэк для старых браузеров)
     ---------------------------------------------------------------------- */
  var faqItems = Array.prototype.slice.call(document.querySelectorAll(".faq__item"));

  faqItems.forEach(function (item) {
    item.addEventListener("toggle", function () {
      if (!item.open) return;
      faqItems.forEach(function (other) {
        if (other !== item && other.open) other.open = false;
      });
    });
  });

  /* ----------------------------------------------------------------------
     Появление блоков
     ---------------------------------------------------------------------- */
  var revealItems = Array.prototype.slice.call(document.querySelectorAll(".reveal"));
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!revealItems.length) {
    /* нечего анимировать */
  } else if (reduceMotion || !("IntersectionObserver" in window)) {
    revealItems.forEach(function (el) {
      el.classList.add("is-inview");
    });
  } else {
    document.documentElement.classList.add("js-ready");

    var revealObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-inview");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.08 }
    );

    revealItems.forEach(function (el) {
      revealObserver.observe(el);
    });
  }

  /* ----------------------------------------------------------------------
     Зоны: линии-указатели от подписей к фигуре
     ---------------------------------------------------------------------- */
  (function () {
    var cols = Array.prototype.slice.call(document.querySelectorAll(".zones__col"));
    if (!cols.length) return;

    var NS = "http://www.w3.org/2000/svg";

    function draw() {
      cols.forEach(function (col) {
        var svg = col.querySelector(".zones__lines");
        var img = col.querySelector(".zones__figure img");
        if (!svg || !img) return;
        while (svg.firstChild) svg.removeChild(svg.firstChild);

        var cr = col.getBoundingClientRect();
        var ir = img.getBoundingClientRect();
        if (!cr.width || !ir.width) return;

        svg.setAttribute("viewBox", "0 0 " + cr.width + " " + cr.height);
        var bend = window.innerWidth >= 900 ? 22 : 12;

        Array.prototype.forEach.call(col.querySelectorAll(".zones__item[data-point]"), function (li) {
          var point = li.getAttribute("data-point").split(",");
          var lr = li.getBoundingClientRect();
          var x1 = lr.left - cr.left - 6;
          var y1 = lr.top - cr.top + lr.height / 2;
          var xb = x1 - bend;
          var x2 = ir.left - cr.left + ir.width * (parseFloat(point[0]) / 100);
          var y2 = ir.top - cr.top + ir.height * (parseFloat(point[1]) / 100);

          var line = document.createElementNS(NS, "polyline");
          line.setAttribute("points", x1.toFixed(1) + "," + y1.toFixed(1) + " " + xb.toFixed(1) + "," + y1.toFixed(1) + " " + x2.toFixed(1) + "," + y2.toFixed(1));
          svg.appendChild(line);

          var dot = document.createElementNS(NS, "circle");
          dot.setAttribute("cx", x2.toFixed(1));
          dot.setAttribute("cy", y2.toFixed(1));
          dot.setAttribute("r", window.innerWidth >= 900 ? "3.5" : "3");
          svg.appendChild(dot);
        });
      });
    }

    function schedule() {
      window.requestAnimationFrame(draw);
    }

    window.addEventListener("load", schedule);
    window.addEventListener("resize", schedule);

    var imgs = Array.prototype.slice.call(document.querySelectorAll(".zones__figure img"));
    imgs.forEach(function (img) {
      if (!img.complete) img.addEventListener("load", schedule);
    });

    if ("ResizeObserver" in window) {
      var ro = new ResizeObserver(schedule);
      cols.forEach(function (col) {
        ro.observe(col);
      });
    }

    schedule();
  })();

  /* ----------------------------------------------------------------------
     Плавная прокрутка к якорям с учётом липкой шапки
     ---------------------------------------------------------------------- */
  document.addEventListener("click", function (event) {
    var link = event.target.closest('a[href^="#"]');
    if (!link) return;

    var hash = link.getAttribute("href");
    if (!hash || hash === "#") return;

    var target = document.querySelector(hash);
    if (!target) return;

    event.preventDefault();
    closeNav(false);
    target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });

    if (history.replaceState) {
      history.replaceState(null, "", hash);
    }
  });
})();
