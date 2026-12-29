/**
 * ============================================================================
 * William Xia Personal Portfolio — Chapter Visual Craft & Micro-Interactions
 * File: js/chapters.js
 * Owns:
 *   - window.ChapterRenderer.init(data)
 *   - window.onTimelineUpdate(state)
 *   - window.PortfolioDrawer = { open(idOrObj), close(), isOpen() }
 * ============================================================================
 */
(function (global) {
  'use strict';

  /* --------------------------------------------------------------------------
   * Math & DOM Helpers
   * ------------------------------------------------------------------------ */
  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function easeOutCubic(t) {
    var inv = 1 - clamp(t, 0, 1);
    return 1 - inv * inv * inv;
  }

  function easeOutQuart(t) {
    var inv = 1 - clamp(t, 0, 1);
    return 1 - inv * inv * inv * inv;
  }

  function easeInOutCubic(t) {
    var x = clamp(t, 0, 1);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  function esc(str) {
    if (str == null) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function buildCatmullRomPath(pts) {
    if (!pts || pts.length < 2) return '';
    var d = 'M ' + pts[0].x.toFixed(1) + ' ' + pts[0].y.toFixed(1);
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i === 0 ? i : i - 1];
      var p1 = pts[i];
      var p2 = pts[i + 1];
      var p3 = pts[i + 2 < pts.length ? i + 2 : i + 1];
      var cp1x = p1.x + (p2.x - p0.x) / 6;
      var cp1y = p1.y + (p2.y - p0.y) / 6;
      var cp2x = p2.x - (p3.x - p1.x) / 6;
      var cp2y = p2.y - (p3.y - p1.y) / 6;
      d +=
        ' C ' +
        cp1x.toFixed(1) +
        ' ' +
        cp1y.toFixed(1) +
        ', ' +
        cp2x.toFixed(1) +
        ' ' +
        cp2y.toFixed(1) +
        ', ' +
        p2.x.toFixed(1) +
        ' ' +
        p2.y.toFixed(1);
    }
    return d;
  }

  /* --------------------------------------------------------------------------
   * Internal Runtime State
   * ------------------------------------------------------------------------ */
  var DATA = null;
  var initialized = false;
  var lastState = { t: 0, ambientTime: 0, activeChapter: 0, isDeterministic: false };

  // Ch 01 refs & mouse parallax
  var ch1Photo = null;
  var ch1Chars = [];
  var ch1Mouse = { tx: 0, ty: 0, cx: 0, cy: 0 };

  // Ch 02 refs & interactive metric spotlight
  var ch2ActiveIndex = 0;
  var ch2Tiles = [];
  var ch2CounterEl = null;
  var ch2ActiveHintEl = null;
  var ch2OdoTracks = []; // { el, targetSteps, delay, duration }

  // Ch 03 refs & morph anchor geometry
  var ch3Section = null;
  var ch3Frame = null;
  var ch3Img = null;
  var ch3HookLayer = null;
  var ch3AnchorCaption = null;
  var ch3AnchorSlot = null;
  var ch3Editorial = null;
  var ch3AnchorRect = null;
  var ch3Viewport = { w: 1280, h: 760 };

  // Ch 04 & Ch 05 are delegated to window.Chapter4Module (js/chapter4.js)
  // and window.Chapter5Module (js/chapter5.js) for modular ownership.

  // Ch 06 refs
  var ch6CopyBtn = null;
  var ch6CopyTimer = null;

  // Detail Drawer refs
  var drawerRoot = null;
  var drawerOpen = false;
  var drawerTriggerEl = null;

  /* --------------------------------------------------------------------------
   * Chapter 01 — 序幕 · 看见人，再看见产品
   * ------------------------------------------------------------------------ */
  function mountChapter1(data) {
    var sec = document.getElementById('ch-0');
    if (!sec) return;
    var c1 = data.chapter1;

    var charSpans = Array.from(c1.manifesto || '')
      .map(function (ch) {
        var span = '<span class="ch1-char">' + esc(ch) + '</span>';
        // Break cleanly right after Chinese comma so both lines balance evenly with zero split words
        return ch === '，' ? span + '<br>' : span;
      })
      .join('');

    var credsHtml = (c1.credentials || [])
      .map(function (item, idx) {
        var sep = idx > 0 ? '<span class="ch1-cred-sep" aria-hidden="true">·</span>' : '';
        return sep + '<span class="ch1-cred-item">' + esc(item) + '</span>';
      })
      .join('');

    sec.innerHTML =
      '<div class="ch1-photo-wrap">' +
        '<img class="ch1-photo" src="' + esc(c1.image) + '" alt="暮色书桌与笔记本" decoding="async">' +
      '</div>' +
      '<div class="ch1-scrim" aria-hidden="true"></div>' +
      '<div class="ch-stage ch1-stage">' +
        '<div class="ch-container">' +
          '<div class="ch1-layout">' +
            '<div class="ch1-hero-main">' +
              '<div class="ch-eyebrow ch1-eyebrow">' +
                '<span class="ch-eyebrow-num">' + esc(c1.code || '01') + '</span>' +
                '<span class="ch-eyebrow-rule" aria-hidden="true"></span>' +
                '<span>' + esc(c1.eyebrow) + '</span>' +
              '</div>' +
              '<h1 class="ch1-hook">' + esc(c1.hook) + '</h1>' +
              '<p class="ch1-manifesto" aria-label="' + esc(c1.manifesto) + '">' + charSpans + '</p>' +
            '</div>' +
            '<div class="ch1-footer">' + credsHtml + '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    ch1Photo = sec.querySelector('.ch1-photo');
    ch1Chars = Array.prototype.slice.call(sec.querySelectorAll('.ch1-char'));

    sec.addEventListener('pointermove', function (e) {
      if (lastState.isDeterministic) return;
      var rect = sec.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      var nx = (e.clientX - rect.left) / rect.width - 0.5;
      var ny = (e.clientY - rect.top) / rect.height - 0.5;
      ch1Mouse.tx = clamp(-nx * 16, -8, 8);
      ch1Mouse.ty = clamp(-ny * 10, -5, 5);
    });

    sec.addEventListener('pointerleave', function () {
      ch1Mouse.tx = 0;
      ch1Mouse.ty = 0;
    });
  }

  function updateChapter1(t, isDeterministic) {
    if (!ch1Photo) return;

    var p = clamp(t / 0.52, 0, 1);
    var zoom = lerp(1.0, 1.055, easeOutCubic(p));

    if (isDeterministic) {
      ch1Mouse.cx = 0;
      ch1Mouse.cy = 0;
    } else {
      ch1Mouse.cx += (ch1Mouse.tx - ch1Mouse.cx) * 0.08;
      ch1Mouse.cy += (ch1Mouse.ty - ch1Mouse.cy) * 0.08;
    }

    ch1Photo.style.transform =
      'translate3d(' + ch1Mouse.cx.toFixed(2) + 'px, ' + ch1Mouse.cy.toFixed(2) + 'px, 0) scale(' + zoom.toFixed(4) + ')';

    // OPPO per-character illumination across t = 0.02 -> 0.44
    var total = ch1Chars.length;
    if (total > 0) {
      var litP = clamp((t - 0.02) / 0.42, 0, 1);
      for (var i = 0; i < total; i++) {
        var charPos = total > 1 ? i / (total - 1) : 0;
        var local = clamp((litP * 1.18 - charPos) / 0.18, 0, 1);
        var op = 0.34 + 0.66 * easeOutCubic(local);
        ch1Chars[i].style.opacity = op.toFixed(3);
      }
    }
  }

  /* --------------------------------------------------------------------------
   * Chapter 02 — 研究底色 · OPPO 05 非对称极细线框 + 滚轮数字
   * ------------------------------------------------------------------------ */
  function buildOdometerHtml(metric, metricIdx) {
    var numStr = String(metric.number != null ? metric.number : parseInt(metric.value, 10) || 0);
    var digits = numStr.split('');
    var slotsHtml = digits
      .map(function (d, dIdx) {
        var target = parseInt(d, 10) || 0;
        // Trailing digits spin a bit farther for kinetic OPPO odometer feel
        var extraCycle = dIdx === digits.length - 1 && digits.length > 1 ? 10 : 0;
        var totalSteps = extraCycle + target;
        var cells = '';
        for (var n = 0; n <= totalSteps; n++) {
          cells += '<span class="ch2-odo-digit">' + (n % 10) + '</span>';
        }
        return (
          '<span class="ch2-odo-slot">' +
            '<span class="ch2-odo-track" data-metric="' + metricIdx + '" data-digit="' + dIdx + '" data-steps="' + totalSteps + '">' +
              cells +
            '</span>' +
          '</span>'
        );
      })
      .join('');

    var suffixHtml = metric.suffix ? '<span class="ch2-odo-suffix">' + esc(metric.suffix) + '</span>' : '';
    return '<div class="ch2-odo" aria-label="' + esc(metric.value) + '">' + slotsHtml + suffixHtml + '</div>';
  }

  function setCh2Active(index) {
    var count = ch2Tiles.length;
    if (!count) return;
    ch2ActiveIndex = ((index % count) + count) % count;
    for (var i = 0; i < count; i++) {
      var isAct = i === ch2ActiveIndex;
      ch2Tiles[i].classList.toggle('is-active', isAct);
      ch2Tiles[i].setAttribute('aria-pressed', isAct ? 'true' : 'false');
    }
    if (ch2CounterEl) {
      ch2CounterEl.innerHTML = '<strong>0' + (ch2ActiveIndex + 1) + '</strong> / 0' + count;
    }
    if (ch2ActiveHintEl && DATA && DATA.chapter2 && DATA.chapter2.metrics[ch2ActiveIndex]) {
      ch2ActiveHintEl.textContent = DATA.chapter2.metrics[ch2ActiveIndex].perspectiveTitle;
    }
  }

  function mountChapter2(data) {
    var sec = document.getElementById('ch-1');
    if (!sec) return;
    var c2 = data.chapter2;

    var headlineHtml = (c2.headlineLines && c2.headlineLines.length ? c2.headlineLines : [c2.headline])
      .map(function (line) {
        return '<span class="ch2-headline-line">' + esc(line) + '</span>';
      })
      .join('');

    var eduHtml = (c2.education || [])
      .map(function (ed) {
        return (
          '<div class="ch2-edu-item">' +
            '<div><span class="ch2-edu-school">' + esc(ed.school) + '</span>' +
            '<span class="ch2-edu-degree">' + esc(ed.degree) + '</span></div>' +
            '<span class="ch2-edu-period">' + esc(ed.period) + '</span>' +
          '</div>'
        );
      })
      .join('');

    var tilesHtml = (c2.metrics || [])
      .map(function (m, idx) {
        var odoHtml = buildOdometerHtml(m, idx);
        if (idx === 2) {
          return (
            '<button type="button" class="ch2-tile" data-metric-index="' + idx + '" aria-pressed="false">' +
              '<div class="ch2-tile-main">' +
                '<div class="ch2-tile-head">' +
                  '<span class="ch2-tile-index">0' + (idx + 1) + '</span>' +
                  '<span class="ch2-tile-unit"><span class="ch2-tile-dot"></span>' + esc(m.unit) + '</span>' +
                '</div>' +
                odoHtml +
                '<div class="ch2-tile-label">' + esc(m.label) + '</div>' +
              '</div>' +
              '<div class="ch2-tile-perspective">' +
                '<div class="ch2-tile-ptitle">' + esc(m.perspectiveTitle) + '</div>' +
                '<p class="ch2-tile-pdetail">' + esc(m.perspectiveDetail) + '</p>' +
              '</div>' +
            '</button>'
          );
        }
        return (
          '<button type="button" class="ch2-tile" data-metric-index="' + idx + '" aria-pressed="false">' +
            '<div>' +
              '<div class="ch2-tile-head">' +
                '<span class="ch2-tile-index">0' + (idx + 1) + '</span>' +
                '<span class="ch2-tile-unit"><span class="ch2-tile-dot"></span>' + esc(m.unit) + '</span>' +
              '</div>' +
              odoHtml +
              '<div class="ch2-tile-label">' + esc(m.label) + '</div>' +
            '</div>' +
            '<div class="ch2-tile-perspective">' +
              '<div class="ch2-tile-ptitle">' + esc(m.perspectiveTitle) + '</div>' +
              '<p class="ch2-tile-pdetail">' + esc(m.perspectiveDetail) + '</p>' +
            '</div>' +
          '</button>'
        );
      })
      .join('');

    sec.innerHTML =
      '<div class="ch-stage">' +
        '<div class="ch-container">' +
          '<div class="ch2-grid">' +
            '<div class="ch2-left">' +
              '<div class="ch2-intro">' +
                '<div class="ch-eyebrow ch2-eyebrow">' +
                  '<span class="ch-eyebrow-num">' + esc(c2.code || '02') + '</span>' +
                  '<span class="ch-eyebrow-rule" aria-hidden="true"></span>' +
                  '<span>' + esc(c2.eyebrow) + '</span>' +
                '</div>' +
                '<h2 class="ch2-headline">' + headlineHtml + '</h2>' +
                '<p class="ch2-lead">' + esc(c2.lead) + '</p>' +
                (c2.editorialImage
                  ? '<div class="ch2-craft-plate"><img src="' + esc(c2.editorialImage) + '" alt="研究笔记与材质静物" decoding="async"></div>'
                  : '') +
              '</div>' +
              '<div class="ch2-left-bottom">' +
                '<div class="ch2-controls-row">' +
                  '<button type="button" class="ch2-circle-btn" data-ch2-dir="-1" aria-label="上一项研究底色">' +
                    '<svg viewBox="0 0 16 16"><path d="M10.5 3.5L6 8l4.5 4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
                  '</button>' +
                  '<button type="button" class="ch2-circle-btn" data-ch2-dir="1" aria-label="下一项研究底色">' +
                    '<svg viewBox="0 0 16 16"><path d="M5.5 3.5L10 8l-4.5 4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
                  '</button>' +
                  '<span class="ch2-counter" id="ch2-counter"><strong>01</strong> / 03</span>' +
                  '<span class="ch2-active-hint" id="ch2-active-hint"></span>' +
                '</div>' +
                '<div class="ch2-edu">' + eduHtml + '</div>' +
              '</div>' +
            '</div>' +
            '<div class="ch2-right">' + tilesHtml + '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    // Hide craft plate gracefully if asset fails to load
    var craftImg = sec.querySelector('.ch2-craft-plate img');
    if (craftImg) {
      craftImg.addEventListener('error', function () {
        if (craftImg.parentNode) craftImg.parentNode.classList.add('is-hidden');
      });
    }

    ch2Tiles = Array.prototype.slice.call(sec.querySelectorAll('.ch2-tile'));
    ch2CounterEl = sec.querySelector('#ch2-counter');
    ch2ActiveHintEl = sec.querySelector('#ch2-active-hint');

    var tracks = sec.querySelectorAll('.ch2-odo-track');
    ch2OdoTracks = Array.prototype.slice.call(tracks).map(function (el) {
      var mIdx = parseInt(el.getAttribute('data-metric'), 10) || 0;
      var dIdx = parseInt(el.getAttribute('data-digit'), 10) || 0;
      var steps = parseInt(el.getAttribute('data-steps'), 10) || 0;
      return {
        el: el,
        targetSteps: steps,
        delay: mIdx * 0.065 + dIdx * 0.028,
        duration: 0.50
      };
    });

    sec.querySelectorAll('.ch2-circle-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var dir = parseInt(btn.getAttribute('data-ch2-dir'), 10) || 1;
        setCh2Active(ch2ActiveIndex + dir);
      });
    });

    ch2Tiles.forEach(function (tile) {
      tile.addEventListener('click', function () {
        var idx = parseInt(tile.getAttribute('data-metric-index'), 10) || 0;
        setCh2Active(idx);
      });
    });

    setCh2Active(0);
  }

  function updateChapter2(t) {
    if (!ch2OdoTracks.length) return;
    // Start odometer roll smoothly as sheet rises (t = 0.68 -> 1.38) so digits are already alive in transit!
    var base = clamp(t - 0.68, 0, 0.72);
    for (var i = 0; i < ch2OdoTracks.length; i++) {
      var item = ch2OdoTracks[i];
      var local = clamp((base - item.delay) / item.duration, 0, 1);
      var eased = easeOutQuart(local);
      var offsetEm = eased * item.targetSteps * 1.05;
      item.el.style.transform = 'translate3d(0, -' + offsetEm.toFixed(4) + 'em, 0)';
    }
  }

  /* --------------------------------------------------------------------------
   * Chapter 03 — 工作经历 · Tencent 景框放大 → 非对称杂志分栏
   * ------------------------------------------------------------------------ */
  function measureChapter3Geometry() {
    if (!ch3Section || !ch3AnchorSlot) return;
    ch3Viewport.w = ch3Section.clientWidth || global.innerWidth || 1280;
    ch3Viewport.h = ch3Section.clientHeight || global.innerHeight || 760;

    // Measure target left anchor slot relative to #ch-2 (immune to #ch-2's own transform)
    var el = ch3AnchorSlot;
    var left = 0;
    var top = 0;
    while (el && el !== ch3Section) {
      left += el.offsetLeft || 0;
      top += el.offsetTop || 0;
      el = el.offsetParent;
    }
    ch3AnchorRect = {
      x: left,
      y: top,
      w: ch3AnchorSlot.offsetWidth || Math.round(ch3Viewport.w * 0.34),
      h: ch3AnchorSlot.offsetHeight || Math.round(ch3Viewport.h * 0.72)
    };
  }

  function mountChapter3(data) {
    var sec = document.getElementById('ch-2');
    if (!sec) return;
    ch3Section = sec;
    var c3 = data.chapter3;

    var casesHtml = (c3.cases || [])
      .map(function (item) {
        var tagsHtml = (item.tags || [])
          .map(function (tag, idx) {
            return (idx > 0 ? '<span class="ch3-tag-dot" aria-hidden="true">/</span>' : '') + '<span>' + esc(tag) + '</span>';
          })
          .join('');
        return (
          '<button type="button" class="ch3-case-row" data-drawer-id="' + esc(item.id) + '">' +
            '<span class="ch3-case-num">' + esc(item.index) + '</span>' +
            '<span class="ch3-case-body">' +
              '<span class="ch3-case-title" style="display:block;">' + esc(item.title) + '</span>' +
              '<span class="ch3-case-summary">' + esc(item.summary) + '</span>' +
              '<span class="ch3-case-tags">' + tagsHtml + '</span>' +
            '</span>' +
            '<span class="ch3-case-cta">' + esc(item.ctaLabel || '详情') + ' <span class="ui-arrow">→</span></span>' +
          '</button>'
        );
      })
      .join('');

    var intern = c3.secondaryExperience;
    var internHtml = intern
      ? '<button type="button" class="ch3-intern-row" data-drawer-id="' + esc(intern.id) + '">' +
          '<div class="ch3-intern-info">' +
            '<div class="ch3-intern-head">' +
              '<span class="ch3-intern-badge">INTERN</span>' +
              '<span class="ch3-intern-name">' + esc(intern.company) + ' · ' + esc(intern.role) + '</span>' +
              '<span class="ch3-intern-period">' + esc(intern.period) + '</span>' +
            '</div>' +
            '<p class="ch3-intern-summary">' + esc(intern.summary) + '</p>' +
          '</div>' +
          '<span class="ch3-intern-cta">' + esc(intern.ctaLabel || '实习详情') + ' <span class="ui-arrow">→</span></span>' +
        '</button>'
      : '';

    var scopeRibbonHtml = (c3.scopeMetrics && c3.scopeMetrics.length)
      ? '<div class="ch3-scope-ribbon" role="list" aria-label="DREO 研究覆盖与影响">' +
          c3.scopeMetrics.map(function (m) {
            return (
              '<div class="ch3-scope-cell" role="listitem">' +
                '<span class="ch3-scope-val">' + esc(m.value) + '</span>' +
                '<span class="ch3-scope-label">' + esc(m.label) + '</span>' +
              '</div>'
            );
          }).join('') +
        '</div>'
      : '';

    sec.innerHTML =
      '<div class="ch3-cinema-frame">' +
        '<img class="ch3-cinema-img" src="' + esc(c3.image) + '" alt="美国真实家庭起居空间" decoding="async">' +
        '<div class="ch3-cinema-vignette" aria-hidden="true"></div>' +
        '<div class="ch3-hook-layer">' +
          '<div class="ch-eyebrow ch3-hook-eyebrow">' +
            '<span class="ch-eyebrow-num">' + esc(c3.code || '03') + '</span>' +
            '<span class="ch-eyebrow-rule" aria-hidden="true"></span>' +
            '<span>WORK EXPERIENCE · FIELD STUDY</span>' +
          '</div>' +
          '<h2 class="ch3-hook-title">' + esc(c3.hook) + '</h2>' +
          '<p class="ch3-hook-sub">' + esc(c3.hookSub) + '</p>' +
        '</div>' +
        '<div class="ch3-anchor-caption">' +
          '<span class="ch3-anchor-kicker">US HOME FIELD STUDY · ' + esc(c3.period) + '</span>' +
          '<span class="ch3-anchor-text">' + esc(c3.hook) + '</span>' +
          (c3.scopeNote ? '<span class="ch3-anchor-sub">' + esc(c3.scopeNote) + '</span>' : '') +
        '</div>' +
      '</div>' +
      '<div class="ch-stage ch3-stage">' +
        '<div class="ch-container">' +
          '<div class="ch3-spread-grid">' +
            '<div class="ch3-photo-anchor-slot" aria-hidden="true"></div>' +
            '<div class="ch3-editorial">' +
              '<div class="ch3-ed-header">' +
                '<div class="ch3-ed-title-block">' +
                  '<div class="ch-eyebrow ch3-ed-eyebrow">' +
                    '<span class="ch-eyebrow-num">' + esc(c3.code || '03') + '</span>' +
                    '<span class="ch-eyebrow-rule" aria-hidden="true"></span>' +
                    '<span>工作经历</span>' +
                  '</div>' +
                  '<h2 class="ch3-company-title">' + esc(c3.company) + '<span>' + esc(c3.role) + '</span></h2>' +
                '</div>' +
                '<div class="ch3-ed-meta">' +
                  '<span class="ch3-period">' + esc(c3.period) + '</span>' +
                  (c3.drawerHint ? '<span class="ch3-drawer-hint">' + esc(c3.drawerHint) + '</span>' : '') +
                '</div>' +
              '</div>' +
              scopeRibbonHtml +
              '<div class="ch3-cases">' + casesHtml + '</div>' +
              internHtml +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    ch3Frame = sec.querySelector('.ch3-cinema-frame');
    ch3Img = sec.querySelector('.ch3-cinema-img');
    ch3HookLayer = sec.querySelector('.ch3-hook-layer');
    ch3AnchorCaption = sec.querySelector('.ch3-anchor-caption');
    ch3AnchorSlot = sec.querySelector('.ch3-photo-anchor-slot');
    ch3Editorial = sec.querySelector('.ch3-editorial');

    sec.querySelectorAll('[data-drawer-id]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-drawer-id');
        openDrawer(id, btn);
      });
    });

    measureChapter3Geometry();
  }

  function updateChapter3(t) {
    if (!ch3Frame || !ch3Editorial) return;
    if (!ch3AnchorRect || ch3Viewport.w !== (ch3Section.clientWidth || global.innerWidth)) {
      measureChapter3Geometry();
    }

    var vw = ch3Viewport.w;
    var vh = ch3Viewport.h;
    var anchor = ch3AnchorRect;

    // Beat A (1.88 -> 2.20): Cinema hook frame gently breathes/expands into crisp center (hook stop at t=2.02)
    var expandP = easeOutCubic(clamp((t - 1.88) / 0.32, 0, 1));
    var hookScale = lerp(0.93, 1.0, expandP);

    var hookW = Math.min(vw * 0.76, 940) * hookScale;
    var hookH = Math.min(vh * 0.64, 500) * hookScale;
    var hookX = (vw - hookW) * 0.5;
    var hookY = (vh - hookH) * 0.5;

    // Beat B (2.20 -> 2.50): Frame smoothly glides into left anchor, right DREO spread unveils (spread stop at t=2.52)
    var morph = easeInOutCubic(clamp((t - 2.20) / 0.30, 0, 1));

    var curX = lerp(hookX, anchor.x, morph);
    var curY = lerp(hookY, anchor.y, morph);
    var curW = lerp(hookW, anchor.w, morph);
    var curH = lerp(hookH, anchor.h, morph);

    ch3Frame.style.transform = 'translate3d(' + curX.toFixed(1) + 'px, ' + curY.toFixed(1) + 'px, 0)';
    ch3Frame.style.width = curW.toFixed(1) + 'px';
    ch3Frame.style.height = curH.toFixed(1) + 'px';

    if (ch3Img) {
      var objX = lerp(54, 62, morph);
      var imgZoom = lerp(1.06, 1.01, morph);
      ch3Img.style.objectPosition = objX.toFixed(1) + '% 50%';
      ch3Img.style.transform = 'scale(' + imgZoom.toFixed(4) + ')';
    }

    if (ch3HookLayer) {
      var hookFade = 1 - easeOutCubic(clamp((morph - 0.02) / 0.36, 0, 1));
      var hookLift = (1 - hookFade) * -18;
      ch3HookLayer.style.opacity = hookFade.toFixed(3);
      ch3HookLayer.style.transform = 'translate3d(0, ' + hookLift.toFixed(1) + 'px, 0)';
    }

    if (ch3AnchorCaption) {
      var capOp = easeOutCubic(clamp((morph - 0.62) / 0.34, 0, 1));
      ch3AnchorCaption.style.opacity = capOp.toFixed(3);
    }

    var edReveal = easeOutCubic(clamp((morph - 0.34) / 0.66, 0, 1));
    var edShift = (1 - edReveal) * 34;
    ch3Editorial.style.opacity = edReveal.toFixed(3);
    ch3Editorial.style.transform = 'translate3d(' + edShift.toFixed(1) + 'px, 0, 0)';
    ch3Editorial.style.pointerEvents = edReveal > 0.55 ? 'auto' : 'none';
  }

  /* --------------------------------------------------------------------------
   * Chapter 04 & Chapter 05 — Modular Delegation (js/chapter4.js & js/chapter5.js)
   * ------------------------------------------------------------------------ */
  function showToastProxy(message, durationMs) {
    if (typeof global.showToast === 'function') {
      global.showToast(message, durationMs);
    }
  }

  function buildModuleCtx() {
    return {
      openDrawer: openDrawer,
      esc: esc,
      clamp: clamp,
      lerp: lerp,
      easeOutCubic: easeOutCubic,
      easeOutQuart: easeOutQuart,
      easeInOutCubic: easeInOutCubic,
      buildCatmullRomPath: buildCatmullRomPath,
      showToast: showToastProxy,
      portfolioData: DATA
    };
  }

  function setCh4Step(index) {
    if (global.Chapter4Module && typeof global.Chapter4Module.setStep === 'function') {
      global.Chapter4Module.setStep(index);
    }
  }

  function mountChapter4(data) {
    var sec = document.getElementById('ch-3');
    if (!sec) return;
    if (global.Chapter4Module && typeof global.Chapter4Module.mount === 'function') {
      global.Chapter4Module.mount(sec, data.chapter4, buildModuleCtx());
    }
  }

  function updateChapter4(t, ambientTime, isDeterministic) {
    if (global.Chapter4Module && typeof global.Chapter4Module.update === 'function') {
      global.Chapter4Module.update(t, ambientTime, isDeterministic, lastState);
    }
  }

  function setCh5ActiveNode(index) {
    if (global.Chapter5Module && typeof global.Chapter5Module.setActiveNode === 'function') {
      global.Chapter5Module.setActiveNode(index);
    }
  }

  function mountChapter5(data) {
    var sec = document.getElementById('ch-4');
    if (!sec) return;
    if (global.Chapter5Module && typeof global.Chapter5Module.mount === 'function') {
      global.Chapter5Module.mount(sec, data.chapter5, buildModuleCtx());
    }
  }

  function updateChapter5(t, ambientTime, isDeterministic) {
    if (global.Chapter5Module && typeof global.Chapter5Module.update === 'function') {
      global.Chapter5Module.update(t, ambientTime, isDeterministic, lastState);
    }
  }

  /* --------------------------------------------------------------------------
   * Chapter 06 — 尾声 · 保持联系
   * ------------------------------------------------------------------------ */
  function copyTextToClipboard(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      return navigator.clipboard.writeText(text).catch(function () {
        return fallbackCopyText(text);
      });
    }
    return fallbackCopyText(text);
  }

  function fallbackCopyText(text) {
    return new Promise(function (resolve) {
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      } catch (e) {
        // Ignore clipboard restrictions in restricted environments
      }
      resolve();
    });
  }

  function mountChapter6(data) {
    var sec = document.getElementById('ch-5');
    if (!sec) return;
    var c6 = data.chapter6;
    var contact = c6.contact || {};

    var skillsSource = c6.skillsInline && c6.skillsInline.length
      ? c6.skillsInline
      : (c6.skills || []).reduce(function (acc, g) {
          return acc.concat((g.items || []).slice(0, 2));
        }, []);

    var skillsHtml = skillsSource
      .map(function (sk, idx) {
        return (idx > 0 ? '<span class="ch6-skill-dot" aria-hidden="true">·</span>' : '') + '<span class="ch6-skill-item">' + esc(sk) + '</span>';
      })
      .join('');

    var closingHtml = esc(c6.closingLine || '').replace(/，/g, '，<br>');

    sec.innerHTML =
      '<div class="ch6-photo-wrap">' +
        '<img class="ch6-photo" src="' + esc(c6.image) + '" alt="暮色地平线" decoding="async">' +
      '</div>' +
      '<div class="ch6-scrim" aria-hidden="true"></div>' +
      '<div class="ch-stage ch6-stage">' +
        '<div class="ch-container">' +
          '<div class="ch6-layout">' +
            '<div class="ch6-center">' +
              '<div class="ch-eyebrow ch6-eyebrow">' +
                '<span class="ch-eyebrow-num">' + esc(c6.code || '06') + '</span>' +
                '<span class="ch-eyebrow-rule" aria-hidden="true"></span>' +
                '<span>' + esc(c6.kicker) + '</span>' +
              '</div>' +
              '<h2 class="ch6-closing-line">' + closingHtml + '</h2>' +
              '<p class="ch6-subline">' + esc(c6.subLine) + '</p>' +
              '<div class="ch6-actions">' +
                '<button type="button" class="btn-matte btn-matte--white ch6-copy-btn" id="ch6-copy-email">' +
                  '<span id="ch6-copy-label">' + esc(contact.emailCta || ('复制邮箱 · ' + contact.email)) + '</span>' +
                '</button>' +
                '<a class="btn-matte btn-matte--outline-dark" href="' + esc(contact.githubUrl) + '" target="_blank" rel="noopener noreferrer">' +
                  esc(contact.githubCta || 'GitHub 主页') + ' <span class="ui-arrow">→</span>' +
                '</a>' +
                '<button type="button" class="btn-matte btn-matte--outline-dark ch6-backtop-btn" id="ch6-back-top">' +
                  esc(contact.backToTopLabel || '回到序幕') + ' <span class="ui-arrow">↑</span>' +
                '</button>' +
              '</div>' +
            '</div>' +
            '<div class="ch6-footer">' +
              '<div class="ch6-skills-inline">' + skillsHtml + '</div>' +
              '<div class="ch6-copyright">' + esc(c6.copyright) + (contact.phone ? ' · ' + esc(contact.phone) : '') + '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    var bgImg = sec.querySelector('.ch6-photo');
    if (bgImg) {
      bgImg.addEventListener('error', function () {
        bgImg.classList.add('is-hidden');
      });
    }

    ch6CopyBtn = sec.querySelector('#ch6-copy-email');
    var copyLabel = sec.querySelector('#ch6-copy-label');
    if (ch6CopyBtn && copyLabel) {
      var defaultText = contact.emailCta || ('复制邮箱 · ' + contact.email);
      var copiedText = (contact.emailCopiedText || '已复制 ✓') + ' · ' + (contact.email || '');
      ch6CopyBtn.addEventListener('click', function () {
        copyTextToClipboard(contact.email || 'suzhehaoxia@gmail.com').then(function () {
          ch6CopyBtn.classList.add('is-copied');
          copyLabel.textContent = copiedText;
          if (typeof global.showToast === 'function') {
            global.showToast('已复制邮箱 ' + (contact.email || ''));
          }
          if (ch6CopyTimer) clearTimeout(ch6CopyTimer);
          ch6CopyTimer = setTimeout(function () {
            ch6CopyBtn.classList.remove('is-copied');
            copyLabel.textContent = defaultText;
          }, 2400);
        });
      });
    }

    var backTopBtn = sec.querySelector('#ch6-back-top');
    if (backTopBtn) {
      backTopBtn.addEventListener('click', function () {
        if (typeof global.scrollToProgress === 'function') {
          global.scrollToProgress(0, 950);
        }
      });
    }
  }

  /* --------------------------------------------------------------------------
   * Architectural Detail Drawer (#detail-drawer)
   * ------------------------------------------------------------------------ */
  function mountDrawer() {
    drawerRoot = document.getElementById('detail-drawer');
    if (!drawerRoot) return;

    drawerRoot.innerHTML =
      '<div class="drawer-backdrop" id="drawer-backdrop" aria-hidden="true"></div>' +
      '<div class="drawer-panel" aria-labelledby="drawer-title">' +
        '<div class="drawer-head">' +
          '<div>' +
            '<div class="drawer-eyebrow" id="drawer-eyebrow"></div>' +
            '<h3 class="drawer-title" id="drawer-title"></h3>' +
            '<div class="drawer-meta" id="drawer-meta"></div>' +
          '</div>' +
          '<button type="button" class="drawer-close-btn" id="drawer-close-btn" aria-label="关闭详情">' +
            '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">' +
              '<path d="M2 2l10 10M12 2L2 12"/>' +
            '</svg>' +
          '</button>' +
        '</div>' +
        '<div class="drawer-body" id="drawer-body"></div>' +
      '</div>';

    var backdrop = drawerRoot.querySelector('#drawer-backdrop');
    var closeBtn = drawerRoot.querySelector('#drawer-close-btn');
    var panel = drawerRoot.querySelector('.drawer-panel');

    if (backdrop) backdrop.addEventListener('click', closeDrawer);
    if (closeBtn) closeBtn.addEventListener('click', closeDrawer);

    // Keep wheel/touch scroll isolated inside drawer body
    if (panel) {
      panel.addEventListener('wheel', function (e) {
        e.stopPropagation();
      }, { passive: true });
    }
  }

  function openDrawer(idOrItem, triggerEl) {
    if (!drawerRoot) return;
    var item = typeof idOrItem === 'string' && DATA && DATA.drawers ? DATA.drawers[idOrItem] : idOrItem;
    if (!item) return;

    drawerTriggerEl = triggerEl || document.activeElement;

    var eyebrowEl = drawerRoot.querySelector('#drawer-eyebrow');
    var titleEl = drawerRoot.querySelector('#drawer-title');
    var metaEl = drawerRoot.querySelector('#drawer-meta');
    var bodyEl = drawerRoot.querySelector('#drawer-body');

    if (eyebrowEl) eyebrowEl.textContent = item.eyebrow || '';
    if (titleEl) titleEl.textContent = item.title || '';

    if (metaEl) {
      metaEl.innerHTML = (item.meta || [])
        .map(function (m) {
          return '<span class="drawer-meta-chip">' + esc(m) + '</span>';
        })
        .join('');
    }

    if (bodyEl) {
      var linksHtml = '';
      if (item.links && item.links.length) {
        linksHtml =
          '<div class="drawer-links">' +
          item.links
            .map(function (lk, idx) {
              var cls = idx === 0 ? 'btn-matte btn-matte--dark' : 'btn-matte btn-matte--outline-light';
              return (
                '<a class="' + cls + '" href="' + esc(lk.url) + '" target="_blank" rel="noopener noreferrer">' +
                  esc(lk.label) + ' <span class="ui-arrow">→</span>' +
                '</a>'
              );
            })
            .join('') +
          '</div>';
      }

      var sectionsHtml = (item.sections || [])
        .map(function (sec, idx) {
          var listItems = (sec.items || [])
            .map(function (li) {
              return '<li>' + esc(li) + '</li>';
            })
            .join('');
          return (
            '<div class="drawer-section">' +
              '<div class="drawer-sec-head">' +
                '<span class="drawer-sec-num">0' + (idx + 1) + '</span>' +
                '<span class="drawer-sec-title">' + esc(sec.heading) + '</span>' +
              '</div>' +
              '<ul class="drawer-list">' + listItems + '</ul>' +
            '</div>'
          );
        })
        .join('');

      var noteHtml = item.evidenceNote
        ? '<p class="drawer-evidence">' + esc(item.evidenceNote) + '</p>'
        : '';

      bodyEl.innerHTML = linksHtml + sectionsHtml + noteHtml;
      bodyEl.scrollTop = 0;
    }

    drawerOpen = true;
    drawerRoot.classList.add('is-open');
    drawerRoot.setAttribute('aria-hidden', 'false');

    var closeBtn = drawerRoot.querySelector('#drawer-close-btn');
    if (closeBtn) {
      setTimeout(function () {
        closeBtn.focus({ preventScroll: true });
      }, 40);
    }
  }

  function closeDrawer() {
    if (!drawerRoot || !drawerOpen) return;
    drawerOpen = false;
    drawerRoot.classList.remove('is-open');
    drawerRoot.setAttribute('aria-hidden', 'true');
    if (drawerTriggerEl && typeof drawerTriggerEl.focus === 'function') {
      drawerTriggerEl.focus({ preventScroll: true });
    }
    drawerTriggerEl = null;
  }

  /* --------------------------------------------------------------------------
   * Public Exports: ChapterRenderer, onTimelineUpdate, PortfolioDrawer
   * ------------------------------------------------------------------------ */
  function init(data) {
    DATA = data || global.PORTFOLIO_DATA;
    if (!DATA) return;

    mountChapter1(DATA);
    mountChapter2(DATA);
    mountChapter3(DATA);
    mountChapter4(DATA);
    mountChapter5(DATA);
    mountChapter6(DATA);
    mountDrawer();

    initialized = true;

    global.addEventListener('resize', function () {
      measureChapter3Geometry();
      updateChapter3(lastState.t);
    });

    // Initial render at t=0
    onTimelineUpdate(lastState);
  }

  function onTimelineUpdate(state) {
    if (!initialized || !state) return;
    lastState = state;
    var t = typeof state.t === 'number' ? state.t : 0;
    var ambient = typeof state.ambientTime === 'number' ? state.ambientTime : 0;
    var isDet = Boolean(state.isDeterministic);

    updateChapter1(t, isDet);
    updateChapter2(t);
    updateChapter3(t);
    updateChapter4(t, ambient, isDet);
    updateChapter5(t, ambient, isDet);
  }

  global.ChapterRenderer = {
    init: init,
    render: init,
    setCh2Active: setCh2Active,
    setCh4Step: setCh4Step,
    setCh5ActiveNode: setCh5ActiveNode
  };

  global.onTimelineUpdate = onTimelineUpdate;

  global.PortfolioDrawer = {
    open: openDrawer,
    close: closeDrawer,
    isOpen: function () {
      return drawerOpen;
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
