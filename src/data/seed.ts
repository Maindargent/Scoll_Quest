import type { Account, Comment, Database, Post } from "./types";

/**
 * Jeu de données de démonstration : il sert à voir le feed tourner
 * avant d'avoir écrit ton enquête. Tu peux le vider depuis le studio
 * (onglet « Données » -> « Vider la base »), ou l'INJECTER dans ta base
 * actuelle sans rien remplacer (onglet « Données » -> « Pack de démonstration »).
 *
 * Le fil raconte deux affaires croisées : les lumières du hangar B (quai 7)
 * et la disparition de Sofia. Les posts se citent entre eux (@mentions,
 * #hashtags) pour que la recherche et les liens cliquables servent à quelque chose.
 */

/* ------------------------------------------------------------------ */
/*  Comptes : 13, reliés par un graphe d'abonnements                   */
/* ------------------------------------------------------------------ */

export const ACCOUNTS: Account[] = [
  {
    id: "a_camille",
    handle: "camille.brt",
    displayName: "Camille Breton",
    avatar: "avatar_camille",
    bio: "Photographe. Je documente ce que la ville préfère oublier.",
    link: "",
    followers: 1284,
    following: 312,
    followingIds: ["a_leo", "a_nina", "a_lucas", "a_ilana"],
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
    followingIds: ["a_camille", "a_nina", "a_roche"],
    isPrivate: false,
    verified: false,
  },
  {
    id: "a_nina",
    handle: "nina.sorel",
    displayName: "Nina Sorel",
    avatar: "avatar_nina",
    bio: "Journaliste indépendante. Enquête en cours sur le quai 7.",
    link: "https://nuit-blanche.press/sorel",
    followers: 9203,
    following: 118,
    followingIds: ["a_camille", "a_leo", "a_ilana", "a_leaks", "a_kovac"],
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
    followingIds: ["a_nina", "a_elise", "a_lucas"],
    isPrivate: false,
    verified: false,
  },
  {
    id: "a_marc",
    handle: "marc_dubois",
    displayName: "Marc Dubois",
    avatar: "",
    bio: "Docker, délégué syndical. 22 ans de quai. Je ne laisse personne au fond de l'eau.",
    link: "",
    followers: 742,
    following: 88,
    followingIds: ["a_roche", "a_ilana", "a_leo", "a_nina"],
    isPrivate: false,
    verified: false,
  },
  {
    id: "a_ilana",
    handle: "ilana.r",
    displayName: "Ilana Rousseau",
    avatar: "",
    bio: "Reporter pour Nuit Blanche. Je croise les registres que personne ne veut ouvrir.",
    link: "",
    followers: 3110,
    following: 204,
    followingIds: ["a_nina", "a_leaks", "a_marc", "a_kovac"],
    isPrivate: false,
    verified: false,
  },
  {
    id: "a_leaks",
    handle: "quai7_leaks",
    displayName: "Quai7 Leaks",
    avatar: "",
    bio: "Compte anonyme. Documents du port, sans commentaire. #quai7",
    link: "",
    followers: 1687,
    following: 12,
    followingIds: ["a_nina", "a_ilana"],
    isPrivate: false,
    verified: false,
  },
  {
    id: "a_tom",
    handle: "tom_veille",
    displayName: "Tom Veille",
    avatar: "",
    bio: "Videur au Nautilus. Je vois qui entre, je sais qui ne ressort pas.",
    link: "",
    followers: 329,
    following: 61,
    followingIds: ["a_nautile", "a_lucas"],
    isPrivate: false,
    verified: false,
  },
  {
    id: "a_elise",
    handle: "elise_c",
    displayName: "Élise Caron",
    avatar: "",
    bio: "Cousine de Sofia. Je ne laisserai pas son nom partir avec la pluie.",
    link: "",
    followers: 190,
    following: 143,
    followingIds: ["a_sofa", "a_nina", "a_camille"],
    isPrivate: false,
    verified: false,
  },
  {
    id: "a_roche",
    handle: "gardien_hb",
    displayName: "Maurice Roche",
    avatar: "",
    bio: "Gardien du hangar B depuis 1998. Je passe la tête chaque semaine.",
    link: "",
    followers: 96,
    following: 34,
    followingIds: ["a_marc", "a_leo"],
    isPrivate: false,
    verified: false,
  },
  {
    id: "a_kovac",
    handle: "dr_kovac",
    displayName: "Vera Kovač",
    avatar: "",
    bio: "Médecin légiste à la retraite. Je ne signe plus les rapports, je les lis.",
    link: "",
    followers: 2411,
    following: 57,
    followingIds: ["a_nina", "a_ilana"],
    isPrivate: false,
    verified: false,
  },
  {
    id: "a_lucas",
    handle: "lucas_9",
    displayName: "Lucas",
    avatar: "",
    bio: "17 ans. Je filme tout ce qui bouge sur les docks. Rien à vendre.",
    link: "",
    followers: 518,
    following: 232,
    followingIds: ["a_camille", "a_tom", "a_leaks", "a_sofa"],
    isPrivate: false,
    verified: false,
  },
  {
    id: "a_nautile",
    handle: "nautile_club",
    displayName: "Le Nautilus",
    avatar: "avatar_nautile",
    bio: "Bar-club des docks. Vendredis « privés », sur invitation. #nautilus",
    link: "",
    followers: 5402,
    following: 31,
    followingIds: ["a_tom"],
    isPrivate: false,
    verified: true,
  },
];

/* ------------------------------------------------------------------ */
/*  Enquêtes                                                           */
/* ------------------------------------------------------------------ */

export const SEED_INVESTIGATIONS: Database["investigations"] = [
  {
    id: "i_quai",
    title: "Le quai 7",
    description: "Des lumières s'allument la nuit dans un hangar censé être vide.",
    cover: "demo_quai",
    createdAt: "2026-03-10T09:00:00.000Z",
    completed: false,
  },
  {
    id: "i_sofa",
    title: "La disparition de Sofia",
    description: "Elle a écrit son dernier post le 13. Personne ne l'a revue.",
    cover: "demo_toit",
    createdAt: "2026-03-11T09:00:00.000Z",
    completed: false,
  },
];

