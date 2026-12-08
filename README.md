# RÊVORYX

Comparateur de prix en français : recherche, filtres, fiches produits et favoris enregistrés localement.

## Fonctionnement

- Sans clé de catalogue, la page présente quelques produits fictifs clairement marqués « EXEMPLE ».
- Après une recherche, seuls les résultats de la source connectée sont affichés.
- Si la source ne répond pas ou ne trouve rien, les exemples sont masqués : aucun prix fictif n'est présenté comme une offre réelle.
- Les favoris sont enregistrés dans le navigateur utilisé. Ils ne sont pas synchronisés entre appareils.
- Les alertes automatiques et les comptes utilisateurs ne sont pas activés dans cette version.

## Catalogue de prix réel

L'API serveur `api/products.js` utilise le connecteur Clickwise.

Pour activer les recherches réelles :
1. Disposer d'un compte éditeur Clickwise et d'un accès autorisé à son catalogue.
2. Ajouter la variable d'environnement `CLICKWISE_API_KEY` dans les paramètres du projet Vercel.
3. Activer cette variable pour l'environnement Production, puis redéployer.

La clé reste côté serveur et ne doit jamais être ajoutée au code HTML ou au navigateur. Les produits retournés dépendent des programmes marchands accessibles au compte.

## Publication

Le projet est publié sur Vercel depuis le dépôt GitHub `yutayuyu99-lab/Price-Radar`, branche `main`.

## Limites connues

- Sans `CLICKWISE_API_KEY`, le catalogue réel répond qu'il n'est pas configuré.
- Les favoris restent sur l'appareil et dans le navigateur où ils ont été ajoutés.
- Les alertes de baisse de prix avec notifications et les comptes synchronisés nécessitent une infrastructure supplémentaire ; ils ne sont pas présentés comme actifs.
- Les prix d'exemple servent uniquement à tester l'interface et ne sont pas des offres réelles.

## Sécurité et qualité

- Les liens marchands et les images externes sont limités aux URL HTTPS.
- Les données affichées depuis le catalogue sont construites avec des éléments DOM et du texte, sans injecter les noms de produits comme HTML.
- L'API valide la requête, le pays, le format de la réponse, la devise et les liens marchands, avec un délai maximal pour la source externe.
