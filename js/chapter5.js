/**
 * ============================================================================
 * Chapter 05 Module — 项目 II · 用户旅程可视化与 3D 硬件反馈交互工作台 (#ch-4)
 * File: js/chapter5.js
 * Theme: Warm Smoked Obsidian-Espresso × Champagne-Copper (NovaBrew S1)
 * Exposes:
 *   window.Chapter5Module = {
 *     mount(sectionEl, data, ctx),
 *     update(t, ambientTime, isDeterministic, state),
 *     setActiveNode(idx),
 *     setScoreMode(modeId),
 *     setViewMode(modeId),     // 'replay' (default) | 'explode'
 *     togglePlayback(forceOn), // Play/Pause animated journey cycle
 *     setExploded(flag)        // Backward-compat alias for setViewMode
 *   }
 * ============================================================================
 */
(function (global) {
  'use strict';

  /* --------------------------------------------------------------------------
   * Fallback Math & String Helpers
   * ------------------------------------------------------------------------ */
  function fallbackClamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function fallbackLerp(a, b, t) {
    return a + (b - a) * t;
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
        cp1x.toFixed(1) + ' ' + cp1y.toFixed(1) + ', ' +
        cp2x.toFixed(1) + ' ' + cp2y.toFixed(1) + ', ' +
        p2.x.toFixed(1) + ' ' + p2.y.toFixed(1);
    }
    return d;
  }

  /* --------------------------------------------------------------------------
   * SVG Chart & 3D Axonometric CAD Constants
   * ------------------------------------------------------------------------ */
  var SVG_W = 640;
  var SVG_H = 240;
  var Y_TOP = 34;
  var Y_MID = 118;
  var Y_BOTTOM = 202;

  var ISO_ORIGIN_X = 136;
  var ISO_ORIGIN_Y = 172;
  var ISO_SCALE = 33.2;
  var ISO_AZ = (34 * Math.PI) / 180;
  var ISO_EL = (23 * Math.PI) / 180;
  var COS_A = Math.cos(ISO_AZ);
  var SIN_A = Math.sin(ISO_AZ);
  var COS_E = Math.cos(ISO_EL);
  var SIN_E = Math.sin(ISO_EL);

  function isoProject(x, y, z) {
    return {
      x: ISO_ORIGIN_X + ISO_SCALE * (x * COS_A - z * SIN_A),
      y: ISO_ORIGIN_Y + ISO_SCALE * (-y * COS_E + (x * SIN_A + z * COS_A) * SIN_E)
    };
  }

  function isoDelta(dx, dy, dz) {
    return {
      x: ISO_SCALE * (dx * COS_A - dz * SIN_A),
      y: ISO_SCALE * (-dy * COS_E + (dx * SIN_A + dz * COS_A) * SIN_E)
    };
  }

  function fmtPts(pts) {
    var out = [];
    for (var i = 0; i < pts.length; i++) {
      out.push(pts[i].x.toFixed(1) + ',' + pts[i].y.toFixed(1));
    }
    return out.join(' ');
  }

  function isoPolygon(pts3d, cls) {
    return '<polygon class="' + cls + '" points="' + fmtPts(pts3d.map(function (p) {
      return isoProject(p[0], p[1], p[2]);
    })) + '"></polygon>';
  }

  function isoPolyline(pts3d, cls) {
    return '<polyline class="' + cls + '" points="' + fmtPts(pts3d.map(function (p) {
      return isoProject(p[0], p[1], p[2]);
    })) + '"></polyline>';
  }

  function isoBox(cx, cy, cz, w, h, d, opts) {
    var o = opts || {};
    var x0 = cx - w / 2, x1 = cx + w / 2;
    var y0 = cy - h / 2, y1 = cy + h / 2;
    var z0 = cz - d / 2, z1 = cz + d / 2;
    return (
      isoPolygon([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], o.frontClass || 'hw-face-front') +
      isoPolygon([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], o.rightClass || 'hw-face-right') +
      isoPolygon([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], o.topClass || 'hw-face-top')
    );
  }

  function isoRingPts(cx, y, cz, rx, rz, segs) {
    var n = segs || 28;
    var pts = [];
    for (var i = 0; i < n; i++) {
      var th = (i / n) * Math.PI * 2;
      pts.push(isoProject(cx + Math.cos(th) * rx, y, cz + Math.sin(th) * rz));
    }
    return pts;
  }

  function isoCylinder(cx, y0, y1, cz, rBot, rTop, segs, opts) {
    var o = opts || {};
    var n = segs || 28;
    var bot = isoRingPts(cx, y0, cz, rBot, rBot, n);
    var top = isoRingPts(cx, y1, cz, rTop, rTop, n);

    var iMin = 0, iMax = 0;
    for (var i = 1; i < n; i++) {
      if (bot[i].x + top[i].x < bot[iMin].x + top[iMin].x) iMin = i;
      if (bot[i].x + top[i].x > bot[iMax].x + top[iMax].x) iMax = i;
    }

    var arcFwd = [], idx = iMax;
    while (true) {
      arcFwd.push(bot[idx]);
      if (idx === iMin) break;
      idx = (idx + 1) % n;
    }

    var arcBwd = [];
    idx = iMax;
    while (true) {
      arcBwd.push(bot[idx]);
      if (idx === iMin) break;
      idx = (idx - 1 + n) % n;
    }

    var midF = arcFwd[Math.floor(arcFwd.length / 2)];
    var midB = arcBwd[Math.floor(arcBwd.length / 2)];
    var usePlus = midF.y >= midB.y;
    var frontArc = usePlus ? arcFwd : arcBwd;

    var topBack = [];
    idx = iMin;
    while (true) {
      topBack.push(top[idx]);
      if (idx === iMax) break;
      idx = usePlus ? (idx - 1 + n) % n : (idx + 1) % n;
    }

    return (
      '<polygon class="' + (o.sideClass || 'hw-face-front') + '" points="' + fmtPts(frontArc.concat(topBack)) + '"></polygon>' +
      '<polygon class="' + (o.topClass || 'hw-face-top') + '" points="' + fmtPts(top) + '"></polygon>'
    );
  }

  /* --------------------------------------------------------------------------
   * NovaBrew S1 Sub-Assembly Blueprint Metadata (Warm Palette)
   * Aligned 1:1 with SamuiYoru33/journey-insight-demo (brewer.js)
   * ------------------------------------------------------------------------ */
  var HW_PARTS_SPEC = {
    panel: {
      nodeIdx: 0,
      tone: 'champagne',
      oled: '140 ml',
      oledColor: '#E2C9A6',
      explode: { dx: -0.14, dy: 0.05, dz: 0.78 },
      pop: { dx: -0.03, dy: 0.02, dz: 0.14 },
      phase: 0.0,
      anchor: [0.80, 2.54, 1.25],
      axisFrom: [0, 2.54, 1.18],
      axisTo: [0, 2.54, 1.22]
    },
    tank: {
      nodeIdx: 1,
      tone: 'champagne',
      oled: '92°C',
      oledColor: '#E8C698',
      explode: { dx: -0.04, dy: 0.52, dz: -0.06 },
      pop: { dx: 0, dy: 0.11, dz: 0 },
      phase: 1.2,
      anchor: [0.30, 3.30, -0.44],
      axisFrom: [-0.24, 3.02, -0.44],
      axisTo: [-0.24, 3.04, -0.44]
    },
    voice: {
      nodeIdx: 2,
      tone: 'copper',
      oled: 'STOP !',
      oledColor: '#E58352',
      explode: { dx: 0, dy: 0, dz: 0 },
      pop: { dx: 0, dy: 0.03, dz: 0 },
      phase: 2.4,
      anchor: [0.22, 1.72, 0.80],
      axisFrom: null,
      axisTo: null
    },
    probe: {
      nodeIdx: 3,
      tone: 'gold',
      oled: '68 g',
      oledColor: '#DFB57C',
      explode: { dx: 0.42, dy: 0.14, dz: 0.22 },
      pop: { dx: 0.09, dy: 0.05, dz: 0.04 },
      phase: 3.6,
      anchor: [0.54, 0.88, 0.80],
      axisFrom: [0, 0.44, 0.80],
      axisTo: [0, 0.46, 0.80]
    },
    drawer: {
      nodeIdx: 4,
      tone: 'sage',
      oled: 'CLEAN ✓',
      oledColor: '#86B89A',
      explode: { dx: 0, dy: -0.11, dz: 0.62 },
      pop: { dx: 0, dy: -0.02, dz: 0.13 },
      phase: 4.8,
      anchor: [0.90, 0.32, 0.92],
      axisFrom: [0, 0.30, 0.78],
      axisTo: [0, 0.30, 0.82]
    }
  };

  function getNodeTone(node, idx) {
    if (!node) return 'champagne';
    if (node.severity === 'P0') return 'copper';
    if (node.severity === 'P1') return 'gold';
    if (idx === 4) return 'sage';
    return 'champagne';
  }

  function getToneHex(tone) {
    if (tone === 'copper') return '#E58352';
    if (tone === 'gold') return '#DFB57C';
    if (tone === 'sage') return '#86B89A';
    return '#E2C9A6';
  }

  /* --------------------------------------------------------------------------
   * Build NovaBrew S1 Isometric SVG + Animated Journey Replay Layers
   * ------------------------------------------------------------------------ */
  function buildHardwareSvgMarkup(nodes, esc) {
    function nodeForPart(partId, fallbackIdx) {
      for (var i = 0; i < nodes.length; i++) {
        if (nodes[i].partId === partId) return { node: nodes[i], idx: i };
      }
      var idx = fallbackClamp(fallbackIdx, 0, Math.max(0, nodes.length - 1));
      return { node: nodes[idx] || {}, idx: idx };
    }

    // 0. Isometric Floor Datum + Warm Espresso Counter Horizon (Replay Mode)
    var floorOuter = fmtPts(isoRingPts(0, 0.01, 0.16, 1.56, 1.66, 36));
    var floorInner = fmtPts(isoRingPts(0, 0.01, 0.16, 1.12, 1.20, 32));
    var crossX1 = isoProject(-1.72, 0.01, 0.16);
    var crossX2 = isoProject(1.72, 0.01, 0.16);
    var crossZ1 = isoProject(0, 0.01, -1.62);
    var crossZ2 = isoProject(0, 0.01, 1.94);

    var datumSvg =
      '<g class="ch5-hw-floor" aria-hidden="true">' +
        '<g id="ch5-replay-counter">' +
          '<rect class="ch5-counter-fill" x="14" y="188" width="362" height="20" rx="2"></rect>' +
          '<line class="ch5-counter-line" x1="14" y1="188" x2="376" y2="188"></line>' +
        '</g>' +
        '<polygon class="ch5-hw-datum" points="' + floorOuter + '"></polygon>' +
        '<polygon class="ch5-hw-datum ch5-hw-datum--dash" points="' + floorInner + '"></polygon>' +
        '<line class="ch5-hw-datum ch5-hw-datum--dash" x1="' + crossX1.x.toFixed(1) + '" y1="' + crossX1.y.toFixed(1) + '" x2="' + crossX2.x.toFixed(1) + '" y2="' + crossX2.y.toFixed(1) + '"></line>' +
        '<line class="ch5-hw-datum ch5-hw-datum--dash" x1="' + crossZ1.x.toFixed(1) + '" y1="' + crossZ1.y.toFixed(1) + '" x2="' + crossZ2.x.toFixed(1) + '" y2="' + crossZ2.y.toFixed(1) + '"></line>' +
      '</g>';

    var axesSvg =
      '<g id="ch5-hw-axes" aria-hidden="true">' +
        '<line class="ch5-hw-axis" data-axis="tank" x1="0" y1="0" x2="0" y2="0"></line>' +
        '<line class="ch5-hw-axis" data-axis="panel" x1="0" y1="0" x2="0" y2="0"></line>' +
        '<line class="ch5-hw-axis" data-axis="probe" x1="0" y1="0" x2="0" y2="0"></line>' +
        '<line class="ch5-hw-axis" data-axis="drawer" x1="0" y1="0" x2="0" y2="0"></line>' +
      '</g>';

    // 1. VOICE & BREW SPOUT + MAIN BREWER CHASSIS (idx=2)
    var voiceInfo = nodeForPart('voice', 2);
    var ventsSvg = '';
    for (var v = -2; v <= 2; v++) {
      var vz = -0.56 + v * 0.16;
      ventsSvg += isoPolyline([[1.01, 1.05, vz], [1.01, 1.78, vz]], 'hw-detail');
    }
    var speakerDotsSvg = '';
    for (var sx = -1; sx <= 1; sx++) {
      for (var sz = -2; sz <= 2; sz++) {
        var dp = isoProject(0.60 + sx * 0.085, 3.03, -0.22 + sz * 0.095);
        speakerDotsSvg += '<circle class="hw-dot" cx="' + dp.x.toFixed(1) + '" cy="' + dp.y.toFixed(1) + '" r="1.15"></circle>';
      }
    }
    var spoutTip = isoProject(0, 1.56, 0.80);
    var spoutDropEnd = isoProject(0, 1.08, 0.80);
    var spkCenter = isoProject(0.60, 3.03, -0.22);
    var p0Ring = fmtPts(isoRingPts(0, 1.60, 0.80, 0.34, 0.34, 24));
    var voiceWaveRing = fmtPts(isoRingPts(0.60, 3.06, -0.22, 0.30, 0.30, 22));

    var voiceSvg =
      '<g class="ch5-hw-part" data-part="voice" data-tone="copper" data-node-idx="' + voiceInfo.idx + '" role="button" tabindex="0" aria-label="' + esc((voiceInfo.node.partLabel || '语音与出液口') + ' · ' + (voiceInfo.node.stage || '痛点')) + '">' +
        '<g class="hw-chassis-sub">' +
          isoBox(0, 0.10, 0.14, 2.02, 0.18, 2.58) +
          isoBox(0, 1.48, -0.56, 1.98, 2.64, 1.18) +
          isoPolygon([[-0.84, 0.24, 0.04], [0.84, 0.24, 0.04], [0.84, 2.06, 0.04], [-0.84, 2.06, 0.04]], 'hw-face-right') +
          ventsSvg +
        '</g>' +
        isoCylinder(0, 1.56, 1.76, 0.80, 0.10, 0.11, 16) +
        isoCylinder(0, 1.74, 1.84, 0.80, 0.34, 0.34, 22, { sideClass: 'hw-bronze', topClass: 'hw-bronze' }) +
        isoCylinder(0, 1.84, 2.06, 0.80, 0.33, 0.33, 22) +
        isoBox(0, 2.54, 0.02, 2.04, 0.96, 2.30) +
        speakerDotsSvg +
        '<g class="hw-p0-cad-alert">' +
          '<polygon points="' + p0Ring + '" fill="rgba(229,131,82,0.16)" stroke="#E58352" stroke-width="1.15"></polygon>' +
          '<polygon points="' + voiceWaveRing + '" fill="rgba(229,131,82,0.12)" stroke="#E58352" stroke-width="0.95" stroke-dasharray="2 2"></polygon>' +
          '<line x1="' + spoutTip.x.toFixed(1) + '" y1="' + spoutTip.y.toFixed(1) + '" x2="' + spoutDropEnd.x.toFixed(1) + '" y2="' + spoutDropEnd.y.toFixed(1) + '" stroke="#E58352" stroke-width="1.5" stroke-dasharray="2.5 2"></line>' +
        '</g>' +
      '</g>';

    // 2. TOP WATER TANK & HINGED LID (idx=1)
    var tankInfo = nodeForPart('tank', 1);
    var tankTicksSvg = '';
    for (var tt = 0; tt < 3; tt++) {
      var ty = 3.12 + tt * 0.11;
      tankTicksSvg += isoPolyline([[0.04, ty, 0.08], [0.22, ty, 0.08]], 'hw-detail');
    }
    var tankSvg =
      '<g class="ch5-hw-part" data-part="tank" data-tone="champagne" data-node-idx="' + tankInfo.idx + '" role="button" tabindex="0" aria-label="' + esc((tankInfo.node.partLabel || '顶部水箱') + ' · ' + (tankInfo.node.stage || '使用')) + '">' +
        isoPolygon([[-0.76, 3.22, 0.04], [0.28, 3.22, 0.04], [0.28, 3.22, -0.92], [-0.76, 3.22, -0.92]], 'hw-glass') +
        isoBox(-0.24, 3.25, -0.44, 1.12, 0.44, 1.02, {
          frontClass: 'hw-glass',
          rightClass: 'hw-glass',
          topClass: 'hw-glass'
        }) +
        tankTicksSvg +
        isoBox(-0.24, 3.52, -0.44, 1.16, 0.08, 1.06) +
        isoCylinder(-0.24, 3.56, 3.66, -0.44, 0.11, 0.11, 16, { sideClass: 'hw-bronze', topClass: 'hw-bronze' }) +
      '</g>';

    // 3. SLIDING DRIP TRAY, GRATE & BRONZE HANDLE (idx=4)
    var drawerInfo = nodeForPart('drawer', 4);
    var grateBarsSvg = '';
    for (var gb = -3; gb <= 3; gb++) {
      var gx = gb * 0.22;
      grateBarsSvg += isoPolyline([[gx, 0.40, 0.24], [gx, 0.40, 1.36]], 'hw-detail');
    }
    var drawerSvg =
      '<g class="ch5-hw-part" data-part="drawer" data-tone="sage" data-node-idx="' + drawerInfo.idx + '" role="button" tabindex="0" aria-label="' + esc((drawerInfo.node.partLabel || '滑动杯托与格栅') + ' · ' + (drawerInfo.node.stage || '迭代')) + '">' +
        isoBox(0, 0.30, 0.80, 1.84, 0.18, 1.30) +
        isoPolygon([[-0.82, 0.40, 1.38], [0.82, 0.40, 1.38], [0.82, 0.40, 0.22], [-0.82, 0.40, 0.22]], 'hw-face-top') +
        grateBarsSvg +
        isoBox(0, 0.30, 1.54, 1.06, 0.10, 0.11, {
          frontClass: 'hw-bronze',
          rightClass: 'hw-bronze',
          topClass: 'hw-bronze'
        }) +
      '</g>';

    // 4. LOAD-CELL WEIGHING PROBE & GRADUATED MUG (idx=3)
    var probeInfo = nodeForPart('probe', 3);
    var mugTicksSvg = '';
    for (var mt = 0; mt < 4; mt++) {
      var my = 0.66 + mt * 0.13;
      mugTicksSvg += isoPolyline([[-0.08, my, 1.18], [0.08, my, 1.18]], 'hw-detail');
    }
    var hTop = isoProject(0.39, 1.12, 0.80);
    var hMid1 = isoProject(0.66, 1.08, 0.80);
    var hMid2 = isoProject(0.66, 0.68, 0.80);
    var hBot = isoProject(0.36, 0.68, 0.80);
    var coffeeTop = fmtPts(isoRingPts(0, 1.08, 0.80, 0.35, 0.35, 24));
    var scaleInner = fmtPts(isoRingPts(0, 0.49, 0.80, 0.44, 0.44, 24));

    var probeSvg =
      '<g class="ch5-hw-part" data-part="probe" data-tone="gold" data-node-idx="' + probeInfo.idx + '" role="button" tabindex="0" aria-label="' + esc((probeInfo.node.partLabel || '称重与量杯') + ' · ' + (probeInfo.node.stage || '洞察')) + '">' +
        isoCylinder(0, 0.42, 0.49, 0.80, 0.53, 0.53, 26, { sideClass: 'hw-glass', topClass: 'hw-face-top' }) +
        '<polygon class="hw-detail" points="' + scaleInner + '"></polygon>' +
        '<path class="hw-detail" stroke-width="2.2" d="M ' + hTop.x.toFixed(1) + ' ' + hTop.y.toFixed(1) + ' C ' + hMid1.x.toFixed(1) + ' ' + hMid1.y.toFixed(1) + ', ' + hMid2.x.toFixed(1) + ' ' + hMid2.y.toFixed(1) + ', ' + hBot.x.toFixed(1) + ' ' + hBot.y.toFixed(1) + '"></path>' +
        isoCylinder(0, 0.50, 1.28, 0.80, 0.35, 0.41, 26, { sideClass: 'hw-glass', topClass: 'hw-face-top' }) +
        '<polygon points="' + coffeeTop + '" fill="rgba(229,131,82,0.34)" stroke="rgba(229,158,108,0.75)" stroke-width="0.8"></polygon>' +
        mugTicksSvg +
      '</g>';

    // 5. FRONT OLED CONTROL PANEL & BRONZE ROTARY DIAL (idx=0)
    var panelInfo = nodeForPart('panel', 0);
    var oledBL = isoProject(-0.72, 2.34, 1.31);
    var oledBR = isoProject(0.06, 2.34, 1.31);
    var oledTR = isoProject(0.06, 2.74, 1.31);
    var oledTL = isoProject(-0.72, 2.74, 1.31);
    var oledCenter = isoProject(-0.33, 2.57, 1.32);
    var oledBar1 = isoProject(-0.62, 2.41, 1.32);
    var oledBar2 = isoProject(-0.04, 2.41, 1.32);
    var oledMatrix = 'translate(' + oledCenter.x.toFixed(1) + ' ' + oledCenter.y.toFixed(1) + ') matrix(' +
      COS_A.toFixed(3) + ' ' + (SIN_A * SIN_E).toFixed(3) + ' 0 ' + COS_E.toFixed(3) + ' 0 0)';

    var dialCenter = isoProject(0.48, 2.54, 1.41);
    var dialBack = fmtPts(isoRingPts(0.48, 2.54, 1.31, 0.19, 0.02, 20));
    var dialFrontPts = [];
    for (var di = 0; di < 22; di++) {
      var dth = (di / 22) * Math.PI * 2;
      dialFrontPts.push(isoProject(0.48 + Math.cos(dth) * 0.20, 2.54 + Math.sin(dth) * 0.20, 1.41));
    }
    var dialTick1 = isoProject(0.48, 2.63, 1.42);
    var dialTick2 = isoProject(0.48, 2.72, 1.42);

    var panelSvg =
      '<g class="ch5-hw-part" data-part="panel" data-tone="champagne" data-node-idx="' + panelInfo.idx + '" role="button" tabindex="0" aria-label="' + esc((panelInfo.node.partLabel || '前置面板') + ' · ' + (panelInfo.node.stage || '触达')) + '">' +
        isoBox(0, 2.54, 1.24, 1.76, 0.66, 0.12) +
        '<polygon class="hw-oled-screen" points="' + fmtPts([oledBL, oledBR, oledTR, oledTL]) + '"></polygon>' +
        '<line id="ch5-oled-accent-bar" x1="' + oledBar1.x.toFixed(1) + '" y1="' + oledBar1.y.toFixed(1) + '" x2="' + oledBar2.x.toFixed(1) + '" y2="' + oledBar2.y.toFixed(1) + '" stroke="#E58352" stroke-width="1.15"></line>' +
        '<text id="ch5-oled-text" class="hw-oled-text" transform="' + oledMatrix + '" text-anchor="middle" dominant-baseline="middle">STOP !</text>' +
        '<polygon class="hw-bronze" points="' + dialBack + '"></polygon>' +
        '<polygon class="hw-bronze" points="' + fmtPts(dialFrontPts) + '"></polygon>' +
        '<line x1="' + dialTick1.x.toFixed(1) + '" y1="' + dialTick1.y.toFixed(1) + '" x2="' + dialTick2.x.toFixed(1) + '" y2="' + dialTick2.y.toFixed(1) + '" stroke="#F7F3EC" stroke-width="1.2" stroke-linecap="round"></line>' +
      '</g>';

    // 6. Living Animated Scenario Overlay Layer (情境回放 Mode)
    var mugTopCenter = isoProject(0, 1.12, 0.80);
    var mugBaseCenter = isoProject(0, 0.49, 0.80);
    var tankFrontCenter = isoProject(-0.24, 3.24, 0.08);
    var trayCenter = isoProject(0, 0.40, 0.90);

    // Stage 01: Boot scan line + dial touch pulse
    var scanLine =
      '<line id="ch5-anim-scan" x1="' + oledBL.x.toFixed(1) + '" y1="' + oledBL.y.toFixed(1) + '" x2="' + oledTL.x.toFixed(1) + '" y2="' + oledTL.y.toFixed(1) + '" stroke="#E2C9A6" stroke-width="1.4" stroke-opacity="0.85"></line>' +
      '<ellipse id="ch5-anim-dial-r1" cx="' + dialCenter.x.toFixed(1) + '" cy="' + dialCenter.y.toFixed(1) + '" rx="9" ry="9" fill="none" stroke="#E2C9A6" stroke-width="1.1"></ellipse>' +
      '<ellipse id="ch5-anim-dial-r2" cx="' + dialCenter.x.toFixed(1) + '" cy="' + dialCenter.y.toFixed(1) + '" rx="14" ry="14" fill="none" stroke="#E2C9A6" stroke-width="0.85"></ellipse>';

    // Stage 02: Water level shimmer in tank + rising warm steam curls
    var wPlane = fmtPts([
      isoProject(-0.74, 3.21, 0.04),
      isoProject(0.28, 3.21, 0.04),
      isoProject(0.28, 3.21, -0.92),
      isoProject(-0.74, 3.21, -0.92)
    ]);
    var minTick1 = isoProject(0.02, 3.12, 0.09);
    var minTick2 = isoProject(0.28, 3.12, 0.09);
    var sceneUseSvg =
      '<g class="ch5-replay-scene" data-scene-idx="1">' +
        '<polygon id="ch5-anim-water" points="' + wPlane + '" fill="rgba(226,201,166,0.22)" stroke="#E2C9A6" stroke-width="0.9"></polygon>' +
        '<line x1="' + minTick1.x.toFixed(1) + '" y1="' + minTick1.y.toFixed(1) + '" x2="' + minTick2.x.toFixed(1) + '" y2="' + minTick2.y.toFixed(1) + '" stroke="#E58352" stroke-width="1.45"></line>' +
        '<line x1="' + (minTick2.x + 1).toFixed(1) + '" y1="' + minTick2.y.toFixed(1) + '" x2="' + (tankFrontCenter.x + 42).toFixed(1) + '" y2="' + (tankFrontCenter.y - 14).toFixed(1) + '" stroke="rgba(226,201,166,0.45)" stroke-width="0.85" stroke-dasharray="2 2"></line>' +
        '<text class="ch5-replay-subtag" x="' + (tankFrontCenter.x + 45).toFixed(1) + '" y="' + (tankFrontCenter.y - 12).toFixed(1) + '">MIN ↓</text>' +
        '<path id="ch5-anim-steam-a" d="" fill="none" stroke="rgba(226,201,166,0.58)" stroke-width="1.2" stroke-linecap="round"></path>' +
        '<path id="ch5-anim-steam-b" d="" fill="none" stroke="rgba(226,201,166,0.42)" stroke-width="1.0" stroke-linecap="round"></path>' +
      '</g>';

    // Stage 03 (Default Hero Frame): Voice acoustic waveform + pouring espresso stream + overflow ripples!
    var waveOriginX = spkCenter.x + 12;
    var waveOriginY = spkCenter.y - 14;
    var voiceBarsSvg = '';
    for (var wb = 0; wb < 5; wb++) {
      voiceBarsSvg +=
        '<rect class="ch5-voice-bar" data-bar="' + wb + '" x="' + (waveOriginX + wb * 4.4).toFixed(1) + '" y="' + (waveOriginY - 4).toFixed(1) + '" width="2.4" height="8" rx="1.2" fill="#E58352"></rect>';
    }
    var scenePainSvg =
      '<g class="ch5-replay-scene is-active" data-scene-idx="2">' +
        // Voice waveform + speech cue beside speaker grille
        '<g id="ch5-anim-voice">' +
          '<line x1="' + spkCenter.x.toFixed(1) + '" y1="' + spkCenter.y.toFixed(1) + '" x2="' + (waveOriginX - 2).toFixed(1) + '" y2="' + (waveOriginY + 4).toFixed(1) + '" stroke="rgba(229,131,82,0.45)" stroke-width="0.9" stroke-dasharray="2 2"></line>' +
          voiceBarsSvg +
          '<text class="ch5-replay-tag" x="' + (waveOriginX + 26).toFixed(1) + '" y="' + (waveOriginY + 2).toFixed(1) + '">"Stop..."</text>' +
        '</g>' +
        // Continuous animated espresso pour stream
        '<line x1="' + spoutTip.x.toFixed(1) + '" y1="' + spoutTip.y.toFixed(1) + '" x2="' + spoutDropEnd.x.toFixed(1) + '" y2="' + spoutDropEnd.y.toFixed(1) + '" stroke="rgba(229,131,82,0.38)" stroke-width="4.2" stroke-linecap="round"></line>' +
        '<line x1="' + spoutTip.x.toFixed(1) + '" y1="' + spoutTip.y.toFixed(1) + '" x2="' + spoutDropEnd.x.toFixed(1) + '" y2="' + spoutDropEnd.y.toFixed(1) + '" stroke="#E58352" stroke-width="2.1" stroke-linecap="round"></line>' +
        '<line id="ch5-anim-pour" x1="' + spoutTip.x.toFixed(1) + '" y1="' + spoutTip.y.toFixed(1) + '" x2="' + spoutDropEnd.x.toFixed(1) + '" y2="' + spoutDropEnd.y.toFixed(1) + '" stroke="#F9DCC6" stroke-width="1.25" stroke-dasharray="3 5" stroke-linecap="round"></line>' +
        // Expanding concentric overflow ripple rings on coffee meniscus
        '<ellipse id="ch5-anim-rip-1" cx="' + mugTopCenter.x.toFixed(1) + '" cy="' + (mugTopCenter.y - 1).toFixed(1) + '" rx="6" ry="2.8" fill="none" stroke="#E58352" stroke-width="1.15"></ellipse>' +
        '<ellipse id="ch5-anim-rip-2" cx="' + mugTopCenter.x.toFixed(1) + '" cy="' + (mugTopCenter.y - 1).toFixed(1) + '" rx="12" ry="5.5" fill="none" stroke="#F4A980" stroke-width="0.9"></ellipse>' +
        // Tiny rim splash droplets
        '<circle id="ch5-anim-drop-l" cx="' + (mugTopCenter.x - 10).toFixed(1) + '" cy="' + (mugTopCenter.y - 4).toFixed(1) + '" r="1.4" fill="#E58352"></circle>' +
        '<circle id="ch5-anim-drop-r" cx="' + (mugTopCenter.x + 11).toFixed(1) + '" cy="' + (mugTopCenter.y - 3).toFixed(1) + '" r="1.2" fill="#F4A980"></circle>' +
      '</g>';

    // Stage 04: Load-cell calibration reticle + 68g bar beneath cup
    var sceneInsightSvg =
      '<g class="ch5-replay-scene" data-scene-idx="3">' +
        '<ellipse id="ch5-anim-scale-r1" cx="' + mugBaseCenter.x.toFixed(1) + '" cy="' + mugBaseCenter.y.toFixed(1) + '" rx="22" ry="9.5" fill="none" stroke="#DFB57C" stroke-width="1.05" stroke-dasharray="4 3"></ellipse>' +
        '<ellipse id="ch5-anim-scale-r2" cx="' + mugBaseCenter.x.toFixed(1) + '" cy="' + mugBaseCenter.y.toFixed(1) + '" rx="27" ry="12" fill="none" stroke="rgba(223,181,124,0.48)" stroke-width="0.85"></ellipse>' +
        '<g transform="translate(' + (mugBaseCenter.x - 28).toFixed(1) + ' ' + (mugBaseCenter.y + 18).toFixed(1) + ')">' +
          '<rect x="-4" y="-3" width="64" height="20" rx="3" fill="#141014" stroke="rgba(223,181,124,0.34)" stroke-width="0.8"></rect>' +
          '<rect x="2" y="1" width="52" height="3.5" rx="1.75" fill="rgba(236,222,204,0.16)"></rect>' +
          '<rect id="ch5-anim-tare-bar" x="2" y="1" width="36" height="3.5" rx="1.75" fill="#DFB57C"></rect>' +
          '<text class="ch5-replay-tag" x="28" y="13.5" text-anchor="middle" style="fill:#DFB57C;">TARE? 68 g</text>' +
        '</g>' +
      '</g>';

    // Stage 05: Tray lift-out alignment + calm eucalyptus sage wisps
    var sceneIterateSvg =
      '<g class="ch5-replay-scene" data-scene-idx="4">' +
        '<path id="ch5-anim-sage-a" d="" fill="none" stroke="rgba(134,184,154,0.62)" stroke-width="1.2" stroke-linecap="round"></path>' +
        '<path id="ch5-anim-sage-b" d="" fill="none" stroke="rgba(134,184,154,0.44)" stroke-width="1.0" stroke-linecap="round"></path>' +
        '<ellipse id="ch5-anim-clean-ring" cx="' + trayCenter.x.toFixed(1) + '" cy="' + trayCenter.y.toFixed(1) + '" rx="20" ry="8" fill="none" stroke="#86B89A" stroke-width="1.15"></ellipse>' +
        '<g transform="translate(' + (trayCenter.x - 16).toFixed(1) + ' ' + (trayCenter.y + 18).toFixed(1) + ')">' +
          '<rect x="0" y="0" width="46" height="14" rx="2.5" fill="#141014" stroke="rgba(134,184,154,0.42)" stroke-width="0.8"></rect>' +
          '<text class="ch5-replay-tag" x="23" y="9.8" text-anchor="middle" style="fill:#86B89A;">✓ RINSE</text>' +
        '</g>' +
      '</g>';

    var replayLayerSvg =
      '<g class="ch5-replay-layer" id="ch5-replay-layer" aria-hidden="true">' +
        '<g class="ch5-replay-scene" data-scene-idx="0">' + scanLine + '</g>' +
        sceneUseSvg +
        scenePainSvg +
        sceneInsightSvg +
        sceneIterateSvg +
      '</g>';

    // 7. Architectural CAD Elbow Leader & Callout Plate (right side x=244..382)
    var calloutSvg =
      '<g class="ch5-hw-callout" id="ch5-hw-callout" aria-hidden="true">' +
        '<polyline class="ch5-leader-line" id="ch5-leader-line" points="140,120 228,120 244,120"></polyline>' +
        '<circle class="ch5-leader-ring" id="ch5-leader-ring" cx="140" cy="120" r="5"></circle>' +
        '<circle class="ch5-leader-dot" id="ch5-leader-dot" cx="140" cy="120" r="2.1"></circle>' +
        '<g id="ch5-callout-card" transform="translate(244, 95)">' +
          '<rect class="ch5-callout-box" x="0" y="0" width="138" height="50" rx="3"></rect>' +
          '<rect class="ch5-callout-bar" x="0" y="0" width="2.5" height="50" rx="1"></rect>' +
          '<text class="ch5-callout-sev" id="ch5-callout-sev" x="10" y="15"></text>' +
          '<text class="ch5-callout-part" id="ch5-callout-part" x="10" y="31"></text>' +
          '<text class="ch5-callout-meta" id="ch5-callout-meta" x="10" y="43"></text>' +
        '</g>' +
      '</g>';

    return datumSvg + axesSvg + voiceSvg + tankSvg + drawerSvg + probeSvg + panelSvg + replayLayerSvg + calloutSvg;
  }

  /* --------------------------------------------------------------------------
   * Module Runtime State
   * ------------------------------------------------------------------------ */
  var c5Data = null;
  var moduleCtx = null;
  var stageEl = null;
  var hwStageEl = null;
  var ch5NodesData = [];

  // Dual-scoring state ('all' | 'direct')
  var scoreMode = 'all';
  var currentScores = [];
  var ghostScores = [];
  var morphTween = null;
  var morphRafId = null;

  // View mode ('replay' default | 'explode') & live Playback state
  var viewMode = 'replay';
  var isPlaying = false;
  var playRafId = null;
  var playStartTime = 0;
  var playBaseStage = 2;
  var playLastTick = 0;

  // Curve DOM refs
  var ch5Points = [];
  var ch5SplinePath = null;
  var ch5AreaPath = null;
  var ch5GhostPath = null;
  var ch5SplineLen = 0;
  var ch5AreaClipRect = null;
  var ch5SplineClipRect = null;
  var ch5EdgeLeft = null;
  var ch5EdgeRight = null;
  var ch5GuideLine = null;
  var ch5Comet = null;
  var ch5NodeBtns = [];
  var ch5NodePulses = [];
  var ch5NodePills = [];
  var ch5NodePillScores = [];
  var ch5ColBands = [];
  var ch5ScrubBtns = [];
  var ch5ScrubScores = [];
  var ch5ModeBtns = [];

  // Hardware & Replay refs
  var explodeUserFactor = 0.0;
  var explodeScrollFactor = 1.0;
  var explodeTween = null;
  var explodeRafId = null;
  var ch5ViewBtns = [];
  var ch5PlayBtn = null;
  var ch5PlayIcon = null;
  var ch5PlayLabel = null;
  var ch5HwPartEls = {};
  var ch5HwAxisEls = {};
  var ch5CounterEl = null;
  var ch5ReplayLayerEl = null;
  var ch5ReplayScenes = [];
  var ch5OledTextEl = null;
  var ch5OledAccentBar = null;
  var ch5LeaderLine = null;
  var ch5LeaderRing = null;
  var ch5LeaderDot = null;
  var ch5CalloutCard = null;
  var ch5CalloutSev = null;
  var ch5CalloutPart = null;
  var ch5CalloutMeta = null;

  // Replay animation element refs
  var animRefs = {};

  // Docked Field Evidence Dossier refs
  var ch5CardStage = null;
  var ch5CardSev = null;
  var ch5CardScore = null;
  var ch5CardScoreFill = null;
  var ch5CardTitle = null;
  var ch5CardEvidence = null;
  var ch5QuoteBox = null;
  var ch5QuoteAuthor = null;
  var ch5QuoteZh = null;
  var ch5QuoteEn = null;
  var ch5CardTag = null;
  var ch5CardPartHint = null;

  // Interaction & timeline tracking
  var ch5ActiveNode = 2;
  var ch5IsHovered = false;
  var ch5ManualUntil = 0;
  var ch5LastAutoTick = -1;
  var lastDrawP = 1;
  var lastAmbientTime = 0;
  var lastDetSig = '';

  // Cached screen coords for replay animations
  var OLED_SCAN_BL = isoProject(-0.70, 2.35, 1.32);
  var OLED_SCAN_BR = isoProject(0.04, 2.35, 1.32);
  var OLED_SCAN_TL = isoProject(-0.70, 2.73, 1.32);
  var OLED_SCAN_TR = isoProject(0.04, 2.73, 1.32);
  var MUG_TOP_PT = isoProject(0, 1.12, 0.80);
  var TRAY_PT = isoProject(0, 0.40, 0.90);
  var SPK_PT = isoProject(0.60, 3.03, -0.22);

  /* --------------------------------------------------------------------------
   * Score & Helpers
   * ------------------------------------------------------------------------ */
  function nowMs() {
    return global.performance && global.performance.now ? global.performance.now() : Date.now();
  }

  function getPrimaryScoreForMode(node, mode) {
    var clamp = (moduleCtx && moduleCtx.clamp) || fallbackClamp;
    var raw = mode === 'direct' && node.scoreDirect != null ? node.scoreDirect : node.score;
    return clamp(Number(raw) || 50, 0, 100);
  }

  function getAlternateScoreForMode(node, mode) {
    var clamp = (moduleCtx && moduleCtx.clamp) || fallbackClamp;
    var raw = mode === 'direct' ? node.score : (node.scoreDirect != null ? node.scoreDirect : node.score);
    return clamp(Number(raw) || 50, 0, 100);
  }

  function scoreToY(score) {
    return Y_BOTTOM - (score / 100) * (Y_BOTTOM - Y_TOP);
  }

  function nodeIndexToX(idx) {
    return 64 + idx * 128;
  }

  function isDomDeterministic() {
    return Boolean(
      typeof document !== 'undefined' &&
      document.documentElement &&
      document.documentElement.classList.contains('is-deterministic')
    );
  }

  /* --------------------------------------------------------------------------
   * Render Curve Geometry & Synchronized HTML Node Positions
   * ------------------------------------------------------------------------ */
  function renderCurveFromScores(primaryArr, altArr) {
    var buildCatmullRomPath = (moduleCtx && moduleCtx.buildCatmullRomPath) || fallbackBuildCatmullRomPath;

    ch5Points = primaryArr.map(function (sc, idx) {
      return { x: nodeIndexToX(idx), y: scoreToY(sc), score: sc };
    });

    var altPts = altArr.map(function (sc, idx) {
      return { x: nodeIndexToX(idx), y: scoreToY(sc), score: sc };
    });

    var splineD = buildCatmullRomPath(ch5Points);
    var ghostD = buildCatmullRomPath(altPts);
    var areaD =
      splineD && ch5Points.length
        ? splineD +
          ' L ' + ch5Points[ch5Points.length - 1].x.toFixed(1) + ' ' + Y_BOTTOM +
          ' L ' + ch5Points[0].x.toFixed(1) + ' ' + Y_BOTTOM + ' Z'
        : '';

    if (ch5SplinePath) {
      ch5SplinePath.setAttribute('d', splineD);
      ch5SplinePath.style.strokeDasharray = 'none';
      ch5SplinePath.style.strokeDashoffset = '0';
      if (typeof ch5SplinePath.getTotalLength === 'function') {
        ch5SplineLen = ch5SplinePath.getTotalLength() || 562;
      }
    }

    if (ch5SplineClipRect) {
      var clipW = lastDrawP <= 0.001 ? 0 : SVG_W;
      if (lastDrawP > 0.001 && lastDrawP < 0.999 && ch5SplinePath && typeof ch5SplinePath.getPointAtLength === 'function') {
        var tPt = ch5SplinePath.getPointAtLength(ch5SplineLen * lastDrawP);
        if (tPt) clipW = tPt.x;
      }
      ch5SplineClipRect.setAttribute('width', clipW.toFixed(1));
    }

    if (ch5EdgeLeft && ch5Points.length) {
      ch5EdgeLeft.setAttribute('x1', ch5Points[0].x.toFixed(1));
      ch5EdgeLeft.setAttribute('x2', ch5Points[0].x.toFixed(1));
      ch5EdgeLeft.setAttribute('y1', ch5Points[0].y.toFixed(1));
      ch5EdgeLeft.setAttribute('y2', Y_BOTTOM);
    }

    if (ch5EdgeRight && ch5Points.length) {
      var lastPt = ch5Points[ch5Points.length - 1];
      ch5EdgeRight.setAttribute('x1', lastPt.x.toFixed(1));
      ch5EdgeRight.setAttribute('x2', lastPt.x.toFixed(1));
      ch5EdgeRight.setAttribute('y1', lastPt.y.toFixed(1));
      ch5EdgeRight.setAttribute('y2', Y_BOTTOM);
    }

    if (ch5AreaPath) ch5AreaPath.setAttribute('d', areaD);
    if (ch5GhostPath) ch5GhostPath.setAttribute('d', ghostD);

    for (var i = 0; i < ch5Points.length; i++) {
      var pt = ch5Points[i];
      var rounded = Math.round(pt.score);
      if (ch5NodeBtns[i]) {
        ch5NodeBtns[i].style.left = ((pt.x / SVG_W) * 100).toFixed(2) + '%';
        ch5NodeBtns[i].style.top = ((pt.y / SVG_H) * 100).toFixed(2) + '%';
      }
      if (ch5NodePills[i]) {
        var placeBelow = pt.score > 68;
        ch5NodePills[i].classList.toggle('ch5-node-pill--below', placeBelow);
        ch5NodePills[i].classList.toggle('ch5-node-pill--above', !placeBelow);
      }
      if (ch5NodePillScores[i]) ch5NodePillScores[i].textContent = String(rounded);
      if (ch5ScrubScores[i]) ch5ScrubScores[i].textContent = String(rounded);
    }

    syncActiveReadoutsOnly();
  }

  /* --------------------------------------------------------------------------
   * Living Scenario Micro-Animations (60fps & Deterministic)
   * ------------------------------------------------------------------------ */
  function updateReplayAnimations(amb) {
    if (!ch5ReplayLayerEl) return;

    var replayVisibility = fallbackClamp(1 - explodeUserFactor * 1.4, 0, 1);
    ch5ReplayLayerEl.style.opacity = replayVisibility.toFixed(2);
    if (ch5CounterEl) {
      ch5CounterEl.style.opacity = fallbackClamp(1 - explodeUserFactor * 1.15, 0, 1).toFixed(2);
    }

    // Toggle active scene visibility
    for (var s = 0; s < ch5ReplayScenes.length; s++) {
      var idxAttr = parseInt(ch5ReplayScenes[s].getAttribute('data-scene-idx'), 10);
      ch5ReplayScenes[s].classList.toggle('is-active', idxAttr === ch5ActiveNode);
    }

    if (replayVisibility <= 0.02) return;

    // 01 触达: OLED scan line + dial touch pulse
    if (ch5ActiveNode === 0) {
      if (animRefs.scan) {
        var su = (Math.sin(amb * 2.1) + 1) * 0.5;
        var sx1 = OLED_SCAN_BL.x + (OLED_SCAN_BR.x - OLED_SCAN_BL.x) * su;
        var sy1 = OLED_SCAN_BL.y + (OLED_SCAN_BR.y - OLED_SCAN_BL.y) * su;
        var sx2 = OLED_SCAN_TL.x + (OLED_SCAN_TR.x - OLED_SCAN_TL.x) * su;
        var sy2 = OLED_SCAN_TL.y + (OLED_SCAN_TR.y - OLED_SCAN_TL.y) * su;
        animRefs.scan.setAttribute('x1', sx1.toFixed(1));
        animRefs.scan.setAttribute('y1', sy1.toFixed(1));
        animRefs.scan.setAttribute('x2', sx2.toFixed(1));
        animRefs.scan.setAttribute('y2', sy2.toFixed(1));
      }
      var dp1 = (amb * 0.8) % 1;
      var dp2 = (amb * 0.8 + 0.5) % 1;
      if (animRefs.dialR1) {
        animRefs.dialR1.setAttribute('rx', (7 + dp1 * 11).toFixed(1));
        animRefs.dialR1.setAttribute('ry', (7 + dp1 * 11).toFixed(1));
        animRefs.dialR1.setAttribute('stroke-opacity', (0.75 * (1 - dp1)).toFixed(2));
      }
      if (animRefs.dialR2) {
        animRefs.dialR2.setAttribute('rx', (7 + dp2 * 11).toFixed(1));
        animRefs.dialR2.setAttribute('ry', (7 + dp2 * 11).toFixed(1));
        animRefs.dialR2.setAttribute('stroke-opacity', (0.55 * (1 - dp2)).toFixed(2));
      }
    }

    // 02 使用: Tank shimmer + rising warm steam curls
    if (ch5ActiveNode === 1) {
      if (animRefs.water) {
        var wa = 0.16 + 0.12 * ((Math.sin(amb * 2.4) + 1) * 0.5);
        animRefs.water.setAttribute('fill', 'rgba(226,201,166,' + wa.toFixed(2) + ')');
      }
      var stOffA = Math.sin(amb * 2.0) * 2.5;
      var stOffB = Math.cos(amb * 1.7 + 1.1) * 2.2;
      if (animRefs.steamA) {
        animRefs.steamA.setAttribute('d',
          'M ' + (MUG_TOP_PT.x - 4).toFixed(1) + ' ' + (MUG_TOP_PT.y - 6).toFixed(1) +
          ' Q ' + (MUG_TOP_PT.x - 8 + stOffA).toFixed(1) + ' ' + (MUG_TOP_PT.y - 16).toFixed(1) +
          ' ' + (MUG_TOP_PT.x - 3 - stOffA * 0.5).toFixed(1) + ' ' + (MUG_TOP_PT.y - 26).toFixed(1));
      }
      if (animRefs.steamB) {
        animRefs.steamB.setAttribute('d',
          'M ' + (MUG_TOP_PT.x + 5).toFixed(1) + ' ' + (MUG_TOP_PT.y - 7).toFixed(1) +
          ' Q ' + (MUG_TOP_PT.x + 9 + stOffB).toFixed(1) + ' ' + (MUG_TOP_PT.y - 18).toFixed(1) +
          ' ' + (MUG_TOP_PT.x + 4 - stOffB * 0.5).toFixed(1) + ' ' + (MUG_TOP_PT.y - 29).toFixed(1));
      }
    }

    // 03 痛点 (Default Hero): Voice waveform + pouring espresso stream + overflow ripples
    if (ch5ActiveNode === 2) {
      var waveBaseY = SPK_PT.y - 14;
      for (var bi = 0; bi < animRefs.voiceBars.length; bi++) {
        var bar = animRefs.voiceBars[bi];
        var amp = 0.35 + 0.65 * Math.abs(Math.sin(amb * 5.2 + bi * 0.95));
        var bh = 3.5 + amp * 10.5;
        bar.setAttribute('height', bh.toFixed(1));
        bar.setAttribute('y', (waveBaseY - bh * 0.5).toFixed(1));
      }
      if (animRefs.pour) {
        var dashOff = -((amb * 24) % 8);
        animRefs.pour.setAttribute('stroke-dashoffset', dashOff.toFixed(2));
      }
      var r1 = (amb * 0.95) % 1;
      var r2 = (amb * 0.95 + 0.5) % 1;
      if (animRefs.rip1) {
        animRefs.rip1.setAttribute('rx', (3.5 + r1 * 12).toFixed(1));
        animRefs.rip1.setAttribute('ry', (1.6 + r1 * 5.4).toFixed(1));
        animRefs.rip1.setAttribute('stroke-opacity', (0.9 * (1 - r1)).toFixed(2));
      }
      if (animRefs.rip2) {
        animRefs.rip2.setAttribute('rx', (3.5 + r2 * 12).toFixed(1));
        animRefs.rip2.setAttribute('ry', (1.6 + r2 * 5.4).toFixed(1));
        animRefs.rip2.setAttribute('stroke-opacity', (0.72 * (1 - r2)).toFixed(2));
      }
      if (animRefs.dropL) {
        var dl = (amb * 1.4) % 1;
        animRefs.dropL.setAttribute('cy', (MUG_TOP_PT.y - 3 - Math.sin(dl * Math.PI) * 5.5).toFixed(1));
        animRefs.dropL.setAttribute('cx', (MUG_TOP_PT.x - 8 - dl * 4).toFixed(1));
        animRefs.dropL.setAttribute('opacity', (1 - dl * 0.7).toFixed(2));
      }
      if (animRefs.dropR) {
        var dr = (amb * 1.4 + 0.5) % 1;
        animRefs.dropR.setAttribute('cy', (MUG_TOP_PT.y - 2 - Math.sin(dr * Math.PI) * 4.8).toFixed(1));
        animRefs.dropR.setAttribute('cx', (MUG_TOP_PT.x + 8 + dr * 4).toFixed(1));
        animRefs.dropR.setAttribute('opacity', (1 - dr * 0.7).toFixed(2));
      }
    }

    // 04 洞察: Calibration reticle + animated 68g bar
    if (ch5ActiveNode === 3) {
      var sp = (Math.sin(amb * 2.4) + 1) * 0.5;
      if (animRefs.scaleR1) {
        animRefs.scaleR1.setAttribute('stroke-dashoffset', (-(amb * 10)).toFixed(1));
      }
      if (animRefs.scaleR2) {
        animRefs.scaleR2.setAttribute('rx', (24 + sp * 6).toFixed(1));
        animRefs.scaleR2.setAttribute('ry', (10.5 + sp * 2.8).toFixed(1));
        animRefs.scaleR2.setAttribute('stroke-opacity', (0.65 - sp * 0.35).toFixed(2));
      }
      if (animRefs.tareBar) {
        animRefs.tareBar.setAttribute('width', (32 + sp * 6).toFixed(1));
      }
    }

    // 05 迭代: Calm sage steam + clean tray ring
    if (ch5ActiveNode === 4) {
      var sgOffA = Math.sin(amb * 1.6) * 2.2;
      var sgOffB = Math.cos(amb * 1.4 + 0.9) * 2.0;
      if (animRefs.sageA) {
        animRefs.sageA.setAttribute('d',
          'M ' + (MUG_TOP_PT.x - 3).toFixed(1) + ' ' + (MUG_TOP_PT.y - 6).toFixed(1) +
          ' Q ' + (MUG_TOP_PT.x - 7 + sgOffA).toFixed(1) + ' ' + (MUG_TOP_PT.y - 16).toFixed(1) +
          ' ' + (MUG_TOP_PT.x - 2 - sgOffA * 0.4).toFixed(1) + ' ' + (MUG_TOP_PT.y - 25).toFixed(1));
      }
      if (animRefs.sageB) {
        animRefs.sageB.setAttribute('d',
          'M ' + (MUG_TOP_PT.x + 6).toFixed(1) + ' ' + (MUG_TOP_PT.y - 7).toFixed(1) +
          ' Q ' + (MUG_TOP_PT.x + 10 + sgOffB).toFixed(1) + ' ' + (MUG_TOP_PT.y - 17).toFixed(1) +
          ' ' + (MUG_TOP_PT.x + 5 - sgOffB * 0.4).toFixed(1) + ' ' + (MUG_TOP_PT.y - 27).toFixed(1));
      }
      if (animRefs.cleanRing) {
        var cr = (amb * 0.6) % 1;
        animRefs.cleanRing.setAttribute('rx', (14 + cr * 15).toFixed(1));
        animRefs.cleanRing.setAttribute('ry', (5.5 + cr * 6).toFixed(1));
        animRefs.cleanRing.setAttribute('stroke-opacity', (0.72 * (1 - cr)).toFixed(2));
      }
    }
  }

  /* --------------------------------------------------------------------------
   * Render 3D Hardware Layer Transforms & CAD Leader Callout
   * ------------------------------------------------------------------------ */
  function renderHardwareTransforms(ambientSec) {
    var clamp = (moduleCtx && moduleCtx.clamp) || fallbackClamp;
    var effExplode = explodeUserFactor * explodeScrollFactor;
    var activeNode = ch5NodesData[ch5ActiveNode];
    var activePartId = (activeNode && activeNode.partId) || 'voice';
    var amb = typeof ambientSec === 'number' ? ambientSec : lastAmbientTime;

    var partKeys = Object.keys(HW_PARTS_SPEC);
    for (var i = 0; i < partKeys.length; i++) {
      var pid = partKeys[i];
      var spec = HW_PARTS_SPEC[pid];
      var gEl = ch5HwPartEls[pid];
      if (!gEl) continue;

      var isAct = pid === activePartId;
      gEl.classList.toggle('is-active', isAct);

      // Subtle pop-out only in explode mode (keeps assembled replay crisp & locked together!)
      var popAmt = isAct && effExplode > 0.08 ? 1 : 0;
      var dx3 = spec.explode.dx * effExplode + spec.pop.dx * popAmt * effExplode;
      var dy3 = spec.explode.dy * effExplode + spec.pop.dy * popAmt * effExplode;
      var dz3 = spec.explode.dz * effExplode + spec.pop.dz * popAmt * effExplode;

      var shift = isoDelta(dx3, dy3, dz3);
      var breathY = effExplode > 0.04 ? Math.sin(amb * 1.65 + spec.phase) * (1.25 * effExplode) : 0;
      var tx = shift.x;
      var ty = shift.y + breathY;

      gEl.setAttribute('transform', 'translate(' + tx.toFixed(2) + ' ' + ty.toFixed(2) + ')');

      var axisEl = ch5HwAxisEls[pid];
      if (axisEl && spec.axisFrom && spec.axisTo) {
        if (effExplode < 0.04) {
          axisEl.style.opacity = '0';
        } else {
          var pStart = isoProject(spec.axisFrom[0], spec.axisFrom[1], spec.axisFrom[2]);
          var pEndBase = isoProject(spec.axisTo[0], spec.axisTo[1], spec.axisTo[2]);
          axisEl.setAttribute('x1', pStart.x.toFixed(1));
          axisEl.setAttribute('y1', pStart.y.toFixed(1));
          axisEl.setAttribute('x2', (pEndBase.x + tx).toFixed(1));
          axisEl.setAttribute('y2', (pEndBase.y + ty).toFixed(1));
          axisEl.style.opacity = (0.85 * effExplode).toFixed(2);
        }
      }

      if (isAct && ch5LeaderLine && ch5LeaderRing && ch5LeaderDot && ch5CalloutCard) {
        var baseAnchor = isoProject(spec.anchor[0], spec.anchor[1], spec.anchor[2]);
        var ax = baseAnchor.x + tx;
        var ay = baseAnchor.y + ty;
        var boxCenterY = clamp(ay, 58, 152);

        ch5LeaderLine.setAttribute(
          'points',
          ax.toFixed(1) + ',' + ay.toFixed(1) + ' 228,' + boxCenterY.toFixed(1) + ' 244,' + boxCenterY.toFixed(1)
        );
        ch5LeaderRing.setAttribute('cx', ax.toFixed(1));
        ch5LeaderRing.setAttribute('cy', ay.toFixed(1));
        var ringPulse = 4.6 + Math.sin(amb * 3.1) * 0.9;
        ch5LeaderRing.setAttribute('r', ringPulse.toFixed(2));
        ch5LeaderDot.setAttribute('cx', ax.toFixed(1));
        ch5LeaderDot.setAttribute('cy', ay.toFixed(1));
        ch5CalloutCard.setAttribute('transform', 'translate(244 ' + (boxCenterY - 25).toFixed(1) + ')');
      }
    }

    updateReplayAnimations(amb);
  }

  /* --------------------------------------------------------------------------
   * Sync Active Node Readouts
   * ------------------------------------------------------------------------ */
  function syncActiveReadoutsOnly() {
    if (!ch5NodesData.length) return;
    var clamp = (moduleCtx && moduleCtx.clamp) || fallbackClamp;
    var node = ch5NodesData[ch5ActiveNode];
    var pt = ch5Points[ch5ActiveNode];
    if (!node || !pt) return;

    var dispScore = Math.round(pt.score);
    var modeLabel = scoreMode === 'direct' ? '直接评价' : '综合口径';

    if (ch5CardScore) ch5CardScore.textContent = dispScore + ' / 100';
    if (ch5CardScoreFill) ch5CardScoreFill.style.width = clamp(dispScore, 0, 100) + '%';

    if (ch5CalloutSev) ch5CalloutSev.textContent = node.severityLabel || (node.severity + ' · ' + node.stage);
    if (ch5CalloutPart) ch5CalloutPart.textContent = node.partLabel || 'NovaBrew S1';
    if (ch5CalloutMeta) ch5CalloutMeta.textContent = 'STAGE ' + node.step + ' · ' + modeLabel + ' ' + dispScore;
  }

  function setActiveNode(index) {
    if (!ch5NodesData.length) return;
    ch5ActiveNode = ((index % ch5NodesData.length) + ch5NodesData.length) % ch5NodesData.length;
    var node = ch5NodesData[ch5ActiveNode];
    var pt = ch5Points[ch5ActiveNode];
    var tone = getNodeTone(node, ch5ActiveNode);
    var toneHex = getToneHex(tone);

    if (stageEl) {
      stageEl.setAttribute('data-active-tone', tone);
      stageEl.setAttribute('data-active-severity', node.severity || 'OK');
    }

    for (var i = 0; i < ch5NodesData.length; i++) {
      var act = i === ch5ActiveNode;
      if (ch5NodeBtns[i]) {
        ch5NodeBtns[i].classList.toggle('is-active', act);
        ch5NodeBtns[i].setAttribute('aria-pressed', act ? 'true' : 'false');
      }
      if (ch5ColBands[i]) ch5ColBands[i].classList.toggle('is-active', act);
      if (ch5ScrubBtns[i]) {
        ch5ScrubBtns[i].classList.toggle('is-active', act);
        ch5ScrubBtns[i].setAttribute('aria-selected', act ? 'true' : 'false');
      }
      if (ch5NodePulses[i] && !act) {
        ch5NodePulses[i].style.opacity = '0';
        ch5NodePulses[i].style.transform = 'scale(0.85)';
      }
    }

    if (ch5GuideLine && pt) {
      ch5GuideLine.setAttribute('x1', pt.x.toFixed(1));
      ch5GuideLine.setAttribute('x2', pt.x.toFixed(1));
      ch5GuideLine.style.stroke =
        tone === 'copper'
          ? 'rgba(229, 131, 82, 0.48)'
          : tone === 'gold'
            ? 'rgba(223, 181, 124, 0.42)'
            : tone === 'sage'
              ? 'rgba(134, 184, 154, 0.40)'
              : 'rgba(226, 201, 166, 0.36)';
    }

    var partSpec = HW_PARTS_SPEC[node.partId] || HW_PARTS_SPEC.voice;
    if (ch5OledTextEl && partSpec) {
      ch5OledTextEl.textContent = partSpec.oled;
      ch5OledTextEl.style.fill = partSpec.oledColor || toneHex;
    }
    if (ch5OledAccentBar) {
      ch5OledAccentBar.setAttribute('stroke', toneHex);
    }

    if (ch5CardStage) ch5CardStage.textContent = node.step + ' · ' + node.stage;
    if (ch5CardSev) {
      ch5CardSev.textContent = node.severityLabel || node.severity || 'OK';
      ch5CardSev.setAttribute('data-severity', node.severity || 'OK');
    }
    if (ch5CardTitle) ch5CardTitle.textContent = node.title || '';
    if (ch5CardEvidence) ch5CardEvidence.textContent = node.evidence || '';
    if (ch5QuoteAuthor) ch5QuoteAuthor.textContent = (node.quoteAuthor || 'User') + ' ·';
    if (ch5QuoteZh) {
      ch5QuoteZh.textContent = node.quoteZh ? '“' + node.quoteZh.replace(/^[“"]|[”"]$/g, '') + '”' : '';
    }
    if (ch5QuoteEn) ch5QuoteEn.textContent = node.quote || '';
    if (ch5QuoteBox) {
      ch5QuoteBox.setAttribute('title', (node.quoteAuthor ? node.quoteAuthor + ': ' : '') + (node.quote || ''));
    }
    if (ch5CardTag) ch5CardTag.textContent = node.tag || '';
    if (ch5CardPartHint) {
      ch5CardPartHint.textContent = (viewMode === 'explode' ? '3D 部件 · ' : '关联部件 · ') + (node.partLabel || 'NovaBrew S1');
    }

    syncActiveReadoutsOnly();
    renderHardwareTransforms(lastAmbientTime);
  }

  /* --------------------------------------------------------------------------
   * Live Dual-Scoring Mode Morph ('all' <-> 'direct')
   * ------------------------------------------------------------------------ */
  function setScoreMode(nextMode) {
    if (!ch5NodesData.length) return;
    scoreMode = nextMode === 'direct' ? 'direct' : 'all';

    if (stageEl) stageEl.setAttribute('data-score-mode', scoreMode);
    for (var i = 0; i < ch5ModeBtns.length; i++) {
      var isAct = ch5ModeBtns[i].getAttribute('data-score-mode') === scoreMode;
      ch5ModeBtns[i].classList.toggle('is-active', isAct);
      ch5ModeBtns[i].setAttribute('aria-pressed', isAct ? 'true' : 'false');
    }

    var targetPrimary = ch5NodesData.map(function (n) { return getPrimaryScoreForMode(n, scoreMode); });
    var targetAlt = ch5NodesData.map(function (n) { return getAlternateScoreForMode(n, scoreMode); });

    if (morphRafId !== null) {
      global.cancelAnimationFrame(morphRafId);
      morphRafId = null;
    }

    if (isDomDeterministic() || !currentScores.length) {
      currentScores = targetPrimary.slice();
      ghostScores = targetAlt.slice();
      morphTween = null;
      renderCurveFromScores(currentScores, ghostScores);
      return;
    }

    morphTween = {
      startTime: nowMs(),
      duration: 280,
      fromP: currentScores.slice(),
      toP: targetPrimary,
      fromA: ghostScores.slice(),
      toA: targetAlt
    };

    var lerp = (moduleCtx && moduleCtx.lerp) || fallbackLerp;
    var easeOutCubic = (moduleCtx && moduleCtx.easeOutCubic) || fallbackEaseOutCubic;
    var clamp = (moduleCtx && moduleCtx.clamp) || fallbackClamp;

    function stepMorph() {
      morphRafId = null;
      if (!morphTween) return;
      if (isDomDeterministic()) {
        currentScores = morphTween.toP.slice();
        ghostScores = morphTween.toA.slice();
        morphTween = null;
        renderCurveFromScores(currentScores, ghostScores);
        return;
      }
      var p = clamp((nowMs() - morphTween.startTime) / morphTween.duration, 0, 1);
      var e = easeOutCubic(p);
      for (var k = 0; k < morphTween.toP.length; k++) {
        currentScores[k] = lerp(morphTween.fromP[k], morphTween.toP[k], e);
        ghostScores[k] = lerp(morphTween.fromA[k], morphTween.toA[k], e);
      }
      renderCurveFromScores(currentScores, ghostScores);
      if (p < 1) morphRafId = global.requestAnimationFrame(stepMorph);
      else morphTween = null;
    }

    morphRafId = global.requestAnimationFrame(stepMorph);
  }

  /* --------------------------------------------------------------------------
   * Unified View Mode Toggle: 'replay' (default) <-> 'explode' (3D CAD)
   * ------------------------------------------------------------------------ */
  function setViewMode(nextMode) {
    viewMode = nextMode === 'explode' ? 'explode' : 'replay';
    var targetExplode = viewMode === 'explode' ? 1.0 : 0.0;

    if (hwStageEl) hwStageEl.setAttribute('data-view-mode', viewMode);
    for (var i = 0; i < ch5ViewBtns.length; i++) {
      var isAct = ch5ViewBtns[i].getAttribute('data-view-mode') === viewMode;
      ch5ViewBtns[i].classList.toggle('is-active', isAct);
      ch5ViewBtns[i].setAttribute('aria-pressed', isAct ? 'true' : 'false');
    }

    var activeNode = ch5NodesData[ch5ActiveNode];
    if (ch5CardPartHint && activeNode) {
      ch5CardPartHint.textContent = (viewMode === 'explode' ? '3D 部件 · ' : '关联部件 · ') + (activeNode.partLabel || 'NovaBrew S1');
    }

    if (explodeRafId !== null) {
      global.cancelAnimationFrame(explodeRafId);
      explodeRafId = null;
    }

    if (isDomDeterministic()) {
      explodeUserFactor = targetExplode;
      explodeTween = null;
      renderHardwareTransforms(lastAmbientTime);
      return;
    }

    explodeTween = {
      startTime: nowMs(),
      duration: 340,
      from: explodeUserFactor,
      to: targetExplode
    };

    var lerp = (moduleCtx && moduleCtx.lerp) || fallbackLerp;
    var easeOutCubic = (moduleCtx && moduleCtx.easeOutCubic) || fallbackEaseOutCubic;
    var clamp = (moduleCtx && moduleCtx.clamp) || fallbackClamp;

    function stepExplode() {
      explodeRafId = null;
      if (!explodeTween) return;
      if (isDomDeterministic()) {
        explodeUserFactor = explodeTween.to;
        explodeTween = null;
        renderHardwareTransforms(lastAmbientTime);
        return;
      }
      var p = clamp((nowMs() - explodeTween.startTime) / explodeTween.duration, 0, 1);
      explodeUserFactor = lerp(explodeTween.from, explodeTween.to, easeOutCubic(p));
      renderHardwareTransforms(lastAmbientTime);
      if (p < 1) explodeRafId = global.requestAnimationFrame(stepExplode);
      else explodeTween = null;
    }

    explodeRafId = global.requestAnimationFrame(stepExplode);
  }

  function setExploded(flag) {
    setViewMode(flag ? 'explode' : 'replay');
  }

  /* --------------------------------------------------------------------------
   * Journey Playback Control (Play / Pause live step cycling)
   * ------------------------------------------------------------------------ */
  function renderPlayButton() {
    if (!ch5PlayBtn || !ch5PlayLabel || !ch5PlayIcon) return;
    ch5PlayBtn.classList.toggle('is-playing', isPlaying);
    ch5PlayBtn.setAttribute('aria-pressed', isPlaying ? 'true' : 'false');
    ch5PlayLabel.textContent = isPlaying ? '暂停' : '回放';
    ch5PlayIcon.innerHTML = isPlaying
      ? '<rect x="1.5" y="1" width="2.4" height="8" rx="0.5"></rect><rect x="6.1" y="1" width="2.4" height="8" rx="0.5"></rect>'
      : '<polygon points="2,1 9,5 2,9"></polygon>';
  }

  function stopPlaybackLoop() {
    if (playRafId !== null) {
      global.cancelAnimationFrame(playRafId);
      playRafId = null;
    }
  }

  function togglePlayback(forceState) {
    var next = typeof forceState === 'boolean' ? forceState : !isPlaying;
    isPlaying = next;
    renderPlayButton();
    stopPlaybackLoop();

    if (!isPlaying) return;

    playStartTime = nowMs();
    playBaseStage = ch5ActiveNode;
    playLastTick = 0;

    // Give immediate crisp visual confirmation by stepping if clicked while paused in interactive mode
    if (!isDomDeterministic()) {
      setActiveNode((playBaseStage + 1) % ch5NodesData.length);
      playBaseStage = ch5ActiveNode;
    }

    function loopPlay() {
      playRafId = null;
      if (!isPlaying) return;
      var elapsed = (nowMs() - playStartTime) / 1000;
      if (!isDomDeterministic()) {
        var tick = Math.floor(elapsed / 2.3);
        if (tick !== playLastTick) {
          playLastTick = tick;
          setActiveNode((playBaseStage + tick) % ch5NodesData.length);
        }
        renderHardwareTransforms(lastAmbientTime + elapsed);
        playRafId = global.requestAnimationFrame(loopPlay);
      } else {
        // Stay logically in playing state during deterministic inspections without RAF spin
        stopPlaybackLoop();
      }
    }

    if (!isDomDeterministic()) {
      playRafId = global.requestAnimationFrame(loopPlay);
    }
  }

  /* --------------------------------------------------------------------------
   * Mount Chapter 05 DOM & Interactive Listeners
   * ------------------------------------------------------------------------ */
  function mount(sectionEl, data, ctx) {
    var sec = sectionEl || document.getElementById('ch-4');
    if (!sec) return;
    moduleCtx = ctx || {};
    c5Data = (data && data.nodes) ? data : ((data && data.chapter5) ? data.chapter5 : (data || {}));
    ch5NodesData = c5Data.nodes || [];

    var esc = moduleCtx.esc || fallbackEsc;
    var showToast = moduleCtx.showToast || function (msg) {
      if (typeof global.showToast === 'function') global.showToast(msg);
    };
    var openDrawer = moduleCtx.openDrawer || function (id, trigger) {
      if (global.PortfolioDrawer && typeof global.PortfolioDrawer.open === 'function') {
        global.PortfolioDrawer.open(id, trigger);
      }
    };

    scoreMode = 'all';
    viewMode = 'replay';
    isPlaying = false;
    stopPlaybackLoop();
    explodeUserFactor = 0.0;
    explodeScrollFactor = 1.0;
    lastDrawP = 1.0;
    lastDetSig = '';

    currentScores = ch5NodesData.map(function (n) { return getPrimaryScoreForMode(n, scoreMode); });
    ghostScores = ch5NodesData.map(function (n) { return getAlternateScoreForMode(n, scoreMode); });

    var modes = (c5Data.scoringModes && c5Data.scoringModes.length)
      ? c5Data.scoringModes
      : [{ id: 'all', label: '综合体验' }, { id: 'direct', label: '仅直接评价' }];

    var modesHtml = modes
      .map(function (m) {
        var act = m.id === scoreMode;
        return (
          '<button type="button" class="ch5-mode-btn' + (act ? ' is-active' : '') + '" ' +
            'data-score-mode="' + esc(m.id) + '" aria-pressed="' + (act ? 'true' : 'false') + '">' +
            esc(m.label) +
          '</button>'
        );
      })
      .join('');

    var colBandsSvg = ch5NodesData
      .map(function (n, idx) {
        return (
          '<rect class="ch5-col-band" data-node-idx="' + idx + '" data-severity="' + esc(n.severity || 'OK') + '" ' +
            'x="' + (idx * 128) + '" y="0" width="128" height="' + SVG_H + '"></rect>'
        );
      })
      .join('');

    var nodesHtml = ch5NodesData
      .map(function (n, idx) {
        var sc = Math.round(currentScores[idx] || 50);
        var xPct = ((nodeIndexToX(idx) / SVG_W) * 100).toFixed(2);
        var yPct = ((scoreToY(sc) / SVG_H) * 100).toFixed(2);
        var pillPosCls = sc > 68 ? 'ch5-node-pill--below' : 'ch5-node-pill--above';
        var pillTag = (n.severity === 'P0' || n.severity === 'P1' ? n.severity + ' ' : '') + n.stage;
        return (
          '<button type="button" class="ch5-node-btn" data-node-idx="' + idx + '" data-severity="' + esc(n.severity || 'OK') + '" ' +
            'style="left:' + xPct + '%;top:' + yPct + '%;" aria-pressed="false" ' +
            'aria-label="' + esc(n.step + ' ' + n.stage + '：' + n.title) + '">' +
            '<span class="ch5-node-pulse" aria-hidden="true"></span>' +
            '<span class="ch5-node-ring" aria-hidden="true"></span>' +
            '<span class="ch5-node-core" aria-hidden="true"></span>' +
            '<span class="ch5-node-pill ' + pillPosCls + '" aria-hidden="true">' +
              '<span class="ch5-pill-score">' + sc + '</span>' +
              '<span class="ch5-pill-sep">·</span>' +
              '<span class="ch5-pill-tag">' + esc(pillTag) + '</span>' +
            '</span>' +
          '</button>'
        );
      })
      .join('');

    var scrubHtml = ch5NodesData
      .map(function (n, idx) {
        var sc = Math.round(currentScores[idx] || 50);
        return (
          '<button type="button" class="ch5-scrub-btn" role="tab" data-node-idx="' + idx + '" ' +
            'data-severity="' + esc(n.severity || 'OK') + '" aria-selected="false">' +
            '<span class="ch5-scrub-top">' +
              '<span class="ch5-scrub-code">' + esc(n.step) + '</span>' +
              '<span class="ch5-scrub-name">' + esc(n.stage) + '</span>' +
            '</span>' +
            '<span class="ch5-scrub-sub">' +
              '<span class="ch5-scrub-score">' + sc + '</span>' +
              '<span class="ch5-scrub-part">' + esc(n.partLabel || '') + '</span>' +
            '</span>' +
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
      ? '<button type="button" class="btn-matte btn-matte--white ch5-cta-demo" id="ch5-demo-placeholder">' + esc(demoLink.label) + ' <span class="ui-arrow">→</span></button>'
      : '<a class="btn-matte btn-matte--white ch5-cta-demo" href="' + esc(demoLink.url) + '" target="_blank" rel="noopener noreferrer">' + esc(demoLink.label) + ' <span class="ui-arrow">→</span></a>';

    var ghActionHtml = ghLink && !ghLink.isPlaceholder && ghLink.url
      ? '<a class="btn-matte btn-matte--outline-dark ch5-cta-gh" href="' + esc(ghLink.url) + '" target="_blank" rel="noopener noreferrer">' + esc(ghLink.label) + ' <span class="ui-arrow">→</span></a>'
      : '';

    var hwModel = c5Data.hardwareModel || 'NovaBrew S1';
    var scopeLabel = c5Data.scopeLabel || (hwModel + ' · 4 户北美家庭模拟体验');
    var scopeShort = hwModel + (scopeLabel.indexOf('4 户') !== -1 ? ' · 4 户体验' : '');
    var hwSvgInner = buildHardwareSvgMarkup(ch5NodesData, esc);

    var y100Pct = ((Y_TOP / SVG_H) * 100).toFixed(2);
    var y50Pct = ((Y_MID / SVG_H) * 100).toFixed(2);
    var y0Pct = ((Y_BOTTOM / SVG_H) * 100).toFixed(2);

    sec.innerHTML =
      '<div class="ch-stage ch5-stage" data-active-tone="copper" data-active-severity="P0" data-score-mode="all">' +
        '<div class="ch-container">' +
          '<div class="ch5-layout">' +
            // Band 1: Header
            '<div class="ch5-header">' +
              '<div class="ch5-head-copy">' +
                '<div class="ch5-eyebrow-row">' +
                  '<div class="ch-eyebrow ch5-eyebrow">' +
                    '<span class="ch-eyebrow-num">' + esc(c5Data.code || '05') + '</span>' +
                    '<span class="ch-eyebrow-rule" aria-hidden="true"></span>' +
                    '<span>' + esc(c5Data.label || 'AI 创新工具 · 旅程洞察') + '</span>' +
                  '</div>' +
                  '<span class="ch5-model-chip">' + esc(hwModel.toUpperCase()) + ' · JOURNEY &amp; 3D</span>' +
                '</div>' +
                '<h2 class="ch5-title">' + esc(c5Data.title) + '</h2>' +
                '<p class="ch5-subtitle">' + esc(c5Data.subtitle) + '</p>' +
              '</div>' +
              '<div class="ch5-head-actions">' +
                demoActionHtml +
                ghActionHtml +
              '</div>' +
            '</div>' +

            // Band 2: Asymmetric 2-Column Spatial Telemetry Workbench
            '<div class="ch5-workbench" id="ch5-workbench">' +
              // Left Panel: Dual-Scoring Telemetry Curve + Scrubber
              '<div class="ch5-curve-panel" id="ch5-chart-frame">' +
                '<div class="ch5-panel-bar">' +
                  '<div class="ch5-scope-meta">' +
                    '<span class="ch5-live-dot" aria-hidden="true"></span>' +
                    '<span class="ch5-scope-text">' +
                      '<span class="ch5-scope-full">' + esc(scopeLabel) + '</span>' +
                      '<span class="ch5-scope-short">' + esc(scopeShort) + '</span>' +
                    '</span>' +
                  '</div>' +
                  '<div class="ch5-bar-controls">' +
                    '<span class="ch5-ghost-legend" aria-hidden="true"><span class="ch5-ghost-dash"></span>对照口径</span>' +
                    '<div class="ch5-mode-switch" role="group" aria-label="评分口径切换">' +
                      modesHtml +
                    '</div>' +
                  '</div>' +
                '</div>' +

                '<div class="ch5-canvas-wrap">' +
                  '<svg class="ch5-svg" id="ch5-curve-svg" viewBox="0 0 ' + SVG_W + ' ' + SVG_H + '" preserveAspectRatio="none" aria-label="用户旅程五阶段双口径体验曲线">' +
                    '<defs>' +
                      '<linearGradient id="ch5-spline-grad" x1="0%" y1="0%" x2="100%" y2="0%">' +
                        '<stop offset="0%" stop-color="#E2C9A6"/>' +
                        '<stop offset="30%" stop-color="#ECD6B6"/>' +
                        '<stop offset="50%" stop-color="#E58352"/>' +
                        '<stop offset="72%" stop-color="#DFB57C"/>' +
                        '<stop offset="100%" stop-color="#86B89A"/>' +
                      '</linearGradient>' +
                      '<linearGradient id="ch5-area-grad" x1="0%" y1="0%" x2="0%" y2="100%">' +
                        '<stop offset="0%" stop-color="#E2C9A6" stop-opacity="0.14"/>' +
                        '<stop offset="68%" stop-color="#A88B6A" stop-opacity="0.035"/>' +
                        '<stop offset="100%" stop-color="#100E12" stop-opacity="0.00"/>' +
                      '</linearGradient>' +
                      '<radialGradient id="ch5-valley-grad" cx="50%" cy="60%" r="50%">' +
                        '<stop offset="0%" stop-color="#E58352" stop-opacity="0.15"/>' +
                        '<stop offset="100%" stop-color="#E58352" stop-opacity="0.00"/>' +
                      '</radialGradient>' +
                      '<clipPath id="ch5-area-clip">' +
                        '<rect id="ch5-area-clip-rect" x="0" y="0" width="' + SVG_W + '" height="' + SVG_H + '"></rect>' +
                      '</clipPath>' +
                      '<clipPath id="ch5-spline-clip">' +
                        '<rect id="ch5-spline-clip-rect" x="0" y="0" width="' + SVG_W + '" height="' + SVG_H + '"></rect>' +
                      '</clipPath>' +
                    '</defs>' +
                    colBandsSvg +
                    '<line class="ch5-grid-line" x1="0" y1="' + Y_TOP + '" x2="' + SVG_W + '" y2="' + Y_TOP + '"></line>' +
                    '<line class="ch5-grid-line ch5-grid-line--mid" x1="0" y1="' + Y_MID + '" x2="' + SVG_W + '" y2="' + Y_MID + '"></line>' +
                    '<line class="ch5-grid-line" x1="0" y1="' + Y_BOTTOM + '" x2="' + SVG_W + '" y2="' + Y_BOTTOM + '"></line>' +
                    '<ellipse cx="320" cy="176" rx="140" ry="58" fill="url(#ch5-valley-grad)" clip-path="url(#ch5-area-clip)"></ellipse>' +
                    '<path id="ch5-area-path" d="" fill="url(#ch5-area-grad)" clip-path="url(#ch5-area-clip)"></path>' +
                    '<line class="ch5-edge-drop" id="ch5-edge-left" x1="64" y1="71" x2="64" y2="' + Y_BOTTOM + '" clip-path="url(#ch5-area-clip)"></line>' +
                    '<line class="ch5-edge-drop" id="ch5-edge-right" x1="576" y1="51" x2="576" y2="' + Y_BOTTOM + '" clip-path="url(#ch5-area-clip)"></line>' +
                    '<path class="ch5-ghost-path" id="ch5-ghost-path" d=""></path>' +
                    '<line class="ch5-active-guide" id="ch5-active-guide" x1="320" y1="14" x2="320" y2="226"></line>' +
                    '<path class="ch5-spline-path" id="ch5-spline-path" clip-path="url(#ch5-spline-clip)" d=""></path>' +
                  '</svg>' +

                  '<div class="ch5-nodes-overlay">' +
                    '<span class="ch5-y-label" style="top:' + y100Pct + '%;" aria-hidden="true">100</span>' +
                    '<span class="ch5-y-label" style="top:' + y50Pct + '%;" aria-hidden="true">50</span>' +
                    '<span class="ch5-y-label" style="top:' + y0Pct + '%;" aria-hidden="true">0</span>' +
                    '<span class="ch5-comet-dot" id="ch5-comet" aria-hidden="true"></span>' +
                    nodesHtml +
                  '</div>' +
                '</div>' +

                '<div class="ch5-scrubber" role="tablist" aria-label="旅程阶段节点">' +
                  scrubHtml +
                '</div>' +
              '</div>' +

              // Right Panel: Unified Animated Journey Replay / 3D CAD Stage + Docked Dossier
              '<div class="ch5-inspector-panel">' +
                '<div class="ch5-hw-stage" id="ch5-hw-stage" data-view-mode="replay">' +
                  '<div class="ch5-hw-topbar">' +
                    '<span class="ch5-hw-kicker">' + esc(hwModel.toUpperCase()) + '</span>' +
                    '<div class="ch5-hw-controls">' +
                      '<button type="button" class="ch5-play-btn" id="ch5-play-toggle" aria-pressed="false" aria-label="自动回放旅程">' +
                        '<svg viewBox="0 0 10 10" id="ch5-play-icon" aria-hidden="true"><polygon points="2,1 9,5 2,9"></polygon></svg>' +
                        '<span id="ch5-play-label">回放</span>' +
                      '</button>' +
                      '<div class="ch5-view-switch" role="group" aria-label="视图模式切换">' +
                        '<button type="button" class="ch5-view-btn is-active" data-view-mode="replay" aria-pressed="true">情境回放</button>' +
                        '<button type="button" class="ch5-view-btn" data-view-mode="explode" aria-pressed="false">硬件拆解</button>' +
                      '</div>' +
                    '</div>' +
                  '</div>' +
                  '<svg class="ch5-hw-svg" id="ch5-hw-svg" viewBox="0 0 390 212" preserveAspectRatio="xMidYMid meet" aria-label="NovaBrew S1 可视化旅程情境回放与 3D 硬件拆解视图">' +
                    hwSvgInner +
                  '</svg>' +
                '</div>' +

                '<div class="ch5-dossier" aria-live="polite">' +
                  '<div class="ch5-dos-head">' +
                    '<div class="ch5-dos-badges">' +
                      '<span class="ch5-dos-stage" id="ch5-card-stage"></span>' +
                      '<span class="ch5-dos-sev" id="ch5-card-sev" data-severity="P0"></span>' +
                    '</div>' +
                    '<div class="ch5-dos-score">' +
                      '<span class="ch5-score-bar"><span class="ch5-score-fill" id="ch5-card-score-fill"></span></span>' +
                      '<span id="ch5-card-score"></span>' +
                    '</div>' +
                  '</div>' +
                  '<h3 class="ch5-dos-title" id="ch5-card-title"></h3>' +
                  '<p class="ch5-dos-evidence" id="ch5-card-evidence"></p>' +
                  '<blockquote class="ch5-dos-quote" id="ch5-card-quote-box">' +
                    '<div class="ch5-quote-main">' +
                      '<span class="ch5-quote-author" id="ch5-quote-author"></span>' +
                      '<span class="ch5-quote-zh" id="ch5-quote-zh"></span>' +
                    '</div>' +
                    '<div class="ch5-quote-en" id="ch5-quote-en"></div>' +
                  '</blockquote>' +
                  '<div class="ch5-dos-foot">' +
                    '<span class="ch5-dos-tag" id="ch5-card-tag"></span>' +
                    '<span class="ch5-dos-hint" id="ch5-card-part-hint"></span>' +
                  '</div>' +
                '</div>' +
              '</div>' +
            '</div>' +

            // Band 3: 3-Pillar Hairline Bar + Detail Drawer Trigger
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

    // Cache DOM refs
    stageEl = sec.querySelector('.ch5-stage');
    hwStageEl = sec.querySelector('#ch5-hw-stage');
    ch5SplinePath = sec.querySelector('#ch5-spline-path');
    ch5AreaPath = sec.querySelector('#ch5-area-path');
    ch5GhostPath = sec.querySelector('#ch5-ghost-path');
    ch5AreaClipRect = sec.querySelector('#ch5-area-clip-rect');
    ch5SplineClipRect = sec.querySelector('#ch5-spline-clip-rect');
    ch5EdgeLeft = sec.querySelector('#ch5-edge-left');
    ch5EdgeRight = sec.querySelector('#ch5-edge-right');
    ch5GuideLine = sec.querySelector('#ch5-active-guide');
    ch5Comet = sec.querySelector('#ch5-comet');

    ch5NodeBtns = Array.prototype.slice.call(sec.querySelectorAll('.ch5-node-btn'));
    ch5NodePulses = ch5NodeBtns.map(function (b) { return b.querySelector('.ch5-node-pulse'); });
    ch5NodePills = ch5NodeBtns.map(function (b) { return b.querySelector('.ch5-node-pill'); });
    ch5NodePillScores = ch5NodeBtns.map(function (b) { return b.querySelector('.ch5-pill-score'); });
    ch5ColBands = Array.prototype.slice.call(sec.querySelectorAll('.ch5-col-band'));
    ch5ScrubBtns = Array.prototype.slice.call(sec.querySelectorAll('.ch5-scrub-btn'));
    ch5ScrubScores = ch5ScrubBtns.map(function (b) { return b.querySelector('.ch5-scrub-score'); });
    ch5ModeBtns = Array.prototype.slice.call(sec.querySelectorAll('.ch5-mode-btn'));
    ch5ViewBtns = Array.prototype.slice.call(sec.querySelectorAll('.ch5-view-btn'));
    ch5PlayBtn = sec.querySelector('#ch5-play-toggle');
    ch5PlayIcon = sec.querySelector('#ch5-play-icon');
    ch5PlayLabel = sec.querySelector('#ch5-play-label');

    ch5HwPartEls = {};
    Array.prototype.slice.call(sec.querySelectorAll('.ch5-hw-part')).forEach(function (el) {
      var pid = el.getAttribute('data-part');
      if (pid) ch5HwPartEls[pid] = el;
    });
    ch5HwAxisEls = {};
    Array.prototype.slice.call(sec.querySelectorAll('.ch5-hw-axis')).forEach(function (el) {
      var aid = el.getAttribute('data-axis');
      if (aid) ch5HwAxisEls[aid] = el;
    });
    ch5CounterEl = sec.querySelector('#ch5-replay-counter');
    ch5ReplayLayerEl = sec.querySelector('#ch5-replay-layer');
    ch5ReplayScenes = Array.prototype.slice.call(sec.querySelectorAll('.ch5-replay-scene'));
    ch5OledTextEl = sec.querySelector('#ch5-oled-text');
    ch5OledAccentBar = sec.querySelector('#ch5-oled-accent-bar');
    ch5LeaderLine = sec.querySelector('#ch5-leader-line');
    ch5LeaderRing = sec.querySelector('#ch5-leader-ring');
    ch5LeaderDot = sec.querySelector('#ch5-leader-dot');
    ch5CalloutCard = sec.querySelector('#ch5-callout-card');
    ch5CalloutSev = sec.querySelector('#ch5-callout-sev');
    ch5CalloutPart = sec.querySelector('#ch5-callout-part');
    ch5CalloutMeta = sec.querySelector('#ch5-callout-meta');

    animRefs = {
      scan: sec.querySelector('#ch5-anim-scan'),
      dialR1: sec.querySelector('#ch5-anim-dial-r1'),
      dialR2: sec.querySelector('#ch5-anim-dial-r2'),
      water: sec.querySelector('#ch5-anim-water'),
      steamA: sec.querySelector('#ch5-anim-steam-a'),
      steamB: sec.querySelector('#ch5-anim-steam-b'),
      voiceBars: Array.prototype.slice.call(sec.querySelectorAll('.ch5-voice-bar')),
      pour: sec.querySelector('#ch5-anim-pour'),
      rip1: sec.querySelector('#ch5-anim-rip-1'),
      rip2: sec.querySelector('#ch5-anim-rip-2'),
      dropL: sec.querySelector('#ch5-anim-drop-l'),
      dropR: sec.querySelector('#ch5-anim-drop-r'),
      scaleR1: sec.querySelector('#ch5-anim-scale-r1'),
      scaleR2: sec.querySelector('#ch5-anim-scale-r2'),
      tareBar: sec.querySelector('#ch5-anim-tare-bar'),
      sageA: sec.querySelector('#ch5-anim-sage-a'),
      sageB: sec.querySelector('#ch5-anim-sage-b'),
      cleanRing: sec.querySelector('#ch5-anim-clean-ring')
    };

    ch5CardStage = sec.querySelector('#ch5-card-stage');
    ch5CardSev = sec.querySelector('#ch5-card-sev');
    ch5CardScore = sec.querySelector('#ch5-card-score');
    ch5CardScoreFill = sec.querySelector('#ch5-card-score-fill');
    ch5CardTitle = sec.querySelector('#ch5-card-title');
    ch5CardEvidence = sec.querySelector('#ch5-card-evidence');
    ch5QuoteBox = sec.querySelector('#ch5-card-quote-box');
    ch5QuoteAuthor = sec.querySelector('#ch5-quote-author');
    ch5QuoteZh = sec.querySelector('#ch5-quote-zh');
    ch5QuoteEn = sec.querySelector('#ch5-quote-en');
    ch5CardTag = sec.querySelector('#ch5-card-tag');
    ch5CardPartHint = sec.querySelector('#ch5-card-part-hint');

    renderCurveFromScores(currentScores, ghostScores);

    var workbenchEl = sec.querySelector('#ch5-workbench');
    if (workbenchEl) {
      workbenchEl.addEventListener('pointerenter', function () { ch5IsHovered = true; });
      workbenchEl.addEventListener('pointerleave', function () { ch5IsHovered = false; });
    }

    function bindNodeInteract(el, hoverSelect) {
      var idx = parseInt(el.getAttribute('data-node-idx'), 10);
      if (isNaN(idx)) return;
      if (hoverSelect) {
        el.addEventListener('pointerenter', function () {
          if (isDomDeterministic()) return;
          ch5ManualUntil = nowMs() + 5500;
          setActiveNode(idx);
        });
      }
      el.addEventListener('click', function () {
        ch5ManualUntil = nowMs() + 9500;
        if (isPlaying) {
          playBaseStage = idx;
          playStartTime = nowMs();
          playLastTick = 0;
        }
        setActiveNode(idx);
      });
      el.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          ch5ManualUntil = nowMs() + 9500;
          setActiveNode(idx);
        }
      });
    }

    ch5NodeBtns.forEach(function (el) { bindNodeInteract(el, true); });
    ch5ColBands.forEach(function (el) { bindNodeInteract(el, false); });
    ch5ScrubBtns.forEach(function (el) { bindNodeInteract(el, false); });
    Object.keys(ch5HwPartEls).forEach(function (pid) { bindNodeInteract(ch5HwPartEls[pid], false); });

    ch5ModeBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        ch5ManualUntil = nowMs() + 9500;
        setScoreMode(btn.getAttribute('data-score-mode'));
      });
    });

    ch5ViewBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        ch5ManualUntil = nowMs() + 9500;
        setViewMode(btn.getAttribute('data-view-mode'));
      });
    });

    if (ch5PlayBtn) {
      ch5PlayBtn.addEventListener('click', function () {
        ch5ManualUntil = nowMs() + 12000;
        togglePlayback();
      });
    }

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

    renderPlayButton();
    setActiveNode(2);
  }

  /* --------------------------------------------------------------------------
   * Timeline & Ambient Motion Frame Update (60fps + Deterministic Capture)
   * ------------------------------------------------------------------------ */
  function update(t, ambientTime, isDeterministic) {
    if (!ch5SplinePath || !ch5SplineLen) return;
    var clamp = (moduleCtx && moduleCtx.clamp) || fallbackClamp;
    var easeOutCubic = (moduleCtx && moduleCtx.easeOutCubic) || fallbackEaseOutCubic;

    var amb = typeof ambientTime === 'number' ? ambientTime : 0;
    lastAmbientTime = amb;

    // 1. Scroll-driven spline draw-on across t = 3.92 -> 4.38 (exact tip.x clipPath)
    var drawP = easeOutCubic(clamp((t - 3.92) / 0.46, 0, 1));
    lastDrawP = drawP;

    var tip = null;
    if (drawP > 0.001 && drawP < 0.999 && typeof ch5SplinePath.getPointAtLength === 'function') {
      tip = ch5SplinePath.getPointAtLength(ch5SplineLen * drawP);
    }

    var revealW = drawP <= 0.001 ? 0 : (drawP >= 0.999 ? SVG_W : (tip ? tip.x : (64 + drawP * 512)));
    if (ch5SplineClipRect) ch5SplineClipRect.setAttribute('width', revealW.toFixed(1));
    if (ch5AreaClipRect) ch5AreaClipRect.setAttribute('width', revealW.toFixed(1));

    if (ch5GhostPath) {
      var ghostOp = easeOutCubic(clamp((drawP - 0.42) / 0.50, 0, 1));
      ch5GhostPath.style.opacity = ghostOp.toFixed(3);
    }

    // 2. Smooth scroll separation (applies only when in 'explode' mode!)
    explodeScrollFactor = easeOutCubic(clamp((drawP - 0.12) / 0.73, 0, 1));

    // 3. Active node ambient telemetry pulse ring
    var activePulse = ch5NodePulses[ch5ActiveNode];
    if (activePulse) {
      var wave = (Math.sin(amb * 2.6) + 1) * 0.5;
      activePulse.style.transform = 'scale(' + (0.88 + wave * 0.34).toFixed(3) + ')';
      activePulse.style.opacity = ((0.42 - wave * 0.28) * clamp(drawP * 1.4, 0, 1)).toFixed(3);
    }

    // 3b. Dim unreached nodes during scroll draw-on so milestones light up sequentially
    for (var ni = 0; ni < ch5NodeBtns.length; ni++) {
      var nb = ch5NodeBtns[ni];
      if (!nb) continue;
      nb.style.opacity = drawP >= 0.98 ? '1' : (nodeIndexToX(ni) <= revealW + 8 ? '1' : '0.28');
    }

    // 4. Comet tip during spline draw-on
    if (drawP > 0.02 && drawP < 0.98 && tip) {
      if (ch5Comet) {
        ch5Comet.style.opacity = '1';
        ch5Comet.style.left = ((tip.x / SVG_W) * 100).toFixed(2) + '%';
        ch5Comet.style.top = ((tip.y / SVG_H) * 100).toFixed(2) + '%';
      }
      if (isDeterministic) {
        var detSigMid = t.toFixed(4) + ':' + amb.toFixed(4);
        if (detSigMid !== lastDetSig) {
          lastDetSig = detSigMid;
          var leadIdx = 0;
          for (var li = 0; li < ch5NodesData.length; li++) {
            if (nodeIndexToX(li) <= tip.x + 8) leadIdx = li;
          }
          if (leadIdx !== ch5ActiveNode) setActiveNode(leadIdx);
        }
      }
      renderHardwareTransforms(amb);
      return;
    }

    if (ch5Comet) ch5Comet.style.opacity = '0';

    // 5. Stage spotlight cycling at rest (drawP >= 0.98)
    if (drawP >= 0.98 && ch5NodesData.length) {
      if (isDeterministic) {
        var detSig = t.toFixed(4) + ':' + amb.toFixed(4);
        if (detSig !== lastDetSig) {
          lastDetSig = detSig;
          var isDefaultAmb = Math.abs(amb - t * 2.2) < 0.02;
          var detIdx = (isDefaultAmb || amb <= 0.05)
            ? 2
            : (2 + Math.floor(amb / 1.15)) % ch5NodesData.length;
          if (detIdx !== ch5ActiveNode) setActiveNode(detIdx);
        }
      } else if (!isPlaying && !ch5IsHovered && nowMs() > ch5ManualUntil && t >= 3.7 && t <= 4.8) {
        var tick = Math.floor(amb / 3.4);
        if (tick !== ch5LastAutoTick) {
          ch5LastAutoTick = tick;
          setActiveNode((2 + tick) % ch5NodesData.length);
        }
      }
    }

    renderHardwareTransforms(amb);
  }

  global.Chapter5Module = {
    mount: mount,
    update: update,
    setActiveNode: setActiveNode,
    setScoreMode: setScoreMode,
    setViewMode: setViewMode,
    togglePlayback: togglePlayback,
    setExploded: setExploded
  };
})(typeof window !== 'undefined' ? window : globalThis);
