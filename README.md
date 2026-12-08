# RÊVORYX

Comparateur de prix en français, avec une interface volontairement sobre : recherche, filtres, fiches produits, favoris et seuils d'alerte locaux.

## Démonstration

Le site fonctionne sans compte en mode local. Les produits et prix de démonstration sont fictifs et clairement signalés. Les favoris et seuils d'alerte sont enregistrés dans le navigateur.

## Publication

Le projet est servi par Vercel. Les fonctions API sont dans `api/`.

## Catalogue de prix

Le connecteur Clickwise est déjà prévu dans `api/products.js`. Pour l'activer, un compte éditeur et une clé API autorisée sont nécessaires. Ajouter `CLICKWISE_API_KEY` dans les variables d'environnement Vercel. La clé reste côté serveur. Les résultats dépendent des programmes marchands auxquels le compte a accès.

Une autre source possible est Awin : ses flux produits peuvent contenir noms, prix, disponibilité, images et liens marchands. L'accès dépend d'un compte éditeur et des programmes acceptés. Ne jamais exposer une clé API dans le navigateur.

## Connexion

L'interface propose e-mail (lien magique) et Google via Supabase. Il faut créer un projet Supabase, activer les fournisseurs nécessaires, définir l'URL du site et ajouter les URL de redirection autorisées. Les informations publiques URL + clé anon/publishable sont saisies dans Configuration. Les secrets OAuth restent dans Supabase.

Variables Vercel nécessaires côté serveur pour les futures fonctions protégées : `SUPABASE_URL`, `SUPABASE_ANON_KEY`. Ne jamais stocker de clé secrète dans le code ou le navigateur.

## Limites actuelles

- Sans `CLICKWISE_API_KEY`, la recherche affiche le catalogue d'exemple.
- Les favoris et alertes sont locaux au navigateur, sans synchronisation ni notifications distantes.
- La connexion ne fonctionnera qu'après configuration Supabase et des fournisseurs OAuth/e-mail.
- Les prix d'exemple ne sont ni des offres réelles ni un historique de marché.

## Design

Les listes gardent les informations essentielles visibles, avec des filtres simples, des libellés de source et des fiches faciles à parcourir sur mobile.
