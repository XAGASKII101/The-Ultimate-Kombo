import { INITIAL_STORE } from "./seed";
import {
  AllAccessItem,
  ArticleItem,
  BookingInquiry,
  FolderCategory,
  KomboStore,
  MatchPick,
  PickStatus,
  PodcastEpisode,
  ReactionItem,
  SmartFolder,
  VideoPlatform,
} from "./types";
import { mergeAllFolders } from "./folders";
import { splitArticleBlocks, stripMarkdownForPlainText } from "./markdown";
import { resolveVideoSources } from "./video";
import { parseYouTubeUrl, slugify } from "./youtube";
import {
  deleteDocument,
  getDocument,
  listCollection,
  setDocument,
} from "./firestore-rest";

const COLLECTIONS = {
  folders: "customFolders",
  reactions: "reactions",
  articles: "articles",
  picks: "picks",
  allAccess: "allAccess",
  podcasts: "podcasts",
  inquiries: "inquiries",
  meta: "meta",
} as const;

interface MetaStateDoc {
  id: string;
  seeded?: boolean;
  seededAt?: string;
}

function sortByDateDesc<T>(items: T[], getDate: (item: T) => string): T[] {
  return [...items].sort(
    (a, b) => new Date(getDate(b)).getTime() - new Date(getDate(a)).getTime()
  );
}

function normalizePicks(picks: MatchPick[]): MatchPick[] {
  return picks.map((p) => ({
    ...p,
    postType: p.postType || "pick",
    durationHours: typeof p.durationHours === "number" ? p.durationHours : 24,
    expiresAt: p.expiresAt !== undefined ? p.expiresAt : null,
    isLongshot: Boolean(p.isLongshot),
  }));
}

export async function isFirestoreSeeded(): Promise<boolean> {
  try {
    const state = await getDocument<MetaStateDoc & Record<string, unknown>>(
      COLLECTIONS.meta,
      "state"
    );
    return Boolean(state?.seeded);
  } catch {
    return false;
  }
}

