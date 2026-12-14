/* Page décennale commune : decennie.html?d=1930 */
(function () {
  'use strict';
  var NB = '\u202f';
  var toggle = document.querySelector('.film-nav__toggle'), menu = document.getElementById('menu');
  toggle.addEventListener('click', function () { toggle.setAttribute('aria-expanded', String(menu.classList.toggle('is-open'))); });

  var param = parseInt(new URLSearchParams(location.search).get('d'), 10);
  var VERDICT = ['Moins de deux femmes nommées', 'Deux femmes, sans dialogue entre elles', 'Elles parlent d’un homme', 'Test réussi'];

  function fail(msg) {
    document.getElementById('dec-titre').textContent = 'Décennie introuvable';
    document.getElementById('dec-sub').innerHTML = msg + ' <a href="index.html#frise" style="color:#ffc0d4">Retour à la frise</a>';
  }

  Bechdel.load().then(function (store) {
    var idx = store.decades.findIndex(function (x) { return x.decade === param; });
    if (idx < 0) return fail('Choisissez une décennie entre 1930 et 2020.');
    var dec = store.decades[idx], b = dec.stats, D = dec.decade;

    document.title = 'Années ' + D + ' — Bechdel | En chiffres';
    document.getElementById('dec-titre').textContent = 'Années ' + D;
    document.getElementById('crumb-dec').textContent = 'Années ' + D;
    document.getElementById('dec-sub').textContent = Bechdel.pct(b.rate, 1) + ' % des films évalués réussissent le test';

    var holder = document.getElementById('dec-ticket');
    holder.appendChild(Ticket.create(dec, { stub: 'right', link: false }).el);

    document.getElementById('stats').innerHTML =
      stat(Bechdel.pct(b.rate, 1) + NB + '%', 'de réussite (rating = 3)') +
      stat(Bechdel.nf(b.n), 'films évalués') +
      stat(Bechdel.nf(b.pass), 'films ayant réussi le test');
    function stat(v, l) { return '<div class="stat"><span class="stat__value">' + v + '</span><span class="stat__label">' + l + '</span></div>'; }

    document.getElementById('films').innerHTML = dec.films.map(function (f) {
      var score = f.rating === null ? '–/3' : f.rating + '/3';
      return '<article class="film"><img class="film__poster" src="' + f.src + '" alt="Affiche de ' + f.title + ' (' + f.year + ')" width="500" height="750" loading="lazy">' +
        '<div><h3>' + f.title + '</h3><p class="film__year">' + f.year + '</p><p class="film__score">' + score + '</p>' +
        '<p class="film__verdict">' + (f.rating === null ? 'Note non confirmée dans les données' : VERDICT[f.rating]) + '</p></div></article>';
    }).join('');

    var yrs = [];
    for (var y = D; y < D + 10; y++) if (store.byYear[y]) yrs.push(y);
    var best = yrs.reduce(function (a, c) { return store.byYear[c].rate > store.byYear[a].rate ? c : a; });
    var low = yrs.reduce(function (a, c) { return store.byYear[c].rate < store.byYear[a].rate ? c : a; });
    var prev = store.decades[idx - 1];
    var lead = 'Meilleure année : ' + best + ' (' + Bechdel.pct(store.byYear[best].rate, 1) + ' %) · moins bonne : ' + low + ' (' + Bechdel.pct(store.byYear[low].rate, 1) + ' %).';
    if (prev) { var diff = b.rate - prev.stats.rate; lead += ' Par rapport aux années ' + prev.decade + ' : ' + (diff >= 0 ? '+' : '−') + Bechdel.pct(Math.abs(diff), 1) + ' point(s).'; }
    document.getElementById('gy-lead').textContent = lead;
    document.getElementById('gy-alt').textContent = 'Histogramme du pourcentage de films réussissant le test pour chaque année des années ' + D + '. ' + lead;
    Charts.decadeYears(document.getElementById('chart-dec-years'), store, D);

    Charts.legend(document.getElementById('dec-legend'));
    Charts.decadeDonut(document.getElementById('chart-dec-donut'), store, D);
    document.getElementById('gd-alt').textContent = 'Répartition des notes 0 à 3 : ' + b.ratings.map(function (c, i) { return 'note ' + i + ' : ' + c + ' films'; }).join(', ') + '.';

    document.getElementById('dec-table').innerHTML =
      '<caption class="visually-hidden">Détail des notes, années ' + D + '</caption><thead><tr><th scope="col">Note</th><th scope="col">Films</th><th scope="col">Part</th></tr></thead><tbody>' +
      b.ratings.map(function (c, i) { return '<tr><th scope="row">' + Bechdel.RATING_LABELS[i] + '</th><td>' + Bechdel.nf(c) + '</td><td>' + Bechdel.pct(c / b.n * 100, 1) + NB + '%</td></tr>'; }).join('') +
      '<tr><th scope="row">Total évalué</th><td>' + Bechdel.nf(b.n) + '</td><td>100' + NB + '%</td></tr></tbody>';
    document.getElementById('dec-method').textContent =
      'Films notés 3 ÷ films évalués = ' + b.pass + ' ÷ ' + b.n + ' = ' + Bechdel.pct(b.rate, 1) + ' %.';

    var next = store.decades[idx + 1];
    document.getElementById('dec-nav').innerHTML =
      (prev ? '<a href="decennie.html?d=' + prev.decade + '"><small>Décennie précédente</small>Années ' + prev.decade + '</a>' : '<a class="is-empty" aria-hidden="true" tabindex="-1">&nbsp;</a>') +
      '<a class="dec-nav__home" href="index.html#frise"><small>Retour</small>Accueil</a>' +
      (next ? '<a href="decennie.html?d=' + next.decade + '"><small>Décennie suivante</small>Années ' + next.decade + '</a>' : '<a class="is-empty" aria-hidden="true" tabindex="-1">&nbsp;</a>');
    document.getElementById('dec-main').hidden = false;
  }).catch(function (e) { fail('Les données n’ont pas pu être chargées.'); console.error(e); });
})();
