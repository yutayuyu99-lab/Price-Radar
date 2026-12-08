# PRICE RADAR

Comparateur de prix et outil de surveillance en français. Interface web responsive, favoris et alertes locales, centre d'aide, mémoire locale, authentification OAuth Supabase et endpoints serveur optionnels pour les prix et l'assistant IA.

## Démarrage

Le site fonctionne immédiatement en mode démonstration : recherche, filtres, fiches, favoris, seuils d'alerte, mémoire locale et centre d'aide. Les prix de démonstration ne sont pas des offres réelles.

Pour utiliser les endpoints serveur, déployer ce dépôt sur Vercel. GitHub héberge le code ; GitHub Pages ne peut pas exécuter les fonctions /api.

## Prix marchands

1. Créer un compte éditeur Clickwise et demander une clé sandbox de test ou une clé éditeur.
2. Dans Vercel → Project → Settings → Environment Variables, ajouter CLICKWISE_API_KEY.
3. Redéployer. /api/products interroge le catalogue côté serveur ; la clé ne part jamais dans le navigateur.
4. Les résultats dépendent des programmes marchands autorisés pour le compte. Les liens doivent être ceux retournés par le fournisseur. Les prix et disponibilités changent : indiquer leur fraîcheur et vérifier les informations chez le marchand.

## Copilote IA

Dans Vercel, ajouter OPENAI_API_KEY, SUPABASE_URL et SUPABASE_ANON_KEY. OPENAI_MODEL est facultatif (par défaut gpt-4.1-mini). /api/assistant vérifie une session Supabase avant d'appeler le modèle. Ne jamais exposer la clé OpenAI dans le navigateur.

## Connexion Google et Apple

1. Créer un projet Supabase.
2. Dans Authentication → Providers, activer Google et Apple et renseigner les identifiants OAuth demandés par chaque fournisseur.
3. Configurer les URL de redirection autorisées pour le domaine de production.
4. Dans Price Radar → Réglages, saisir l'URL Supabase et la clé publique anon.
5. Ajouter SUPABASE_URL et SUPABASE_ANON_KEY aux variables Vercel pour sécuriser l'endpoint IA.

La case de confirmation avant OAuth n'est pas un CAPTCHA ni une vérification d'identité. Ajouter un service anti-bot si nécessaire. Configurer des politiques RLS strictes avant de stocker des données utilisateur dans Supabase.

## Limites de cette première version

- Les produits d'exemple ne sont pas des offres réelles.
- Les alertes et la mémoire sont locales au navigateur ; aucune notification distante n'est envoyée.
- Les rapports du centre d'aide sont conservés localement ; aucun opérateur ne les reçoit avant configuration d'un canal de support.
- Les boutons OAuth nécessitent la configuration des fournisseurs Supabase.
- L'assistant utilise des réponses de démonstration tant que les secrets serveur et une session valide ne sont pas configurés.

## Publication

Importer le dépôt GitHub dans Vercel et choisir « Other » / aucun build requis. Vercel sert index.html et exécute api/*.js. Ajouter les variables d'environnement, puis déployer. GitHub Pages peut publier le frontend statique, mais les fonctions d'API et l'IA devront rester hébergées ailleurs.
