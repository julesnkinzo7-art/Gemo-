# Gemo

Gemo recommande des idées d'applications adaptées au niveau, au budget et au temps disponible.

## Stack
- Frontend : HTML, CSS et JavaScript
- Authentification et base de données : Supabase
- IA : Gemini appelé depuis une Supabase Edge Function
- Hébergement : GitHub Pages via GitHub Actions

## URL publique visée
https://gemo.com/

## Domaine personnalisé GitHub Pages
Le dépôt publie le site avec le workflow GitHub Actions situé dans .github/workflows/pages.yml.

1. Dans GitHub, ouvre **Settings → Pages**.
2. Dans **Custom domain**, saisis `gemo.com` puis enregistre.
3. Chez le fournisseur où le domaine `gemo.com` est enregistré, configure les DNS :
   - Type `A`, nom/hôte `@`, valeur `185.199.108.153`
   - Type `A`, nom/hôte `@`, valeur `185.199.109.153`
   - Type `A`, nom/hôte `@`, valeur `185.199.110.153`
   - Type `A`, nom/hôte `@`, valeur `185.199.111.153`
   - Type `CNAME`, nom/hôte `www`, valeur `julesnkinzo7-art.github.io`
4. Attends la propagation DNS, puis retourne dans **Settings → Pages** et active **Enforce HTTPS** dès que l'option apparaît.

Les changements DNS peuvent prendre jusqu'à 24 heures. Ce dépôt utilise un workflow GitHub Actions personnalisé : GitHub indique qu'un fichier CNAME n'est pas requis pour ce mode de publication.

## Configuration Supabase
Projet : `ejbkvpvcfktffcrzhhjh`

La fonction Edge `recommend-app` doit disposer du secret `GEMINI_API_KEY` dans Supabase → Edge Functions → Secrets.

Dans Supabase → Authentication → URL Configuration :
- Site URL : `https://gemo.com/`
- Redirect URLs :
  - `https://gemo.com/**`
  - `https://www.gemo.com/**` (si le sous-domaine www est utilisé)
  - `https://julesnkinzo7-art.github.io/Gemo-/**` (à conserver pendant la transition)

Le code utilise maintenant l'origine et le chemin du site ouvert pour les retours après inscription par e-mail et connexion Google. Cela permet de tester l'ancien domaine GitHub Pages et le nouveau domaine sans recoder une URL différente.

## Connexion Google
Dans Google Cloud Console → Google Auth Platform → Clients, pour le client OAuth Web :
- Authorized JavaScript origins : `https://gemo.com` (et `https://www.gemo.com` si utilisé).
- Authorized redirect URI : conserver l'URL callback affichée dans Supabase → Authentication → Sign In / Providers → Google. Pour ce projet, elle devrait être `https://ejbkvpvcfktffcrzhhjh.supabase.co/auth/v1/callback`.

Important : le callback OAuth Google reste celui de Supabase. Il ne devient pas `https://gemo.com/auth/v1/callback`.

## Sécurité
La clé publishable Supabase présente dans le frontend est conçue pour être publique ; la sécurité des données dépend des règles RLS. Ne jamais publier la clé Gemini ou la clé Supabase `service_role`.


## Gemo Intelligence (v1)

The source for the deployed recommendation Edge Function is tracked at
`supabase/functions/recommend-app/index.ts`.

The function:
- Verifies the Supabase user session before processing a request.
- Keeps the Gemini API key and service-role key on the server.
- Uses Gemini 3.8 Flash first, then compatible Flash fallbacks.
- Produces three distinct app concepts, a profile-fit recommendation, a seven-day starter plan, and validation questions.
- Explicitly avoids fabricated market statistics, competitor research, and revenue promises.
- Debits credits only after a usable recommendation is generated.
- Returns a clear error without debiting credits when Gemini is unavailable or the configured key/quota is rejected.

The Gemini model ID is configured in the Edge Function source. Check the current Google AI model documentation before changing it.


## Gemo Intelligence v3 — schéma et routine quotidienne

The recommendation function is tracked in `supabase/functions/recommend-app/index.ts` and is deployed as version 12.

- The generated response uses a larger, dedicated DM Sans reading style in the result panel.
- The product flow is extracted into a separate visual schema card.
- The selected idea receives a seven-day routine with a daily objective, action, recommended tool, and estimated duration.
- The frontend displays the routine as a scrollable table and lets the signed-in user enable or disable one daily reminder.
- The user's timezone is detected from their browser and their existing Supabase Auth email is used as the destination.
- The `send-routine-reminders` Edge Function sends the current day's task through the Resend REST API. It is deployed with JWT verification disabled, but it validates a random private token stored in Supabase Vault before doing any work.
- Supabase Cron checks for due reminders every five minutes. Each routine sends at most one reminder per local calendar day and automatically stops after its final day.
- The `routine_reminders` table has Row Level Security policies that restrict every record to its owner.

### Enable Resend delivery

In Supabase Dashboard → Database → Vault, add these two secrets (do not put them in GitHub or the frontend):

1. Name: `resend_api_key` — Value: your Resend API key.
2. Name: `resend_from_email` — Value: a sender address on a domain verified in Resend, for example `Gemo <rappels@your-verified-domain.example>`.

The migration creates the separate `gemo_cron_secret` automatically. Do not share or replace it. Until the two Resend secrets exist, the scheduled function safely skips email delivery. A verified sender domain is required for production sending.


