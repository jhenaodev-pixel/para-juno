/* Aurora Noel — motor de la escena: cielo, aurora ASCII, lago y composición. */
(function () {
  'use strict';
  const AN = window.AuroraNoel;
  const { TAU, clamp, lerp, smoothstep, mixRgb, shadeRgb, css, hash1, hash2, sampleStops, lerpStops } = AN;

  /* Tres cortinas: principal, baja y alta. La x va de 0 a 1; u mide la altura dentro de la cortina. */
  const RIBBONS = [
    { kind: 'main', base: 0.335, tilt: -0.040, h: 0.285, strength: 1.0, cs: 0.0, seed: 1.3 },
    { kind: 'low', base: 0.502, tilt: 0.030, h: 0.172, strength: 0.74, cs: 0.22, seed: 4.1 },
    { kind: 'high', base: 0.205, tilt: -0.060, h: 0.135, strength: 0.42, cs: 0.42, seed: 7.7 }
  ];

  class Scene {
    constructor(canvas, opts) {
      opts = opts || {};
      this.canvas = canvas;
      this.mode = opts.mode || 'hero';
      this.isExport = !!opts.exportMode;
      this.showWish = opts.showWish !== undefined ? opts.showWish : this.mode === 'postal';
      this.postalMarks = this.mode === 'postal';
      this.ctx = canvas.getContext('2d', { alpha: false });
      this.land = document.createElement('canvas');
      this.lctx = this.land.getContext('2d');
      this.glow = document.createElement('canvas');
      this.gctx = null;
      this.supportsFilter = 'filter' in this.ctx;

      const init = opts.initial || {};
      this.palette = init.palette && AN.PALETTES[init.palette] ? init.palette : 'bosque';
      this.stops = AN.PALETTES[this.palette].stops.map((c) => c.slice());
      this.fromStops = this.stops.map((c) => c.slice());
      this.toStops = this.stops.map((c) => c.slice());
      this.paletteT = 1;
      this.wind = init.wind !== undefined ? clamp(init.wind, 0, 1) : 0.62;
      this.windCur = this.wind;
      this.wish = init.wish || 'Quédate esta noche';
      this.time = opts.time !== undefined ? opts.time : (this.mode === 'hero' ? 8.2 : 11.6);
      this.pulse = 0;
      this.burst = 0;
      this.par = { x: 0, y: 0, tx: 0, ty: 0 };
      this.atlas = null;
      this.atlasKey = '';
      this.cols = {};
      this.sample = { i: 0, u: 0, rib: 0, ct: 0, r: 0, g: 0, b: 0 };
      this._tmp = [0, 0, 0];
      this._tmp2 = [0, 0, 0];
    }

    resize(w, h, scale) {
      w = Math.max(120, Math.round(w));
      h = Math.max(120, Math.round(h));
      scale = scale || 1;
      this.W = w;
      this.H = h;
      this.S = scale;
      this.PW = Math.max(1, Math.round(w * scale));
      this.PH = Math.max(1, Math.round(h * scale));
      this.canvas.width = this.PW;
      this.canvas.height = this.PH;
      this.ctx = this.canvas.getContext('2d', { alpha: false });
      this.supportsFilter = 'filter' in this.ctx;

      this.mobile = w < 640;
      this.B = w >= 1180 ? 4 : w >= 680 ? 3 : 2;
      this.Bpx = this.B * scale;
      this.vw = Math.ceil(w / this.B);
      this.vh = Math.ceil(h / this.B);
      this.land.width = this.vw;
      this.land.height = this.vh;
      this.lctx = this.land.getContext('2d');

      this.layout = {
        hz: this.mode === 'postal' ? 0.692 : this.mobile ? 0.672 : 0.705,
        auroraShift: this.mode === 'hero' && this.mobile ? 0.085 : 0,
        auroraScale: this.mobile ? 0.93 : 1,
        wishY: this.mode === 'postal' ? 0.556 : 0.575,
        villageCx: this.mode === 'postal' ? 0.62 : this.mobile ? 0.555 : 0.69
      };
      this.layout.shoreN = this.layout.hz + 0.062;

      const gw = w > h ? 148 : 100;
      this.gw = gw;
      this.gh = Math.max(48, Math.round((gw * h) / w));
      this.glow.width = this.gw;
      this.glow.height = this.gh;
      this.gctx = this.glow.getContext('2d', { willReadFrequently: true });
      this.glowData = null;

      // Celdas ASCII: más pequeñas en móvil, algo mayores en pantallas grandes.
      this.cellW = w < 560 ? 9.5 : w > 1100 ? 13 : 11;
      this.cellH = w < 560 ? 12.5 : w > 1100 ? 16 : 14;
      this.colsN = Math.ceil(w / this.cellW) + 1;
      this.rowsN = Math.ceil(h / this.cellH) + 1;
      this.atlas = null;
      this.atlasKey = '';

      this.makeStars();
      this.makeParticles();
      this.geo = null;
    }

    makeStars() {
      const rnd = AN.rng(9137 + Math.round(this.W));
      const stars = [];
      const n = Math.round((this.W * this.H) / 9000);
      const B = this.B;
      for (let i = 0; i < n; i++) {
        const x = Math.floor(rnd() * (this.W / B)) * B;
        const y = Math.floor(rnd() * (this.H * 0.6 / B)) * B;
        const r = rnd();
        stars.push({
          x, y,
          s: r > 0.9 ? 2 : 1,
          phase: rnd() * TAU,
          speed: 0.5 + rnd() * 1.5,
          cross: r > 0.972,
          tint: r > 0.88 ? 1 : r > 0.74 ? 2 : 0
        });
      }
      this.stars = stars;
    }

    makeParticles() {
      const n = clamp(Math.round(this.vw * (this.mode === 'postal' ? 0.125 : 0.15) * (this.vh / 200)), 20, 88);
      const rnd = AN.rng(4411 + this.vw * 3 + this.vh);
      const p = [];
      for (let i = 0; i < n; i++) {
        const layer = 0.4 + rnd() * 1.1;
        p.push({
          x: rnd() * this.vw,
          y: rnd() * this.vh,
          layer,
          vy: (5.2 + layer * 6.4) * (0.8 + rnd() * 0.4),
          vx: (rnd() - 0.5) * 4,
          phase: rnd() * TAU,
          size: layer > 1.36 ? 2 : 1,
          alpha: 0.24 + layer * 0.27,
          bx: (rnd() - 0.5) * 54,
          by: -10 - rnd() * 40
        });
      }
      this.particles = p;
    }

    setPalette(key) {
      if (!AN.PALETTES[key] || key === this.palette) return;
      this.fromStops = (this.paletteT >= 1 ? this.stops : this.fromStops).map((c) => c.slice());
      this.palette = key;
      this.toStops = AN.PALETTES[key].stops.map((c) => c.slice());
      this.paletteT = 0;
    }

    setWind(v) { this.wind = clamp(v, 0, 1); }

    /* Completa al instante una transición de paleta (útil con la animación en pausa). */
    finishPalette() {
      this.stops = this.toStops.map((c) => c.slice());
      this.fromStops = this.stops.map((c) => c.slice());
      this.paletteT = 1;
      this.windCur = this.wind;
    }
    setWish(text, pulse) {
      this.wish = (text || '').trim() || 'Quédate esta noche';
      if (pulse) { this.pulse = 1; this.burst = Math.max(this.burst, 0.55); }
    }
    setPointer(nx, ny) { this.par.tx = clamp(nx, -1, 1); this.par.ty = clamp(ny, -1, 1); }

    shakeSnow() {
      this.burst = 1;
      this.pulse = Math.max(this.pulse, 0.7);
    }

    step(dt) {
      dt = Math.min(dt, 0.05);
      this.paletteT = Math.min(1, this.paletteT + dt / 0.85);
      const e = smoothstep(0, 1, this.paletteT);
      for (let i = 0; i < 5; i++) {
        const a = this.fromStops[i], b = this.toStops[i], c = this.stops[i];
        c[0] = lerp(a[0], b[0], e); c[1] = lerp(a[1], b[1], e); c[2] = lerp(a[2], b[2], e);
      }
      this.windCur += (this.wind - this.windCur) * Math.min(1, dt * 3);
      this.time += dt * (0.42 + this.windCur * 1.02);
      this.pulse *= Math.exp(-dt * 1.35);
      const k = Math.min(1, dt * 2.6);
      this.burst *= Math.exp(-dt * 1.55);
      this.par.x += (this.par.tx - this.par.x) * k;
      this.par.y += (this.par.ty - this.par.y) * k;
      this.updateParticles(dt);
    }

    updateParticles(dt) {
      const vw = this.vw, vh = this.vh, wind = this.windCur, burst = this.burst;
      const drift = 3 + wind * 14;
      for (const p of this.particles) {
        p.y += (p.vy * (0.72 + wind * 0.55) + p.by * burst * 4.2) * dt;
        p.x += (p.vx + drift + Math.sin(this.time * 0.9 + p.phase) * (4 + wind * 9) + p.bx * burst * 2.6) * dt;
        if (p.y > vh + 3) { p.y = -3 - (p.size + 1); p.x = hash1(p.phase * 9.1 + this.time * 0.13) * vw; }
        if (p.y < -vh * 0.75) p.y = -4;
        if (p.x > vw + 3) p.x = -3;
        if (p.x < -3) p.x = vw + 3;
      }
    }

    /* Color base de la paleta actual para paisaje, UI y resaltados. */
    computeColors() {
      const s = this.stops;
      this.cols = {
        lime: s[0], green: s[1], teal: s[2], cyan: s[3], rose: s[4],
        snowLit: mixRgb([246, 238, 220], s[2], 0.18),
        snowShade: mixRgb([118, 132, 148], s[3], 0.16),
        snowWarm: mixRgb([244, 232, 210], s[1], 0.14),
        iceDeep: mixRgb([10, 26, 22], s[3], 0.10),
        pineDark: mixRgb([8, 34, 26], s[2], 0.08),
        pineMid: [16, 62, 44],
        pineLit: mixRgb([44, 118, 82], s[1], 0.18),
        roofDark: [34, 36, 38],
        roofSnow: mixRgb([250, 244, 230], s[2], 0.14)
      };
    }

    /* Evalúa las tres cortinas en un punto normalizado. */
    sampleAurora(nx, ny, t) {
      const L = this.layout;
      const out = this.sample;
      let total = 0, sr = 0, sg = 0, sb = 0, sw = 0;
      let bestI = 0, bestU = 0, bestRib = RIBBONS[0], bestCt = 0;
      const windS = 0.84 + this.windCur * 0.36 + this.pulse * 0.22;
      const hs = L.auroraScale * (0.95 + 0.10 * this.windCur);

      for (let ri = 0; ri < RIBBONS.length; ri++) {
        const r = RIBBONS[ri];
        let env;
        if (r.kind === 'main') {
          env = (0.5 + 0.5 * Math.pow(Math.sin(Math.PI * clamp(nx, 0, 1)), 0.4)) *
                (0.8 + 0.2 * Math.sin(nx * 8.5 + t * 0.055 + 1.1));
        } else if (r.kind === 'low') {
          env = (smoothstep(0.02, 0.22, nx) * (1 - smoothstep(0.84, 1.0, nx))) *
                (0.68 + 0.32 * Math.sin(nx * 5.2 - t * 0.07 + 2.2));
        } else {
          env = (smoothstep(0.08, 0.34, nx) * (1 - smoothstep(0.76, 0.98, nx))) *
                (0.7 + 0.3 * Math.sin(nx * 4.3 + t * 0.05 + 0.7));
        }
        if (env <= 0.004) continue;

        let yc = r.base + L.auroraShift + r.tilt * (nx - 0.5);
        if (r.kind === 'main') {
          yc += 0.050 * Math.sin(nx * 2.35 + t * 0.060 + 0.2) +
                0.030 * Math.sin(nx * 5.4 + t * 0.100 + 1.3) +
                0.013 * Math.sin(nx * 10.6 + t * 0.145 + 0.4);
        } else if (r.kind === 'low') {
          yc += 0.058 * Math.sin(nx * 2.65 - t * 0.075 + 2.1) +
                0.026 * Math.sin(nx * 6.1 - t * 0.115 + 0.6);
        } else {
          yc += 0.038 * Math.sin(nx * 1.85 + t * 0.055 + 4.0) +
                0.018 * Math.sin(nx * 4.8 + t * 0.095 + 1.0);
        }
        const h = r.h * hs * (0.88 + 0.16 * Math.sin(nx * 3.1 + t * 0.04 + r.seed));
        const u = (yc - ny) / h;
        if (u < -0.085 || u > 1.03) continue;

        let up;
        if (u < 0) up = Math.exp(u * 36);
        else up = Math.exp(-u * 2.05) * (1 - smoothstep(0.9, 1.04, u)) + 0.34 * Math.exp(-Math.pow(u / 0.075, 2));

        const ray = 0.62 + 0.28 * Math.sin(nx * (46 + r.seed * 3) + r.seed * 2 + 1.9 * Math.sin(t * 0.2 + r.seed)) *
                    Math.sin(nx * 19 + r.seed - t * 0.13) +
                    0.2 * Math.sin(nx * 96 + r.seed * 4 - t * 0.3 + ny * 3.0);
        let I = 1.3 * up * Math.max(0.08, ray) * env * r.strength * windS;
        I *= 0.87 + 0.13 * Math.sin(nx * 7.5 - t * 0.09 + r.seed * 1.7 + ny * 4);
        if (I <= 0.0005) continue;

        const ct = clamp(0.02 + Math.max(0, u) * 0.93 + r.cs + 0.1 * Math.sin(nx * 6.5 + ny * 5 + t * 0.06 + r.seed), 0, 1);
        const c = sampleStops(this.stops, ct, this._tmp);
        const w = Math.pow(I, 1.45);
        sr += c[0] * w; sg += c[1] * w; sb += c[2] * w; sw += w;
        total += I;
        if (I > bestI) { bestI = I; bestU = u; bestRib = r; bestCt = ct; }
      }

      if (sw > 0) {
        const inv = 1 / sw;
        out.r = sr * inv; out.g = sg * inv; out.b = sb * inv;
      } else { out.r = out.g = out.b = 0; }
      out.i = total; out.u = bestU; out.rib = bestRib; out.ct = bestCt;
      return out;
    }

    /* Fondo: cielo, estrellas, lago base. */
    drawBackground() {
      const ctx = this.ctx, W = this.W, H = this.H, S = this.S, L = this.layout, t = this.time;
      ctx.setTransform(S, 0, 0, S, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.filter = 'none';

      const sky = ctx.createLinearGradient(0, 0, 0, H * (L.shoreN + 0.02));
      sky.addColorStop(0, '#030f0b');
      sky.addColorStop(0.42, '#071b13');
      sky.addColorStop(0.78, '#0d2a1d');
      sky.addColorStop(1, '#143826');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      // Lago: base opaca bajo la orilla.
      const lake = ctx.createLinearGradient(0, H * L.shoreN, 0, H);
      lake.addColorStop(0, '#143a2a');
      lake.addColorStop(0.45, '#0b241b');
      lake.addColorStop(1, '#04100c');
      ctx.fillStyle = lake;
      ctx.fillRect(0, H * L.shoreN, W, H * (1 - L.shoreN) + 1);

      // Estrellas en bloques de píxel.
      const B = this.B;
      const stars = this.stars;
      for (let i = 0; i < stars.length; i++) {
        const st = stars[i];
        if (st.y > H * (L.hz - 0.04)) continue;
        const tw = 0.58 + 0.42 * Math.sin(t * st.speed + st.phase);
        const a = clamp(0.28 + tw * 0.62, 0, 1);
        ctx.fillStyle = st.tint === 0 ? 'rgba(255,244,220,' + a + ')' : st.tint === 1 ? 'rgba(255,214,120,' + (a * 0.95) + ')' : 'rgba(170,236,200,' + a + ')';
        ctx.fillRect(st.x, st.y, st.s * B, st.s * B);
        if (st.cross) {
          ctx.globalAlpha = a * 0.42;
          ctx.fillRect(st.x - 2 * B, st.y + (st.s * B) / 2 - B / 2, B, B);
          ctx.fillRect(st.x + st.s * B + B, st.y + (st.s * B) / 2 - B / 2, B, B);
          ctx.globalAlpha = 1;
        }
      }
      // Línea de luz muy tenue en el horizonte.
      const hzGlow = ctx.createLinearGradient(0, H * L.hz - 0.09 * H, 0, H * L.hz + 0.02 * H);
      hzGlow.addColorStop(0, 'rgba(255,206,120,0)');
      hzGlow.addColorStop(1, css(mixRgb([255, 206, 120], this.cols.teal, 0.45), 0.13));
      ctx.fillStyle = hzGlow;
      ctx.fillRect(0, H * L.hz - 0.09 * H, W, 0.11 * H);
    }

    /* Búfer de resplandor de baja resolución + halos cálidos de ventanas. */
    drawGlow() {
      const gw = this.gw, gh = this.gh, g = this.gctx, t = this.time;
      const img = g.createImageData(gw, gh);
      const data = img.data;
      const L = this.layout;
      const top = 0.02, bottom = Math.min(1, L.hz + 0.02);
      const parX = this.par.x * 0.03, parY = this.par.y * 0.018;
      let p = 0;
      for (let y = 0; y < gh; y++) {
        const ny = (y + 0.5) / gh;
        for (let x = 0; x < gw; x++, p += 4) {
          if (ny < top || ny > bottom) continue;
          const nx = (x + 0.5) / gw;
          const sm = this.sampleAurora(nx + parX, ny + parY, t);
          if (sm.i < 0.035) continue;
          const a = clamp(sm.i * 0.62, 0, 0.88);
          data[p] = sm.r; data[p + 1] = sm.g; data[p + 2] = sm.b; data[p + 3] = a * 255;
        }
      }
      g.putImageData(img, 0, 0);

      // Halos de ventanas y estrella del árbol.
      g.globalCompositeOperation = 'lighter';
      const geo = this.geo;
      if (geo) {
        const rBase = Math.max(gw, gh) * 0.058;
        for (let i = 0; i < geo.lights.length; i++) {
          const li = geo.lights[i];
          const gx = li.x * gw, gy = li.y * gh, r = rBase * (li.r || 1);
          const grd = g.createRadialGradient(gx, gy, 0, gx, gy, r);
          if (li.cool) {
            grd.addColorStop(0, 'rgba(140,236,180,0.42)');
            grd.addColorStop(0.45, 'rgba(80,190,130,0.13)');
            grd.addColorStop(1, 'rgba(60,160,110,0)');
          } else {
            grd.addColorStop(0, 'rgba(255,204,120,0.72)');
            grd.addColorStop(0.4, 'rgba(255,158,72,0.2)');
            grd.addColorStop(1, 'rgba(255,140,50,0)');
          }
          g.fillStyle = grd;
          g.fillRect(gx - r * 1.4, gy - r * 1.4, r * 2.8, r * 2.8);
        }
      }
      g.globalCompositeOperation = 'source-over';
      this.glowData = g.getImageData(0, 0, gw, gh).data;
    }

    drawGlowToMain() {
      const ctx = this.ctx;
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = 0.96;
      ctx.imageSmoothingEnabled = true;
      if (this.supportsFilter) ctx.filter = 'blur(' + Math.round(13 * this.S) + 'px)';
      ctx.drawImage(this.glow, 0, 0, this.PW, this.PH);
      ctx.restore();
    }

    /* Aurora en caracteres: cada celda elige glifo, nivel de color y opacidad. */
    drawAurora() {
      const ctx = this.ctx, W = this.W, H = this.H, S = this.S, t = this.time;
      const key = AN.paletteKey(this.stops);
      if (!this.atlas || this.atlasKey !== key) {
        this.atlas = AN.makeAtlas(S, this.cellW, this.cellH, this.stops);
        this.atlasKey = key;
      }
      const at = this.atlas;
      const cw = this.cellW, ch = this.cellH, cols = this.colsN, rows = this.rowsN;
      const L = this.layout;
      const limitY = L.hz - 0.004;
      const parX = this.par.x * 0.03, parY = this.par.y * 0.018;
      const B = this.B;
      let lit = 0;

      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.globalCompositeOperation = 'source-over';

      for (let r = 0; r < rows; r++) {
        const ny = ((r + 0.5) * ch) / H + parY;
        if (ny > limitY || ny < 0.015) continue;
        const sy = Math.round(r * ch * S);
        if (sy > this.PH) break;
        for (let c = 0; c < cols; c++) {
          const nx = ((c + 0.5) * cw) / W + parX;
          if (nx < -0.02) continue;
          const sm = this.sampleAurora(nx, ny, t);
          const I = sm.i;
          if (I < 0.105) continue;
          const u = sm.u;
          const rnd = hash2(c + 17, r * 3 + 5);
          const rnd2 = hash2(c * 5 + r, r - c * 3 + 11);
          const flick = 0.5 + 0.5 * Math.sin(t * 0.62 + rnd * TAU * 2.2);
          let gch, row, alpha;

          if (rnd2 > 0.974 && I > 0.52 && u > 0.08 && u < 0.86) {
            gch = rnd > 0.45 ? '*' : '+';
            row = u > 0.4 ? (rnd > 0.7 ? 16 : 17) : (rnd > 0.5 ? 17 : 16);
            alpha = clamp(0.62 + 0.34 * flick, 0, 1);
          } else {
            if (u < 0.075 && I > 0.2) {
              gch = rnd2 < 0.7 ? '~' : rnd2 < 0.86 ? '=' : '-';
              alpha = clamp((I - 0.06) * 1.65, 0.22, 0.98);
            } else if (u > 0.54) {
              const q = rnd2 + (flick - 0.5) * 0.16;
              if (q < 0.46) gch = '|';
              else if (q < 0.65) gch = ':';
              else if (q < 0.8) gch = '.';
              else if (q < 0.9) gch = "'";
              else gch = ';';
              alpha = clamp((I - 0.055) * 1.5, 0.16, 0.86) * (0.74 + 0.26 * flick);
            } else if (rnd2 < 0.28) {
              gch = '|';
              alpha = clamp((I - 0.05) * 1.4, 0.22, 0.93);
            } else {
              const v = clamp(I * 0.6 + (rnd - 0.5) * 0.24 + (flick - 0.5) * 0.08, 0, 1);
              gch = AN.RAMP[clamp(Math.round(v * (AN.RAMP.length - 1)), 0, AN.RAMP.length - 1)];
              alpha = clamp((I - 0.065) * 1.75, 0.2, 0.98);
            }
            row = Math.round(clamp(sm.ct + (rnd - 0.5) * 0.12, 0, 1) * 15);
          }

          const gx = AN.GLYPH_INDEX[gch];
          if (gx === undefined || gx === 0) continue;
          const dx = Math.round(c * cw * S), dy = sy;
          ctx.globalAlpha = alpha;
          ctx.drawImage(at.canvas, gx * at.tileW, row * at.tileH, at.tileW, at.tileH, dx, dy, at.tileW, at.tileH);
          lit++;
        }
      }
      ctx.restore();
      this.litCells = lit;
    }

    /* Reflejos del cielo y de las ventanas sobre el lago, en bloques de píxel. */
    drawReflections() {
      const ctx = this.ctx, W = this.W, H = this.H, S = this.S, B = this.B, Bpx = this.Bpx;
      const L = this.layout, t = this.time, gw = this.gw, gh = this.gh, gd = this.glowData;
      if (!gd) return;
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      const y0 = Math.ceil((L.shoreN * H) / B) * B;
      const lakeH = Math.max(1, H - y0);
      const pitch = B * 6, dash = B * 3;
      let rowIdx = 0;

      // 1) Aurora reflejada: cada franja del lago mira a una altura del cielo.
      for (let y = y0; y < H + B; y += B, rowIdx++) {
        const depth = clamp((y - y0) / lakeH, 0, 1);
        const reflNy = clamp(L.shoreN - 0.035 - Math.pow(depth, 0.8) * 0.42, 0, 1);
        const gy = Math.min(gh - 1, Math.max(0, Math.floor(reflNy * gh)));
        const wave = Math.sin(y * 0.055 + t * 1.25) * B * 2.2 + Math.sin(y * 0.14 - t * 0.85) * B * 0.9;
        const offset = (rowIdx % 2) * (pitch / 2);
        const rowGap = rowIdx % 8 === 4 ? 0.35 : 1;
        for (let x = -pitch + offset; x < W + pitch; x += pitch) {
          const sx = x + wave + Math.sin(rowIdx * 0.7 + x * 0.011 + t * 0.9) * B * 0.9;
          const nx = clamp((sx + dash / 2) / W, 0, 1);
          const gx = Math.min(gw - 1, Math.floor(nx * gw));
          const p = (gy * gw + gx) * 4;
          const a = gd[p + 3] / 255;
          if (a < 0.04) continue;
          const aOut = clamp(a * 2.2 * (1 - depth * 0.3) * rowGap, 0, 0.72);
          ctx.fillStyle = 'rgba(' + gd[p] + ',' + gd[p + 1] + ',' + gd[p + 2] + ',' + aOut.toFixed(3) + ')';
          const dx = Math.round(sx / B) * Bpx;
          ctx.fillRect(dx, Math.round(y / B) * Bpx, dash * S, (rowGap < 1 ? B * 0.5 : B) * S);
        }
      }

      // 2) Reflejos cálidos de ventanas, árbol y hogar.
      const geo = this.geo;
      if (geo) {
        const vw = this.vw;
        const yb0 = Math.ceil((L.shoreN + 0.004) * H / B);
        const maxK = Math.max(4, Math.floor(((H - L.shoreN * H) / B) * 0.62));
        for (let i = 0; i < geo.lights.length; i++) {
          const li = geo.lights[i];
          if (li.cool) continue;
          const c0 = Math.round(li.x * vw);
          const wide = li.r > 1.3;
          for (let k = 0; k < maxK; k++) {
            const yb = yb0 + k;
            const decay = Math.exp(-k * 0.12);
            if (decay < 0.06) break;
            const wob = Math.round((Math.sin(yb * 0.62 + t * 1.55 + c0 * 0.7) * (0.45 + k * 0.085) +
                                    Math.sin(yb * 0.21 - t * 0.9 + c0 * 0.3) * 0.55) * (wide ? 0.55 : 1));
            const phase = hash2(k * 1.7 + c0 * 0.31, i * 3.3 + 0.7);
            const gap = ((k + Math.floor(t * 1.6 + phase * 3)) % 5 === 0);
            const a = decay * (gap ? 0.32 : 1) * (wide ? 0.32 : 0.64);
            const col = li.gold ? AN.CEL.gold : AN.CEL.warm;
            ctx.fillStyle = css(col, a);
            const bx = wide ? c0 + wob - 1 : c0 + wob;
            ctx.fillRect(bx * Bpx, yb * Bpx, (wide ? 3 : 1) * Bpx, Bpx);
            if (wide && !gap) {
              ctx.fillStyle = css(AN.CEL.cream, a * 0.55);
              ctx.fillRect((bx + 1) * Bpx, yb * Bpx, Bpx, Bpx);
            }
          }
        }
      }
      ctx.restore();
    }

    render() {
      if (!this.W) return;
      this.computeColors();
      this.geo = this.buildGeo();
      this.drawBackground();
      this.drawGlow();
      this.drawGlowToMain();
      this.drawAurora();
      this.drawReflections();
      if (AN.drawLandscape) AN.drawLandscape(this);
      if (this.showWish && AN.drawWish) AN.drawWish(this);
      if (this.postalMarks && AN.drawPostalMarks) AN.drawPostalMarks(this);
    }
  }

  AN.Scene = Scene;
})();
