import { mergeAllFolders } from "./folders";
import {
  AllAccessItem,
  ArticleItem,
  KomboStore,
  PodcastEpisode,
  ReactionItem,
  SmartFolder,
} from "./types";

const FOLDER_ALIASES: Record<string, string[]> = {
  "fc-barcelona": ["barca", "barça", "fcb", "blaugrana", "culers", "camp nou", "flick", "yamal", "raphinha"],
  "real-madrid": ["madrid", "rma", "los blancos", "bernabeu", "bernabéu", "vinicius", "mbappe", "bellingham"],
  "atletico-madrid": ["atleti", "atletico", "simeone"],
  "man-united": ["man u", "man utd", "united", "mufc", "old trafford", "red devils"],
  arsenal: ["gunners", "afc", "emirates", "arteta", "saka", "north london"],
  chelsea: ["blues", "cfc", "stamford bridge", "palmer"],
  "man-city": ["city", "mcfc", "etihad", "guardiola", "haaland"],
  liverpool: ["reds", "lfc", "anfield", "salah", "slot"],
  tottenham: ["spurs", "tot", "thfc"],
  newcastle: ["magpies", "toon", "isak"],
  "bayern-munich": ["bayern", "fcb", "kane", "musiala"],
  "borussia-dortmund": ["bvb", "dortmund"],
  psg: ["paris", "paris saint germain", "dembele"],
  "inter-milan": ["inter", "nerazzurri", "lautaro"],
  "ac-milan": ["milan", "rossoneri", "leao"],
  juventus: ["juve", "turin"],
  galatasaray: ["gala", "cimbom", "osimhen", "icardi", "istanbul", "turkey"],
  fenerbahce: ["fener", "mourinho", "istanbul"],
  besiktas: ["bjk", "black eagles"],
  celtic: ["hoops", "glasgow"],
  rangers: ["gers", "ibrox"],
  "sporting-cp": ["sporting", "lisbon", "gyokeres"],
  "bayer-leverkusen": ["leverkusen", "alonso"],
  atalanta: ["bergamo", "lookman"],
  "al-hilal": ["hilal", "neymar", "saudi"],
  "al-nassr": ["nassr", "ronaldo", "cr7"],
  "inter-miami": ["miami", "messi"],
  "nigeria-super-eagles": ["nigeria", "super eagles", "nga", "naija", "osimhen", "lookman", "lagos"],
  argentina: ["arg", "albiceleste", "messi", "scaloni", "alvarez"],
  france: ["les bleus", "fra", "deschamps"],
  england: ["three lions", "eng"],
  brazil: ["selecao", "bra"],
  spain: ["la roja", "esp"],
  morocco: ["atlas lions", "hakimi"],
  senegal: ["teranga lions", "mane"],
  ghana: ["black stars"],
  egypt: ["pharaohs", "salah"],
  algeria: ["fennecs", "mahrez"],
  "south-africa": ["bafana", "rsa"],
  turkey: ["turkiye", "türkiye", "crescent stars"],
  japan: ["samurai blue"],
  "south-korea": ["son", "taegeuk"],
  mexico: ["el tri"],
  "champions-league": ["ucl", "europe", "european night", "semifinal"],
  "la-liga": ["laliga", "spanish league", "el clasico"],
  "premier-league": ["epl", "prem", "pl", "super sunday"],
  afcon: ["africa cup", "caf", "african"],
  "world-cup": ["wc", "fifa", "qualifiers"],
};

