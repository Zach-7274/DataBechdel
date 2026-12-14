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

  /* Graphique 2 : barres empilées 100 % — répartition des notes 0 à 3 par genre, triées par % de réussite */
  function genreList(store) {
    return Object.keys(store.byGenre)
      .sort(function (a, b) { return store.byGenre[b].rate - store.byGenre[a].rate; });
  }
  function genre(canvas, store) {
    base();
    var gs = genreList(store);
    var labels = gs.map(function (g) { return [Bechdel.GENRE_LABELS[g] || g, Bechdel.nf(store.byGenre[g].n) + ' films']; });
    var datasets = [0, 1, 2, 3].map(function (r) {
      return {
        label: Bechdel.RATING_LABELS[r],
        data: gs.map(function (g) { var b = store.byGenre[g]; return +(b.ratings[r] / b.n * 100).toFixed(2); }),
        backgroundColor: Bechdel.RATING_COLORS[r], borderColor: '#2b0c16', borderWidth: 1.5, borderSkipped: false,
        maxBarThickness: 30
      };
    });
    var plugin = {
      id: 'stackLabels',
      afterDatasetsDraw: function (chart) {
        var ctx = chart.ctx; ctx.save();
        ctx.font = '500 11px Roboto, Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        chart.data.datasets.forEach(function (ds, di) {
          chart.getDatasetMeta(di).data.forEach(function (bar, i) {
            if (Math.abs(bar.x - bar.base) < 30) return;
            ctx.fillStyle = di === 0 ? '#fff3e5' : '#2b0c16';
            ctx.fillText(Math.round(ds.data[i]) + NB + '%', (bar.x + bar.base) / 2, bar.y);
          });
        });
        // colonne « % de réussite » à droite
        ctx.textAlign = 'right';
        ctx.font = '500 11px Roboto, Arial'; ctx.fillStyle = C.soft;
        ctx.fillText('% de réussite', chart.width - 4, chart.chartArea.top - 14);
        ctx.font = '600 13px Roboto, Arial'; ctx.fillStyle = '#ffc0d4';
        chart.getDatasetMeta(3).data.forEach(function (bar, i) { ctx.fillText(Bechdel.pct(store.byGenre[gs[i]].rate, 1) + NB + '%', chart.width - 4, bar.y); });
        ctx.restore();
      }
    };
    return new Chart(canvas, {
      type: 'bar',
      data: { labels: labels, datasets: datasets },
      options: {
        indexAxis: 'y', responsive: true, maintainAspectRatio: false,
        layout: { padding: { right: 72, top: 22 } },
        scales: {
          x: { stacked: true, min: 0, max: 100, ticks: { stepSize: 20, callback: function (v) { return v + NB + '%'; } }, grid: { color: C.grid } },
          y: { stacked: true, grid: { display: false }, ticks: { color: C.cream, font: { weight: '500', size: 12 } } }
        },
        plugins: {
          legend: { display: false },
          tooltip: Object.assign(tooltipStyle(), {
            callbacks: {
              title: function (items) { var g = gs[items[0].dataIndex]; return (Bechdel.GENRE_LABELS[g] || g) + ' · ' + Bechdel.nf(store.byGenre[g].n) + ' films'; },
              label: function (item) {
                var b = store.byGenre[gs[item.dataIndex]];
                return ' ' + Bechdel.RATING_LABELS[item.datasetIndex].split(' · ')[0] + ' : ' + Bechdel.pct(item.raw, 1) + ' % (' + Bechdel.nf(b.ratings[item.datasetIndex]) + ' films)';
              }
            }
          })
        }
      },
      plugins: [plugin]
    });
  }

  /* Page décennale : taux de réussite par année de la décennie, comparé à la moyenne de la décennie */
  function decadeYears(canvas, store, decade) {
    base();
    var years = [], vals = [], ns = [];
    for (var y = decade; y < decade + 10; y++) if (store.byYear[y]) { years.push(y); vals.push(+store.byYear[y].rate.toFixed(2)); ns.push(store.byYear[y]); }
    var avg = store.byDecade[decade].rate;
    return new Chart(canvas, {
      type: 'bar',
      data: {
        labels: years,
        datasets: [
          { type: 'bar', label: 'Réussite de l’année (rating = 3)', data: vals, backgroundColor: C.pink, borderRadius: 4, maxBarThickness: 44 },
          { type: 'line', label: 'Moyenne de la décennie', data: years.map(function () { return +avg.toFixed(2); }), borderColor: '#f2c27b', borderDash: [6, 5], borderWidth: 2, pointRadius: 0, fill: false }
        ]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        scales: {
          y: { min: 0, max: 100, ticks: { stepSize: 20, callback: function (v) { return v + NB + '%'; } }, grid: { color: C.grid } },
          x: { grid: { display: false } }
        },
        plugins: {
          legend: { display: false },
          tooltip: Object.assign(tooltipStyle(), {
            callbacks: {
              title: function (items) { return 'Année ' + items[0].label; },
              label: function (item) {
                if (item.datasetIndex === 1) return ' Moyenne de la décennie : ' + Bechdel.pct(avg, 1) + ' %';
                var b = ns[item.dataIndex];
                return ' ' + Bechdel.pct(b.rate, 1) + ' % (' + b.pass + ' films sur ' + b.n + ')';
              }
            }
          })
        }
      }
    });
  }

  /* Page décennale : répartition des notes 0 à 3 (anneau) */
  function decadeDonut(canvas, store, decade) {
    base();
    var b = store.byDecade[decade];
    return new Chart(canvas, {
      type: 'doughnut',
      data: {
        labels: Bechdel.RATING_LABELS,
        datasets: [{ data: b.ratings, backgroundColor: Bechdel.RATING_COLORS, borderColor: '#2b0c16', borderWidth: 3, hoverOffset: 8 }]
      },
      options: {
        responsive: true, maintainAspectRatio: false, cutout: '58%',
        plugins: {
          legend: { display: false },
          tooltip: Object.assign(tooltipStyle(), {
            callbacks: {
              label: function (item) {
                var share = item.raw / b.n * 100;
                return ' ' + item.label.split(' · ')[0] + ' : ' + Bechdel.nf(item.raw) + ' films (' + Bechdel.pct(share, 1) + ' %)';
              }
            }
          })
        }
      }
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

  window.Charts = { line: line, genre: genre, genreList: genreList, decadeYears: decadeYears, decadeDonut: decadeDonut, legend: legend };
})();
