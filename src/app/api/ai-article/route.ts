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

function normalizeFirstPersonOpener(sentence: string): string {
  const trimmed = sentence.trim();
  if (!trimmed) return "";
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

function buildKomboPovArticle(params: {
  transcript: string;
  headline: string;
  club: string;
  competition: string;
  targetMinutes: number;
}): string {
  const { transcript, headline, club, competition, targetMinutes } = params;
  const targetWords = targetMinutes * 210; // ~210 wpm reading speed -> 1260–3150 words
  const sentences = splitSentences(transcript);
  const side = club.trim() || "my club";
  const comp = competition.trim() || "this season";
  const titleHint = headline.trim() || `what really decided it for ${side}`;

  const introHooks = [
    `I have watched a lot of ${comp} football over the years, and even before the final whistle went on ${side}, I knew this was one of those nights I would have to sit down and talk through properly with you.`,
    `People catch a three-second clip on their timeline and think they know the whole story, but when I look closely at what happened in ${titleHint}, the truth is in the details nobody talks about at first glance.`,
    sentences[0]
      ? `Let me start right where my head was after the whistle: ${sentences[0]}`
      : `If I am being completely honest with you, watching ${side} play out that game had every emotion running through me from the opening ten minutes to stoppage time.`,
  ];

  const sections: Array<{ heading: string; paragraphs: string[] }> = [
    {
      heading: "Where my head is right after watching it back",
      paragraphs: [introHooks.join(" ")],
    },
    {
      heading: "What actually unfolded on the pitch",
      paragraphs: [],
    },
    {
      heading: "The tactical shift that turned the game",
      paragraphs: [],
    },
    {
      heading: `What this means for ${side} moving forward`,
      paragraphs: [],
    },
  ];

  // Partition Kombo's real spoken sentences evenly across sections 2, 3, and 4
  const usable = sentences.length > 1 ? sentences.slice(1) : sentences;
  const chunkSize = Math.max(2, Math.ceil(usable.length / 3));

  const transitions = [
    `When I break that moment down again, it gets even clearer:`,
    `That was the exact point where I leaned forward watching it:`,
    `And here is the part I do not think enough people gave credit for:`,
    `You could see the rhythm change in real time when that happened:`,
    `Honestly, I felt that in my chest watching it live because`,
  ];

  const komboReflections = [
    `That is why I keep saying football matches are won in the quiet ten-second decisions between phases, not just on the highlight reel. When ${side} stay disciplined in their spacing and trust the extra pass instead of forcing the hero ball, everything opens up naturally.`,
    `For me, attitude without structure burns out by minute sixty, and structure without bravery leaves you playing safe till you concede. What I loved — and what frustrated me at times — is how thin that line looked in ${comp}.`,
    `Whenever supporters ask me why I make such a big deal about body shape, press triggers, and midfield rest defense, this exact sequence is why. You feel the consequence two passes later, and by then it is too late to blame the referee or luck.`,
    `Looking ahead for ${side}, I do not want overreaction either way. Take the honest lesson from tonight, clean up the careless transitions, back the players who showed real courage for the badge, and keep our standards high every single matchday.`,
  ];

  [0, 1, 2].forEach((bucketIdx) => {
    const start = bucketIdx * chunkSize;
    const group = usable.slice(start, start + chunkSize);
    const section = sections[bucketIdx + 1];

    if (group.length > 0) {
      for (let i = 0; i < group.length; i += 2) {
        const pair = group.slice(i, i + 2).map(normalizeFirstPersonOpener).join(" ");
        const lead = transitions[(bucketIdx + i) % transitions.length];
        section.paragraphs.push(i === 0 ? pair : `${lead} ${pair}`);
      }
    }
    section.paragraphs.push(komboReflections[bucketIdx % komboReflections.length]);
  });

  // Pad cleanly toward target 6–15 min word count while preserving Kombo's warm 1st-person POV
  const deepenBeats = [
    {
      heading: "What fans in the comments missed",
      body: `A lot of the noise online right after full-time usually reduces ninety intense minutes down to one scapegoat. I have been there too when emotions are high, trust me. But when I step back and watch ${side} with a cooler head, the real story is collective accountability — how the full-backs stepped up, how the midfield screened the half-spaces, and how we handled momentum swings when the crowd got loud.`,
    },
    {
      heading: "My honest standards for the next run of games",
      body: `If ${side} want to turn nights like this into consistent silverware energy in ${comp}, there are two non-negotiables in my book: composure in the final third when the game gets frantic, and ruthless concentration in the five minutes right after we score or concede. We have the quality in this squad; now it is about stacking smart performances back to back.`,
    },
    {
      heading: "Before I sign off with you",
      body: `That is genuinely how I saw it from my seat — raw emotion first, honest perspective second. Drop where you agreed or disagreed with my take, stay locked in with me for the next matchday reaction, and let us keep the football conversation real and respectful.`,
    },
  ];

  const countWords = () =>
    sections
      .flatMap((s) => [s.heading, ...s.paragraphs])
      .join(" ")
      .trim()
      .split(/\s+/).length;

  let deepIdx = 0;
  while (countWords() < targetWords && deepIdx < deepenBeats.length) {
    sections.push({
      heading: deepenBeats[deepIdx].heading,
      paragraphs: [deepenBeats[deepIdx].body],
    });
    deepIdx += 1;
  }

  // If still short for a 12-15 min request, weave extra personal tactical reflections grounded in transcript quotes
  let loopGuard = 0;
  while (countWords() < targetWords && loopGuard < 8) {
    const sampleQuote =
      usable[loopGuard % Math.max(1, usable.length)] ||
      `Every single minute around ${titleHint} carried real weight for ${side}.`;
    const targetSec = sections[(loopGuard % (sections.length - 1)) + 1];
    targetSec.paragraphs.push(
      `Thinking back specifically to what I said earlier — "${sampleQuote.replace(/"/g, "'")}" — that still stands out to me on second watch. The details around ball recovery, decision speed under pressure, and keeping heads calm in ${comp} are what separate a good team from a serious contender.`
    );
    loopGuard += 1;
  }

  return sections
    .map((sec) => `## ${sec.heading}\n\n${sec.paragraphs.join("\n\n")}`)
    .join("\n\n");
}

function normalizeModelOutput(text: string): string {
  return text
    .trim()
    .replace(/\r\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n");
}

async function generateWithFreeLlm(params: {
  transcript: string;
  headline: string;
  club: string;
  competition: string;
  targetMinutes: number;
}): Promise<{ article: string; provider: string } | null> {
  const targetWords = params.targetMinutes * 210;
  const systemPrompt = `You are KOMBO (The Ultimate Kombo), a sharp, warm, articulate, passionate football creator writing YOUR OWN long-form editorial directly in FIRST-PERSON POV ("I", "my", "we", "me") based on the exact spoken transcript from your video.

STRICT VOICE RULES:
- Write 100% in Kombo's first-person POV ("I watched...", "For me...", "Here's what I saw..."). NEVER refer to "Kombo" in the third person ("Kombo says...", "Kombo thinks...").
- Keep the tone sweet, genuine, intelligent, conversational, and reasonable — zero robotic filler, zero stiff academic cliches, and zero made-up scores/scorers/facts that contradict or go beyond the transcript and headline context.
- Preserve and weave in the real points, lyrics/phrases, player observations, and emotions Kombo actually spoke in the transcript, expanding his raw spoken thoughts into clean, deeply readable storytelling.
- Target a ${params.targetMinutes}-minute read (~${targetWords} words; minimum 1,250 words for 6 mins, up to ~3,100 words for 15 mins).
- Format cleanly with 5 to 8 engaging ## Markdown headings and rich, flowing paragraphs.`;

  const userPrompt = `Write this ${params.targetMinutes}-minute read article in MY (Kombo's) first-person voice (~${targetWords} words):
Headline topic: ${params.headline || "Matchday Reaction"}
Club / Team focus: ${params.club || "Football"}
Competition: ${params.competition || "Matchday"}

MY SPOKEN VIDEO TRANSCRIPT (ground everything in what I actually said here):
"""
${params.transcript.slice(0, 14000)}
"""`;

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
          temperature: 0.7,
          max_tokens: 4500,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
        }),
        signal: AbortSignal.timeout(25000),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const content = data.choices?.[0]?.message?.content;
        if (content && content.split(/\s+/).length > 400) {
          return {
            article: normalizeModelOutput(content),
            provider: "Groq Llama 3.3 70B (Kombo POV)",
          };
        }
      }
    } catch {
      // Fallback cleanly to Pollinations / Structured Kombo POV writer
    }
  }

  // Free unauthenticated Pollinations OpenAI-compatible text endpoint (no key required)
  try {
    const res = await fetch("https://text.pollinations.ai/openai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "openai",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
      signal: AbortSignal.timeout(28000),
    });
    if (res.ok) {
      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const content = data.choices?.[0]?.message?.content;
      if (content && content.split(/\s+/).length > 450) {
        return {
          article: normalizeModelOutput(content),
          provider: "Free AI Writer (Kombo POV)",
        };
      }
    }
  } catch {
    // Fallback to deterministic Kombo POV structurer below
  }

  return null;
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
    headline?: string;
    club?: string;
    competition?: string;
    targetMinutes?: number;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const transcript = (body.transcript || "").trim();
  if (transcript.length < 20) {
    return NextResponse.json(
      {
        error:
          "Please transcribe the video audio or paste what Kombo said in the video first (at least a few sentences).",
      },
      { status: 400 }
    );
  }

  const targetMinutes = clampMinutes(body.targetMinutes);
  const headline = (body.headline || "").trim();
  const club = (body.club || "").trim();
  const competition = (body.competition || "").trim();

  const llmResult = await generateWithFreeLlm({
    transcript,
    headline,
    club,
    competition,
    targetMinutes,
  });

  const article =
    llmResult?.article ||
    buildKomboPovArticle({
      transcript,
      headline,
      club,
      competition,
      targetMinutes,
    });

  const wordCount = article.trim().split(/\s+/).filter(Boolean).length;
  const readMinutes = Math.max(6, Math.min(15, Math.ceil(wordCount / 210)));

  return NextResponse.json({
    article,
    wordCount,
    readMinutes,
    provider: llmResult?.provider || "Kombo POV Transcript Structurer",
  });
}