function tokenize(query: string): string[] {
  return query
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function getFolderSearchText(slugs: string[], allFolders: SmartFolder[]): string {
  return slugs
    .map((slug) => {
      const f = allFolders.find((item) => item.slug === slug);
      const aliases = FOLDER_ALIASES[slug] || [];
      return [slug, f?.name || "", f?.shortCode || "", ...aliases].join(" ");
    })
    .join(" ")
    .toLowerCase();
}

export function searchFolders(
  query: string,
  customFolders: SmartFolder[] = [],
  activeOnlySlugs?: Set<string>
): SmartFolder[] {
  const tokens = tokenize(query);
  if (tokens.length === 0) return [];

  return mergeAllFolders(customFolders).filter((folder) => {
    if (activeOnlySlugs && !activeOnlySlugs.has(folder.slug)) {
      return false;
    }
    const haystack = [
      folder.name,
      folder.shortCode,
      folder.slug,
      folder.category,
      ...(FOLDER_ALIASES[folder.slug] || []),
    ]
      .join(" ")
      .toLowerCase();
    return tokens.every((t) => haystack.includes(t));
  });
}

export function searchReactions(
  reactions: ReactionItem[],
  query: string,
  customFolders: SmartFolder[] = []
): ReactionItem[] {
  const tokens = tokenize(query);
  if (tokens.length === 0) return reactions;

  const allFolders = mergeAllFolders(customFolders);
  const scored = reactions
    .map((rx) => {
      const title = rx.title.toLowerCase();
      const summary = rx.summary.toLowerCase();
      const matchLabel = rx.matchLabel.toLowerCase();
      const foldersText = getFolderSearchText(rx.folderSlugs, allFolders);
      const combined = `${title} ${summary} ${matchLabel} ${foldersText}`;

      if (!tokens.every((t) => combined.includes(t))) {
        return null;
      }

      let score = 0;
      for (const t of tokens) {
        if (title.includes(t)) score += 5;
        if (matchLabel.includes(t)) score += 3;
        if (foldersText.includes(t)) score += 3;
        if (summary.includes(t)) score += 2;
      }
      return { item: rx, score };
    })
    .filter((entry): entry is { item: ReactionItem; score: number } => entry !== null);

  scored.sort((a, b) => b.score - a.score);
  return scored.map((s) => s.item);
}

export function searchArticles(
  articles: ArticleItem[],
  query: string,
  customFolders: SmartFolder[] = []
): ArticleItem[] {
  const tokens = tokenize(query);
  if (tokens.length === 0) return articles;

  const allFolders = mergeAllFolders(customFolders);
  const scored = articles
    .map((art) => {
      const headline = art.headline.toLowerCase();
      const excerpt = art.excerpt.toLowerCase();
      const body = art.bodyParagraphs.join(" ").toLowerCase();
      const foldersText = getFolderSearchText(art.folderSlugs, allFolders);
      const combined = `${headline} ${excerpt} ${body} ${foldersText}`;

      if (!tokens.every((t) => combined.includes(t))) {
        return null;
      }

      let score = 0;
      for (const t of tokens) {
        if (headline.includes(t)) score += 5;
        if (foldersText.includes(t)) score += 3;
        if (excerpt.includes(t)) score += 2;
        if (body.includes(t)) score += 1;
      }
      return { item: art, score };
    })
    .filter((entry): entry is { item: ArticleItem; score: number } => entry !== null);

  scored.sort((a, b) => b.score - a.score);
  return scored.map((s) => s.item);
}

export function searchPodcasts(episodes: PodcastEpisode[], query: string): PodcastEpisode[] {
  const tokens = tokenize(query);
  if (tokens.length === 0) return episodes;

  return episodes.filter((ep) => {
    const haystack = [
      `ep ${ep.episodeNumber}`,
      ep.title,
      ep.description,
      ep.guestName || "",
      ep.topic,
      ...ep.highlights,
    ]
      .join(" ")
      .toLowerCase();
    return tokens.every((t) => haystack.includes(t));
  });
}

export function searchAllAccess(items: AllAccessItem[], query: string): AllAccessItem[] {
  const tokens = tokenize(query);
  if (tokens.length === 0) return items;

  return items.filter((item) => {
    const haystack = [item.title, item.caption, item.location, item.category, item.eventDate]
      .join(" ")
      .toLowerCase();
    return tokens.every((t) => haystack.includes(t));
  });
}

export interface GlobalSearchResults {
  folders: SmartFolder[];
  reactions: ReactionItem[];
  articles: ArticleItem[];
  podcasts: PodcastEpisode[];
  allAccess: AllAccessItem[];
}

export function globalSearch(store: KomboStore, query: string): GlobalSearchResults {
  const trimmed = query.trim();
  if (!trimmed) {
    return {
      folders: [],
      reactions: [],
      articles: [],
      podcasts: [],
      allAccess: [],
    };
  }

  const activeSlugs = new Set<string>();
  for (const rx of store.reactions) {
    for (const s of rx.folderSlugs) activeSlugs.add(s);
  }
  for (const art of store.articles) {
    for (const s of art.folderSlugs) activeSlugs.add(s);
  }

  return {
    folders: searchFolders(trimmed, store.customFolders, activeSlugs),
    reactions: searchReactions(store.reactions, trimmed, store.customFolders),
    articles: searchArticles(store.articles, trimmed, store.customFolders),
    podcasts: searchPodcasts(store.podcasts, trimmed),
    allAccess: searchAllAccess(store.allAccess, trimmed),
  };
}
