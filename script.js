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

  /* ---------- Frise : positions dans le repère du tapis (1440 × 3096) ---------- */
  var SW = 1440, SH = 3096, TICKET_W = 609, TICKET_H = 348;
  /* y : hauteur sur le tapis · l/r : bords gauche/droit du tapis à cette hauteur (mesurés sur le SVG)
     label : côté de l'intitulé · pop : côté d'ouverture du ticket · le point est au milieu de [l, r] */
  var LAYOUT = {
    1930: { y: 780,  l: 529, r: 635,  label: 'L', pop: 'R' },
    1940: { y: 910,  l: 389, r: 507,  label: 'L', pop: 'R' },
    1950: { y: 1060, l: 275, r: 419,  label: 'L', pop: 'R' },
    1960: { y: 1210, l: 251, r: 423,  label: 'L', pop: 'R' },
    1970: { y: 1360, l: 320, r: 522,  label: 'R', pop: 'R' },
    1980: { y: 1490, l: 440, r: 668,  label: 'R', pop: 'R' },
    1990: { y: 1610, l: 578, r: 831,  label: 'R', pop: 'L' },
    2000: { y: 1730, l: 718, r: 997,  label: 'R', pop: 'L' },
    2010: { y: 1860, l: 844, r: 1152, label: 'R', pop: 'L' },
    2020: { y: 2030, l: 928, r: 1274, label: 'R', pop: 'L' }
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
      var mx = Math.round((L.l + L.r) / 2), my = L.y;
      var side = L.label === 'L' ? -1 : 1;
      var ax = mx + side * 55, ay = my - 95;                 // fin du soulignement, côté repère
      var labelCx = ax + side * 171 / 2;

      /* connecteur */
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

      var popLeft = L.pop === 'R' ? mx + 50 : mx - 50 - TICKET_W;
      popLeft = Math.max(8, Math.min(SW - TICKET_W - 8, popLeft));
      var popTop = Math.max(0, Math.min(SH - TICKET_H, my - TICKET_H / 2));
      var pop = document.createElement('div');
      pop.className = 'ticket-pop'; pop.id = 'ticket-' + dec.decade;
      pop.style.setProperty('--px', pctX(popLeft)); pop.style.setProperty('--py', pctY(popTop));
      pop.style.setProperty('--ox', ((mx - popLeft) / TICKET_W * 100).toFixed(1) + '%');
      /* talon à l'extérieur : ticket ouvert à droite → talon à droite (contour 2), à gauche → talon à gauche (contour 1) */
      var ticket = Ticket.create(dec, { stub: L.pop === 'R' ? 'right' : 'left' });
      var close = document.createElement('button');
      close.type = 'button'; close.className = 'ticket-pop__close'; close.textContent = '×'; close.setAttribute('aria-label', 'Fermer le ticket des années ' + dec.decade);
      pop.appendChild(ticket.el); pop.appendChild(close);

      [label, pct, btn, pop].forEach(function (n) { li.appendChild(n); });
      list.appendChild(li);

      var g = { d: dec.decade, li: li, btn: btn, pop: pop, label: label, ticket: ticket, by: null };
      groups.push(g);

      function isMouse(e) { return e.pointerType === 'mouse'; }
      function hoverIn(e) {
        if (!isMouse(e) || mqSheet.matches) return;
        clearTimeout(timers[g.d]);
        if (!g.li.classList.contains('is-open')) { open(g, 'hover'); }
      }
      function hoverOut(e) {
        if (!isMouse(e) || mqSheet.matches) return;
        if (g.by !== 'hover') return;
        timers[g.d] = setTimeout(function () { closeGroup(g); }, 220);
      }
      [btn, label, pop].forEach(function (n) { n.addEventListener('pointerenter', hoverIn); n.addEventListener('pointerleave', hoverOut); });

      function onToggle() {
        if (g.li.classList.contains('is-open')) {
          if (g.by === 'hover') { g.by = 'click'; return; }      // clic après survol : on garde le ticket ouvert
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
    document.addEventListener('pointerdown', function (e) {
      if (!e.target.closest('.point')) closeAll();                // toucher en dehors : fermeture
    });

    stage.dataset.state = 'ready';
  }

  /* ---------- Analyses ---------- */
  function buildAnalysis(store) {
    Charts.line(document.getElementById('chart-years'), store, { from: 1930, to: 2026 });
    Charts.legend(document.getElementById('legend-ratings'));
    Charts.genre(document.getElementById('chart-stack'), store);

    /* tableau des valeurs du graphique 1 (pas de 5 ans, issu des mêmes agrégats) */
    var box = document.getElementById('values-table'), html = '';
    for (var y = 1930; y <= 2025; y += 5) {
      if (store.byYear[y]) html += '<div><span>' + y + '</span><strong>' + Bechdel.pct(store.byYear[y].rate, 1) + NB + '%</strong></div>';
    }
    box.innerHTML = html;

    /* tableau alternatif du graphique 2 */
    var t = document.getElementById('stack-table');
    var head = '<thead><tr><th scope="col">Genre</th><th scope="col">Films</th><th scope="col">Note 0</th><th scope="col">Note 1</th><th scope="col">Note 2</th><th scope="col">Note 3</th><th scope="col">% de réussite</th></tr></thead>';
    var rows = Charts.genreList(store).map(function (g) {
      var b = store.byGenre[g];
      return '<tr><th scope="row">' + (Bechdel.GENRE_LABELS[g] || g) + '</th><td>' + Bechdel.nf(b.n) + '</td>' + b.ratings.map(function (c) { return '<td>' + Bechdel.nf(c) + ' (' + Bechdel.pct(c / b.n * 100, 1) + NB + '%)</td>'; }).join('') + '<td>' + Bechdel.pct(b.rate, 1) + NB + '%</td></tr>';
    }).join('');
    t.insertAdjacentHTML('beforeend', head + '<tbody>' + rows + '</tbody>');

    /* méthodologie */
    var T = store.total, last = store.byYear[2026];
    document.getElementById('method-text').innerHTML =
      '<strong>Un film réussit le test uniquement lorsque rating&nbsp;=&nbsp;3</strong> (les notes 0, 1 et 2 sont des échecs). Part des films réussis = films notés 3 ÷ films évalués. Sur l’ensemble du fichier : ' +
      Bechdel.nf(T.pass) + ' films sur ' + Bechdel.nf(T.n) + ', soit <strong>' + Bechdel.pct(T.rate, 1) + '&nbsp;%</strong>.' +
      (last ? '</p><p>L’année 2026 est incomplète dans le fichier (' + last.n + ' films).' : '');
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
