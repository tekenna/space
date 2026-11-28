/**
 * Mock catalogue + schedule. Shapes mirror the PRD data model (Title, Session,
 * TicketTier, Order...) so the fetchers in lib/api.ts can be swapped for the
 * NestJS API without touching components. Money is integer minor units (kobo).
 */

export type FilmId =
  | "metropolis" | "nosferatu" | "notld" | "charade" | "general" | "sherlock"
  | "kid" | "caligari" | "carnival" | "detour" | "phantom" | "shop";

export type Film = {
  id: FilmId;
  title: string;
  year: number;
  rating: string;
  runtime: number; // minutes
  genres: string[];
  director: string;
  synopsis: string;
  poster: string;
  still?: string;
  score?: string;
};

export type Admission = "free" | "ticket" | "plan" | "private" | "event";

export type Screening = {
  id: string;
  filmId: FilmId;
  startsAt: number; // UTC ms
  admission: Admission;
  price?: number; // kobo
  fee?: number; // kobo
  capacity: number;
  taken: number;
  label: string; // "Public screening · 120 seats"
  note?: string;
  waitlist?: number;
  host?: string;
  liveScore?: boolean;
  friendsGoing?: string[];
  regions?: string[]; // rights territories; omitted = everywhere we operate
};

const p = (id: FilmId) => `/posters/${id}.jpg`;
const s = (id: FilmId) => `/stills/${id}.jpg`;

export const films: Record<FilmId, Film> = {
  metropolis: { id: "metropolis", title: "Metropolis", year: 1927, rating: "PG", runtime: 153, genres: ["Sci-fi", "Silent"], director: "Fritz Lang", poster: p("metropolis"), still: s("metropolis"), score: "Live score by [ORCHESTRA]", synopsis: "In a towering city split between the rich above and the workers underground, the son of the city's ruler falls for a woman who preaches hope to the people below." },
  nosferatu: { id: "nosferatu", title: "Nosferatu", year: 1922, rating: "PG", runtime: 94, genres: ["Silent", "Horror"], director: "F. W. Murnau", poster: p("nosferatu"), still: s("nosferatu"), synopsis: "An estate agent travels to a remote castle to close a sale, and brings something back with him to his quiet harbour town." },
  notld: { id: "notld", title: "Night of the Living Dead", year: 1968, rating: "R", runtime: 96, genres: ["Horror"], director: "George A. Romero", poster: p("notld"), still: s("notld"), synopsis: "Strangers barricade themselves in a farmhouse as the dead begin to walk, and the real danger turns out to be each other." },
  charade: { id: "charade", title: "Charade", year: 1963, rating: "PG-13", runtime: 113, genres: ["Romance", "Thriller", "Comedy"], director: "Stanley Donen", poster: p("charade"), still: s("charade"), synopsis: "A widow in Paris learns her late husband stole a fortune. Now everyone chasing it, including a charming stranger, seems to be lying to her." },
  general: { id: "general", title: "The General", year: 1926, rating: "PG", runtime: 78, genres: ["Silent", "Comedy"], director: "Buster Keaton", poster: p("general"), synopsis: "A train engineer chases his stolen locomotive deep behind enemy lines." },
  sherlock: { id: "sherlock", title: "Sherlock Jr.", year: 1924, rating: "PG", runtime: 45, genres: ["Silent", "Comedy"], director: "Buster Keaton", poster: p("sherlock"), synopsis: "A projectionist who dreams of being a detective walks straight into the film he's showing." },
  kid: { id: "kid", title: "The Kid", year: 1921, rating: "PG", runtime: 68, genres: ["Silent", "Comedy"], director: "Charlie Chaplin", poster: p("kid"), synopsis: "A tramp finds an abandoned baby and, against every odd, raises him as his own." },
  caligari: { id: "caligari", title: "The Cabinet of Dr. Caligari", year: 1920, rating: "PG", runtime: 76, genres: ["Silent", "Horror"], director: "Robert Wiene", poster: p("caligari"), synopsis: "A fairground showman and his sleepwalking attraction arrive in a small town just as the murders begin." },
  carnival: { id: "carnival", title: "Carnival of Souls", year: 1962, rating: "PG-13", runtime: 78, genres: ["Horror"], director: "Herk Harvey", poster: p("carnival"), synopsis: "After surviving a crash, a church organist is drawn to an abandoned pavilion by a figure only she can see." },
  detour: { id: "detour", title: "Detour", year: 1945, rating: "PG", runtime: 67, genres: ["Film noir"], director: "Edgar G. Ulmer", poster: p("detour"), synopsis: "A pianist hitchhiking to Los Angeles is dragged into a crime he can't talk his way out of." },
  phantom: { id: "phantom", title: "The Phantom of the Opera", year: 1925, rating: "PG", runtime: 93, genres: ["Silent", "Horror"], director: "Rupert Julian", poster: p("phantom"), synopsis: "A masked figure haunting the Paris Opera House takes a dangerous interest in a young soprano." },
  shop: { id: "shop", title: "The Little Shop of Horrors", year: 1960, rating: "PG", runtime: 72, genres: ["Comedy", "Horror"], director: "Roger Corman", poster: p("shop"), synopsis: "A clumsy florist's assistant breeds a plant with a taste for something other than water." },
};

