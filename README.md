# RÊVORYX

Comparateur de prix utilisant uniquement des services publics sans abonnement ni clé API payante.

## Architecture sans dépense obligatoire

- `/api/products` : recherche d'offres dans l'API publique Pricelists.org, sans authentification. La recherche interroge le catalogue international et demande des prix en EUR ; la livraison en France doit être confirmée chez le vendeur.
- `/api/site-check` : vérification des domaines avec l'API publique PhishDestroy et les données de registre RDAP.
- `index.html` : interface sans catalogue de démonstration ; aucun prix fictif n'est présenté comme une offre réelle.
- Favoris conservés localement dans le navigateur.

## Services et conditions

### Pricelists.org
API publique de recherche sans clé sur son catalogue de produits et d'offres marchandes. La documentation indique des résultats internationaux, une limite de 30 recherches par minute pour l'API Agent Search, et un catalogue dont la couverture dépend des données disponibles. Les offres et prix doivent être confirmés chez le vendeur. Lors des tests du 8 décembre 2026, plusieurs requêtes courantes ont renvoyé zéro offre : le branchement est actif, mais la couverture réelle reste à valider sur d'autres recherches.

Documentation : https://pricelists.org/en/agent-docs

### PhishDestroy
API publique de renseignement sur les domaines et menaces, sans clé ni inscription. Les réponses sans correspondance ne constituent pas une certification de sécurité. Respecter les réponses 429 et les limites anti-abus.

Documentation : https://api.destroy.tools/

### RDAP
Registres publics pour consulter les informations d'enregistrement des domaines. Une date d'enregistrement ne permet pas à elle seule de juger la fiabilité d'un vendeur.

Documentation : https://www.icann.org/rdap

## Limites honnêtes

- Aucun service gratuit ne permet de rechercher littéralement tous les sites Internet du monde.
- Pricelists.org est un catalogue de prix, pas un moteur de recherche général du Web. Il ne couvre que les produits, marchands et pays présents dans sa base.
- Les offres peuvent être absentes, incomplètes ou anciennes. Le prix final, les frais, les taxes, la livraison et la disponibilité doivent être vérifiés au moment de l'achat.
- PhishDestroy répertorie des menaces connues et peut manquer des domaines récents ou inconnus. « Aucune menace connue » ne signifie pas « site sûr ».
- Les favoris sont stockés sur l'appareil et ne sont pas synchronisés.
- Les appels aux services externes restent soumis à leur disponibilité, leurs conditions d'utilisation et leurs limites anti-abus.
- L'hébergement du projet reste soumis aux quotas et conditions du plan Vercel utilisé. Cette version ne nécessite aucune clé API payante ni abonnement fournisseur.

## Publication

Dépôt GitHub : `yutayuyu99-lab/Price-Radar`, branche `main`.
Hébergement : Vercel.
