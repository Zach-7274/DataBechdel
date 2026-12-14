/* ==========================================================================
   Tickets dessinés avec l'API Canvas (CanvasRenderingContext2D)
   - contour SVG de la maquette chargé puis dessiné avec drawImage()
   - affiches : drawImage() · textes : fillText() · cadres/pois : tracés
   - redimensionnement, ratio de pixels, survol/toucher, zones interactives
   ========================================================================== */
(function () {
  'use strict';

  var W = 618, H = 353;                       // dimensions logiques (= contours SVG)
  var POSTER_W = 140, POSTER_H = 192, POSTER_Y = 66.5;
  var COLORS = { head: '#ff9dba', year: '#fff3e5', name: '#e1bcc8', score: '#ffc0d4', frame: '#5b5057', dots: '#ecc09e', hover: '#ff5d8f' };
  var NBSP = '\u202f';

  var cache = {};
  function loadImage(src) {
    if (!cache[src]) {
      cache[src] = new Promise(function (resolve) {
        var img = new Image();
        img.onload = function () { resolve(img); };
        img.onerror = function () { resolve(null); };   // ne casse jamais le dessin
        img.src = src;
      });
    }
    return cache[src];
  }

  function fontsReady() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.all([
      document.fonts.load('48px Limelight'),
      document.fonts.load('600 14px Roboto')
    ]).catch(function () {});
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /* Ajuste la taille de police pour que le texte tienne dans maxW */
  function fitFont(ctx, text, weight, size, family, maxW, minSize) {
    var s = size;
    ctx.font = weight + ' ' + s + 'px ' + family;
    while (ctx.measureText(text).width > maxW && s > minSize) {
      s -= 0.5;
      ctx.font = weight + ' ' + s + 'px ' + family;
    }
    return s;
  }

  function drawPoster(ctx, img, x, y, lift) {
    ctx.save();
    var cx = x + POSTER_W / 2, cy = y + POSTER_H / 2, k = 1 + 0.06 * lift;
    ctx.translate(cx, cy); ctx.scale(k, k); ctx.translate(-cx, -cy);
    if (lift > 0) { ctx.shadowColor = 'rgba(255,157,186,' + (0.55 * lift) + ')'; ctx.shadowBlur = 18 * lift; }
    // cadre de pellicule
    roundRect(ctx, x, y, POSTER_W, POSTER_H, 8);
    ctx.fillStyle = COLORS.frame; ctx.fill();
    ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0;
    // affiche (cover) — drawImage avec rognage source
    var px = x + 8.3, py = y + 8.3, pw = POSTER_W - 16.6, ph = POSTER_H - 16.6;
    ctx.save();
    roundRect(ctx, px, py, pw, ph, 2); ctx.clip();
    if (img) {
      var ir = img.width / img.height, br = pw / ph, sx = 0, sy = 0, sw = img.width, sh = img.height;
      if (ir > br) { sw = img.height * br; sx = (img.width - sw) / 2; } else { sh = img.width / br; sy = (img.height - sh) / 2; }
      ctx.drawImage(img, sx, sy, sw, sh, px, py, pw, ph);
    } else {
      ctx.fillStyle = '#2a1018'; ctx.fillRect(px, py, pw, ph);
    }
    ctx.restore();
    // pois dorés (perforations)
    ctx.fillStyle = COLORS.dots;
    var i, n;
    for (n = 0, i = x + 8; i <= x + POSTER_W - 6; i += 12.4, n++) {
      ctx.beginPath(); ctx.arc(i, y + 4.2, 1.9, 0, 6.2832); ctx.fill();
      ctx.beginPath(); ctx.arc(i, y + POSTER_H - 4.2, 1.9, 0, 6.2832); ctx.fill();
    }
    for (i = y + 8; i <= y + POSTER_H - 6; i += 12.5) {
      ctx.beginPath(); ctx.arc(x + 4.2, i, 1.9, 0, 6.2832); ctx.fill();
      ctx.beginPath(); ctx.arc(x + POSTER_W - 4.2, i, 1.9, 0, 6.2832); ctx.fill();
    }
    ctx.restore();
  }

  /* Géométrie selon le côté du talon : 'right' = contour-ticket-2, 'left' = contour-ticket-1 */
  function geometry(stub) {
    var cx = stub === 'right' ? 242 : 385;
    return {
      cx: cx,
      posters: [{ x: cx - 94 - POSTER_W / 2, y: POSTER_Y }, { x: cx + 94 - POSTER_W / 2, y: POSTER_Y }],
      stub: stub === 'right' ? { x: 470, y: 0, w: 148, h: H } : { x: 0, y: 0, w: 150, h: H },
      yearX: stub === 'right' ? 543 : 76
    };
  }

  function create(decade, options) {
    options = options || {};
    var stub = options.stub || 'right';
    var geo = geometry(stub);
    var contourSrc = 'assets/ticket/contour-ticket-' + (stub === 'right' ? '2' : '1') + '.svg';
    var stats = decade.stats;
    var rateText = Bechdel.pct(stats.rate, 0) + NBSP + '% de réussite';

    var label = 'Années ' + decade.decade + ' : ' + Bechdel.pct(stats.rate, 1) + ' % des ' + Bechdel.nf(stats.n) +
      ' films évalués réussissent le test. Films présentés : ' +
      decade.films.map(function (f) { return f.title + ' (' + f.year + '), note ' + (f.rating === null ? 'non disponible' : f.rating + ' sur 3'); }).join(' ; ') + '.';

    var el;
    if (options.link === false) { el = document.createElement('div'); el.setAttribute('role', 'img'); }
    else { el = document.createElement('a'); el.href = 'decennie.html?d=' + decade.decade; }
    el.className = 'ticket ticket--' + stub;
    el.setAttribute('aria-label', label + (options.link === false ? '' : ' Ouvrir la page de la décennie.'));

    var canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.textContent = label;                       // repli si Canvas indisponible
    el.appendChild(canvas);
    var ctx = canvas.getContext('2d');

    var state = { imgs: [null, null], contour: null, lift: [0, 0], stubHover: 0, target: { p: [0, 0], s: 0 }, raf: 0, ready: false };

    function render() {
      var dpr = window.devicePixelRatio || 1;
      var cssW = el.clientWidth || W;
      var cssH = cssW * H / W;
      var pw = Math.round(cssW * dpr), ph = Math.round(cssH * dpr);
      if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
      canvas.style.height = cssH + 'px';
      var k = pw / W;
      ctx.setTransform(k, 0, 0, k, 0, 0);
      ctx.clearRect(0, 0, W, H);

      if (state.contour) ctx.drawImage(state.contour, 0, 0, W, H);
      else { roundRect(ctx, 6, 8, W - 12, H - 16, 14); ctx.fillStyle = '#361522'; ctx.fill(); ctx.strokeStyle = '#ff9dba'; ctx.lineWidth = 3; ctx.stroke(); }

      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';

      // titre : « XX % de réussite »
      var fs = fitFont(ctx, rateText, '400', 48, 'Limelight, serif', 420, 26);
      ctx.fillStyle = COLORS.head;
      ctx.fillText(rateText, geo.cx, 52);

      // affiches, titres, notes
      decade.films.forEach(function (f, i) {
        var g = geo.posters[i], mx = g.x + POSTER_W / 2;
        drawPoster(ctx, state.imgs[i], g.x, g.y, state.lift[i]);
        var name = f.title + ' - ' + f.year;
        ctx.textBaseline = 'alphabetic';
        fitFont(ctx, name, '600', 14.5, 'Roboto, Arial, sans-serif', 176, 10);
        ctx.fillStyle = COLORS.name;
        ctx.fillText(name, mx, 272);
        ctx.font = '600 40px Roboto, Arial, sans-serif';
        ctx.fillStyle = state.lift[i] > 0.5 ? '#ffffff' : COLORS.score;
        ctx.textBaseline = 'middle';
        ctx.fillText(f.rating === null ? '–/3' : f.rating + '/3', mx, 308);
      });

      // année verticale sur le talon (chaque chiffre l'un sous l'autre)
      var digits = String(decade.decade).split('');
      ctx.font = '400 92px Limelight, serif';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = state.stubHover > 0.4 ? COLORS.hover : COLORS.year;
      digits.forEach(function (c, i) { ctx.fillText(c, geo.yearX, 176.5 + (i - 1.5) * 72); });
    }

    function animate() {
      var moving = false, i;
      for (i = 0; i < 2; i++) {
        var d = state.target.p[i] - state.lift[i];
        if (Math.abs(d) > 0.01) { state.lift[i] += d * 0.25; moving = true; } else state.lift[i] = state.target.p[i];
      }
      var ds = state.target.s - state.stubHover;
      if (Math.abs(ds) > 0.01) { state.stubHover += ds * 0.25; moving = true; } else state.stubHover = state.target.s;
      render();
      state.raf = moving ? requestAnimationFrame(animate) : 0;
    }
    function kick() { if (!state.raf) state.raf = requestAnimationFrame(animate); }

    /* Détection des zones interactives (coordonnées logiques du ticket) */
    function hit(ev) {
      var r = canvas.getBoundingClientRect();
      var x = (ev.clientX - r.left) * W / r.width, y = (ev.clientY - r.top) * H / r.height;
      for (var i = 0; i < 2; i++) {
        var g = geo.posters[i];
        if (x >= g.x && x <= g.x + POSTER_W && y >= g.y && y <= g.y + POSTER_H + 70) return { zone: 'poster', i: i };
      }
      var s = geo.stub;
      if (x >= s.x && x <= s.x + s.w) return { zone: 'stub' };
      return { zone: 'none' };
    }
    canvas.addEventListener('pointermove', function (ev) {
      var h = hit(ev);
      state.target.p = [h.zone === 'poster' && h.i === 0 ? 1 : 0, h.zone === 'poster' && h.i === 1 ? 1 : 0];
      state.target.s = h.zone === 'stub' ? 1 : 0;
      kick();
    });
    canvas.addEventListener('pointerleave', function () { state.target.p = [0, 0]; state.target.s = 0; kick(); });
    el.addEventListener('focus', function () { state.target.s = 1; kick(); });
    el.addEventListener('blur', function () { state.target.s = 0; kick(); });

    if (window.ResizeObserver) new ResizeObserver(function () { render(); }).observe(el);
    else window.addEventListener('resize', render);

    // chargement des ressources puis dessin
    Promise.all([loadImage(contourSrc), loadImage(decade.films[0].src), loadImage(decade.films[1].src), fontsReady()]).then(function (r) {
      state.contour = r[0]; state.imgs = [r[1], r[2]]; state.ready = true; el.dataset.ready = '1'; render();
    });
    render();

    return { el: el, canvas: canvas, render: render, decade: decade.decade, stub: stub };
  }

  window.Ticket = { create: create, W: W, H: H };
})();
