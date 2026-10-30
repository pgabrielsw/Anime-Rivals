export type Anime = {
  id: string;
  title: string;
  image: string;
  genre: string;
  year: number | null;
};

/** "Ação · 2013" — skips the year when MyAnimeList doesn't have one. */
export function animeMeta(anime: Pick<Anime, "genre" | "year">): string {
  return anime.year ? `${anime.genre} · ${anime.year}` : anime.genre;
}

const cover = (path: string) =>
  `https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/${path}`;

/**
 * The original built-in list. Anime now come from MyAnimeList; this list is only
 * used to restore covers for opinions saved before that change.
 */
export const LEGACY_ANIMES: Anime[] = [
  {
    id: "aot",
    title: "Attack on Titan",
    image: cover("bx16498-buvcRTBx4NSm.jpg"),
    genre: "Ação",
    year: 2013,
  },
  {
    id: "demon-slayer",
    title: "Demon Slayer",
    image: cover("bx101922-WBsBl0ClmgYL.jpg"),
    genre: "Ação",
    year: 2019,
  },
  {
    id: "jjk",
    title: "Jujutsu Kaisen",
    image: cover("bx113415-LHBAeoZDIsnF.jpg"),
    genre: "Sobrenatural",
    year: 2020,
  },
  {
    id: "death-note",
    title: "Death Note",
    image: cover("bx1535-kUgkcrfOrkUM.jpg"),
    genre: "Suspense",
    year: 2006,
  },
  {
    id: "mha",
    title: "My Hero Academia",
    image: cover("bx21459-nYh85uj2Fuwr.jpg"),
    genre: "Ação",
    year: 2016,
  },
  {
    id: "hxh",
    title: "Hunter x Hunter",
    image: cover("bx11061-y5gsT1hoHuHw.png"),
    genre: "Aventura",
    year: 2011,
  },
  {
    id: "opm",
    title: "One-Punch Man",
    image: cover("bx21087-B5DHjqZ3kW4b.jpg"),
    genre: "Comédia",
    year: 2015,
  },
  {
    id: "one-piece",
    title: "One Piece",
    image: cover("bx21-ELSYx3yMPcKM.jpg"),
    genre: "Aventura",
    year: 1999,
  },
  {
    id: "tokyo-ghoul",
    title: "Tokyo Ghoul",
    image: cover("b20605-k665mVkSug8D.jpg"),
    genre: "Terror",
    year: 2014,
  },
  {
    id: "fmab",
    title: "Fullmetal Alchemist: Brotherhood",
    image: cover("bx5114-nSWCgQlmOMtj.jpg"),
    genre: "Fantasia",
    year: 2009,
  },
  {
    id: "naruto",
    title: "Naruto",
    image: cover("bx20-dE6UHbFFg1A5.jpg"),
    genre: "Ação",
    year: 2002,
  },
  {
    id: "sao",
    title: "Sword Art Online",
    image: cover("bx11757-SxYDUzdr9rh2.jpg"),
    genre: "Isekai",
    year: 2012,
  },
  {
    id: "silent-voice",
    title: "A Silent Voice",
    image: cover("bx20954-sYRfE5jQRtSB.jpg"),
    genre: "Drama",
    year: 2016,
  },
  {
    id: "your-name",
    title: "Your Name.",
    image: cover("bx21519-SUo3ZQuCbYhJ.png"),
    genre: "Romance",
    year: 2016,
  },
  {
    id: "chainsaw-man",
    title: "Chainsaw Man",
    image: cover("bx127230-DdP4vAdssLoz.png"),
    genre: "Ação",
    year: 2022,
  },
  {
    id: "promised-neverland",
    title: "The Promised Neverland",
    image: cover("bx101759-8UR7r9MNVpz2.jpg"),
    genre: "Suspense",
    year: 2019,
  },
  {
    id: "mob-psycho",
    title: "Mob Psycho 100",
    image: cover("bx21507-6YUSbh2m0N1p.jpg"),
    genre: "Comédia",
    year: 2016,
  },
  {
    id: "rezero",
    title: "Re:Zero",
    image: cover("bx21355-wRVUrGxpvIQQ.jpg"),
    genre: "Isekai",
    year: 2016,
  },
  {
    id: "your-lie-in-april",
    title: "Your Lie in April",
    image: cover("bx20665-TLgkL8T8IRFd.png"),
    genre: "Drama",
    year: 2014,
  },
  {
    id: "assassination-classroom",
    title: "Assassination Classroom",
    image: cover("bx20755-dWrhs569YGUO.jpg"),
    genre: "Comédia",
    year: 2015,
  },
];
