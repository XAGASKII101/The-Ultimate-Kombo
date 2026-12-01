export type FolderCategory = "clubs" | "countries" | "competitions" | "topics";

export type VideoPlatform = "tiktok" | "x" | "youtube" | "facebook";

export interface VideoSources {
  tiktokUrl?: string;
  tiktokId?: string;
  xUrl?: string;
  xTweetId?: string;
  xEmbedHtml?: string;
  youtubeUrl?: string;
  youtubeId?: string;
  facebookUrl?: string;
  primaryPlatform: VideoPlatform;
}

export interface SmartFolder {
  slug: string;
  name: string;
  shortCode: string;
  category: FolderCategory;
  logoUrl?: string;
  accentHex: string;
  isCustom?: boolean;
}

export interface ReactionItem {
  id: string;
  slug: string;
  title: string;
  summary: string;
  youtubeUrl: string;
  youtubeId: string;
  videoSources?: VideoSources;
  thumbnailUrl: string;
  durationLabel: string;
  matchLabel: string;
  folderSlugs: string[];
  articleSlug: string;
  isFeatured: boolean;
  heroSlot?: 1 | 2 | 3 | null;
  publishedAt: string;
}

export interface ArticleItem {
  id: string;
  slug: string;
  reactionId: string;
  headline: string;
  excerpt: string;
  bodyParagraphs: string[];
  rawTranscript?: string;
  youtubeUrl: string;
  youtubeId: string;
  videoSources?: VideoSources;
  thumbnailUrl: string;
  folderSlugs: string[];
  authorName: string;
  readMinutes: number;
  publishedAt: string;
}

export type PickStatus = "LIVE" | "PENDING" | "WON" | "LOST" | "UPDATE";

export interface MatchPick {
  id: string;
  postType: "pick" | "community";
  fixture: string;
  competition: string;
  marketPick: string;
  odds: string;
  confidence: number;
  analysis: string;
  kickoffText: string;
  linkUrl?: string;
  linkLabel?: string;
  imageUrl?: string;
  durationHours: number; // 0 = pinned / never expires
  expiresAt: string | null;
  isLongshot: boolean;
  status: PickStatus;
  createdAt: string;
}

export type AllAccessCategory = "stadiums" | "players" | "celebrities";

export interface AllAccessItem {
  id: string;
  title: string;
  caption: string;
  category: AllAccessCategory;
  location: string;
  eventDate: string;
  mediaType: "photo" | "video";
  imageUrl: string;
  youtubeUrl?: string;
  youtubeId?: string;
  createdAt: string;
}

export type PodcastTopic =
  | "manager-sackings"
  | "transfers"
  | "guest-appearance"
  | "football-drama";

export interface PodcastEpisode {
  id: string;
  episodeNumber: number;
  title: string;
  description: string;
  topic: PodcastTopic;
  guestName?: string;
  durationLabel: string;
  youtubeUrl: string;
  youtubeId: string;
  thumbnailUrl: string;
  highlights: string[];
  publishedAt: string;
}

export interface BookingInquiry {
  id: string;
  brandName: string;
  contactName: string;
  email: string;
  campaign: string;
  budgetRange: string;
  message: string;
  createdAt: string;
}

export interface KomboStore {
  customFolders: SmartFolder[];
  reactions: ReactionItem[];
  articles: ArticleItem[];
  picks: MatchPick[];
  allAccess: AllAccessItem[];
  podcasts: PodcastEpisode[];
  inquiries: BookingInquiry[];
}
