import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { extractBearerToken } from "@/lib/firestore-rest";
import { createCustomFolder } from "@/lib/store";
import { FolderCategory } from "@/lib/types";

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
    const validCategories = new Set<FolderCategory>([
      "clubs",
      "countries",
      "competitions",
      "topics",
    ]);
    const category = validCategories.has(body.category)
      ? (body.category as FolderCategory)
      : "topics";

    const folder = await createCustomFolder(
      {
        name: String(body.name || ""),
        category,
        accentHex: body.accentHex ? String(body.accentHex) : undefined,
      },
      token
    );

    revalidatePath("/admin");
    revalidatePath("/reactions");
    return NextResponse.json(folder, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create folder";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
