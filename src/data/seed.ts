import type { Database } from "./types";

/**
 * Jeu de données de démonstration : il sert à voir le feed tourner
 * avant d'avoir écrit ton enquête. Tu peux le vider depuis le studio
 * (onglet « Données » -> « Vider la base »).
 */
export const SEED_DATABASE: Database = {
  version: 1,
  accounts: [
    {
      id: "a_camille",
      handle: "camille.brt",
      displayName: "Camille Breton",
      avatar: "avatar_camille",
      bio: "Photographe. Je documente ce que la ville préfère oublier.",
      link: "",
      followers: 1284,
      following: 312,
      isPrivate: false,
      verified: false,
    },
    {
      id: "a_leo",
      handle: "leo_marchand",
      displayName: "Léo Marchand",
      avatar: "avatar_leo",
      bio: "Veilleur de nuit au port. Pas ici pour faire joli.",
      link: "",
      followers: 486,
      following: 190,
      isPrivate: false,
      verified: false,
    },
    {
      id: "a_nina",
      handle: "nina.sorel",
      displayName: "Nina Sorel",
      avatar: "avatar_nina",
      bio: "Journaliste indépendante. Enquête en cours sur le quai 7.",
      link: "",
      followers: 9203,
      following: 118,
      isPrivate: false,
      verified: true,
    },
    {
      id: "a_sofa",
      handle: "sofia_klm",
      displayName: "Sofia",
      avatar: "avatar_sofa",
      bio: "Disparue le 14. Si vous savez quelque chose, écrivez-moi.",
      link: "",
      followers: 214,
      following: 87,
      isPrivate: false,
      verified: false,
    },
  ],
  posts: [
    {
      id: "p_quai",
      accountId: "a_camille",
      images: ["demo_quai"],
      caption:
        "Quai 7, 4h12. Les grues dorment, les conteneurs non. Personne ne m'a crue quand j'ai dit qu'il y avait de la lumière dans le bureau du fond. #quai7 #nuit",
      location: "Quai 7, Le Havre",
      likes: 342,
      date: "2026-03-12T04:20:00.000Z",
      hidden: false,
    },
    {
      id: "p_fenetre",
      accountId: "a_leo",
      images: ["demo_fenetre"],
      caption:
        "Fenêtre allumée au troisième étage, hangar B. Le gardien dit qu'il n'y a plus d'électricité depuis janvier. Alors qui paie la facture ?",
      location: "Hangar B",
      likes: 97,
      date: "2026-03-11T22:05:00.000Z",
      hidden: false,
    },
    {
      id: "p_toit",
      accountId: "a_nina",
      images: ["demo_toit", "demo_quai"],
      caption:
        "Deux semaines que je tourne autour de cette histoire. Ce soir, quelqu'un m'a laissé un message sur le pare-brise. Je crois que j'ai touché quelque chose. #enquete",
      location: "Rue des Docks",
      likes: 1204,
      date: "2026-03-13T19:48:00.000Z",
      hidden: false,
    },
  ],
  comments: [
    {
      id: "c_1",
      postId: "p_quai",
      accountId: "a_leo",
      text: "J'étais de garde ce soir-là. La lumière s'est éteinte à 4h30 pile.",
      date: "2026-03-12T06:10:00.000Z",
      likes: 18,
      parentId: null,
    },
    {
      id: "c_2",
      postId: "p_quai",
      accountId: "a_camille",
      text: "4h30 pile ? Personne ne coupe une lumière « pile ».",
      date: "2026-03-12T06:42:00.000Z",
      likes: 9,
      parentId: "c_1",
    },
    {
      id: "c_3",
      postId: "p_fenetre",
      accountId: "a_sofa",
      text: "Mon frère travaillait dans ce hangar. Il n'est jamais rentré.",
      date: "2026-03-12T08:15:00.000Z",
      likes: 41,
      parentId: null,
    },
    {
      id: "c_4",
      postId: "p_toit",
      accountId: "a_leo",
      text: "Fais attention à toi. Ce quartier n'a plus de témoins.",
      date: "2026-03-13T20:03:00.000Z",
      likes: 27,
      parentId: null,
    },
  ],
};