/* ------------------------------------------------------------------ */
/*  Posts : 45 (23 pour le quai 7, 22 pour Sofia)                      */
/* ------------------------------------------------------------------ */

const BASE_POSTS: Post[] = [
  {
    id: "p_fenetre",
    accountId: "a_leo",
    investigationId: "i_quai",
    images: ["demo_fenetre"],
    caption:
      "Fenêtre allumée au troisième étage, hangar B. Le gardien dit qu'il n'y a plus d'électricité depuis janvier. Alors qui paie la facture ?",
    location: "Hangar B",
    likes: 97,
    date: "2026-03-11T22:05:00.000Z",
    hidden: false,
  },
  {
    id: "p_quai",
    accountId: "a_camille",
    investigationId: "i_quai",
    images: ["demo_quai"],
    caption:
      "Quai 7, 4h12. Les grues dorment, les conteneurs non. Personne ne m'a crue quand j'ai dit qu'il y avait de la lumière dans le bureau du fond. #quai7 #nuit",
    location: "Quai 7, Le Havre",
    likes: 342,
    date: "2026-03-12T04:20:00.000Z",
    hidden: false,
  },
  {
    id: "p_last",
    accountId: "a_sofa",
    investigationId: "i_sofa",
    images: ["demo_fenetre"],
    caption:
      "Ce soir j'y vais : le hangar B, troisième étage. La fenêtre qui s'allume à 4h30, c'est un rendez-vous. Si demain je ne poste pas, vous saurez pourquoi. #quai7",
    location: "Rue des Docks",
    likes: 156,
    date: "2026-03-12T19:55:00.000Z",
    hidden: false,
  },
  {
    id: "p_lantern",
    accountId: "a_lucas",
    investigationId: "i_quai",
    images: ["demo_lantern"],
    caption:
      "Une lanterne qui flotte côté bassin à 3h du matin. Quelqu'un l'a lancée du ponton. 40 secondes de vidéo, sans son, désolé. #quai7",
    location: "Bassin du Roy",
    likes: 203,
    date: "2026-03-13T05:02:00.000Z",
    hidden: false,
  },
  {
    id: "p_toit",
    accountId: "a_nina",
    investigationId: "i_sofa",
    images: ["demo_toit", "demo_quai"],
    caption:
      "Deux semaines que je tourne autour de cette histoire. Ce soir, quelqu'un m'a laissé un message sur le pare-brise. Je crois que j'ai touché quelque chose. #enquete",
    location: "Rue des Docks",
    likes: 1204,
    date: "2026-03-13T19:48:00.000Z",
    hidden: false,
  },
  {
    id: "p_notepad",
    accountId: "a_nina",
    investigationId: "i_quai",
    images: ["demo_notepad"],
    caption:
      "Récap du quai 7 : trois entrées au hangar B ce mois-ci, aucune au registre. Une facture de décembre à 1 840 kWh pour un local « vide ». La lumière ne s'allume pas toute seule. #quai7 #enquete",
    location: "",
    likes: 611,
    date: "2026-03-13T12:15:00.000Z",
    hidden: false,
  },
  {
    id: "p_nautile",
    accountId: "a_tom",
    investigationId: "i_quai",
    images: ["demo_nautile"],
    caption:
      "Le Nautilus ferme à 2h, sauf les vendredis « privés ». Liste d'invités, pas de nom au bar. Qui invite, qui paie ? J'éteins les lumières et je regarde qui reste. #nautilus",
    location: "Le Nautilus",
    likes: 431,
    date: "2026-03-13T14:40:00.000Z",
    hidden: false,
  },
  {
    id: "p_lucas_tour",
    accountId: "a_lucas",
    investigationId: "i_sofa",
    images: ["demo_toit"],
    caption:
      "23h30, du haut de la tour des dockers : une lumière bouge sur les toits côté hangar B. J'ai filmé 20 minutes, sans son. @camille.brt tu avais raison.",
    location: "Tour des dockers",
    likes: 88,
    date: "2026-03-13T23:41:00.000Z",
    hidden: false,
  },
  {
    id: "p_invite",
    accountId: "a_tom",
    investigationId: "i_sofa",
    images: ["demo_nautile"],
    caption:
      "Sofia est venue le vendredi 12. Elle portait un badge temporaire #quai7. Elle ne buvait rien. Elle attendait quelqu'un. #disparition",
    location: "Le Nautilus",
    likes: 389,
    date: "2026-03-13T21:10:00.000Z",
    hidden: false,
  },
  {
    id: "p_jetty",
    accountId: "a_ilana",
    investigationId: "i_quai",
    images: ["demo_jetty"],
    caption:
      "4h51, quai 7. Une camionnette sans plaque tourne au ralenti pendant que la brume se lève. J'ai les registres du port, je croise les heures ce soir. #quai7",
    location: "Quai 7",
    likes: 927,
    date: "2026-03-14T07:12:00.000Z",
    hidden: false,
  },
  {
    id: "p_backpack",
    accountId: "a_marc",
    investigationId: "i_quai",
    images: ["demo_backpack"],
    caption:
      "Trouvé ce sac à dos coincé sous la digue ce matin. Papiers d'identité à l'intérieur. J'ai appelé, la police n'est jamais venue. @ilana.r je t'ai tout envoyé. #quai7",
    location: "Digue sud",
    likes: 745,
    date: "2026-03-14T08:30:00.000Z",
    hidden: false,
  },
  {
    id: "p_hangar",
    accountId: "a_roche",
    investigationId: "i_quai",
    images: ["demo_hangar"],
    caption:
      "Hangar B, pour ceux qui doutent : plus de compteur actif depuis janvier. Et pourtant la facture de décembre dit 1 840 kWh. Un hangar vide ne consomme pas. #quai7",
    location: "Hangar B",
    likes: 218,
    date: "2026-03-14T10:05:00.000Z",
    hidden: false,
  },
  {
    id: "p_kovac",
    accountId: "a_kovac",
    investigationId: "i_sofa",
    images: [],
    caption:
      "Pour les curieux qui parlent d'« accident » : une noyade ne laisse pas de contusion à la tempe. Le rapport initial mentionne pourtant une atteinte crânienne entre les lignes. Je ne suis plus médecin légiste, mais je sais lire. #disparition",
    location: "",
    likes: 1180,
    date: "2026-03-14T16:50:00.000Z",
    hidden: false,
  },
  {
    id: "p_phone",
    accountId: "a_elise",
    investigationId: "i_sofa",
    images: ["demo_phone"],
    caption:
      "Dernier message de Sofia, reçu le 13 à 23h41 : « Si je ne rentre pas, préviens @nina.sorel. Pas la police. » On n'a rien fait. Personne n'a rien fait. #disparition",
    location: "",
    likes: 1502,
    date: "2026-03-14T18:20:00.000Z",
    hidden: false,
  },
  {
    id: "p_poster",
    accountId: "a_elise",
    investigationId: "i_sofa",
    images: ["demo_poster"],
    caption:
      "J'ai collé 200 affiches cette nuit, du port au lycée. Le portrait de ma cousine ne doit pas partir avec la pluie. Si quelqu'un la voit, écrivez-moi. #disparition",
    location: "Rue des Docks",
    likes: 640,
    date: "2026-03-15T09:45:00.000Z",
    hidden: false,
  },

  /* --- Deuxième vague : le 15 et le 16 mars, après les affiches --- */
  {
    id: "p_registre",
    accountId: "a_leaks",
    investigationId: "i_quai",
    images: ["demo_notepad"],
    caption:
      "Page arrachée au registre des accès du hangar B. Février : quatre lignes, trois initiales, aucune heure de sortie. Le papier est neuf, l'encre aussi. #quai7",
    location: "Bureau du port, quai 7",
    likes: 1382,
    date: "2026-03-15T11:20:00.000Z",
    hidden: false,
  },
  {
    id: "p_gants",
    accountId: "a_marc",
    investigationId: "i_quai",
    images: ["demo_backpack"],
    caption:
      "À côté du sac retrouvé sous la digue : une paire de gants de manutention, taille L, marque du port. Elle ne manquait à personne au vestiaire, j'ai compté. #quai7",
    location: "Digue sud",
    likes: 512,
    date: "2026-03-15T13:05:00.000Z",
    hidden: false,
  },
  {
    id: "p_pontoon",
    accountId: "a_lucas",
    investigationId: "i_quai",
    images: ["demo_jetty"],
    caption:
      "Le ponton nord à 4h04. La marque de la lanterne d'hier est toujours là, frottée contre le béton. Quelqu'un revient au même endroit, à la même heure. #quai7",
    location: "Ponton nord",
    likes: 264,
    date: "2026-03-15T16:40:00.000Z",
    hidden: false,
  },
  {
    id: "p_voiture",
    accountId: "a_camille",
    investigationId: "i_quai",
    images: ["demo_hangar"],
    caption:
      "Une fourgonnette grise stationnée entre le hangar B et la barrière, moteur tournant, phares éteints. Immatriculation masquée par la boue. Je reste dans la voiture d'en face jusqu'à l'aube. #quai7",
    location: "Hangar B",
    likes: 894,
    date: "2026-03-15T23:58:00.000Z",
    hidden: false,
  },
  {
    id: "p_facture",
    accountId: "a_roche",
    investigationId: "i_quai",
    images: ["demo_fenetre"],
    caption:
      "On m'a demandé de couper le disjoncteur principal du hangar B. Il est bien baissé, je viens de le photographier. Et la fenêtre du troisième est encore allumée à 23h40. #quai7",
    location: "Hangar B",
    likes: 1106,
    date: "2026-03-16T00:12:00.000Z",
    hidden: false,
  },
  {
    id: "p_barc",
    accountId: "a_nautile",
    investigationId: "i_sofa",
    images: ["demo_nautile"],
    caption:
      "Communiqué : le Nautilus ferme à 2h, tous les soirs, y compris les vendredis. Aucune « soirée privée » n'a été organisée en mars. Le comptoir est votre témoin. #nautilus",
    location: "Le Nautilus",
    likes: 318,
    date: "2026-03-16T09:30:00.000Z",
    hidden: false,
  },
  {
    id: "p_badge",
    accountId: "a_elise",
    investigationId: "i_sofa",
    images: ["demo_phone"],
    caption:
      "Le badge que Sofia a envoyé par message le 12 au soir : liseré bleu, #quai7, un numéro de série commencé par « RM ». Elle disait l'avoir reçu au bar. @ilana.r regarde les initiales. #disparition",
    location: "",
    likes: 1337,
    date: "2026-03-16T10:15:00.000Z",
    hidden: false,
  },
  {
    id: "p_escalier",
    accountId: "a_tom",
    investigationId: "i_sofa",
    images: ["demo_toit"],
    caption:
      "La porte arrière du Nautilus donne sur la coursive des toits, je l'ai fermée à clé samedi. Elle était rouverte lundi, au troisième cran. Quelqu'un sort par là, et il connaît le truc. #disparition",
    location: "Le Nautilus",
    likes: 726,
    date: "2026-03-16T12:45:00.000Z",
    hidden: false,
  },
  {
    id: "p_appel",
    accountId: "a_nina",
    investigationId: "i_sofa",
    images: ["demo_poster"],
    caption:
      "Mon répondeur, samedi 23h41 : une respiration, trois secondes, puis la voix de Sofia, à peine audible, « le quai, le troisième ». J'ai effacé l'appel de ma liste, pas l'enregistrement. #disparition #enquete",
    location: "Rue des Docks",
    likes: 2098,
    date: "2026-03-16T18:20:00.000Z",
    hidden: false,
  },
  {
    id: "p_appelatemoin",
    accountId: "a_kovac",
    investigationId: "i_sofa",
    images: ["demo_poster"],
    caption:
      "Appel à témoins, sobrement : quelqu'un a vu une personne vivante sur le périmètre du quai 7 dans la nuit du 13 au 14. Écrivez-moi en privé, pas en commentaire. Les commentaires sont lus par d'autres que vous. #disparition",
    location: "",
    likes: 1671,
    date: "2026-03-16T21:05:00.000Z",
    hidden: false,
  },
];

