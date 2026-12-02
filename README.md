# ALMEDICALL — démo interactive

Site patient, espace admin, espace clinique et API REST, reliés par le même parcours :
**patient → clinique (devis) → admin (copie, acompte, confirmation) → patient (réponse en ligne) → clinique (soins, clôture)**.

Tout est fictif : données de démonstration, e-mails simulés, aucun paiement.

## Lancer en local

Prérequis : Node 18 ou plus. Aucune dépendance à installer.

```
npm start          # http://localhost:3000
npm test           # 22 vérifications de l'API
```

Guide de démo : http://localhost:3000/demo/ (connexions en un clic, activité en direct, réinitialisation).
Les données locales sont dans `.data/db.json` (ignoré par git).

## Écrans

| Chemin | Rôle |
|---|---|
| `/` | Site patient FR/EN/AR : composition du séjour, demande de devis |
| `/suivi/?r=AM-…&k=…` | Suivi patient : devis, rendez-vous, acceptation ou refus en ligne |
| `/clinic/` | Clinique : demandes, devis (envoyé au patient, copie admin), rendez-vous, tarifs |
| `/admin/` | Admin : tout est modifiable (réservations, cliniques, hôtels, chauffeurs, réglages, messages) |
| `/demo/` | Parcours guidé pour présenter la démo |

Les écrans se synchronisent en direct (interrogation toutes les 4 s). Les codes de démo sont affichés sur `/demo/`.

## API REST

Base : `/api`. Authentification : `Authorization: Bearer <jeton>` obtenu via `POST /api/login`.

| Méthode et route | Accès | Rôle |
|---|---|---|
| `GET /health`, `GET /version` | public | État du serveur, compteur de version |
| `GET /catalog` | public | Cliniques, hôtels, chauffeurs actifs (sans codes ni e-mails) |
| `POST /requests` | public | Dépose une demande de devis, renvoie référence et lien de suivi |
| `GET /track/:ref?k=…` | public + clé | Vue patient d'un dossier |
| `POST /track/:ref/respond` | public + clé | `{k, action: "accept"\|"decline"}` |
| `POST /login` | public | `{role: "admin", code}` ou `{role: "clinic", clinicId, code}` |
| `GET /state` | connecté | Toutes les données visibles par le profil, version et stockage |
| `GET/POST /bookings`, `GET/PUT/PATCH/DELETE /bookings/:id` | admin (clinique : ses dossiers, champs limités) | CRUD réservations |
| idem `/clinics`, `/hotels`, `/drivers` | admin (clinique : son profil et ses tarifs) | CRUD |
| `POST /bookings/:id/quote` | clinique, admin | Enregistre le devis, passe en « devis envoyé », envoie l'e-mail au patient avec copie admin |
| `POST /bookings/:id/decline` | clinique, admin | Décline une demande |
| `POST /mail` | connecté | Envoie et journalise un e-mail |
| `GET/DELETE /outbox` | admin | Journal des messages |
| `PUT /settings` | admin | Frais, acompte, adresse admin, code |
| `POST /import`, `POST /reset` | admin | Import JSON, retour au jeu de démo |

Règles côté serveur : la clinique ne voit et ne modifie que ses dossiers ; ses changements de statut suivent `demande → devis envoyé → accepté → en soins → terminé` ; elle ne peut pas toucher au paiement, au client ni à la clinique rattachée. Les références `AM-xxxx` sont attribuées par le serveur.

## Mettre en ligne

Le code est le même partout : `server/router.js`, branché sur trois adaptateurs (`dev-server.js`, `api/[...path].js` pour Vercel, `netlify/functions/api.js` pour Netlify).

### Stockage persistant (recommandé : Upstash Redis, offre gratuite)

Sur Vercel et Netlify, le disque est éphémère. Sans base, la démo tourne en mémoire et se remet à zéro de temps en temps. Créez une base Upstash Redis (directement ou via la Marketplace Vercel) et définissez :

```
UPSTASH_REDIS_REST_URL
UPSTASH_REDIS_REST_TOKEN
AM_SECRET          # longue valeur aléatoire, signe les sessions
```

Les variables `KV_REST_API_URL` et `KV_REST_API_TOKEN` fournies par Vercel sont reconnues aussi. Chaque écran ouvert consulte le serveur toutes les 4 s : prévoyez le quota gratuit d'Upstash si la démo reste ouverte longtemps.

### Netlify (conseillé pour une démo montrée à des prospects)

1. Importez le dépôt GitHub. Publish directory : `.` (déjà dans `netlify.toml`). Pas de commande de build.
2. Ajoutez les variables ci-dessus. Déployez.

### Vercel

1. Importez le dépôt. Framework : « Other ». Pas de build.
2. Ajoutez les variables ci-dessus. Déployez.

Attention : l'offre Hobby de Vercel est réservée à un usage personnel et non commercial. Une démo présentée à des cliniques partenaires relève probablement d'un usage commercial : vérifiez les conditions en vigueur de Vercel et de Netlify avant de choisir, ou prenez une offre payante.

### E-mails réels (facultatif)

Par défaut, les e-mails sont simulés : le contenu exact reste visible dans Admin > Messages. Pour envoyer pour de vrai via Resend, définissez `RESEND_API_KEY` et `MAIL_FROM` (domaine vérifié). Le serveur n'écrit qu'à des adresses connues de la plateforme (admin, cliniques, hôtels, patients enregistrés).

## Limites connues

- Démo : les codes d'accès sont affichés sur `/demo/` (masquez-les avec `AM_HIDE_DEMO=1`). Ne mettez aucune donnée réelle.
- Dernier enregistrement gagnant : si deux personnes modifient le même dossier en même temps, la dernière écriture l'emporte.
- Les adaptateurs Vercel et Netlify n'ont pas pu être testés sur les plateformes ; le routeur, lui, est testé en local et contre un faux Upstash.
- Envoi réel par Resend non testé.
- Les anciens fichiers à la racine (`admin.html`, `admin.js`, `clinic.html`, `clinic.js`) ne servent plus : supprimez-les.
