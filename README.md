# RÊVORYX

Comparateur et moteur de découverte de produits, avec résultats du Web mondial et contrôles de signaux de risque.

## Ce qui est réellement connecté dans le code

- `/api/products` : recherche d'offres dans le catalogue Clickwise, selon les marchés et programmes auxquels le compte a accès.
- `/api/web-search` : recherche de pages dans l'index Web mondial Brave Search (pays `ALL`).
- `/api/site-check` : contrôle RDAP de l'enregistrement du domaine et recherche de correspondances de menaces via Google Web Risk si sa clé est configurée.
- L'interface sépare les offres de produits des simples pages Web.
- Les résultats absents ne sont jamais remplacés par des prix inventés.

## Variables Vercel requises

Configurer les clés exclusivement dans les variables d'environnement du projet Vercel, jamais dans le navigateur ou dans GitHub :

| Variable | Utilisation | Nécessaire pour |
| --- | --- | --- |
| `BRAVE_SEARCH_API_KEY` | Recherche Web mondiale | Résultats de pages Web |
| `CLICKWISE_API_KEY` | Catalogue d'offres marchandes | Prix et vendeurs référencés |
| `GOOGLE_WEBRISK_API_KEY` | Détection de correspondances de menaces | Contrôle de sécurité renforcé |

Après ajout ou modification des variables, redéployer l'environnement Production.

## Limites importantes

- Aucun moteur ne recherche littéralement chaque site Internet. Brave interroge son propre index mondial ; des pages non indexées, privées, bloquées ou non accessibles peuvent manquer.
- Le catalogue Clickwise ne contient que les offres issues des programmes et marchés autorisés pour le compte. Il ne représente pas tous les marchands du monde.
- Le catalogue de produits est actuellement interrogé sur le marché français (`FR`). La recherche Web est mondiale (`ALL`). Les résultats Web ne sont pas automatiquement des offres marchandes ni des prix vérifiés.
- La disponibilité d'un produit, le prix final, les frais de livraison, les taxes et les règles locales doivent être confirmés chez le vendeur.
- Le contrôle de domaine n'est pas une certification de fiabilité. L'absence de correspondance dans une base de menaces ne prouve pas qu'un vendeur est honnête. Les avis, l'identité légale, les paiements, les retours et la livraison demandent d'autres vérifications.
- Google Safe Browsing est réservé aux usages non commerciaux ; l'intégration prévue pour un service commercial utilise Google Web Risk.
- Les API tierces ont leurs propres quotas, conditions et coûts. Les clés doivent être gérées par le propriétaire du projet avec un adulte responsable si nécessaire.

## Sources techniques

- Brave Search API : https://api-dashboard.search.brave.com/documentation/services/web-search
- Clickwise Publisher API : https://partners.clickwise.net/developers/
- Google Web Risk : https://cloud.google.com/web-risk/docs
- RDAP : https://www.icann.org/rdap

## Publication

Dépôt GitHub : `yutayuyu99-lab/Price-Radar`, branche `main`.
Hébergement : Vercel.
