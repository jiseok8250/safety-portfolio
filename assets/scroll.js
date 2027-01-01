/* ==========================================================================
   장지석 · EHS Safety Portfolio — 공통 스크롤 연출 (경량 · 의존성 0)
   - 상단 스크롤 진행 바 (.scroll-progress 자동 생성)
   - [data-reveal] 섹션·카드 등장 (IntersectionObserver, 1회)
   - [data-stagger="80"] 그룹의 자식 지연 시간 자동 배분
   - [data-countup] 숫자 카운트업 (홈 핵심 지표)
   - [data-parallax="0.15"] 히어로 배경 깊이감 (데스크톱)
   - [data-spy-nav] 내비게이션 앵커 스크롤 스파이
   - prefers-reduced-motion: reduce 완전 존중
   - JS가 없거나 오류가 나도 콘텐츠는 그대로 보임 (html.js-reveal 게이트)
   ========================================================================== */
(function () {
  'use strict';

  var docEl = document.documentElement;
  var reduceQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var reduce = !!(reduceQuery && reduceQuery.matches);

  /* --------------------------------------------------------------------
     1. 스크롤 진행 바
     -------------------------------------------------------------------- */
  var bar = document.createElement('div');
  bar.className = 'scroll-progress no-print';
  bar.setAttribute('aria-hidden', 'true');
  document.body.appendChild(bar);

  var ticking = false;
  var parallaxEls = Array.prototype.slice.call(document.querySelectorAll('[data-parallax]'));

  function updateParallax() {
    if (reduce || window.innerWidth < 900) {
      parallaxEls.forEach(function (el) { el.style.transform = ''; });
      return;
    }
    var vh = window.innerHeight;
    parallaxEls.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) return;
      var speed = parseFloat(el.getAttribute('data-parallax')) || 0.15;
      var mid = r.top + r.height / 2 - vh / 2;
      el.style.transform = 'translate3d(0,' + (-mid * speed).toFixed(2) + 'px,0)';
    });
  }

  function setProgress() {
    var max = docEl.scrollHeight - window.innerHeight;
    var p = max > 0 ? Math.min(1, Math.max(0, (window.scrollY || docEl.scrollTop) / max)) : 0;
    bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    updateParallax();
    ticking = false;
  }

  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(setProgress);
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  setProgress();

  /* --------------------------------------------------------------------
     2. 등장 모션 (stagger reveal)
     -------------------------------------------------------------------- */
  // [data-stagger] 그룹: 자식 [data-reveal]에 지연 시간 배분
  document.querySelectorAll('[data-stagger]').forEach(function (group) {
    var step = parseFloat(group.getAttribute('data-stagger')) || 80;
    var kids = group.querySelectorAll('[data-reveal]');
    kids.forEach(function (k, i) {
      if (!k.style.getPropertyValue('--d')) k.style.setProperty('--d', Math.round(i * step) + 'ms');
    });
  });

  var revealEls = document.querySelectorAll('[data-reveal]');
  if (revealEls.length) {
    if (reduce || !('IntersectionObserver' in window)) {
      revealEls.forEach(function (el) { el.classList.add('is-in'); });
    } else {
      docEl.classList.add('js-reveal');
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add('is-in');
            io.unobserve(en.target);
          }
        });
      }, { rootMargin: '0px 0px -7% 0px', threshold: 0.06 });
      revealEls.forEach(function (el) { io.observe(el); });
      // 안전장치: 2.5초 뒤에도 화면 안에 있으면서 숨겨진 요소는 즉시 표시
      setTimeout(function () {
        revealEls.forEach(function (el) {
          if (el.classList.contains('is-in')) return;
          var r = el.getBoundingClientRect();
          if (r.top < window.innerHeight && r.bottom > 0) el.classList.add('is-in');
        });
      }, 900);
    }
  }

  /* --------------------------------------------------------------------
     3. 숫자 카운트업 — [data-countup="341.5" data-decimals="1" data-suffix="시간"]
     -------------------------------------------------------------------- */
  var counters = document.querySelectorAll('[data-countup]');
  function fmt(v, dec) {
    try {
      return v.toLocaleString('ko-KR', { minimumFractionDigits: dec, maximumFractionDigits: dec });
    } catch (e) {
      return dec ? v.toFixed(dec) : String(Math.round(v));
    }
  }
  function runCounter(el) {
    if (el.getAttribute('data-counted')) return;
    el.setAttribute('data-counted', '1');
    var target = parseFloat(el.getAttribute('data-countup')) || 0;
    var dec = parseInt(el.getAttribute('data-decimals') || '0', 10);
    var prefix = el.getAttribute('data-prefix') || '';
    var suffix = el.getAttribute('data-suffix') || '';
    if (reduce) { el.textContent = prefix + fmt(target, dec) + suffix; return; }
    var dur = 1500;
    var start = null;
    function tick(now) {
      if (start === null) start = now;
      var t = Math.min(1, (now - start) / dur);
      var eased = 1 - Math.pow(1 - t, 3);
      el.textContent = prefix + fmt(target * eased, dec) + suffix;
      if (t < 1) window.requestAnimationFrame(tick);
      else el.textContent = prefix + fmt(target, dec) + suffix;
    }
    window.requestAnimationFrame(tick);
  }
  if (counters.length) {
    if (reduce || !('IntersectionObserver' in window)) {
      counters.forEach(runCounter);
    } else {
      var cio = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { runCounter(en.target); cio.unobserve(en.target); }
        });
      }, { threshold: 0.4 });
      counters.forEach(function (el) { cio.observe(el); });
    }
  }

  /* --------------------------------------------------------------------
     4. 스크롤 스파이 — [data-spy-nav] 안의 a[href^="#"]
     -------------------------------------------------------------------- */
  var spyNav = document.querySelector('[data-spy-nav]');
  if (spyNav && 'IntersectionObserver' in window) {
    var links = Array.prototype.slice.call(spyNav.querySelectorAll('a[href^="#"]'));
    var map = {};
    links.forEach(function (a) {
      var id = a.getAttribute('href').slice(1);
      var sec = document.getElementById(id);
      if (sec) map[id] = { link: a, sec: sec };
    });
    var ids = Object.keys(map);
    if (ids.length) {
      var spy = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          var id = en.target.id;
          links.forEach(function (a) { a.classList.toggle('is-current', a.getAttribute('href') === '#' + id); });
        });
      }, { rootMargin: '-42% 0px -52% 0px', threshold: 0 });
      ids.forEach(function (id) { spy.observe(map[id].sec); });
    }
  }

  /* --------------------------------------------------------------------
     5. 챕터 레일 (홈 전용 · [data-chapter-rail]이 있을 때만)
     -------------------------------------------------------------------- */
  var rail = document.querySelector('[data-chapter-rail]');
  if (rail) {
    var railLinks = Array.prototype.slice.call(rail.querySelectorAll('a[data-target]'));
    function updateRail() {
      var y = window.scrollY + window.innerHeight * 0.42;
      var current = null;
      railLinks.forEach(function (a) {
        var sec = document.getElementById(a.getAttribute('data-target'));
        if (sec && sec.offsetTop <= y) current = a;
      });
      railLinks.forEach(function (a) { a.classList.toggle('is-current', a === current); });
    }
    window.addEventListener('scroll', updateRail, { passive: true });
    updateRail();
  }

  /* --------------------------------------------------------------------
     6. prefers-reduced-motion 변경 시 즉시 반영
     -------------------------------------------------------------------- */
  if (reduceQuery && reduceQuery.addEventListener) {
    reduceQuery.addEventListener('change', function (e) {
      reduce = e.matches;
      if (reduce) {
        revealEls.forEach(function (el) { el.classList.add('is-in'); });
        docEl.classList.remove('js-reveal');
      }
      onScroll();
    });
  }
})();
