/**
 * ============================================================================
 * Chapter 05 Module — 项目 II · 用户旅程可视化与洞察软件 (#ch-4)
 * File: js/chapter5.js
 * Exposes:
 *   window.Chapter5Module = {
 *     mount(sectionEl, data, ctx),
 *     update(t, ambientTime, isDeterministic),
 *     setActiveNode(idx)
 *   }
 * ============================================================================
 */
(function (global) {
  'use strict';

  var c5Data = null;
  var moduleCtx = null;
  var ch5NodesData = [];
  var ch5Points = [];
  var ch5SplinePath = null;
  var ch5SplineLen = 0;
  var ch5AreaClipRect = null;
  var ch5GuideLine = null;
  var ch5Comet = null;
  var ch5NodeGroups = [];
  var ch5ColBands = [];
  var ch5StageTabs = [];
  var ch5Card = null;
  var ch5CardStage = null;
  var ch5CardScore = null;
  var ch5CardScoreFill = null;
  var ch5CardTitle = null;
  var ch5CardEvidence = null;
  var ch5CardTag = null;
  var ch5ActiveNode = 2;
  var ch5IsHovered = false;
  var ch5ManualUntil = 0;
  var ch5LastAutoTick = -1;

  function fallbackClamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function fallbackEaseOutCubic(t) {
    var inv = 1 - fallbackClamp(t, 0, 1);
    return 1 - inv * inv * inv;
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

  function fallbackBuildCatmullRomPath(pts) {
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

  function setActiveNode(index) {
    if (!ch5NodesData.length) return;
    var clamp = (moduleCtx && moduleCtx.clamp) || fallbackClamp;
    ch5ActiveNode = ((index % ch5NodesData.length) + ch5NodesData.length) % ch5NodesData.length;
    var node = ch5NodesData[ch5ActiveNode];
    var pt = ch5Points[ch5ActiveNode];

    for (var i = 0; i < ch5NodesData.length; i++) {
      var act = i === ch5ActiveNode;
      if (ch5NodeGroups[i]) ch5NodeGroups[i].classList.toggle('is-active', act);
      if (ch5ColBands[i]) ch5ColBands[i].classList.toggle('is-active', act);
      if (ch5StageTabs[i]) {
        ch5StageTabs[i].classList.toggle('is-active', act);
        ch5StageTabs[i].setAttribute('aria-selected', act ? 'true' : 'false');
      }
    }

    if (ch5GuideLine && pt) {
      ch5GuideLine.setAttribute('x1', pt.x.toFixed(1));
      ch5GuideLine.setAttribute('x2', pt.x.toFixed(1));
    }

    if (ch5Comet && pt) {
      ch5Comet.style.left = ((pt.x / 900) * 100).toFixed(2) + '%';
      ch5Comet.style.top = ((pt.y / 248) * 100).toFixed(2) + '%';
    }

    if (ch5Card && node && pt) {
      ch5CardStage.textContent = node.step + ' · ' + node.stage;
      ch5CardScore.textContent = node.score + ' / 100';
      ch5CardScoreFill.style.width = clamp(node.score, 0, 100) + '%';
      ch5CardScoreFill.classList.toggle('is-low', node.score < 45);
      ch5CardTitle.textContent = node.title;
      ch5CardEvidence.textContent = node.evidence;
      ch5CardTag.textContent = node.tag;

      var dockPositions = [
        { left: '8%',  top: 'auto', bottom: '8px',  tx: '0%'    },
        { left: '26%', top: 'auto', bottom: '8px',  tx: '-45%'  },
        { left: '50%', top: '6%',   bottom: 'auto', tx: '-50%'  },
        { left: '63%', top: '6%',   bottom: 'auto', tx: '-100%' },
        { left: '93%', top: 'auto', bottom: '8px',  tx: '-100%' }
      ];
      var dock = dockPositions[ch5ActiveNode] || dockPositions[2];
      ch5Card.style.left = dock.left;
      ch5Card.style.top = dock.top;
      ch5Card.style.bottom = dock.bottom;
      ch5Card.style.transform = 'translate3d(' + dock.tx + ', 0, 0)';
    }
  }

  function mount(sectionEl, data, ctx) {
    var sec = sectionEl || document.getElementById('ch-4');
    if (!sec) return;
    moduleCtx = ctx || {};
    c5Data = (data && data.chapter5) ? data.chapter5 : (data || {});
    ch5NodesData = c5Data.nodes || [];

    var esc = moduleCtx.esc || fallbackEsc;
    var clamp = moduleCtx.clamp || fallbackClamp;
    var buildCatmullRomPath = moduleCtx.buildCatmullRomPath || fallbackBuildCatmullRomPath;
    var showToast = moduleCtx.showToast || function (msg) {
      if (typeof global.showToast === 'function') global.showToast(msg);
    };
    var openDrawer = moduleCtx.openDrawer || function (id, trigger) {
      if (global.PortfolioDrawer && typeof global.PortfolioDrawer.open === 'function') {
        global.PortfolioDrawer.open(id, trigger);
      }
    };

    var yTop = 36;
    var yBottom = 204;
    ch5Points = ch5NodesData.map(function (n, idx) {
      var x = 90 + idx * 180;
      var score = clamp(Number(n.score) || 50, 0, 100);
      var y = yBottom - (score / 100) * (yBottom - yTop);
      return { x: x, y: y, score: score };
    });

    var splineD = buildCatmullRomPath(ch5Points);
    var areaD =
      splineD && ch5Points.length
        ? splineD +
          ' L ' +
          ch5Points[ch5Points.length - 1].x.toFixed(1) +
          ' ' +
          yBottom +
          ' L ' +
          ch5Points[0].x.toFixed(1) +
          ' ' +
          yBottom +
          ' Z'
        : '';

    var colBandsSvg = ch5NodesData
      .map(function (n, idx) {
        return '<rect class="ch5-col-band" data-node-idx="' + idx + '" x="' + idx * 180 + '" y="0" width="180" height="248"></rect>';
      })
      .join('');

    var nodesHtml = ch5Points
      .map(function (pt, idx) {
        var leftPct = ((pt.x / 900) * 100).toFixed(2);
        var topPct = ((pt.y / 248) * 100).toFixed(2);
        return (
          '<button type="button" class="ch5-node-btn" data-node-idx="' + idx + '" ' +
            'style="left:' + leftPct + '%;top:' + topPct + '%;" ' +
            'aria-label="' + esc(ch5NodesData[idx].stage + '：' + ch5NodesData[idx].title) + '">' +
            '<span class="ch5-node-ring" aria-hidden="true"></span>' +
            '<span class="ch5-node-core" aria-hidden="true"></span>' +
          '</button>'
        );
      })
      .join('');

    var tabsHtml = ch5NodesData
      .map(function (n, idx) {
        return (
          '<button type="button" class="ch5-stage-tab" role="tab" data-node-idx="' + idx + '" aria-selected="false">' +
            '<span class="ch5-tab-step">' + esc(n.step) + '</span>' +
            '<span>' + esc(n.stage) + '</span>' +
            '<span class="ch5-tab-score">' + esc(n.score) + '</span>' +
          '</button>'
        );
      })
      .join('');

    var pillarsHtml = (c5Data.pillars || [])
      .map(function (pl) {
        return (
          '<div class="ch5-pillar">' +
            '<div class="ch5-pillar-head">' +
              '<span class="ch5-pillar-code">' + esc(pl.code) + '</span>' +
              '<h3 class="ch5-pillar-title">' + esc(pl.title) + '</h3>' +
            '</div>' +
            '<p class="ch5-pillar-desc">' + esc(pl.description) + '</p>' +
          '</div>'
        );
      })
      .join('');

    var demoLink = c5Data.links && c5Data.links.demo ? c5Data.links.demo : { label: 'GitHub Demo', url: '', isPlaceholder: true };
    var ghLink = c5Data.links && c5Data.links.github ? c5Data.links.github : null;

    var demoActionHtml = demoLink.isPlaceholder || !demoLink.url
      ? '<button type="button" class="btn-matte btn-matte--white-navy" id="ch5-demo-placeholder">' + esc(demoLink.label) + ' <span class="ui-arrow">→</span></button>'
      : '<a class="btn-matte btn-matte--white-navy" href="' + esc(demoLink.url) + '" target="_blank" rel="noopener noreferrer">' + esc(demoLink.label) + ' <span class="ui-arrow">→</span></a>';

    var ghActionHtml = ghLink && !ghLink.isPlaceholder && ghLink.url
      ? '<a class="btn-matte btn-matte--outline-dark" href="' + esc(ghLink.url) + '" target="_blank" rel="noopener noreferrer">' + esc(ghLink.label) + ' <span class="ui-arrow">→</span></a>'
      : '';

    sec.innerHTML =
      '<div class="ch-stage">' +
        '<div class="ch-container">' +
          '<div class="ch5-layout">' +
            '<div class="ch5-header">' +
              '<div class="ch5-head-copy">' +
                '<div class="ch-eyebrow ch5-eyebrow">' +
                  '<span class="ch-eyebrow-num">' + esc(c5Data.code || '05') + '</span>' +
                  '<span class="ch-eyebrow-rule" aria-hidden="true"></span>' +
                  '<span>' + esc(c5Data.label) + '</span>' +
                '</div>' +
                '<h2 class="ch5-title">' + esc(c5Data.title) + '</h2>' +
                '<p class="ch5-subtitle">' + esc(c5Data.subtitle) + '</p>' +
              '</div>' +
              '<div class="ch5-head-actions">' +
                demoActionHtml +
                ghActionHtml +
              '</div>' +
            '</div>' +

            '<div class="ch5-chart-frame" id="ch5-chart-frame">' +
              '<div class="ch5-chart-topbar">' +
                '<span>USER JOURNEY EMOTION INDEX · 悬停或点击节点切换证据</span>' +
                '<span class="ch5-chart-legend">' +
                  '<span class="ch5-legend-item"><span class="ch5-legend-line"></span>分层等权体验曲线</span>' +
                '</span>' +
              '</div>' +

              '<div class="ch5-canvas-wrap">' +
                '<svg class="ch5-svg" viewBox="0 0 900 248" preserveAspectRatio="none" aria-label="用户旅程五阶段体验曲线">' +
                  '<defs>' +
                    '<linearGradient id="ch5-spline-grad" x1="0%" y1="0%" x2="100%" y2="0%">' +
                      '<stop offset="0%" stop-color="#60A5FA"/>' +
                      '<stop offset="100%" stop-color="#FFFFFF"/>' +
                    '</linearGradient>' +
                    '<linearGradient id="ch5-area-grad" x1="0%" y1="0%" x2="0%" y2="100%">' +
                      '<stop offset="0%" stop-color="#60A5FA" stop-opacity="0.16"/>' +
                      '<stop offset="100%" stop-color="#60A5FA" stop-opacity="0.00"/>' +
                    '</linearGradient>' +
                    '<clipPath id="ch5-area-clip">' +
                      '<rect id="ch5-area-clip-rect" x="0" y="0" width="900" height="248"></rect>' +
                    '</clipPath>' +
                  '</defs>' +
                  colBandsSvg +
                  '<line class="ch5-grid-line" x1="0" y1="36" x2="900" y2="36"></line>' +
                  '<line class="ch5-grid-line" x1="0" y1="120" x2="900" y2="120"></line>' +
                  '<line class="ch5-grid-line" x1="0" y1="204" x2="900" y2="204"></line>' +
                  '<text class="ch5-axis-label" x="14" y="32">100</text>' +
                  '<text class="ch5-axis-label" x="14" y="116">50</text>' +
                  '<text class="ch5-axis-label" x="14" y="200">0</text>' +
                  '<line class="ch5-active-guide" id="ch5-active-guide" x1="450" y1="0" x2="450" y2="248"></line>' +
                  '<path d="' + areaD + '" fill="url(#ch5-area-grad)" clip-path="url(#ch5-area-clip)"></path>' +
                  '<path class="ch5-spline-path" id="ch5-spline-path" d="' + splineD + '"></path>' +
                '</svg>' +

                '<div class="ch5-nodes-overlay">' +
                  '<span class="ch5-comet-dot" id="ch5-comet" aria-hidden="true"></span>' +
                  nodesHtml +
                '</div>' +

                '<div class="ch5-insight-card" id="ch5-insight-card" aria-live="polite">' +
                  '<div class="ch5-card-meta">' +
                    '<span class="ch5-card-stage" id="ch5-card-stage"></span>' +
                    '<span class="ch5-card-score">' +
                      '<span class="ch5-score-bar"><span class="ch5-score-fill" id="ch5-card-score-fill"></span></span>' +
                      '<span id="ch5-card-score"></span>' +
                    '</span>' +
                  '</div>' +
                  '<h3 class="ch5-card-title" id="ch5-card-title"></h3>' +
                  '<p class="ch5-card-evidence" id="ch5-card-evidence"></p>' +
                  '<span class="ch5-card-tag" id="ch5-card-tag"></span>' +
                '</div>' +
              '</div>' +

              '<div class="ch5-stage-tabs" role="tablist" aria-label="旅程阶段节点">' + tabsHtml + '</div>' +
            '</div>' +

            '<div class="ch5-pillars-wrap">' +
              '<div class="ch5-pillars">' + pillarsHtml + '</div>' +
              '<div class="ch5-drawer-col">' +
                '<button type="button" class="btn-text-link ch5-drawer-btn" data-drawer-id="journey-insight">' +
                  esc(c5Data.drawerCta || '查看项目说明') + ' <span class="ui-arrow">→</span>' +
                '</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    ch5SplinePath = sec.querySelector('#ch5-spline-path');
    ch5AreaClipRect = sec.querySelector('#ch5-area-clip-rect');
    ch5GuideLine = sec.querySelector('#ch5-active-guide');
    ch5Comet = sec.querySelector('#ch5-comet');
    ch5NodeGroups = Array.prototype.slice.call(sec.querySelectorAll('.ch5-node-btn'));
    ch5ColBands = Array.prototype.slice.call(sec.querySelectorAll('.ch5-col-band'));
    ch5StageTabs = Array.prototype.slice.call(sec.querySelectorAll('.ch5-stage-tab'));
    ch5Card = sec.querySelector('#ch5-insight-card');
    ch5CardStage = sec.querySelector('#ch5-card-stage');
    ch5CardScore = sec.querySelector('#ch5-card-score');
    ch5CardScoreFill = sec.querySelector('#ch5-card-score-fill');
    ch5CardTitle = sec.querySelector('#ch5-card-title');
    ch5CardEvidence = sec.querySelector('#ch5-card-evidence');
    ch5CardTag = sec.querySelector('#ch5-card-tag');

    if (ch5SplinePath && typeof ch5SplinePath.getTotalLength === 'function') {
      ch5SplineLen = ch5SplinePath.getTotalLength() || 960;
      ch5SplinePath.style.strokeDasharray = ch5SplineLen.toFixed(1);
      ch5SplinePath.style.strokeDashoffset = ch5SplineLen.toFixed(1);
    }

    var chartFrame = sec.querySelector('#ch5-chart-frame');
    if (chartFrame) {
      chartFrame.addEventListener('pointerenter', function () {
        ch5IsHovered = true;
      });
      chartFrame.addEventListener('pointerleave', function () {
        ch5IsHovered = false;
      });
    }

    function bindNodeInteract(el) {
      var idx = parseInt(el.getAttribute('data-node-idx'), 10);
      if (isNaN(idx)) return;
      el.addEventListener('pointerenter', function () {
        ch5ManualUntil = performance.now() + 5000;
        setActiveNode(idx);
      });
      el.addEventListener('click', function () {
        ch5ManualUntil = performance.now() + 9000;
        setActiveNode(idx);
      });
      el.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          ch5ManualUntil = performance.now() + 9000;
          setActiveNode(idx);
        }
      });
    }

    ch5NodeGroups.forEach(bindNodeInteract);
    ch5ColBands.forEach(bindNodeInteract);
    ch5StageTabs.forEach(bindNodeInteract);

    var placeholderBtn = sec.querySelector('#ch5-demo-placeholder');
    if (placeholderBtn) {
      placeholderBtn.addEventListener('click', function () {
        showToast('可在 data/profile.js 中配置 GitHub Demo 链接');
      });
    }

    var drawerBtn = sec.querySelector('[data-drawer-id="journey-insight"]');
    if (drawerBtn) {
      drawerBtn.addEventListener('click', function () {
        openDrawer('journey-insight', drawerBtn);
      });
    }

    setActiveNode(2);
  }

  function update(t, ambientTime, isDeterministic) {
    if (!ch5SplinePath || !ch5SplineLen) return;
    var clamp = (moduleCtx && moduleCtx.clamp) || fallbackClamp;
    var easeOutCubic = (moduleCtx && moduleCtx.easeOutCubic) || fallbackEaseOutCubic;

    var drawP = easeOutCubic(clamp((t - 3.92) / 0.46, 0, 1));
    var dashOffset = ch5SplineLen * (1 - drawP);
    ch5SplinePath.style.strokeDashoffset = dashOffset.toFixed(1);

    if (ch5AreaClipRect) {
      var clipW = 90 + drawP * 720;
      ch5AreaClipRect.setAttribute('width', clipW.toFixed(1));
    }

    if (ch5Card) {
      var cardOp = easeOutCubic(clamp((drawP - 0.28) / 0.36, 0, 1));
      ch5Card.style.opacity = cardOp.toFixed(3);
    }

    if (drawP > 0.02 && drawP < 0.98 && typeof ch5SplinePath.getPointAtLength === 'function') {
      var tip = ch5SplinePath.getPointAtLength(ch5SplineLen * drawP);
      if (ch5Comet && tip) {
        ch5Comet.style.opacity = '1';
        ch5Comet.style.left = ((tip.x / 900) * 100).toFixed(2) + '%';
        ch5Comet.style.top = ((tip.y / 248) * 100).toFixed(2) + '%';
      }
      var leadIdx = clamp(Math.floor(drawP * ch5NodesData.length), 0, ch5NodesData.length - 1);
      if (isDeterministic && leadIdx !== ch5ActiveNode) {
        setActiveNode(leadIdx);
      }
      return;
    }

    if (ch5Comet) {
      ch5Comet.style.opacity = '0';
    }

    if (drawP >= 0.98) {
      if (isDeterministic) {
        var isDefaultAmb = Math.abs((ambientTime || 0) - t * 2.2) < 0.02;
        var detIdx = (isDefaultAmb || (ambientTime || 0) <= 0.05)
          ? 2
          : (2 + Math.floor(ambientTime / 1.15)) % ch5NodesData.length;
        if (detIdx !== ch5ActiveNode) setActiveNode(detIdx);
      } else if (!ch5IsHovered && performance.now() > ch5ManualUntil && t >= 3.7 && t <= 4.8) {
        var tick = Math.floor((ambientTime || 0) / 3.4);
        if (tick !== ch5LastAutoTick) {
          ch5LastAutoTick = tick;
          setActiveNode((2 + tick) % ch5NodesData.length);
        }
      }
    }
  }

  global.Chapter5Module = {
    mount: mount,
    update: update,
    setActiveNode: setActiveNode
  };
})(typeof window !== 'undefined' ? window : globalThis);