/**
 * Playable public-domain prints, streamed from the Internet Archive (H.264 MP4 with
 * byte-range support so the player can seek to the shared playhead). In production
 * these become Mux playback IDs with signed URLs (PRD §7).
 */
export const media: Record<FilmId, { src: string; length: number; source: string }> = {
  metropolis: { src: "https://archive.org/download/Metropolis1927EnglishVersion/Metropolis_1927_English_Version.mp4", length: 7118, source: "Metropolis 1927 English Version" },
  nosferatu: { src: "https://archive.org/download/Nosferatu_most_complete_version_93_mins./Nosferatu_1922_Symphony_of_Horror_512kb.mp4", length: 5602, source: "Nosferatu, eine Symphonie des Grauens (A Symphony of Horror)" },
  notld: { src: "https://archive.org/download/Night.Of.The.Living.Dead_1080p/NightOfTheLivingDead_DVD5_512kb.mp4", length: 5752, source: "Night of the Living Dead" },
  charade: { src: "https://archive.org/download/la35ca-Cinema_35_-_Charade_1963/Cinema_35_-_Charade_1963.mp4", length: 7590, source: "Cinema 35 - Charade (1963)" },
  general: { src: "https://archive.org/download/The_General_Buster_Keaton/The_General_512kb.mp4", length: 4724, source: "The General (complete & clearer) (1926)" },
  sherlock: { src: "https://archive.org/download/MyMovie_20190318/My%20Movie.mp4", length: 2648, source: "\"Sherlock Jr.\" (1924) starring Buster Keaton" },
  kid: { src: "https://archive.org/download/Brzdac1921/Brzd%C4%85c%20%281921%29.mp4", length: 4098, source: "Brzd\u0105c (The Kid - 1921) - re\u017c. Charlie Chaplin" },
  caligari: { src: "https://archive.org/download/NightOfTheLivingDeadwithSpanishSubtitles/TheCabinetOfDrCaligari_SpanishSubs_512kb.mp4", length: 4298, source: "The Cabinet Of Dr. Caligari (with spanish subtitles)" },
  carnival: { src: "https://archive.org/download/CarnivalofSouls/CarnivalOfSouls_512kb.mp4", length: 4980, source: "Carnival of Souls" },
  detour: { src: "https://archive.org/download/Detour/Detour_512kb.mp4", length: 4058, source: "Detour" },
  phantom: { src: "https://archive.org/download/ThePhantomoftheOpera/Phantom_of_the_Opera_512kb.mp4", length: 6389, source: "The Phantom of the Opera" },
  shop: { src: "https://archive.org/download/The_Little_Shop_of_Horrors.mpeg/The_Little_Shop_of_Horrors_512kb.mp4", length: 4351, source: "The Little Shop of Horrors" },
};

export const filmList = Object.values(films);

/** WAT (UTC+1) wall time on a given November/December 2026 day → UTC ms */
export const wat = (month: number, day: number, h: number, m = 0, sec = 0) =>
  Date.UTC(2026, month - 1, day, h - 1, m, sec);

