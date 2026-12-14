/* ==========================================================================
   Bechdel | En chiffres — page d'accueil : navigation, frise, graphiques
   ========================================================================== */
(function () {
  'use strict';

  /* ---------- Navigation (menu mobile + section active) ---------- */
  var toggle = document.querySelector('.film-nav__toggle');
  var menu = document.getElementById('menu');
  if (toggle && menu) {
    toggle.addEventListener('click', function () {
      var open = menu.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(open));
    });
    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) { menu.classList.remove('is-open'); toggle.setAttribute('aria-expanded', 'false'); }
    });
  }
  var links = {};
  document.querySelectorAll('[data-spy]').forEach(function (a) { links[a.dataset.spy] = a; });
  if ('IntersectionObserver' in window) {
    var visible = {};
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { visible[en.target.id] = en.isIntersecting ? en.intersectionRatio : 0; });
      var best = null, bestV = 0;
      Object.keys(visible).forEach(function (id) { if (visible[id] > bestV) { best = id; bestV = visible[id]; } });
      Object.keys(links).forEach(function (id) {
        links[id].classList.toggle('is-active', id === best);
        if (id === best) links[id].setAttribute('aria-current', 'true'); else links[id].removeAttribute('aria-current');
      });
    }, { threshold: [0, 0.1, 0.25, 0.5] });
    Object.keys(links).forEach(function (id) { var s = document.getElementById(id); if (s) spy.observe(s); });
  }

  /* ---------- Retour en haut de page ---------- */
  document.querySelectorAll('.back-to-top').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, left: 0, behavior: reduce ? 'auto' : 'smooth' });
      if (history.replaceState) history.replaceState(null, '', location.pathname + location.search);
    });
  });

  /* ---------- Frise : positions dans le repère du tapis (1440 × 3096) ---------- */
  var SW = 1440, SH = 3096, TICKET_W = 609, TICKET_H = 348;
  /* x,y : centre du tapis à cette hauteur (mesuré sur le SVG) · l/r : bords du tapis
     label : L/R (côté de l'intitulé) ou C (centré) · pop : côté d'ouverture du ticket (R, L ou U = au-dessus) */
  var LAYOUT = {
    1930: { x: 567,  y: 790,  l: 521, r: 613,  label: 'L', pop: 'R' },
    1940: { x: 388,  y: 985,  l: 324, r: 453,  label: 'L', pop: 'R' },
    1950: { x: 331,  y: 1180, l: 248, r: 415,  label: 'L', pop: 'R' },
    1960: { x: 432,  y: 1375, l: 332, r: 533,  label: 'L', pop: 'R' },
    1970: { x: 642,  y: 1570, l: 530, r: 754,  label: 'R', pop: 'R' },
    1980: { x: 893,  y: 1760, l: 750, r: 1036, label: 'R', pop: 'L' },
    1990: { x: 1066, y: 1950, l: 902, r: 1230, label: 'R', pop: 'L' },
    2000: { x: 1102, y: 2150, l: 916, r: 1289, label: 'L', pop: 'U' },
    2010: { x: 962,  y: 2340, l: 776, r: 1148, label: 'L', pop: 'U' },
    2020: { x: 720,  y: 2750, l: 330, r: 1035, label: 'C', pop: 'U' }   // milieu de la partie basse, au-dessus du bouton
  };

  function pctX(x) { return (x / SW * 100).toFixed(3) + '%'; }
  function pctY(y) { return (y / SH * 100).toFixed(3) + '%'; }
  var NB = '\u202f';

  function buildTimeline(store) {
    var stage = document.getElementById('stage');
    var list = document.getElementById('points');
    var svg = stage.querySelector('.stage__links');
    var groups = [], timers = {};
    var mqSheet = window.matchMedia('(max-width: 899px)');

    store.decades.forEach(function (dec) {
      var L = LAYOUT[dec.decade];
      var mx = L.x, my = L.y;
      var ax, ay, labelCx;
      if (L.label === 'C') { ax = mx; ay = my - 85; labelCx = mx; }
      else if (L.label === 'L') { ax = L.l - 30; ay = my - 70; labelCx = ax - 171 / 2; }
      else { ax = L.r + 30; ay = my - 70; labelCx = ax + 171 / 2; }

      var line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', ax); line.setAttribute('y1', ay); line.setAttribute('x2', mx); line.setAttribute('y2', my);
      svg.appendChild(line);

      var li = document.createElement('li');
      li.className = 'point'; li.dataset.decade = dec.decade;

      var label = document.createElement('span');
      label.className = 'point__label'; label.textContent = dec.decade + 's'; label.setAttribute('aria-hidden', 'true');
      label.style.left = pctX(labelCx); label.style.top = pctY(ay);

      var pct = document.createElement('span');
      pct.className = 'point__pct'; pct.setAttribute('aria-hidden', 'true');
      pct.textContent = Bechdel.pct(dec.stats.rate, 0) + NB + '% de réussite';
      pct.style.left = pctX(labelCx); pct.style.top = pctY(ay);

      var btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'point__btn';
      btn.style.left = pctX(mx); btn.style.top = pctY(my);
      btn.setAttribute('aria-expanded', 'false');
      btn.setAttribute('aria-controls', 'ticket-' + dec.decade);
      btn.setAttribute('aria-label', 'Années ' + dec.decade + ' : ' + Bechdel.pct(dec.stats.rate, 1) + ' % de réussite. Afficher le ticket');

      var popLeft, popTop;
      if (L.pop === 'U') { popLeft = mx - TICKET_W / 2; popTop = my - TICKET_H - 90; }
      else {
        popLeft = L.pop === 'R' ? L.r + 30 : L.l - 30 - TICKET_W;
        popTop = my - TICKET_H / 2;
      }
      popLeft = Math.max(8, Math.min(SW - TICKET_W - 8, popLeft));
      popTop = Math.max(0, Math.min(SH - TICKET_H - 60, popTop));
      var pop = document.createElement('div');
      pop.className = 'ticket-pop'; pop.id = 'ticket-' + dec.decade;
      pop.style.setProperty('--px', pctX(popLeft)); pop.style.setProperty('--py', pctY(popTop));
      pop.style.setProperty('--ox', Math.max(0, Math.min(100, (mx - popLeft) / TICKET_W * 100)).toFixed(1) + '%');
      var ticket = Ticket.create(dec, { stub: L.pop === 'L' ? 'left' : 'right' });
      var info = document.createElement('p');
      info.className = 'ticket-pop__info';
      info.textContent = 'Années ' + dec.decade + ' · ' + Bechdel.nf(dec.stats.n) + ' films évalués · ' + Bechdel.nf(dec.stats.pass) + ' ont réussi le test';
      var close = document.createElement('button');
      close.type = 'button'; close.className = 'ticket-pop__close'; close.textContent = '×'; close.setAttribute('aria-label', 'Fermer le ticket des années ' + dec.decade);
      pop.appendChild(ticket.el); pop.appendChild(info); pop.appendChild(close);

      [label, pct, btn, pop].forEach(function (n) { li.appendChild(n); });
      list.appendChild(li);

      var g = { d: dec.decade, li: li, btn: btn, pop: pop, label: label, ticket: ticket, by: null };
      groups.push(g);

      function isMouse(e) { return e.pointerType === 'mouse'; }
      function hoverIn(e) {
        if (!isMouse(e) || mqSheet.matches) return;
        clearTimeout(timers[g.d]);
        if (!g.li.classList.contains('is-open')) open(g, 'hover');
      }
      function hoverOut(e) {
        if (!isMouse(e) || mqSheet.matches || g.by !== 'hover') return;
        timers[g.d] = setTimeout(function () { closeGroup(g); }, 220);
      }
      [btn, label, pop].forEach(function (n) { n.addEventListener('pointerenter', hoverIn); n.addEventListener('pointerleave', hoverOut); });

      function onToggle() {
        if (g.li.classList.contains('is-open')) {
          if (g.by === 'hover') { g.by = 'click'; return; }
          closeGroup(g);
        } else open(g, 'click');
      }
      btn.addEventListener('click', onToggle);
      label.addEventListener('click', onToggle);
      close.addEventListener('click', function () { closeGroup(g); btn.focus(); });
    });

    function open(g, by) {
      groups.forEach(function (o) { if (o !== g) closeGroup(o); });
      g.li.classList.add('is-open'); g.li.style.zIndex = 10; g.btn.setAttribute('aria-expanded', 'true'); g.by = by;
      g.ticket.render();
    }
    function closeGroup(g) {
      g.li.classList.remove('is-open'); g.li.style.zIndex = ''; g.btn.setAttribute('aria-expanded', 'false'); g.by = null;
    }
    function closeAll() { groups.forEach(closeGroup); }

    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeAll(); });
    document.addEventListener('pointerdown', function (e) { if (!e.target.closest('.point')) closeAll(); });

    stage.dataset.state = 'ready';
  }

  /* ---------- Analyses ---------- */
  function buildAnalysis(store) {
    Charts.line(document.getElementById('chart-years'), store, { from: 1930, to: 2026 });
    Charts.legend(document.getElementById('legend-ratings'));
    Charts.genres(document.getElementById('chart-stack'), store);

    /* tableau des valeurs du graphique 1 (pas de 5 ans, issu des mêmes agrégats) */
    var box = document.getElementById('values-table'), html = '';
    for (var y = 1930; y <= 2025; y += 5) {
      if (store.byYear[y]) html += '<div><span>' + y + '</span><strong>' + Bechdel.pct(store.byYear[y].rate, 1) + NB + '%</strong></div>';
    }
    box.innerHTML = html;

    /* tableau alternatif du graphique 2 (genres) */
    var keys = Charts.genreOrder(store);
    var t = document.getElementById('stack-table');
    var head = '<thead><tr><th scope="col">Genre</th><th scope="col">Films</th><th scope="col">Note 0</th><th scope="col">Note 1</th><th scope="col">Note 2</th><th scope="col">Note 3</th><th scope="col">Taux de réussite</th></tr></thead>';
    var rows = keys.map(function (k) {
      var b = store.byGenre[k];
      return '<tr><th scope="row">' + Bechdel.GENRES[k] + '</th><td>' + Bechdel.nf(b.n) + '</td>' + b.ratings.map(function (c) { return '<td>' + Bechdel.nf(c) + ' (' + Bechdel.pct(c / b.n * 100, 1) + NB + '%)</td>'; }).join('') + '<td>' + Bechdel.pct(b.rate, 1) + NB + '%</td></tr>';
    }).join('');
    t.insertAdjacentHTML('beforeend', head + '<tbody>' + rows + '</tbody>');

    /* méthode du graphique par genre */
    var T = store.total, none = T.n - store.withGenre;
    document.getElementById('genre-method').innerHTML =
      '<strong>Méthode :</strong> un film peut appartenir à plusieurs genres. Il est donc compté une fois dans chacun de ses genres : les genres ne s’additionnent pas (' + Bechdel.nf(store.memberships) + ' appartenances pour ' + Bechdel.nf(store.withGenre) + ' films) et, dans un même genre, aucun film n’est compté deux fois. ' +
      Bechdel.nf(none) + ' films sans genre renseigné sont exclus de ce graphique. Taux de réussite = films notés 3 ÷ films du genre.';

    /* méthodologie : principal (rating === 3) vs complémentaire (hors dubious) */
    var dub = T.n - T.nND;
    var gaps = store.decades.map(function (d) { return d.stats.rate - d.stats.rateND; });
    var gMin = Math.min.apply(null, gaps), gMax = Math.max.apply(null, gaps);
    var last = store.byYear[2026];
    document.getElementById('method-text').innerHTML =
      '<strong>Taux principal</strong> : un film réussit le test uniquement lorsque <strong>rating&nbsp;=&nbsp;3</strong> (les notes 0, 1 et 2 sont des échecs). Part des films réussis = films notés 3 ÷ films évalués. Sur l’ensemble du fichier : ' +
      Bechdel.nf(T.pass) + ' films sur ' + Bechdel.nf(T.n) + ', soit <strong>' + Bechdel.pct(T.rate, 1) + '&nbsp;%</strong>.' +
      '</p><p><strong>Indicateur complémentaire</strong> : même calcul en excluant les ' + Bechdel.nf(dub) + ' films dont l’évaluation est marquée <em>dubious</em> (' + Bechdel.nf(T.passND) + ' sur ' + Bechdel.nf(T.nND) + ', soit <strong>' + Bechdel.pct(T.rateND, 1) + '&nbsp;%</strong>). ' +
      'Selon les décennies, l’écart entre les deux taux va de ' + Bechdel.pct(gMin, 1) + ' à ' + Bechdel.pct(gMax, 1) + ' points : les évaluations douteuses tirent le taux principal légèrement vers le haut, sans changer la tendance.' +
      '</p><p>' + (last ? 'L’année 2026 est incomplète dans le fichier (' + last.n + ' films).' : '');
  }

  /* ---------- Démarrage ---------- */
  Bechdel.load().then(function (store) {
    buildTimeline(store);
    buildAnalysis(store);
  }).catch(function (err) {
    var s = document.querySelector('.stage__loading');
    if (s) s.textContent = 'Les données n’ont pas pu être chargées.';
    if (window.console) console.error(err);
  });
})();
