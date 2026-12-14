# DataBechdel🎬♀

**DataBechdel** est un site one page de visualisation de données consacré à l'évolution du test de Bechdel au cinéma, des années 1930 aux années 2020. Il permet d'explorer, décennie par décennie, la part des films qui réussissent le test, grâce à une frise chronologique interactive, des tickets de cinéma dessinés en Canvas et des graphiques Chart.js.

Projet étudiant, pédagogique et sans but lucratif, réalisé dans le cadre de la SAÉ R3.03 « Concevoir des visualisations de données » du BUT Métiers du Multimédia et de l'Internet (IUT de l'Université Gustave Eiffel), sous la supervision de Philippe Gambette.

Accédez au site en cliquant [ici](https://zach-7274.github.io/DataBechdel/). 👈

## Le test de Bechdel

Un film réussit le test lorsqu'il répond « oui » aux trois questions suivantes :

1. Le film comporte-t-il au moins deux personnages féminins identifiables ?
2. Ces personnages se parlent-ils ?
3. Parlent-ils d'autre chose que d'un homme ?

Le test est un indicateur simple : il ne mesure ni la qualité d'un film ni sa portée féministe.

## Fonctionnalités

- **Frise chronologique** : un tapis rose sinueux, dix décennies (1930 à 2020), chacune avec son pourcentage de réussite.
- **Tickets Canvas** : pour chaque décennie, un ticket présente deux affiches, leurs notes sur 3 et les chiffres de la décennie. Il s'ouvre au survol sur ordinateur et au toucher sur mobile.
- **Graphique 1** : évolution du pourcentage de films réussissant le test, année par année.
- **Graphique 2** : répartition des notes 0 à 3 selon le genre cinématographique, avec le taux de réussite de chaque genre.
- **Responsive** : développé en mobile first, avec une navigation adaptée et un ticket affiché en feuillet sur petit écran.
- **Accessibilité** : navigation au clavier, textes alternatifs, alternatives textuelles pour les graphiques, respect de `prefers-reduced-motion`.

## Technologies

HTML5, CSS3, JavaScript natif, Canvas API, SVG et [Chart.js](https://www.chartjs.org/). Aucun framework, aucun backend. Les polices et Chart.js sont hébergés dans le projet : le site ne dépend d'aucun service externe.

## Lancer le site

En local, ouvrir `index.html` dans un navigateur, ou lancer un petit serveur depuis le dossier du projet :

```bash
python3 -m http.server 8000
# puis http://localhost:8000
```

Si la page est ouverte directement depuis les fichiers, le navigateur bloque `fetch()`. Le site utilise alors automatiquement `data/bechdel_data.js`, qui contient les mêmes données.

Pour l'héberger sur GitHub Pages, déposer le contenu du dossier à la racine du dépôt, puis activer Pages sur la branche `main`. Tous les chemins sont relatifs.

## Données et méthode

- **Source chargée par le site** : `data/bechdel_genre.json`, soit 10 987 films de 1874 à 2026, avec titre, identifiant IMDb, note de 0 à 3, indicateur `dubious`, année et genres. Les notes proviennent de [bechdeltest.com](https://bechdeltest.com/) et les dates de sortie ont été complétées à partir de [Wikidata](https://www.wikidata.org/) (licence CC0). `data/bechdel_complet.json` contient les mêmes films, sans les genres.
- **Règle de réussite** : un film réussit le test uniquement si `rating === 3`. Les notes 0, 1 et 2 sont des échecs.
- **Taux de réussite** = films notés 3 ÷ films évalués × 100. C'est le taux affiché sur la frise et dans le graphique 1.
- **Évaluations douteuses** : un indicateur complémentaire exclut les films marqués `dubious: true`. Il mesure leur influence et figure dans la méthodologie de la page.
- **Genres** : un film peut appartenir à plusieurs genres. Il est compté une fois dans chacun de ses genres : les genres ne s'additionnent donc pas, mais aucun film n'est compté deux fois dans un même genre. Les 452 films sans genre renseigné sont exclus du graphique 2.
- **Calculs** : les données sont chargées une seule fois, puis agrégées par année, décennie et genre. Aucune valeur n'est saisie à la main.
- **Affiches** : les 20 affiches (deux par décennie) sont reliées aux films par identifiant IMDb et année.

Ces données sont utilisées à des fins informationnelles et pédagogiques. Elles sont traitées et mises en forme par les éditeurs, et leur exactitude n'est pas garantie.

## Fonctionnement de la frise

- Le tapis est `assets/timeline/tapis-rose.svg`. Les décennies, les points et les intitulés sont positionnés en pourcentages du repère du SVG (1440 × 3096), ce qui permet à la frise de suivre la largeur de la page.
- Les positions sont définies dans l'objet `LAYOUT` de `script.js` (coordonnées du point, côté de l'intitulé, côté d'ouverture du ticket).
- Les tickets sont dessinés dans `js/ticket.js` avec `CanvasRenderingContext2D` : contour SVG avec `drawImage()`, affiches avec `drawImage()`, textes avec `fillText()`, cadres et pois dorés en tracés. Le canvas gère le ratio de pixels des écrans haute densité et se redimensionne avec son conteneur.
- Sur ordinateur, le survol ouvre le ticket et un clic le maintient ouvert. Sur mobile et tablette (moins de 900 px), le toucher ouvre le ticket dans un feuillet fixé en bas de l'écran.
- Au clavier, Entrée ou espace ouvre le ticket et Échap le ferme.

## Structure du projet

```
index.html              page unique
styles.css              feuille de style (mobile first)
script.js               navigation, frise, retour en haut, analyses
js/
  bechdel.js            chargement des données, agrégations, décennies et affiches
  ticket.js             tickets Canvas
  charts.js             graphiques Chart.js
data/
  bechdel_genre.json    données chargées par le site
  bechdel_complet.json  données d'origine, sans les genres
  bechdel_data.js       repli équivalent pour l'ouverture directe des fichiers
assets/                 illustrations, arrière-plans, tapis, contours de tickets, affiches, logo
fonts/                  Limelight, Bevan, Roboto
vendor/                 Chart.js
```

## Personnalisation

- **Couleurs** : variables CSS en tête de `styles.css` (`--pink`, `--cream`, `--bg`…).
- **Films et affiches d'une décennie** : tableau `DECADES` dans `js/bechdel.js`.
- **Libellés des genres** : objet `GENRES` dans `js/bechdel.js`.
- **Position d'une décennie sur le tapis** : objet `LAYOUT` dans `script.js`.

## Mentions légales

Les mentions légales complètes sont accessibles en bas de la page. En résumé :

- **Éditeurs** : étudiants du BUT MMI, agissant à titre non professionnel. Conformément à l'article 6, III, 2° de la LCEN, ils peuvent ne pas communiquer leur identité personnelle à condition de l'avoir transmise à l'hébergeur.
- **Responsabilité** : le site est un exercice pédagogique. Ses contenus n'engagent que leurs auteurs, ni l'Université Gustave Eiffel ni l'équipe enseignante.
- **Hébergement** : GitHub Pages (GitHub B.V., Prins Bernhardplein 200, 1097 JB Amsterdam, Pays-Bas).
- **Données personnelles** : le site ne collecte aucune donnée personnelle et ne comporte ni formulaire, ni compte, ni mesure d'audience, ni cookie. GitHub Pages peut collecter des données techniques lors de la visite (adresse IP, navigateur, appareil), selon sa propre politique de confidentialité.
- **Droits (RGPD)** : accès, rectification, effacement et opposition auprès du délégué à la protection des données de l'Université Gustave Eiffel, ou réclamation auprès de la CNIL ([www.cnil.fr](https://www.cnil.fr)).

## Crédits et licences

- **Code et éléments originaux** : structure, code, visualisations, textes d'analyse et éléments graphiques réalisés par les éditeurs. Toute reproduction commerciale est interdite sans autorisation écrite préalable.
- **Chart.js** : licence MIT.
- **Polices** : Limelight, d'Eben Sorkin (SIL Open Font License 1.1), pour le titre principal ; Bevan, de Vernon Adams (SIL Open Font License 1.1), pour les sous-titres ; Roboto, de Christian Robertson (Apache 2.0 ou SIL Open Font License 1.1 selon la version), pour les paragraphes.
- **Affiches et titres de films** : propriété exclusive de leurs ayants droit. Ils sont utilisés à des fins pédagogiques, d'analyse et d'illustration, dans un projet étudiant non commercial (courte citation et exception pédagogique, article L122-5 du Code de la propriété intellectuelle). Tout titulaire de droits peut en demander le retrait via le contact indiqué dans les mentions légales.
- **Éléments générés avec Figma AI**, puis intégrés à la composition graphique : logo (modifié et personnalisé manuellement), halos lumineux (personnalisés manuellement), tapis et arrière-plan de la barre de navigation.