## Gemo Studio — refonte produit

La nouvelle interface Gemo Studio est servie depuis le fichier racine `index.html`. L'ancienne interface est conservée dans `legacy.html`.

### Fonctions de l'espace Studio

- Découverte d'idées avec les trois paramètres historiques : expérience, budget et temps disponible.
- Trois concepts, recommandation principale, schéma visuel et routine de développement sur sept jours.
- Enregistrement, ouverture et suppression des projets liés au compte Supabase.
- Évaluation indicative de la préparation d'une idée et mini feuille de route.
- Export imprimable en PDF.
- Historique des crédits et parrainage.
- Authentification e-mail et Google, thème clair/sombre/système, préférence de confidentialité.
- Rappels quotidiens par e-mail via la fonction existante \`send-routine-reminders\` et Resend.

### Outils Gemo Premium

La fonction Edge \`premium-workbench\` fournit quatre livrables IA :

1. Cahier des charges produit.
2. Plan de validation utilisateur.
3. Architecture technique.
4. Plan de lancement sur 30 jours.

Chaque génération Premium coûte 3 crédits. La fonction valide la session Supabase, lit \`profiles.plan\` avec la clé serveur, refuse les comptes dont le plan n'est pas \`paid\`, puis débite les crédits via la RPC atomique \`consume_gemo_credits\` uniquement après une réponse Gemini exploitable. La fonction est déployée avec la vérification JWT activée.

**Paiement :** aucune passerelle de paiement ni aucun renouvellement automatique ne sont encore reliés à Gemo. L'affichage d'un outil Premium ne donne pas accès à la fonction : le statut doit déjà être activé de manière sécurisée dans le profil côté serveur. Ne pas activer manuellement des abonnements pour des utilisateurs sans processus d'autorisation approprié.

### Déploiement

Le dépôt publie le fichier racine `index.html` avec GitHub Pages via le workflow GitHub Actions. Après fusion dans `main`, vérifier le déploiement Pages et l'URL personnalisée.


## Gemo Studio v4 — refonte de l'espace de travail

- Le design system est séparé dans `assets/gemo-studio-v4.css`.
- `assets/gemo-enhancements.js` ajoute une synthèse du profil, les statistiques de projets et un historique graphique des crédits (jour, semaine, mois).
- Les contrôles serveur et les règles de débit existants sont conservés ; le moteur de recommandation active une réflexion plus approfondie et un contrôle qualité multicritère.
- Authentification, crédits, projets et rappels existants sont conservés.

### Paiements

CinetPay est le fournisseur envisagé pour la RDC (Mobile Money et cartes). L'encaissement n'est pas actif dans cette version : il faut un compte marchand vérifié, un tarif et une devise validés, des secrets côté serveur et une vérification documentée du webhook et du statut fournisseur. Ne jamais activer Premium depuis un simple retour navigateur ou une notification non vérifiée. Le compte marchand doit être géré par un adulte responsable conformément aux conditions du prestataire.

### Contrôle qualité

Le workflow GitHub Pages vérifie également la syntaxe du module frontend v4 avant déploiement.


### Publication Cloudflare Workers

La prévisualisation Worker utilise `wrangler.jsonc`, `worker/index.js` et un répertoire `dist/` généré par la commande de build Cloudflare. Les fichiers publics copiés dans `dist/` sont limités à l'interface et aux deux assets v4 ; les migrations Supabase et les fichiers internes du dépôt ne sont pas servis comme ressources statiques.


## Gemo Validation Studio v5

Le bouton **Validation approfondie** dans la zone de résultat ouvre un laboratoire dédié :

- Canvas de validation : public cible, problème, solution, alternatives, zone et preuves recueillies.
- Rapport Gemini structuré : score prudent, niveau de confiance, dimensions, risques, expériences, questions d'entretien, périmètre MVP et plan de 7 jours.
- Matrice d'alternatives : l'IA n'invente pas de concurrents ni de données ; elle distingue les informations fournies des hypothèses à vérifier.
- Mini-simulateur de scénario : chiffre d'affaires théorique, marge après coûts variables, solde après coûts fixes et seuil de couverture, calculés uniquement à partir des hypothèses saisies.
- Historique privé des rapports dans `public.validation_reports`, protégé par RLS avec accès limité à son propriétaire.
- Le score local reste gratuit ; le rapport IA consomme 2 crédits. Les crédits sont débités côté serveur uniquement après une réponse structurée exploitable.

### Déploiement de la validation

- Edge Function : `idea-validation` (JWT requis).
- Migration : `20261218030000_gemo_validation_reports.sql`.
- Fichiers d'interface : `assets/gemo-validation-v5.js` et `assets/gemo-validation-v5.css`.

### E-mails de confirmation aux couleurs de Gemo

Le modèle HTML est fourni dans `supabase/templates/confirmation.html`. Le guide `docs/email-setup.md` décrit comment connecter Supabase Auth à Resend avec un nom d'expéditeur **Gemo**.

La configuration SMTP est volontairement absente du code : l'adresse d'expédition doit appartenir à un domaine contrôlé et vérifié dans Resend. La clé API SMTP doit être saisie directement dans Supabase, jamais dans GitHub ou le JavaScript public. Le nom d'expéditeur peut être Gemo, mais il ne remplace pas la vérification du domaine.

