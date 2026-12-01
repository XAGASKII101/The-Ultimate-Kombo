import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { extractBearerToken } from "@/lib/firestore-rest";
import { createAllAccessItem, deleteAllAccessItem } from "@/lib/store";
import { AllAccessCategory } from "@/lib/types";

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
    if (!body.title || !body.caption || !body.location) {
      return NextResponse.json(
        { error: "Title, caption, and location are required." },
        { status: 400 }
      );
    }

    const item = await createAllAccessItem(
      {
        title: String(body.title),
        caption: String(body.caption),
        category: (body.category as AllAccessCategory) || "stadiums",
        location: String(body.location),
        eventDate: String(body.eventDate || "Dec 2026"),
        mediaType: body.mediaType === "video" ? "video" : "photo",
        imageUrl: String(body.imageUrl || ""),
        youtubeUrl: body.youtubeUrl ? String(body.youtubeUrl) : undefined,
      },
      token
    );

    revalidatePath("/all-access");
    revalidatePath("/");
    return NextResponse.json(item, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to publish All Access item";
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
    await deleteAllAccessItem(id, token);
    revalidatePath("/all-access");
    revalidatePath("/");
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to delete item";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
