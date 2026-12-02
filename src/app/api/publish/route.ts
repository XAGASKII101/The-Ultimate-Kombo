import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { extractBearerToken } from "@/lib/firestore-rest";
import {
  deleteReactionAndArticle,
  publishVideoToArticle,
  setHeroSlot,
  updateReactionAndArticle,
} from "@/lib/store";
import { VideoPlatform } from "@/lib/types";

const VALID_PLATFORMS = new Set<VideoPlatform>([
  "tiktok",
  "x",
  "youtube",
  "facebook",
]);

export async function POST(request: Request) {
  const token = extractBearerToken(request);
  if (!token) {
    return NextResponse.json(
      { error: "Admin Firebase sign-in required." },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const rawSlot = body.heroSlot;
    const heroSlot =
      rawSlot === 1 || rawSlot === 2 || rawSlot === 3 ? rawSlot : null;
    const primaryPlatform = VALID_PLATFORMS.has(body.primaryPlatform)
      ? (body.primaryPlatform as VideoPlatform)
      : undefined;

    const result = await publishVideoToArticle(
      {
        youtubeUrl: body.youtubeUrl ? String(body.youtubeUrl) : undefined,
        tiktokUrl: body.tiktokUrl ? String(body.tiktokUrl) : undefined,
        xInput: body.xInput ? String(body.xInput) : undefined,
        facebookUrl: body.facebookUrl ? String(body.facebookUrl) : undefined,
        primaryPlatform,
        thumbnailUrl: body.thumbnailUrl ? String(body.thumbnailUrl) : undefined,
        title: String(body.title || ""),
        summary: String(body.summary || ""),
        matchLabel: String(body.matchLabel || ""),
        durationLabel: String(body.durationLabel || ""),
        folderSlugs: Array.isArray(body.folderSlugs) ? body.folderSlugs : [],
        headline: String(body.headline || ""),
        bodyText: String(body.bodyText || ""),
        rawTranscript: body.rawTranscript ? String(body.rawTranscript) : undefined,
        authorName: body.authorName ? String(body.authorName) : undefined,
        isFeatured: Boolean(body.isFeatured),
        heroSlot,
      },
      token
    );

    revalidatePath("/");
    revalidatePath("/reactions");
    revalidatePath("/articles");
    revalidatePath(`/articles/${result.article.slug}`);

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to publish";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  const token = extractBearerToken(request);
  if (!token) {
    return NextResponse.json(
      { error: "Admin Firebase sign-in required." },
      { status: 401 }
    );
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Missing reaction id" }, { status: 400 });
    }
    await deleteReactionAndArticle(id, token);
    revalidatePath("/");
    revalidatePath("/reactions");
    revalidatePath("/articles");
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to delete";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  const token = extractBearerToken(request);
  if (!token) {
    return NextResponse.json(
      { error: "Admin Firebase sign-in required." },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    if (!body.id) {
      return NextResponse.json({ error: "Missing reaction id" }, { status: 400 });
    }

    // Full article & reaction update when headline/bodyText/title are supplied
    if (body.headline !== undefined || body.bodyText !== undefined) {
      const rawSlot = body.heroSlot;
      const heroSlot =
        rawSlot === 1 || rawSlot === 2 || rawSlot === 3 ? rawSlot : null;
      const primaryPlatform = VALID_PLATFORMS.has(body.primaryPlatform)
        ? (body.primaryPlatform as VideoPlatform)
        : undefined;

      const updated = await updateReactionAndArticle(
        String(body.id),
        {
          youtubeUrl: body.youtubeUrl ? String(body.youtubeUrl) : undefined,
          tiktokUrl: body.tiktokUrl ? String(body.tiktokUrl) : undefined,
          xInput: body.xInput ? String(body.xInput) : undefined,
          facebookUrl: body.facebookUrl ? String(body.facebookUrl) : undefined,
          primaryPlatform,
          thumbnailUrl: body.thumbnailUrl ? String(body.thumbnailUrl) : undefined,
          title: String(body.title || ""),
          summary: String(body.summary || ""),
          matchLabel: String(body.matchLabel || ""),
          durationLabel: String(body.durationLabel || ""),
          folderSlugs: Array.isArray(body.folderSlugs) ? body.folderSlugs : [],
          headline: String(body.headline || ""),
          bodyText: String(body.bodyText || ""),
          authorName: body.authorName ? String(body.authorName) : undefined,
          isFeatured: Boolean(body.isFeatured),
          heroSlot,
        },
        token
      );

      revalidatePath("/");
      revalidatePath("/reactions");
      revalidatePath("/articles");
      revalidatePath(`/articles/${updated.article.slug}`);
      return NextResponse.json(updated);
    }

    const slot =
      body.heroSlot === 1 || body.heroSlot === 2 || body.heroSlot === 3
        ? body.heroSlot
        : null;
    await setHeroSlot(String(body.id), slot, token);
    revalidatePath("/");
    revalidatePath("/reactions");
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
