"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  User,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import {
  Camera,
  CheckCircle2,
  Clock,
  Database,
  ExternalLink,
  Eye,
  Headphones,
  Inbox,
  Layers,
  Lock,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  Tv,
} from "lucide-react";
import { FOLDER_CATEGORY_LABELS, mergeAllFolders } from "@/lib/folders";
import { firebaseAuth, googleProvider } from "@/lib/firebase";
import { splitArticleBlocks, stripMarkdownForPlainText } from "@/lib/markdown";
import {
  AllAccessCategory,
  FolderCategory,
  KomboStore,
  PickStatus,
  PodcastTopic,
  ReactionItem,
  VideoPlatform,
} from "@/lib/types";
import {
  parseFacebookUrl,
  parseTikTokUrl,
  parseXEmbedOrUrl,
  parseYouTubeUrl,
  PLATFORM_LABELS,
} from "@/lib/video";
import { ArticleAudioPlayer } from "./ArticleAudioPlayer";
import { FolderCrest } from "./FolderCrest";
import { StudioSkeleton } from "./PageSkeletons";
import { RichArticleBody } from "./RichArticleBody";

interface AdminStudioClientProps {
  initialStore: KomboStore;
  initialFirestoreSeeded?: boolean;
  nowIso: string;
}

type AdminTab = "pipeline" | "picks" | "media" | "manage";