/* ------------------------------------------------------------------ */
/*  Posts ajoutés : 20 (10 pour le quai 7, 10 pour Sofia)              */
/* ------------------------------------------------------------------ */

const EXTRA_POSTS: Post[] = [
  /* --- Quai 7 --- */
  {
    id: "p_capitainerie",
    accountId: "a_ilana",
    investigationId: "i_quai",
    images: ["demo_notepad"],
    caption:
      "Registre des badges temporaires de la capitainerie, mars : trois cartes émises, toutes signées « R.M. », toutes pour le hangar B. Le port affirme qu'aucune n'existe. #quai7",
    location: "Capitainerie",
    likes: 1043,
    date: "2026-03-17T08:10:00.000Z",
    hidden: false,
  },
  {
    id: "p_projecteur",
    accountId: "a_roche",
    investigationId: "i_quai",
    images: ["demo_hangar"],
    caption:
      "Trouvé au troisième étage, derrière les palettes : un projecteur LED sur batterie de chantier, encore chaud à 23h. Le disjoncteur était baissé, elle n'a rien à voir avec le réseau. #quai7",
    location: "Hangar B, 3e étage",
    likes: 876,
    date: "2026-03-17T09:25:00.000Z",
    hidden: false,
  },
  {
    id: "p_barriere",
    accountId: "a_camille",
    investigationId: "i_quai",
    images: ["demo_quai"],
    caption:
      "La barrière du quai 7 était ouverte à 2h du matin, cadenas neuf, pas une marque de pince. Quelqu'un a la clé, ou quelqu'un l'a fait changer. #quai7",
    location: "Entrée du quai 7",
    likes: 1290,
    date: "2026-03-17T10:40:00.000Z",
    hidden: false,
  },
  {
    id: "p_reflet",
    accountId: "a_lucas",
    investigationId: "i_quai",
    images: ["demo_lantern"],
    caption:
      "J'ai repassé la vidéo de la lanterne image par image : elle s'arrête exactement sous le bureau du fond, puis elle repart vers l'est. Quelqu'un tire sur une corde depuis le ponton. #quai7",
    location: "Bassin du Roy",
    likes: 655,
    date: "2026-03-17T12:05:00.000Z",
    hidden: false,
  },
  {
    id: "p_heures",
    accountId: "a_marc",
    investigationId: "i_quai",
    images: ["demo_notepad"],
    caption:
      "Pointage syndical de février : 40 heures de garde en trop, signées d'un nom qui n'a jamais posé le pied sur le quai. 40 heures, c'est une semaine de veille au hangar B. #quai7",
    location: "",
    likes: 733,
    date: "2026-03-17T13:30:00.000Z",
    hidden: false,
  },
  {
    id: "p_coursive",
    accountId: "a_tom",
    investigationId: "i_quai",
    images: ["demo_toit"],
    caption:
      "La coursive des toits du Nautilus rejoint le troisième étage du hangar B. Douze mètres, sans échelle, sans lumière. Je l'ai faite en 4 minutes, montre en main. #quai7",
    location: "Coursive des toits",
    likes: 941,
    date: "2026-03-17T15:15:00.000Z",
    hidden: false,
  },
  {
    id: "p_serie",
    accountId: "a_leaks",
    investigationId: "i_quai",
    images: ["demo_phone"],
    caption:
      "Photo du badge temporaire : liseré bleu, mention #quai7, numéro de série RM-0417. Le « RM » est le même que sur le registre de janvier. Ce n'est pas une initiale, c'est une signature. #quai7",
    location: "",
    likes: 1874,
    date: "2026-03-17T16:50:00.000Z",
    hidden: false,
  },
  {
    id: "p_gilet",
    accountId: "a_marc",
    investigationId: "i_quai",
    images: ["demo_backpack"],
    caption:
      "Seize gilets du port en circulation. Un seul n'a pas été rendu le 13 au soir, taille L, numéro 12. Le vestiaire a le registre, je l'ai photographié avant qu'on me le demande. #quai7",
    location: "Vestiaire des dockers",
    likes: 812,
    date: "2026-03-17T18:20:00.000Z",
    hidden: false,
  },
  {
    id: "p_aube",
    accountId: "a_camille",
    investigationId: "i_quai",
    images: ["demo_quai"],
    caption:
      "4h30 pile : la fenêtre du troisième s'est éteinte. Pas un battement avant, pas un battement après. Ce n'est pas quelqu'un qui éteint en partant, c'est une minuterie. #quai7",
    location: "Quai 7",
    likes: 1421,
    date: "2026-03-17T20:05:00.000Z",
    hidden: false,
  },
  {
    id: "p_cahier",
    accountId: "a_leaks",
    investigationId: "i_quai",
    images: ["demo_notepad"],
    caption:
      "Carnet du bureau du fond, retrouvé sous une armoire : trois pages arrachées sur les six du mois. Les pages restantes parlent d'un « local », jamais du hangar. #quai7",
    location: "Hangar B, bureau du fond",
    likes: 1109,
    date: "2026-03-17T21:40:00.000Z",
    hidden: false,
  },

  /* --- Sofia --- */
  {
    id: "p_serie_sofa",
    accountId: "a_elise",
    investigationId: "i_sofa",
    images: ["demo_phone"],
    caption:
      "Le numéro de série du badge que Sofia m'a envoyé hier est le même que celui des badges du port : RM-0417. Elle n'a jamais travaillé au port. Alors qui le lui a donné ? #disparition",
    location: "",
    likes: 1622,
    date: "2026-03-17T09:05:00.000Z",
    hidden: false,
  },
  {
    id: "p_porte_arriere",
    accountId: "a_tom",
    investigationId: "i_sofa",
    images: ["demo_toit"],
    caption:
      "Je ferme la porte arrière du Nautilus chaque soir depuis deux ans. Samedi elle était au cran, lundi elle était rouverte. Quelqu'un a la clé, ou connaît la serrure par cœur. #disparition",
    location: "Le Nautilus",
    likes: 918,
    date: "2026-03-17T10:30:00.000Z",
    hidden: false,
  },
  {
    id: "p_digue",
    accountId: "a_marc",
    investigationId: "i_sofa",
    images: ["demo_backpack"],
    caption:
      "Battue sur la digue sud ce matin, avec trois dockers et un chien. On a retrouvé un écouteur, pas de téléphone. À vingt mètres du sac remonté mardi. #disparition",
    location: "Digue sud",
    likes: 1042,
    date: "2026-03-17T11:55:00.000Z",
    hidden: false,
  },
  {
    id: "p_chaine",
    accountId: "a_lucas",
    investigationId: "i_sofa",
    images: ["demo_jetty"],
    caption:
      "Enregistré au ponton nord : une chaîne de grue qui claque toutes les quatre secondes, exactement comme sur le répondeur de @nina.sorel. Il n'y a qu'un poste où on l'entend comme ça. #disparition",
    location: "Ponton nord",
    likes: 1753,
    date: "2026-03-17T13:15:00.000Z",
    hidden: false,
  },
  {
    id: "p_gilet_sofa",
    accountId: "a_nina",
    investigationId: "i_sofa",
    images: ["demo_hangar"],
    caption:
      "Le témoin a vu Sofia le 13 vers minuit, entre la capitainerie et le quai 7, avec une personne plus grande portant un gilet du port. Il en manquait un au vestiaire le lendemain. #disparition",
    location: "Capitainerie",
    likes: 1908,
    date: "2026-03-17T14:45:00.000Z",
    hidden: false,
  },
  {
    id: "p_communique",
    accountId: "a_nautile",
    investigationId: "i_sofa",
    images: ["demo_nautile"],
    caption:
      "Le Nautilus dément avoir délivré le moindre badge temporaire en mars. Les badges du port sont émis par la capitainerie et signés par le délégué des dockers. Nous vous invitons à vérifier cette piste. #nautilus",
    location: "Le Nautilus",
    likes: 764,
    date: "2026-03-17T16:10:00.000Z",
    hidden: false,
  },
  {
    id: "p_lycee",
    accountId: "a_elise",
    investigationId: "i_sofa",
    images: ["demo_poster"],
    caption:
      "Trois lycéens du quartier m'ont dit avoir vu Sofia devant le hangar B le 13 au soir, avec un badge autour du cou. Aucun ne veut témoigner à visage découvert. #disparition",
    location: "Lycée des Docks",
    likes: 1355,
    date: "2026-03-17T17:35:00.000Z",
    hidden: false,
  },
  {
    id: "p_aucun_badge",
    accountId: "a_ilana",
    investigationId: "i_sofa",
    images: ["demo_notepad"],
    caption:
      "Vérification faite à la capitainerie : aucun badge « RM » n'a été émis en mars. Or trois portent ma signature au registre. Quelqu'un écrit mon nom à ma place. #disparition",
    location: "Capitainerie",
    likes: 1511,
    date: "2026-03-17T18:50:00.000Z",
    hidden: false,
  },
  {
    id: "p_fenetre_sofa",
    accountId: "a_camille",
    investigationId: "i_sofa",
    images: ["demo_fenetre"],
    caption:
      "La fenêtre du troisième s'allume encore à 4h30 au-dessus du hangar B, depuis le ponton nord on la voit pile derrière la chaîne de grue. Sofia disait « le quai, le troisième ». #disparition",
    location: "Ponton nord",
    likes: 2016,
    date: "2026-03-17T20:15:00.000Z",
    hidden: false,
  },
  {
    id: "p_contusion",
    accountId: "a_kovac",
    investigationId: "i_sofa",
    images: ["demo_poster"],
    caption:
      "Rapport d'autopsie, page 4 : « atteinte crânienne latérale droite ». Un corps qui tombe à l'eau ne se cogne pas au-dessus de la tempe. On ne me l'a jamais demandé, mais je l'écris ici. #disparition",
    location: "",
    likes: 1489,
    date: "2026-03-17T21:30:00.000Z",
    hidden: false,
  },
];

