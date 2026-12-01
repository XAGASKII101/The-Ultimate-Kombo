import { FolderCategory, SmartFolder } from "./types";

const club = (
  slug: string,
  name: string,
  shortCode: string,
  accentHex: string
): SmartFolder => ({
  slug,
  name,
  shortCode,
  category: "clubs",
  logoUrl: `/crests/${slug}.png`,
  accentHex,
});

const country = (
  slug: string,
  name: string,
  shortCode: string,
  accentHex: string
): SmartFolder => ({
  slug,
  name,
  shortCode,
  category: "countries",
  logoUrl: `/crests/${slug}.png`,
  accentHex,
});

const comp = (
  slug: string,
  name: string,
  shortCode: string,
  accentHex: string
): SmartFolder => ({
  slug,
  name,
  shortCode,
  category: "competitions",
  logoUrl: `/crests/${slug}.png`,
  accentHex,
});

const topic = (
  slug: string,
  name: string,
  shortCode: string,
  accentHex: string
): SmartFolder => ({
  slug,
  name,
  shortCode,
  category: "topics",
  accentHex,
});

export const SMART_FOLDERS: SmartFolder[] = [
  // Clubs (83 verified crests)
  club("fc-barcelona", "FC Barcelona", "FCB", "#004D98"),
  club("real-madrid", "Real Madrid", "RMA", "#1E293B"),
  club("atletico-madrid", "Atlético Madrid", "ATM", "#CB3524"),
  club("man-united", "Man United", "MUN", "#DA291C"),
  club("arsenal", "Arsenal", "ARS", "#EF0107"),
  club("chelsea", "Chelsea", "CHE", "#034694"),
  club("man-city", "Man City", "MCI", "#6CABDD"),
  club("liverpool", "Liverpool", "LIV", "#C8102E"),
  club("tottenham", "Tottenham", "TOT", "#132257"),
  club("newcastle", "Newcastle", "NEW", "#241F20"),
  club("aston-villa", "Aston Villa", "AVL", "#670E36"),
  club("west-ham", "West Ham", "WHU", "#7A263A"),
  club("brighton", "Brighton", "BHA", "#0057B8"),
  club("wolves", "Wolves", "WOL", "#FDB913"),
  club("crystal-palace", "Crystal Palace", "CRY", "#1B458F"),
  club("fulham", "Fulham", "FUL", "#111111"),
  club("brentford", "Brentford", "BRE", "#E30613"),
  club("everton", "Everton", "EVE", "#003399"),
  club("nottingham-forest", "Nottingham Forest", "NFO", "#DD0000"),
  club("bournemouth", "Bournemouth", "BOU", "#DA291C"),
  club("leicester", "Leicester City", "LEI", "#003090"),
  club("leeds", "Leeds United", "LEE", "#1D428A"),
  club("wrexham", "Wrexham", "WRX", "#E4002B"),
  club("bayern-munich", "Bayern Munich", "BAY", "#DC052D"),
  club("borussia-dortmund", "Borussia Dortmund", "BVB", "#B45309"),
  club("bayer-leverkusen", "Bayer Leverkusen", "LEV", "#E32221"),
  club("rb-leipzig", "RB Leipzig", "RBL", "#DD0741"),
  club("eintracht-frankfurt", "Eintracht Frankfurt", "SGE", "#111111"),
  club("stuttgart", "VfB Stuttgart", "VFB", "#E32219"),
  club("psg", "PSG", "PSG", "#004170"),
  club("marseille", "Marseille", "OM", "#2FAEE0"),
  club("lyon", "Lyon", "OL", "#1E40AF"),
  club("monaco", "AS Monaco", "ASM", "#E11D48"),
  club("lille", "Lille", "LOSC", "#E01E13"),
  club("nice", "OGC Nice", "NIC", "#CC0000"),
  club("lens", "RC Lens", "RCL", "#DC2626"),
  club("inter-milan", "Inter Milan", "INT", "#010E80"),
  club("ac-milan", "AC Milan", "ACM", "#FB090B"),
  club("juventus", "Juventus", "JUV", "#111111"),
  club("napoli", "Napoli", "NAP", "#12A0D7"),
  club("as-roma", "AS Roma", "ROM", "#8E1F2F"),
  club("atalanta", "Atalanta", "ATA", "#1E71B8"),
  club("lazio", "Lazio", "LAZ", "#87D8F7"),
  club("fiorentina", "Fiorentina", "FIO", "#5E2A84"),
  club("bologna", "Bologna", "BOL", "#A21C26"),
  club("athletic-bilbao", "Athletic Bilbao", "ATH", "#EE2523"),
  club("real-sociedad", "Real Sociedad", "RSO", "#0067B1"),
  club("villarreal", "Villarreal", "VIL", "#CA8A04"),
  club("real-betis", "Real Betis", "BET", "#0BB363"),
  club("sevilla", "Sevilla", "SEV", "#D4021D"),
  club("valencia", "Valencia", "VAL", "#EE3524"),
  club("galatasaray", "Galatasaray", "GAL", "#A90432"),
  club("fenerbahce", "Fenerbahçe", "FEN", "#002D72"),
  club("besiktas", "Beşiktaş", "BJK", "#111111"),
  club("trabzonspor", "Trabzonspor", "TRA", "#8D1B3D"),
  club("olympiacos", "Olympiacos", "OLY", "#D90012"),
  club("paok", "PAOK", "PAOK", "#111111"),
  club("panathinaikos", "Panathinaikos", "PAO", "#007A3D"),
  club("aek-athens", "AEK Athens", "AEK", "#D97706"),
  club("celtic", "Celtic", "CEL", "#018749"),
  club("rangers", "Rangers", "RAN", "#1B458F"),
  club("benfica", "Benfica", "BEN", "#E11D48"),
  club("porto", "FC Porto", "POR", "#004299"),
  club("sporting-cp", "Sporting CP", "SCP", "#008057"),
  club("ajax", "Ajax", "AJX", "#D2122E"),
  club("psv", "PSV Eindhoven", "PSV", "#ED1C24"),
  club("feyenoord", "Feyenoord", "FEY", "#E30613"),
  club("club-brugge", "Club Brugge", "BRU", "#0066B3"),
  club("anderlecht", "Anderlecht", "AND", "#5B21B6"),
  club("rb-salzburg", "RB Salzburg", "RBS", "#DB0A40"),
  club("shakhtar-donetsk", "Shakhtar Donetsk", "SHK", "#EA580C"),
  club("red-star-belgrade", "Red Star Belgrade", "RSB", "#D2122E"),
  club("dinamo-zagreb", "Dinamo Zagreb", "DZG", "#0055A4"),
  club("young-boys", "Young Boys", "YB", "#D97706"),
  club("flamengo", "Flamengo", "FLA", "#C52613"),
  club("palmeiras", "Palmeiras", "PAL", "#006437"),
  club("boca-juniors", "Boca Juniors", "BOC", "#003B73"),
  club("river-plate", "River Plate", "RIV", "#E11D48"),
  club("inter-miami", "Inter Miami", "MIA", "#DB2777"),
  club("al-nassr", "Al Nassr", "NAS", "#CA8A04"),
  club("al-hilal", "Al Hilal", "HIL", "#00529F"),
  club("al-ittihad", "Al Ittihad", "ITT", "#111111"),
  club("al-ahli", "Al Ahli", "AHL", "#006847"),

  // Countries (80 verified flags)
  country("nigeria-super-eagles", "Nigeria (Super Eagles)", "NGA", "#008751"),
  country("argentina", "Argentina", "ARG", "#4F95D1"),
  country("france", "France", "FRA", "#003399"),
  country("england", "England", "ENG", "#CF081F"),
  country("brazil", "Brazil", "BRA", "#009739"),
  country("spain", "Spain", "ESP", "#AA151B"),
  country("portugal", "Portugal", "POR", "#046A38"),
  country("germany", "Germany", "GER", "#111111"),
  country("netherlands", "Netherlands", "NED", "#EA580C"),
  country("italy", "Italy", "ITA", "#0066CC"),
  country("morocco", "Morocco", "MAR", "#C1272D"),
  country("senegal", "Senegal", "SEN", "#00853F"),
  country("ivory-coast", "Ivory Coast", "CIV", "#EA580C"),
  country("ghana", "Ghana", "GHA", "#CE1126"),
  country("egypt", "Egypt", "EGY", "#C8102E"),
  country("cameroon", "Cameroon", "CMR", "#007A5E"),
  country("south-africa", "South Africa", "RSA", "#007749"),
  country("algeria", "Algeria", "ALG", "#006233"),
  country("tunisia", "Tunisia", "TUN", "#E70013"),
  country("dr-congo", "DR Congo", "COD", "#007FFF"),
  country("mali", "Mali", "MLI", "#14B53A"),
  country("guinea", "Guinea", "GUI", "#CE1126"),
  country("burkina-faso", "Burkina Faso", "BFA", "#009E49"),
  country("cape-verde", "Cape Verde", "CPV", "#003893"),
  country("angola", "Angola", "ANG", "#CC092F"),
  country("zambia", "Zambia", "ZAM", "#198A00"),
  country("zimbabwe", "Zimbabwe", "ZIM", "#006400"),
  country("kenya", "Kenya", "KEN", "#111111"),
  country("tanzania", "Tanzania", "TAN", "#1EB53A"),
  country("uganda", "Uganda", "UGA", "#D90000"),
  country("gabon", "Gabon", "GAB", "#009E60"),
  country("equatorial-guinea", "Equatorial Guinea", "EQG", "#3E9A00"),
  country("benin", "Benin", "BEN", "#008751"),
  country("togo", "Togo", "TOG", "#006A4E"),
  country("namibia", "Namibia", "NAM", "#003580"),
  country("mozambique", "Mozambique", "MOZ", "#007168"),
  country("belgium", "Belgium", "BEL", "#111111"),
  country("croatia", "Croatia", "CRO", "#DC2626"),
  country("scotland", "Scotland", "SCO", "#005EB8"),
  country("wales", "Wales", "WAL", "#D30731"),
  country("ireland", "Ireland", "IRL", "#169B62"),
  country("switzerland", "Switzerland", "SUI", "#D52B1E"),
  country("austria", "Austria", "AUT", "#ED2939"),
  country("denmark", "Denmark", "DEN", "#C60C30"),
  country("sweden", "Sweden", "SWE", "#006AA7"),
  country("norway", "Norway", "NOR", "#BA0C2F"),
  country("poland", "Poland", "POL", "#DC143C"),
  country("czechia", "Czechia", "CZE", "#11457E"),
  country("ukraine", "Ukraine", "UKR", "#0057B7"),
  country("serbia", "Serbia", "SRB", "#C6363C"),
  country("turkey", "Turkey", "TUR", "#E30A17"),
  country("greece", "Greece", "GRE", "#0D5EAF"),
  country("romania", "Romania", "ROU", "#002B7F"),
  country("hungary", "Hungary", "HUN", "#436F4D"),
  country("slovakia", "Slovakia", "SVK", "#0B4EA2"),
  country("slovenia", "Slovenia", "SVN", "#005DA4"),
  country("georgia", "Georgia", "GEO", "#DA291C"),
  country("finland", "Finland", "FIN", "#003580"),
  country("iceland", "Iceland", "ISL", "#02529C"),
  country("colombia", "Colombia", "COL", "#D97706"),
  country("uruguay", "Uruguay", "URU", "#0284C7"),
  country("chile", "Chile", "CHI", "#D52B1E"),
  country("ecuador", "Ecuador", "ECU", "#D97706"),
  country("peru", "Peru", "PER", "#D91023"),
  country("venezuela", "Venezuela", "VEN", "#8C1D40"),
  country("paraguay", "Paraguay", "PAR", "#D52B1E"),
  country("usa", "USA", "USA", "#1D4ED8"),
  country("mexico", "Mexico", "MEX", "#006847"),
  country("canada", "Canada", "CAN", "#FF0000"),
  country("costa-rica", "Costa Rica", "CRC", "#002B7F"),
  country("jamaica", "Jamaica", "JAM", "#009B3A"),
  country("japan", "Japan", "JPN", "#BC002D"),
  country("south-korea", "South Korea", "KOR", "#0047A0"),
  country("saudi-arabia", "Saudi Arabia", "KSA", "#006C35"),
  country("iran", "Iran", "IRN", "#239F40"),
  country("qatar", "Qatar", "QAT", "#8D1B3D"),
  country("australia", "Australia", "AUS", "#00008B"),
  country("iraq", "Iraq", "IRQ", "#007A3D"),
  country("uzbekistan", "Uzbekistan", "UZB", "#1EB53A"),
  country("new-zealand", "New Zealand", "NZL", "#00247D"),

  // Competitions (11 verified emblems)
  comp("champions-league", "Champions League", "UCL", "#1D4ED8"),
  comp("europa-league", "Europa League", "UEL", "#EA580C"),
  comp("premier-league", "Premier League", "EPL", "#6D28D9"),
  comp("la-liga", "La Liga", "LAL", "#E11D48"),
  comp("serie-a", "Serie A", "SER", "#0284C7"),
  comp("bundesliga", "Bundesliga", "BUN", "#DC2626"),
  comp("ligue-1", "Ligue 1", "L1", "#0F172A"),
  comp("afcon", "AFCON", "AFC", "#15803D"),
  comp("world-cup", "World Cup", "WC", "#B45309"),
  comp("copa-america", "Copa América", "COP", "#1D4ED8"),
  comp("euros", "Euros", "EUR", "#2563EB"),

  // Football Banter & General Topics
  topic("banter-rants", "Football Banter", "BNT", "#6D28D9"),
  topic("transfers-drama", "Transfer Drama", "TRF", "#0F766E"),
  topic("var-referees", "VAR & Referees", "VAR", "#B91C1C"),
  topic("manager-watch", "Manager Watch", "MGR", "#B45309"),
];

export const FOLDER_CATEGORY_LABELS: Record<"all" | FolderCategory, string> = {
  all: "All",
  clubs: "Clubs",
  countries: "Countries",
  competitions: "Competitions",
  topics: "Banter & Topics",
};

export function mergeAllFolders(customFolders: SmartFolder[] = []): SmartFolder[] {
  const existingSlugs = new Set(SMART_FOLDERS.map((f) => f.slug));
  const extras = customFolders.filter((f) => !existingSlugs.has(f.slug));
  return [...SMART_FOLDERS, ...extras];
}

export function getFolderBySlug(
  slug: string,
  customFolders: SmartFolder[] = []
): SmartFolder | undefined {
  return mergeAllFolders(customFolders).find((f) => f.slug === slug);
}

export function getFoldersByCategory(
  category: "all" | FolderCategory,
  customFolders: SmartFolder[] = []
): SmartFolder[] {
  const all = mergeAllFolders(customFolders);
  if (category === "all") return all;
  return all.filter((f) => f.category === category);
}
