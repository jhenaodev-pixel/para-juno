/* Aurora Noel — aplicación: estado, bucle maestro, controles y descarga. */
(function () {
  'use strict';
  const AN = window.AuroraNoel;
  if (!AN) return;

  const $ = (id) => document.getElementById(id);
  const body = document.body;

  /* ---------- Estado ---------- */
  const state = {
    wish: 'Quédate esta noche',
    palette: 'bosque',
    wind: 0.62
  };
  const mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  let playing = !mq.matches;

  /* ---------- Elementos ---------- */
  const header = $('siteHeader');
  const heroSection = $('inicio');
  const nightSection = $('noche');
  const wishSection = $('deseo');
  const heroCanvas = $('heroCanvas');
  const treeScreen = $('treeScreen');
  const treeCanvas = $('treeCanvas');
  const postalCanvas = $('postalCanvas');
  const pauseBtn = $('pauseBtn');
  const pauseLabel = $('pauseLabel');
  const wishForm = $('wishForm');
  const wishInput = $('wishInput');
  const wishCount = $('wishCount');
  const wishStatus = $('wishStatus');
  const windRange = $('windRange');
  const windOutput = $('windOutput');
  const windNum = $('windNum');
  const windWord = $('windWord');
  const downloadBtn = $('downloadBtn');
  const downloadLabel = $('downloadLabel');
  const shakeBtn = $('shakeBtn');
  const treeShake = $('treeShake');
  const player = $('player');
  const songAudio = $('songAudio');
  const songToggle = $('songToggle');
  const songSeek = $('songSeek');
  const songCurrent = $('songCurrent');
  const songDuration = $('songDuration');
  const songMute = $('songMute');
  const songVolume = $('songVolume');
  const songStatus = $('songStatus');
  const heroPlay = $('heroPlay');
  const paletteInputs = Array.from(document.querySelectorAll('input[name="palette"]'));

  /* Región de anuncios para lectores de pantalla. */
  const announcer = document.createElement('p');
  announcer.className = 'sr-only';
  announcer.setAttribute('role', 'status');
  announcer.setAttribute('aria-live', 'polite');
  body.appendChild(announcer);
  let announceTimer = 0;
  function announce(msg) {
    clearTimeout(announceTimer);
    announcer.textContent = '';
    announceTimer = setTimeout(() => { announcer.textContent = msg; }, 60);
  }
  let statusTimer = 0;
  function setStatus(msg, isError) {
    clearTimeout(statusTimer);
    wishStatus.textContent = msg;
    wishStatus.classList.toggle('is-error', !!isError);
    if (msg) {
      statusTimer = setTimeout(() => {
        wishStatus.textContent = '';
        wishStatus.classList.remove('is-error');
      }, 6500);
    }
  }

  /* ---------- Escenas ---------- */
  const heroScene = new AN.Scene(heroCanvas, {
    mode: 'hero',
    showWish: false,
    initial: { palette: state.palette, wind: state.wind, wish: state.wish },
    time: 8.4
  });
  const postalScene = new AN.Scene(postalCanvas, {
    mode: 'postal',
    showWish: true,
    initial: { palette: state.palette, wind: state.wind, wish: state.wish },
    time: 11.3
  });
  const tree = new AN.TreeScene(treeCanvas);
  tree.setPalette(state.palette);
  tree.finishPalette();

  const dirty = { hero: true, tree: true, postal: true };
  const vis = { hero: true, tree: true, postal: true };

  /* ---------- Ajuste de tamaño ---------- */
  function cssSize(el) {
    const r = el.getBoundingClientRect();
    return { w: Math.max(1, Math.round(r.width)), h: Math.max(1, Math.round(r.height)) };
  }
  function fitHero() {
    const d = cssSize(heroCanvas);
    if (d.w < 2 || d.h < 2) return false;
    const s = Math.min(window.devicePixelRatio || 1, 1.5);
    if (heroScene.W === d.w && heroScene.H === d.h && heroScene.S === s) return false;
    heroScene.resize(d.w, d.h, s);
    return true;
  }
  function fitPostal() {
    const d = cssSize(postalCanvas);
    if (d.w < 2 || d.h < 2) return false;
    const s = Math.min(window.devicePixelRatio || 1, 2);
    if (postalScene.W === d.w && postalScene.H === d.h && postalScene.S === s) return false;
    postalScene.resize(d.w, d.h, s);
    return true;
  }
  function fitTree() {
    const d = cssSize(treeScreen);
    if (d.w < 2 || d.h < 2) return false;
    const s = Math.min(window.devicePixelRatio || 1, 2);
    if (tree.W === d.w && tree.H === d.h && tree.S === s) return false;
    tree.resize(d.w, d.h, s);
    return true;
  }

  /* ---------- Bucle maestro ---------- */
  let rafId = 0;
  let last = 0;

  function wake() {
    if (!rafId) rafId = requestAnimationFrame(frame);
  }

  function frame(now) {
    rafId = 0;
    if (playing) {
      const dt = last ? Math.min(Math.max((now - last) / 1000, 0), 0.05) : 0.016;
      last = now;
      if (vis.hero) { heroScene.step(dt); heroScene.render(); dirty.hero = false; }
      if (vis.postal) { postalScene.step(dt); postalScene.render(); dirty.postal = false; }
      if (vis.tree) { tree.step(dt); tree.render(); dirty.tree = false; }
      wake();
      return;
    }
    last = 0;
    if (dirty.hero && vis.hero) { heroScene.render(); dirty.hero = false; }
    if (dirty.postal && vis.postal) { postalScene.render(); dirty.postal = false; }
    if (dirty.tree && vis.tree) { tree.render(); dirty.tree = false; }
  }

  function invalidate(which) {
    dirty[which] = true;
    last = 0;
    wake();
  }
  function invalidateAll() {
    dirty.hero = dirty.postal = dirty.tree = true;
    last = 0;
    wake();
  }

  /* Avanza la simulación sin reproducir fotogramas (para que un efecto se vea en pausa). */
  function simulate(scene, secs) {
    let left = secs;
    while (left > 0) {
      const d = Math.min(0.02, left);
      scene.step(d);
      left -= d;
    }
  }

  /* ---------- Pausa ---------- */
  function applyPauseUI() {
    const paused = !playing;
    body.classList.toggle('is-paused', paused);
    pauseBtn.setAttribute('aria-pressed', String(paused));
    pauseBtn.setAttribute('aria-label', paused ? 'Reanudar la animación' : 'Pausar la animación');
    pauseLabel.textContent = paused ? 'Reanudar' : 'Pausar';
  }

  function setPlaying(next, tell) {
    if (playing === next) return;
    playing = next;
    last = 0;
    applyPauseUI();
    if (playing) {
      wake();
      if (tell) announce('Animación reanudada.');
    } else {
      invalidateAll();
      if (tell) announce('Animación en pausa. Puedes seguir escribiendo o cambiando la luz; la canción no se detiene.');
    }
  }

  pauseBtn.addEventListener('click', () => setPlaying(!playing, true));

  /* ---------- La canción ---------- */
  /* La canción solo suena tras un gesto (play o «Pon la canción»); nunca arranca sola. */
  const SONG_NAME = 'My Kind of Woman, de Mac DeMarco';
  const SONG_ERROR = 'No se pudo cargar la canción. Recarga la página o inténtalo en otro navegador.';
  const SONG_DEFAULT_VOLUME = 0.9;
  let songBroken = false;
  let seekingSong = false;

  function fmtTime(sec) {
    if (!isFinite(sec) || sec < 0) sec = 0;
    const total = Math.floor(sec + 0.0001);
    const m = Math.floor(total / 60);
    const s = total % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }
  function songLength() {
    const d = songAudio.duration;
    return isFinite(d) && d > 0 ? d : 0;
  }
  function setSongStatus(msg, isError) {
    songStatus.textContent = msg;
    songStatus.classList.toggle('is-error', !!isError);
  }
  function isSongSilent() {
    return songAudio.muted || songAudio.volume === 0;
  }
  function syncSongUI() {
    const active = !songAudio.paused && !songAudio.ended;
    const silent = isSongSilent();
    player.classList.toggle('is-playing', active);
    songToggle.setAttribute('aria-pressed', String(active));
    songToggle.setAttribute('aria-label', (active ? 'Pausar ' : 'Reproducir ') + SONG_NAME);
    songMute.setAttribute('aria-pressed', String(silent));
    songMute.setAttribute('aria-label', silent ? 'Activar el sonido de la canción' : 'Silenciar la canción');
  }
  function paintSongProgress() {
    const d = songLength();
    const frac = Math.min(1, Math.max(0, Number(songSeek.value) / 1000 || 0));
    songSeek.style.setProperty('--fill', (frac * 100).toFixed(1) + '%');
    songCurrent.textContent = fmtTime(d * frac);
    songDuration.textContent = d > 0 ? fmtTime(d) : '3:17';
    songSeek.setAttribute('aria-valuetext', fmtTime(d * frac) + ' de ' + fmtTime(d));
  }
  function syncSongProgress() {
    if (seekingSong) return;
    const d = songLength();
    const cur = songAudio.currentTime || 0;
    songSeek.value = String(d > 0 ? Math.round(Math.min(1, cur / d) * 1000) : 0);
    paintSongProgress();
  }
  function setSongVolume(v, tell) {
    v = Math.min(1, Math.max(0, v));
    songAudio.volume = v;
    if (v > 0 && songAudio.muted) songAudio.muted = false;
    const pct = Math.round(v * 100);
    songVolume.value = String(pct);
    songVolume.style.setProperty('--fill', pct + '%');
    songVolume.setAttribute('aria-valuetext', pct + ' por ciento');
    syncSongUI();
    if (tell) announce('Volumen de la canción al ' + pct + ' por ciento.');
  }
  function handleSongPlayError(err) {
    if (err && err.name === 'AbortError') return;
    syncSongUI();
    if (err && err.name === 'NotAllowedError') {
      setSongStatus('El navegador pide otro toque: pulsa play otra vez.', true);
    } else {
      setSongStatus('No se pudo reproducir la canción. Comprueba que el archivo de audio esté disponible.', true);
    }
  }
  function playSong() {
    if (songBroken) {
      setSongStatus(SONG_ERROR, true);
      return;
    }
    let promise;
    try { promise = songAudio.play(); } catch (err) { handleSongPlayError(err); return; }
    if (promise && typeof promise.catch === 'function') promise.catch(handleSongPlayError);
  }

  songToggle.addEventListener('click', () => {
    if (songAudio.paused || songAudio.ended) playSong();
    else songAudio.pause();
  });
  if (heroPlay) {
    heroPlay.addEventListener('click', () => {
      if (songAudio.paused || songAudio.ended) playSong();
    });
  }
  songAudio.addEventListener('play', () => {
    syncSongUI();
    setSongStatus('Sonando «My Kind of Woman».');
  });
  songAudio.addEventListener('pause', () => {
    syncSongUI();
    if (!songAudio.ended) setSongStatus('Canción en pausa. Puedes seguir con lo tuyo.');
  });
  songAudio.addEventListener('ended', () => {
    songSeek.value = '0';
    paintSongProgress();
    syncSongUI();
    try { songAudio.currentTime = 0; } catch (err) { /* sin posición que reiniciar */ }
    setSongStatus('Se terminó la canción. Puedes ponerla otra vez cuando quieras.');
  });
  songAudio.addEventListener('timeupdate', syncSongProgress);
  songAudio.addEventListener('loadedmetadata', syncSongProgress);
  songAudio.addEventListener('durationchange', syncSongProgress);
  songAudio.addEventListener('seeked', syncSongProgress);
  songAudio.addEventListener('volumechange', syncSongUI);
  songAudio.addEventListener('error', () => {
    songBroken = true;
    player.classList.add('has-error');
    syncSongUI();
    setSongStatus(SONG_ERROR, true);
  });
  songSeek.addEventListener('input', () => {
    seekingSong = true;
    const d = songLength();
    if (d > 0) {
      try { songAudio.currentTime = (Number(songSeek.value) / 1000) * d; } catch (err) { /* posición fuera de rango */ }
    }
    paintSongProgress();
  });
  songSeek.addEventListener('change', () => {
    seekingSong = false;
    syncSongProgress();
    const active = !songAudio.paused && !songAudio.ended;
    setSongStatus((active ? 'Sonando en ' : 'En pausa en ') + fmtTime(songAudio.currentTime || 0) + '.');
  });
  songMute.addEventListener('click', () => {
    if (isSongSilent()) {
      songAudio.muted = false;
      setSongVolume(songAudio.volume === 0 ? SONG_DEFAULT_VOLUME : songAudio.volume, false);
      announce('Sonido de la canción activado.');
    } else {
      songAudio.muted = true;
      syncSongUI();
      announce('Canción silenciada.');
    }
  });
  songVolume.addEventListener('input', () => setSongVolume(Number(songVolume.value) / 100, false));
  songVolume.addEventListener('change', () => setSongVolume(Number(songVolume.value) / 100, true));

  /* ---------- Deseo ---------- */
  const WISH_MAX = 36;
  function applyWish(raw, pulse) {
    const clean = (raw || '').replace(/\s+/g, ' ').trim().slice(0, WISH_MAX);
    const shown = clean || 'Quédate esta noche';
    state.wish = shown;
    heroScene.setWish(shown, pulse);
    postalScene.setWish(shown, pulse);
    if (pulse && !playing) {
      simulate(postalScene, 0.18);
      dirty.hero = dirty.postal = true;
    }
    invalidate('postal');
    dirty.hero = true;
  }

  function updateCount() {
    wishCount.textContent = wishInput.value.length + '/' + WISH_MAX;
  }

  function launchWish() {
    const raw = wishInput.value;
    applyWish(raw, true);
    if (!raw.trim()) {
      setStatus('Escribimos «Quédate esta noche» por ti.');
      announce('Mensaje vacío: se escribe Quédate esta noche.');
    } else {
      const clean = raw.replace(/\s+/g, ' ').trim();
      setStatus('«' + clean + '» ya está escrito en tu cielo.');
      announce('Mensaje lanzado: ' + clean + '.');
    }
  }

  wishInput.addEventListener('input', () => {
    updateCount();
    applyWish(wishInput.value, false);
    if (wishStatus.classList.contains('is-error')) setStatus('');
  });
  wishInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      launchWish();
    }
  });
  wishInput.addEventListener('blur', () => {
    const clean = wishInput.value.replace(/\s+/g, ' ').trim();
    if (clean && clean !== wishInput.value) wishInput.value = clean;
    updateCount();
    applyWish(wishInput.value, false);
  });
  wishForm.addEventListener('submit', (e) => {
    e.preventDefault();
    launchWish();
  });

  /* ---------- Paletas ---------- */
  function setPalette(key, tell) {
    if (!AN.PALETTES[key]) return;
    state.palette = key;
    heroScene.setPalette(key);
    postalScene.setPalette(key);
    tree.setPalette(key);
    if (!playing) {
      /* En pausa no hay bucle: completamos el cambio y repintamos las tres escenas al instante. */
      heroScene.finishPalette();
      postalScene.finishPalette();
      tree.finishPalette();
      heroScene.render();
      postalScene.render();
      tree.render();
      dirty.hero = dirty.postal = dirty.tree = false;
    } else {
      invalidateAll();
    }
    if (tell) announce('Aurora ' + AN.PALETTES[key].label + ' seleccionada.');
  }
  paletteInputs.forEach((input) => {
    input.addEventListener('change', () => {
      if (input.checked) setPalette(input.value, true);
    });
  });

  /* ---------- Ventisca de nieve ---------- */
  function windWordFor(v) {
    if (v < 28) return 'Brisa';
    if (v < 72) return 'Copos';
    return 'Ventisca';
  }
  function setWind(v, tell) {
    v = Math.min(100, Math.max(0, Math.round(v)));
    state.wind = v / 100;
    heroScene.setWind(state.wind);
    postalScene.setWind(state.wind);
    if (!playing) {
      heroScene.windCur = state.wind;
      postalScene.windCur = state.wind;
    }
    windRange.style.setProperty('--fill', v + '%');
    windNum.textContent = String(v);
    windOutput.setAttribute('aria-label', 'Ventisca de nieve: ' + v + ' por ciento, ' + windWordFor(v).toLowerCase());
    const word = windWordFor(v);
    windWord.textContent = word;
    invalidate('hero');
    invalidate('postal');
    if (tell) announce('Ventisca de nieve: ' + v + ' por ciento, ' + word.toLowerCase() + '.');
  }
  windRange.addEventListener('input', () => setWind(Number(windRange.value), false));
  windRange.addEventListener('change', () => setWind(Number(windRange.value), true));

  /* ---------- Nieve y árbol ---------- */
  function shakePostal() {
    postalScene.shakeSnow();
    if (!playing) {
      simulate(postalScene, 0.24);
      dirty.postal = true;
    }
    invalidate('postal');
    setStatus('Una ráfaga de nieve cruza la postal.');
    announce('Nieve sacudida sobre la postal.');
  }
  shakeBtn.addEventListener('click', shakePostal);

  let shakeTimer = 0;
  function shakeTree() {
    tree.shakeTree();
    treeScreen.classList.remove('is-shaking');
    void treeScreen.offsetWidth;
    treeScreen.classList.add('is-shaking');
    clearTimeout(shakeTimer);
    shakeTimer = setTimeout(() => treeScreen.classList.remove('is-shaking'), 520);
    if (!playing) {
      let left = 0.12;
      while (left > 0) { tree.step(Math.min(0.02, left)); left -= 0.02; }
    }
    invalidate('tree');
  }
  treeShake.addEventListener('click', shakeTree);
  treeScreen.addEventListener('click', shakeTree);
  treeScreen.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    const r = treeScreen.getBoundingClientRect();
    if (!r.width || !r.height) return;
    tree.setPointer(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1);
  });
  treeScreen.addEventListener('pointerleave', () => tree.setPointer(0, 0));

  /* ---------- Parallax suave en la portada ---------- */
  heroSection.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    const r = heroSection.getBoundingClientRect();
    if (!r.width || !r.height) return;
    heroScene.setPointer(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1);
  });
  heroSection.addEventListener('pointerleave', () => heroScene.setPointer(0, 0));

  /* ---------- Descarga de la postal ---------- */
  let downloading = false;
  async function downloadPostal() {
    if (downloading) return;
    downloading = true;
    downloadBtn.disabled = true;
    downloadBtn.setAttribute('aria-busy', 'true');
    downloadLabel.textContent = 'Preparando…';
    setStatus('Preparando tu postal en 1600 × 1000…');
    try {
      if (document.fonts && document.fonts.ready) {
        try { await document.fonts.ready; } catch (e) { /* sin fuentes: seguimos con el respaldo */ }
      }
      if (document.fonts && document.fonts.load) {
        try {
          await Promise.all([
            document.fonts.load('700 46px "Silkscreen"'),
            document.fonts.load('700 22px "Space Mono"'),
            document.fonts.load('700 14px "Space Mono"', 'A')
          ]);
        } catch (e) { /* respaldo del sistema */ }
      }
      await new Promise((resolve) => requestAnimationFrame(() => resolve()));

      const canvas = document.createElement('canvas');
      const scene = new AN.Scene(canvas, {
        mode: 'postal',
        showWish: true,
        exportMode: true,
        initial: { palette: state.palette, wind: state.wind, wish: state.wish },
        time: 12.4
      });
      scene.resize(1600, 1000, 1);
      scene.render();

      const blob = await new Promise((resolve, reject) => {
        try {
          canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('No se pudo generar la imagen.'))), 'image/png');
        } catch (err) { reject(err); }
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'postal-para-juno.png';
      a.rel = 'noopener';
      body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      setStatus('Postal descargada: postal-para-juno.png');
      announce('Postal descargada como postal para Juno punto png.');
      window.dispatchEvent(new CustomEvent('aurora:downloaded', { detail: { name: 'postal-para-juno.png', size: blob.size } }));
    } catch (err) {
      console.error(err);
      setStatus('No se pudo crear la postal. Prueba a abrirla en otro navegador.', true);
      announce('No se pudo crear la postal.');
    } finally {
      downloading = false;
      downloadBtn.disabled = false;
      downloadBtn.removeAttribute('aria-busy');
      downloadLabel.textContent = 'Guardar esta postal';
    }
  }
  downloadBtn.addEventListener('click', downloadPostal);

  /* ---------- Cambios de tamaño y visibilidad ---------- */
  let resizeRaf = 0;
  function onResize() {
    if (resizeRaf) return;
    resizeRaf = requestAnimationFrame(() => {
      resizeRaf = 0;
      const a = fitHero(), b = fitPostal(), c = fitTree();
      if (a) dirty.hero = true;
      if (b) dirty.postal = true;
      if (c) dirty.tree = true;
      last = 0;
      wake();
    });
  }
  window.addEventListener('resize', onResize, { passive: true });
  window.addEventListener('orientationchange', onResize, { passive: true });
  if ('ResizeObserver' in window) {
    const ro = new ResizeObserver(onResize);
    ro.observe(heroCanvas);
    ro.observe(postalCanvas);
    ro.observe(treeScreen);
  }

  if ('IntersectionObserver' in window) {
    const map = new Map([[heroSection, 'hero'], [nightSection, 'tree'], [wishSection, 'postal']]);
    const io = new IntersectionObserver((entries) => {
      for (const en of entries) {
        const key = map.get(en.target);
        if (!key) continue;
        const was = vis[key];
        vis[key] = en.isIntersecting;
        if (en.isIntersecting && !was) {
          dirty[key] = true;
          last = 0;
          wake();
        }
      }
    }, { rootMargin: '80px 0px' });
    map.forEach((_, el) => io.observe(el));
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) { last = 0; wake(); }
  });

  /* ---------- Cabecera y progreso al hacer scroll ---------- */
  const scrollProgress = $('scrollProgress');
  let scrollTicking = false;
  function onScroll() {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(() => {
      scrollTicking = false;
      const y = window.scrollY || window.pageYOffset || 0;
      header.classList.toggle('is-scrolled', y > 28);
      if (scrollProgress) {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const p = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
        scrollProgress.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      }
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  onScroll();

  /* ---------- Revelado suave al entrar en pantalla ---------- */
  const revealEls = Array.from(document.querySelectorAll('[data-reveal]'));
  document.querySelectorAll('[data-reveal-group]').forEach((group) => {
    const items = Array.from(group.querySelectorAll('[data-reveal]'));
    items.forEach((el, i) => {
      el.style.setProperty('--rd', Math.min(i, 6) * 45 + 'ms');
    });
  });
  let revealIO = null;
  function revealAll() {
    if (revealIO) { revealIO.disconnect(); revealIO = null; }
    for (const el of revealEls) el.classList.add('is-in');
    document.documentElement.classList.remove('reveal-ready');
  }
  function setupReveal() {
    if (!revealEls.length) return;
    if (mq.matches || !('IntersectionObserver' in window)) { revealAll(); return; }
    document.documentElement.classList.add('reveal-ready');
    revealIO = new IntersectionObserver((entries) => {
      for (const en of entries) {
        if (!en.isIntersecting) continue;
        en.target.classList.add('is-in');
        revealIO.unobserve(en.target);
      }
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.01 });
    revealEls.forEach((el) => revealIO.observe(el));
  }
  setupReveal();

  /* ---------- Preferencia de movimiento reducido ---------- */
  function onMotionPref(e) {
    if (e.matches) {
      revealAll();
      if (playing) setPlaying(false, false);
      announce('Animación en pausa según tu preferencia de movimiento reducido. Pulsa Reanudar para verla.');
    }
  }
  if (mq.addEventListener) mq.addEventListener('change', onMotionPref);
  else if (mq.addListener) mq.addListener(onMotionPref);

  /* ---------- Arranque ---------- */
  function onFontsReady() {
    heroScene.atlas = null; heroScene.atlasKey = '';
    postalScene.atlas = null; postalScene.atlasKey = '';
    dirty.hero = dirty.postal = dirty.tree = true;
    last = 0;
    wake();
  }

  function init() {
    updateCount();
    windRange.style.setProperty('--fill', Math.round(state.wind * 100) + '%');
    windNum.textContent = String(Math.round(state.wind * 100));
    windWord.textContent = windWordFor(Math.round(state.wind * 100));
    windOutput.setAttribute('aria-label', 'Ventisca de nieve: ' + Math.round(state.wind * 100) + ' por ciento, ' + windWordFor(Math.round(state.wind * 100)).toLowerCase());
    applyPauseUI();
    applyWish(wishInput.value, false);
    setSongVolume(SONG_DEFAULT_VOLUME, false);
    syncSongProgress();

    fitHero();
    fitPostal();
    fitTree();
    heroScene.render();
    postalScene.render();
    tree.render();
    dirty.hero = dirty.postal = dirty.tree = false;

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(onFontsReady).catch(() => {});
    }
    if (playing) wake();

    // Pequeño aviso para quien navega con teclado o lector de pantalla.
    announce('Carta Para Juno. Escena en movimiento. Pulsa Pausar para detenerla; la canción solo suena si pulsas play.');
  }

  init();
})();