export function AdminStudioClient({
  initialStore,
  initialFirestoreSeeded = false,
  nowIso,
}: AdminStudioClientProps) {
  const [store, setStore] = useState<KomboStore>(initialStore);
  const [firestoreSeeded, setFirestoreSeeded] = useState<boolean>(initialFirestoreSeeded);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [seeding, setSeeding] = useState(false);

  const [tab, setTab] = useState<AdminTab>("pipeline");
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string; link?: string } | null>(
    null
  );
  const nowMs = new Date(nowIso).getTime();

  // --- 1-Click Multi-Platform Video-to-Article State ---
  const [tiktokUrl, setTiktokUrl] = useState("");
  const [xInput, setXInput] = useState("");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [facebookUrl, setFacebookUrl] = useState("");
  const [primaryPlatform, setPrimaryPlatform] = useState<VideoPlatform>("tiktok");
  const [customThumbUrl, setCustomThumbUrl] = useState("");
  const [videoTitle, setVideoTitle] = useState("");
  const [matchLabel, setMatchLabel] = useState("Champions League • Full-Time");
  const [durationLabel, setDurationLabel] = useState("05:10");
  const [summary, setSummary] = useState("");
  const [headline, setHeadline] = useState("");
  const [articleBody, setArticleBody] = useState("");
  const [articlePreviewMode, setArticlePreviewMode] = useState(false);
  const articleTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [selectedFolders, setSelectedFolders] = useState<string[]>([
    "fc-barcelona",
    "champions-league",
  ]);
  const [folderFilter, setFolderFilter] = useState("");
  const [folderTab, setFolderTab] = useState<"all" | FolderCategory>("all");
  const [newFolderName, setNewFolderName] = useState("");
  const [newFolderCategory, setNewFolderCategory] = useState<FolderCategory>("topics");
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [heroSlot, setHeroSlot] = useState<"" | "1" | "2" | "3">("1");
  const [editingReactionId, setEditingReactionId] = useState<string | null>(null);
  const [publishingPipeline, setPublishingPipeline] = useState(false);

  // --- Picks & Community State ---
  const [postType, setPostType] = useState<"pick" | "community">("pick");
  const [fixture, setFixture] = useState("");
  const [competition, setCompetition] = useState("La Liga");
  const [marketPick, setMarketPick] = useState("");
  const [odds, setOdds] = useState("1.85");
  const [confidence, setConfidence] = useState(85);
  const [kickoffText, setKickoffText] = useState("Tonight • 20:45 CET");
  const [pickAnalysis, setPickAnalysis] = useState("");
  const [pickStatus, setPickStatus] = useState<PickStatus>("PENDING");
  const [linkUrl, setLinkUrl] = useState("");
  const [linkLabel, setLinkLabel] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [durationPreset, setDurationPreset] = useState<string>("24");
  const [customHours, setCustomHours] = useState<number>(36);

  // --- All Access State ---
  const [aaTitle, setAaTitle] = useState("");
  const [aaCaption, setAaCaption] = useState("");
  const [aaCategory, setAaCategory] = useState<AllAccessCategory>("stadiums");
  const [aaLocation, setAaLocation] = useState("");
  const [aaEventDate, setAaEventDate] = useState("Dec 2026");
  const [aaMediaType, setAaMediaType] = useState<"photo" | "video">("photo");
  const [aaImageUrl, setAaImageUrl] = useState("");
  const [aaYoutubeUrl, setAaYoutubeUrl] = useState("");

  // --- Podcast State ---
  const [podNumber, setPodNumber] = useState(
    (initialStore.podcasts[0]?.episodeNumber || 42) + 1
  );
  const [podTitle, setPodTitle] = useState("");
  const [podDesc, setPodDesc] = useState("");
  const [podTopic, setPodTopic] = useState<PodcastTopic>("football-drama");
  const [podGuest, setPodGuest] = useState("Hosted by Kombo");
  const [podDuration, setPodDuration] = useState("45:00");
  const [podYoutube, setPodYoutube] = useState("");
  const [podHighlights, setPodHighlights] = useState("");

  const parsedTikTok = useMemo(() => parseTikTokUrl(tiktokUrl), [tiktokUrl]);
  const parsedX = useMemo(() => parseXEmbedOrUrl(xInput), [xInput]);
  const parsedYouTube = useMemo(() => parseYouTubeUrl(youtubeUrl), [youtubeUrl]);
  const parsedFacebook = useMemo(() => parseFacebookUrl(facebookUrl), [facebookUrl]);

  const availablePlatforms = useMemo(() => {
    const list: VideoPlatform[] = [];
    if (parsedTikTok) list.push("tiktok");
    if (parsedX) list.push("x");
    if (parsedYouTube) list.push("youtube");
    if (parsedFacebook) list.push("facebook");
    return list;
  }, [parsedTikTok, parsedX, parsedYouTube, parsedFacebook]);

  const allAvailableFolders = useMemo(
    () => mergeAllFolders(store.customFolders),
    [store.customFolders]
  );

  const visibleAdminFolders = useMemo(() => {
    const q = folderFilter.trim().toLowerCase();
    return allAvailableFolders.filter((f) => {
      if (folderTab !== "all" && f.category !== folderTab) return false;
      if (q) {
        return (
          f.name.toLowerCase().includes(q) ||
          f.shortCode.toLowerCase().includes(q) ||
          f.slug.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [allAvailableFolders, folderTab, folderFilter]);

  const articleMetrics = useMemo(() => {
    const words = stripMarkdownForPlainText(articleBody)
      .split(/\s+/)
      .filter(Boolean).length;
    const readMin = Math.max(1, Math.round(words / 180));
    return { words, readMin };
  }, [articleBody]);

  function applyArticleFormat(mode: "h2" | "h3" | "bold" | "italic" | "quote" | "list") {
    const el = articleTextareaRef.current;
    const start = el ? el.selectionStart : articleBody.length;
    const end = el ? el.selectionEnd : articleBody.length;
    const selected = articleBody.slice(start, end);
    let inserted = "";
    let cursorOffset = 0;

    if (mode === "bold") {
      const inner = selected || "bold text";
      inserted = `**${inner}**`;
      cursorOffset = start + (selected ? inserted.length : 2);
    } else if (mode === "italic") {
      const inner = selected || "italic emphasis";
      inserted = `*${inner}*`;
      cursorOffset = start + (selected ? inserted.length : 1);
    } else {
      const prefix =
        mode === "h2"
          ? "## "
          : mode === "h3"
          ? "### "
          : mode === "quote"
          ? "> "
          : "- ";
      const linePrefix = start > 0 && articleBody[start - 1] !== "\n" ? `\n\n${prefix}` : prefix;
      const inner =
        selected ||
        (mode === "h2"
          ? "Section Heading"
          : mode === "h3"
          ? "Subheading"
          : mode === "quote"
          ? "Highlighted quote..."
          : "Key point");
      inserted = `${linePrefix}${inner}`;
      cursorOffset = start + inserted.length;
    }

    const nextText = articleBody.slice(0, start) + inserted + articleBody.slice(end);
    setArticlePreviewMode(false);
    setArticleBody(nextText);
    requestAnimationFrame(() => {
      if (articleTextareaRef.current) {
        articleTextareaRef.current.focus();
        articleTextareaRef.current.setSelectionRange(cursorOffset, cursorOffset);
      }
    });
  }

  const refreshStore = useCallback(async (userOverride?: User | null) => {
    const activeUser = userOverride ?? firebaseAuth.currentUser;
    const headers: Record<string, string> = {};
    if (activeUser) {
      const token = await activeUser.getIdToken();
      headers.Authorization = `Bearer ${token}`;
    }
    const res = await fetch("/api/store", { headers, cache: "no-store" });
    if (res.ok) {
      const fresh = (await res.json()) as KomboStore & { firestoreSeeded?: boolean };
      setStore(fresh);
      if (typeof fresh.firestoreSeeded === "boolean") {
        setFirestoreSeeded(fresh.firestoreSeeded);
      }
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(firebaseAuth, (user) => {
      setAuthUser(user);
      setAuthReady(true);
      if (user) {
        void refreshStore(user);
      }
    });
    return () => unsub();
  }, [refreshStore]);

  async function authFetch(url: string, init: RequestInit = {}) {
    const currentUser = authUser || firebaseAuth.currentUser;
    if (!currentUser) {
      throw new Error("Please sign in with your Firebase Admin account first.");
    }
    const token = await currentUser.getIdToken();
    const headers = new Headers(init.headers);
    headers.set("Authorization", `Bearer ${token}`);
    if (init.body && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
    return fetch(url, { ...init, headers });
  }

  async function handleEmailSignIn(e: React.FormEvent) {
    e.preventDefault();
    setLoginError("");
    setLoginLoading(true);
    try {
      await signInWithEmailAndPassword(firebaseAuth, loginEmail.trim(), loginPassword);
      setLoginPassword("");
    } catch (err) {
      setLoginError(
        err instanceof Error ? err.message : "Could not sign in with Firebase Auth."
      );
    } finally {
      setLoginLoading(false);
    }
  }

  async function handleGoogleSignIn() {
    setLoginError("");
    setLoginLoading(true);
    try {
      await signInWithPopup(firebaseAuth, googleProvider);
    } catch (err) {
      setLoginError(
        err instanceof Error ? err.message : "Google sign-in failed or was cancelled."
      );
    } finally {
      setLoginLoading(false);
    }
  }

  async function handleSignOut() {
    await signOut(firebaseAuth);
    setToast(null);
  }

  async function handleSeedFirestore() {
    setSeeding(true);
    setToast(null);
    try {
      const res = await authFetch("/api/seed", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not seed Firestore");
      setStore(data);
      setFirestoreSeeded(true);
      setToast({
        type: "ok",
        text: "Starter content synced to Cloud Firestore (theultimatekombo)!",
      });
    } catch (err) {
      setToast({
        type: "err",
        text: err instanceof Error ? err.message : "Firestore sync failed",
      });
    } finally {
      setSeeding(false);
    }
  }

  function toggleFolder(slug: string) {
    setSelectedFolders((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
  }

  async function handleCreateCustomFolder() {
    if (!newFolderName.trim()) return;
    setCreatingFolder(true);
    setToast(null);
    try {
      const res = await authFetch("/api/folders", {
        method: "POST",
        body: JSON.stringify({
          name: newFolderName,
          category: newFolderCategory,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create folder");
      await refreshStore();
      setSelectedFolders((prev) =>
        prev.includes(data.slug) ? prev : [...prev, data.slug]
      );
      setNewFolderName("");
      setToast({
        type: "ok",
        text: `Folder "${data.name}" added to Firestore and selected!`,
      });
    } catch (err) {
      setToast({
        type: "err",
        text: err instanceof Error ? err.message : "Could not create folder",
      });
    } finally {
      setCreatingFolder(false);
    }
  }

  function handleStartEditReaction(rx: ReactionItem) {
    const pairedArticle = store.articles.find((a) => a.reactionId === rx.id);
    const sources = rx.videoSources;

    setEditingReactionId(rx.id);
    setTiktokUrl(sources?.tiktokUrl || "");
    setXInput(sources?.xEmbedHtml || sources?.xUrl || "");
    setYoutubeUrl(
      sources?.youtubeUrl ||
        (rx.youtubeId ? `https://www.youtube.com/watch?v=${rx.youtubeId}` : "")
    );
    setFacebookUrl(sources?.facebookUrl || "");
    setPrimaryPlatform(sources?.primaryPlatform || "tiktok");
    setCustomThumbUrl(rx.thumbnailUrl || "");
    setVideoTitle(rx.title || "");
    setMatchLabel(rx.matchLabel || "Champions League • Full-Time");
    setDurationLabel(rx.durationLabel || "04:00");
    setSelectedFolders(rx.folderSlugs.length > 0 ? rx.folderSlugs : ["fc-barcelona"]);
    setHeroSlot(rx.heroSlot ? (String(rx.heroSlot) as "1" | "2" | "3") : "");
    setHeadline(pairedArticle?.headline || rx.title || "");
    setSummary(pairedArticle?.excerpt || rx.summary || "");
    setArticleBody(
      pairedArticle ? pairedArticle.bodyParagraphs.join("\n\n") : rx.summary || ""
    );
    setArticlePreviewMode(false);
    setToast(null);
    setTab("pipeline");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleCancelEditReaction() {
    setEditingReactionId(null);
    setTiktokUrl("");
    setXInput("");
    setYoutubeUrl("");
    setFacebookUrl("");
    setCustomThumbUrl("");
    setVideoTitle("");
    setSummary("");
    setHeadline("");
    setArticleBody("");
    setArticlePreviewMode(false);
    setToast(null);
  }

  async function handlePublishPipeline(e: React.FormEvent) {
    e.preventDefault();
    setToast(null);
    if (availablePlatforms.length === 0) {
      setToast({
        type: "err",
        text: "Paste at least one valid video link or embed code (TikTok, X, YouTube, or Facebook).",
      });
      return;
    }
    if (selectedFolders.length === 0) {
      setToast({
        type: "err",
        text: "Select at least one Club, Country, or Competition folder.",
      });
      return;
    }

    setPublishingPipeline(true);
    try {
      const slotNum = heroSlot ? (Number(heroSlot) as 1 | 2 | 3) : null;
      const effectivePrimary = availablePlatforms.includes(primaryPlatform)
        ? primaryPlatform
        : availablePlatforms[0];
      const isEditing = Boolean(editingReactionId);

      const res = await authFetch("/api/publish", {
        method: isEditing ? "PATCH" : "POST",
        body: JSON.stringify({
          id: isEditing ? editingReactionId : undefined,
          youtubeUrl: youtubeUrl.trim() || undefined,
          tiktokUrl: tiktokUrl.trim() || undefined,
          xInput: xInput.trim() || undefined,
          facebookUrl: facebookUrl.trim() || undefined,
          primaryPlatform: effectivePrimary,
          thumbnailUrl: customThumbUrl.trim() || undefined,
          title: videoTitle,
          summary,
          matchLabel,
          durationLabel,
          folderSlugs: selectedFolders,
          headline,
          bodyText: articleBody,
          isFeatured: slotNum !== null,
          heroSlot: slotNum,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to publish");
      }
      await refreshStore();
      setToast({
        type: "ok",
        text: isEditing
          ? "Saved changes to Reaction & Article in Firestore!"
          : slotNum
          ? `Published to Firestore, Hero Slide ${slotNum}, Matchday Reactions & Articles!`
          : "Published simultaneously to Firestore, Matchday Reactions & Articles!",
        link: `/articles/${data.article.slug}`,
      });
      setEditingReactionId(null);
      setTiktokUrl("");
      setXInput("");
      setYoutubeUrl("");
      setFacebookUrl("");
      setCustomThumbUrl("");
      setVideoTitle("");
      setSummary("");
      setHeadline("");
      setArticleBody("");
      setArticlePreviewMode(false);
    } catch (err) {
      setToast({
        type: "err",
        text: err instanceof Error ? err.message : "Failed to save article",
      });
    } finally {
      setPublishingPipeline(false);
    }
  }

  async function handleCreatePick(e: React.FormEvent) {
    e.preventDefault();
    setToast(null);
    const durationHours =
      durationPreset === "custom" ? customHours : Number(durationPreset);

    try {
      const res = await authFetch("/api/picks", {
        method: "POST",
        body: JSON.stringify({
          postType,
          fixture,
          competition,
          marketPick: postType === "community" && !marketPick ? "Community Drop" : marketPick,
          odds: postType === "community" && !odds ? "-" : odds,
          confidence,
          kickoffText,
          analysis: pickAnalysis,
          status: postType === "community" ? "UPDATE" : pickStatus,
          linkUrl: linkUrl || undefined,
          linkLabel: linkLabel || undefined,
          imageUrl: imageUrl || undefined,
          durationHours,
          isLongshot: durationHours > 24 || durationHours === 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create post");
      await refreshStore();
      setFixture("");
      setMarketPick("");
      setPickAnalysis("");
      setLinkUrl("");
      setLinkLabel("");
      setImageUrl("");
      setToast({ type: "ok", text: "Saved to Firestore & live on Picks!", link: "/picks" });
    } catch (err) {
      setToast({
        type: "err",
        text: err instanceof Error ? err.message : "Failed to create post",
      });
    }
  }

  async function handleUpdatePickStatus(id: string, status: PickStatus) {
    try {
      const res = await authFetch("/api/picks", {
        method: "PATCH",
        body: JSON.stringify({ id, status }),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || "Failed to update pick status");
      }
      await refreshStore();
    } catch (err) {
      setToast({
        type: "err",
        text: err instanceof Error ? err.message : "Failed to update status",
      });
    }
  }

  async function handleRenewPick(id: string, hours: number) {
    try {
      const res = await authFetch("/api/picks", {
        method: "PATCH",
        body: JSON.stringify({ id, durationHours: hours }),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || "Failed to renew pick");
      }
      await refreshStore();
      setToast({
        type: "ok",
        text: hours === 0 ? "Post pinned permanently!" : `Post renewed for ${hours} hours!`,
      });
    } catch (err) {
      setToast({
        type: "err",
        text: err instanceof Error ? err.message : "Failed to renew pick",
      });
    }
  }

  async function handleDeletePick(id: string) {
    try {
      const res = await authFetch(`/api/picks?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || "Failed to delete pick");
      }
      await refreshStore();
    } catch (err) {
      setToast({
        type: "err",
        text: err instanceof Error ? err.message : "Failed to delete pick",
      });
    }
  }

  async function handleCreateAllAccess(e: React.FormEvent) {
    e.preventDefault();
    setToast(null);
    try {
      const res = await authFetch("/api/all-access", {
        method: "POST",
        body: JSON.stringify({
          title: aaTitle,
          caption: aaCaption,
          category: aaCategory,
          location: aaLocation,
          eventDate: aaEventDate,
          mediaType: aaMediaType,
          imageUrl: aaImageUrl,
          youtubeUrl: aaYoutubeUrl || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to publish All Access item");
      await refreshStore();
      setAaTitle("");
      setAaCaption("");
      setAaLocation("");
      setAaImageUrl("");
      setAaYoutubeUrl("");
      setToast({
        type: "ok",
        text: "All Access moment published to Firestore!",
        link: "/all-access?tab=access",
      });
    } catch (err) {
      setToast({
        type: "err",
        text: err instanceof Error ? err.message : "Failed to publish All Access item",
      });
    }
  }

  async function handleCreatePodcast(e: React.FormEvent) {
    e.preventDefault();
    setToast(null);
    try {
      const res = await authFetch("/api/podcast", {
        method: "POST",
        body: JSON.stringify({
          episodeNumber: podNumber,
          title: podTitle,
          description: podDesc,
          topic: podTopic,
          guestName: podGuest,
          durationLabel: podDuration,
          youtubeUrl: podYoutube,
          highlights: podHighlights,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to publish podcast episode");
      await refreshStore();
      setPodNumber((n) => n + 1);
      setPodTitle("");
      setPodDesc("");
      setPodYoutube("");
      setPodHighlights("");
      setToast({
        type: "ok",
        text: "Podcast episode published to Firestore!",
        link: "/all-access?tab=podcast",
      });
    } catch (err) {
      setToast({
        type: "err",
        text: err instanceof Error ? err.message : "Failed to publish podcast episode",
      });
    }
  }

  async function handleAssignHeroSlot(reactionId: string, slot: 1 | 2 | 3) {
    if (!reactionId) return;
    try {
      const res = await authFetch("/api/publish", {
        method: "PATCH",
        body: JSON.stringify({ id: reactionId, heroSlot: slot }),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || "Failed to update Hero slide");
      }
      await refreshStore();
      setToast({ type: "ok", text: `Updated Home Hero Slide ${slot}!`, link: "/" });
    } catch (err) {
      setToast({
        type: "err",
        text: err instanceof Error ? err.message : "Failed to update hero slide",
      });
    }
  }

  async function handleDeleteReaction(id: string) {
    try {
      const res = await authFetch(`/api/publish?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || "Failed to remove reaction");
      }
      await refreshStore();
      setToast({ type: "ok", text: "Reaction and paired article removed from Firestore." });
    } catch (err) {
      setToast({
        type: "err",
        text: err instanceof Error ? err.message : "Failed to remove reaction",
      });
    }
  }

  async function handleDeleteAllAccess(id: string) {
    try {
      const res = await authFetch(`/api/all-access?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || "Failed to remove All Access item");
      }
      await refreshStore();
      setToast({ type: "ok", text: "All Access item removed." });
    } catch (err) {
      setToast({
        type: "err",
        text: err instanceof Error ? err.message : "Failed to remove item",
      });
    }
  }

  async function handleDeletePodcast(id: string) {
    try {
      const res = await authFetch(`/api/podcast?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || "Failed to remove podcast episode");
      }
      await refreshStore();
      setToast({ type: "ok", text: "Podcast episode removed." });
    } catch (err) {
      setToast({
        type: "err",
        text: err instanceof Error ? err.message : "Failed to remove episode",
      });
    }
  }

  async function handleDeleteInquiry(id: string) {
    try {
      const res = await authFetch(`/api/inquiries?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || "Failed to remove inquiry");
      }
      await refreshStore();
      setToast({ type: "ok", text: "Inquiry removed from Firestore." });
    } catch (err) {
      setToast({
        type: "err",
        text: err instanceof Error ? err.message : "Failed to remove inquiry",
      });
    }
  }

  if (!authReady) {
    return <StudioSkeleton />;
  }

  if (!authUser) {
    return (
      <div className="mx-auto max-w-md space-y-6">
        <div className="rounded-xl border border-[#d8d8e0] bg-white p-6 sm:p-8">
          <div className="mb-6 space-y-2 border-b border-dashed border-[#e5e5ea] pb-5">
            <img
              src="/kombo-logo-ink.png"
              alt="KOMBO"
              className="h-5 w-auto"
            />
            <div className="flex items-center gap-2 pt-2">
              <Lock className="h-4 w-4 text-[#7c3aed]" />
              <h2 className="font-display text-lg font-bold text-[#0d0d0f]">
                Admin Sign In Required
              </h2>
            </div>
            <p className="text-xs leading-relaxed text-[#6e6e77]">
              Sign in with your Firebase Authentication account to publish reactions, picks, and
              manage Cloud Firestore (`theultimatekombo`).
            </p>
          </div>

          {loginError && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {loginError}
            </div>
          )}

          <form onSubmit={handleEmailSignIn} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#6e6e77]">
                Admin Email
              </label>
              <input
                required
                type="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="admin@theultimatekombo.com"
                className="w-full rounded-lg border border-[#d8d8e0] bg-[#f6f6f8] px-3.5 py-2.5 text-sm text-[#0d0d0f] focus:border-[#7c3aed] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#6e6e77]">
                Password
              </label>
              <input
                required
                type="password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg border border-[#d8d8e0] bg-[#f6f6f8] px-3.5 py-2.5 text-sm text-[#0d0d0f] focus:border-[#7c3aed] focus:bg-white focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loginLoading}
              className="w-full rounded-lg bg-[#7c3aed] px-5 py-3 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[#6d28d9] disabled:opacity-60"
            >
              {loginLoading ? "Signing in..." : "Sign In to Studio"}
            </button>
          </form>

          <div className="my-4 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-wider text-[#6e6e77]">
            <span className="h-px flex-1 bg-[#e5e5ea]" />
            <span>or</span>
            <span className="h-px flex-1 bg-[#e5e5ea]" />
          </div>

          <button
            type="button"
            disabled={loginLoading}
            onClick={handleGoogleSignIn}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#d8d8e0] bg-[#f6f6f8] px-4 py-2.5 text-xs font-semibold text-[#0d0d0f] transition-colors hover:border-[#7c3aed] hover:bg-white"
          >
            <ShieldCheck className="h-4 w-4 text-[#7c3aed]" />
            Continue with Google
          </button>

          <div className="mt-5 rounded-lg border border-[#e5e5ea] bg-[#f6f6f8] p-3.5 text-[11px] leading-relaxed text-[#6e6e77]">
            <strong className="text-[#0d0d0f]">Firebase Console Setup:</strong> Enable{" "}
            <span className="font-mono text-[#0d0d0f]">Email/Password</span> (and optionally Google)
            under Authentication, add your admin user under{" "}
            <span className="font-mono text-[#0d0d0f]">Users</span>, and deploy{" "}
            <span className="font-mono text-[#0d0d0f]">firestore.rules</span>.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Firebase Auth & Firestore Status Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#d8d8e0] bg-white px-4 py-3">
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-md border border-[#7c3aed]/25 bg-[#f3eeff] px-2.5 py-1 font-semibold text-[#6d28d9]">
            <Database className="h-3.5 w-3.5" />
            Firestore: {firestoreSeeded ? "Live Synced" : "Starter Preview Mode"}
          </span>
          <span className="text-[#6e6e77]">
            Signed in as <strong className="text-[#0d0d0f]">{authUser.email}</strong>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!firestoreSeeded && (
            <button
              type="button"
              disabled={seeding}
              onClick={handleSeedFirestore}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#7c3aed] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#6d28d9] disabled:opacity-60"
            >
              <Database className="h-3.5 w-3.5" />
              {seeding ? "Syncing..." : "Sync Starter Data to Firestore"}
            </button>
          )}
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#d8d8e0] bg-[#f6f6f8] px-3 py-1.5 text-xs font-semibold text-[#0d0d0f] transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Studio Tabs */}
      <div className="flex flex-wrap gap-2 rounded-xl border border-[#d8d8e0] bg-white p-2">
        {(
          [
            { id: "pipeline", label: "Publish Reaction & Article", icon: Tv },
            { id: "picks", label: `Picks & Community (${store.picks.length})`, icon: Send },
            { id: "media", label: "All Access & Podcast", icon: Camera },
            {
              id: "manage",
              label: `Hero Slides & Vault (${store.inquiries.length})`,
              icon: Inbox,
            },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                active
                  ? "bg-[#0d0d0f] text-white"
                  : "text-[#6e6e77] hover:bg-[#f2f2f5] hover:text-[#0d0d0f]"
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Feedback Banner */}
      {toast && (
        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-5 py-3.5 text-sm font-medium ${
            toast.type === "ok"
              ? "border-emerald-600/25 bg-emerald-50 text-emerald-800"
              : "border-red-500/30 bg-red-50 text-red-700"
          }`}
        >
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            {toast.text}
          </span>
          {toast.link && (
            <Link
              href={toast.link}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#7c3aed] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#6d28d9]"
            >
              View Live
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      )}

      {/* TAB 1: 1-CLICK VIDEO-TO-ARTICLE PIPELINE */}
      {tab === "pipeline" && (
        <form onSubmit={handlePublishPipeline} className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-6 rounded-xl border border-[#d8d8e0] bg-white p-6 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-[#e5e5ea] pb-4">
              <div>
                <h2 className="font-display text-xl font-bold text-[#0d0d0f]">
                  {editingReactionId
                    ? "Edit Reaction & Article"
                    : "Publish Reaction & Article"}
                </h2>
                <p className="text-xs text-[#6e6e77]">
                  {editingReactionId
                    ? "Updating this pair will refresh both Matchday Reactions (/reactions) and /articles."
                    : "Publishes your reaction video into Matchday Reactions (/reactions) and pairs your pasted editorial in /articles automatically."}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {editingReactionId && (
                  <button
                    type="button"
                    onClick={handleCancelEditReaction}
                    className="rounded-md border border-[#d8d8e0] bg-[#f6f6f8] px-3 py-1.5 text-xs font-semibold text-[#0d0d0f] hover:border-red-400 hover:text-red-600"
                  >
                    Cancel Edit
                  </button>
                )}
                <Tv className="h-5 w-5 text-[#7c3aed]" />
              </div>
            </div>

            {/* Step 1: Multi-Platform Video Links & Embeds */}
            <div className="space-y-3 rounded-lg border border-[#d8d8e0] bg-[#f6f6f8] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-bold uppercase tracking-wider text-[#7c3aed]">
                  Step 1: Video Sources (TikTok, X, YouTube &amp; Facebook) *
                </label>
                <span className="text-[11px] font-semibold text-[#6e6e77]">
                  Add 1 main source + optional watch-along links
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#6e6e77]">
                    TikTok Video URL
                  </label>
                  <input
                    type="text"
                    value={tiktokUrl}
                    onChange={(e) => setTiktokUrl(e.target.value)}
                    placeholder="https://www.tiktok.com/@.../video/..."
                    className="w-full rounded-lg border border-[#d8d8e0] bg-white px-3.5 py-2 text-xs text-[#0d0d0f] placeholder:text-[#6e6e77]/70 focus:border-[#7c3aed] focus:outline-none"
                  />
                  {tiktokUrl.trim() && !parsedTikTok && (
                    <p className="mt-1 text-[11px] text-red-600">Invalid TikTok URL</p>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#6e6e77]">
                    YouTube URL (Optional)
                  </label>
                  <input
                    type="text"
                    value={youtubeUrl}
                    onChange={(e) => setYoutubeUrl(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=... or youtu.be/..."
                    className="w-full rounded-lg border border-[#d8d8e0] bg-white px-3.5 py-2 text-xs text-[#0d0d0f] placeholder:text-[#6e6e77]/70 focus:border-[#7c3aed] focus:outline-none"
                  />
                  {youtubeUrl.trim() && !parsedYouTube && (
                    <p className="mt-1 text-[11px] text-red-600">Invalid YouTube URL</p>
                  )}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#6e6e77]">
                  X (Twitter) Post URL or Pasted Embed Code
                </label>
                <textarea
                  rows={2}
                  value={xInput}
                  onChange={(e) => setXInput(e.target.value)}
                  placeholder='Paste https://x.com/.../status/... OR full <blockquote class="twitter-tweet"> embed HTML'
                  className="w-full rounded-lg border border-[#d8d8e0] bg-white px-3.5 py-2 text-xs text-[#0d0d0f] placeholder:text-[#6e6e77]/70 focus:border-[#7c3aed] focus:outline-none"
                />
                {xInput.trim() && !parsedX && (
                  <p className="mt-1 text-[11px] text-red-600">
                    Could not detect an X / Twitter status link inside that code.
                  </p>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#6e6e77]">
                    Facebook Video / Reel URL
                  </label>
                  <input
                    type="text"
                    value={facebookUrl}
                    onChange={(e) => setFacebookUrl(e.target.value)}
                    placeholder="https://www.facebook.com/.../videos/..."
                    className="w-full rounded-lg border border-[#d8d8e0] bg-white px-3.5 py-2 text-xs text-[#0d0d0f] placeholder:text-[#6e6e77]/70 focus:border-[#7c3aed] focus:outline-none"
                  />
                  {facebookUrl.trim() && !parsedFacebook && (
                    <p className="mt-1 text-[11px] text-red-600">Invalid Facebook URL</p>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#6e6e77]">
                    Cover Image URL (Optional for TikTok/X)
                  </label>
                  <input
                    type="url"
                    value={customThumbUrl}
                    onChange={(e) => setCustomThumbUrl(e.target.value)}
                    placeholder="Auto from YouTube / TikTok or paste image URL"
                    className="w-full rounded-lg border border-[#d8d8e0] bg-white px-3.5 py-2 text-xs text-[#0d0d0f] placeholder:text-[#6e6e77]/70 focus:border-[#7c3aed] focus:outline-none"
                  />
                </div>
              </div>

              {/* Active Default Player Selector */}
              {availablePlatforms.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-[#d8d8e0] pt-3">
                  <span className="text-xs font-semibold text-[#0d0d0f]">
                    Active Default Player:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {availablePlatforms.map((platform) => {
                      const active =
                        (availablePlatforms.includes(primaryPlatform)
                          ? primaryPlatform
                          : availablePlatforms[0]) === platform;
                      return (
                        <button
                          key={platform}
                          type="button"
                          onClick={() => setPrimaryPlatform(platform)}
                          className={`rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors ${
                            active
                              ? "border-[#7c3aed] bg-[#7c3aed] text-white"
                              : "border-[#d8d8e0] bg-white text-[#0d0d0f] hover:border-[#7c3aed]"
                          }`}
                        >
                          {PLATFORM_LABELS[platform]}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {parsedYouTube && (
                <div className="flex items-center gap-3 rounded-lg border border-emerald-600/20 bg-emerald-50/70 p-2.5 text-xs text-emerald-800">
                  <img
                    src={parsedYouTube.thumbnailUrl}
                    alt="YouTube preview"
                    className="h-12 w-20 rounded object-cover"
                  />
                  <div>
                    <p className="font-bold">YouTube preview linked ({parsedYouTube.videoId})</p>
                    <p>Ready for Matchday Reactions</p>
                  </div>
                </div>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#6e6e77]">
                  Reaction Video Title *
                </label>
                <input
                  required
                  type="text"
                  value={videoTitle}
                  onChange={(e) => setVideoTitle(e.target.value)}
                  placeholder="Barcelona Did It Again — Full-Time Reaction"
                  className="w-full rounded-lg border border-[#d8d8e0] bg-[#f6f6f8] px-4 py-2.5 text-sm text-[#0d0d0f] placeholder:text-[#6e6e77]/70 focus:border-[#7c3aed] focus:bg-white focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#6e6e77]">
                    Match Tag
                  </label>
                  <input
                    type="text"
                    value={matchLabel}
                    onChange={(e) => setMatchLabel(e.target.value)}
                    className="w-full rounded-lg border border-[#d8d8e0] bg-[#f6f6f8] px-3 py-2.5 text-sm text-[#0d0d0f] focus:border-[#7c3aed] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#6e6e77]">
                    Duration
                  </label>
                  <input
                    type="text"
                    value={durationLabel}
                    onChange={(e) => setDurationLabel(e.target.value)}
                    className="w-full rounded-lg border border-[#d8d8e0] bg-[#f6f6f8] px-3 py-2.5 text-sm text-[#0d0d0f] focus:border-[#7c3aed] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Step 2: Manual Editorial Article Fields */}
            <div className="space-y-4 rounded-lg border border-[#d8d8e0] bg-[#f6f6f8] p-4">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wider text-[#7c3aed]">
                  Step 2: Write or Paste Article
                </label>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#6e6e77]">
                  Article Headline *
                </label>
                <input
                  required
                  type="text"
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  placeholder="How Barcelona's Stoppage-Time Mentality Turned Europe Upside Down"
                  className="w-full rounded-lg border border-[#d8d8e0] bg-white px-4 py-2.5 text-sm text-[#0d0d0f] placeholder:text-[#6e6e77]/70 focus:border-[#7c3aed] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#6e6e77]">
                  Short Summary / Excerpt
                </label>
                <input
                  type="text"
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="2-sentence hook shown on Home, Matchday Reactions, and Articles..."
                  className="w-full rounded-lg border border-[#d8d8e0] bg-white px-4 py-2.5 text-sm text-[#0d0d0f] placeholder:text-[#6e6e77]/70 focus:border-[#7c3aed] focus:outline-none"
                />
              </div>

              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-[#6e6e77]">
                    Polished Article Body (supports ## Heading, **bold**, *italic*, &gt; quote, - list) *
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] text-[#7c3aed]">
                      {articleMetrics.words} words · ~{articleMetrics.readMin} min read
                    </span>
                    <div className="inline-flex overflow-hidden rounded-md border border-[#d8d8e0] bg-white text-[11px] font-semibold">
                      <button
                        type="button"
                        onClick={() => setArticlePreviewMode(false)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 transition-colors ${
                          !articlePreviewMode
                            ? "bg-[#0d0d0f] text-white"
                            : "text-[#6e6e77] hover:text-[#0d0d0f]"
                        }`}
                      >
                        <Pencil className="h-3 w-3" />
                        Write
                      </button>
                      <button
                        type="button"
                        onClick={() => setArticlePreviewMode(true)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 transition-colors ${
                          articlePreviewMode
                            ? "bg-[#7c3aed] text-white"
                            : "text-[#6e6e77] hover:text-[#0d0d0f]"
                        }`}
                      >
                        <Eye className="h-3 w-3" />
                        Preview
                      </button>
                    </div>
                  </div>
                </div>

                {/* Quick Markdown Formatting Toolbar */}
                <div className="mb-2 flex flex-wrap items-center gap-1.5 rounded-lg border border-[#d8d8e0] bg-white px-2.5 py-1.5">
                  <button
                    type="button"
                    onClick={() => applyArticleFormat("h2")}
                    className="rounded border border-[#e5e5ea] px-2 py-1 text-[11px] font-bold text-[#0d0d0f] hover:border-[#7c3aed] hover:text-[#7c3aed]"
                    title="Section Heading (## )"
                  >
                    ## H2
                  </button>
                  <button
                    type="button"
                    onClick={() => applyArticleFormat("h3")}
                    className="rounded border border-[#e5e5ea] px-2 py-1 text-[11px] font-semibold text-[#0d0d0f] hover:border-[#7c3aed] hover:text-[#7c3aed]"
                    title="Subheading (### )"
                  >
                    ### H3
                  </button>
                  <button
                    type="button"
                    onClick={() => applyArticleFormat("bold")}
                    className="rounded border border-[#e5e5ea] px-2 py-1 text-[11px] font-extrabold text-[#0d0d0f] hover:border-[#7c3aed] hover:text-[#7c3aed]"
                    title="Bold (**text**)"
                  >
                    B
                  </button>
                  <button
                    type="button"
                    onClick={() => applyArticleFormat("italic")}
                    className="rounded border border-[#e5e5ea] px-2 py-1 text-[11px] italic font-semibold text-[#0d0d0f] hover:border-[#7c3aed] hover:text-[#7c3aed]"
                    title="Italic (*text*)"
                  >
                    I
                  </button>
                  <button
                    type="button"
                    onClick={() => applyArticleFormat("quote")}
                    className="rounded border border-[#e5e5ea] px-2 py-1 text-[11px] font-semibold text-[#0d0d0f] hover:border-[#7c3aed] hover:text-[#7c3aed]"
                    title="Blockquote (> )"
                  >
                    Quote
                  </button>
                  <button
                    type="button"
                    onClick={() => applyArticleFormat("list")}
                    className="rounded border border-[#e5e5ea] px-2 py-1 text-[11px] font-semibold text-[#0d0d0f] hover:border-[#7c3aed] hover:text-[#7c3aed]"
                    title="Bullet Point (- )"
                  >
                    • List
                  </button>
                </div>

                {articlePreviewMode ? (
                  <div className="min-h-[220px] w-full rounded-lg border border-[#d8d8e0] bg-white p-4 sm:p-6">
                    {articleBody.trim() ? (
                      <RichArticleBody paragraphs={splitArticleBlocks(articleBody)} />
                    ) : (
                      <p className="text-sm text-[#6e6e77]">
                        Nothing written yet. Switch back to Write or paste your article text.
                      </p>
                    )}
                  </div>
                ) : (
                  <textarea
                    ref={articleTextareaRef}
                    required
                    rows={10}
                    value={articleBody}
                    onChange={(e) => setArticleBody(e.target.value)}
                    placeholder={`## Why the tactical shift worked\n\nWrite your reaction here with **bold emphasis** and *italic nuance*...\n\n- Key moment one\n- Key moment two`}
                    className="w-full rounded-lg border border-[#d8d8e0] bg-white px-4 py-3 text-sm leading-relaxed text-[#0d0d0f] placeholder:text-[#6e6e77]/70 focus:border-[#7c3aed] focus:outline-none"
                  />
                )}
              </div>

              {articleBody.trim() && (
                <ArticleAudioPlayer
                  title={headline}
                  text={stripMarkdownForPlainText(articleBody)}
                  compact
                  label={`TTS Audio Check: Article (~${articleMetrics.readMin} min)`}
                />
              )}
            </div>
          </div>

          {/* Right Column: Step 3 Smart Folder Tagging + Hero Slot + Publish */}
          <div className="space-y-6 lg:col-span-5">
            <div className="space-y-4 rounded-xl border border-[#d8d8e0] bg-white p-6">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#7c3aed]">
                  Step 3: Select Smart Collection Folders *
                </p>
                <p className="mt-1 text-xs text-[#6e6e77]">
                  175+ clubs, countries, competitions &amp; banter topics ready ({selectedFolders.length}{" "}
                  selected). Only folders with published videos appear on public pages.
                </p>
              </div>

              {/* Quick Folder Search + Category Tabs */}
              <div className="space-y-2.5">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6e6e77]" />
                  <input
                    type="text"
                    value={folderFilter}
                    onChange={(e) => setFolderFilter(e.target.value)}
                    placeholder="Find club, country, tournament (e.g. Bayern, Morocco)..."
                    className="w-full rounded-lg border border-[#d8d8e0] bg-[#f6f6f8] py-2 pl-9 pr-3 text-xs text-[#0d0d0f] placeholder:text-[#6e6e77] focus:border-[#7c3aed] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(["all", "clubs", "countries", "competitions", "topics"] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setFolderTab(cat)}
                      className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                        folderTab === cat
                          ? "border-[#0d0d0f] bg-[#0d0d0f] text-white"
                          : "border-[#d8d8e0] bg-[#f6f6f8] text-[#6e6e77] hover:border-[#7c3aed] hover:bg-[#f3eeff] hover:text-[#6d28d9]"
                      }`}
                    >
                      {FOLDER_CATEGORY_LABELS[cat]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Selectable Folder Grid */}
              <div className="max-h-60 overflow-y-auto rounded-lg border border-[#d8d8e0] bg-[#f6f6f8] p-3">
                <div className="flex flex-wrap gap-1.5">
                  {visibleAdminFolders.map((folder) => {
                    const checked = selectedFolders.includes(folder.slug);
                    return (
                      <button
                        key={folder.slug}
                        type="button"
                        onClick={() => toggleFolder(folder.slug)}
                        className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors ${
                          checked
                            ? "border-[#7c3aed] bg-[#7c3aed] text-white"
                            : "border-[#d8d8e0] bg-white text-[#0d0d0f] hover:border-[#7c3aed]"
                        }`}
                      >
                        <FolderCrest folder={folder} size="xs" />
                        <span>{folder.name}</span>
                      </button>
                    );
                  })}
                  {visibleAdminFolders.length === 0 && (
                    <p className="p-2 text-xs text-[#6e6e77]">
                      No matching folder—create one below!
                    </p>
                  )}
                </div>
              </div>

              {/* Inline Create Custom Folder / Banter Topic */}
              <div className="space-y-2 rounded-lg border border-[#d8d8e0] bg-[#f3eeff]/60 p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#0d0d0f]">
                  Or Add New Club / Country / Banter Topic
                </p>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    placeholder="e.g. Wrexham, VAR Meltdown..."
                    className="flex-1 rounded-lg border border-[#d8d8e0] bg-white px-3 py-2 text-xs text-[#0d0d0f] placeholder:text-[#6e6e77] focus:border-[#7c3aed] focus:outline-none"
                  />
                  <select
                    value={newFolderCategory}
                    onChange={(e) => setNewFolderCategory(e.target.value as FolderCategory)}
                    className="rounded-lg border border-[#d8d8e0] bg-white px-2.5 py-2 text-xs font-semibold text-[#0d0d0f]"
                  >
                    <option value="topics">Banter &amp; Topics</option>
                    <option value="clubs">Club</option>
                    <option value="countries">Country</option>
                    <option value="competitions">Competition</option>
                  </select>
                  <button
                    type="button"
                    disabled={creatingFolder || !newFolderName.trim()}
                    onClick={handleCreateCustomFolder}
                    className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#0d0d0f] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#7c3aed] disabled:opacity-50"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add
                  </button>
                </div>
              </div>

              {/* Compact Home 3-Slide Slot Assignment */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#6e6e77]">
                  Home Page Hero Carousel Slot
                </label>
                <select
                  value={heroSlot}
                  onChange={(e) => setHeroSlot(e.target.value as "" | "1" | "2" | "3")}
                  className="w-full rounded-lg border border-[#d8d8e0] bg-[#f6f6f8] px-3 py-2.5 text-xs font-semibold text-[#0d0d0f] focus:border-[#7c3aed] focus:bg-white focus:outline-none"
                >
                  <option value="1">Pin to Hero Slide 1 (Replaces current Slide 1)</option>
                  <option value="2">Pin to Hero Slide 2 (Replaces current Slide 2)</option>
                  <option value="3">Pin to Hero Slide 3 (Replaces current Slide 3)</option>
                  <option value="">Matchday Reactions &amp; Articles Only (Don&apos;t Pin to Hero)</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={publishingPipeline}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#7c3aed] px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[#6d28d9] disabled:opacity-60"
              >
                <Layers className="h-4 w-4" />
                {publishingPipeline
                  ? editingReactionId
                    ? "Saving Reaction & Article..."
                    : "Publishing to Matchday Reactions & Articles..."
                  : editingReactionId
                  ? "Save Article & Video Changes"
                  : "Publish to Matchday & Articles (1-Click)"}
              </button>
            </div>

            {/* Replace Hero Article / Quick Edit Published Article */}
            {store.reactions.length > 0 && (
              <div className="space-y-4 rounded-xl border border-[#d8d8e0] bg-white p-5">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#7c3aed]">
                    Home Hero &amp; Edit Published Articles
                  </p>
                  <p className="mt-1 text-xs text-[#6e6e77]">
                    Pick any already-published article to replace a Home Hero slide, or load one above to edit it.
                  </p>
                </div>

                <div className="space-y-2.5">
                  {([1, 2, 3] as const).map((slotNum) => {
                    const currentInSlot = store.reactions.find((r) => r.heroSlot === slotNum);
                    return (
                      <div key={slotNum} className="space-y-1">
                        <div className="flex items-center justify-between">
                          <label className="font-mono text-[11px] font-bold uppercase text-[#6e6e77]">
                            Hero Slide 0{slotNum}
                          </label>
                          {currentInSlot && (
                            <button
                              type="button"
                              onClick={() => handleStartEditReaction(currentInSlot)}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#7c3aed] hover:underline"
                            >
                              <Pencil className="h-3 w-3" />
                              Edit Slide {slotNum}
                            </button>
                          )}
                        </div>
                        <select
                          value={currentInSlot?.id || ""}
                          onChange={(e) => handleAssignHeroSlot(e.target.value, slotNum)}
                          className="w-full rounded-lg border border-[#d8d8e0] bg-[#f6f6f8] px-3 py-2 text-xs font-semibold text-[#0d0d0f] focus:border-[#7c3aed] focus:bg-white focus:outline-none"
                        >
                          <option value="" disabled>
                            Choose published article for Slide {slotNum}...
                          </option>
                          {store.reactions.map((rx) => {
                            const art = store.articles.find((a) => a.reactionId === rx.id);
                            return (
                              <option key={rx.id} value={rx.id}>
                                {art?.headline || rx.title}
                              </option>
                            );
                          })}
                        </select>
                      </div>
                    );
                  })}
                </div>

                <div className="border-t border-dashed border-[#e5e5ea] pt-3">
                  <label className="mb-1.5 block text-xs font-semibold text-[#6e6e77]">
                    Load Published Article to Edit
                  </label>
                  <select
                    value={editingReactionId || ""}
                    onChange={(e) => {
                      const target = store.reactions.find((r) => r.id === e.target.value);
                      if (target) handleStartEditReaction(target);
                    }}
                    className="w-full rounded-lg border border-[#d8d8e0] bg-[#f6f6f8] px-3 py-2 text-xs font-semibold text-[#0d0d0f] focus:border-[#7c3aed] focus:bg-white focus:outline-none"
                  >
                    <option value="">Select any published article to edit...</option>
                    {store.reactions.map((rx) => {
                      const art = store.articles.find((a) => a.reactionId === rx.id);
                      return (
                        <option key={rx.id} value={rx.id}>
                          {art?.headline || rx.title}
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>
            )}
          </div>
        </form>
      )}

      {/* TAB 2: PICKS & COMMUNITY MANAGER (Games, Texts, Links, Images + Expiry/Longshot) */}
      {tab === "picks" && (
        <div className="grid gap-8 lg:grid-cols-12">
          <form
            onSubmit={handleCreatePick}
            className="space-y-4 rounded-xl border border-[#d8d8e0] bg-white p-6 lg:col-span-5"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-[#0d0d0f]">
                Post to Picks &amp; Community
              </h2>
            </div>

            {/* Post Type Toggle */}
            <div className="grid grid-cols-2 gap-2 rounded-lg border border-[#e5e5ea] bg-[#f2f2f5] p-1">
              <button
                type="button"
                onClick={() => setPostType("pick")}
                className={`rounded-md py-2 text-xs font-semibold transition-colors ${
                  postType === "pick"
                    ? "bg-[#0d0d0f] text-white"
                    : "text-[#6e6e77] hover:text-[#0d0d0f]"
                }`}
              >
                Match Pick / Game
              </button>
              <button
                type="button"
                onClick={() => setPostType("community")}
                className={`rounded-md py-2 text-xs font-semibold transition-colors ${
                  postType === "community"
                    ? "bg-[#7c3aed] text-white"
                    : "text-[#6e6e77] hover:text-[#0d0d0f]"
                }`}
              >
                Text / Link / Image Drop
              </button>
            </div>

            <input
              required
              type="text"
              value={fixture}
              onChange={(e) => setFixture(e.target.value)}
              placeholder={
                postType === "pick"
                  ? "Fixture (e.g. Real Madrid vs. Barcelona)"
                  : "Headline / Post Title (e.g. Weekend Booking Code)"
              }
              className="w-full rounded-2xl border border-[#e5e5ea] bg-[#f2f2f5] px-4 py-2.5 text-sm text-[#0d0d0f] focus:border-[#7c3aed] focus:bg-white focus:outline-none"
            />

            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                value={competition}
                onChange={(e) => setCompetition(e.target.value)}
                placeholder={postType === "pick" ? "Competition" : "Tag (e.g. Promo / Acca)"}
                className="w-full rounded-2xl border border-[#e5e5ea] bg-[#f2f2f5] px-4 py-2.5 text-sm text-[#0d0d0f] focus:border-[#7c3aed] focus:bg-white focus:outline-none"
              />
              <input
                type="text"
                value={kickoffText}
                onChange={(e) => setKickoffText(e.target.value)}
                placeholder="Timing (e.g. Tonight • 20:45)"
                className="w-full rounded-2xl border border-[#e5e5ea] bg-[#f2f2f5] px-4 py-2.5 text-sm text-[#0d0d0f] focus:border-[#7c3aed] focus:bg-white focus:outline-none"
              />
            </div>

            {postType === "pick" ? (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    required
                    type="text"
                    value={marketPick}
                    onChange={(e) => setMarketPick(e.target.value)}
                    placeholder="Market Pick (e.g. Over 2.5)"
                    className="w-full rounded-2xl border border-[#e5e5ea] bg-[#f2f2f5] px-4 py-2.5 text-sm text-[#0d0d0f] focus:border-[#7c3aed] focus:bg-white focus:outline-none"
                  />
                  <input
                    required
                    type="text"
                    value={odds}
                    onChange={(e) => setOdds(e.target.value)}
                    placeholder="Odds (e.g. 1.95)"
                    className="w-full rounded-2xl border border-[#e5e5ea] bg-[#f2f2f5] px-4 py-2.5 text-sm text-[#0d0d0f] focus:border-[#7c3aed] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#6e6e77]">
                      Confidence ({confidence}%)
                    </label>
                    <input
                      type="range"
                      min={50}
                      max={99}
                      value={confidence}
                      onChange={(e) => setConfidence(Number(e.target.value))}
                      className="w-full accent-[#7c3aed]"
                    />
                  </div>
                  <select
                    value={pickStatus}
                    onChange={(e) => setPickStatus(e.target.value as PickStatus)}
                    className="rounded-2xl border border-[#e5e5ea] bg-[#f2f2f5] px-3 py-2 text-sm text-[#0d0d0f] focus:border-[#7c3aed] focus:bg-white focus:outline-none"
                  >
                    <option value="LIVE">LIVE</option>
                    <option value="PENDING">PENDING</option>
                    <option value="WON">WON</option>
                    <option value="LOST">LOST</option>
                  </select>
                </div>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  value={marketPick}
                  onChange={(e) => setMarketPick(e.target.value)}
                  placeholder="Callout / Code (optional)"
                  className="w-full rounded-2xl border border-[#e5e5ea] bg-[#f2f2f5] px-4 py-2.5 text-sm text-[#0d0d0f] focus:border-[#7c3aed] focus:bg-white focus:outline-none"
                />
                <input
                  type="text"
                  value={odds}
                  onChange={(e) => setOdds(e.target.value)}
                  placeholder="Total Odds (optional)"
                  className="w-full rounded-2xl border border-[#e5e5ea] bg-[#f2f2f5] px-4 py-2.5 text-sm text-[#0d0d0f] focus:border-[#7c3aed] focus:bg-white focus:outline-none"
                />
              </div>
            )}

            <textarea
              rows={3}
              value={pickAnalysis}
              onChange={(e) => setPickAnalysis(e.target.value)}
              placeholder="Write text update, booking instructions, or match angle..."
              className="w-full rounded-2xl border border-[#e5e5ea] bg-[#f2f2f5] px-4 py-2.5 text-sm text-[#0d0d0f] focus:border-[#7c3aed] focus:bg-white focus:outline-none"
            />

            {/* Optional Link + Image */}
            <div className="grid grid-cols-2 gap-3">
              <input
                type="url"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="Link URL (optional)"
                className="w-full rounded-2xl border border-[#e5e5ea] bg-[#f2f2f5] px-3 py-2 text-xs text-[#0d0d0f] focus:border-[#7c3aed] focus:bg-white focus:outline-none"
              />
              <input
                type="text"
                value={linkLabel}
                onChange={(e) => setLinkLabel(e.target.value)}
                placeholder="Button label (optional)"
                className="w-full rounded-2xl border border-[#e5e5ea] bg-[#f2f2f5] px-3 py-2 text-xs text-[#0d0d0f] focus:border-[#7c3aed] focus:bg-white focus:outline-none"
              />
            </div>
            <input
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="Slip / Promo Image URL (optional)"
              className="w-full rounded-2xl border border-[#e5e5ea] bg-[#f2f2f5] px-4 py-2 text-xs text-[#0d0d0f] focus:border-[#7c3aed] focus:bg-white focus:outline-none"
            />

            {/* Lifespan / Auto-Expiry Selector */}
            <div className="space-y-2 rounded-2xl border border-[#e5e5ea] bg-[#f6f6f8] p-3.5">
              <label className="flex items-center gap-1.5 text-xs font-bold text-[#0d0d0f]">
                <Clock className="h-3.5 w-3.5 text-[#7c3aed]" />
                How long should this stay live?
              </label>
              <select
                value={durationPreset}
                onChange={(e) => setDurationPreset(e.target.value)}
                className="w-full rounded-xl border border-[#e5e5ea] bg-white px-3 py-2 text-xs font-semibold text-[#0d0d0f]"
              >
                <option value="24">24 Hours (Default — Disappears Tomorrow)</option>
                <option value="48">48 Hours</option>
                <option value="72">72 Hours (Weekend)</option>
                <option value="168">7 Days (Longshot)</option>
                <option value="720">30 Days (Longshot / Tournament)</option>
                <option value="0">Pinned (Never Expires)</option>
                <option value="custom">Custom Hours...</option>
              </select>
              {durationPreset === "custom" && (
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="number"
                    min={1}
                    max={8760}
                    value={customHours}
                    onChange={(e) => setCustomHours(Number(e.target.value))}
                    className="w-24 rounded-xl border border-[#e5e5ea] bg-white px-3 py-1.5 text-xs font-semibold text-[#0d0d0f]"
                  />
                  <span className="text-xs text-[#6e6e77]">hours</span>
                </div>
              )}
            </div>

            <button
              type="submit"
              className="w-full rounded-lg bg-[#7c3aed] px-5 py-3 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[#6d28d9]"
            >
              Publish to Picks &amp; Community
            </button>
          </form>

          <div className="space-y-3 lg:col-span-7">
            <h3 className="font-display text-lg font-bold text-[#0d0d0f]">
              Posted Picks &amp; Community Drops
            </h3>
            {store.picks.map((pick) => {
              const expired =
                pick.expiresAt !== null && new Date(pick.expiresAt).getTime() <= nowMs;
              return (
                <div
                  key={pick.id}
                  className={`flex flex-wrap items-center justify-between gap-4 rounded-xl border p-4 ${
                    expired
                      ? "border-dashed border-[#d8d8e0] bg-[#f6f6f8] opacity-75"
                      : "border-[#d8d8e0] bg-white"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-display font-bold text-[#0d0d0f]">{pick.fixture}</p>
                      {expired ? (
                        <span className="rounded-md bg-red-100 px-2 py-0.5 text-[10px] font-bold uppercase text-red-700">
                          Expired
                        </span>
                      ) : pick.isLongshot ? (
                        <span className="rounded-md bg-[#0d0d0f] px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                          Longshot
                        </span>
                      ) : (
                        <span className="rounded-md border border-[#7c3aed]/25 bg-[#f3eeff] px-2 py-0.5 text-[10px] font-semibold text-[#6d28d9]">
                          {pick.durationHours === 0 ? "Pinned" : `${pick.durationHours}h`}
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-semibold text-[#7c3aed]">
                      {pick.marketPick} {pick.odds && pick.odds !== "-" ? `· @${pick.odds}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleRenewPick(pick.id, 24)}
                      title="Reset timer for 24h"
                      className="inline-flex items-center gap-1 rounded-md border border-[#d8d8e0] bg-[#f6f6f8] px-2.5 py-1.5 text-[11px] font-semibold text-[#0d0d0f] hover:border-[#7c3aed]"
                    >
                      <RefreshCw className="h-3 w-3" />
                      24h
                    </button>
                    <select
                      value={pick.status}
                      onChange={(e) =>
                        handleUpdatePickStatus(pick.id, e.target.value as PickStatus)
                      }
                      className="rounded-md border border-[#d8d8e0] bg-[#f6f6f8] px-2.5 py-1.5 text-xs font-semibold text-[#0d0d0f]"
                    >
                      <option value="LIVE">LIVE</option>
                      <option value="PENDING">PENDING</option>
                      <option value="WON">WON</option>
                      <option value="LOST">LOST</option>
                      <option value="UPDATE">DROP</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => handleDeletePick(pick.id)}
                      className="rounded-md border border-red-500/20 bg-red-50 p-2 text-red-600 hover:bg-red-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: ALL ACCESS & PODCAST */}
      {tab === "media" && (
        <div className="grid gap-8 lg:grid-cols-2">
          {/* All Access Form */}
          <form
            onSubmit={handleCreateAllAccess}
            className="space-y-4 rounded-xl border border-[#d8d8e0] bg-white p-6"
          >
            <div className="flex items-center gap-2 text-[#7c3aed]">
              <Camera className="h-5 w-5" />
              <h2 className="font-display text-xl font-bold text-[#0d0d0f]">
                Add All Access Moment (/all-access)
              </h2>
            </div>
            <input
              required
              type="text"
              value={aaTitle}
              onChange={(e) => setAaTitle(e.target.value)}
              placeholder="Title (e.g. Pitchside at Parc des Princes)"
              className="w-full rounded-2xl border border-[#e5e5ea] bg-[#f2f2f5] px-4 py-2.5 text-sm text-[#0d0d0f] focus:border-[#7c3aed] focus:bg-white focus:outline-none"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={aaCategory}
                onChange={(e) => setAaCategory(e.target.value as AllAccessCategory)}
                className="rounded-2xl border border-[#e5e5ea] bg-[#f2f2f5] px-3 py-2.5 text-sm text-[#0d0d0f] focus:border-[#7c3aed] focus:bg-white focus:outline-none"
              >
                <option value="stadiums">Stadium Nights</option>
                <option value="players">Football Stars</option>
                <option value="celebrities">Celebrity Linkups</option>
              </select>
              <select
                value={aaMediaType}
                onChange={(e) => setAaMediaType(e.target.value as "photo" | "video")}
                className="rounded-2xl border border-[#e5e5ea] bg-[#f2f2f5] px-3 py-2.5 text-sm text-[#0d0d0f] focus:border-[#7c3aed] focus:bg-white focus:outline-none"
              >
                <option value="photo">Photo Gallery</option>
                <option value="video">YouTube / Vlog</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                required
                type="text"
                value={aaLocation}
                onChange={(e) => setAaLocation(e.target.value)}
                placeholder="Location (e.g. Paris, France)"
                className="w-full rounded-2xl border border-[#e5e5ea] bg-[#f2f2f5] px-4 py-2.5 text-sm text-[#0d0d0f] focus:border-[#7c3aed] focus:bg-white focus:outline-none"
              />
              <input
                type="text"
                value={aaEventDate}
                onChange={(e) => setAaEventDate(e.target.value)}
                placeholder="Date (e.g. Dec 2026)"
                className="w-full rounded-2xl border border-[#e5e5ea] bg-[#f2f2f5] px-4 py-2.5 text-sm text-[#0d0d0f] focus:border-[#7c3aed] focus:bg-white focus:outline-none"
              />
            </div>
            <input
              type="text"
              value={aaImageUrl}
              onChange={(e) => setAaImageUrl(e.target.value)}
              placeholder="Image URL (optional if YouTube URL provided)"
              className="w-full rounded-2xl border border-[#e5e5ea] bg-[#f2f2f5] px-4 py-2.5 text-sm text-[#0d0d0f] focus:border-[#7c3aed] focus:bg-white focus:outline-none"
            />
            <input
              type="text"
              value={aaYoutubeUrl}
              onChange={(e) => setAaYoutubeUrl(e.target.value)}
              placeholder="YouTube Vlog URL (optional)"
              className="w-full rounded-2xl border border-[#e5e5ea] bg-[#f2f2f5] px-4 py-2.5 text-sm text-[#0d0d0f] focus:border-[#7c3aed] focus:bg-white focus:outline-none"
            />
            <textarea
              required
              rows={3}
              value={aaCaption}
              onChange={(e) => setAaCaption(e.target.value)}
              placeholder="Behind-the-scenes story..."
              className="w-full rounded-2xl border border-[#e5e5ea] bg-[#f2f2f5] px-4 py-2.5 text-sm text-[#0d0d0f] focus:border-[#7c3aed] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              className="w-full rounded-lg bg-[#0d0d0f] px-5 py-3 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[#7c3aed]"
            >
              Publish to /all-access
            </button>
          </form>

          {/* Podcast Form */}
          <form
            onSubmit={handleCreatePodcast}
            className="space-y-4 rounded-xl border border-[#d8d8e0] bg-white p-6"
          >
            <div className="flex items-center gap-2 text-[#7c3aed]">
              <Headphones className="h-5 w-5" />
              <h2 className="font-display text-xl font-bold text-[#0d0d0f]">
                Add Podcast Episode (/all-access)
              </h2>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <input
                type="number"
                value={podNumber}
                onChange={(e) => setPodNumber(Number(e.target.value))}
                placeholder="EP #"
                className="rounded-2xl border border-[#e5e5ea] bg-[#f2f2f5] px-3 py-2.5 text-sm text-[#0d0d0f] focus:border-[#7c3aed] focus:bg-white focus:outline-none"
              />
              <select
                value={podTopic}
                onChange={(e) => setPodTopic(e.target.value as PodcastTopic)}
                className="col-span-2 rounded-2xl border border-[#e5e5ea] bg-[#f2f2f5] px-3 py-2.5 text-sm text-[#0d0d0f] focus:border-[#7c3aed] focus:bg-white focus:outline-none"
              >
                <option value="manager-sackings">Manager Sackings</option>
                <option value="transfers">Transfer Window</option>
                <option value="guest-appearance">Guest Appearance</option>
                <option value="football-drama">Football Drama</option>
              </select>
            </div>
            <input
              required
              type="text"
              value={podTitle}
              onChange={(e) => setPodTitle(e.target.value)}
              placeholder="Episode Title"
              className="w-full rounded-2xl border border-[#e5e5ea] bg-[#f2f2f5] px-4 py-2.5 text-sm text-[#0d0d0f] focus:border-[#7c3aed] focus:bg-white focus:outline-none"
            />
            <input
              required
              type="text"
              value={podYoutube}
              onChange={(e) => setPodYoutube(e.target.value)}
              placeholder="YouTube Episode URL"
              className="w-full rounded-2xl border border-[#e5e5ea] bg-[#f2f2f5] px-4 py-2.5 text-sm text-[#0d0d0f] focus:border-[#7c3aed] focus:bg-white focus:outline-none"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                value={podGuest}
                onChange={(e) => setPodGuest(e.target.value)}
                placeholder="Guest / Host credit"
                className="rounded-2xl border border-[#e5e5ea] bg-[#f2f2f5] px-3 py-2.5 text-sm text-[#0d0d0f] focus:border-[#7c3aed] focus:bg-white focus:outline-none"
              />
              <input
                type="text"
                value={podDuration}
                onChange={(e) => setPodDuration(e.target.value)}
                placeholder="Duration (e.g. 46:20)"
                className="rounded-2xl border border-[#e5e5ea] bg-[#f2f2f5] px-3 py-2.5 text-sm text-[#0d0d0f] focus:border-[#7c3aed] focus:bg-white focus:outline-none"
              />
            </div>
            <textarea
              required
              rows={2}
              value={podDesc}
              onChange={(e) => setPodDesc(e.target.value)}
              placeholder="Episode summary..."
              className="w-full rounded-2xl border border-[#e5e5ea] bg-[#f2f2f5] px-4 py-2.5 text-sm text-[#0d0d0f] focus:border-[#7c3aed] focus:bg-white focus:outline-none"
            />
            <textarea
              rows={3}
              value={podHighlights}
              onChange={(e) => setPodHighlights(e.target.value)}
              placeholder="Timestamps (one per line, e.g. 05:20 — Manager panic)"
              className="w-full rounded-2xl border border-[#e5e5ea] bg-[#f2f2f5] px-4 py-2.5 text-sm text-[#0d0d0f] focus:border-[#7c3aed] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              className="w-full rounded-lg bg-[#7c3aed] px-5 py-3 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[#6d28d9]"
            >
              Publish Episode to /all-access
            </button>
          </form>
        </div>
      )}

      {/* TAB 4: COMPACT 3-SLIDE HERO BAR + VAULT & INQUIRIES */}
      {tab === "manage" && (
        <div className="space-y-8">
          {/* Compact 3-Slide Home Hero Swap Bar */}
          <div className="rounded-xl border border-[#d8d8e0] bg-white p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-bold text-[#0d0d0f]">
                  Home Page 3-Slide Matchday Hero
                </h3>
                <p className="text-xs text-[#6e6e77]">
                  Swap which 3 reaction videos appear in the Home carousel after every matchday.
                </p>
              </div>
              <Link
                href="/"
                className="text-xs font-semibold text-[#7c3aed] hover:underline"
              >
                Preview Home →
              </Link>
            </div>

            <div className="grid gap-3 md:grid-cols-3">
              {([1, 2, 3] as const).map((slotNum) => {
                const currentInSlot = store.reactions.find((r) => r.heroSlot === slotNum);
                return (
                  <div
                    key={slotNum}
                    className="space-y-2 rounded-2xl border border-[#e5e5ea] bg-[#f6f6f8] p-3.5"
                  >
                    <p className="font-mono text-[11px] font-bold uppercase text-[#7c3aed]">
                      Slide 0{slotNum}
                    </p>
                    <select
                      value={currentInSlot?.id || ""}
                      onChange={(e) => handleAssignHeroSlot(e.target.value, slotNum)}
                      className="w-full rounded-xl border border-[#e5e5ea] bg-white px-2.5 py-2 text-xs font-semibold text-[#0d0d0f] focus:border-[#7c3aed] focus:outline-none"
                    >
                      <option value="" disabled>
                        Choose reaction for Slide {slotNum}...
                      </option>
                      {store.reactions.map((rx) => (
                        <option key={rx.id} value={rx.id}>
                          {rx.title}
                        </option>
                      ))}
                    </select>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid gap-8 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <div className="space-y-3">
                <h3 className="flex items-center gap-2 font-display text-lg font-bold text-[#0d0d0f]">
                  <Tv className="h-5 w-5 text-[#7c3aed]" />
                  Reaction + Article Pairs ({store.reactions.length})
                </h3>
                {store.reactions.map((rx) => (
                  <div
                    key={rx.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#d8d8e0] bg-white p-4"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        {rx.heroSlot && (
                          <span className="rounded-md bg-[#7c3aed] px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-white">
                            Hero 0{rx.heroSlot}
                          </span>
                        )}
                        <p className="truncate font-display text-sm font-bold text-[#0d0d0f]">
                          {rx.title}
                        </p>
                      </div>
                      <p className="mt-0.5 text-xs text-[#6e6e77]">
                        {rx.folderSlugs.join(", ")}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleStartEditReaction(rx)}
                        className="inline-flex items-center gap-1 rounded-md border border-[#7c3aed]/30 bg-[#f3eeff] px-3 py-1.5 text-xs font-semibold text-[#6d28d9] hover:bg-[#7c3aed] hover:text-white"
                      >
                        <Pencil className="h-3 w-3" />
                        Edit
                      </button>
                      <Link
                        href={`/articles/${rx.articleSlug}`}
                        className="rounded-md border border-[#d8d8e0] bg-[#f6f6f8] px-3 py-1.5 text-xs font-semibold text-[#0d0d0f] hover:border-[#7c3aed]"
                      >
                        View
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleDeleteReaction(rx.id)}
                        className="rounded-md border border-red-500/20 bg-red-50 p-2 text-red-600 hover:bg-red-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2.5">
                  <h4 className="font-display text-sm font-bold text-[#0d0d0f]">
                    All Access Items ({store.allAccess.length})
                  </h4>
                  {store.allAccess.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-[#d8d8e0] bg-white p-3"
                    >
                      <span className="truncate text-xs font-semibold text-[#0d0d0f]">
                        {item.title}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteAllAccess(item.id)}
                        className="shrink-0 rounded-md p-1.5 text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="space-y-2.5">
                  <h4 className="font-display text-sm font-bold text-[#0d0d0f]">
                    Podcast Episodes ({store.podcasts.length})
                  </h4>
                  {store.podcasts.map((ep) => (
                    <div
                      key={ep.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-[#d8d8e0] bg-white p-3"
                    >
                      <span className="truncate text-xs font-semibold text-[#0d0d0f]">
                        EP {ep.episodeNumber}: {ep.title}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeletePodcast(ep.id)}
                        className="shrink-0 rounded-md p-1.5 text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-4 lg:col-span-5">
              <h3 className="flex items-center gap-2 font-display text-lg font-bold text-[#0d0d0f]">
                <Inbox className="h-5 w-5 text-[#7c3aed]" />
                Brand Booking Inquiries ({store.inquiries.length})
              </h3>
              <div className="space-y-3">
                {store.inquiries.map((inq) => (
                  <div
                    key={inq.id}
                    className="space-y-2 rounded-xl border border-[#d8d8e0] bg-white p-5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-base font-bold text-[#0d0d0f]">
                        {inq.brandName}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="rounded-md border border-[#7c3aed]/25 bg-[#f3eeff] px-2.5 py-0.5 text-xs font-semibold text-[#6d28d9]">
                          {inq.budgetRange}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteInquiry(inq.id)}
                          aria-label="Delete inquiry"
                          className="rounded-md border border-red-500/20 bg-red-50 p-1.5 text-red-600 hover:bg-red-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-[#6e6e77]">
                      {inq.contactName} ({inq.email}) · {inq.campaign}
                    </p>
                    <p className="text-sm text-[#44444c]">{inq.message}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
