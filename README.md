# 桜の文法 — Sakura no Bunpō

Site pour apprendre la grammaire japonaise du JLPT N5 au N1, dans une ambiance cerisier en fleur.

- **Révisions en répétition espacée** : phrases à trous, sens des points de grammaire et vocabulaire. Une carte ratée revient plus loin dans la séance puis le lendemain ; une carte réussie revient de plus en plus tard (variante de SM-2, comme Anki).
- **Grammaire** : 979 points (N5 → N1, kansai-ben, hors JLPT), 514 phrases d'exemple avec furigana et traduction.
- **Vocabulaire** : ~9 100 mots rangés par unité.
- **Fiches « Comment ça marche »** : construction, usage et piège pour chaque point du N5, du N4 et du N3 (`tools/grammar_notes/*.txt`, compilées par `python3 tools/build_grammar_notes.py`), affichées dans les leçons, sur la fiche du point et après une erreur.
- **Centre JLPT** (`#/jlpt`) : compte à rebours jusqu'à la prochaine session (premier dimanche de juillet et de décembre), objectif et plan quotidien, examens blancs au format officiel (漢字読み, 表記, 文脈規定, 文法, ★ 文の組み立て, 聴解) avec score estimé sur 180 et corrigé ; les erreurs partent en révision.
- **Parcours keigo** : mode « keigo uniquement » (accueil, révisions, mot et point du jour, jeux recentrés), 10 scènes dialoguées à deux voix avec jeu de rôle (`js/scenes.js`).
- **Révisions keigo à part** : le keigo a sa propre file de révision (`#/revision/keigo`), son propre objectif du jour (réglages) et son entrée sur l'accueil et dans l'onglet 敬語 des Leçons ; il ne se mélange jamais aux révisions de base. En mode « keigo uniquement », c'est la file keigo qui devient la file principale (et la file de base passe en `#/revision/base`).
- **Quêtes du jour, お守り et succès** : 3 quêtes par jour (pétales 花びら), une お守り gagnée protège la série un jour d'absence, 31 succès sur le profil, séance express de 5 minutes.
- **Ce qui donne envie de revenir** (`js/engage.js`), toujours gagné par de vraies bonnes réponses :
  - pétales qui tombent au hasard sur une bonne réponse du premier coup (plus souvent en combo et les jours de chance), paliers de combo 1 MORE! / SHOWTIME! / ALL-OUT ATTACK! ;
  - « Et maintenant ? » en fin de séance : les objectifs les plus proches d'abord, et « Encore 5 cartes » ;
  - **城 Palais de la semaine** (`js/palace.js`) : chaque lundi une nouvelle Ombre (yōkai), infiltration par les révisions, leçons et jours actifs, carte de visite (予告状) à 75 %, boss en 10 coups et 3 vies sur les cartes qui résistent le plus, trésors à collectionner ;
  - **おみくじ** (`js/omikuji.js`) : tirage du jour débloqué par la première activité, vrais proverbes japonais avec furigana, chance du jour, 凶 à attacher à l'arbre ;
  - **能力 5 aptitudes** façon Persona (`js/stats5.js`) : Savoir, Persévérance, Courage, Charme (keigo), Habileté, chacune calculée sur ce que tu fais vraiment, avec radar et bandeau RANK UP ;
  - **週間リーグ Ligue de la semaine** (communauté) : points de la semaine (`js/week.js`), remise à zéro chaque lundi ;
  - série en danger le soir, « nouveau départ » après une pause, calendrier d'activité, semaine de lancement (7 premiers jours) ;
  - **集中 Mode blocus** (`js/blocus.js`) : blocs de travail 25/5, 50/10 ou 90/15 pour tes autres cours, Sakura devient la pause (5 cartes, 90 s de conjugaison ou une minute de respiration), pastille visible partout, rituel « quand… alors… » et rappel quotidien à ajouter à l'agenda (.ics ou Google Agenda).
- **Voix** : voix japonaise native d'Android dans l'app, découpage des longues phrases, dialogues à deux voix, appui long pour écouter lentement, aide pour installer une voix naturelle selon l'appareil.
- **Mini-jeux** :
  - **活用道場 Katsuyō Dōjō** : conjugaison (N5 → N3) et keigo, en chrono ou en entraînement ; les formes ratées reviennent plus souvent (`js/conj.js`).
  - **聴解 Dojo** : sens d'une phrase entendue, réponse immédiate (即時応答), dictée et shadowing au micro.
  - **コトバ珈琲 Kotoba Kōhī** : un client francophone dicte sa commande, tu la passes au barista en japonais, puis tu lis le montant annoncé à la caisse.
  - **花びら Hanabira** : attrape le pétale qui porte le bon mot.
  - **助詞ダッシュ Joshi Dash** : 60 secondes de particules.
  - **並べ替え Narabe** : remets la phrase dans l'ordre.