export async function readStore(idToken?: string): Promise<KomboStore> {
  try {
    const [
      stateDoc,
      customFolders,
      reactions,
      articles,
      picks,
      allAccess,
      podcasts,
      inquiries,
    ] = await Promise.all([
      getDocument<MetaStateDoc & Record<string, unknown>>(COLLECTIONS.meta, "state").catch(
        () => null
      ),
      listCollection<SmartFolder & Record<string, unknown>>(COLLECTIONS.folders),
      listCollection<ReactionItem & Record<string, unknown>>(COLLECTIONS.reactions),
      listCollection<ArticleItem & Record<string, unknown>>(COLLECTIONS.articles),
      listCollection<MatchPick & Record<string, unknown>>(COLLECTIONS.picks),
      listCollection<AllAccessItem & Record<string, unknown>>(COLLECTIONS.allAccess),
      listCollection<PodcastEpisode & Record<string, unknown>>(COLLECTIONS.podcasts),
      idToken
        ? listCollection<BookingInquiry & Record<string, unknown>>(
            COLLECTIONS.inquiries,
            idToken
          ).catch(() => [])
        : Promise.resolve([]),
    ]);

    const hasLiveDocs =
      Boolean(stateDoc?.seeded) ||
      reactions.length > 0 ||
      articles.length > 0 ||
      picks.length > 0 ||
      allAccess.length > 0 ||
      podcasts.length > 0;

    if (!hasLiveDocs) {
      return {
        ...INITIAL_STORE,
        inquiries: idToken ? INITIAL_STORE.inquiries : [],
      };
    }

    return {
      customFolders,
      reactions: sortByDateDesc(reactions, (r) => r.publishedAt),
      articles: sortByDateDesc(articles, (a) => a.publishedAt),
      picks: normalizePicks(sortByDateDesc(picks, (p) => p.createdAt)),
      allAccess: sortByDateDesc(allAccess, (a) => a.createdAt),
      podcasts: [...podcasts].sort((a, b) => b.episodeNumber - a.episodeNumber),
      inquiries: sortByDateDesc(inquiries, (i) => i.createdAt),
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.warn("Firestore readStore fallback to INITIAL_STORE:", msg.slice(0, 140));
    return {
      ...INITIAL_STORE,
      inquiries: idToken ? INITIAL_STORE.inquiries : [],
    };
  }
}

function requireToken(idToken?: string): string {
  if (!idToken) {
    throw new Error("Admin Firebase authentication required.");
  }
  return idToken;
}

export async function seedInitialStoreToFirestore(idToken: string): Promise<void> {
  const token = requireToken(idToken);
  const writes: Promise<void>[] = [];

  for (const folder of INITIAL_STORE.customFolders) {
    writes.push(
      setDocument(
        COLLECTIONS.folders,
        folder.slug,
        folder as unknown as Record<string, unknown>,
        token
      )
    );
  }
  for (const rx of INITIAL_STORE.reactions) {
    writes.push(
      setDocument(
        COLLECTIONS.reactions,
        rx.id,
        rx as unknown as Record<string, unknown>,
        token
      )
    );
  }
  for (const art of INITIAL_STORE.articles) {
    writes.push(
      setDocument(
        COLLECTIONS.articles,
        art.id,
        art as unknown as Record<string, unknown>,
        token
      )
    );
  }
  for (const pk of INITIAL_STORE.picks) {
    writes.push(
      setDocument(
        COLLECTIONS.picks,
        pk.id,
        pk as unknown as Record<string, unknown>,
        token
      )
    );
  }
  for (const aa of INITIAL_STORE.allAccess) {
    writes.push(
      setDocument(
        COLLECTIONS.allAccess,
        aa.id,
        aa as unknown as Record<string, unknown>,
        token
      )
    );
  }
  for (const pod of INITIAL_STORE.podcasts) {
    writes.push(
      setDocument(
        COLLECTIONS.podcasts,
        pod.id,
        pod as unknown as Record<string, unknown>,
        token
      )
    );
  }
  for (const inq of INITIAL_STORE.inquiries) {
    writes.push(
      setDocument(
        COLLECTIONS.inquiries,
        inq.id,
        inq as unknown as Record<string, unknown>,
        token
      )
    );
  }

  await Promise.all(writes);
  await setDocument(
    COLLECTIONS.meta,
    "state",
    { seeded: true, seededAt: new Date().toISOString() },
    token
  );
}

async function ensureSeededBeforeMutation(idToken: string): Promise<void> {
  const seeded = await isFirestoreSeeded();
  if (!seeded) {
    await seedInitialStoreToFirestore(idToken);
  }
}

export async function createCustomFolder(
  input: {
    name: string;
    category: FolderCategory;
    accentHex?: string;
  },
  idToken: string
): Promise<SmartFolder> {
  const token = requireToken(idToken);
  await ensureSeededBeforeMutation(token);

  const store = await readStore(token);
  const cleanName = input.name.trim();
  if (!cleanName) {
    throw new Error("Folder name is required.");
  }
  const slug = slugify(cleanName);
  if (!slug) {
    throw new Error("Please use alphanumeric characters for the folder name.");
  }
  const existing = mergeAllFolders(store.customFolders).find((f) => f.slug === slug);
  if (existing) {
    return existing;
  }

  const words = cleanName.split(/\s+/).filter(Boolean);
  const shortCode =
    words.length >= 2
      ? words
          .slice(0, 3)
          .map((w) => w[0])
          .join("")
          .toUpperCase()
      : cleanName.slice(0, 3).toUpperCase();

  const folder: SmartFolder = {
    slug,
    name: cleanName,
    shortCode,
    category: input.category,
    accentHex: input.accentHex || "#7C3AED",
    isCustom: true,
  };

  await setDocument(
    COLLECTIONS.folders,
    folder.slug,
    folder as unknown as Record<string, unknown>,
    token
  );
  return folder;
}

export interface PublishVideoToArticleInput {
  youtubeUrl?: string;
  tiktokUrl?: string;
  xInput?: string;
  facebookUrl?: string;
  primaryPlatform?: VideoPlatform;
  thumbnailUrl?: string;
  title: string;
  summary: string;
  matchLabel?: string;
  durationLabel?: string;
  folderSlugs: string[];
  headline: string;
  bodyText: string;
  rawTranscript?: string;
  authorName?: string;
  isFeatured?: boolean;
  heroSlot?: 1 | 2 | 3 | null;
}

export async function publishVideoToArticle(
  input: PublishVideoToArticleInput,
  idToken: string
): Promise<{
  reaction: ReactionItem;
  article: ArticleItem;
}> {
  const token = requireToken(idToken);
  const videoSources = resolveVideoSources({
    youtubeUrl: input.youtubeUrl,
    tiktokUrl: input.tiktokUrl,
    xInput: input.xInput,
    facebookUrl: input.facebookUrl,
    primaryPlatform: input.primaryPlatform,
  });

  if (!videoSources) {
    throw new Error(
      "Provide at least one valid video link or embed code (TikTok, X, YouTube, or Facebook)."
    );
  }
  if (!input.title.trim() || !input.headline.trim() || !input.bodyText.trim()) {
    throw new Error("Title, article headline, and polished article body are required.");
  }
  if (!input.folderSlugs.length) {
    throw new Error("Select at least one Club, Country, or Competition folder.");
  }

  await ensureSeededBeforeMutation(token);
  const store = await readStore(token);
  const now = new Date().toISOString();
  const baseSlug = slugify(input.headline || input.title) || `kombo-${Date.now()}`;
  const uniqueSuffix = store.reactions.some((r) => r.slug === baseSlug)
    ? `-${Date.now().toString().slice(-5)}`
    : "";
  const finalSlug = `${baseSlug}${uniqueSuffix}`;

  const reactionId = `rx-${Date.now()}`;
  const articleId = `art-${Date.now()}`;

  const bodyParagraphs = splitArticleBlocks(input.bodyText);

  const plainArticleText = stripMarkdownForPlainText(bodyParagraphs.join(" "));
  const wordCount = plainArticleText.split(/\s+/).filter(Boolean).length;
  const readMinutes = Math.max(2, Math.round(wordCount / 180));
  const autoExcerpt = plainArticleText.slice(0, 180);

  const resolvedThumbnail =
    input.thumbnailUrl?.trim() ||
    (videoSources.youtubeId
      ? `https://i.ytimg.com/vi/${videoSources.youtubeId}/hqdefault.jpg`
      : "/images/camp-nou.jpg");

  const targetSlot =
    input.heroSlot === 1 || input.heroSlot === 2 || input.heroSlot === 3
      ? input.heroSlot
      : input.isFeatured
      ? 1
      : null;

  const writes: Promise<void>[] = [];

  if (targetSlot !== null) {
    for (const existing of store.reactions) {
      if (existing.heroSlot === targetSlot) {
        writes.push(
          setDocument(
            COLLECTIONS.reactions,
            existing.id,
            { ...existing, heroSlot: null, isFeatured: false } as unknown as Record<
              string,
              unknown
            >,
            token
          )
        );
      }
    }
  }

  const reaction: ReactionItem = {
    id: reactionId,
    slug: finalSlug,
    title: input.title.trim(),
    summary: input.summary.trim() || autoExcerpt || input.title.trim(),
    youtubeUrl: videoSources.youtubeUrl || "",
    youtubeId: videoSources.youtubeId || "",
    videoSources,
    thumbnailUrl: resolvedThumbnail,
    durationLabel: input.durationLabel?.trim() || "04:30",
    matchLabel: input.matchLabel?.trim() || "Matchday Reaction",
    folderSlugs: input.folderSlugs,
    articleSlug: finalSlug,
    isFeatured: targetSlot !== null,
    heroSlot: targetSlot,
    publishedAt: now,
  };

  const article: ArticleItem = {
    id: articleId,
    slug: finalSlug,
    reactionId,
    headline: input.headline.trim(),
    excerpt: input.summary.trim() || autoExcerpt || input.headline.trim(),
    bodyParagraphs,
    rawTranscript: input.rawTranscript?.trim() || undefined,
    youtubeUrl: videoSources.youtubeUrl || "",
    youtubeId: videoSources.youtubeId || "",
    videoSources,
    thumbnailUrl: resolvedThumbnail,
    folderSlugs: input.folderSlugs,
    authorName: input.authorName?.trim() || "Kombo Editorial Desk",
    readMinutes,
    publishedAt: now,
  };

  writes.push(
    setDocument(
      COLLECTIONS.reactions,
      reaction.id,
      reaction as unknown as Record<string, unknown>,
      token
    )
  );
  writes.push(
    setDocument(
      COLLECTIONS.articles,
      article.id,
      article as unknown as Record<string, unknown>,
      token
    )
  );

  await Promise.all(writes);
  return { reaction, article };
}

export async function updateReactionAndArticle(
  reactionId: string,
  input: PublishVideoToArticleInput,
  idToken: string
): Promise<{
  reaction: ReactionItem;
  article: ArticleItem;
}> {
  const token = requireToken(idToken);
  const videoSources = resolveVideoSources({
    youtubeUrl: input.youtubeUrl,
    tiktokUrl: input.tiktokUrl,
    xInput: input.xInput,
    facebookUrl: input.facebookUrl,
    primaryPlatform: input.primaryPlatform,
  });

  if (!videoSources) {
    throw new Error(
      "Provide at least one valid video link or embed code (TikTok, X, YouTube, or Facebook)."
    );
  }
  if (!input.title.trim() || !input.headline.trim() || !input.bodyText.trim()) {
    throw new Error("Title, article headline, and article body are required.");
  }
  if (!input.folderSlugs.length) {
    throw new Error("Select at least one Club, Country, or Competition folder.");
  }

  await ensureSeededBeforeMutation(token);
  const store = await readStore(token);

  const existingReaction = store.reactions.find((r) => r.id === reactionId);
  if (!existingReaction) {
    throw new Error("Could not find reaction to update.");
  }
  const existingArticle = store.articles.find((a) => a.reactionId === reactionId);

  const bodyParagraphs = splitArticleBlocks(input.bodyText);
  const plainArticleText = stripMarkdownForPlainText(bodyParagraphs.join(" "));
  const wordCount = plainArticleText.split(/\s+/).filter(Boolean).length;
  const readMinutes = Math.max(2, Math.round(wordCount / 180));
  const autoExcerpt = plainArticleText.slice(0, 180);

  const resolvedThumbnail =
    input.thumbnailUrl?.trim() ||
    (videoSources.youtubeId
      ? `https://i.ytimg.com/vi/${videoSources.youtubeId}/hqdefault.jpg`
      : existingReaction.thumbnailUrl || "/images/camp-nou.jpg");

  const targetSlot =
    input.heroSlot === 1 || input.heroSlot === 2 || input.heroSlot === 3
      ? input.heroSlot
      : null;

  const writes: Promise<void>[] = [];
  if (targetSlot !== null) {
    for (const existing of store.reactions) {
      if (existing.id !== reactionId && existing.heroSlot === targetSlot) {
        writes.push(
          setDocument(
            COLLECTIONS.reactions,
            existing.id,
            { ...existing, heroSlot: null, isFeatured: false } as unknown as Record<
              string,
              unknown
            >,
            token
          )
        );
      }
    }
  }

  const updatedReaction: ReactionItem = {
    ...existingReaction,
    title: input.title.trim(),
    summary: input.summary.trim() || autoExcerpt || input.title.trim(),
    youtubeUrl: videoSources.youtubeUrl || existingReaction.youtubeUrl || "",
    youtubeId: videoSources.youtubeId || existingReaction.youtubeId || "",
    videoSources,
    thumbnailUrl: resolvedThumbnail,
    folderSlugs: input.folderSlugs,
    durationLabel: input.durationLabel?.trim() || existingReaction.durationLabel || "04:00",
    matchLabel: input.matchLabel?.trim() || existingReaction.matchLabel || "Matchday Reaction",
    isFeatured: targetSlot !== null,
    heroSlot: targetSlot,
  };

  const articleSlug = existingArticle?.slug || existingReaction.articleSlug;
  const updatedArticle: ArticleItem = existingArticle
    ? {
        ...existingArticle,
        headline: input.headline.trim(),
        excerpt: input.summary.trim() || autoExcerpt || input.headline.trim(),
        bodyParagraphs,
        folderSlugs: input.folderSlugs,
        youtubeUrl: videoSources.youtubeUrl || existingArticle.youtubeUrl || "",
        youtubeId: videoSources.youtubeId || existingArticle.youtubeId || "",
        videoSources,
        thumbnailUrl: resolvedThumbnail,
        readMinutes,
        authorName: input.authorName?.trim() || existingArticle.authorName,
      }
    : {
        id: `art-${Date.now()}`,
        slug: articleSlug,
        headline: input.headline.trim(),
        excerpt: input.summary.trim() || autoExcerpt || input.headline.trim(),
        bodyParagraphs,
        folderSlugs: input.folderSlugs,
        youtubeUrl: videoSources.youtubeUrl || "",
        youtubeId: videoSources.youtubeId || "",
        videoSources,
        thumbnailUrl: resolvedThumbnail,
        reactionId: updatedReaction.id,
        publishedAt: updatedReaction.publishedAt,
        readMinutes,
        authorName: input.authorName?.trim() || "Kombo Editorial Desk",
      };

  writes.push(
    setDocument(
      COLLECTIONS.reactions,
      updatedReaction.id,
      updatedReaction as unknown as Record<string, unknown>,
      token
    )
  );
  writes.push(
    setDocument(
      COLLECTIONS.articles,
      updatedArticle.id,
      updatedArticle as unknown as Record<string, unknown>,
      token
    )
  );

  await Promise.all(writes);
  return { reaction: updatedReaction, article: updatedArticle };
}

export async function deleteReactionAndArticle(
  reactionId: string,
  idToken: string
): Promise<void> {
  const token = requireToken(idToken);
  await ensureSeededBeforeMutation(token);
  const store = await readStore(token);

  const pairedArticles = store.articles.filter((a) => a.reactionId === reactionId);
  await Promise.all([
    deleteDocument(COLLECTIONS.reactions, reactionId, token),
    ...pairedArticles.map((a) => deleteDocument(COLLECTIONS.articles, a.id, token)),
  ]);
}

export async function setHeroSlot(
  reactionId: string,
  slot: 1 | 2 | 3 | null,
  idToken: string
): Promise<void> {
  const token = requireToken(idToken);
  await ensureSeededBeforeMutation(token);
  const store = await readStore(token);

  const writes: Promise<void>[] = [];
  for (const r of store.reactions) {
    if (r.id === reactionId) {
      writes.push(
        setDocument(
          COLLECTIONS.reactions,
          r.id,
          { ...r, heroSlot: slot, isFeatured: slot !== null } as unknown as Record<
            string,
            unknown
          >,
          token
        )
      );
    } else if (slot !== null && r.heroSlot === slot) {
      writes.push(
        setDocument(
          COLLECTIONS.reactions,
          r.id,
          { ...r, heroSlot: null, isFeatured: false } as unknown as Record<
            string,
            unknown
          >,
          token
        )
      );
    }
  }
  await Promise.all(writes);
}

export async function deleteAllAccessItem(id: string, idToken: string): Promise<void> {
  const token = requireToken(idToken);
  await ensureSeededBeforeMutation(token);
  await deleteDocument(COLLECTIONS.allAccess, id, token);
}

export async function deletePodcastEpisode(id: string, idToken: string): Promise<void> {
  const token = requireToken(idToken);
  await ensureSeededBeforeMutation(token);
  await deleteDocument(COLLECTIONS.podcasts, id, token);
}

export async function createPick(
  input: Omit<MatchPick, "id" | "createdAt" | "expiresAt"> & { durationHours?: number },
  idToken: string
): Promise<MatchPick> {
  const token = requireToken(idToken);
  await ensureSeededBeforeMutation(token);

  const hours = typeof input.durationHours === "number" ? Math.max(0, input.durationHours) : 24;
  const expiresAt =
    hours > 0 ? new Date(Date.now() + hours * 3600 * 1000).toISOString() : null;

  const pick: MatchPick = {
    ...input,
    id: `pk-${Date.now()}`,
    durationHours: hours,
    expiresAt,
    isLongshot: Boolean(input.isLongshot || hours > 24 || hours === 0),
    createdAt: new Date().toISOString(),
  };

  await setDocument(
    COLLECTIONS.picks,
    pick.id,
    pick as unknown as Record<string, unknown>,
    token
  );
  return pick;
}

export async function updatePickStatus(
  id: string,
  status: PickStatus,
  idToken: string
): Promise<void> {
  const token = requireToken(idToken);
  await ensureSeededBeforeMutation(token);
  const existing = await getDocument<MatchPick & Record<string, unknown>>(
    COLLECTIONS.picks,
    id,
    token
  );
  if (!existing) return;
  await setDocument(
    COLLECTIONS.picks,
    id,
    { ...existing, status } as unknown as Record<string, unknown>,
    token
  );
}

export async function renewPick(
  id: string,
  durationHours: number,
  idToken: string
): Promise<void> {
  const token = requireToken(idToken);
  await ensureSeededBeforeMutation(token);
  const existing = await getDocument<MatchPick & Record<string, unknown>>(
    COLLECTIONS.picks,
    id,
    token
  );
  if (!existing) return;

  const hours = Math.max(0, durationHours);
  const expiresAt =
    hours > 0 ? new Date(Date.now() + hours * 3600 * 1000).toISOString() : null;

  await setDocument(
    COLLECTIONS.picks,
    id,
    {
      ...existing,
      durationHours: hours,
      expiresAt,
      isLongshot: hours > 24 || hours === 0,
    } as unknown as Record<string, unknown>,
    token
  );
}

export async function deletePick(id: string, idToken: string): Promise<void> {
  const token = requireToken(idToken);
  await ensureSeededBeforeMutation(token);
  await deleteDocument(COLLECTIONS.picks, id, token);
}

export async function createAllAccessItem(
  input: Omit<AllAccessItem, "id" | "createdAt" | "youtubeId">,
  idToken: string
): Promise<AllAccessItem> {
  const token = requireToken(idToken);
  await ensureSeededBeforeMutation(token);

  const parsed = input.youtubeUrl ? parseYouTubeUrl(input.youtubeUrl) : null;
  const item: AllAccessItem = {
    ...input,
    id: `aa-${Date.now()}`,
    youtubeId: parsed?.videoId,
    youtubeUrl: parsed?.watchUrl || input.youtubeUrl || undefined,
    imageUrl:
      input.imageUrl.trim() ||
      parsed?.thumbnailUrl ||
      "https://images.unsplash.com/photo-1522778119026-d647f0596c20?auto=format&fit=crop&w=1200&q=80",
    createdAt: new Date().toISOString(),
  };

  await setDocument(
    COLLECTIONS.allAccess,
    item.id,
    item as unknown as Record<string, unknown>,
    token
  );
  return item;
}

export async function createPodcastEpisode(
  input: Omit<PodcastEpisode, "id" | "publishedAt" | "youtubeId" | "thumbnailUrl">,
  idToken: string
): Promise<PodcastEpisode> {
  const token = requireToken(idToken);
  const parsed = parseYouTubeUrl(input.youtubeUrl);
  if (!parsed) {
    throw new Error("Please enter a valid YouTube URL for the podcast episode.");
  }

  await ensureSeededBeforeMutation(token);

  const episode: PodcastEpisode = {
    ...input,
    id: `pod-${Date.now()}`,
    youtubeId: parsed.videoId,
    youtubeUrl: parsed.watchUrl,
    thumbnailUrl: parsed.thumbnailUrl,
    publishedAt: new Date().toISOString(),
  };

  await setDocument(
    COLLECTIONS.podcasts,
    episode.id,
    episode as unknown as Record<string, unknown>,
    token
  );
  return episode;
}

export async function createBookingInquiry(
  input: Omit<BookingInquiry, "id" | "createdAt">
): Promise<BookingInquiry> {
  const inquiry: BookingInquiry = {
    ...input,
    id: `inq-${Date.now()}`,
    createdAt: new Date().toISOString(),
  };

  // Public visitors can create inquiries without signing in (enforced in firestore.rules)
  await setDocument(
    COLLECTIONS.inquiries,
    inquiry.id,
    inquiry as unknown as Record<string, unknown>
  );
  return inquiry;
}

export async function deleteBookingInquiry(id: string, idToken: string): Promise<void> {
  const token = requireToken(idToken);
  await deleteDocument(COLLECTIONS.inquiries, id, token);
}
