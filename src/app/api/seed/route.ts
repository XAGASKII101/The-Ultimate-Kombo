import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { extractBearerToken } from "@/lib/firestore-rest";
import { readStore, seedInitialStoreToFirestore } from "@/lib/store";

export async function POST(request: Request) {
  const token = extractBearerToken(request);
  if (!token) {
    return NextResponse.json(
      { error: "Admin Firebase sign-in required." },
      { status: 401 }
    );
  }

  try {
    await seedInitialStoreToFirestore(token);
    const store = await readStore(token);
    revalidatePath("/");
    revalidatePath("/reactions");
    revalidatePath("/articles");
    revalidatePath("/picks");
    revalidatePath("/all-access");
    return NextResponse.json({ ...store, firestoreSeeded: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to seed Firestore";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