La progression est enregistrée dans le navigateur (export / import dans les Réglages).

## Lancer en local

Le site est 100 % statique (HTML, CSS, JavaScript), sans étape de compilation. Il faut juste un petit serveur, car les navigateurs bloquent le chargement des données en `file://` :

```bash
python3 -m http.server 8000
# puis ouvrir http://localhost:8000
```

## Mettre en ligne avec GitHub Pages

1. Pousse le dépôt sur GitHub.
2. Dans **Settings → Pages**, choisis *Deploy from a branch*, branche `main`, dossier `/ (root)`.
3. Le site sera disponible sur `https://<ton-pseudo>.github.io/<nom-du-depot>/`.

## Modifier les données

Les données sources sont dans `csv/` (grammaire et vocabulaire) et `tools/sentences_*.txt` (phrases à trous). Après modification, régénère les JSON :

```bash
python3 tools/build_data.py csv
```

Format d'une phrase (une par ligne) :

```
id_grammaire || phrase || traduction || distracteur1;distracteur2;distracteur3
```

- `[ ]` entoure le trou (la bonne réponse),
- `|` découpe la phrase en morceaux pour le jeu Narabe,
- `漢字（かんじ）` ajoute des furigana.

Exemple : `21 || 水（みず）[を]|飲（の）みます。 || Je bois de l'eau. || へ;に;や`

Le script vérifie chaque ligne (un seul trou, trois distracteurs, point de grammaire existant) et s'arrête en cas d'erreur.

## Structure

```
index.html          page unique
css/style.css       design (clair et sombre)
js/app.js           pages et navigation
js/review.js        séances de révision
js/srs.js           algorithme de répétition espacée, stats, sauvegarde
js/games/           mini-jeux
data/               JSON générés
tools/              script de génération + phrases à trous
csv/                données sources
```

## Activer les comptes (profils, photos, réactions)

Le site fonctionne sans comptes. Pour les activer, il faut un projet Supabase (gratuit) :

1. Crée un compte sur https://supabase.com puis **New project** (région Europe, mot de passe au choix).
2. Dans le projet : **SQL Editor → New query**, colle tout le contenu de `supabase/schema.sql`, clique sur **Run**.
3. **Authentication → URL Configuration** : mets `https://raidou-oss.github.io/sakura-no-bunpou/` dans *Site URL* et dans *Redirect URLs*.
4. **Project Settings → API** : copie *Project URL* et la clé *anon public* (ou *publishable*) dans `js/config.js`.
5. Exécute aussi, dans l'ordre, `supabase/migration_02_pseudo.sql` (connexion par identifiant), `supabase/migration_03_live.sql` (réactions en direct, jauges) et `supabase/migration_04_scores.sql` (scores des jeux sur les profils).
6. **Inscriptions sans e-mail** (conseillé) : le service d'e-mails gratuit de Supabase n'envoie que quelques e-mails par heure,
   donc plusieurs inscriptions d'affilée bloquent (« trop d'e-mails »). Dans **Authentication → Sign In / Providers → Email**,
   désactive **Confirm email**, enregistre, puis lance `supabase/migration_05_sans_confirmation.sql` pour débloquer les comptes déjà créés.
   L'e-mail ne sert plus alors qu'à récupérer un mot de passe oublié.

Ce que ça active : inscription par e-mail, profil public (pseudo, bio, photo, bannière), rang N5 → N1 avec jauge,
page Communauté classée par rang, réactions entre élèves (une de chaque type par jour), synchro de la progression entre appareils.

## Algorithme de progression

Chaque carte révisée a un score de maîtrise entre 0 et 1 (`js/level.js`) :
- 0,15 dès la première bonne réponse, puis une courbe logarithmique jusqu'à 1 quand l'intervalle de révision atteint 21 jours ;
- −8 % par oubli (plancher 60 %) : une carte souvent ratée est fragile ;
- érosion si la révision est en retard : rétention ≈ e^(−retard / 2(intervalle+1)), plancher 50 %.

Par niveau, la progression grammaire et la progression vocabulaire sont la moyenne des scores sur tous les éléments du niveau.
On valide un niveau (N5 → N4 → … → N1) quand la grammaire atteint 55 % **et** le vocabulaire 45 %.
La jauge du rang combine les deux (60 % grammaire, 40 % vocabulaire), chacune plafonnée à son objectif.

