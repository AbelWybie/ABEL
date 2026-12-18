/* ==========================================================
   ABEL WANG — main.js
   只做四件事：滚动渐入 / 标题微缩放 / 图片视差 / 视频进场自动播
   ========================================================== */

(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1. 导航滚动态 ---------- */
  var nav = document.getElementById('nav');
  function onScrollNav() {
    if (window.scrollY > 40) nav.classList.add('scrolled');
    else nav.classList.remove('scrolled');
  }

  /* ---------- 2. 滚动渐入（每个板块里的元素错开 80ms） ---------- */
  var revealEls = [].slice.call(document.querySelectorAll('.reveal'));
  if (reduce) {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  } else if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        var group = el.parentElement ? [].slice.call(el.parentElement.children).filter(function (n) {
          return n.classList && n.classList.contains('reveal');
        }) : [];
        var idx = group.indexOf(el);
        var delay = idx > 0 ? Math.min(idx * 80, 480) : 0;
        setTimeout(function () { el.classList.add('in'); }, delay);
        io.unobserve(el);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- 3. 首屏标题随滚动微缩放 ---------- */
  var titleLines = [].slice.call(document.querySelectorAll('.hero-title .line'));
  var interlude = document.querySelector('.interlude p');
  var parallaxEls = [].slice.call(document.querySelectorAll('[data-parallax]'));

  var ticking = false;

  function update() {
    var y = window.scrollY;

    /* 标题：1.0 → 1.08 */
    if (!reduce && titleLines.length) {
      var p = Math.min(y / 700, 1);
      var scale = 1 + p * 0.08;
      var opacity = 1 - p * 0.45;
      titleLines.forEach(function (el) {
        el.style.transform = 'scale(' + scale.toFixed(4) + ')';
        el.style.opacity = opacity.toFixed(3);
      });
    }

    /* 转场文字：从下往上掠过 */
    if (!reduce && interlude) {
      var rect = interlude.getBoundingClientRect();
      var vh = window.innerHeight;
      if (rect.top < vh && rect.bottom > 0) {
        var prog = (vh - rect.top) / (vh + rect.height);
        interlude.style.transform = 'translateY(' + ((0.5 - prog) * 90).toFixed(1) + 'px)';
      }
    }

    /* 视差：图片比页面慢一点 */
    if (!reduce && parallaxEls.length) {
      var vh2 = window.innerHeight;
      parallaxEls.forEach(function (fig) {
        var r = fig.getBoundingClientRect();
        if (r.top > vh2 || r.bottom < 0) return;
        var mid = (r.top + r.bottom) / 2;
        var offset = (mid - vh2 / 2) * 0.06;
        var img = fig.querySelector('img');
        if (img && !img.dataset.scaled) { img.dataset.scaled = '1'; img.style.transformOrigin = 'center center'; }
        if (img) img.style.transform = 'translate3d(0,' + offset.toFixed(1) + 'px,0) scale(1.06)';
      });
    }

    ticking = false;
  }

  function onScroll() {
    if (!ticking) {
      window.requestAnimationFrame(update);
      ticking = true;
    }
  }

  window.addEventListener('scroll', function () { onScrollNav(); onScroll(); }, { passive: true });
  window.addEventListener('resize', onScroll);
  onScrollNav();
  update();

  /* ---------- 4. 视频：进入视口先静音预览，点击才出声 ---------- */
  var neon = document.getElementById('neon-video');
  var neonBtn = document.getElementById('neon-play');
  if (neon && neonBtn) {
    var player = neon.closest('.neon-player');
    neon.muted = true;
    var armed = false;
    var tryPreview = function () {
      if (armed) return;
      var p = neon.play();
      if (!p) return;
      p.then(function () { armed = true; }).catch(function () {});
    };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (e.isIntersecting) { tryPreview(); }
          else if (!player.classList.contains('playing')) { neon.pause(); }
        });
      }, { threshold: 0.35 }).observe(neon);
    }
    /* 页面加载后补一次，等浏览器结束首屏布局 */
    window.addEventListener('load', function () { setTimeout(tryPreview, 600); });
    document.addEventListener('visibilitychange', tryPreview);
    neonBtn.addEventListener('click', function () {
      neon.muted = false;
      neon.currentTime = 0;
      neon.loop = true;
      var p = neon.play();
      if (p && p.catch) p.catch(function () {});
      player.classList.add('playing');
    });
    neon.addEventListener('click', function () {
      if (player.classList.contains('playing')) {
        if (neon.paused) { neon.play(); } else { neon.pause(); }
      }
    });
  }

  /* ---------- 5. 平滑锚点（对不支持 scroll-behavior 的浏览器） ---------- */
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      if (id === '#' || id.length < 2) return;
      var target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      window.scrollTo({
        top: target.getBoundingClientRect().top + window.scrollY - 72,
        behavior: reduce ? 'auto' : 'smooth'
      });
    });
  });
})();