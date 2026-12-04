# Ophir Club

La place de marché du luxe africain : villas d'exception et voitures de prestige, de Dakar à Marrakech.

Site statique (HTML, CSS, JavaScript), sans étape de compilation, hébergé sur Vercel et relié à Supabase.

## Pages

| Adresse | Fichier | Contenu |
| --- | --- | --- |
| `/` | `index.html` | Accueil, recherche, annonces à la une, newsletter |
| `/vendre` | `vendre.html` | Offre pour les agences, concessionnaires et particuliers, tarifs |
| `/agences` | `agences.html` | Annuaire des agences (lu depuis la table `agencies`) |
| `/connexion` | `connexion.html` | Connexion et création de compte (Supabase Auth) |
| `/contact` | `contact.html` | Formulaire de contact (table `contact_messages`) et coordonnées |

`assets/app.js` contient ce qui est commun : en-tête, pied de page, thème clair/sombre, listes déroulantes.

## Configuration

Tout se règle dans `assets/config.js` :

- `supabaseUrl` et `supabaseKey` : l'adresse du projet et la clé **publishable** (jamais la clé secrète).
- `contact` : e-mails, téléphone, WhatsApp, adresse, horaires.
- `social` : liens vers les réseaux sociaux.

## Base de données

Le schéma est dans `supabase/migrations/`. Il crée :

- `profiles` : un profil par compte, rempli automatiquement à l'inscription ;
- `contact_messages` : les messages du formulaire de contact ;
- `newsletter_subscribers` : les inscrits à la newsletter ;
- `agencies` : l'annuaire (seules les fiches `published = true` sont visibles).

Les messages et les inscrits ne sont lisibles que depuis le tableau de bord Supabase.

Dans Supabase, pensez à renseigner l'adresse du site dans **Authentication → URL Configuration** (Site URL et Redirect URLs), sinon les liens de confirmation d'e-mail renverront vers la mauvaise adresse.

## Développement local

N'importe quel serveur statique suffit, par exemple :

```bash
npx serve .
```

## Photos

Les photos actuelles sont des illustrations temporaires issues d’[Unsplash](https://unsplash.com) (licence Unsplash, usage commercial gratuit). Elles ne montrent pas les lieux cités dans les annonces d’exemple : remplacez-les par les vraies photos des biens dès que les premières agences sont inscrites.
