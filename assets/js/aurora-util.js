/* Aurora Noel — utilidades, paletas y atlas de caracteres. */
(function () {
  'use strict';

  const AN = (window.AuroraNoel = window.AuroraNoel || {});
  AN.TAU = Math.PI * 2;
  AN.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  AN.lerp = (a, b, t) => a + (b - a) * t;
  AN.smoothstep = (a, b, x) => {
    const t = AN.clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };

  AN.hexToRgb = function (hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  AN.mixRgb = (a, b, t) => [
    AN.lerp(a[0], b[0], t),
    AN.lerp(a[1], b[1], t),
    AN.lerp(a[2], b[2], t)
  ];
  AN.shadeRgb = (c, f) => [
    AN.clamp(c[0] * f, 0, 255),
    AN.clamp(c[1] * f, 0, 255),
    AN.clamp(c[2] * f, 0, 255)
  ];
  AN.css = (c, a) =>
    'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + (a === undefined ? 1 : a) + ')';
  AN.hash1 = function (n) {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return s - Math.floor(s);
  };
  AN.hash2 = function (x, y) {
    const s = Math.sin(x * 127.1 + y * 311.7 + 74.7) * 43758.5453123;
    return s - Math.floor(s);
  };
  AN.rng = function (seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  AN.pad2 = (n) => (n < 10 ? '0' + n : '' + n);

  /* Paletas: de abajo (índice 0) hacia arriba (índice 4) de cada cortina. */
  AN.PALETTES = {
    bosque: {
      label: 'Navidad',
      stops: ['#e35852', '#f3b25a', '#ffe29a', '#5cc98a', '#a6e7b8'].map(AN.hexToRgb),
      swatch: ['#ffe29a', '#5cc98a', '#e35852', '#f3b25a']
    },
    frambuesa: {
      label: 'Frambuesa',
      stops: ['#d9425b', '#f0645c', '#ff8f7a', '#ffb56e', '#ffe7b0'].map(AN.hexToRgb),
      swatch: ['#ffe7b0', '#f0645c', '#d9425b', '#ff91a8']
    },
    hielo: {
      label: 'Hielo',
      stops: ['#7bb9d9', '#9ed9cc', '#c7e8e2', '#b7c9e8', '#fffbe8'].map(AN.hexToRgb),
      swatch: ['#fffbe8', '#9ed9cc', '#7bb9d9', '#b7c9e8']
    }
  };

  AN.CEL = {
    cream: AN.hexToRgb('#fff2d2'),
    gold: AN.hexToRgb('#ffd166'),
    snow: AN.hexToRgb('#fff4e0'),
    rose: AN.hexToRgb('#ff8f7a'),
    warm: AN.hexToRgb('#ffb45e'),
    ember: AN.hexToRgb('#ff8a3d')
  };

  /* Muestrea la escala de color (0 = borde inferior, 1 = parte alta). */
  AN.sampleStops = function (stops, t, out) {
    const n = stops.length - 1;
    const p = AN.clamp(t, 0, 1) * n;
    const i = Math.min(n - 1, Math.floor(p));
    const f = p - i;
    const a = stops[i];
    const b = stops[i + 1];
    out[0] = a[0] + (b[0] - a[0]) * f;
    out[1] = a[1] + (b[1] - a[1]) * f;
    out[2] = a[2] + (b[2] - a[2]) * f;
    return out;
  };

  AN.lerpStops = function (a, b, t) {
    return a.map((c, i) => AN.mixRgb(c, b[i], t));
  };

  /* Caracteres ASCII que forman la aurora. */
  AN.GLYPHS = [" ", ".", ":", "'", ";", "-", "~", "=", "+", "*", "|", "/", "\\", "^", "#", "%", "@"];
  AN.GLYPH_INDEX = {};
  AN.GLYPHS.forEach((ch, i) => (AN.GLYPH_INDEX[ch] = i));
  AN.RAMP = [".", ":", "-", "=", "+", "*", "#", "%", "@"];

  /* Crea un atlas de glifos coloreados (16 niveles de paleta + 4 colores celestes). */
  AN.makeAtlas = function (scale, cellW, cellH, stops) {
    const colors = [];
    const tmp = [0, 0, 0];
    for (let i = 0; i < 16; i++) {
      AN.sampleStops(stops, i / 15, tmp);
      colors.push([tmp[0], tmp[1], tmp[2]]);
    }
    colors.push(AN.CEL.cream, AN.CEL.gold, AN.CEL.snow, AN.CEL.rose);

    const cols = AN.GLYPHS.length;
    const rows = colors.length;
    const tileW = Math.max(8, Math.round(cellW * scale));
    const tileH = Math.max(10, Math.round(cellH * scale));
    const c = document.createElement('canvas');
    c.width = cols * tileW;
    c.height = rows * tileH;
    const g = c.getContext('2d');
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const fontPx = Math.round(tileH * 0.86);
    g.font = '700 ' + fontPx + 'px "Space Mono", ui-monospace, monospace';
    for (let r = 0; r < rows; r++) {
      g.fillStyle = AN.css(colors[r], 1);
      for (let k = 0; k < cols; k++) {
        g.fillText(AN.GLYPHS[k], k * tileW + tileW / 2, r * tileH + tileH / 2 + Math.round(tileH * 0.04));
      }
    }
    return { canvas: c, tileW, tileH, rows, cols };
  };

  AN.paletteKey = function (stops) {
    let key = '';
    for (let i = 0; i < stops.length; i++) key += (stops[i][0] | 0) + ',' + (stops[i][1] | 0) + ',' + (stops[i][2] | 0) + ';';
    return key;
  };
})();
