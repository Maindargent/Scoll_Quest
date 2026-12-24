# Enquête Sociale

Jeu d'enquête mobile qui emprunte ses codes à Instagram : un feed infini, des faux
comptes, des posts, des commentaires. Et un **studio d'édition** intégré, invisible
pour le joueur, pour écrire facilement ton histoire.

Stack : **Expo SDK** (dernière version) + **React Native** + **TypeScript** + **expo-router**.

## Installer

```bash
npm install
npx expo install @react-native-async-storage/async-storage react-native-safe-area-context react-native-screens expo-constants expo-linking expo-status-bar expo-clipboard
```

Le raccourci `npm run setup` fait la même chose pour les paquets natifs :

```bash
npm run setup
```

Puis lancer :

```bash
npm start
```

Scanne le QR code avec **Expo Go** sur ton téléphone, ou appuie sur `i` / `a` pour
un simulateur.

## Les écrans

| Écran | Rôle |
|---|---|
| `app/(tabs)/index.tsx` | Accueil : enquête en cours + liste des enquêtes |
| `app/investigation/[id].tsx` | Le feed d'une enquête (le doom scrolling) |
| `app/(tabs)/evidence.tsx` | **Preuves** : pièces à conviction, filtres, notes |
| `app/(tabs)/profile.tsx` | **Profil du joueur**, éditable |
| `app/(tabs)/search.tsx` | Recherche comptes / mots / lieux |
| `app/(tabs)/studio.tsx` | **Mode édition** : posts, enquêtes, comptes, données |
| `app/post/[id].tsx` | Un post en détail avec ses commentaires |
| `app/profile/[handle].tsx` | Profil d'un faux compte et sa grille de posts |
| `app/studio/post/[id].tsx` | Édite un post, son enquête et ses commentaires |
| `app/studio/account/[id].tsx` | Édite un compte |
| `app/studio/investigation/[id].tsx` | Édite une enquête (titre, accroche, vignette) |

Le studio n'est pas accessible au joueur : pour publier, retire l'onglet `studio`
de `app/(tabs)/_layout.tsx`.

## Le logo et la navigation

Le logo (une molette de souris avec deux chevrons, dessiné en `ScrollLogo.tsx`)
est le bouton d'accueil : il ouvre l'enquête en cours si le joueur en a une,
sinon la liste des enquêtes. Sur le feed de l'enquête en cours, il ouvre la liste.
Il est présent en haut de l'accueil et dans l'en-tête du feed d'enquête.

## Les preuves (pièces à conviction)

Sur un post, un commentaire ou un profil, le bouton drapeau ⚑ ouvre une fenêtre
pour enregistrer l'élément comme preuve : une **couleur** de classement (rouge,
orange, jaune, vert, bleu, violet) et une **note** expliquant pourquoi la pièce
compte. L'onglet Preuves liste tout, filtrable par type et par couleur, et chaque
preuve mène à l'élément d'origine. Une preuve déjà enregistrée se modifie en
recliquant sur son drapeau, qui prend alors la couleur choisie.

## Ajouter des images

L'app ne charge aucune image à la compilation : elle lit un manifeste généré.

1. Dépose tes fichiers dans `assets/posts/` (posts) ou `assets/avatars/` (avatars).
   Formats acceptés : `.png`, `.jpg`, `.jpeg`, `.webp`, `.gif`.
2. Régénère le manifeste :

```bash
npm run images
```

3. Le nom du fichier sans extension devient la **clé** utilisée partout : un fichier
   `assets/posts/quai_7.jpg` s'écrit `quai_7` dans le champ image d'un post.

Tu peux aussi coller une URL `https://…` à la place d'une clé. Si une clé est
introuvable, l'app dessine un cartouche de remplacement : le feed reste utilisable
même sans images.

## Écrire ton enquête depuis le téléphone

Onglet **Studio** :

1. **Comptes** → `+ Nouveau compte` : pseudo, nom, avatar, bio, lien, abonnés,
   badge vérifié, compte privé.
2. **Posts** → `+ Nouveau post` : auteur, légende, lieu, likes, date de publication
   (format `AAAA-MM-JJTHH:MM`), images. Pour rattacher des posts existants à
   une enquête : ouvre l'enquête dans le Studio, la liste « Reprendre des posts
   existants » permet de les chercher et de les sélectionner.
3. Sous le post : ajoute des commentaires, avec l'auteur et la possibilité de
   répondre à un commentaire existant.
4. **Voir en jeu** ouvre le post tel que le joueur le verra.

Tout est enregistré automatiquement sur le téléphone.

## Sauvegarder et partager la base

Onglet **Studio** → **Données**.

- **Copier tout le JSON** : met la base complète dans le presse-papiers. Colle-la
  dans un fichier du projet, par exemple `data/enquete.json`.
- **Remplacer la base** : colle un JSON pour restaurer ou importer une base rédigée
  ailleurs.
- **Remettre les données de démonstration** / **Vider la base**.

### Format des données

```json
{
  "version": 1,
  "accounts": [
    {
      "id": "a_camille",
      "handle": "camille.brt",
      "displayName": "Camille Breton",
      "avatar": "avatar_camille",
      "bio": "Photographe.",
      "link": "",
      "followers": 1284,
      "following": 312,
      "isPrivate": false,
      "verified": false
    }
  ],
  "posts": [
    {
      "id": "p_quai",
      "accountId": "a_camille",
      "images": ["demo_quai"],
      "caption": "Quai 7, 4h12. #nuit",
      "location": "Quai 7, Le Havre",
      "likes": 342,
      "date": "2026-03-12T04:20:00.000Z"
    }
  ],
  "comments": [
    {
      "id": "c_1",
      "postId": "p_quai",
      "accountId": "a_leo",
      "text": "J'étais de garde ce soir-là.",
      "date": "2026-03-12T06:10:00.000Z",
      "likes": 18,
      "parentId": null
    }
  ]
}
```

Les dates sont en ISO 8601. `parentId` à `null` fait un commentaire direct ;
sinon, il pointe l'`id` du commentaire auquel on répond.

## Structure du code

```text
app/                    écrans (expo-router : un fichier = une route)
src/data/types.ts       le modèle : Account, Post, Comment, Database
src/data/store.tsx      état global, persistance, export/import
src/data/seed.ts        jeu de démonstration
src/data/imageManifest.ts  manifeste généré (npm run images)
src/data/images.ts      résolution clé d'image -> source
src/components/         PostCard, Avatar, Media, ui (Button, Field…)
src/format.ts           dates, compteurs, légendes (hashtags/@mentions)
src/theme.ts            couleurs, espacements, typographie
scripts/                générateur du manifeste d'images
```

## Vérifier

```bash
npm run typecheck
```

## Prochaines pistes

- Stories / barre de stories en haut du feed
- Onglet messages privés (MP) pour les indices
- Zoom sur les images, double-tap pour liker
- Rendus `FlashList` si le feed dépasse quelques centaines de posts
- Rendu des @mentions en carrousel dans la recherche
