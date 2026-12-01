import { NextResponse } from "next/server";
import { extractBearerToken } from "@/lib/firestore-rest";
import { createBookingInquiry, deleteBookingInquiry } from "@/lib/store";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (!body.brandName || !body.contactName || !body.email || !body.message) {
      return NextResponse.json(
        { error: "Brand name, contact name, email, and message are required." },
        { status: 400 }
      );
    }

    const inquiry = await createBookingInquiry({
      brandName: String(body.brandName),
      contactName: String(body.contactName),
      email: String(body.email),
      campaign: String(body.campaign || "Brand Partnership"),
      budgetRange: String(body.budgetRange || "$10k+"),
      message: String(body.message),
    });

    return NextResponse.json(inquiry, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to submit inquiry";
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
      return NextResponse.json({ error: "Missing inquiry id" }, { status: 400 });
    }
    await deleteBookingInquiry(id, token);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to delete inquiry";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
