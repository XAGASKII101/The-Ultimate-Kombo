import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { extractBearerToken } from "@/lib/firestore-rest";
import { createPick, deletePick, renewPick, updatePickStatus } from "@/lib/store";
import { PickStatus } from "@/lib/types";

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
    const postType = body.postType === "community" ? "community" : "pick";

    if (!body.fixture || !String(body.fixture).trim()) {
      return NextResponse.json(
        { error: "Title / Fixture is required." },
        { status: 400 }
      );
    }

    if (postType === "pick" && (!body.marketPick || !body.odds)) {
      return NextResponse.json(
        { error: "For match picks, market pick and odds are required." },
        { status: 400 }
      );
    }

    const durationHours =
      typeof body.durationHours === "number"
        ? body.durationHours
        : Number(body.durationHours ?? 24);

    const pick = await createPick(
      {
        postType,
        fixture: String(body.fixture).trim(),
        competition: String(
          body.competition || (postType === "community" ? "Community Drop" : "Football")
        ),
        marketPick: String(body.marketPick || "Community Update"),
        odds: String(body.odds || "-"),
        confidence: Math.min(100, Math.max(1, Number(body.confidence || 80))),
        analysis: String(body.analysis || ""),
        kickoffText: String(body.kickoffText || "Today"),
        linkUrl: body.linkUrl ? String(body.linkUrl).trim() : undefined,
        linkLabel: body.linkLabel ? String(body.linkLabel).trim() : undefined,
        imageUrl: body.imageUrl ? String(body.imageUrl).trim() : undefined,
        durationHours: Number.isNaN(durationHours) ? 24 : durationHours,
        isLongshot: Boolean(body.isLongshot || durationHours > 24 || durationHours === 0),
        status: (body.status as PickStatus) || (postType === "community" ? "UPDATE" : "PENDING"),
      },
      token
    );

    revalidatePath("/picks");
    revalidatePath("/");
    return NextResponse.json(pick, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create post";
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
      return NextResponse.json({ error: "Missing id" }, { status: 400 });
    }
    if (body.status) {
      await updatePickStatus(String(body.id), body.status as PickStatus, token);
    }
    if (typeof body.durationHours === "number") {
      await renewPick(String(body.id), body.durationHours, token);
    }
    revalidatePath("/picks");
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update pick";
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
      return NextResponse.json({ error: "Missing pick id" }, { status: 400 });
    }
    await deletePick(id, token);
    revalidatePath("/picks");
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to delete pick";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