/* ------------------------------------------------------------------ */
/*  J'aime de départ : chaque compte en pose entre 2 et 5, au hasard    */
/* ------------------------------------------------------------------ */

/** Générateur pseudo-aléatoire déterministe : le tirage est le même à
 *  chaque démarrage, donc les compteurs ne changent pas tout seuls. */
function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Tire pour chaque compte 2 à 5 posts (jamais les siens) et les inscrit
 *  dans `likedBy`. Le compteur affiché reste `likes` + `likedBy.length`. */
function withRandomLikes(posts: Post[], accounts: Account[]): Post[] {
  const random = seededRandom(20260324);
  const byPost = new Map<string, string[]>();

  for (const account of accounts) {
    const pool = posts.filter((p) => p.accountId !== account.id).map((p) => p.id);
    const count = 2 + Math.floor(random() * 4); // 2, 3, 4 ou 5
    for (let i = 0; i < count && pool.length > 0; i++) {
      const at = Math.floor(random() * pool.length);
      const [postId] = pool.splice(at, 1);
      const list = byPost.get(postId) ?? [];
      list.push(account.id);
      byPost.set(postId, list);
    }
  }

  return posts.map((post) => {
    const likedBy = byPost.get(post.id);
    return likedBy ? { ...post, likedBy } : post;
  });
}

