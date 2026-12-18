# Connexion avec Google et GitHub

L'application utilise Supabase Auth. Les boutons Google et GitHub sont prêts côté interface, mais chaque fournisseur doit être autorisé dans Supabase avec ses propres identifiants OAuth. Ne publie jamais les secrets OAuth dans GitHub.

## Valeurs à utiliser

- URL de l'application : `https://gemo.julesnkinzo7.workers.dev`
- URL de rappel Supabase (callback) : `https://ejbkvpvcfktffcrzhhjh.supabase.co/auth/v1/callback`
- URL de redirection de l'application : `https://gemo.julesnkinzo7.workers.dev/`

## Google

1. Dans Google Cloud Console, crée un identifiant client OAuth de type **Application Web**.
2. Ajoute l'URL de l'application dans les origines JavaScript autorisées.
3. Ajoute l'URL de rappel Supabase ci-dessus dans les URI de redirection autorisés.
4. Dans Supabase, ouvre **Authentication → Sign In / Providers → Google**, active Google et colle le Client ID et le Client Secret.
5. Dans **Authentication → URL Configuration**, vérifie que l'URL de l'application est l'URL du site et que cette URL est autorisée comme redirection.

## GitHub

1. Dans GitHub, ouvre **Settings → Developer settings → OAuth Apps**, puis crée une OAuth App.
2. Mets l'URL de l'application comme Homepage URL.
3. Mets l'URL de rappel Supabase ci-dessus comme Authorization callback URL.
4. Génère un Client Secret.
5. Dans Supabase, ouvre **Authentication → Sign In / Providers → GitHub**, active GitHub et colle le Client ID et le Client Secret.
6. Dans **Authentication → URL Configuration**, vérifie que l'URL de l'application est autorisée comme redirection.

Après la configuration de chaque fournisseur, son bouton redirige vers sa page officielle, puis Supabase ramène l'utilisateur dans l'application. Le premier accès avec Google ou GitHub peut créer automatiquement son compte.

## Connexion avec ChatGPT

Le bouton est affiché comme indisponible pour le moment. OpenAI réserve actuellement « Sign in with ChatGPT » à un ensemble limité de partenaires et invite les développeurs intéressés à soumettre une demande. Gemo ne dispose pas encore de cet accès ; afficher un bouton actif serait trompeur.
