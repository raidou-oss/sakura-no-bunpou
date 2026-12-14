# Postul

Postuler aux offres d'emploi en swipant :

- **à gauche**, tu passes l'offre ;
- **à droite**, l'IA rédige un CV et une lettre de motivation adaptés à l'offre, puis un écran de relecture s'ouvre :
  - tu lis la lettre, le CV et l'e-mail ;
  - tu peux demander une retouche à l'IA (« plus court », « insiste sur mon anglais »…), annuler une retouche, ou modifier la lettre toi-même ;
  - tu valides (même sans rien changer). L'appli envoie alors la candidature, affiche la confirmation, et seulement ensuite l'offre suivante apparaît.

Rien n'est envoyé avant que tu aies validé.

Les offres viennent de **France Travail** (API officielle) et d'**Adzuna**. Le CV et la lettre sont écrits par **Claude** ou **OpenAI**, au choix.

## Lancer l'appli

Il te faut Node.js 18 ou plus récent.

```bash
npm install
cp .env.example .env     # puis remplis ce que tu as
npm start
```

Ouvre ensuite http://localhost:3000.

**Sans aucune clé, l'appli tourne en mode démo** : offres d'exemple, CV standard, envoi simulé. Tu peux donc tester tout de suite.

## Brancher les vrais services

Tout se règle dans `.env`.

