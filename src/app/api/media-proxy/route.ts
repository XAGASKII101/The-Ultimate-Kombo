import { NextResponse } from "next/server";
import { extractBearerToken, verifyFirebaseIdToken } from "@/lib/firestore-rest";

const ALLOWED_HOST_SUFFIXES = [
  "tiktok.com",
  "tiktokcdn.com",
  "tiktokcdn-us.com",
  "tiktokcdn-eu.com",
  "tiktokv.com",
  "ttcdn-us.com",
  "tikwm.com",
  "musical.ly",
  "muscdn.com",
  "byteoversea.com",
  "ibytedtos.com",
  "bytecdn.cn",
  "akamaized.net",
  "twimg.com",
  "video.twimg.com",
  "fbcdn.net",
  "fbsbx.com",
  "googlevideo.com",
  "cdninstagram.com",
];

const MAX_BYTES = 45 * 1024 * 1024; // 45 MB safety cap

function isAllowedMediaUrl(rawUrl: string): URL | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") return null;
    const host = parsed.hostname.toLowerCase();
    const allowed = ALLOWED_HOST_SUFFIXES.some(
      (suffix) => host === suffix || host.endsWith(`.${suffix}`)
    );
    return allowed ? parsed : null;
  } catch {
    return null;
  }
}

function getRefererForHost(hostname: string, origin: string): string {
  const h = hostname.toLowerCase();
  if (
    h.includes("tiktok") ||
    h.includes("tikwm") ||
    h.includes("ttcdn") ||
    h.includes("muscdn") ||
    h.includes("byte") ||
    h.includes("musical.ly")
  ) {
    return "https://www.tiktok.com/";
  }
  if (h.includes("twimg")) return "https://x.com/";
  if (h.includes("fbcdn") || h.includes("fbsbx")) return "https://www.facebook.com/";
  if (h.includes("instagram")) return "https://www.instagram.com/";
  return `${origin}/`;
}

async function handleProxy(request: Request, targetRaw: string | null) {
  const idToken = extractBearerToken(request);
  if (!idToken) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  const user = await verifyFirebaseIdToken(idToken);
  if (!user) {
    return NextResponse.json({ error: "Invalid or expired session." }, { status: 401 });
  }

  if (!targetRaw) {
    return NextResponse.json({ error: "Missing url parameter." }, { status: 400 });
  }

  const targetUrl = isAllowedMediaUrl(targetRaw);
  if (!targetUrl) {
    return NextResponse.json(
      { error: "Media host is not in the trusted social CDN allowlist." },
      { status: 403 }
    );
  }

  try {
    const res = await fetch(targetUrl.toString(), {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        Referer: getRefererForHost(targetUrl.hostname, targetUrl.origin),
        Accept: "*/*",
      },
      redirect: "follow",
      signal: AbortSignal.timeout(25000),
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: `Upstream CDN returned ${res.status}` },
        { status: 502 }
      );
    }

    const contentLength = Number(res.headers.get("content-length") || "0");
    if (contentLength > MAX_BYTES) {
      return NextResponse.json(
        { error: "Remote video exceeds the 45 MB limit. Trim or upload a shorter audio clip." },
        { status: 413 }
      );
    }

    const buffer = await res.arrayBuffer();
    if (buffer.byteLength > MAX_BYTES) {
      return NextResponse.json(
        { error: "Remote video exceeds the 45 MB limit." },
        { status: 413 }
      );
    }

    const contentType = res.headers.get("content-type") || "video/mp4";
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(buffer.byteLength),
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to fetch remote media." },
      { status: 502 }
    );
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  return handleProxy(request, searchParams.get("url"));
}

export async function POST(request: Request) {
  let targetUrl: string | null = null;
  try {
    const body = (await request.json()) as { url?: string };
    targetUrl = body.url || null;
  } catch {
    targetUrl = null;
  }
  return handleProxy(request, targetUrl);
}
