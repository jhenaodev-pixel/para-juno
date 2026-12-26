/* Aurora Noel — árbol de Navidad en ASCII con estrella y regalos de píxeles. */
(function () {
  'use strict';
  const AN = window.AuroraNoel;
  const { clamp, lerp, smoothstep, mixRgb, css, hash1, hash2, TAU } = AN;
  const C = AN.CEL;

  class TreeScene {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.time = 2.4;
      this.palette = 'bosque';
      this.stops = AN.PALETTES.bosque.stops.map((c) => c.slice());
      this.fromStops = this.stops.map((c) => c.slice());
      this.toStops = this.stops.map((c) => c.slice());
      this.paletteT = 1;
      this.px = { x: 0, y: 0, tx: 0, ty: 0 };
      this.shake = 0;
      this.flakes = [];
      this.W = 0;
      this.H = 0;
    }

    resize(w, h, scale) {
      w = Math.max(160, Math.round(w));
      h = Math.max(140, Math.round(h));
      scale = scale || 1;
      this.W = w; this.H = h; this.S = scale;
      this.PW = Math.max(1, Math.round(w * scale));
      this.PH = Math.max(1, Math.round(h * scale));
      this.canvas.width = this.PW;
      this.canvas.height = this.PH;
      this.ctx = this.canvas.getContext('2d');

      this.cellW = clamp(w / 48, 8.6, 12.6);
      this.cellH = this.cellW * 1.2;
      this.cols = Math.floor(w / this.cellW);
      this.rows = Math.floor(h / this.cellH);
      const rows = this.rows, cols = this.cols;
      this.mid = (cols - 1) / 2;
      this.maxHalf = Math.max(14, Math.round(cols * 0.35));
      this.topR = Math.max(4, Math.round(rows * 0.17));
      this.botR = Math.round(rows * 0.72);
      this.trunkBot = this.botR + Math.max(2, Math.round(rows * 0.07));
      this.groundR = Math.min(rows - 2, this.trunkBot + 1);
      this.tiers = [
        { y0: 0.0, y1: 0.36, f: 0.46 },
        { y0: 0.22, y1: 0.57, f: 0.66 },
        { y0: 0.44, y1: 0.79, f: 0.84 },
        { y0: 0.65, y1: 1.0, f: 1.0 }
      ];
      this.buildOrnaments();
      this.makeFlakes();
    }

    buildOrnaments() {
      const orn = new Map();
      const Hf = this.botR - this.topR;
      const cols = [C.gold, C.rose, C.snow, C.gold, C.cream, C.warm];
      for (let t = 0; t < this.tiers.length; t++) {
        const tr = this.tiers[t];
        const n = 3 + (t > 1 ? 1 : 0);
        for (let k = 0; k < n; k++) {
          const a = hash1(t * 9.1 + k * 3.7 + 1.2);
          const b = hash1(t * 4.3 + k * 8.1 + 5.6);
          const r = Math.round(this.topR + Hf * lerp(tr.y0 + 0.32 * (tr.y1 - tr.y0), tr.y0 + 0.86 * (tr.y1 - tr.y0), a));
          const halfAt = this.maxHalf * tr.f * lerp(0.38, 0.82, (r / Hf - tr.y0) / (tr.y1 - tr.y0 + 0.0001));
          const c = Math.round(this.mid + (b - 0.5) * 1.55 * Math.max(3, halfAt));
          orn.set(r + ',' + c, { col: cols[(t * 2 + k) % cols.length], phase: hash1(t * 2.2 + k * 5.1) * TAU, big: k % 2 === 0 });
        }
      }
      this.ornaments = orn;
    }

    makeFlakes() {
      const n = clamp(Math.round(this.W / 16), 18, 46);
      const rnd = AN.rng(731);
      this.flakes = [];
      for (let i = 0; i < n; i++) {
        this.flakes.push({
          x: rnd() * this.W, y: rnd() * this.H, v: 8 + rnd() * 16, ph: rnd() * TAU,
          s: rnd() > 0.7 ? 2 : 1, a: 0.25 + rnd() * 0.5
        });
      }
    }

    setPalette(key) {
      if (!AN.PALETTES[key] || key === this.palette) return;
      this.fromStops = (this.paletteT >= 1 ? this.stops : this.fromStops).map((c) => c.slice());
      this.palette = key;
      this.toStops = AN.PALETTES[key].stops.map((c) => c.slice());
      this.paletteT = 0;
    }

    setPointer(nx, ny) { this.px.tx = clamp(nx, -1, 1); this.px.ty = clamp(ny, -1, 1); }
    shakeTree() { this.shake = 1; }
    finishPalette() {
      this.stops = this.toStops.map((c) => c.slice());
      this.fromStops = this.stops.map((c) => c.slice());
      this.paletteT = 1;
    }

    step(dt) {
      dt = Math.min(dt, 0.05);
      this.time += dt;
      this.shake *= Math.exp(-dt * 1.7);
      this.paletteT = Math.min(1, this.paletteT + dt / 0.85);
      const e = smoothstep(0, 1, this.paletteT);
      for (let i = 0; i < 5; i++) {
        const a = this.fromStops[i], b = this.toStops[i], c = this.stops[i];
        c[0] = lerp(a[0], b[0], e); c[1] = lerp(a[1], b[1], e); c[2] = lerp(a[2], b[2], e);
      }
      const k = Math.min(1, dt * 4);
      this.px.x += (this.px.tx - this.px.x) * k;
      this.px.y += (this.px.ty - this.px.y) * k;
      for (let i = 0; i < this.flakes.length; i++) {
        const f = this.flakes[i];
        f.y += f.v * dt;
        f.x += Math.sin(this.time * 0.8 + f.ph) * 7 * dt + this.shake * 12 * dt;
        if (f.y > this.H + 2) { f.y = -2; f.x = hash1(f.ph * 3.3 + this.time * 0.2) * this.W; }
        if (f.x < -3) f.x = this.W + 2;
        if (f.x > this.W + 3) f.x = -2;
      }
    }

    /* Devuelve el carácter y color de una celda del follaje, o null. */
    foliageAt(r, c) {
      const Hf = this.botR - this.topR;
      const v = (r - this.topR) / Hf;
      let hit = null;
      for (let t = 0; t < this.tiers.length; t++) {
        const tr = this.tiers[t];
        if (v < tr.y0 || v > tr.y1) continue;
        const u = (v - tr.y0) / (tr.y1 - tr.y0);
        const half = this.maxHalf * tr.f * (0.16 + 0.84 * Math.pow(u, 0.92));
        const d = c - this.mid;
        const jag = (hash1(r * 5.1 + t * 3.3) - 0.5) * 0.9;
        if (Math.abs(d) <= half + jag * (u > 0.55 ? 1 : 0.2)) hit = { t, u, half, d };
      }
      return hit;
    }

    render() {
      const ctx = this.ctx, W = this.W, H = this.H, S = this.S, t = this.time;
      const cw = this.cellW, ch = this.cellH, cols = this.cols, rows = this.rows, mid = this.mid;
      const st = this.stops, px = this.px.x;
      ctx.setTransform(S, 0, 0, S, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';

      // Fondo: cielo nocturno con un halo de aurora tras el árbol.
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#04120c');
      bg.addColorStop(0.55, '#081d14');
      bg.addColorStop(1, '#0c291b');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      const halo = ctx.createRadialGradient(W * 0.5, H * 0.42, 10, W * 0.5, H * 0.44, W * 0.62);
      halo.addColorStop(0, css(st[2], 0.2));
      halo.addColorStop(0.55, css(st[3], 0.08));
      halo.addColorStop(1, css(st[4], 0));
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, W, H);

      // Cuadrícula de puntos tenue.
      ctx.fillStyle = 'rgba(255,236,190,0.08)';
      for (let yy = ch * 1.2; yy < H; yy += ch * 2.4) {
        for (let xx = cw * 1.1; xx < W; xx += cw * 2.2) ctx.fillRect(Math.round(xx), Math.round(yy), 1, 1);
      }

      // Arcos de aurora en caracteres, al fondo.
      const bands = [
        { y: H * 0.105, amp: H * 0.025, col: st[1], ch: '~', alpha: 0.32, sp: 0.55 },
        { y: H * 0.175, amp: H * 0.022, col: st[2], ch: '-', alpha: 0.26, sp: -0.42 },
        { y: H * 0.235, amp: H * 0.018, col: st[3], ch: '.', alpha: 0.26, sp: 0.36 }
      ];
      ctx.font = '700 ' + Math.round(cw * 0.9) + 'px "Space Mono", ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let b = 0; b < bands.length; b++) {
        const bd = bands[b];
        ctx.fillStyle = css(bd.col, bd.alpha);
        for (let c = 0; c < cols; c++) {
          if ((c + b) % 3 === 2) continue;
          const xx = (c + 0.5) * cw;
          const yy = bd.y + Math.sin(c * 0.28 + t * bd.sp + b * 1.3) * bd.amp + Math.sin(c * 0.67 - t * 0.3) * bd.amp * 0.35;
          ctx.globalAlpha = 0.55 + 0.45 * Math.sin(t * 0.9 + c * 0.5 + b);
          ctx.fillText(bd.ch, xx, yy);
        }
      }
      ctx.globalAlpha = 1;

      // Estrellas de píxel.
      for (let i = 0; i < 16; i++) {
        const sx = Math.round(hash1(i * 3.1 + 1) * W);
        const sy = Math.round(hash1(i * 7.3 + 4) * H * 0.34);
        const tw = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(t * (0.7 + (i % 5) * 0.2) + i * 2.1));
        ctx.fillStyle = i % 4 === 0 ? css(C.gold, 0.8 * tw) : 'rgba(255,244,220,' + (0.75 * tw).toFixed(3) + ')';
        const sz = i % 5 === 0 ? 2 : 1;
        ctx.fillRect(sx, sy, sz, sz);
      }

      // Arroyo de nieve en caracteres en el suelo.
      ctx.font = '700 ' + Math.round(cw * 0.9) + 'px "Space Mono", ui-monospace, monospace';
      for (let r = this.groundR; r <= Math.min(rows - 1, this.groundR + 1); r++) {
        for (let c = 0; c < cols; c++) {
          const h = hash1(c * 3.3 + r * 7.7 + 2.1);
          if (h < 0.42) continue;
          const glyphs = ['~', '.', '^', '_', "'"];
          const g = glyphs[Math.floor(hash1(c * 5.9 + r * 2.3) * glyphs.length)];
          const mixv = hash1(c * 9.1 + r * 4.4);
          ctx.fillStyle = css(mixRgb(st[2], [255, 246, 222], 0.7), 0.3 + mixv * 0.34);
          ctx.fillText(g, (c + 0.5) * cw + 1, (r + 0.55) * ch + Math.sin(c * 0.7 + t * 1.1) * 0.8);
        }
      }

      // Follaje ASCII.
      const swayBase = Math.sin(t * 1.25) * 1.05 + px * 2.4 + Math.sin(t * 24) * this.shake * 3.2;
      const fontPx = Math.round(cw * 0.98);
      ctx.font = '700 ' + fontPx + 'px "Space Mono", ui-monospace, monospace';
      const greenSteps = [
        mixRgb([224, 250, 180], st[0], 0.30),
        mixRgb([120, 226, 160], st[1], 0.28),
        mixRgb([48, 190, 146], st[1], 0.22),
        mixRgb([24, 146, 112], st[2], 0.22),
        mixRgb([18, 104, 86], st[2], 0.22)
      ];
      const Hf = this.botR - this.topR;

      for (let r = this.topR; r <= this.botR; r++) {
        const amp = 1 - (r - this.topR) / (Hf + 1);
        const off = Math.round(swayBase * amp * 1.35);
        for (let c = Math.max(0, mid - this.maxHalf - 4); c <= Math.min(cols - 1, mid + this.maxHalf + 4); c++) {
          const f = this.foliageAt(r, c);
          if (!f) continue;
          const orn = this.ornaments.get(r + ',' + c);
          let glyph, col, alpha = 1;
          if (orn) {
            const tw = 0.5 + 0.5 * Math.sin(t * 2.4 + orn.phase);
            glyph = tw > 0.62 ? 'O' : tw > 0.28 ? 'o' : '*';
            col = orn.col;
            ctx.globalAlpha = 0.72 + 0.28 * tw;
          } else {
            const edge = Math.abs(f.d) > f.half - 0.62;
            const rnd = hash2(c + 2, r * 3 + 4);
            const depth = clamp((r - this.topR) / Hf + (rnd - 0.5) * 0.22, 0, 1);
            // Guirnalda ondulante.
            const gp = ((r - this.topR) * 0.46 + Math.sin(c * 0.56 + t * 1.05) * 0.85 + 100) % 4.6;
            const garland = Math.abs(gp - 2.3) < 0.44 && Math.abs(f.d) < f.half - 0.7;
            if (edge) {
              glyph = f.d < 0 ? '/' : '\\';
              col = css(mixRgb(greenSteps[1], st[0], 0.28), 0.96);
            } else if (garland) {
              glyph = Math.sin(c * 1.7 + r * 0.9) > 0.1 ? '~' : '-';
              col = Math.sin(t * 1.6 + c * 0.65 + r * 0.3) > 0.15 ? css(C.gold, 0.95) : css(mixRgb(st[1], st[2], 0.5), 0.92);
              ctx.globalAlpha = 0.72 + 0.28 * Math.sin(t * 2.1 + c * 0.4);
            } else {
              const rr = hash2(c * 1.7 + 5, r * 2.3 + 9);
              if (rr > 0.86) glyph = '*';
              else if (rr > 0.7) glyph = '^';
              else if (rr > 0.44) glyph = '%';
              else if (rr > 0.18) glyph = '#';
              else glyph = '@';
              const gi = Math.min(greenSteps.length - 1, Math.floor(depth * greenSteps.length * 0.92 + rnd * 0.9));
              col = css(greenSteps[gi], 0.96);
            }
          }
          ctx.fillStyle = col;
          ctx.fillText(glyph, (c + 0.5 + off) * cw, (r + 0.55) * ch);
          ctx.globalAlpha = 1;
        }
      }

      // Tronco ASCII.
      const swayTrunk = Math.round(swayBase * 0.12);
      for (let r = this.botR + 1; r <= this.trunkBot; r++) {
        for (let dc = -1; dc <= 1; dc++) {
          const c = Math.round(mid) + dc + swayTrunk;
          ctx.fillStyle = dc === 0 ? '#c18754' : '#8e5a39';
          ctx.fillText(dc === 0 ? '#' : '|', (c + 0.5) * cw, (r + 0.55) * ch);
        }
      }

      // Estrella de píxeles en la punta.
      this.drawStar(ctx, (mid + 0.5 + Math.round(swayBase * 1.15)) * cw, (this.topR - 0.15) * ch, cw * 0.27);

      // Regalos de píxeles al pie del árbol.
      this.drawGifts(ctx);

      // Copos: píxeles y algún carácter.
      for (let i = 0; i < this.flakes.length; i++) {
        const f = this.flakes[i];
        if (i % 5 === 0) {
          const glyphs = ['*', '.', '+'];
          ctx.fillStyle = 'rgba(255,246,228,' + f.a.toFixed(3) + ')';
          ctx.font = '700 ' + Math.round(fontPx * 0.8) + 'px "Space Mono", monospace';
          ctx.fillText(glyphs[i % 3], f.x, f.y);
        } else {
          ctx.fillStyle = 'rgba(255,246,228,' + f.a.toFixed(3) + ')';
          ctx.fillRect(Math.round(f.x), Math.round(f.y), f.s, f.s);
        }
      }
    }

    drawStar(ctx, x, y, u) {
      const tw = 1 + Math.sin(this.time * 2.6) * 0.05 + this.shake * 0.25;
      const ys = y + Math.sin(this.time * 1.4) * u * 0.35;
      ctx.save();
      ctx.translate(x, ys);
      ctx.scale(tw, tw);
      // halo
      const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, u * 6.5);
      gr.addColorStop(0, 'rgba(255,214,110,0.42)');
      gr.addColorStop(0.5, 'rgba(255,190,90,0.12)');
      gr.addColorStop(1, 'rgba(255,180,80,0)');
      ctx.fillStyle = gr;
      ctx.fillRect(-u * 7, -u * 7, u * 14, u * 14);
      const rows = ['...##...', '...##...', '########', '.######.', '..####..', '..####..', '.##..##.', '.#....#.'];
      for (let r = 0; r < rows.length; r++) {
        for (let c = 0; c < rows[r].length; c++) {
          if (rows[r][c] !== '#') continue;
          ctx.fillStyle = r < 3 ? '#fff3c4' : '#ffd166';
          ctx.fillRect(Math.round((c - 4) * u), Math.round((r - 4) * u), Math.ceil(u), Math.ceil(u));
        }
      }
      ctx.fillStyle = '#fffbe9';
      ctx.fillRect(Math.round(-u), Math.round(-u), Math.ceil(u * 2), Math.ceil(u * 2));
      ctx.restore();
    }

    drawGifts(ctx) {
      const u = Math.max(2, Math.round(this.cellW * 0.34));
      const baseY = Math.round((this.groundR + 0.4) * this.cellH);
      const cx = Math.round(this.mid * this.cellW + this.cellW * 0.5);
      const boxes = [
        { cx: cx - this.cellW * 3.3, w: 5, h: 4, body: '#e25650', lid: '#f28b82', rib: '#ffeccf' },
        { cx: cx + this.cellW * 3.5, w: 4, h: 3, body: '#3d9b6c', lid: '#7fd6a0', rib: '#fff2cf' },
        { cx: cx + this.cellW * 5.2, w: 5, h: 5, body: '#f2b84b', lid: '#ffd777', rib: '#9c4a23' }
      ];
      for (let b = 0; b < boxes.length; b++) {
        const g = boxes[b];
        const bw = g.w * u, bh = g.h * u;
        const x = Math.round(g.cx - bw / 2), y = baseY - bh;
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.fillRect(x + u * 0.3, baseY, bw, Math.max(1, Math.round(u * 0.5)));
        ctx.fillStyle = g.body;
        ctx.fillRect(x, y + u, bw, bh - u);
        ctx.fillStyle = g.lid;
        ctx.fillRect(x - Math.round(u * 0.4), y, bw + Math.round(u * 0.8), Math.round(u * 1.4));
        ctx.fillStyle = g.rib;
        ctx.fillRect(x + Math.round(bw / 2 - u * 0.5), y, Math.max(1, u), bh);
        ctx.fillRect(x, y + Math.round(bh * 0.55), bw, Math.max(1, Math.round(u * 0.7)));
        // lazo
        ctx.fillRect(x + Math.round(bw / 2 - u * 1.6), y - Math.round(u * 1.1), Math.round(u * 1.2), Math.round(u * 0.8));
        ctx.fillRect(x + Math.round(bw / 2 + u * 0.4), y - Math.round(u * 1.1), Math.round(u * 1.2), Math.round(u * 0.8));
      }
    }
  }

  AN.TreeScene = TreeScene;
})();
