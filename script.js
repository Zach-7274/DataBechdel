Chart.register(ChartDataLabels);

const ctx = document.getElementById('bechdelChart');

const data = {
    labels: [
        '1950', '1955', '1960', '1965', '1970', '1975', '1980', '1985', 
        '1990', '1995', '2000', '2005', '2010', '2015', '2020'
    ],

    datasets: [{
        label: 'Films passant le test de Bechdel',

        data: [15, 18, 25, 28, 22, 16, 24, 26, 32, 35, 38, 39, 41, 49, 52],

        borderColor: 'rgba(240, 8, 73, 1)',
        backgroundColor: 'rgba(240, 8, 73, 1)',

        borderWidth: 4,
        tension: 0.4,

        pointRadius: 5,
        pointHoverRadius: 7,

        pointBackgroundColor: 'rgba(240, 8, 73, 1)',
        pointBorderColor: 'rgba(240, 8, 73, 1)',

        fill: false
    }]
};

new Chart(ctx, {
    type: 'line',
    data: data,

    options: {
        responsive: true,
        maintainAspectRatio: true,

        plugins: {
            legend: {
                display: false
            },

            title: {
                display: true,
                text: 'Évolution des films réussissant le test de Bechdel',
                color: 'white',
                font: {
                    size: 19,
                    weight: 'bold'
                },
                padding: {
                    bottom: 25
                }
            },

            datalabels: {
                align: 'top',
                offset: 8,
                color: 'white',
                font: {
                    size: 12,
                    weight: 'bold'
                },
                formatter: (value) => value + ' %'
            },

            tooltip: {
                callbacks: {
                    label: function(context) {
                        return context.parsed.y + ' % des films';
                    }
                }
            }
        },

        scales: {
            x: {
                title: {
                    display: true,
                    text: 'Années',
                    color: 'white'
                },
                grid: {
                    display: false
                },
                ticks: {
                    color: 'white',
                    font: {
                        size: 13
                    }
                }
            },

            y: {
                min: 0,
                max: 100,

                title: {
                    display: true,
                    text: 'Part des films (%)',
                    color: 'white'
                },

                ticks: {
                    stepSize: 10,
                    color: 'white',
                    callback: (value) => value + ' %'
                },

                grid: {
                    display: false
                },

                border: {
                    display: false
                }
            }
        }
    }
});