| Quoi | Où l'obtenir | Variables |
|---|---|---|
| Offres France Travail | Crée une application sur [francetravail.io](https://francetravail.io) et abonne-la à l'API « Offres d'emploi v2 » | `FT_CLIENT_ID`, `FT_CLIENT_SECRET` |
| Offres Adzuna (en complément) | [developer.adzuna.com](https://developer.adzuna.com) | `ADZUNA_APP_ID`, `ADZUNA_APP_KEY` |
| IA (CV et lettre) | Clé Anthropic ou OpenAI | `LLM_PROVIDER`, `ANTHROPIC_API_KEY` ou `OPENAI_API_KEY` |
| Envoi des e-mails | Gmail : active la validation en deux étapes, puis crée un « mot de passe d'application » | `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=465`, `SMTP_USER`, `SMTP_PASS` |

Les noms de modèles par défaut (`ANTHROPIC_MODEL`, `OPENAI_MODEL`) se changent dans `.env` si ton compte en utilise d'autres.

## Ton profil

Dans l'onglet Profil :

- **Projets personnels** : ce que tu as vraiment fait ou fais en ce moment (appli, jeu, serveur, association…). L'IA les met en avant quand ils collent à l'offre. « Des idées de projets à réaliser » te propose 3 petits projets faisables en un week-end pour le métier visé : tu les ajoutes une fois faits.
- **Importer mon CV** : PDF, Word (.docx) ou texte. Le fichier est lu dans le navigateur, puis l'IA remplit les champs. Tu relis et tu enregistres.
  - Depuis Indeed : profil, onglet CV, les trois points à côté du CV, puis Télécharger.
  - Depuis LinkedIn (sur ordinateur) : profil, Plus, puis Enregistrer au format PDF.
- **Ton style d'écriture** : importe ou colle une lettre que tu as écrite toi-même. L'IA en reprend le ton et les tournures pour que les lettres te ressemblent, sans recopier de phrases ni reprendre de faits absents du profil.

Il n'y a pas de connexion directe à un compte Indeed. Indeed ne propose pas d'API pour ça, et donner son mot de passe Indeed à une appli tierce va contre leurs conditions. L'export PDF fait le même travail, sans risque.

## Garde-fous (à lire avant de postuler pour de vrai)

- **Mode test** : si `TEST_RECIPIENT` contient ton adresse, toutes les candidatures partent vers toi et pas vers les recruteurs. Commence comme ça, vérifie les e-mails reçus, puis vide la variable.
- **L'IA n'invente rien** : la consigne lui interdit d'ajouter un diplôme, un poste, une langue ou une compétence absents de ton profil. Elle peut seulement reformuler, choisir et réordonner.
- **Profil d'exemple bloqué** : le serveur refuse d'envoyer tant que tu n'as pas enregistré ton propre profil.
- **Pas de doublon** : une offre déjà postulée n'est ni renvoyée ni réaffichée.
- **Limite par jour** : `DAILY_LIMIT` (25 par défaut).
- **Les réponses des recruteurs** arrivent à l'e-mail de ton profil (en-tête Reply-To).

## Ce qui part et ce qui ne part pas

| Type d'offre | Quand tu swipes à droite |
|---|---|
| Offre avec un e-mail de contact | Après validation, CV et lettre en PDF envoyés au recruteur → « Candidature envoyée » |
| Offre qui se postule sur le site du recruteur (souvent Adzuna) | Après validation, l'appli ouvre le site du recruteur. Tu t'y connectes avec ton compte et tu déposes le CV et la lettre (PDF prêts, lettre copiable), puis tu appuies sur « J'ai postulé » |

L'appli ne tape jamais tes mots de passe sur les sites des recruteurs ou d'Indeed : c'est toi qui te connectes dans l'onglet qu'elle ouvre. L'interrupteur « Seulement les offres où l'appli envoie la candidature elle-même » masque les offres de la deuxième catégorie.

France Travail ne transmet l'e-mail d'un recruteur que si celui-ci a donné son accord. Une partie des offres sera donc filtrée.

## Appli Android (téléphone) : tout se fait sur le téléphone

Le dossier `mobile/` contient l'appli Android. **Elle n'a pas besoin de l'ordinateur** :
- **IA** : au choix Mistral (clé gratuite sur console.mistral.ai, offre Experiment) ou Claude (clé payante à l'usage), à rentrer dans l'appli (Profil, puis Réglages). L'appli appelle Claude directement pour le CV, la lettre, les retouches et l'import du profil.
- **Offres** : ton identifiant et ta clé secrète France Travail (francetravail.io), et Adzuna si tu veux. Les recherches partent directement du téléphone.
- **PDF** : le CV et la lettre sont fabriqués sur le téléphone.
- **Envoi par e-mail** : en validant, ta messagerie (Gmail…) s'ouvre avec tout pré-rempli : destinataire, objet, message, CV et lettre en pièces jointes. Tu appuies sur Envoyer, puis tu confirmes dans Postul.
- **Offres à postuler sur un site** : le site s'ouvre dans l'appli, sur un navigateur basé sur Chromium. Tu te connectes, et la barre Postul propose « Remplir avec Postul » et « J'ai postulé ». C'est toi qui appuies sur le bouton d'envoi du site.
- **Profil** : « Mon profil Indeed » ou « Mon profil LinkedIn » ouvre ta page dans l'appli, puis l'envoie à l'IA, qui remplit ton profil.
- **Recherche reliée aux sites** : dans Offres, « Chercher sur » coche France Travail, HelloWork et Indeed. Commence par « Se connecter » sur chaque site (une seule fois, la session reste dans l'appli). Ensuite, chaque recherche (métier, ville, contrat, temps) lit les résultats de ces sites en arrière-plan avec ta session et les met dans ton swipe, avec le nom du site sur chaque carte. Les identifiants France Travail sont facultatifs : sans eux, l'appli lit le site.
- **Offres HelloWork et Indeed dans le swipe (à la main)** : dans Offres, « Chercher aussi sur : HelloWork / Indeed » ouvre le site dans l'appli. Tu fais ta recherche, puis « Ajouter les offres de cette page au swipe » met les offres affichées dans tes cartes . Quand tu swipes l'une d'elles à droite, l'appli lit l'offre complète avec ta session, l'IA rédige, tu relis, puis le site s'ouvre et la barre remplit le formulaire. « Postuler à cette offre » fait la même chose directement depuis une page d'offre. Ensuite, quand ta pile se vide, l'appli charge toute seule la page de résultats suivante du site, en arrière-plan et avec ta session, comme si tu cliquais sur « Page suivante ». Elle fait une page à la fois, à un rythme humain, et s'arrête si le site demande une vérification ; il suffit alors de rouvrir le site. Chaque carte indique le site d'où vient l'offre. Tu peux couper ce chargement automatique dans les Réglages.

La clé API Claude se crée sur console.anthropic.com. Elle est facturée à l'usage, à part de l'abonnement Claude. Le modèle se choisit dans Réglages : Haiku est le plus économique, Sonnet rédige mieux. Les clés restent enregistrées sur le téléphone. Ne les partage pas.

### Installer l'APK directement sur le téléphone (sans Android Studio)

GitHub compile l'APK pour toi à chaque envoi du projet, grâce au fichier `.github/workflows/postul-apk.yml`.

1. Crée un dépôt sur github.com (par exemple `postul`) et envoies-y ce dossier (`git push`).
2. Onglet **Actions** : la compilation dure quelques minutes.
3. Sur ton téléphone, ouvre `https://github.com/<ton-compte>/postul/releases/latest/download/Postul.apk` (ou l'onglet **Releases** du dépôt) et télécharge le fichier.
4. Ouvre-le. Android demande d'autoriser Chrome à « installer des applis inconnues » : accepte, puis appuie sur Installer.

À chaque nouvel envoi sur GitHub, un nouvel APK sort. Il s'installe par-dessus l'ancien et tes réglages restent : la signature (`mobile/android/app/postul-debug.keystore`) ne change pas.

Si le dépôt est privé, il faut être connecté à GitHub sur le téléphone pour télécharger l'APK. Le dépôt ne contient aucune de tes clés : elles se tapent dans l'appli.

### Construire l'APK

Il te faut Node.js 22 ou plus récent et Android Studio.

```bash
cd mobile
npm install
npm run android        # copie l'interface dans le projet Android et ouvre Android Studio
```

Dans Android Studio, tu as deux options :
- **Run ▶** avec ton téléphone branché en USB (débogage USB activé) ;
- **Build > Build App Bundle(s) / APK(s) > Build APK(s)** pour obtenir le fichier `.apk`.

Refais `npm run android` après chaque modification de `public/index.html`.

### Facultatif : passer par le serveur de ton ordinateur

Si tu préfères que les clés restent sur ton PC, ou si tu veux l'envoi automatique par SMTP :
1. Lance `npm start` avec `ACCESS_TOKEN` rempli dans `.env`.
2. Dans l'appli, remplis « Serveur Postul » (l'adresse affichée « Depuis le téléphone : … ») et le code d'accès.

Le téléphone doit être sur le même Wi-Fi que l'ordinateur.

L'iPhone utilise le même projet Capacitor (`npx cap add ios`), mais il faut un Mac avec Xcode. Je ne l'ai pas préparé.

## Recherche

Filtres : métier, ville, contrat (CDI, CDD, intérim, alternance, stage) et **temps de travail** (temps plein ou temps partiel).

## Matching

Chaque offre affiche un score de compatibilité avec ton profil, par exemple « Match 74 % ». Sous le score, tu vois ce que tu as (compétences, langues…) et ce qui manque (par exemple « Japonais »). Par défaut, les offres sont triées du meilleur match au moins bon ; « Plus récentes » se choisit dans la recherche.

Le score est une estimation calculée dans le navigateur, sans IA. Il compare :
- l'intitulé du poste ;
- les compétences demandées et celles de ton profil ;
- les langues exigées ;
- la ville.

## D'où viennent les offres

La pile ne s'arrête pas à la première page : quand il te reste moins de 6 cartes, l'appli charge la page suivante de France Travail et d'Adzuna en arrière-plan. Elle s'arrête quand il n'y a plus de résultats (France Travail plafonne à environ 3 000 offres par recherche).

- **France Travail** : ses propres offres, plus celles que des sites partenaires lui rediffusent. Quand l'API indique le partenaire, la carte affiche « via » et le nom du site.
- **Adzuna** : un agrégateur, en complément.
- **Indeed** n'est pas branché : il n'existe pas d'accès à ses offres pour une appli comme celle-ci, et son contrat interdit le scraping.
- **HelloWork** n'a pas d'API publique pour les candidats, mais une partie de ses offres passe par France Travail.

## Extension Chrome : postuler sur les sites où tu es connecté

Le dossier `extension/` contient l'extension « Postul – assistant de candidature ».

**Installation** : ouvre `chrome://extensions`, active le « Mode développeur », clique sur « Charger l'extension non empaquetée » et choisis le dossier `extension/`. Postul doit tourner (`npm start`).

**Pour postuler sur le site d'un recruteur :**
1. Dans Postul, valide l'offre. Le CV et la lettre en PDF sont prêts.
2. Ouvre le site, connecte-toi avec ton compte et va jusqu'au formulaire de candidature.
3. Clique sur l'icône Postul, puis sur « Remplir cette page ». L'extension remplit le prénom, le nom, l'e-mail, le téléphone et la ville, colle la lettre et joint le CV et la lettre en PDF. Les champs remplis sont entourés en rouge.
4. Vérifie, puis clique **toi-même** sur le bouton d'envoi du site. L'extension n'envoie jamais rien et ne remplace jamais un champ déjà rempli.
5. Clique sur « J'ai postulé » dans l'extension ou dans Postul.

**Pour remplir ton profil depuis Indeed ou LinkedIn :** ouvre ta page de profil sur le site, puis choisis « Envoyer cette page à mon profil Postul ». Ensuite, dans Postul, onglet Profil, clique sur « Remplir mon profil avec » : l'IA remplit les champs et tu relis.

**Limites** : certains formulaires en plusieurs étapes, ou avec des zones de dépôt de fichier très personnalisées, demandent de compléter à la main. Dans ce cas, refais « Remplir cette page » à chaque étape.

## Structure

```
server.js                  routes /api : offres, draft (rédaction), revise (retouche), apply (envoi), historique
src/sources/franceTravail.js   API Offres d'emploi v2 (OAuth, ville → code INSEE)
src/sources/adzuna.js          API Adzuna
src/sources/demo.js            offres d'exemple
src/llm.js                 consignes et appel Claude / OpenAI
src/pdf.js                 CV et lettre en PDF
src/mailer.js              envoi SMTP
src/store.js               historique dans data/ (local, ignoré par git)
public/index.html          l'interface (swipe, matching, relecture, candidatures, profil)
extension/                 extension Chrome (remplissage des formulaires, envoi d'une page vers le profil)
mobile/                    appli Android (Capacitor) avec navigateur intégré ; android/ déjà généré
```

## Prochaines étapes possibles

- **APK Android** : emballer `public/` avec Capacitor, en pointant vers le serveur hébergé.
- **La bonne alternance** : son API permet d'envoyer la candidature directement pour les offres d'alternance.
- **France Travail Connect** : connexion avec le compte France Travail pour pré-remplir le profil.
- **Hébergement** (Render, Railway, un VPS…) pour l'utiliser depuis le téléphone, avec un compte par utilisateur. Le profil est aujourd'hui gardé dans le navigateur.
