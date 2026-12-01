import { NextResponse } from "next/server";
import { extractBearerToken } from "@/lib/firestore-rest";
import { polishTranscriptDraft } from "@/lib/youtube";

interface AiArticleInput {
  transcript: string;
  title: string;
  matchLabel: string;
  folders: string[];
  targetMinutes: number;
}

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function buildSynthesizedLongFormArticle(input: AiArticleInput): {
  headline: string;
  summary: string;
  bodyText: string;
} {
  const cleanedTranscript = polishTranscriptDraft(input.transcript);
  const transcriptParagraphs = cleanedTranscript
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const primaryTeam = input.folders[0] || "The Side";
  const contextClubs = input.folders.join(", ") || "Top-Flight Football";
  const matchTag = input.matchLabel || "Matchday Breakdown";
  const safeTitle = input.title || `${primaryTeam} Full-Time Verdict`;

  const targetWords = Math.max(6, Math.min(15, input.targetMinutes)) * 185;

  const quoteOne =
    transcriptParagraphs[0] ||
    `${safeTitle} captured the immediate pulse of a high-stakes ${matchTag} contest where momentum shifted on small tactical margins.`;
  const quoteTwo =
    transcriptParagraphs[1] ||
    transcriptParagraphs[0] ||
    `Watching the decisive passages unfold live, the gap between control on paper and composure in the final third told the whole story.`;
  const quoteThree =
    transcriptParagraphs[2] ||
    transcriptParagraphs[0] ||
    `Every decision from the touchline—from pressing triggers to late substitutions—decided who walked away with belief and who left searching for answers.`;

  const sections: string[] = [
    `Opening Whistle: Why ${safeTitle} Hit Different\n\nWhen the final whistle blew on ${matchTag}, Ultimate Kombo's immediate reaction did not waste time on polite clichés. Reflecting on ${contextClubs}, the mood was electric and raw from the very first sentence: "${quoteOne}" That opening instinct set the tone for an unforgettable footballing post-mortem that stretches far beyond ninety minutes.`,

    `The First Half Pulse & Tactical Chess Match\n\nLong before late drama hijacked every timeline, the tactical groundwork was already shifting beneath both sides. ${primaryTeam} approached the opening phase with clear structural intent—testing spacing between the lines, probing wide channels, and forcing midfield pivots to make split-second decisions under pressure. As Kombo emphasized in his breakdown: "${quoteTwo}" Those moments rarely look decisive in isolation on a stats sheet, yet live viewers could feel the pressure building wave after wave.`,

    `Inside Kombo's Live Reaction: Emotion Meets Football IQ\n\nWhat separates Kombo's matchday perspective from generic studio commentary is the bridge between supporter emotion and sharp game reading. Reacting in real time without a teleprompter, every momentum swing triggered an immediate tactical callout: "${quoteThree}" When a side loses shape for even five minutes at this level, elite opponents punish hesitation—and that razor-thin margin is exactly where modern fixtures are won or lost.`,
  ];

  // Include every remaining spoken paragraph cleanly so nothing the user pasted is lost
  if (transcriptParagraphs.length > 3) {
    sections.push(
      `Direct From The Reaction Audio: Key Spoken Points\n\n${transcriptParagraphs
        .slice(3)
        .join("\n\n")}`
    );
  }

  const deepDivePool = [
    `Midfield Control, Pressing Triggers & Transition Risk\n\nAcross ${matchTag}, the decisive battleground sat squarely inside the central third. Whenever ${primaryTeam} stepped their defensive line five yards higher to compress space, the reward was instant counter-pressing turnovers—but the cost was exposure in behind whenever a first challenge was bypassed. Modern elite football demands bravery in possession without naivety out of it. Coaches talk endlessly about "rest defense," yet under stadium lights and roaring pressure, tired legs test every tactical principle.`,

    `Managerial Decisions, Substitutions & Game Management\n\nMatchdays of this weight are rarely decided solely by starting elevens. Around the hour mark, bench management becomes a test of nerve as much as tactical imagination. Does a manager shut down the wide half-spaces to protect rhythm, or inject fresh direct pace to tilt the pitch downhill? Kombo's reaction highlighted how timing changes everything: waiting ten minutes too long turns controlled superiority into frantic survival mode, whereas bold early tweaks turn passive watchers into match-winners.`,

    `Player Mentality & Big-Game Composure\n\nTechnique opens doors, but big-night mentality keeps them open when legs feel like lead. Around ${contextClubs}, supporters demand players who demand the ball when the crowd tightens and every touch is scrutinized frame by frame online. You can see within ten seconds who wants responsibility in stoppage time. Champions do not merely survive chaotic spells; they manipulate the tempo, win tactical fouls at the right moments, and sense when an opponent's back four is cracking.`,

    `The Social Media Fallout & Banter Factor\n\nWithin seconds of full-time, clips across TikTok, X, and YouTube exploded into thousands of debates among rival fanbases. Football is no longer just watched on Sunday afternoon—it is relived instantly, clipped, debated, and argued across every group chat from Lagos to London, Madrid, and Paris. For supporters following ${contextClubs}, nights like this become permanent reference points for the entire season's narrative.`,

    `Refereeing, Marginal Calls & Stoppage-Time Nerves\n\nEvery tight contest leaves fans dissecting fifty-fifty challenges, tactical fouls, and stoppage-time clock management. While officials carry the toughest job on the grass, rhythm disruptions and delayed decisions inevitably raise the emotional temperature inside the stadium. Kombo's live lens captured that tension unfiltered—showing why fans care so deeply when a single whistle reshapes weeks of preparation.`,

    `Long-Term Season Implications & What Comes Next\n\nLooking past the immediate adrenaline, the bigger question for ${primaryTeam} is sustainability across a congested calendar. Heavy legs, travel turnarounds, and relentless scrutiny leave zero margin for complacency heading into the next run of fixtures. If the intensity shown in key phases of this match becomes a weekly baseline rather than an occasional emotional spike, the ceiling rises dramatically.`,

    `Kombo's Final Verdict\n\nStrip away the noise and ${safeTitle} comes down to belief, bravery, and execution in decisive seconds. Whether you watched Kombo's reaction clip live on TikTok, caught the clip on X, or followed the full breakdown here on the desk, one takeaway stands above the rest: nights like this are why football owns our weekends. Lock in for the next matchday—because the story of ${contextClubs} is only getting louder.`,
  ];

  let bodyText = sections.join("\n\n");
  let poolIndex = 0;

  while (countWords(bodyText) < targetWords && poolIndex < deepDivePool.length) {
    bodyText = `${bodyText}\n\n${deepDivePool[poolIndex]}`;
    poolIndex++;
  }

  // If user requested a full 14–15 min essay (~2,700+ words) and pool finished, add numbered tactical focus points tailored to their folders & title
  let extraNum = 1;
  while (countWords(bodyText) < targetWords && extraNum <= 10) {
    const teamTag = input.folders[(extraNum - 1) % Math.max(1, input.folders.length)] || primaryTeam;
    bodyText = `${bodyText}\n\nDeep-Dive Lens #${extraNum}: ${teamTag} Heading Into The Next Phase\n\nFocusing specifically on ${teamTag} within ${matchTag}, analysts and supporters alike will circle key performance markers from this performance: spacing between full-backs and wingers during build-up, defensive recovery sprints after turnover moments, and final-third decision speed under pressure. In Kombo's own words during the reaction ("${quoteOne.slice(0, 140)}..."), the margin between a memorable triumph and a frustrating post-match inquest comes down to repeatable habits on the training pitch before kickoff ever arrives. Expect rival managers to study this game tape closely ahead of the upcoming matchday cycle, forcing ${teamTag} to evolve their solutions rather than relying on surprise factor alone.`;
    extraNum++;
  }

  const headline = safeTitle.length > 10
    ? `${safeTitle.replace(/!+$/, "")}: Kombo's Complete ${input.targetMinutes}-Minute Matchday Breakdown`
    : `${primaryTeam} Full-Time Verdict: Inside Kombo's Deep-Dive Breakdown`;

  const summary =
    transcriptParagraphs[0]?.slice(0, 185) ||
    `Kombo's complete ${input.targetMinutes}-minute editorial breakdown covering ${contextClubs} from full-time emotion to tactical verdicts.`;

  return { headline, summary, bodyText };
}

