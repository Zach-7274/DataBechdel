/* ==========================================================================
   Graphiques Chart.js — tous les chiffres viennent des données réelles
   ========================================================================== */
(function () {
  'use strict';

  var C = { cream: '#fff3e5', soft: '#e1bcc8', pink: '#ff7aa5', pinkLight: '#ffc0d4', grid: 'rgba(255,192,212,0.14)', bg: '#2b0c16' };
  var NB = '\u202f';

  function base() {
    Chart.defaults.font.family = 'Roboto, Arial, sans-serif';
    Chart.defaults.color = C.soft;
    Chart.defaults.animation.duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 700;
  }

  function tooltipStyle() {
    return { backgroundColor: '#fff3e5', titleColor: '#20080f', bodyColor: '#3a1220', borderColor: '#ff9dba', borderWidth: 1, padding: 10, cornerRadius: 6, displayColors: true, boxPadding: 4 };
  }

  /* Graphique 1 : part de films avec rating === 3, année par année */
  function line(canvas, store, opts) {
    base(); opts = opts || {};
    var from = opts.from || 1930, to = opts.to || 2026;
    var years = [];
    for (var y = from; y <= to; y++) if (store.byYear[y]) years.push(y);
    var main = years.map(function (y) { return +store.byYear[y].rate.toFixed(2); });
    return new Chart(canvas, {
      type: 'line',
      data: {
        labels: years,
        datasets: [
          { label: 'Films réussissant le test (rating = 3)', data: main, borderColor: C.pinkLight, backgroundColor: 'rgba(255,122,165,0.16)', fill: true, borderWidth: 2.5, tension: 0.25, pointRadius: window.innerWidth < 600 ? 1.5 : 2.5, pointHoverRadius: 6, pointBackgroundColor: C.pink, pointBorderColor: C.cream }
        ]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        scales: {
          y: { min: 0, max: 100, ticks: { stepSize: 20, callback: function (v) { return v + NB + '%'; } }, grid: { color: C.grid }, title: { display: false } },
          x: { grid: { display: false }, ticks: { maxRotation: 0, autoSkip: true, maxTicksLimit: window.innerWidth < 600 ? 5 : 10 } }
        },
        plugins: {
          legend: { display: false },
          tooltip: Object.assign(tooltipStyle(), {
            callbacks: {
              title: function (items) { return 'Année ' + items[0].label; },
              label: function (item) {
                var b = store.byYear[years[item.dataIndex]];
                return ' ' + Bechdel.pct(b.rate, 1) + ' % (' + b.pass + ' films sur ' + b.n + ')';
              }
            }
          })
        }
      }
    });
  }

  /* Genres triés par taux de réussite décroissant (un film compte une fois dans chacun de ses genres) */
  function genreOrder(store) {
    return Object.keys(store.byGenre).sort(function (a, b) { return store.byGenre[b].rate - store.byGenre[a].rate; });
  }

  /* Graphique 2 : barres empilées 100 % — répartition des notes 0 à 3 par genre */
  function genres(canvas, store) {
    base();
    var keys = genreOrder(store);
    var labels = keys.map(function (k) { return Bechdel.GENRES[k] || k; });
    var datasets = [0, 1, 2, 3].map(function (r) {
      return {
        label: Bechdel.RATING_LABELS[r],
        data: keys.map(function (k) { var b = store.byGenre[k]; return +(b.ratings[r] / b.n * 100).toFixed(2); }),
        backgroundColor: Bechdel.RATING_COLORS[r], borderColor: '#2b0c16', borderWidth: 1.5, borderSkipped: false, maxBarThickness: 26
      };
    });
    var plugin = {
      id: 'genreLabels',
      afterDatasetsDraw: function (chart) {
        var ctx = chart.ctx; ctx.save();
        ctx.font = '500 11px Roboto, Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        chart.data.datasets.forEach(function (ds, di) {
          chart.getDatasetMeta(di).data.forEach(function (bar, i) {
            if (Math.abs(bar.x - bar.base) < 30) return;
            ctx.fillStyle = di < 2 ? '#fff3e5' : '#2b0c16';
            ctx.fillText(Math.round(ds.data[i]) + NB + '%', (bar.x + bar.base) / 2, bar.y);
          });
        });
        ctx.textAlign = 'right'; ctx.font = '600 13px Roboto, Arial'; ctx.fillStyle = '#ffc0d4';
        chart.getDatasetMeta(3).data.forEach(function (bar, i) { ctx.fillText(Bechdel.pct(store.byGenre[keys[i]].rate, 1) + NB + '%', chart.width - 4, bar.y); });
        ctx.restore();
      }
    };
    return new Chart(canvas, {
      type: 'bar',
      data: { labels: labels, datasets: datasets },
      options: {
        indexAxis: 'y', responsive: true, maintainAspectRatio: false,
        layout: { padding: { right: 58 } },
        scales: {
          x: { stacked: true, min: 0, max: 100, ticks: { stepSize: 20, callback: function (v) { return v + NB + '%'; } }, grid: { color: C.grid } },
          y: { stacked: true, grid: { display: false }, ticks: { color: C.cream, font: { weight: '500', size: window.innerWidth < 600 ? 10 : 12 }, autoSkip: false } }
        },
        plugins: {
          legend: { display: false },
          tooltip: Object.assign(tooltipStyle(), {
            callbacks: {
              title: function (items) { return items[0].label + ' · ' + Bechdel.nf(store.byGenre[keys[items[0].dataIndex]].n) + ' films'; },
              label: function (item) {
                var b = store.byGenre[keys[item.dataIndex]];
                return ' ' + Bechdel.RATING_LABELS[item.datasetIndex].split(' · ')[0] + ' : ' + Bechdel.pct(item.raw, 1) + ' % (' + Bechdel.nf(b.ratings[item.datasetIndex]) + ' films)';
              }
            }
          })
        }
      },
      plugins: [plugin]
    });
  }

  /* Légende HTML (style de la maquette) */
  function legend(container) {
    container.innerHTML = '';
    Bechdel.RATING_LABELS.forEach(function (txt, i) {
      var li = document.createElement('li');
      li.innerHTML = '<span class="dot" style="background:' + Bechdel.RATING_COLORS[i] + '"></span>' + txt;
      container.appendChild(li);
    });
  }

  window.Charts = { line: line, genres: genres, genreOrder: genreOrder, legend: legend };
})();
