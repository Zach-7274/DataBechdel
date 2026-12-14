/* ==========================================================================
   Bechdel | En chiffres — module de données partagé
   - charge le JSON une seule fois (fetch, avec repli local si file://)
   - prépare les agrégations par année et par décennie
   - décrit les 10 décennies et leurs deux affiches
   Règle : un film réussit le test uniquement si rating === 3.
   ========================================================================== */
(function () {
  'use strict';

  var JSON_URL = 'data/bechdel_genre.json';   // mêmes films que bechdel_complet.json + champ genres
  var FALLBACK_URL = 'data/bechdel_data.js';

  /* Décennies de la maquette : 1930s à 2020s, deux affiches chacune.
     La correspondance avec le JSON se fait par identifiant IMDb (certain). */
  var DECADES = [
    { d: 1930, films: [
      { file: '1931-city-lights.jpg', title: 'City Lights', year: 1931, imdb: 'tt0021749' },
      { file: '1933-king-kong.jpg', title: 'King Kong', year: 1933, imdb: 'tt0024216' } ] },
    { d: 1940, films: [
      { file: '1940-le-dictateur.jpg', title: 'Le Dictateur', year: 1940, imdb: 'tt0032553' },
      { file: '1942-casablanca.jpg', title: 'Casablanca', year: 1942, imdb: 'tt0034583' } ] },
    { d: 1950, films: [
      { file: '1953-tokyo-story.jpg', title: 'Tokyo Story', year: 1953, imdb: 'tt0046438' },
      { file: '1957-12-hommes-en-colere.jpg', title: '12 hommes en colère', year: 1957, imdb: 'tt0050083' } ] },
    { d: 1960, films: [
      { file: '1962-lawrence-d-arabie.jpg', title: 'Lawrence d’Arabie', year: 1962, imdb: 'tt0056172' },
      { file: '1963-8-1-2.jpg', title: '8½', year: 1963, imdb: 'tt0056801' } ] },
    { d: 1970, films: [
      { file: '1975-les-dents-de-la-mer.jpg', title: 'Les Dents de la mer', year: 1975, imdb: 'tt0073195' },
      { file: '1976-rocky.jpg', title: 'Rocky', year: 1976, imdb: 'tt0075148' } ] },
    { d: 1980, films: [
      { file: '1980-l-empire-contre-attaque.jpg', title: 'L’Empire contre-attaque', year: 1980, imdb: 'tt0080684' },
      { file: '1986-aliens-le-retour.jpg', title: 'Aliens, le retour', year: 1986, imdb: 'tt0090605' } ] },
    { d: 1990, films: [
      { file: '1994-forrest-gump.jpg', title: 'Forrest Gump', year: 1994, imdb: 'tt0109830' },
      { file: '1999-matrix.jpg', title: 'Matrix', year: 1999, imdb: 'tt0133093' } ] },
    { d: 2000, films: [
      { file: '2001-le-seigneur-des-anneaux.jpg', title: 'Le Seigneur des anneaux', year: 2001, imdb: 'tt0120737' },
      { file: '2009-avatar.jpg', title: 'Avatar', year: 2009, imdb: 'tt0499549' } ] },
    { d: 2010, films: [
      { file: '2012-the-dark-knight-rises.jpg', title: 'The Dark Knight Rises', year: 2012, imdb: 'tt1345836' },
      { file: '2015-mad-max-fury-road.jpg', title: 'Mad Max: Fury Road', year: 2015, imdb: 'tt1392190' } ] },
    { d: 2020, films: [
      { file: '2023-barbie.jpg', title: 'Barbie', year: 2023, imdb: 'tt1517268' },
      { file: '2026-backrooms.jpg', title: 'Backrooms', year: 2026, imdb: 'tt26657236' } ] }
  ];

  /* Genres du fichier bechdel_genre.json (clé → libellé affiché) */
  var GENRES = {
    drama: 'Drame', comedy: 'Comédie', action_adventure: 'Action / aventure', crime_mystery: 'Policier / mystère',
    other_meta: 'Autres / méta', horror: 'Horreur', fantasy_myth: 'Fantastique / mythe', sci_fi: 'Science-fiction',
    documentary_bio: 'Documentaire / bio', lgbt: 'LGBT', family_holiday: 'Famille / fêtes', music_arts: 'Musique / arts',
    western: 'Western', sports: 'Sport', animation: 'Animation'
  };

  var RATING_LABELS = [
    'Note 0 · moins de 2 femmes nommées',
    'Note 1 · deux femmes, sans dialogue entre elles',
    'Note 2 · elles parlent d’un homme',
    'Note 3 · test réussi'
  ];
  var RATING_COLORS = ['#6e1d3a', '#e8386d', '#ffb6c8', '#f2c27b'];

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.onload = resolve;
      s.onerror = function () { reject(new Error('Impossible de charger ' + src)); };
      document.head.appendChild(s);
    });
  }

  /* Normalise vers {t,i,r,d,y} : t titre, i imdb, r rating, d douteux (0/1), y année */
  function normalize(rows) {
    if (rows.length && rows[0].rating !== undefined) {
      return rows.map(function (f) {
        return { t: f.title, i: f.imdbid, r: f.rating, d: f.dubious ? 1 : 0, y: f.year, g: f.genres || [] };
      });
    }
    return rows;
  }

  function loadRows() {
    return fetch(JSON_URL)
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(normalize)
      .catch(function () {
        /* Ouverture directe du fichier (file://) : repli sur le même jeu de données en .js */
        if (window.BECHDEL_FALLBACK) return window.BECHDEL_FALLBACK;
        return loadScript(FALLBACK_URL).then(function () { return window.BECHDEL_FALLBACK; });
      });
  }

  function emptyBucket() {
    return { n: 0, pass: 0, nND: 0, passND: 0, ratings: [0, 0, 0, 0] };
  }

  function add(bucket, f) {
    bucket.n++;
    bucket.ratings[f.r]++;
    if (f.r === 3) bucket.pass++;
    if (!f.d) {
      bucket.nND++;
      if (f.r === 3) bucket.passND++;
    }
  }

  function finish(b) {
    b.rate = b.n ? (b.pass / b.n) * 100 : null;          // taux principal : rating === 3
    b.rateND = b.nND ? (b.passND / b.nND) * 100 : null;  // taux hors évaluations douteuses
    return b;
  }

  function build(rows) {
    var byYear = {}, byDecade = {}, byGenre = {}, total = emptyBucket(), byImdb = {}, withGenre = 0, memberships = 0;
    rows.forEach(function (f) {
      var y = f.y, dec = Math.floor(y / 10) * 10;
      (byYear[y] = byYear[y] || emptyBucket());
      (byDecade[dec] = byDecade[dec] || emptyBucket());
      add(byYear[y], f); add(byDecade[dec], f); add(total, f);
      byImdb[f.i] = f;
      /* un film est compté une fois dans chacun de ses genres (genres non exclusifs) */
      if (f.g && f.g.length) {
        withGenre++;
        f.g.forEach(function (k) { memberships++; add(byGenre[k] = byGenre[k] || emptyBucket(), f); });
      }
    });
    Object.keys(byYear).forEach(function (k) { finish(byYear[k]); });
    Object.keys(byDecade).forEach(function (k) { finish(byDecade[k]); });
    Object.keys(byGenre).forEach(function (k) { finish(byGenre[k]); });
    finish(total);

    /* films sélectionnés : on ne garde que les informations nécessaires */
    var decades = DECADES.map(function (def) {
      return {
        decade: def.d,
        stats: byDecade[def.d],
        films: def.films.map(function (fm) {
          var rec = byImdb[fm.imdb];
          var ok = rec && rec.y === fm.year;               // correspondance confirmée (id + année)
          return {
            file: fm.file, title: fm.title, year: fm.year, imdb: fm.imdb,
            src: 'assets/posters/' + fm.file,
            rating: ok ? rec.r : null,
            dubious: ok ? !!rec.d : null
          };
        })
      };
    });

    return { rows: rows, byYear: byYear, byDecade: byDecade, byGenre: byGenre, withGenre: withGenre, memberships: memberships, total: total, decades: decades };
  }

  var promise = null;
  function load() {
    if (!promise) promise = loadRows().then(build);   // une seule fois
    return promise;
  }

  /* Utilitaires */
  function pct(v, digits) {
    if (v === null || v === undefined || isNaN(v)) return '—';
    return v.toFixed(digits === undefined ? 0 : digits).replace('.', ',');
  }
  function nf(n) { return Number(n).toLocaleString('fr-FR'); }

  window.Bechdel = {
    load: load, DECADES: DECADES, GENRES: GENRES, RATING_LABELS: RATING_LABELS, RATING_COLORS: RATING_COLORS,
    pct: pct, nf: nf
  };
})();
