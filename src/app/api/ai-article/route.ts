import { NextResponse } from "next/server";
import { extractBearerToken, verifyFirebaseIdToken } from "@/lib/firestore-rest";

function clampMinutes(value: unknown): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return 8;
  return Math.max(6, Math.min(15, Math.round(num)));
}

function splitSentences(text: string): string[] {
  return text
    .replace(/\r\n/g, "\n")
    .replace(/\n+/g, " ")
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 6);
}

function cleanMarkdownText(text: string): string {
  return text
    .trim()
    .replace(/\r\n/g, "\n")
    .replace(/^```(?:markdown|md)?\n?/i, "")
    .replace(/\n?```$/i, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function deriveHeadlineFromInputs(params: {
  explicitHeadline: string;
  transcript: string;
  club: string;
}): string {
  if (params.explicitHeadline.trim()) return params.explicitHeadline.trim();
  const sentences = splitSentences(params.transcript);
  if (sentences[0]) {
    const cleaned = sentences[0].replace(/["']/g, "").slice(0, 74).trim();
    return cleaned.endsWith(".") ? cleaned.slice(0, -1) : cleaned;
  }
  return params.club
    ? `What I honestly saw from ${params.club} when the pressure hit`
    : "My honest full-time breakdown";
}

function deriveSummaryFromBody(bodyText: string): string {
  const paragraphs = bodyText
    .split(/\n\n+/)
    .map((p) => p.trim())
    .filter((p) => p && !p.startsWith("#"));
  const first = paragraphs[0] || "";
  if (!first) return "";
  if (first.length <= 210) return first;
  return `${first.slice(0, 207).trimEnd()}...`;
}

function parseFormattedArticleResponse(raw: string): {
  headline: string;
  summary: string;
  bodyText: string;
} {
  const cleaned = cleanMarkdownText(raw);
  let headline = "";
  let summary = "";
  let body = cleaned;

  const splitIdx = cleaned.indexOf("\n---\n");
  const headerBlock = splitIdx !== -1 ? cleaned.slice(0, splitIdx) : cleaned.slice(0, 500);

  const hMatch = headerBlock.match(/^HEADLINE:\s*(.+)$/im);
  const sMatch = headerBlock.match(/^SUMMARY:\s*([\s\S]+?)(?=\n(?:---|##)|$)/im);

  if (hMatch?.[1]) headline = hMatch[1].trim();
  if (sMatch?.[1]) summary = sMatch[1].replace(/\n+/g, " ").trim();

  if (splitIdx !== -1) {
    body = cleaned.slice(splitIdx + 5).trim();
  } else if (hMatch || sMatch) {
    body = cleaned
      .replace(/^HEADLINE:\s*.+$/im, "")
      .replace(/^SUMMARY:\s*[\s\S]+?(?=\n##|\n\n)/im, "")
      .replace(/^\s*---\s*/m, "")
      .trim();
  }

  return { headline, summary, bodyText: body };
}

async function callSingleLlm(params: {
  systemPrompt: string;
  userPrompt: string;
  maxTokens?: number;
}): Promise<{ text: string; engine: string } | null> {
  const groqKey = process.env.GROQ_API_KEY;
  if (groqKey) {
    try {
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${groqKey}`,
        },
        body: JSON.stringify({
          model: "llama-3.3-70b-versatile",
          temperature: 0.72,
          max_tokens: params.maxTokens || 4200,
          messages: [
            { role: "system", content: params.systemPrompt },
            { role: "user", content: params.userPrompt },
          ],
        }),
        signal: AbortSignal.timeout(35000),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const content = data.choices?.[0]?.message?.content;
        if (content && content.trim().split(/\s+/).length >= 160) {
          return { text: cleanMarkdownText(content), engine: "Groq Llama 3.3 70B" };
        }
      }
    } catch {
      // Fallback smoothly to Pollinations openai-fast
    }
  }

  // Sequential single request (avoids concurrent rate limits on free Pollinations API)
  for (const modelName of ["openai-fast", "mistral"]) {
    try {
      const res = await fetch("https://text.pollinations.ai/openai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: modelName,
          temperature: 0.72,
          messages: [
            { role: "system", content: params.systemPrompt },
            { role: "user", content: params.userPrompt },
          ],
        }),
        signal: AbortSignal.timeout(45000),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const content = data.choices?.[0]?.message?.content;
        if (content && content.trim().split(/\s+/).length >= 160) {
          return {
            text: cleanMarkdownText(content),
            engine: `Kombo AI (${modelName})`,
          };
        }
      }
    } catch {
      // Try backup model
    }
  }

  return null;
}

async function generateProfessionalKomboArticle(params: {
  transcript: string;
  title: string;
  club: string;
  matchLabel: string;
  targetMinutes: number;
}): Promise<{ headline: string; summary: string; bodyText: string; engineUsed: string } | null> {
  const { transcript, title, club, matchLabel, targetMinutes } = params;
  const totalTargetWords = targetMinutes * 210; // 6 min = ~1260w, 15 min = ~3150w
  const sectionTarget = targetMinutes >= 11 ? 7 : 6;

  const systemPrompt = `You are KOMBO (The Ultimate Kombo), an insightful, articulate, emotionally honest football creator and journalist writing YOUR OWN long-form editorial directly in FIRST-PERSON POV ("I", "my", "we", "me").

STRICT PROFESSIONAL QUALITY & VOICE RULES:
- Write 100% in Kombo's first-person voice ("I watched...", "For me...", "Here is what I saw..."). NEVER refer to "Kombo" in third person ("Kombo says...").
- Sound sweet, thoughtful, sharp, conversational, and reasonable — like premier football journalism mixed with an honest late-night supporter breakdown.
- Ground every point, quote, and tactical observation directly in my spoken transcript and topic below. Never invent fake scores, goalscorers, or incidents not present in the context.
- Avoid bullet-point lists or robotic cliches ("In conclusion", "It is worth noting", "rollercoaster of emotions"). Write rich, natural paragraphs under engaging ## Markdown section headings.
- Follow this EXACT output format with no extra preamble:
HEADLINE: <punchy editorial headline, max 11 words>
SUMMARY: <2 crisp first-person sentences summarizing the take, max 36 words>
---
## <First Section Heading>
...`;

  const commonContext = `Topic / Video Title: ${title || "Matchday Reaction"}
Match / Competition Tag: ${matchLabel || "Matchday"}
Club / Folder Focus: ${club || "Football"}

MY SPOKEN VIDEO TRANSCRIPT (everything I actually said):
"""
${transcript.slice(0, 14000) || `Video focus: ${title} (${matchLabel}, ${club})`}
"""`;

  const initialWordsGoal = Math.min(totalTargetWords, 1750);
  const firstCall = await callSingleLlm({
    systemPrompt,
    maxTokens: 4200,
    userPrompt: `${commonContext}

Write a complete, deeply readable ~${initialWordsGoal}-word editorial (at least ${sectionTarget} distinct ## sections) expanding every meaningful point I made in my spoken transcript above. Open with HEADLINE: and SUMMARY: followed by --- and the full article.`,
  });

  if (!firstCall) return null;

  const parsed = parseFormattedArticleResponse(firstCall.text);
  let bodyText = parsed.bodyText;
  let currentWords = bodyText.split(/\s+/).filter(Boolean).length;

  // If the creator requested an extra-deep 10-15 min read and we need another ~800-1200 words, run one clean sequential continuation
  if (targetMinutes >= 10 && currentWords < totalTargetWords * 0.8) {
    const remainingWords = Math.min(1300, totalTargetWords - currentWords);
    const continuation = await callSingleLlm({
      systemPrompt:
        "You are KOMBO continuing your own first-person football editorial ('I', 'my', 'we'). Output ONLY 2-3 new ## Markdown headings and rich paragraphs (~" +
        remainingWords +
        " words) with zero preamble, zero repetition of earlier sections, and a warm closing sign-off at the very end.",
      maxTokens: 2800,
      userPrompt: `${commonContext}

ALREADY WRITTEN ARTICLE ENDING (pick up seamlessly from here without repeating these points):
"""
${bodyText.slice(-1400)}
"""

Write ~${remainingWords} additional first-person words (2–3 fresh ## sections covering what fans overlooked, dressing-room accountability ahead of the next fixture, and your warm closing sign-off).`,
    });

    if (continuation?.text) {
      bodyText = `${bodyText}\n\n${cleanMarkdownText(continuation.text)}`;
      currentWords = bodyText.split(/\s+/).filter(Boolean).length;
    }
  }

  return {
    headline: deriveHeadlineFromInputs({
      explicitHeadline: parsed.headline || title,
      transcript,
      club,
    }),
    summary: parsed.summary || deriveSummaryFromBody(bodyText),
    bodyText,
    engineUsed: firstCall.engine,
  };
}

function buildStructuredPovFallback(params: {
  transcript: string;
  title: string;
  club: string;
  matchLabel: string;
  targetMinutes: number;
}) {
  const { transcript, title, club, matchLabel, targetMinutes } = params;
  const targetWords = targetMinutes * 210;
  const sentences = splitSentences(transcript);
  const side = club.trim() || "my club";
  const comp = matchLabel.trim() || "this season";
  const headline = deriveHeadlineFromInputs({
    explicitHeadline: title,
    transcript,
    club: side,
  });

  const sections: Array<{ heading: string; paragraphs: string[] }> = [
    {
      heading: "Where my head is right after watching it back",
      paragraphs: [
        `I have watched enough ${comp} nights to know straight away when a game deserves more than a rushed thirty-second hot take. Sitting down to break down ${headline}, there is so much nuance between what popped up on social feeds and what I actually saw unfold minute by minute with ${side}.`,
        sentences[0]
          ? `What stood out to me first — and what kept running through my head right after full-time — is simple: ${sentences[0]}`
          : `When I rewind the tape for ${side}, the story is not just one isolated flashpoint; it is the rhythm, patience, and nerve under pressure.`,
      ],
    },
    {
      heading: "Breaking down what actually happened",
      paragraphs: [],
    },
    {
      heading: "The subtle details that decided it",
      paragraphs: [],
    },
    {
      heading: `What I want to see from ${side} next`,
      paragraphs: [],
    },
  ];

  const rest = sentences.length > 1 ? sentences.slice(1) : sentences;
  const chunkSize = Math.max(2, Math.ceil(rest.length / 3));
  const connectors = [
    "When I pause that sequence again, it makes even more sense:",
    "And honestly, this is where the real shift happened for me:",
    "Listening back to my own thoughts right after the whistle, that point still hits:",
  ];

  [0, 1, 2].forEach((idx) => {
    const slice = rest.slice(idx * chunkSize, (idx + 1) * chunkSize);
    for (let i = 0; i < slice.length; i += 2) {
      const pair = slice.slice(i, i + 2).join(" ");
      sections[idx + 1].paragraphs.push(
        i === 0 ? pair : `${connectors[(idx + i) % connectors.length]} ${pair}`
      );
    }
    if (sections[idx + 1].paragraphs.length === 0) {
      sections[idx + 1].paragraphs.push(
        `In games like this across ${comp}, the margin between taking control and inviting chaos comes down to decision speed in midfield and keeping calm heads when legs get heavy.`
      );
    }
  });

  const closers = [
    {
      heading: "Why supporters should stay balanced",
      body: `Football online moves at a hundred miles an hour, and I get the emotion because I live every kick right alongside you. Still, step back and judge ${side} on repeatability: how consistently we progress the ball cleanly under a press, how smartly we manage momentum right after big moments, and how bravely our key leaders ask for the ball when things get tight.`,
    },
    {
      heading: "Final word before the next matchday",
      body: `That is how I saw it honestly, without agenda or exaggeration. Drop your own perspective below on where you agreed with me or saw something different on your rewatch — let us keep building real, thoughtful football talk together.`,
    },
  ];

  let cIdx = 0;
  const wordCountNow = () =>
    sections
      .flatMap((s) => [s.heading, ...s.paragraphs])
      .join(" ")
      .trim()
      .split(/\s+/).length;

  while (wordCountNow() < targetWords && cIdx < closers.length) {
    sections.push({
      heading: closers[cIdx].heading,
      paragraphs: [closers[cIdx].body],
    });
    cIdx += 1;
  }

  let guard = 0;
  while (wordCountNow() < targetWords && guard < 8) {
    const line =
      rest[guard % Math.max(1, rest.length)] ||
      `Every detail around ${headline} tells us something important about where ${side} stand right now.`;
    sections[1 + (guard % (sections.length - 1))].paragraphs.push(
      `Coming back to what stood out in the clip — "${line.replace(/"/g, "'")}" — those moments separate teams that merely look bright in flashes from teams built to win consistently over a demanding campaign.`
    );
    guard += 1;
  }

  const bodyText = sections
    .map((s) => `## ${s.heading}\n\n${s.paragraphs.join("\n\n")}`)
    .join("\n\n");

  return {
    headline,
    summary: deriveSummaryFromBody(bodyText),
    bodyText,
    engineUsed: "Kombo Transcript Editorial Structurer (Offline Fallback)",
  };
}

export async function POST(request: Request) {
  const idToken = extractBearerToken(request);
  if (!idToken) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  const user = await verifyFirebaseIdToken(idToken);
  if (!user) {
    return NextResponse.json({ error: "Invalid or expired session." }, { status: 401 });
  }

  let body: {
    transcript?: string;
    title?: string;
    headline?: string;
    matchLabel?: string;
    club?: string;
    competition?: string;
    folders?: string[];
    targetMinutes?: number;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const transcript = (body.transcript || "").trim();
  const title = (body.headline || body.title || "").trim();
  const club =
    (body.club || (Array.isArray(body.folders) ? body.folders.join(" • ") : "") || "").trim();
  const matchLabel = (body.matchLabel || body.competition || "").trim();

  if (transcript.length < 15 && title.length < 4) {
    return NextResponse.json(
      {
        error:
          "Please transcribe Kombo's video speech or add a video headline first before generating the article.",
      },
      { status: 400 }
    );
  }

  const targetMinutes = clampMinutes(body.targetMinutes);

  const aiResult =
    (await generateProfessionalKomboArticle({
      transcript,
      title,
      club,
      matchLabel,
      targetMinutes,
    })) ||
    buildStructuredPovFallback({
      transcript,
      title,
      club,
      matchLabel,
      targetMinutes,
    });

  const wordCount = aiResult.bodyText.trim().split(/\s+/).filter(Boolean).length;
  const readMinutes = Math.max(6, Math.min(15, Math.ceil(wordCount / 210)));

  return NextResponse.json({
    headline: aiResult.headline,
    summary: aiResult.summary,
    bodyText: aiResult.bodyText,
    article: aiResult.bodyText,
    wordCount,
    readMinutes,
    engineUsed: aiResult.engineUsed,
    provider: aiResult.engineUsed,
  });
}
