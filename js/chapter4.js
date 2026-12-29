/**
 * ============================================================================
 * Chapter 04 Module — 项目 I · 幽灵记 GhostLedger (#ch-3)
 * Aesthetic: Nocturnal Obsidian-Violet Decompression Studio (深夜记账暗房)
 * File: js/chapter4.js
 * Exposes:
 *   window.Chapter4Module = {
 *     mount(sectionEl, data, ctx),
 *     update(t, ambientTime, isDeterministic, state),
 *     setStep(idx)
 *   }
 * ============================================================================
 */
(function (global) {
  'use strict';

  var DEFAULT_STEP_INDEX = 1; // 02 无负罪感 — signature nocturnal violet identity at static rest

  var STEP_MICRO_TILT = {
    'capture': -2.0,
    'guilt-free': 0.0,
    'review-7d': 2.2,
    'offline': 0.0
  };

  var VALID_ACCENTS = {
    cyan: true,
    violet: true,
    amber: true,
    sage: true
  };

  var c4Data = null;
  var moduleCtx = null;
  var ch4SectionEl = null;
  var ch4GridEl = null;
  var ch4MascotWrap = null;
  var ch4FloorGlow = null;
  var ch4ReticleSvg = null;
  var ch4StudioGlow = null;
  var ch4Pills = [];
  var ch4BubbleEl = null;
  var ch4TelStepEl = null;
  var ch4TelCodeEl = null;
  var ch4TelValEl = null;
  var ch4MoodEl = null;
  var ch4CaptionEl = null;

  var ch4ActiveStep = DEFAULT_STEP_INDEX;
  var ch4UserPicked = false;
  var ch4IsDeterministic = false;
  var ch4Tilt = { tx: 0, ty: 0, cx: 0, cy: 0 };
  var ch4StepRot = { target: 0, current: 0 };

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

  function getDefaultStepIndex(steps) {
    if (!steps || !steps.length) return 0;
    return steps.length > DEFAULT_STEP_INDEX ? DEFAULT_STEP_INDEX : 0;
  }

  function resolveAccentKey(step, idx) {
    if (step && step.accentKey && VALID_ACCENTS[step.accentKey]) {
      return step.accentKey;
    }
    var fallback = ['cyan', 'violet', 'amber', 'sage'];
    return fallback[idx % fallback.length];
  }

  function resolveStepTilt(step) {
    if (!step || !step.id) return 0;
    return typeof STEP_MICRO_TILT[step.id] === 'number' ? STEP_MICRO_TILT[step.id] : 0;
  }

  function applyStep(index) {
    if (!c4Data || !c4Data.storySteps || !c4Data.storySteps.length) return;
    var steps = c4Data.storySteps;
    ch4ActiveStep = ((index % steps.length) + steps.length) % steps.length;

    for (var i = 0; i < ch4Pills.length; i++) {
      var act = i === ch4ActiveStep;
      ch4Pills[i].classList.toggle('is-active', act);
      ch4Pills[i].setAttribute('aria-pressed', act ? 'true' : 'false');
    }

    var cur = steps[ch4ActiveStep];
    var accent = resolveAccentKey(cur, ch4ActiveStep);

    if (ch4SectionEl) ch4SectionEl.setAttribute('data-accent', accent);
    if (ch4GridEl) ch4GridEl.setAttribute('data-accent', accent);

    if (ch4BubbleEl) ch4BubbleEl.textContent = cur.bubble || cur.caption || '';
    if (ch4TelStepEl) ch4TelStepEl.textContent = cur.stepCode || ('0' + (ch4ActiveStep + 1));
    if (ch4TelCodeEl) ch4TelCodeEl.textContent = cur.telemetryCode || (cur.id || '').toUpperCase();
    if (ch4TelValEl) ch4TelValEl.textContent = cur.telemetryValue || cur.mood || '';
    if (ch4MoodEl) ch4MoodEl.textContent = cur.mood || '';
    if (ch4CaptionEl) ch4CaptionEl.textContent = cur.caption || '';

    ch4StepRot.target = resolveStepTilt(cur);
    if (ch4IsDeterministic) {
      ch4StepRot.current = ch4StepRot.target;
    }
  }

  function setStep(index) {
    ch4UserPicked = true;
    applyStep(index);
  }

  function buildReticleSvg() {
    return (
      '<svg class="ch4-reticle-svg" viewBox="0 0 220 220" aria-hidden="true">' +
        '<circle class="ch4-reticle-ring-outer" cx="110" cy="110" r="102"></circle>' +
        '<circle class="ch4-reticle-ring-inner" cx="110" cy="110" r="80"></circle>' +
        '<line class="ch4-reticle-tick" x1="110" y1="3" x2="110" y2="12"></line>' +
        '<line class="ch4-reticle-tick" x1="110" y1="208" x2="110" y2="217"></line>' +
        '<line class="ch4-reticle-tick" x1="3" y1="110" x2="12" y2="110"></line>' +
        '<line class="ch4-reticle-tick" x1="208" y1="110" x2="217" y2="110"></line>' +
        '<circle class="ch4-reticle-dot" cx="182.1" cy="37.9" r="1.4"></circle>' +
        '<circle class="ch4-reticle-dot" cx="182.1" cy="182.1" r="1.4"></circle>' +
        '<circle class="ch4-reticle-dot" cx="37.9" cy="182.1" r="1.4"></circle>' +
        '<circle class="ch4-reticle-dot" cx="37.9" cy="37.9" r="1.4"></circle>' +
      '</svg>'
    );
  }

  function mount(sectionEl, data, ctx) {
    var sec = sectionEl || document.getElementById('ch-3');
    if (!sec) return;
    ch4SectionEl = sec;
    moduleCtx = ctx || {};
    c4Data = (data && data.chapter4) ? data.chapter4 : (data || {});

    var esc = moduleCtx.esc || fallbackEsc;
    var clamp = moduleCtx.clamp || fallbackClamp;
    var openDrawer = moduleCtx.openDrawer || function (id, trigger) {
      if (global.PortfolioDrawer && typeof global.PortfolioDrawer.open === 'function') {
        global.PortfolioDrawer.open(id, trigger);
      }
    };

    var steps = c4Data.storySteps || [];
    var initialIdx = getDefaultStepIndex(steps);
    var initialAccent = resolveAccentKey(steps[initialIdx], initialIdx);

    var pillsHtml = steps
      .map(function (st, idx) {
        var isAct = idx === initialIdx;
        return (
          '<button type="button" class="ch4-pill' + (isAct ? ' is-active' : '') + '"' +
            ' data-step-index="' + idx + '"' +
            ' data-step-accent="' + esc(resolveAccentKey(st, idx)) + '"' +
            ' aria-pressed="' + (isAct ? 'true' : 'false') + '">' +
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

    var mascotSrc = c4Data.image || c4Data.mascotImage || 'assets/ghost-mascot-cutout.png';
    var demoLink = (c4Data.links && c4Data.links.demo) || { label: '在线体验 Demo', url: '#' };
    var ghLink = (c4Data.links && c4Data.links.github) || { label: 'GitHub 源码', url: '#' };
    var platformBadgeHtml = c4Data.platformBadge
      ? '<span class="ch4-platform-badge">' + esc(c4Data.platformBadge) + '</span>'
      : '';

    sec.setAttribute('data-accent', initialAccent);

    sec.innerHTML =
      '<div class="ch-stage ch4-stage">' +
        '<div class="ch-container">' +
          '<div class="ch4-grid" data-accent="' + esc(initialAccent) + '">' +
            '<div class="ch4-left">' +
              '<div class="ch4-left-top">' +
                '<div class="ch-eyebrow ch4-eyebrow">' +
                  '<span class="ch-eyebrow-num">' + esc(c4Data.code || '04') + '</span>' +
                  '<span class="ch-eyebrow-rule" aria-hidden="true"></span>' +
                  '<span>INDEPENDENT PRODUCT</span>' +
                '</div>' +
                '<span class="ch4-status-tag">' +
                  '<span class="ch4-status-dot" aria-hidden="true"></span>' +
                  '<span>NOCTURNE · LOCAL</span>' +
                '</span>' +
              '</div>' +
              '<div class="ch4-vitrine">' +
                '<div class="ch4-vitrine-chamber">' +
                  '<div class="ch4-vitrine-ticks" aria-hidden="true"></div>' +
                  '<div class="ch4-speech-chip" aria-live="polite">' +
                    '<span class="ch4-speech-dot" aria-hidden="true"></span>' +
                    '<span class="ch4-speech-text" id="ch4-bubble"></span>' +
                  '</div>' +
                  '<div class="ch4-mascot-stage">' +
                    '<div class="ch4-studio-backdrop" aria-hidden="true">' +
                      '<div class="ch4-studio-glow"></div>' +
                      buildReticleSvg() +
                    '</div>' +
                    '<div class="ch4-mascot-wrap">' +
                      '<img class="ch4-mascot-img" src="' + esc(mascotSrc) + '" alt="幽灵记微笑小幽灵" decoding="async">' +
                    '</div>' +
                    '<div class="ch4-floor-glow" aria-hidden="true"></div>' +
                  '</div>' +
                '</div>' +
                '<div class="ch4-vitrine-strip">' +
                  '<span class="ch4-tel-left">' +
                    '<span class="ch4-tel-step" id="ch4-tel-step"></span>' +
                    '<span class="ch4-tel-code" id="ch4-tel-code"></span>' +
                  '</span>' +
                  '<span class="ch4-tel-val" id="ch4-tel-val"></span>' +
                '</div>' +
              '</div>' +
              '<div class="ch4-story-dock">' +
                '<div class="ch4-pills" role="group" aria-label="幽灵记情绪旅程阶段">' + pillsHtml + '</div>' +
                '<div class="ch4-story-caption">' +
                  '<span class="ch4-caption-mood" id="ch4-mood"></span>' +
                  '<p class="ch4-caption-text" id="ch4-caption"></p>' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div class="ch4-right">' +
              '<div class="ch4-right-inner">' +
                '<div class="ch4-header-block">' +
                  '<div class="ch4-meta-row">' +
                    '<span class="ch4-version">' + esc(c4Data.version) + '</span>' +
                    platformBadgeHtml +
                  '</div>' +
                  '<div class="ch4-title-row">' +
                    '<h2 class="ch4-title">' + esc(c4Data.title) + '</h2>' +
                    '<span class="ch4-en-title">' + esc(c4Data.englishTitle) + '</span>' +
                  '</div>' +
                  '<p class="ch4-slogan">' + esc(c4Data.slogan) + '</p>' +
                  '<p class="ch4-lead">' + esc(c4Data.lead) + '</p>' +
                '</div>' +
                '<div class="ch4-highlights">' + hlHtml + '</div>' +
                '<div class="ch4-actions">' +
                  '<a class="btn-matte btn-matte--white ch4-btn-primary" href="' + esc(demoLink.url) + '" target="_blank" rel="noopener noreferrer">' +
                    esc(demoLink.label) + ' <span class="ui-arrow">→</span>' +
                  '</a>' +
                  '<a class="btn-matte btn-matte--outline-dark ch4-btn-secondary" href="' + esc(ghLink.url) + '" target="_blank" rel="noopener noreferrer">' +
                    esc(ghLink.label) + ' <span class="ui-arrow">→</span>' +
                  '</a>' +
                  '<button type="button" class="btn-text-link ch4-drawer-btn" data-drawer-id="ghost-ledger">' +
                    esc(c4Data.drawerCta || '查看产品复盘详情') + ' <span class="ui-arrow">→</span>' +
                  '</button>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    var vitrineEl = sec.querySelector('.ch4-vitrine');
    ch4GridEl = sec.querySelector('.ch4-grid');
    ch4MascotWrap = sec.querySelector('.ch4-mascot-wrap');
    ch4FloorGlow = sec.querySelector('.ch4-floor-glow');
    ch4ReticleSvg = sec.querySelector('.ch4-reticle-svg');
    ch4StudioGlow = sec.querySelector('.ch4-studio-glow');
    ch4Pills = Array.prototype.slice.call(sec.querySelectorAll('.ch4-pill'));
    ch4BubbleEl = sec.querySelector('#ch4-bubble');
    ch4TelStepEl = sec.querySelector('#ch4-tel-step');
    ch4TelCodeEl = sec.querySelector('#ch4-tel-code');
    ch4TelValEl = sec.querySelector('#ch4-tel-val');
    ch4MoodEl = sec.querySelector('#ch4-mood');
    ch4CaptionEl = sec.querySelector('#ch4-caption');

    ch4UserPicked = false;
    ch4Tilt.tx = 0;
    ch4Tilt.ty = 0;
    ch4Tilt.cx = 0;
    ch4Tilt.cy = 0;

    ch4Pills.forEach(function (pill) {
      pill.addEventListener('click', function () {
        var idx = parseInt(pill.getAttribute('data-step-index'), 10) || 0;
        setStep(idx);
      });
      pill.addEventListener('pointerenter', function (e) {
        if (e.pointerType === 'touch') return;
        var idx = parseInt(pill.getAttribute('data-step-index'), 10) || 0;
        setStep(idx);
      });
      pill.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          var dir = e.key === 'ArrowRight' ? 1 : -1;
          var nextIdx = ((ch4ActiveStep + dir) % ch4Pills.length + ch4Pills.length) % ch4Pills.length;
          setStep(nextIdx);
          if (ch4Pills[nextIdx]) ch4Pills[nextIdx].focus();
        }
      });
    });

    if (vitrineEl) {
      vitrineEl.addEventListener('pointermove', function (e) {
        if (ch4IsDeterministic || e.pointerType === 'touch') return;
        var rect = vitrineEl.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        var nx = (e.clientX - rect.left) / rect.width - 0.5;
        var ny = (e.clientY - rect.top) / rect.height - 0.5;
        ch4Tilt.tx = clamp(nx * 14, -7, 7);
        ch4Tilt.ty = clamp(ny * 10, -5, 5);
      });
      vitrineEl.addEventListener('pointerleave', function () {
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

    applyStep(initialIdx);
    ch4StepRot.current = ch4StepRot.target;
  }

  function update(t, ambientTime, isDeterministic) {
    ch4IsDeterministic = Boolean(isDeterministic);
    if (!ch4MascotWrap || !ch4FloorGlow) return;

    var amb = typeof ambientTime === 'number' && !isNaN(ambientTime) ? ambientTime : 0;

    // Deterministic step selection: static rest locks to index 1 (无负罪感 violet),
    // explicit ambientTime sweeps cycle cleanly across all 4 studio moods.
    var isDefaultStaticAmb = Math.abs(amb - (t || 0) * 2.2) < 0.02 || amb <= 0.05;
    if (ch4IsDeterministic && !ch4UserPicked && c4Data && c4Data.storySteps && c4Data.storySteps.length) {
      var stepsCount = c4Data.storySteps.length;
      var defIdx = getDefaultStepIndex(c4Data.storySteps);
      var autoIdx = isDefaultStaticAmb
        ? defIdx
        : (defIdx + Math.floor(amb / 1.2)) % stepsCount;
      if (autoIdx !== ch4ActiveStep) {
        applyStep(autoIdx);
      }
    }

    var wave = Math.sin(amb * 1.55);
    var bobY = wave * -6.5;

    if (ch4IsDeterministic) {
      ch4Tilt.cx = 0;
      ch4Tilt.cy = 0;
      ch4StepRot.current = ch4StepRot.target;
    } else {
      ch4Tilt.cx += (ch4Tilt.tx - ch4Tilt.cx) * 0.1;
      ch4Tilt.cy += (ch4Tilt.ty - ch4Tilt.cy) * 0.1;
      ch4StepRot.current += (ch4StepRot.target - ch4StepRot.current) * 0.12;
    }

    var rot = ch4Tilt.cx * 0.34 + ch4StepRot.current;
    ch4MascotWrap.style.transform =
      'translate3d(' +
        ch4Tilt.cx.toFixed(2) + 'px, ' +
        (bobY + ch4Tilt.cy).toFixed(2) + 'px, 0) rotate(' +
        rot.toFixed(2) + 'deg)';

    var glowScale = 1 - wave * 0.09;
    var glowOp = 0.28 - wave * 0.05;
    ch4FloorGlow.style.transform = 'scaleX(' + glowScale.toFixed(3) + ')';
    ch4FloorGlow.style.opacity = glowOp.toFixed(3);

    if (ch4ReticleSvg) {
      var reticleDeg = (amb * 4) % 360;
      ch4ReticleSvg.style.transform = 'rotate(' + reticleDeg.toFixed(2) + 'deg)';
    }

    if (ch4StudioGlow) {
      var gx = ch4IsDeterministic ? 0 : -ch4Tilt.cx * 0.38;
      var gy = ch4IsDeterministic ? 0 : -ch4Tilt.cy * 0.38;
      ch4StudioGlow.style.transform = 'translate3d(' + gx.toFixed(2) + 'px, ' + gy.toFixed(2) + 'px, 0)';
    }
  }

  global.Chapter4Module = {
    mount: mount,
    update: update,
    setStep: setStep
  };
})(typeof window !== 'undefined' ? window : globalThis);