export const POSTS: Post[] = withRandomLikes([...BASE_POSTS, ...EXTRA_POSTS], ACCOUNTS);

/* ------------------------------------------------------------------ */
/*  Commentaires : 28, avec réponses imbriquées                        */
/* ------------------------------------------------------------------ */

export const COMMENTS: Comment[] = [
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
  {
    id: "c_5",
    postId: "p_quai",
    accountId: "a_marc",
    text: "Les grues du quai 7 sont arrêtées depuis novembre. Cette lumière ne peut pas venir de la grille du port.",
    date: "2026-03-12T07:30:00.000Z",
    likes: 22,
    parentId: null,
  },
  {
    id: "c_6",
    postId: "p_quai",
    accountId: "a_lucas",
    text: "4h30 pile, c'est un timer, pas une panne. J'ai déjà vu ça sur des chantiers squattés.",
    date: "2026-03-12T07:52:00.000Z",
    likes: 15,
    parentId: "c_1",
  },
  {
    id: "c_7",
    postId: "p_fenetre",
    accountId: "a_roche",
    text: "Je suis le gardien. Il n'y a plus de compteur actif au hangar B, je passe la tête chaque semaine. La porte du fond, elle, n'est plus cadenassée.",
    date: "2026-03-12T09:20:00.000Z",
    likes: 12,
    parentId: null,
  },
  {
    id: "c_8",
    postId: "p_fenetre",
    accountId: "a_leaks",
    text: "Registre des accès hangar B, janvier : trois entrées. Signées « R.M. ». Qui est R.M. ?",
    date: "2026-03-12T11:40:00.000Z",
    likes: 64,
    parentId: null,
  },
  {
    id: "c_9",
    postId: "p_notepad",
    accountId: "a_ilana",
    text: "Croise avec les pointages du syndicat : il y a un écart de 40 heures sur février.",
    date: "2026-03-13T13:05:00.000Z",
    likes: 31,
    parentId: null,
  },
  {
    id: "c_10",
    postId: "p_notepad",
    accountId: "a_marc",
    text: "40 heures, c'est une garde entière de gardien. J'ai le nom du type qui a pointé, il n'a jamais mis les pieds sur le quai.",
    date: "2026-03-13T13:42:00.000Z",
    likes: 48,
    parentId: "c_9",
  },
  {
    id: "c_11",
    postId: "p_lantern",
    accountId: "a_camille",
    text: "Une lanterne dans le bassin, à la même heure que la fenêtre allumée. Ce n'est pas un hasard.",
    date: "2026-03-13T06:10:00.000Z",
    likes: 19,
    parentId: null,
  },
  {
    id: "c_12",
    postId: "p_lantern",
    accountId: "a_kovac",
    text: "Au port, une lanterne sert à marquer un point de repère la nuit. Regarde où elle s'est arrêtée, pas quand.",
    date: "2026-03-13T07:05:00.000Z",
    likes: 26,
    parentId: null,
  },
  {
    id: "c_13",
    postId: "p_nautile",
    accountId: "a_lucas",
    text: "Les vendredis « privés », il y a des voitures aux vitres teintées jusqu'à 4h. J'ai les plaques. Elles n'existent pas.",
    date: "2026-03-13T15:02:00.000Z",
    likes: 14,
    parentId: null,
  },
  {
    id: "c_14",
    postId: "p_nautile",
    accountId: "a_sofa",
    text: "J'y étais le vendredi 12. La playlist tournait en boucle et personne ne parlait. Personne ne m'a regardée.",
    date: "2026-03-13T15:30:00.000Z",
    likes: 57,
    parentId: "c_13",
  },
  {
    id: "c_15",
    postId: "p_backpack",
    accountId: "a_nina",
    text: "Tu as photographié le contenu avant que la police ne débarque ?",
    date: "2026-03-14T09:02:00.000Z",
    likes: 21,
    parentId: null,
  },
  {
    id: "c_16",
    postId: "p_backpack",
    accountId: "a_marc",
    text: "Deux dossiers et un carnet. J'ai tout envoyé à @ilana.r avant qu'ils ne viennent. Ils ne sont toujours pas venus.",
    date: "2026-03-14T09:20:00.000Z",
    likes: 39,
    parentId: "c_15",
  },
  {
    id: "c_17",
    postId: "p_hangar",
    accountId: "a_leo",
    text: "Tu gardes la facture de décembre ? J'en veux une copie pour mon rapport.",
    date: "2026-03-14T10:30:00.000Z",
    likes: 8,
    parentId: null,
  },
  {
    id: "c_18",
    postId: "p_hangar",
    accountId: "a_kovac",
    text: "1 840 kWh en décembre pour un local vide : c'est un congélateur qui tourne, ou des lumières qui restent allumées.",
    date: "2026-03-14T11:15:00.000Z",
    likes: 33,
    parentId: null,
  },
  {
    id: "c_19",
    postId: "p_jetty",
    accountId: "a_nina",
    text: "La même camionnette figure sur un plan du 12. Compare les heures, pas les jours.",
    date: "2026-03-14T08:01:00.000Z",
    likes: 29,
    parentId: null,
  },
  {
    id: "c_20",
    postId: "p_jetty",
    accountId: "a_lucas",
    text: "Je l'ai filmée côté bassin à 4h47. Trois secondes de vidéo suffisent : pas de plaque, deux personnes dedans.",
    date: "2026-03-14T08:22:00.000Z",
    likes: 17,
    parentId: null,
  },
  {
    id: "c_21",
    postId: "p_phone",
    accountId: "a_nina",
    text: "« Préviens Nina, pas la police. » Elle savait qu'elle serait écoutée. Elle ne disait rien d'autre à personne.",
    date: "2026-03-14T19:00:00.000Z",
    likes: 68,
    parentId: null,
  },
  {
    id: "c_22",
    postId: "p_phone",
    accountId: "a_lucas",
    text: "Qui écoutait ses messages ? Son téléphone était toujours posé à côté du radeau, en charge.",
    date: "2026-03-14T19:15:00.000Z",
    likes: 12,
    parentId: "c_21",
  },
  {
    id: "c_23",
    postId: "p_last",
    accountId: "a_elise",
    text: "Tu m'avais envoyé une photo du badge. Je l'ai toujours. Je la montrerai à qui il faut.",
    date: "2026-03-13T20:30:00.000Z",
    likes: 61,
    parentId: null,
  },
  {
    id: "c_24",
    postId: "p_invite",
    accountId: "a_marc",
    text: "Badge temporaire #quai7 : seul le délégué peut les signer. Et je n'ai rien signé en mars. Quelqu'un en a fabriqué un.",
    date: "2026-03-13T22:00:00.000Z",
    likes: 58,
    parentId: null,
  },
  {
    id: "c_25",
    postId: "p_kovac",
    accountId: "a_ilana",
    text: "Le rapport initial dit « noyade accidentelle ». De quelles traces parlez-vous exactement ?",
    date: "2026-03-14T17:30:00.000Z",
    likes: 24,
    parentId: null,
  },
  {
    id: "c_26",
    postId: "p_kovac",
    accountId: "a_kovac",
    text: "Une noyade ne laisse pas de contusion à la tempe. Le rapport la mentionne entre les lignes, et personne ne l'a relevée.",
    date: "2026-03-14T17:48:00.000Z",
    likes: 41,
    parentId: "c_25",
  },
  {
    id: "c_27",
    postId: "p_lucas_tour",
    accountId: "a_tom",
    text: "La lumière sur les toits : elle venait de l'escalier du Nautilus. La porte arrière du club donne sur la coursive des toits.",
    date: "2026-03-14T00:10:00.000Z",
    likes: 63,
    parentId: null,
  },
  {
    id: "c_28",
    postId: "p_poster",
    accountId: "a_marc",
    text: "J'ai la même affiche dans le vestiaire des dockers. Personne ne l'a arrachée. Ça veut dire quelque chose.",
    date: "2026-03-15T10:30:00.000Z",
    likes: 23,
    parentId: null,
  },

  /* --- Réactions à la deuxième vague --- */
  {
    id: "c_29",
    postId: "p_registre",
    accountId: "a_ilana",
    text: "Trois initiales, aucune heure de sortie : c'est un registre tenu à la main, pas celui du port. Celui-là ne part pas en archives.",
    date: "2026-03-15T12:02:00.000Z",
    likes: 52,
    parentId: null,
  },
  {
    id: "c_30",
    postId: "p_registre",
    accountId: "a_leaks",
    text: "Il est tenu à la main parce qu'on ne veut pas de trace informatique. L'encre est fraîche sur les lignes de février, je l'ai vue baver sous mon pouce.",
    date: "2026-03-15T12:18:00.000Z",
    likes: 74,
    parentId: "c_29",
  },
  {
    id: "c_31",
    postId: "p_registre",
    accountId: "a_roche",
    text: "Le carnet du hangar B est dans le bureau du fond. Ce bureau est censé être fermé depuis janvier.",
    date: "2026-03-15T12:41:00.000Z",
    likes: 96,
    parentId: "c_29",
  },
  {
    id: "c_32",
    postId: "p_gants",
    accountId: "a_ilana",
    text: "Les gants sont numérotés au vestiaire. Si personne ne les revendique, c'est qu'ils sont sortis du circuit avec leur porteur.",
    date: "2026-03-15T13:40:00.000Z",
    likes: 37,
    parentId: null,
  },
  {
    id: "c_33",
    postId: "p_gants",
    accountId: "a_marc",
    text: "Je les ai dans un sac plastique, étiquetés, avec l'heure. Ils ne disparaîtront pas comme le reste.",
    date: "2026-03-15T14:05:00.000Z",
    likes: 44,
    parentId: "c_32",
  },
  {
    id: "c_34",
    postId: "p_pontoon",
    accountId: "a_camille",
    text: "Même marque, même heure : c'est un point de rendez-vous, pas un dégradé. Note la distance au poteau d'amarrage.",
    date: "2026-03-15T17:22:00.000Z",
    likes: 21,
    parentId: null,
  },
  {
    id: "c_35",
    postId: "p_voiture",
    accountId: "a_lucas",
    text: "Je l'ai vue, la fourgonnette grise. Moteur tournant deux heures, phares éteints. On ne surveille pas comme ça quelqu'un qu'on va voir : on surveille quelqu'un qu'on attend.",
    date: "2026-03-16T00:24:00.000Z",
    likes: 88,
    parentId: null,
  },
  {
    id: "c_36",
    postId: "p_voiture",
    accountId: "a_nina",
    text: "Descends la vitrai, note la boue sur les passages de roues et la marque des essuie-glaces. Une immatriculation masquée n'est pas une immatriculation effacée.",
    date: "2026-03-16T00:51:00.000Z",
    likes: 63,
    parentId: "c_35",
  },
  {
    id: "c_37",
    postId: "p_facture",
    accountId: "a_leo",
    text: "Le disjoncteur est baissé, la fenêtre est allumée : il reste une alimentation de secours, ou une batterie. Les deux se photographient.",
    date: "2026-03-16T00:40:00.000Z",
    likes: 57,
    parentId: null,
  },
  {
    id: "c_38",
    postId: "p_facture",
    accountId: "a_roche",
    text: "Je ne remonte pas là-haut. J'ai déjà eu deux mots désagréables cette semaine, et le deuxième n'était pas une question.",
    date: "2026-03-16T01:02:00.000Z",
    likes: 129,
    parentId: "c_37",
  },
  {
    id: "c_39",
    postId: "p_facture",
    accountId: "a_kovac",
    text: "Une batterie de chantier avec un projecteur LED, ça tient une nuit. Ça se recharge aussi, et une prise qui sert consomme. Le compteur dira lequel.",
    date: "2026-03-16T07:30:00.000Z",
    likes: 71,
    parentId: "c_37",
  },
  {
    id: "c_40",
    postId: "p_barc",
    accountId: "a_tom",
    text: "C'est la version officielle. Elle est propre, elle est courte, et elle ne répond pas à la question des badges temporaires.",
    date: "2026-03-16T10:12:00.000Z",
    likes: 102,
    parentId: null,
  },
  {
    id: "c_41",
    postId: "p_barc",
    accountId: "a_nautile",
    text: "Le club ne délivre aucun badge. Les badges du port sont émis par la capitainerie et signés par le délégué. Renseignez-vous du bon côté.",
    date: "2026-03-16T11:00:00.000Z",
    likes: 46,
    parentId: "c_40",
  },
  {
    id: "c_42",
    postId: "p_badge",
    accountId: "a_ilana",
    text: "« RM » : même initiales que les trois entrées du registre de janvier. Ce n'est pas un hasard, c'est un nom.",
    date: "2026-03-16T10:52:00.000Z",
    likes: 143,
    parentId: null,
  },
  {
    id: "c_43",
    postId: "p_badge",
    accountId: "a_elise",
    text: "Elle l'avait autour du cou en entrant au Nautilus. Le barman l'a vu, il ne le dira pas publiquement. Je sais qui il est.",
    date: "2026-03-16T11:20:00.000Z",
    likes: 87,
    parentId: "c_42",
  },
  {
    id: "c_44",
    postId: "p_escalier",
    accountId: "a_lucas",
    text: "La coursive des toits rejoint le troisième étage du hangar B à hauteur de la fenêtre. Douze mètres, sans échelle. J'ai fait le trajet à l'envers dimanche.",
    date: "2026-03-16T13:35:00.000Z",
    likes: 165,
    parentId: null,
  },
  {
    id: "c_45",
    postId: "p_escalier",
    accountId: "a_tom",
    text: "La clé ne sort pas du club. Si elle est au troisième cran, c'est qu'elle a été remise avec une autre clé, ou ouverte de l'extérieur.",
    date: "2026-03-16T14:10:00.000Z",
    likes: 58,
    parentId: "c_44",
  },
  {
    id: "c_46",
    postId: "p_appel",
    accountId: "a_nina",
    text: "Je repasse l'enregistrement à l'envers, au casque. Il y a un bruit de fond régulier derrière sa voix, quelque chose qui claque toutes les quatre secondes.",
    date: "2026-03-16T19:05:00.000Z",
    likes: 214,
    parentId: null,
  },
  {
    id: "c_47",
    postId: "p_appel",
    accountId: "a_lucas",
    text: "Toutes les quatre secondes, c'est une chaîne de grue au vent. Il n'y a qu'un poste où on l'entend comme ça : le ponton nord, face au quai 7.",
    date: "2026-03-16T19:32:00.000Z",
    likes: 276,
    parentId: "c_46",
  },
  {
    id: "c_48",
    postId: "p_appel",
    accountId: "a_kovac",
    text: "Garde l'original sur un support séparé, et sors-en une copie horodatée. Un enregistrement que tu es seule à détenir n'existe pas le jour où il faut le montrer.",
    date: "2026-03-16T20:02:00.000Z",
    likes: 189,
    parentId: "c_46",
  },
  {
    id: "c_49",
    postId: "p_appel",
    accountId: "a_elise",
    text: "C'est bien elle. Je l'ai entendue respirer toute ma vie, je ne me trompe pas.",
    date: "2026-03-16T20:26:00.000Z",
    likes: 341,
    parentId: "c_46",
  },
  {
    id: "c_50",
    postId: "p_appelatemoin",
    accountId: "a_marc",
    text: "Je l'ai vue, moi, vivante, le 13 vers minuit, entre la capitainerie et le quai. Avec une personne plus grande qu'elle, qui portait le gilet du port.",
    date: "2026-03-16T21:48:00.000Z",
    likes: 388,
    parentId: null,
  },
  {
    id: "c_51",
    postId: "p_appelatemoin",
    accountId: "a_kovac",
    text: "Écris-moi en privé, tout de suite, avec l'heure exacte et ce que portait cette personne. Ne le répète pas ici.",
    date: "2026-03-16T22:05:00.000Z",
    likes: 297,
    parentId: "c_50",
  },
  {
    id: "c_52",
    postId: "p_appelatemoin",
    accountId: "a_roche",
    text: "Les gilets du port, il y en a seize en circulation. Je peux dire lesquels étaient rendus le 13 au soir, si quelqu'un me le demande officiellement.",
    date: "2026-03-16T22:40:00.000Z",
    likes: 232,
    parentId: null,
  },
];

