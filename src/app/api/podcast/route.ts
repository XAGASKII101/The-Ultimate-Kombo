import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { extractBearerToken } from "@/lib/firestore-rest";
import { createPodcastEpisode, deletePodcastEpisode } from "@/lib/store";
import { PodcastTopic } from "@/lib/types";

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
    if (!body.title || !body.youtubeUrl || !body.description) {
      return NextResponse.json(
        { error: "Title, YouTube URL, and description are required." },
        { status: 400 }
      );
    }

    const highlights = String(body.highlights || "")
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);

    const episode = await createPodcastEpisode(
      {
        episodeNumber: Number(body.episodeNumber || 43),
        title: String(body.title),
        description: String(body.description),
        topic: (body.topic as PodcastTopic) || "football-drama",
        guestName: body.guestName ? String(body.guestName) : undefined,
        durationLabel: String(body.durationLabel || "42:00"),
        youtubeUrl: String(body.youtubeUrl),
        highlights,
      },
      token
    );

    revalidatePath("/all-access");
    revalidatePath("/podcast");
    revalidatePath("/");
    return NextResponse.json(episode, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to publish podcast episode";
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
      return NextResponse.json({ error: "Missing id" }, { status: 400 });
    }
    await deletePodcastEpisode(id, token);
    revalidatePath("/all-access");
    revalidatePath("/podcast");
    revalidatePath("/");
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to delete episode";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
