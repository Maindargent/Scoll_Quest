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
| `app/(tabs)/index.tsx` | Le feed : posts du plus récent au plus ancien |
| `app/(tabs)/search.tsx` | Recherche comptes / mots / lieux |
| `app/(tabs)/studio.tsx` | **Mode édition** : posts, comptes, données |
| `app/post/[id].tsx` | Un post en détail avec ses commentaires |
| `app/profile/[handle].tsx` | Profil public et grille de publications |
| `app/studio/post/[id].tsx` | Édite un post et ses commentaires |
| `app/studio/account/[id].tsx` | Édite un compte |

Le studio n'est pas accessible au joueur : pour le publier, retire l'onglet `studio`
de `app/(tabs)/_layout.tsx`.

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
   (format `AAAA-MM-JJTHH:MM`), images, case « masquer du feed ».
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
      "date": "2026-03-12T04:20:00.000Z",
      "hidden": false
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