async function tryFreePollinationsAi(input: AiArticleInput): Promise<string | null> {
  const targetWords = input.targetMinutes * 185;
  const prompt = [
    `You are the senior football journalist writing for Obi Kevin Nduka ("Ultimate Kombo").`,
    `Write a structured, engaging, long-form football article of approximately ${targetWords} words (${input.targetMinutes} minute read).`,
    `Topic/Video Title: ${input.title}`,
    `Match Tag: ${input.matchLabel}`,
    `Clubs/Countries/Topics: ${input.folders.join(", ")}`,
    `Kombo's Spoken Video Transcript / Notes:`,
    input.transcript || "(No spoken transcript provided; base strictly on the title, match tag, and teams above without inventing fake match scores.)",
    ``,
    `Formatting rules:`,
    `- First line: HEADLINE: <compelling editorial headline>`,
    `- Second line: SUMMARY: <concise 2-sentence hook>`,
    `- Then separate body paragraphs with blank lines (no markdown bullet lists, clean editorial prose + short section headers).`,
    `- Include direct references/quotes from Kombo's transcript where provided.`,
  ].join("\n");

  // Optional free Groq key if user ever adds GROQ_API_KEY in .env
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
          messages: [{ role: "user", content: prompt }],
          temperature: 0.7,
        }),
        signal: AbortSignal.timeout(20000),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const content = data.choices?.[0]?.message?.content?.trim();
        if (content && countWords(content) > 400) return content;
      }
    } catch {
      // fall through cleanly to free Pollinations / synthesizer
    }
  }

  // Zero-key free Pollinations AI endpoint
  try {
    const res = await fetch("https://text.pollinations.ai/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messages: [
          {
            role: "system",
            content:
              "You write vivid, accurate long-form football journalism from creator matchday reaction transcripts.",
          },
          { role: "user", content: prompt },
        ],
        model: "openai",
      }),
      signal: AbortSignal.timeout(18000),
    });
    if (res.ok) {
      const text = (await res.text()).trim();
      if (text && countWords(text) > 350 && !text.startsWith("<!DOCTYPE")) {
        return text;
      }
    }
  } catch {
    // Graceful fallback to Kombo intelligent synthesizer
  }

  return null;
}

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
    const targetMinutes = Math.max(6, Math.min(15, Number(body.targetMinutes || 8)));
    const input: AiArticleInput = {
      transcript: String(body.transcript || ""),
      title: String(body.title || ""),
      matchLabel: String(body.matchLabel || "Matchday Reaction"),
      folders: Array.isArray(body.folders) ? body.folders.map(String) : [],
      targetMinutes,
    };

    if (!input.transcript.trim() && !input.title.trim()) {
      return NextResponse.json(
        { error: "Add a video title or spoken transcript first so the AI writer has source context." },
        { status: 400 }
      );
    }

    const aiRaw = await tryFreePollinationsAi(input);
    const synthesized = buildSynthesizedLongFormArticle(input);

    let headline = synthesized.headline;
    let summary = synthesized.summary;
    let bodyText = synthesized.bodyText;
    let engineUsed = "Kombo Intelligent Long-Form Synthesizer (Free)";

    if (aiRaw) {
      const lines = aiRaw.split("\n");
      const hLine = lines.find((l) => /^HEADLINE:/i.test(l.trim()));
      const sLine = lines.find((l) => /^SUMMARY:/i.test(l.trim()));

      if (hLine) headline = hLine.replace(/^HEADLINE:\s*/i, "").trim();
      if (sLine) summary = sLine.replace(/^SUMMARY:\s*/i, "").trim();

      const cleanedAiBody = lines
        .filter((l) => l !== hLine && l !== sLine)
        .join("\n")
        .trim();

      if (countWords(cleanedAiBody) >= 400) {
        const minTargetWords = targetMinutes * 175;
        // If external free LLM produced good core prose but shorter than 6–15 min target, seamlessly extend with synthesized tactical lenses
        if (countWords(cleanedAiBody) < minTargetWords) {
          const extraParagraphs = synthesized.bodyText
            .split(/\n{2,}/)
            .slice(3);
          let combined = cleanedAiBody;
          for (const para of extraParagraphs) {
            if (countWords(combined) >= targetMinutes * 185) break;
            combined = `${combined}\n\n${para}`;
          }
          bodyText = combined;
        } else {
          bodyText = cleanedAiBody;
        }
        engineUsed = "Free AI LLM + Kombo Editorial Long-Form Engine";
      }
    }

    const wordCount = countWords(bodyText);
    const readMinutes = Math.max(6, Math.min(15, Math.round(wordCount / 180)));

    return NextResponse.json({
      headline,
      summary,
      bodyText,
      wordCount,
      readMinutes,
      engineUsed,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "AI article generation failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
