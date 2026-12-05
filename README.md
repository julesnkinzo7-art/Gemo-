# Gemo

Gemo recommande des idées d'applications adaptées au niveau, au budget et au temps disponible.

## Stack
- Frontend : HTML, CSS et JavaScript
- Authentification et base de données : Supabase
- IA : Gemini appelé depuis une Supabase Edge Function
- Hébergement : GitHub Pages

## Déploiement
Le workflow GitHub Actions publie le contenu du dépôt à chaque push sur `main`.

Dans GitHub, ouvre **Settings → Pages** et sélectionne **GitHub Actions** comme source de déploiement.

URL prévue : https://julesnkinzo7-art.github.io/Gemo-/

## Configuration Supabase
Projet : `ejbkvpvcfktffcrzhhjh`

La fonction Edge `recommend-app` doit disposer du secret `GEMINI_API_KEY` dans Supabase → Edge Functions → Secrets.

Dans Supabase → Authentication → URL Configuration, configure :
- Site URL : https://julesnkinzo7-art.github.io/Gemo-/
- Redirect URL : https://julesnkinzo7-art.github.io/Gemo-/

## Sécurité
La clé publishable Supabase présente dans le frontend est conçue pour être publique ; la sécurité des données dépend des règles RLS. Ne jamais publier la clé Gemini ou la clé Supabase `service_role`.
