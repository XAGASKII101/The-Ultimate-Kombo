import { NextResponse } from "next/server";
import { extractBearerToken } from "@/lib/firestore-rest";
import { isFirestoreSeeded, readStore } from "@/lib/store";

export async function GET(request: Request) {
  const token = extractBearerToken(request);
  const [store, firestoreSeeded] = await Promise.all([
    readStore(token),
    isFirestoreSeeded(),
  ]);
  return NextResponse.json({ ...store, firestoreSeeded });
}
