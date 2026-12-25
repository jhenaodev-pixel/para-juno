/* Aurora Noel — geografía de la escena y paisaje base (montañas, colinas, nieve). */
(function () {
  'use strict';
  const AN = window.AuroraNoel;
  const { clamp, lerp, mixRgb, css, hash1 } = AN;

  const HOUSE_DEFS = [
    { ox: -46, w: 15, h: 10, roof: 6, win: 'left', door: 'right', chimney: true, seed: 1.2 },
    { ox: -29, w: 12, h: 12, roof: 7, win: 'one', door: null, chimney: true, seed: 2.7 },
    { ox: 8, w: 19, h: 13, roof: 8, win: 'left', door: 'right', chimney: true, seed: 3.9 },
    { ox: 32, w: 12, h: 9, roof: 6, win: 'one', door: null, chimney: true, seed: 5.1 },
    { ox: 47, w: 14, h: 12, roof: 7, win: 'left', door: 'right', chimney: false, seed: 6.4 }
  ];
  AN.HOUSE_DEFS = HOUSE_DEFS;

  const FAR_PEAKS = [
    [-0.04, 0.022], [0.05, 0.082], [0.105, 0.048], [0.19, 0.118], [0.275, 0.058],
    [0.355, 0.094], [0.44, 0.052], [0.535, 0.088], [0.615, 0.042], [0.705, 0.084],
    [0.79, 0.040], [0.885, 0.092], [0.965, 0.040], [1.04, 0.062]
  ];
  const MID_PEAKS = [
    [-0.04, 0.014], [0.06, 0.034], [0.13, 0.02], [0.23, 0.044], [0.31, 0.024],
    [0.42, 0.04], [0.52, 0.018], [0.62, 0.038], [0.7, 0.022], [0.8, 0.042],
    [0.88, 0.022], [0.95, 0.036], [1.04, 0.02]
  ];

  function ridgeHeight(peaks, nx) {
    if (nx <= peaks[0][0]) return peaks[0][1];
    for (let i = 0; i < peaks.length - 1; i++) {
      if (nx <= peaks[i + 1][0]) {
        const f = (nx - peaks[i][0]) / (peaks[i + 1][0] - peaks[i][0]);
        return lerp(peaks[i][1], peaks[i + 1][1], f);
      }
    }
    return peaks[peaks.length - 1][1];
  }

  AN.Scene.prototype.buildGeo = function () {
    const vw = this.vw, vh = this.vh, L = this.layout;
    const s = clamp((vh / 250) * 1.28, 0.52, 1.35);
    const cx = L.villageCx * vw;
    const baseY = Math.round((L.hz + 0.036) * vh);
    const shoreY = Math.round(L.shoreN * vh);
    const houses = [], windows = [], lights = [];

    for (let i = 0; i < HOUSE_DEFS.length; i++) {
      const d = HOUSE_DEFS[i];
      const w = Math.round(d.w * s), h = Math.round(d.h * s), roof = Math.round(d.roof * s);
      const hcx = Math.round(cx + d.ox * s);
      const x0 = Math.round(hcx - w / 2), top = baseY - h;
      const wins = [];
      const ww = 3, wh = 3, wy = top + Math.round(h * 0.24);
      if (d.win === 'left') wins.push({ x: x0 + Math.round(w * 0.16), y: wy, w: ww, h: wh });
      if (d.win === 'right') wins.push({ x: x0 + w - ww - Math.round(w * 0.16), y: wy, w: ww, h: wh });
      if (d.win === 'both') {
        wins.push({ x: x0 + Math.round(w * 0.16), y: wy, w: ww, h: wh });
        wins.push({ x: x0 + w - ww - Math.round(w * 0.16), y: wy, w: ww, h: wh });
      }
      if (d.win === 'one') wins.push({ x: x0 + Math.round((w - ww) / 2), y: wy, w: ww, h: wh });

      let door = null;
      if (d.door) {
        const dw = 3, dh = Math.min(6, Math.max(4, Math.round(h * 0.5)));
        const dx = d.door === 'right' ? x0 + w - dw - Math.round(w * 0.17) : x0 + Math.round(w * 0.17);
        door = { x: dx, y: baseY - dh, w: dw, h: dh };
      }
      let chimney = null;
      if (d.chimney) {
        chimney = {
          x: x0 + Math.round(w * 0.68), w: 3,
          top: top - roof - 2, bottom: top + 1
        };
      }
      const house = { x0, top, w, h, roof, cx: hcx, wins, door, chimney, seed: d.seed };
      houses.push(house);
      for (let k = 0; k < wins.length; k++) {
        windows.push({ x: wins[k].x, y: wins[k].y, w: wins[k].w, h: wins[k].h, seed: d.seed + k * 1.7 });
        lights.push({ x: (wins[k].x + 1.5) / vw, y: (wins[k].y + 1.5) / vh, r: 1, win: true });
      }
    }

    const tree = { x: Math.round(cx - 12 * s), baseY, h: Math.round(30 * s), seed: 7.3, s };
    lights.push({ x: tree.x / vw, y: (baseY - tree.h) / vh, r: 0.95, gold: true });
    lights.push({ x: cx / vw, y: (baseY - 3 * s) / vh, r: 1.55 });

    const clusterHalf = 57 * s;
    return {
      s, cx, baseY, shoreY, houses, windows, lights, tree, clusterHalf,
      fgLeft: !(this.mode === 'hero' && !this.mobile),
      fgRight: true
    };
  };

  /* Montañas lejanas con cumbres nevadas. */
  AN.drawMountains = function (scene, l) {
    const vw = scene.vw, vh = scene.vh, L = scene.layout, cols = scene.cols;
    const hzY = L.hz * vh;
    const baseY = (L.hz + 0.08) * vh;
    const dark = mixRgb([9, 30, 48], cols.cyan, 0.10);
    const snowHi = mixRgb([214, 235, 242], cols.teal, 0.26);
    const snowLo = mixRgb([108, 140, 164], cols.cyan, 0.28);
    const rim = mixRgb(cols.snowLit, cols.lime, 0.34);

    for (let x = 0; x < vw; x++) {
      const nx = x / vw;
      const hN = ridgeHeight(FAR_PEAKS, nx) + (hash1(x * 1.37 + 4.2) - 0.5) * 0.007;
      const topY = Math.round(hzY - hN * vh);
      l.fillStyle = css(dark, 1);
      l.fillRect(x, topY, 1, Math.ceil(baseY) - topY + 2);
      const cap = Math.max(0, (hzY - topY) * 0.44);
      if (cap < 1) continue;
      for (let dy = 0; dy < cap; dy++) {
        const y = topY + dy;
        const edge = dy > cap - 4 && ((x * 3 + y * 5) % 5) < 2 + (dy > cap - 2 ? 1 : 0);
        if (edge) continue;
        const f = dy / cap;
        let c = mixRgb(snowHi, snowLo, Math.pow(f, 1.15));
        if (dy === 0 && hash1(x * 2.1) > 0.52) c = rim;
        l.fillStyle = css(c, 1);
        l.fillRect(x, y, 1, 1);
      }
    }
  };

  /* Colinas oscuras intermedias. */
  AN.drawHills = function (scene, l) {
    const vw = scene.vw, vh = scene.vh, L = scene.layout, cols = scene.cols;
    const hzY = L.hz * vh;
    const baseY = Math.round(L.shoreN * vh) + 2;
    const dark = mixRgb([7, 24, 38], cols.teal, 0.07);
    const snow = mixRgb(cols.snowShade, [215, 235, 240], 0.4);
    for (let x = 0; x < vw; x++) {
      const nx = x / vw;
      const hN = ridgeHeight(MID_PEAKS, nx) + (hash1(x * 2.71 + 1.1) - 0.5) * 0.006;
      const topY = Math.round(hzY - hN * vh + 2);
      l.fillStyle = css(dark, 1);
      l.fillRect(x, topY, 1, baseY - topY);
      if ((x + Math.floor(hash1(x * 3.3) * 4)) % 5 === 0) {
        l.fillStyle = css(snow, 0.8);
        l.fillRect(x, topY, 1, 1);
      }
    }
  };

  /* Manto de nieve entre el horizonte y el lago. */
  AN.drawSnowGround = function (scene, l) {
    const vw = scene.vw, vh = scene.vh, L = scene.layout, cols = scene.cols;
    const shoreY = Math.round(L.shoreN * vh);
    for (let x = 0; x < vw; x++) {
      const nx = x / vw;
      const topN = L.hz + 0.012 + 0.006 * Math.sin(nx * 8.5 + 0.6) + 0.0028 * Math.sin(nx * 19 + 2) +
                   (hash1(x * 0.37 + 2.2) - 0.5) * 0.004;
      const y0 = Math.round(topN * vh);
      const lit = 0.5 + 0.5 * Math.sin(nx * 5.2 + 1.1);
      const c = mixRgb(cols.snowLit, cols.snowShade, 0.1 + 0.22 * (1 - lit));
      l.fillStyle = css(c, 1);
      l.fillRect(x, y0, 1, shoreY - y0 + 1);
      l.fillStyle = css(mixRgb(c, [255, 249, 238], 0.5), 0.85);
      l.fillRect(x, y0, 1, 1);
      // sombra que se acerca a la orilla
      l.fillStyle = css(mixRgb(cols.snowShade, [10, 34, 52], 0.35), 0.42);
      l.fillRect(x, shoreY - 1, 1, 1);
      l.fillStyle = css(mixRgb(cols.snowShade, [10, 34, 52], 0.35), 0.22);
      l.fillRect(x, shoreY - 3, 1, 2);
    }
    // Línea de orilla.
    l.fillStyle = css(mixRgb(cols.snowShade, [6, 20, 34], 0.55), 0.95);
    l.fillRect(0, shoreY, vw, 1);
  };

  AN.landBase = function (scene, l) {
    AN.drawMountains(scene, l);
    AN.drawHills(scene, l);
    AN.drawSnowGround(scene, l);
  };

  AN.drawLandscape = function (scene) {
    const l = scene.lctx, vw = scene.vw, vh = scene.vh;
    l.setTransform(1, 0, 0, 1, 0, 0);
    l.globalAlpha = 1;
    l.globalCompositeOperation = 'source-over';
    l.clearRect(0, 0, vw, vh);
    AN.landBase(scene, l);
    if (AN.landVillage) AN.landVillage(scene, l);
    const ctx = scene.ctx;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.filter = 'none';
    ctx.drawImage(scene.land, 0, 0, vw, vh, 0, 0, scene.PW, scene.PH);
    ctx.restore();
  };
})();
