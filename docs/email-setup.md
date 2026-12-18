# Expéditeur e-mail officiel de Gemo (Supabase Auth + Resend)

Objectif : faire apparaître **Gemo** comme expéditeur des confirmations d'inscription, réinitialisations de mot de passe et autres e-mails de sécurité.

## Important : le nom affiché et l'adresse d'expédition sont deux choses différentes

- Le nom affiché peut être **Gemo**.
- L'adresse doit appartenir à un domaine que tu contrôles et que Resend a vérifié.
- Renommer le profil d'une boîte Gmail en « Gemo » ne donne pas le droit d'envoyer des e-mails depuis `no-reply@gemo.com`.
- Comme le domaine `gemo.com` n'a pas été confirmé comme acheté et contrôlé, ne configure pas cette adresse avant d'en être réellement propriétaire.

## Configuration recommandée

Réutilise le compte Resend que Gemo utilise déjà pour les rappels, mais sépare les e-mails d'authentification des rappels quotidiens. Une fois un domaine vérifié, tu peux utiliser par exemple :

- Nom de l'expéditeur : `Gemo`
- Adresse d'expédition : `no-reply@auth.ton-domaine.example`
- Réponse éventuelle : une adresse de contact que tu contrôles

Le domaine `auth.ton-domaine.example` est un exemple : remplace-le par un domaine réellement acheté et vérifié dans Resend.

## Étapes

1. Dans Resend, ajoute un domaine ou sous-domaine d'envoi. Un sous-domaine dédié comme `auth.ton-domaine.example` permet de séparer l'authentification des rappels.
2. Dans l'espace DNS du propriétaire du domaine, ajoute exactement les enregistrements SPF et DKIM fournis par Resend. Ajoute également un enregistrement DMARC recommandé par Resend. Ne devine jamais les valeurs DNS.
3. Attends que Resend affiche le domaine comme vérifié. N'utilise pas une adresse `@gemo.com` avant cette vérification.
4. Dans Resend, crée une clé API dédiée à l'envoi SMTP. Ne la place ni dans GitHub, ni dans le JavaScript du site, ni dans un message public.
5. Dans Supabase, ouvre **Authentication → SMTP Settings** (ou **Project Settings → Auth → SMTP Settings**, selon l'interface) et active **Custom SMTP**.
6. Renseigne les valeurs SMTP Resend :

| Champ Supabase | Valeur |
|---|---|
| Host | `smtp.resend.com` |
| Port | `465` |
| Username | `resend` |
| Password | Ta clé API Resend, saisie directement dans Supabase |
| Sender email | Ton adresse sur le domaine vérifié |
| Sender name | `Gemo` |

7. Enregistre. Dans **Authentication → Email Templates**, colle le contenu de `supabase/templates/confirmation.html` dans le modèle **Confirm signup**. Garde le lien `{{ .ConfirmationURL }}` tel quel : il est indispensable à la confirmation.
8. Teste une inscription avec une adresse e-mail que tu contrôles, puis vérifie le statut de livraison dans Resend et la réception du lien.
9. Conserve la confirmation d'e-mail activée. Ne la désactive pas pour contourner un problème d'envoi.

## Pourquoi Resend ?

Supabase accepte les fournisseurs SMTP externes. Resend fournit un hôte SMTP, un utilisateur fixe `resend` et une clé API comme mot de passe. La documentation Supabase recommande un SMTP personnalisé pour les projets qui envoient de vrais e-mails aux utilisateurs. Consulte les sources officielles ci-dessous avant la configuration.

- Supabase : https://supabase.com/docs/guides/auth/auth-smtp
- Supabase : https://supabase.com/docs/guides/auth/auth-email-templates
- Resend : https://resend.com/changelog/smtp-service

## Ce qui n'est pas encore configuré automatiquement

Le dépôt contient le modèle de confirmation et ce guide, mais les paramètres SMTP sont des secrets de projet Supabase. Ils ne sont pas modifiés depuis le navigateur ni commités dans Git. Ils doivent être saisis dans le tableau de bord Supabase par le propriétaire du projet, puis testés.