/* ------------------------------------------------------------------ */
/*  Base de départ + pack injectable                                   */
/* ------------------------------------------------------------------ */

export const SEED_DATABASE: Database = {
  version: 2,
  accounts: ACCOUNTS,
  investigations: SEED_INVESTIGATIONS,
  posts: POSTS,
  comments: COMMENTS,
  evidences: [
    {
      id: "e_1",
      kind: "comment",
      refId: "c_1",
      investigationId: "i_quai",
      color: "#ef4444",
      note: "La lumière s'éteint à 4h30 pile : quelqu'un coupe le courant, ce n'est pas une panne.",
      createdAt: "2026-03-12T09:00:00.000Z",
    },
  ],
  player: {
    name: "Inspecteur",
    handle: "inspecteur",
    avatar: "",
    bio: "Chargé de l'enquête. Je note tout ce que je trouve.",
    role: "Enquêteur",
  },
  currentInvestigationId: null,
};

/** Ce que le pack ajoute à une base existante : comptes, posts, commentaires. */
export type DemoPack = {
  accounts: Account[];
  posts: Post[];
  comments: Comment[];
};

/**
 * Pack de démonstration injectable depuis le studio (onglet « Données ») :
 * il ajoute les comptes, les posts et les commentaires ci-dessus à la base
 * actuelle, sans remplacer ce que tu as déjà écrit. Les entrées qui portent
 * le même identifiant remplacent l'ancienne.
 */
export const DEMO_PACK: DemoPack = {
  accounts: ACCOUNTS,
  posts: POSTS,
  comments: COMMENTS,
};
