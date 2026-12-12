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