const K = (naira: number) => naira * 100;
// Rights windows per title (mirrors the admin catalogue)
const rights: Partial<Record<FilmId, string[]>> = { notld: ["NG"], charade: ["NG", "GH", "KE"], detour: ["GH", "KE"], phantom: ["NG"] };

export const screenings: Screening[] = [
  // Live now
  { id: "metropolis-live", filmId: "metropolis", startsAt: wat(11, 28, 20, 33, 28), admission: "free", capacity: 500, taken: 214, label: "Public screening · live score", liveScore: true, note: "Free with RSVP" },
  { id: "notld-live", filmId: "notld", startsAt: wat(11, 28, 20, 12), admission: "free", capacity: 300, taken: 96, label: "Public screening" },
  { id: "nosferatu-live", filmId: "nosferatu", startsAt: wat(11, 28, 20, 53), admission: "ticket", price: K(2000), fee: K(150), capacity: 500, taken: 431, label: "Live score", liveScore: true },
  { id: "charade-party", filmId: "charade", startsAt: wat(11, 28, 21, 2), admission: "private", capacity: 10, taken: 8, label: "Watch party", host: "Tolu" },
  // Tonight
  { id: "charade-tonight", filmId: "charade", startsAt: wat(11, 28, 21, 30), admission: "ticket", price: K(2500), fee: K(150), capacity: 120, taken: 82, label: "Public screening · 120 seats", note: "Live chat and reactions. Zainab and Tolu are going.", friendsGoing: ["Zainab", "Tolu"] },
  { id: "detour-tonight", filmId: "detour", startsAt: wat(11, 28, 22, 15), admission: "free", capacity: 150, taken: 86, label: "Public screening · 150 seats" },
  { id: "carnival-tonight", filmId: "carnival", startsAt: wat(11, 28, 22, 45), admission: "plan", capacity: 200, taken: 71, label: "Members screening" },
  { id: "shop-tonight", filmId: "shop", startsAt: wat(11, 28, 23, 0), admission: "ticket", price: K(1800), fee: K(150), capacity: 120, taken: 77, label: "Public screening · 120 seats" },
  { id: "notld-midnight", filmId: "notld", startsAt: wat(11, 29, 0, 0), admission: "ticket", price: K(1500), fee: K(150), capacity: 200, taken: 132, label: "Midnight horror" },
  { id: "phantom-tonight", filmId: "phantom", startsAt: wat(11, 29, 0, 30), admission: "ticket", price: K(2000), fee: K(150), capacity: 120, taken: 120, label: "Live score", waitlist: 12, liveScore: true },
  { id: "kid-late", filmId: "kid", startsAt: wat(11, 29, 1, 0), admission: "free", capacity: 150, taken: 34, label: "Public screening" },
  // This week
  { id: "charade-matinee", filmId: "charade", startsAt: wat(11, 29, 18, 0), admission: "ticket", price: K(2500), fee: K(150), capacity: 120, taken: 40, label: "Family matinee · captions on", note: "Large captions and audio description for everyone." },
  { id: "nosferatu-sun", filmId: "nosferatu", startsAt: wat(11, 29, 19, 0), admission: "plan", capacity: 300, taken: 120, label: "Live score", liveScore: true },
  { id: "general-mon", filmId: "general", startsAt: wat(11, 30, 20, 0), admission: "free", capacity: 200, taken: 45, label: "Public screening" },
  { id: "sherlock-tue", filmId: "sherlock", startsAt: wat(12, 1, 20, 30), admission: "plan", capacity: 200, taken: 60, label: "Members screening" },
  { id: "caligari-wed", filmId: "caligari", startsAt: wat(12, 2, 21, 0), admission: "ticket", price: K(1800), fee: K(150), capacity: 150, taken: 51, label: "Leaving soon" },
  { id: "charade-historian", filmId: "charade", startsAt: wat(12, 3, 21, 0), admission: "ticket", price: K(2500), fee: K(150), capacity: 120, taken: 18, label: "With a film-historian intro", note: "A 10-minute live introduction before the film starts." },
  { id: "kid-thu", filmId: "kid", startsAt: wat(12, 3, 19, 30), admission: "free", capacity: 150, taken: 12, label: "Public screening" },
  { id: "phantom-fri", filmId: "phantom", startsAt: wat(12, 4, 21, 0), admission: "ticket", price: K(2000), fee: K(150), capacity: 200, taken: 64, label: "Live score", liveScore: true },
  { id: "notld-private", filmId: "notld", startsAt: wat(12, 4, 21, 0), admission: "private", capacity: 10, taken: 5, label: "Private · You're hosting", host: "Ada" },
];

