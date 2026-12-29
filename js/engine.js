/**
 * ============================================================================
 * William Xia Personal Portfolio — 60fps Cinematic Scroll & Choreography Engine
 * Inspired by OPPO (physical rounded matte sheet rise) & Tencent (cinema split)
 *
 * Continuous Timeline: T in [0.00, 5.00]
 * Public APIs:
 *   - window.setTimelineProgress(t, ambientTimeSec)  [Deterministic 60fps/20fps capture]
 *   - window.scrollToProgress(t, durationMs)         [Silky editorial cubic glide]
 *   - window.getTimelineStops()                      [Reading & hook checkpoints]
 *   - window.showToast(message, durationMs)          [Minimalist opaque matte toast]
 *   - window.PortfolioEngine                         [Structured handle]
 * ============================================================================
 */

(function (global) {
  'use strict';

  var TIMELINE_MIN = 0.0;
  var TIMELINE_MAX = 5.0;

  // Curated editorial reading & hook checkpoints
  var READING_STOPS = [
    { id: 'ch-0-hook', chapter: 0, label: '01 序幕 · 开场', t: 0.00 },
    { id: 'ch-0-read', chapter: 0, label: '01 序幕 · 宣言', t: 0.48 },
    { id: 'ch-1-read', chapter: 1, label: '02 研究底色', t: 1.48 },
    { id: 'ch-2-hook', chapter: 2, label: '03 走进美国真实家庭', t: 2.02 },
    { id: 'ch-2-read', chapter: 2, label: '03 工作经历 · DREO', t: 2.52 },
    { id: 'ch-3-read', chapter: 3, label: '04 幽灵记', t: 3.48 },
    { id: 'ch-4-read', chapter: 4, label: '05 用户旅程软件', t: 4.48 },
    { id: 'ch-5-read', chapter: 5, label: '06 保持联系', t: 5.00 }
  ];

  // Ink theme per chapter:
  // 'light' = crisp white ink (#FFFFFF) over dark surface
  // 'dark'  = matte obsidian ink (#111214) over light surface
  var CHAPTER_CHROME_INK = ['light', 'dark', 'light', 'light', 'light', 'light'];

  // Math helpers
  function clamp(val, min, max) {
    return val < min ? min : (val > max ? max : val);
  }

  function clamp01(val) {
    return val < 0 ? 0 : (val > 1 ? 1 : val);
  }

  function easeInOutCubic(x) {
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  function easeOutCubic(x) {
    return 1 - Math.pow(1 - x, 3);
  }

  // DOM references
  var rootEl = document.documentElement;
  var bodyEl = document.body;
  var progressFillEl = document.getElementById('scroll-progress-fill');
  var brandBtnEl = document.getElementById('topbar-brand');
  var topNavEl = document.getElementById('top-nav');
  var railListEl = document.getElementById('rail-list');
  var scrollCueEl = document.getElementById('scroll-cue');
  var toastEl = document.getElementById('toast-region');
  var chapterEls = [];
  for (var i = 0; i < 6; i++) {
    chapterEls.push(document.getElementById('ch-' + i));
  }

  // Engine runtime state
  var currentT = 0.0;
  var targetT = 0.0;
  var lastScrollDir = 1;
  var lastWheelTime = 0;
  var isTouching = false;
  var touchStartY = 0;
  var touchLastY = 0;

  var isDeterministic = false;
  var deterministicAmbientTime = 0;
  var bootPerfTime = (global.performance && global.performance.now) ? global.performance.now() : Date.now();
  var lastFrameTime = bootPerfTime;
  var rafId = null;

  // Active smooth programmatic jump tween
  var activeTween = null;

  // Toast timer
  var toastTimer = null;

  // Cached DOM state to avoid redundant attribute writes
  var lastActiveChapter = -1;
  var lastChromeTheme = '';
  var lastTopbarTheme = '';
  var lastBottomTheme = '';
  var lastIsReturn = null;
  var lastActiveNavId = null;

  /**
   * Checks whether Detail Drawer (owned by js/chapters.js) is currently open.
   */
  function isDrawerOpen() {
    if (global.PortfolioDrawer && typeof global.PortfolioDrawer.isOpen === 'function') {
      return Boolean(global.PortfolioDrawer.isOpen());
    }
    var drawerEl = document.getElementById('detail-drawer');
    return Boolean(drawerEl && (drawerEl.classList.contains('is-open') || drawerEl.getAttribute('aria-hidden') === 'false'));
  }

  /**
   * Minimalist opaque matte toast notification.
   */
  function showToast(message, durationMs) {
    if (!toastEl || !message) return;
    toastEl.textContent = String(message);
    toastEl.classList.add('is-visible');
    if (toastTimer) {
      global.clearTimeout(toastTimer);
    }
    toastTimer = global.setTimeout(function () {
      toastEl.classList.remove('is-visible');
      toastTimer = null;
    }, typeof durationMs === 'number' ? durationMs : 2200);
  }

  /**
   * Hydrates topbar brand, nav links, page title, and OPPO rail from PORTFOLIO_DATA.
   */
  function hydrateShellFromData(data) {
    if (!data) return;

    if (data.meta) {
      if (data.meta.pageTitle) {
        document.title = data.meta.pageTitle;
      }
      if (brandBtnEl) {
        var enEl = brandBtnEl.querySelector('.brand-en');
        var cnEl = brandBtnEl.querySelector('.brand-cn');
        if (enEl && data.meta.englishName) enEl.textContent = data.meta.englishName;
        if (cnEl && data.meta.name) cnEl.textContent = data.meta.name;
      }
    }

    if (topNavEl && Array.isArray(data.nav) && data.nav.length) {
      topNavEl.innerHTML = data.nav.map(function (item) {
        return (
          '<button type="button" class="top-nav-link" data-nav-id="' +
          item.id +
          '" data-jump-target="' +
          Number(item.stopT).toFixed(2) +
          '">' +
          item.label +
          '</button>'
        );
      }).join('');
    }

    if (railListEl && Array.isArray(data.rail) && data.rail.length) {
      railListEl.innerHTML = data.rail.map(function (item, idx) {
        return (
          '<li class="rail-item' + (idx === 0 ? ' is-active' : '') + '" data-chapter="' + item.index + '">' +
            '<button type="button" class="rail-btn" data-jump-target="' + Number(item.stopT).toFixed(2) + '"' +
              (idx === 0 ? ' aria-current="step"' : '') + '>' +
              '<span class="rail-index">' + item.code + '</span>' +
              '<span class="rail-tick" aria-hidden="true"></span>' +
              '<span class="rail-label">' + item.label + '</span>' +
            '</button>' +
          '</li>'
        );
      }).join('');
    }
  }

  /**
   * Computes sub-beat progress objects for chapters.js convenience.
   */
  function computeChapterStates(t) {
    return {
      ch0: {
        progress: clamp01((t - 0.04) / 0.42),
        kenBurns: clamp01(t / 0.55),
        exiting: easeInOutCubic(clamp01((t - 0.55) / 0.45))
      },
      ch1: {
        entering: easeInOutCubic(clamp01((t - 0.55) / 0.45)),
        progress: clamp01((t - 0.68) / 0.70),
        exiting: easeInOutCubic(clamp01((t - 1.55) / 0.45))
      },
      ch2: {
        entering: easeInOutCubic(clamp01((t - 1.55) / 0.45)),
        hookExpand: clamp01((t - 2.02) / 0.20),
        split: clamp01((t - 2.22) / 0.30),
        progress: clamp01((t - 2.02) / 0.50),
        exiting: easeInOutCubic(clamp01((t - 2.55) / 0.45))
      },
      ch3: {
        entering: easeInOutCubic(clamp01((t - 2.55) / 0.45)),
        progress: clamp01((t - 2.95) / 0.50),
        exiting: easeInOutCubic(clamp01((t - 3.55) / 0.45))
      },
      ch4: {
        entering: easeInOutCubic(clamp01((t - 3.55) / 0.45)),
        progress: clamp01((t - 4.00) / 0.42),
        exiting: easeInOutCubic(clamp01((t - 4.55) / 0.45))
      },
      ch5: {
        entering: easeInOutCubic(clamp01((t - 4.55) / 0.45)),
        progress: clamp01((t - 4.72) / 0.26)
      }
    };
  }

  /**
   * Maps continuous timeline T to active chapter index (exact DESIGN_SPEC thresholds).
   */
  function getActiveChapter(t) {
    if (t < 0.78) return 0;
    if (t < 1.78) return 1;
    if (t < 2.78) return 2;
    if (t < 3.78) return 3;
    if (t < 4.78) return 4;
    return 5;
  }

  /**
   * Renders exact physical positions, radii, recession depth, adaptive chrome,
   * and notifies window.onTimelineUpdate().
   */
  function renderFrame(t, ambientTimeSec, deterministicFlag) {
    var clampedT = clamp(t, TIMELINE_MIN, TIMELINE_MAX);

    // 1. Compute rise progress for transitions 0->1, 1->2, 2->3, 3->4, 4->5
    var riseRaw = [];
    var riseEased = [];
    for (var k = 0; k < 5; k++) {
      var r = clamp01((clampedT - (k + 0.55)) / 0.45);
      riseRaw.push(r);
      riseEased.push(easeInOutCubic(r));
    }

    // Track which sheet physically sits beneath topbar (y ~ 4%) & bottom rail (y ~ 88%)
    var topbarSheetIdx = 0;
    var bottomSheetIdx = 0;

    // 2. Apply GPU transforms to all 6 physical matte chapter sheets
    for (var idx = 0; idx < 6; idx++) {
      var el = chapterEls[idx];
      if (!el) continue;

      var enterRaw = idx === 0 ? 1 : riseRaw[idx - 1];
      var enterEased = idx === 0 ? 1 : riseEased[idx - 1];
      var exitRaw = idx < 5 ? riseRaw[idx] : 0;
      var exitEased = idx < 5 ? riseEased[idx] : 0;

      var yPct = idx === 0 ? 0 : (1 - enterEased) * 100;
      if (idx > 0) {
        if (yPct <= 4.5) topbarSheetIdx = idx;
        if (yPct <= 93.0) bottomSheetIdx = idx;
      }

      // Visibility & pointer-events culling
      var isNotEntered = idx > 0 && enterRaw <= 0.0001;
      var isCompletelyBuried = idx < 5 && exitRaw >= 0.9999;

      if (isNotEntered) {
        el.style.visibility = 'hidden';
        el.style.pointerEvents = 'none';
        el.style.transform = 'translate3d(0, 100%, 0)';
        el.style.borderRadius = '0px';
        el.style.setProperty('--sheet-dim', '0');
        el.style.setProperty('--sheet-lip-alpha', '0');
        el.style.setProperty('--sheet-edge-gain', '0');
        el.classList.remove('is-rising');
        continue;
      }

      if (isCompletelyBuried) {
        el.style.visibility = 'hidden';
        el.style.pointerEvents = 'none';
        el.style.transform = 'translate3d(0, -2.4%, 0) scale(0.94)';
        el.style.borderRadius = '0px';
        el.style.setProperty('--sheet-dim', '0.45');
        el.style.setProperty('--sheet-lip-alpha', '0');
        el.style.setProperty('--sheet-edge-gain', '0');
        el.classList.remove('is-rising');
        continue;
      }

      el.style.visibility = 'visible';

      // Topmost interactive layer gets pointer events
      var isInteractive = (idx === 5 || exitEased < 0.35) && (idx === 0 || enterEased > 0.35);
      el.style.pointerEvents = isInteractive ? 'auto' : 'none';

      // Sheet rising from bottom
      if (idx > 0 && enterRaw < 1) {
        var maxRadius = idx === 5 ? 32 : 36;
        var radius = maxRadius * Math.pow(1 - enterEased, 1.45);
        var lipAlpha = Math.sin(enterEased * Math.PI) * 0.24;
        var edgeGain = Math.sin(Math.pow(enterEased, 0.65) * Math.PI);

        el.style.transform = 'translate3d(0, ' + yPct.toFixed(3) + '%, 0)';
        el.style.borderRadius = radius.toFixed(2) + 'px ' + radius.toFixed(2) + 'px 0 0';
        el.style.setProperty('--sheet-dim', '0');
        el.style.setProperty('--sheet-lip-alpha', lipAlpha.toFixed(3));
        el.style.setProperty('--sheet-edge-gain', edgeGain.toFixed(3));
        el.classList.add('is-rising');
      } else if (exitRaw > 0) {
        // Sheet receding behind next incoming sheet
        var scaleDrop = idx === 0 ? 0.065 : (idx === 4 ? 0.05 : 0.06);
        var scaleVal = 1 - exitEased * scaleDrop;
        var shiftY = -exitEased * 2.4;
        var dimVal = exitEased * (idx === 0 ? 0.45 : 0.42);

        el.style.transform = 'translate3d(0, ' + shiftY.toFixed(3) + '%, 0) scale(' + scaleVal.toFixed(4) + ')';
        el.style.borderRadius = '0px';
        el.style.setProperty('--sheet-dim', dimVal.toFixed(3));
        el.style.setProperty('--sheet-lip-alpha', '0');
        el.style.setProperty('--sheet-edge-gain', '0');
        el.classList.remove('is-rising');
      } else {
        // Sheet fully docked at rest
        el.style.transform = 'translate3d(0, 0%, 0)';
        el.style.borderRadius = '0px';
        el.style.setProperty('--sheet-dim', '0');
        el.style.setProperty('--sheet-lip-alpha', '0');
        el.style.setProperty('--sheet-edge-gain', '0');
        el.classList.remove('is-rising');
      }
    }

    // 3. Top hairline scroll progress bar
    if (progressFillEl) {
      progressFillEl.style.transform = 'scaleX(' + (clampedT / TIMELINE_MAX).toFixed(5) + ')';
    }

    // 4. Adaptive chrome themes (overall spec threshold + per-edge physical sheet contrast)
    var activeChapter = getActiveChapter(clampedT);
    var chromeTheme = CHAPTER_CHROME_INK[activeChapter];
    var topbarTheme = CHAPTER_CHROME_INK[topbarSheetIdx];
    var bottomTheme = CHAPTER_CHROME_INK[bottomSheetIdx];

    if (chromeTheme !== lastChromeTheme) {
      bodyEl.setAttribute('data-chrome-theme', chromeTheme);
      lastChromeTheme = chromeTheme;
    }
    if (topbarTheme !== lastTopbarTheme) {
      bodyEl.setAttribute('data-topbar-theme', topbarTheme);
      lastTopbarTheme = topbarTheme;
    }
    if (bottomTheme !== lastBottomTheme) {
      bodyEl.setAttribute('data-bottom-theme', bottomTheme);
      lastBottomTheme = bottomTheme;
    }

    // 5. Update OPPO Bottom-Left Rail + Topbar Nav Active States
    if (activeChapter !== lastActiveChapter) {
      bodyEl.setAttribute('data-active-chapter', String(activeChapter));
      if (railListEl) {
        var railItems = railListEl.querySelectorAll('.rail-item');
        for (var rIdx = 0; rIdx < railItems.length; rIdx++) {
          var item = railItems[rIdx];
          var isAct = Number(item.getAttribute('data-chapter')) === activeChapter;
          item.classList.toggle('is-active', isAct);
          var btn = item.querySelector('.rail-btn');
          if (btn) {
            if (isAct) btn.setAttribute('aria-current', 'step');
            else btn.removeAttribute('aria-current');
          }
        }
      }
      lastActiveChapter = activeChapter;
    }

    var activeNavId =
      activeChapter === 1 ? 'intro' :
      activeChapter === 2 ? 'work' :
      (activeChapter === 3 || activeChapter === 4) ? 'projects' : '';

    if (activeNavId !== lastActiveNavId) {
      if (topNavEl) {
        var navLinks = topNavEl.querySelectorAll('.top-nav-link');
        for (var nIdx = 0; nIdx < navLinks.length; nIdx++) {
          var link = navLinks[nIdx];
          link.classList.toggle('is-active', link.getAttribute('data-nav-id') === activeNavId);
        }
      }
      lastActiveNavId = activeNavId;
    }

    // 6. Bottom-Right Circular Scroll Cue (down arrow vs return-to-top arrow on Ch 06)
    var isReturnMode = clampedT >= 4.78;
    if (scrollCueEl && isReturnMode !== lastIsReturn) {
      scrollCueEl.classList.toggle('is-return', isReturnMode);
      scrollCueEl.setAttribute('aria-label', isReturnMode ? '回到序幕' : '下一章节');
      scrollCueEl.setAttribute('title', isReturnMode ? '回到序幕' : '下一章节');
      lastIsReturn = isReturnMode;
    }

    // 7. Notify chapter micro-animation renderer
    if (typeof global.onTimelineUpdate === 'function') {
      global.onTimelineUpdate({
        t: clampedT,
        ambientTime: ambientTimeSec,
        ambientTimeSec: ambientTimeSec,
        activeChapter: activeChapter,
        isDeterministic: Boolean(deterministicFlag),
        chapters: computeChapterStates(clampedT)
      });
    }
  }

  /**
   * Computes magnetic detent reading stop so users never get stranded mid-sheet.
   */
  function findMagneticDetent(t, dir) {
    // Check if inside any sheet transition zone [k + 0.55, k + 1.00]
    for (var k = 0; k < 5; k++) {
      var trStart = k + 0.55;
      var trEnd = k + 1.00;
      if (t > trStart && t < trEnd) {
        var frac = (t - trStart) / 0.45;
        // Direction-aware commitment threshold (even 1 deliberate wheel notch commits cleanly)
        var goForward = dir >= 0 ? frac >= 0.08 : frac > 0.92;
        if (goForward) {
          // Ch 02->03 stops at Tencent Cinema Hook (2.02); Ch 05->06 stops at 5.00
          if (k === 0) return 1.48;
          if (k === 1) return 2.02;
          if (k === 2) return 3.48;
          if (k === 3) return 4.48;
          return 5.00;
        } else {
          if (k === 0) return 0.48;
          if (k === 1) return 1.48;
          if (k === 2) return 2.52;
          if (k === 3) return 3.48;
          return 4.48;
        }
      }
    }

    // In-chapter gentle detents for reading stops & Ch 03 Hook -> Split
    if (t > 0.02 && t < 0.55) {
      if (dir >= 0 && t > 0.06) return 0.48;
      if (dir < 0 && t < 0.42) return 0.00;
      return t < 0.24 ? 0.00 : 0.48;
    }
    if (t >= 1.00 && t <= 1.55) return 1.48;
    if (t >= 2.00 && t <= 2.55) {
      if (dir >= 0 && t > 2.09) return 2.52;
      if (dir < 0 && t < 2.45) return 2.02;
      return Math.abs(t - 2.02) < Math.abs(t - 2.52) ? 2.02 : 2.52;
    }
    if (t >= 3.00 && t <= 3.55) return 3.48;
    if (t >= 4.00 && t <= 4.55) return 4.48;
    if (t > 4.95) return 5.00;

    return t;
  }

  /**
   * Smooth custom cubic programmatic jump (used by nav, rail, scroll cue, Ch 06 return).
   */
  function scrollToProgress(destT, durationMs) {
    var clampedDest = clamp(Number(destT), TIMELINE_MIN, TIMELINE_MAX);
    exitDeterministicMode();

    var dist = Math.abs(clampedDest - currentT);
    if (dist < 0.001) {
      currentT = targetT = clampedDest;
      return;
    }

    var dur = typeof durationMs === 'number'
      ? durationMs
      : clamp(560 + dist * 280, 620, 1280);

    activeTween = {
      startT: currentT,
      endT: clampedDest,
      startTime: (global.performance && global.performance.now) ? global.performance.now() : Date.now(),
      duration: dur
    };
    targetT = clampedDest;
    lastScrollDir = clampedDest >= currentT ? 1 : -1;
    ensureLoopRunning();
  }

  /**
   * Advances to next curated story stop (or returns to 0.00 from Ch 06).
   */
  function nextStop() {
    var refT = activeTween ? activeTween.endT : targetT;
    for (var i = 0; i < READING_STOPS.length; i++) {
      if (READING_STOPS[i].t > refT + 0.04) {
        scrollToProgress(READING_STOPS[i].t);
        return READING_STOPS[i];
      }
    }
    scrollToProgress(0.00, 1150);
    return READING_STOPS[0];
  }

  /**
   * Steps back to previous curated story stop.
   */
  function prevStop() {
    var refT = activeTween ? activeTween.endT : targetT;
    for (var i = READING_STOPS.length - 1; i >= 0; i--) {
      if (READING_STOPS[i].t < refT - 0.04) {
        scrollToProgress(READING_STOPS[i].t);
        return READING_STOPS[i];
      }
    }
    scrollToProgress(0.00);
    return READING_STOPS[0];
  }

  /**
   * Deterministic instant capture API for headless Chrome QA & 20fps GIF rendering.
   */
  function setTimelineProgress(t, ambientTimeSec) {
    activeTween = null;
    var wasDeterministic = isDeterministic;
    isDeterministic = true;
    rootEl.classList.add('is-deterministic');
    if (!wasDeterministic) {
      // Flush styles once so any active CSS transitions cancel before deterministic mutations
      void rootEl.offsetHeight;
    }

    var clampedT = clamp(Number(t) || 0, TIMELINE_MIN, TIMELINE_MAX);
    currentT = clampedT;
    targetT = clampedT;

    if (typeof ambientTimeSec === 'number' && !isNaN(ambientTimeSec)) {
      deterministicAmbientTime = ambientTimeSec;
    } else {
      deterministicAmbientTime = clampedT * 2.2;
    }

    if (rafId !== null) {
      global.cancelAnimationFrame(rafId);
      rafId = null;
    }

    renderFrame(currentT, deterministicAmbientTime, true);
  }

  function exitDeterministicMode() {
    if (!isDeterministic) return;
    isDeterministic = false;
    rootEl.classList.remove('is-deterministic');
    lastFrameTime = (global.performance && global.performance.now) ? global.performance.now() : Date.now();
    ensureLoopRunning();
  }

  function getTimelineStops() {
    return READING_STOPS.map(function (s) {
      return { id: s.id, chapter: s.chapter, label: s.label, t: s.t };
    });
  }

  /**
   * 60fps requestAnimationFrame Physics Loop
   */
  function tick(now) {
    rafId = null;
    if (isDeterministic) return;

    var dt = Math.min((now - lastFrameTime) / 1000, 0.05);
    lastFrameTime = now;

    if (activeTween) {
      var elapsed = now - activeTween.startTime;
      var p = clamp01(elapsed / activeTween.duration);
      var eased = easeInOutCubic(p);
      currentT = activeTween.startT + (activeTween.endT - activeTween.startT) * eased;
      targetT = currentT;
      if (p >= 1) {
        currentT = targetT = activeTween.endT;
        activeTween = null;
      }
    } else {
      // Gentle magnetic detent once user pauses wheel/touch for >220ms
      if (!isTouching && lastWheelTime > 0 && (now - lastWheelTime) > 220) {
        var detentT = findMagneticDetent(targetT, lastScrollDir);
        var detentDiff = detentT - targetT;
        if (Math.abs(detentDiff) > 0.0005) {
          var detentAlpha = 1 - Math.exp(-7.2 * dt);
          targetT += detentDiff * detentAlpha;
        } else {
          targetT = detentT;
        }
      }

      // Frame-rate-independent damped spring inertia
      var diff = targetT - currentT;
      if (Math.abs(diff) > 0.00015) {
        var alpha = 1 - Math.exp(-11.5 * dt);
        currentT += diff * alpha;
      } else {
        currentT = targetT;
      }
    }

    var ambientSec = (now - bootPerfTime) / 1000;
    renderFrame(currentT, ambientSec, false);

    if (!document.hidden) {
      rafId = global.requestAnimationFrame(tick);
    }
  }

  function ensureLoopRunning() {
    if (isDeterministic || rafId !== null || document.hidden) return;
    lastFrameTime = (global.performance && global.performance.now) ? global.performance.now() : Date.now();
    rafId = global.requestAnimationFrame(tick);
  }

  /**
   * Input Bindings: Wheel, Touch, Keyboard, Topbar, OPPO Rail, Scroll Cue
   */
  function bindEvents() {
    // 1. Mouse Wheel & Trackpad
    global.addEventListener('wheel', function (e) {
      if (isDrawerOpen()) return;
      e.preventDefault();
      exitDeterministicMode();

      var dy = e.deltaY;
      if (e.deltaMode === 1) dy *= 28;
      else if (e.deltaMode === 2) dy *= 420;

      // Clamp intense single ticks so one flick feels controlled & editorial
      dy = clamp(dy, -175, 175);
      if (Math.abs(dy) < 0.5) return;

      activeTween = null;
      lastScrollDir = dy > 0 ? 1 : -1;
      lastWheelTime = (global.performance && global.performance.now) ? global.performance.now() : Date.now();
      targetT = clamp(targetT + dy * 0.00112, TIMELINE_MIN, TIMELINE_MAX);
      ensureLoopRunning();
    }, { passive: false });

    // 2. Touch Swipes
    global.addEventListener('touchstart', function (e) {
      if (isDrawerOpen() || !e.touches || e.touches.length !== 1) return;
      isTouching = true;
      activeTween = null;
      touchStartY = e.touches[0].clientY;
      touchLastY = touchStartY;
    }, { passive: true });

    global.addEventListener('touchmove', function (e) {
      if (!isTouching || isDrawerOpen() || !e.touches || e.touches.length !== 1) return;
      var y = e.touches[0].clientY;
      var dy = touchLastY - y;
      touchLastY = y;
      if (Math.abs(dy) < 0.5) return;

      exitDeterministicMode();
      lastScrollDir = dy > 0 ? 1 : -1;
      lastWheelTime = (global.performance && global.performance.now) ? global.performance.now() : Date.now();
      targetT = clamp(targetT + dy * 0.0022, TIMELINE_MIN, TIMELINE_MAX);
      ensureLoopRunning();
    }, { passive: true });

    global.addEventListener('touchend', function () {
      if (!isTouching) return;
      isTouching = false;
      lastWheelTime = (global.performance && global.performance.now) ? global.performance.now() : Date.now();
    }, { passive: true });

    // 3. Keyboard Navigation + Escape Drawer Close
    global.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (isDrawerOpen() && global.PortfolioDrawer && typeof global.PortfolioDrawer.close === 'function') {
          e.preventDefault();
          global.PortfolioDrawer.close();
        }
        return;
      }

      if (isDrawerOpen()) return;

      var tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || (e.target && e.target.isContentEditable)) {
        return;
      }

      if (e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey)) {
        e.preventDefault();
        nextStop();
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp' || (e.key === ' ' && e.shiftKey)) {
        e.preventDefault();
        prevStop();
      } else if (e.key === 'Home') {
        e.preventDefault();
        scrollToProgress(0.00);
      } else if (e.key === 'End') {
        e.preventDefault();
        scrollToProgress(5.00);
      } else if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key >= '1' && e.key <= '6') {
        var chapterStops = [0.48, 1.48, 2.52, 3.48, 4.48, 5.00];
        scrollToProgress(chapterStops[Number(e.key) - 1]);
      }
    });

    // 4. Delegated Clicks for Brand, Topbar Nav, OPPO Rail, and Any [data-jump-target]
    document.addEventListener('click', function (e) {
      var jumpEl = e.target && e.target.closest ? e.target.closest('[data-jump-target]') : null;
      if (!jumpEl) return;
      var targetVal = parseFloat(jumpEl.getAttribute('data-jump-target'));
      if (!isNaN(targetVal)) {
        e.preventDefault();
        if (isDrawerOpen() && global.PortfolioDrawer && typeof global.PortfolioDrawer.close === 'function') {
          global.PortfolioDrawer.close();
        }
        scrollToProgress(targetVal);
      }
    });

    // 5. Bottom-Right Circular Scroll Cue
    if (scrollCueEl) {
      scrollCueEl.addEventListener('click', function () {
        if (isDrawerOpen()) return;
        if (currentT >= 4.78) {
          scrollToProgress(0.00, 1150);
        } else {
          nextStop();
        }
      });
    }

    // 6. Pause/Resume RAF cleanly on tab visibility change & keep crisp on resize
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        if (rafId !== null) {
          global.cancelAnimationFrame(rafId);
          rafId = null;
        }
      } else if (!isDeterministic) {
        ensureLoopRunning();
      }
    });

    global.addEventListener('resize', function () {
      var amb = isDeterministic
        ? deterministicAmbientTime
        : (((global.performance && global.performance.now) ? global.performance.now() : Date.now()) - bootPerfTime) / 1000;
      renderFrame(currentT, amb, isDeterministic);
    }, { passive: true });
  }

  /**
   * Boot Sequence
   */
  function boot() {
    var data = global.PORTFOLIO_DATA || null;
    hydrateShellFromData(data);

    if (global.ChapterRenderer && typeof global.ChapterRenderer.init === 'function') {
      global.ChapterRenderer.init(data);
    }

    bindEvents();

    // Immediate initial frame render at T = 0.00
    renderFrame(0.0, 0.0, false);
    ensureLoopRunning();
  }

  // Expose public APIs
  global.setTimelineProgress = setTimelineProgress;
  global.scrollToProgress = scrollToProgress;
  global.getTimelineStops = getTimelineStops;
  global.showToast = showToast;
  global.PortfolioEngine = {
    setTimelineProgress: setTimelineProgress,
    scrollToProgress: scrollToProgress,
    getTimelineStops: getTimelineStops,
    nextStop: nextStop,
    prevStop: prevStop,
    showToast: showToast,
    getProgress: function () { return currentT; }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);
