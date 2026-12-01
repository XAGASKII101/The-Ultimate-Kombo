import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { extractBearerToken } from "@/lib/firestore-rest";
import {
  deleteReactionAndArticle,
  publishVideoToArticle,
  setHeroSlot,
} from "@/lib/store";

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

    const result = await publishVideoToArticle(
      {
        youtubeUrl: String(body.youtubeUrl || ""),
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
    const slot =
      body.heroSlot === 1 || body.heroSlot === 2 || body.heroSlot === 3
        ? body.heroSlot
        : null;
    await setHeroSlot(String(body.id), slot, token);
    revalidatePath("/");
    revalidatePath("/reactions");
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update hero slot";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