screenings.forEach((s) => { s.regions ??= rights[s.filmId]; });

export const screeningById = (id: string) => screenings.find((x) => x.id === id);
export const filmOf = (sc: Screening) => films[sc.filmId];
export const screeningsFor = (filmId: FilmId) => screenings.filter((x) => x.filmId === filmId && x.admission !== "private");

export const LOBBY_MS = 15 * 60_000;

export type SessionState = "scheduled" | "lobby" | "live" | "ended";
export function sessionState(sc: Screening, now: number): SessionState {
  const end = sc.startsAt + films[sc.filmId].runtime * 60_000;
  if (now >= end) return "ended";
  if (now >= sc.startsAt) return "live";
  if (now >= sc.startsAt - LOBBY_MS) return "lobby";
  return "scheduled";
}

/**
 * Plan catalogue. The PRD keeps prices, quotas and party size configurable
 * and undecided; PREMIERE price below is a placeholder until pricing is set.
 */
export const plans = {
  free: { id: "free", name: "Matinee", price: 0, freeScreeningsPerMonth: 4, hostingPerMonth: 0, guests: 0 },
  premiere: { id: "premiere", name: "Premiere", price: 450000, freeScreeningsPerMonth: Infinity, hostingPerMonth: 4, guests: 10 },
} as const;

export const pastOrders = [
  { id: "o-gen", date: wat(11, 14, 19, 2), item: "The General", kind: "ticket", method: "Visa ••4081", status: "refunded" as const, amount: 215000 },
  { id: "o-ev", date: wat(11, 24, 13, 40), item: "Nosferatu with a live score", kind: "VIP", method: "Bank transfer", status: "pending" as const, amount: 1260000 },
  { id: "o-det", date: wat(11, 2, 20, 5), item: "Detour", kind: "RSVP", method: "—", status: "free" as const, amount: 0 },
  { id: "o-oct", date: wat(10, 28, 9, 0), item: "Premiere", kind: "monthly", method: "Visa ••4081", status: "failed" as const, amount: 450000 },
];

export const collections: { id: string; title: string; sub: string; bg: string; genre?: string; href?: string }[] = [
  { id: "silent", title: "Silent era", sub: "Live scores, every week", bg: "linear-gradient(135deg,#3a2a10,#141414 70%)", genre: "Silent" },
  { id: "noir", title: "Film noir", sub: "Fridays after 10 PM", bg: "linear-gradient(135deg,#1e2a3a,#141414 70%)", genre: "Film noir" },
  { id: "horror", title: "Midnight horror", sub: "Saturdays at 12 AM", bg: "linear-gradient(135deg,#3a1218,#141414 70%)", genre: "Horror" },
  { id: "free", title: "Free tonight", sub: "RSVP, no ticket", bg: "linear-gradient(135deg,#1f3326,#141414 70%)", href: "/schedule" },
  { id: "parties", title: "Watch parties", sub: "Host for up to 10", bg: "linear-gradient(135deg,#2c2140,#141414 70%)", href: "/host" },
  { id: "events", title: "Live events", sub: "Q&As and concerts", bg: "linear-gradient(135deg,#40301a,#141414 70%)", href: "/search?q=events" },
];

export const people = {
  me: { name: "Ada Okafor", first: "Ada", initials: "AO", tone: "a1", email: "ada@example.com" },
  friends: [
    { name: "Tolu Kareem", first: "Tolu", initials: "TK", tone: "a2" },
    { name: "Zainab Bello", first: "Zainab", initials: "ZB", tone: "a3" },
    { name: "Ife Eze", first: "Ife", initials: "IE", tone: "a4" },
    { name: "Femi Nwachukwu", first: "Femi", initials: "FN", tone: "a5" },
  ],
};