Après chaque modification du site : `python3 tools/bump_version.py` pour forcer les navigateurs à recharger les fichiers.

## Voix et accent tonal

- **Voix** : `js/voice.js` utilise la synthèse vocale du navigateur (voix `ja-JP` de l'appareil). Bouton 🔊 sur les mots, les points de grammaire et les phrases ; clic droit pour écouter lentement. Vitesse et lecture automatique dans Réglages.
- **Accent tonal** : `js/pitch.js` dessine le schéma haut/bas par more (平板, 頭高, 中高, 尾高). Les numéros d'accent viennent de [Kanjium](https://github.com/mifunetoshiro/kanjium) (licence CC BY-SA 4.0), extrait dans `tools/pitch_accents.tsv` et ajouté aux données par `python3 tools/add_pitch.py` (à relancer après `build_data.py`).

## Fonds de page

`js/wallpaper.js` : le fond du portail (repris en version voilée sur l'accueil) et un fond dédié par section (`sectionWallpaperSVG`) : orbites pour les révisions, papier 原稿用紙 pour la grammaire, cartes de mots pour le vocabulaire, lignes de vitesse pour les jeux, constellation pour la communauté, pleine lune et cadre pour le profil.

## Effets sonores, glisser-déposer, panneau du jour

- `js/sfx.js` : sons synthétisés en direct (Web Audio, aucun fichier) : curseur, validation, retour, balayage de transition, bonne / mauvaise réponse, fanfare, réaction reçue. Activables et réglables dans Réglages.
- `js/games/tiles.js` : tuiles de phrase partagées par Narabe et Kotoba Kōhī. Toucher pour ajouter / retirer, glisser-déposer pour insérer n'importe où, flèches du clavier pour déplacer une tuile placée.
- `js/daily.js` : panneau sous le menu (objectif de révisions du jour, série, mot du jour avec voix et accent) ; sur téléphone il s'affiche sur l'accueil.

## Leçons, thème, félicitations

- `js/lessons.js` : leçons guidées (`#/lecons/N5`) en trois modes : grammaire, vocabulaire, ou les deux mélangés (un point de grammaire puis quelques mots). Fin de leçon : quiz, ajout aux révisions, exercice de thème.
- `js/games/theme.js` : thème libre. Chaque mot à lecture accepte le kanji ou les kana, hiragana et katakana sont équivalents, ponctuation ignorée ; sinon, différence caractère par caractère. Saisie en romaji possible (WanaKana 5.3.1, chargé à la demande).
- `js/celebrate.js` : gerbe de pétales sur une bonne réponse, scène plein écran en fin de séance, de leçon ou de partie gagnée.

## Phrases d'exemple

Les phrases à trous sont dans `tools/sentences_*.txt` (les fichiers `sentences_z*` sont les ajouts : au moins une phrase pour chaque point du N5 au N1, deux pour le N5 et le N4). Après modification : `python3 tools/build_sentences.py` (régénère seulement `data/sentences.json` et vérifie le format, les distracteurs, les lectures et les doublons).

Leçons : une leçon n'est validée qu'une fois tous ses exercices réussis (une erreur revient jusqu'à être corrigée). On peut enchaîner 1, 2, 3 ou 5 leçons par session. Les unités de vocabulaire sont découpées en leçons de 12 mots ; en mode « Les deux », la leçon n associe la leçon de grammaire n et le bloc de mots n.

## Exemples de vocabulaire et furigana

- `tools/vocab_examples_n*_*.txt` (mot || phrase || traduction) : phrases écrites pour le vocabulaire. Tous les mots N5 et N4 ont un exemple. `python3 tools/build_vocab_examples.py` génère `data/vocab_ex_n*.json` en complétant avec les phrases de grammaire du même niveau ou plus faciles qui contiennent le mot (même lecture), les plus courtes d'abord. `--missing N4` liste les mots encore sans exemple.
- Furigana : réglage « Partout » par défaut. `tools/build_sentences.py` ajoute aussi les lectures aux réponses et aux distracteurs des phrases à trous (dictionnaire tiré des données déjà annotées, avec des règles pour les lectures qui dépendent du contexte).

## Poli ⇄ neutre

`tools/register.py` convertit la fin d'une phrase entre la forme polie (です・ます) et la forme neutre (forme simple), en gardant les furigana (verbes reconnus grâce au vocabulaire, adjectifs en い, copule, questions, particules finales). Les variantes sont ajoutées par `build_sentences.py` (champs `reg` et `alt`, seulement si le point étudié reste visible) et par `build_vocab_examples.py`. Chaque phrase affiche un bouton « です・ます ⇄ ふつう » ; le style par défaut se règle dans Réglages.
