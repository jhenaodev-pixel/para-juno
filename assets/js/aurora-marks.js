/* Aurora Noel — deseo escrito en el cielo, sello y matasellos de la postal. */
(function () {
  'use strict';
  const AN = window.AuroraNoel;
  const { clamp, css } = AN;

  function plusStar(ctx, x, y, r, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x - r, y - r * 0.28, r * 2, r * 0.56);
    ctx.fillRect(x - r * 0.28, y - r, r * 0.56, r * 2);
    const d = r * 0.42;
    ctx.fillRect(x - d, y - d, d * 2, d * 2);
  }

  AN.drawWish = function (scene) {
    const ctx = scene.ctx, W = scene.W, H = scene.H, S = scene.S, t = scene.time;
    const text = (scene.wish || 'Quédate esta noche').trim().replace(/\s+/g, ' ').toLocaleUpperCase('es').slice(0, 36);
    const chars = Array.from(text);
    const base = clamp(W * 0.0292, 10.5, 47);
    const trackFactor = 0.14;
    ctx.save();
    ctx.setTransform(S, 0, 0, S, 0, 0);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';

    let size = base;
    let track = size * trackFactor;
    const positions = (total, ws, trk) => {
      const xs = [];
      let cur = W / 2 - total / 2;
      for (let i = 0; i < ws.length; i++) {
        xs.push(cur + (ws[i] - trk) / 2);
        cur += ws[i];
      }
      return xs;
    };
    const measure = () => {
      ctx.font = '700 ' + size + 'px "Silkscreen", "Space Mono", "Courier New", monospace';
      track = size * trackFactor;
      const ws = [];
      let tot = 0;
      for (let i = 0; i < chars.length; i++) {
        const w = ctx.measureText(chars[i]).width + track;
        ws.push(w);
        tot += w;
      }
      return { ws, tot: Math.max(0, tot - track) };
    };
    let m = measure();
    const maxW = W * 0.79;
    if (m.tot > maxW) {
      size = Math.max(8.5, (size * maxW) / m.tot);
      m = measure();
    }
    const xs = positions(m.tot, m.ws, track);
    const total = m.tot;
    const baseY = H * scene.layout.wishY + Math.sin(t * 0.8) * 1.2 - scene.pulse * 3 * (W / 600);
    const letterY = (i) => baseY + Math.sin(t * 1.02 + i * 0.55) * Math.min(2.2, size * 0.055) + Math.sin(i * 0.85) * Math.min(1.4, size * 0.03);
    const cxOf = (i) => xs[i];

    // 1) Sombra oscura que separa las letras de la aurora.
    ctx.fillStyle = 'rgba(2,9,16,0.9)';
    ctx.shadowColor = 'rgba(2,8,15,0.95)';
    ctx.shadowBlur = size * 0.5;
    ctx.shadowOffsetY = Math.max(1, size * 0.07);
    for (let i = 0; i < chars.length; i++) ctx.fillText(chars[i], cxOf(i), baseY);

    // 2) Halo de color de la paleta activa.
    ctx.shadowOffsetY = 0;
    ctx.shadowColor = css(scene.cols.teal, 0.9);
    ctx.shadowBlur = size * 0.55;
    ctx.fillStyle = css(scene.cols.teal, 0.6);
    for (let i = 0; i < chars.length; i++) ctx.fillText(chars[i], cxOf(i), baseY);

    // 3) Letras nítidas, con una leve ola.
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    for (let i = 0; i < chars.length; i++) {
      ctx.fillStyle = i === 0 || i === chars.length - 1 ? '#fff8e6' : '#fff2d2';
      ctx.fillText(chars[i], cxOf(i), letterY(i));
    }

    // Destellos de píxel a los lados.
    const blink = 0.5 + 0.5 * Math.sin(t * 2.2);
    const r = Math.max(2.2, size * 0.15);
    for (let s = -1; s <= 1; s += 2) {
      const sx = W / 2 + s * (total / 2 + size * 0.72);
      plusStar(ctx, sx, baseY - size * 0.04, r * (0.72 + blink * 0.35), css(AN.CEL.gold, 0.72 + blink * 0.25));
      ctx.fillStyle = css(AN.CEL.cream, 0.9);
      ctx.fillRect(sx - r * 0.24, baseY - size * 0.04 - r * 0.24, r * 0.48, r * 0.48);
    }
    ctx.restore();
  };

  function drawStamp(scene, ctx, W, H, k) {
    const sw = 47 * k, sh = 60 * k;
    const x0 = W - W * 0.043 - sw;
    const y0 = H * 0.058;
    const u = k;
    const paper = '#f8efd8';
    const bodyX = x0 + 1.5 * u, bodyY = y0 + 1.5 * u, bodyW = sw - 3 * u, bodyH = sh - 3 * u;

    // Sombra suave.
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.38)';
    ctx.shadowBlur = 10 * k;
    ctx.shadowOffsetY = 3 * k;
    ctx.fillStyle = paper;
    ctx.fillRect(bodyX, bodyY, bodyW, bodyH);
    ctx.restore();

    // Perforaciones del sello.
    ctx.fillStyle = paper;
    for (let px = 3.6 * u; px < sw - 4.8 * u; px += 5.2 * u) {
      ctx.fillRect(x0 + px, y0, 2.8 * u, 1.8 * u);
      ctx.fillRect(x0 + px, y0 + sh - 1.8 * u, 2.8 * u, 1.8 * u);
    }
    for (let py = 3.6 * u; py < sh - 4.8 * u; py += 5.2 * u) {
      ctx.fillRect(x0, y0 + py, 1.8 * u, 2.8 * u);
      ctx.fillRect(x0 + sw - 1.8 * u, y0 + py, 1.8 * u, 2.8 * u);
    }

    // Marco interior.
    const ix = x0 + 5 * u, iy = y0 + 5 * u, iw = sw - 10 * u, ih = sh - 10 * u;
    const grd = ctx.createLinearGradient(0, iy, 0, iy + ih);
    grd.addColorStop(0, '#0c4350');
    grd.addColorStop(0.62, '#0b3346');
    grd.addColorStop(1, '#092838');
    ctx.fillStyle = grd;
    ctx.fillRect(ix, iy, iw, ih);

    // Mini aurora de bandas pixeladas dentro del sello.
    const bands = [
      [0.15, 0.31, '#2be2c4', 0.5],
      [0.29, 0.2, '#eaff9a', 0.36],
      [0.72, 0.14, '#ff7ac8', 0.3]
    ];
    for (let b = 0; b < bands.length; b++) {
      const [a, bb, col, al] = bands[b];
      ctx.fillStyle = col;
      ctx.globalAlpha = al;
      for (let sx = 0; sx < iw; sx += 2 * u) {
        const f = sx / iw;
        const top = iy + ih * (a - bb * (0.5 + 0.5 * Math.sin(f * 5 + 1 + b)));
        ctx.fillRect(ix + sx, top, 2 * u, ih * 0.045 * u);
      }
    }
    ctx.globalAlpha = 1;

    // Nieve y árbol de píxeles.
    const groundY = iy + ih - 7.5 * u;
    ctx.fillStyle = '#e9f3ee';
    ctx.fillRect(ix, groundY, iw, 1.6 * u);
    const cx = ix + iw * 0.5;
    const tw = 3.2 * u;
    const tiers = [[5.5, 4.5], [8.2, 5.2], [11, 5.8]];
    let ty = groundY - 8.5 * u;
    ctx.fillStyle = '#6b3f2a';
    ctx.fillRect(cx - tw * 0.3, groundY - 6.5 * u, tw * 0.6, 5.2 * u);
    for (let i = tiers.length - 1; i >= 0; i--) {
      const [tw2, th2] = tiers[i];
      const baseW = tw2 * u, baseH = th2 * u;
      ctx.fillStyle = i === 1 ? '#2fb391' : i === 2 ? '#7fe0a2' : '#1f927b';
      for (let r = 0; r < 5; r++) {
        const f = (r + 1) / 5;
        ctx.fillRect(cx - (baseW * f) / 2, ty - baseH + r * (baseH / 5), baseW * f, baseH / 5 + 0.6);
      }
      ctx.fillStyle = '#e9f6ee';
      for (let r = 0; r < 2; r++) {
        const f = (r + 1) / 5;
        ctx.fillRect(cx - (baseW * f) / 2, ty - baseH + r * (baseH / 5), baseW * f * 0.55, 1.0 * u);
      }
      ty -= baseH * 0.38;
    }
    // Estrella dorada.
    ctx.fillStyle = '#ffd166';
    const sy = ty - 1.4 * u;
    ctx.fillRect(cx - 2.6 * u, sy - 0.8 * u, 5.2 * u, 1.6 * u);
    ctx.fillRect(cx - 0.8 * u, sy - 2.6 * u, 1.6 * u, 5.2 * u);
    ctx.fillStyle = '#fff5cf';
    ctx.fillRect(cx - 0.8 * u, sy - 0.8 * u, 1.6 * u, 1.6 * u);

    // Leyenda del sello.
    ctx.fillStyle = '#ffd98a';
    ctx.font = '700 ' + Math.max(5.5, 5.6 * u) + 'px "Silkscreen", "Space Mono", "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('JUNO', cx, y0 + sh - 3.9 * u);
  }

  AN.drawPostalMarks = function (scene) {
    const ctx = scene.ctx, W = scene.W, H = scene.H, S = scene.S;
    const k = clamp(W / 590, 0.8, 2.8);
    ctx.save();
    ctx.setTransform(S, 0, 0, S, 0, 0);
    ctx.globalAlpha = 1;

    const sw = 47 * k, x0 = W - W * 0.043 - sw, y0 = H * 0.058;

    // Matasellos: ondas y doble círculo a la izquierda del sello.
    const ringX = x0 - 18.5 * k, ringY = y0 + 20 * k;
    ctx.fillStyle = 'rgba(255,243,214,0.5)';
    const waveStart = x0 - 88 * k;
    for (let row = 0; row < 3; row++) {
      const yy = ringY + (row - 1) * 4.8 * k;
      for (let dx = 0; dx < 56 * k; dx += 2 * k) {
        const off = Math.sin(dx / (5.5 * k) + row * 1.1) * 1.5 * k;
        ctx.fillRect(waveStart + dx, yy + off - 0.55 * k, 2.2 * k, 1.15 * k);
      }
    }
    const rr = 12.5 * k;
    ctx.strokeStyle = 'rgba(255,243,214,0.52)';
    ctx.lineWidth = Math.max(1, 1.15 * k);
    ctx.beginPath(); ctx.arc(ringX, ringY, rr, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(ringX, ringY, rr - 2.6 * k, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(255,243,214,0.8)';
    ctx.font = '700 ' + Math.max(5.6, 6.2 * k) + 'px "Silkscreen", "Space Mono", "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('24·12', ringX, ringY + 0.4 * k);
    for (let i = 0; i < 4; i++) {
      const a = Math.PI * 0.75 + i * Math.PI * 0.5;
      ctx.fillRect(ringX + Math.cos(a) * (rr + 2.8 * k) - 1 * k, ringY + Math.sin(a) * (rr + 2.8 * k) - 1 * k, 2 * k, 2 * k);
    }

    drawStamp(scene, ctx, W, H, k);

    // Firma diminuta de la postal, centrada sobre el lago.
    ctx.font = '700 ' + Math.max(6.5, 7.4 * k) + 'px "Silkscreen", "Space Mono", "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const sign = '+ PARA JUNO · 24·12';
    const signW = ctx.measureText(sign).width;
    const signY = H - H * 0.034;
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(3,13,22,0.62)';
    ctx.fillRect(W * 0.5 - signW / 2 - 12 * k, signY - 7.5 * k, signW + 24 * k, 15 * k);
    ctx.fillStyle = 'rgba(255,243,214,0.86)';
    ctx.fillText(sign, W * 0.5, signY + 0.5);
    ctx.restore();
  };
})();
