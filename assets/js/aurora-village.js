/* Aurora Noel — aldea de píxeles: pinos, casas, árbol grande y adornos. */
(function () {
  'use strict';
  const AN = window.AuroraNoel;
  const { clamp, mixRgb, css, hash1, smoothstep } = AN;
  const C = AN.CEL;

  const LIGHT_COLS = [C.gold, C.rose, C.cream, C.snow, C.warm];

  function pine(ctx, cx, baseY, h, o) {
    const tiers = o.tiers || (h > 34 ? 5 : 4);
    const slim = o.slim || 0.33;
    const maxHalf = Math.max(2, Math.round(h * slim));
    const topY = baseY - h;
    const trunkW = Math.max(2, Math.round(h * 0.075));
    const trunkH = Math.max(2, Math.round(h * 0.13));
    ctx.fillStyle = o.trunk || '#3a271e';
    ctx.fillRect(cx - Math.ceil(trunkW / 2), baseY - trunkH, trunkW, trunkH);

    const spanH = h - trunkH - h * 0.05;
    let lastBase = topY + h * 0.12;
    for (let t = 0; t < tiers; t++) {
      const f0 = t / tiers, f1 = (t + 1) / tiers;
      const yA = Math.round(topY + h * 0.05 + spanH * f0 * 0.8);
      const yB = Math.min(baseY - trunkH, Math.round(topY + h * 0.05 + spanH * f1 * 0.8 + (spanH / tiers) * 0.42));
      const b0 = Math.max(1, Math.round(maxHalf * (0.16 + 0.84 * f0)));
      const b1 = Math.max(2, Math.round(maxHalf * (0.16 + 0.84 * f1)));
      lastBase = yB;
      const depth = Math.max(1, yB - yA);
      const snowRows = o.snow ? Math.max(1, Math.round(depth * 0.26)) : 0;
      for (let y = yA; y <= yB; y++) {
        const f = (y - yA) / depth;
        const half = Math.max(1, Math.round(b0 + (b1 - b0) * f));
        ctx.fillStyle = t % 2 === 0 ? o.mid : o.dark;
        ctx.fillRect(cx - half, y, half * 2 + 1, 1);
        ctx.fillStyle = o.lit;
        ctx.fillRect(cx - half, y, Math.max(1, Math.round(half * 0.42)), 1);
        if (o.shadow) {
          ctx.fillStyle = o.shadow;
          ctx.fillRect(cx + Math.round(half * 0.55), y, Math.max(1, Math.round(half * 0.45)), 1);
        }
        if (snowRows && y - yA < snowRows) {
          const sw = Math.max(1, Math.round(half * 0.8 * (1 - (y - yA) / (snowRows * 1.4))));
          ctx.fillStyle = o.snow;
          ctx.fillRect(cx - half, y, sw, 1);
          if ((y + t) % 2 === 0) ctx.fillRect(cx - half + sw, y, Math.max(1, Math.round((half * 2 + 1 - sw) * 0.35)), 1);
        }
      }
    }

    if (o.lights) {
      const nPerTier = o.lights === true ? 2 : o.lights;
      for (let t = 0; t < tiers; t++) {
        const f1 = (t + 1) / tiers;
        const y1 = Math.round(topY + h * 0.05 + spanH * f1 * 0.8 + (spanH / tiers) * 0.3);
        const half = maxHalf * (0.16 + 0.84 * f1) * 0.82;
        for (let j = 0; j < nPerTier; j++) {
          const r1 = hash1(t * 31.7 + j * 17.3 + (o.seed || 0) * 9.1);
          const r2 = hash1(t * 7.9 + j * 5.3 + (o.seed || 0) * 3.3 + 4.1);
          const r3 = hash1(t * 13.1 + j * 11.7 + (o.seed || 0) * 5.7 + 8.2);
          const lx = Math.round(cx + (r1 - 0.5) * 1.55 * half);
          const ly = Math.round(y1 - 1 - r2 * 3);
          const tw = 0.5 + 0.5 * Math.sin(o.time * (1.4 + r2 * 1.2) + r1 * 9 + (o.seed || 0));
          ctx.globalAlpha = 0.35 + 0.65 * tw;
          ctx.fillStyle = css(o.lightCols[Math.floor(r3 * o.lightCols.length)], 1);
          const sz = o.bigLights ? 2 : 1;
          if (tw > 0.12) ctx.fillRect(lx, ly, sz, sz);
        }
      }
      ctx.globalAlpha = 1;
    }

    if (o.star) {
      const r = o.starR || 2;
      const sx = cx, sy = Math.round(topY + h * 0.02);
      ctx.fillStyle = css(C.gold, 1);
      ctx.fillRect(sx - r, sy - Math.max(1, Math.round(r / 2)), r * 2 + 1, Math.max(2, r));
      ctx.fillRect(sx - Math.max(1, Math.round(r / 2)), sy - r, Math.max(2, r), r * 2 + 1);
      ctx.fillStyle = '#fff7d9';
      ctx.fillRect(sx - 1, sy - 1, 3, 3);
    }
  }
  AN.pineSprite = pine;

  function houseSprite(ctx, scene, hs) {
    const cols = scene.cols, t = scene.time;
    const { x0, top, w, h, roof, cx, wins, door, chimney, seed } = hs;
    const baseY = top + h;
    const snow = cols.roofSnow;
    const snowDeep = mixRgb(snow, cols.snowShade, 0.45);

    // Paredes.
    ctx.fillStyle = '#112c3e';
    ctx.fillRect(x0, top, w, h);
    const shW = Math.max(2, Math.round(w * 0.3));
    ctx.fillStyle = '#0a1d2d';
    ctx.fillRect(x0 + w - shW, top, shW, h);
    ctx.fillStyle = 'rgba(4,14,24,0.28)';
    for (let yy = top + 3; yy < baseY; yy += 3) ctx.fillRect(x0, yy, w, 1);
    // Base de piedra.
    ctx.fillStyle = '#213c4c';
    ctx.fillRect(x0, baseY - 2, w, 2);
    ctx.fillStyle = 'rgba(190,220,228,0.35)';
    for (let xx = x0 + 1; xx < x0 + w; xx += 4) ctx.fillRect(xx, baseY - 2, 1, 1);

    // Ventanas encendidas.
    for (let i = 0; i < wins.length; i++) {
      const wn = wins[i];
      ctx.fillStyle = '#1a1318';
      ctx.fillRect(wn.x - 1, wn.y - 1, wn.w + 2, wn.h + 2);
      const tw = 0.86 + 0.14 * Math.sin(t * 1.15 + wn.seed * 3.1);
      const glow = mixRgb(C.gold, C.cream, 0.28 + 0.25 * tw);
      ctx.fillStyle = css(glow, 1);
      ctx.fillRect(wn.x, wn.y, wn.w, wn.h);
      ctx.fillStyle = 'rgba(255,246,214,0.6)';
      ctx.fillRect(wn.x, wn.y, Math.max(1, wn.w - 1), 1);
      ctx.fillStyle = 'rgba(92,44,22,0.62)';
      ctx.fillRect(wn.x + (wn.w >> 1), wn.y, 1, wn.h);
      ctx.fillRect(wn.x, wn.y + (wn.h >> 1), wn.w, 1);
      ctx.fillStyle = 'rgba(255,244,214,0.85)';
      ctx.fillRect(wn.x - 1, wn.y + wn.h + 1, wn.w + 2, 1);
    }

    // Puerta con corona.
    if (door) {
      ctx.fillStyle = '#190f12';
      ctx.fillRect(door.x - 1, door.y - 1, door.w + 2, door.h + 1);
      ctx.fillStyle = '#472a1d';
      ctx.fillRect(door.x, door.y, door.w, door.h);
      ctx.fillStyle = '#5b3624';
      ctx.fillRect(door.x + 1, door.y + 1, door.w - 2, door.h - 2);
      ctx.fillStyle = css(C.gold, 0.95);
      ctx.fillRect(door.x + door.w - 1, door.y + Math.floor(door.h * 0.55), 1, 1);
      const wy = door.y + 1;
      ctx.fillStyle = '#34c593';
      ctx.fillRect(door.x + 1, wy, 1, 1);
      ctx.fillRect(door.x, wy + 1, 1, 1);
      ctx.fillRect(door.x + 2, wy + 1, 1, 1);
      ctx.fillRect(door.x + 1, wy + 2, 1, 1);
      ctx.fillRect(door.x + 1, wy + 3, 1, 1);
      ctx.fillStyle = css(C.rose, 1);
      ctx.fillRect(door.x + 1, wy + 2, 1, 1);
    }

    // Chimenea (detrás del tejado).
    if (chimney) {
      ctx.fillStyle = '#3b2b37';
      ctx.fillRect(chimney.x, chimney.top, chimney.w, chimney.bottom - chimney.top);
      ctx.fillStyle = '#54394a';
      ctx.fillRect(chimney.x, chimney.top + 2, 1, 2);
      ctx.fillRect(chimney.x + 2, chimney.top + 5, 1, 2);
      ctx.fillStyle = snow;
      ctx.fillRect(chimney.x - 1, chimney.top - 1, chimney.w + 2, 2);
    }

    // Tejado escalonado con nieve.
    const snowK = Math.floor(roof * 0.58);
    for (let k = 0; k < roof; k++) {
      const y = top - roof + k;
      const half = Math.round(((k + 1) / roof) * (w / 2 + 2.5));
      ctx.fillStyle = cols.roofDark;
      ctx.fillRect(cx - half, y, half * 2 + 1, 1);
      if (k <= snowK) {
        ctx.fillStyle = snow;
        ctx.fillRect(cx - half, y, half * 2 + 1, 1);
        ctx.fillStyle = 'rgba(255,255,255,0.4)';
        ctx.fillRect(cx - half, y, Math.max(1, Math.round(half * 0.45)), 1);
      } else if (k === snowK + 1) {
        ctx.fillStyle = snow;
        ctx.fillRect(cx - half, y, Math.min(half, 3), 1);
        ctx.fillRect(cx + half - Math.min(half, 3) + 1, y, Math.min(half, 3), 1);
      } else if (k > snowK + 1) {
        ctx.fillStyle = 'rgba(4,16,27,0.35)';
        ctx.fillRect(cx - half, y, half * 2 + 1, 1);
      }
    }
    // Alero y carámbanos.
    ctx.fillStyle = '#0a1824';
    ctx.fillRect(x0 - 2, top, w + 4, 2);
    ctx.fillStyle = snowDeep;
    ctx.fillRect(x0 - 2, top + 2, w + 4, 1);
    for (let ix = x0; ix < x0 + w; ix += 5) {
      const len = 1 + Math.floor(hash1(ix * 1.3 + seed) * 2);
      ctx.fillStyle = 'rgba(230,246,250,0.8)';
      ctx.fillRect(ix + 1, top + 2, 1, len);
    }

    // Humo.
    if (chimney) {
      for (let p = 0; p < 5; p++) {
        const ph = (t * 0.15 + p / 5 + seed * 0.37) % 1;
        const px = chimney.x + 1 + Math.sin(ph * 5 + seed * 2 + t * 0.3) * 2.2 * ph + ph * 1.5;
        const py = chimney.top - 2 - ph * 13;
        const sz = 1 + Math.floor(ph * 2.2);
        ctx.fillStyle = 'rgba(212,232,238,' + (0.36 * (1 - ph)).toFixed(3) + ')';
        ctx.fillRect(Math.round(px), Math.round(py), sz, sz);
      }
    }
  }

  AN.landVillage = function (scene, l) {
    const geo = scene.geo, cols = scene.cols, vw = scene.vw, vh = scene.vh, t = scene.time;
    const s = geo.s;

    // Pinos lejanos sobre las colinas.
    for (let n = 0; n < 26; n++) {
      const x = Math.round(3 + hash1(n * 7.1 + 2.3) * (vw - 6));
      if (Math.abs(x - geo.cx) < geo.clusterHalf + 9) continue;
      const h = Math.round((5 + hash1(n * 3.7 + 1.1) * 5) * (0.7 + 0.45 * s));
      const by = Math.round((scene.layout.hz + 0.018 + hash1(n * 1.9) * 0.012) * vh);
      pine(l, x, by, h, {
        mid: '#0b2f36', dark: '#08242b', lit: '#12454a',
        snow: css(mixRgb(cols.snowShade, [220, 240, 244], 0.55), 0.9), tiers: 3, slim: 0.36
      });
    }

    // Pinos medianos flanqueando la aldea.
    for (let i = 0; i < 7; i++) {
      const xl = Math.round(geo.cx - geo.clusterHalf - (6 + i * 8.6) * s);
      if (xl < 4) break;
      const hl = Math.round((11 + hash1(i * 5.3 + 1.2) * 6) * s);
      pine(l, xl, geo.baseY + Math.round((hash1(i * 2.1) - 0.5) * 3), hl, {
        mid: '#0d3d3d', dark: '#082c30', lit: '#1a6156', shadow: 'rgba(3,16,24,0.5)',
        snow: css(mixRgb(cols.roofSnow, cols.snowShade, 0.25), 0.95),
        lights: i % 2 === 0 ? 2 : 0, lightCols: LIGHT_COLS, seed: 3 + i, time: t, tiers: 4
      });
    }
    for (let i = 0; i < 7; i++) {
      const xr = Math.round(geo.cx + geo.clusterHalf + (6 + i * 8.6) * s);
      if (xr > vw - 4) break;
      const hr = Math.round((11 + hash1(i * 4.7 + 6.2) * 6) * s);
      pine(l, xr, geo.baseY + Math.round((hash1(i * 3.3 + 2) - 0.5) * 3), hr, {
        mid: '#0d3d3d', dark: '#082c30', lit: '#1a6156', shadow: 'rgba(3,16,24,0.5)',
        snow: css(mixRgb(cols.roofSnow, cols.snowShade, 0.25), 0.95),
        lights: i % 2 === 1 ? 2 : 0, lightCols: LIGHT_COLS, seed: 11 + i, time: t, tiers: 4
      });
    }

    // Casas, de izquierda a derecha.
    for (let i = 0; i < geo.houses.length; i++) houseSprite(l, scene, geo.houses[i]);

    // Gran árbol de la aldea.
    const tr = geo.tree;
    pine(l, tr.x, tr.baseY, tr.h, {
      mid: '#116048', dark: '#0b4038', lit: '#27936a', shadow: 'rgba(3,20,26,0.45)',
      snow: css(mixRgb(cols.roofSnow, [255, 250, 238], 0.3), 0.98),
      lights: 3, lightCols: LIGHT_COLS, seed: tr.seed, time: t,
      tiers: 5, slim: 0.34, star: true, starR: 3, bigLights: true, trunk: '#4a2c1d'
    });

    // Pinos medianos junto a la aldea.
    const mpL = Math.round(geo.cx - geo.clusterHalf - 3.5 * s);
    const mpR = Math.round(geo.cx + geo.clusterHalf + 3.6 * s);
    if (mpL > 4) {
      pine(l, mpL, geo.baseY + 2, Math.round(19 * s), {
        mid: '#0e4a44', dark: '#093330', lit: '#1f7860', shadow: 'rgba(3,16,24,0.5)',
        snow: css(cols.roofSnow, 0.96), lights: 3, lightCols: LIGHT_COLS, seed: 21.4, time: t,
        tiers: 4, bigLights: true
      });
    }
    if (mpR < vw - 3) {
      pine(l, mpR, geo.baseY + 2, Math.round(17 * s), {
        mid: '#0e4a44', dark: '#093330', lit: '#1f7860', shadow: 'rgba(3,16,24,0.5)',
        snow: css(cols.roofSnow, 0.96), lights: 3, lightCols: LIGHT_COLS, seed: 28.9, time: t,
        tiers: 4, bigLights: true
      });
    }

    // Bancos de nieve en primer plano.
    if (geo.fgLeft) bank(l, vw, vh, 'left', Math.round(31 * s), Math.round(15 * s), cols);
    if (geo.fgRight) bank(l, vw, vh, 'right', Math.round(35 * s), Math.round(18 * s), cols);

    // Pinos grandes en primer plano.
    const fgOpts = (seed, slim, lights) => ({
      mid: '#12634f', dark: '#0a443c', lit: '#2b9a73', shadow: 'rgba(2,18,24,0.45)',
      snow: css(mixRgb(cols.roofSnow, [255, 252, 242], 0.35), 0.98),
      lights, lightCols: LIGHT_COLS, seed, time: t, tiers: 6, slim, bigLights: true, trunk: '#4d2f20'
    });
    if (geo.fgLeft) {
      pine(l, Math.round(26 * s), vh + 1, Math.round(21 * s), fgOpts(53.4, 0.32, 0));
      pine(l, Math.round(11 * s), vh + 2, Math.round(38 * s), fgOpts(44.2, 0.32, 4));
    }
    if (geo.fgRight) {
      pine(l, vw - Math.round(27 * s), vh + 1, Math.round(24 * s), fgOpts(50.8, 0.31, 0));
      pine(l, vw - Math.round(10 * s), vh + 2, Math.round(43 * s), fgOpts(31.7, 0.31, 5));
    }

    drawSleigh(scene, l);
    drawSnow(scene, l);
  };

  function bank(ctx, vw, vh, side, span, height, cols) {
    const hi = mixRgb(cols.snowLit, [255, 250, 238], 0.5);
    const base = mixRgb(cols.snowLit, cols.snowShade, 0.22);
    const shadow = mixRgb(cols.snowShade, [8, 30, 48], 0.35);
    for (let i = 0; i < span; i++) {
      const f = i / span;
      const top = vh - Math.round(height * Math.pow(1 - f, 1.7)) - Math.round(Math.sin(f * 11 + (side === 'left' ? 0 : 2)) * 1.1) - 1;
      const x = side === 'left' ? i : vw - 1 - i;
      ctx.fillStyle = css(base, 1);
      ctx.fillRect(x, top, 1, vh - top);
      ctx.fillStyle = css(hi, 0.95);
      ctx.fillRect(x, top, 1, 1);
      if (i % 4 === 0) {
        ctx.fillStyle = 'rgba(255,251,241,0.75)';
        ctx.fillRect(x, top + 1, 1, 1);
      }
      ctx.fillStyle = css(shadow, 0.3);
      ctx.fillRect(x, top + Math.max(2, Math.round((vh - top) * 0.55)), 1, 1);
      if (i % 6 === 2) {
        ctx.fillStyle = css(mixRgb(cols.teal, [230, 246, 250], 0.35), 0.5);
        ctx.fillRect(x, top + Math.round((vh - top) * 0.4), 1, 1);
      }
    }
  }

  function drawSleigh(scene, l) {
    const vw = scene.vw, vh = scene.vh, t = scene.time, L = scene.layout;
    const p = ((t * 0.0125 + 0.12) % 1.25) - 0.12;
    if (p < -0.07 || p > 1.09) return;
    const sx = Math.round(p * vw + 18);
    const sy = Math.round((0.115 + 0.022 * Math.sin(p * 7 + t * 0.35) + 0.008 * Math.sin(t * 0.9) + L.auroraShift * 0.25) * vh);
    const px = (x, y, w, h) => l.fillRect(sx + Math.round(x), sy + Math.round(y), w || 1, h || 1);
    const warm = 'rgba(255,231,174,0.95)';
    const dim = 'rgba(222,184,122,0.88)';

    // Estela de chispas detrás del trineo.
    for (let i = 0; i < 9; i++) {
      const tw = 0.5 + 0.5 * Math.sin(t * 2.1 + i * 1.9);
      if (tw < 0.3) continue;
      l.fillStyle = 'rgba(255,232,166,' + (0.18 + 0.45 * tw).toFixed(3) + ')';
      px(-11 - i * 3.4 - (i % 2), -2 + Math.sin(i * 2.1 + t * 0.8) * 2.2 + (i % 3), 1, 1);
    }

    // Renos.
    l.fillStyle = warm;
    for (let k = 0; k < 4; k++) {
      const ox = 9 + k * 5;
      px(ox, -2, 3, 2);
      px(ox + 2, -4, 1, 2);
      px(ox + 3, -4, 1, 1);
      px(ox + 1, -5, 1, 1);
      px(ox + 2, -5, 1, 1);
      px(ox, 0, 1, 1);
      px(ox + 2, 0, 1, 1);
    }
    l.fillStyle = dim;
    for (let k = 0; k < 3; k++) px(9 + k * 5 + 4, -1, 2, 1);

    // Trineo.
    l.fillStyle = warm;
    px(-6, -1, 13, 1);
    px(6, -2, 1, 1);
    px(-7, 0, 1, 1);
    px(-4, -3, 8, 2);
    px(-5, -4, 2, 2);
    px(4, -4, 1, 1);
    l.fillStyle = dim;
    px(-5, -5, 2, 1);
    // Santa y su gorro.
    l.fillStyle = warm;
    px(-2, -5, 2, 2);
    l.fillStyle = '#ff5f7d';
    px(-2, -6, 2, 1);
    px(-1, -7, 1, 1);
    l.fillStyle = '#fff6e4';
    px(-2, -4, 2, 1);
    // Farolillo.
    l.fillStyle = 'rgba(255,244,180,' + (0.78 + 0.22 * Math.sin(t * 3.1)).toFixed(3) + ')';
    px(5, -3, 1, 1);
  }

  function drawSnow(scene, l) {
    const ps = scene.particles;
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i];
      l.globalAlpha = clamp(p.alpha, 0.18, 0.94);
      l.fillStyle = p.size > 1 ? '#f6fcff' : '#dcefff';
      l.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }
    l.globalAlpha = 1;
  }
})();
