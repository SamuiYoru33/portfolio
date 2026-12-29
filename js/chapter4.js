/**
 * ============================================================================
 * Chapter 04 Module — 项目 I · 幽灵记 GhostLedger (#ch-3)
 * File: js/chapter4.js
 * Exposes:
 *   window.Chapter4Module = {
 *     mount(sectionEl, data, ctx),
 *     update(t, ambientTime, isDeterministic),
 *     setStep(idx)
 *   }
 * ============================================================================
 */
(function (global) {
  'use strict';

  var c4Data = null;
  var moduleCtx = null;
  var ch4MascotWrap = null;
  var ch4Shadow = null;
  var ch4Pills = [];
  var ch4MoodEl = null;
  var ch4CaptionEl = null;
  var ch4ActiveStep = 0;
  var ch4UserPicked = false;
  var ch4IsDeterministic = false;
  var ch4Tilt = { tx: 0, ty: 0, cx: 0, cy: 0 };

  function fallbackClamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function fallbackEsc(str) {
    if (str == null) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function setStep(index) {
    if (!c4Data || !c4Data.storySteps || !c4Data.storySteps.length) return;
    var steps = c4Data.storySteps;
    ch4ActiveStep = ((index % steps.length) + steps.length) % steps.length;
    for (var i = 0; i < ch4Pills.length; i++) {
      var act = i === ch4ActiveStep;
      ch4Pills[i].classList.toggle('is-active', act);
      ch4Pills[i].setAttribute('aria-pressed', act ? 'true' : 'false');
    }
    var cur = steps[ch4ActiveStep];
    if (ch4MoodEl) ch4MoodEl.textContent = cur.mood || '';
    if (ch4CaptionEl) ch4CaptionEl.textContent = cur.caption || '';
  }

  function mount(sectionEl, data, ctx) {
    var sec = sectionEl || document.getElementById('ch-3');
    if (!sec) return;
    moduleCtx = ctx || {};
    c4Data = (data && data.chapter4) ? data.chapter4 : (data || {});

    var esc = moduleCtx.esc || fallbackEsc;
    var clamp = moduleCtx.clamp || fallbackClamp;
    var openDrawer = moduleCtx.openDrawer || function (id, trigger) {
      if (global.PortfolioDrawer && typeof global.PortfolioDrawer.open === 'function') {
        global.PortfolioDrawer.open(id, trigger);
      }
    };

    var pillsHtml = (c4Data.storySteps || [])
      .map(function (st, idx) {
        return (
          '<button type="button" class="ch4-pill' + (idx === 0 ? ' is-active' : '') + '" data-step-index="' + idx + '" aria-pressed="' + (idx === 0 ? 'true' : 'false') + '">' +
            '<span class="ch4-pill-dot" aria-hidden="true"></span>' +
            '<span>' + esc(st.pill) + '</span>' +
          '</button>'
        );
      })
      .join('');

    var hlHtml = (c4Data.highlights || [])
      .map(function (hl) {
        return (
          '<div class="ch4-hl-item">' +
            '<span class="ch4-hl-label">' + esc(hl.label) + '</span>' +
            '<h3 class="ch4-hl-title">' + esc(hl.title) + '</h3>' +
            '<p class="ch4-hl-desc">' + esc(hl.description) + '</p>' +
          '</div>'
        );
      })
      .join('');

    var mascotSrc = c4Data.mascotImage || c4Data.image || 'assets/ghost-logo.png';
    var demoLink = (c4Data.links && c4Data.links.demo) || { label: '在线体验 Demo', url: '#' };
    var ghLink = (c4Data.links && c4Data.links.github) || { label: 'GitHub 源码', url: '#' };

    sec.innerHTML =
      '<div class="ch4-split">' +
        '<div class="ch4-left">' +
          '<div class="ch4-left-top">' +
            '<div class="ch-eyebrow ch4-eyebrow-left">' +
              '<span class="ch-eyebrow-num">' + esc(c4Data.code || '04') + '</span>' +
              '<span class="ch-eyebrow-rule" aria-hidden="true"></span>' +
              '<span>INDEPENDENT PRODUCT</span>' +
            '</div>' +
          '</div>' +
          '<div class="ch4-center-group">' +
            '<div class="ch4-mascot-stage">' +
              '<div class="ch4-mascot-wrap">' +
                '<img class="ch4-mascot-img" src="' + esc(mascotSrc) + '" alt="幽灵记微笑小幽灵" decoding="async">' +
              '</div>' +
              '<div class="ch4-floor-shadow" aria-hidden="true"></div>' +
            '</div>' +
            '<div class="ch4-story-dock">' +
              '<div class="ch4-pills" role="group" aria-label="幽灵记交互特性">' + pillsHtml + '</div>' +
              '<div class="ch4-story-caption">' +
                '<span class="ch4-caption-mood" id="ch4-mood"></span>' +
                '<p class="ch4-caption-text" id="ch4-caption"></p>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="ch4-right">' +
          '<div class="ch4-right-inner">' +
            '<div>' +
              '<div class="ch4-version">' + esc(c4Data.version) + '</div>' +
              '<div class="ch4-title-row">' +
                '<h2 class="ch4-title">' + esc(c4Data.title) + '</h2>' +
                '<span class="ch4-en-title">' + esc(c4Data.englishTitle) + '</span>' +
              '</div>' +
              '<p class="ch4-slogan">' + esc(c4Data.slogan) + '</p>' +
              '<p class="ch4-lead">' + esc(c4Data.lead) + '</p>' +
            '</div>' +
            '<div class="ch4-highlights">' + hlHtml + '</div>' +
            '<div class="ch4-actions">' +
              '<a class="btn-matte btn-matte--dark" href="' + esc(demoLink.url) + '" target="_blank" rel="noopener noreferrer">' +
                esc(demoLink.label) + ' <span class="ui-arrow">→</span>' +
              '</a>' +
              '<a class="btn-matte btn-matte--outline-light" href="' + esc(ghLink.url) + '" target="_blank" rel="noopener noreferrer">' +
                esc(ghLink.label) + ' <span class="ui-arrow">→</span>' +
              '</a>' +
              '<button type="button" class="btn-text-link ch4-drawer-btn" data-drawer-id="ghost-ledger">' +
                esc(c4Data.drawerCta || '查看产品复盘详情') + ' <span class="ui-arrow">→</span>' +
              '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    var leftStage = sec.querySelector('.ch4-left');
    ch4MascotWrap = sec.querySelector('.ch4-mascot-wrap');
    ch4Shadow = sec.querySelector('.ch4-floor-shadow');
    ch4Pills = Array.prototype.slice.call(sec.querySelectorAll('.ch4-pill'));
    ch4MoodEl = sec.querySelector('#ch4-mood');
    ch4CaptionEl = sec.querySelector('#ch4-caption');
    ch4UserPicked = false;

    ch4Pills.forEach(function (pill) {
      var pick = function () {
        ch4UserPicked = true;
        setStep(parseInt(pill.getAttribute('data-step-index'), 10) || 0);
      };
      pill.addEventListener('click', pick);
      pill.addEventListener('pointerenter', pick);
    });

    if (leftStage) {
      leftStage.addEventListener('pointermove', function (e) {
        if (ch4IsDeterministic) return;
        var rect = leftStage.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        var nx = (e.clientX - rect.left) / rect.width - 0.5;
        var ny = (e.clientY - rect.top) / rect.height - 0.5;
        ch4Tilt.tx = clamp(nx * 14, -7, 7);
        ch4Tilt.ty = clamp(ny * 10, -5, 5);
      });
      leftStage.addEventListener('pointerleave', function () {
        ch4Tilt.tx = 0;
        ch4Tilt.ty = 0;
      });
    }

    var drawerBtn = sec.querySelector('[data-drawer-id="ghost-ledger"]');
    if (drawerBtn) {
      drawerBtn.addEventListener('click', function () {
        openDrawer('ghost-ledger', drawerBtn);
      });
    }

    setStep(0);
  }

  function update(t, ambientTime, isDeterministic) {
    ch4IsDeterministic = Boolean(isDeterministic);
    if (!ch4MascotWrap || !ch4Shadow) return;

    var wave = Math.sin((ambientTime || 0) * 1.55);
    var bobY = wave * -7;

    if (ch4IsDeterministic) {
      ch4Tilt.cx = 0;
      ch4Tilt.cy = 0;
    } else {
      ch4Tilt.cx += (ch4Tilt.tx - ch4Tilt.cx) * 0.1;
      ch4Tilt.cy += (ch4Tilt.ty - ch4Tilt.cy) * 0.1;
    }

    var rot = ch4Tilt.cx * 0.34;
    ch4MascotWrap.style.transform =
      'translate3d(' + ch4Tilt.cx.toFixed(2) + 'px, ' + (bobY + ch4Tilt.cy).toFixed(2) + 'px, 0) rotate(' + rot.toFixed(2) + 'deg)';

    var shadowScale = 1 - wave * 0.08;
    var shadowOp = 0.12 - wave * 0.03;
    ch4Shadow.style.transform = 'scaleX(' + shadowScale.toFixed(3) + ')';
    ch4Shadow.style.opacity = shadowOp.toFixed(3);

    var isDefaultStaticAmb = Math.abs((ambientTime || 0) - t * 2.2) < 0.02;
    if (ch4IsDeterministic && !ch4UserPicked && c4Data && c4Data.storySteps) {
      var stepsCount = c4Data.storySteps.length;
      if (stepsCount > 0) {
        var autoIdx = isDefaultStaticAmb ? 0 : Math.floor((ambientTime || 0) / 1.2) % stepsCount;
        if (autoIdx !== ch4ActiveStep) setStep(autoIdx);
      }
    }
  }

  global.Chapter4Module = {
    mount: mount,
    update: update,
    setStep: setStep
  };
})(typeof window !== 'undefined' ? window : globalThis);
