"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play, RotateCcw, Square, Volume2 } from "lucide-react";

interface ArticleAudioPlayerProps {
  title?: string;
  text: string;
  compact?: boolean;
  label?: string;
}

function splitSpeechChunks(raw: string): string[] {
  const blocks = raw
    .split(/\n{2,}/)
    .map((b) => b.replace(/^#+\s*/gm, "").trim())
    .filter(Boolean);

  const chunks: string[] = [];
  for (const block of blocks) {
    if (block.length <= 260) {
      chunks.push(block);
    } else {
      const sentences = block.match(/[^.!?]+[.!?]+/g) || [block];
      let current = "";
      for (const s of sentences) {
        if ((current + " " + s).trim().length > 260 && current) {
          chunks.push(current.trim());
          current = s;
        } else {
          current = (current + " " + s).trim();
        }
      }
      if (current) chunks.push(current.trim());
    }
  }
  return chunks;
}

export function ArticleAudioPlayer({
  title,
  text,
  compact = false,
  label = "Free TTS Audio Narration",
}: ArticleAudioPlayerProps) {
  const chunks = useMemo(() => {
    const body = splitSpeechChunks(text);
    return title?.trim() ? [title.trim(), ...body] : body;
  }, [title, text]);

  const [speaking, setSpeaking] = useState(false);
  const [paused, setPaused] = useState(false);
  const [chunkIndex, setChunkIndex] = useState(0);
  const [rate, setRate] = useState(1.0);
  const [unsupported, setUnsupported] = useState(false);

  const cancelledRef = useRef(false);
  const indexRef = useRef(0);

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        cancelledRef.current = true;
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const speakChunkAt = (idx: number, playbackRate: number) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setUnsupported(true);
      return;
    }

    if (idx >= chunks.length) {
      setSpeaking(false);
      setPaused(false);
      setChunkIndex(0);
      indexRef.current = 0;
      return;
    }

    const utterance = new SpeechSynthesisUtterance(chunks[idx]);
    utterance.rate = playbackRate;
    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find(
        (v) =>
          v.lang.startsWith("en") &&
          (v.name.includes("Natural") ||
            v.name.includes("Google") ||
            v.name.includes("Daniel"))
      ) || voices.find((v) => v.lang.startsWith("en"));

    if (preferred) {
      utterance.voice = preferred;
    }

    indexRef.current = idx;
    setChunkIndex(idx);

    utterance.onend = () => {
      if (!cancelledRef.current) {
        speakChunkAt(idx + 1, playbackRate);
      }
    };
    utterance.onerror = () => {
      if (!cancelledRef.current) {
        setSpeaking(false);
        setPaused(false);
      }
    };

    window.speechSynthesis.speak(utterance);
  };

  const handlePlayPause = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setUnsupported(true);
      return;
    }
    if (chunks.length === 0) return;

    if (speaking && !paused) {
      window.speechSynthesis.pause();
      setPaused(true);
      return;
    }

    if (speaking && paused) {
      window.speechSynthesis.resume();
      setPaused(false);
      return;
    }

    cancelledRef.current = false;
    window.speechSynthesis.cancel();
    setSpeaking(true);
    setPaused(false);
    speakChunkAt(chunkIndex < chunks.length ? chunkIndex : 0, rate);
  };

  const handleStop = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    cancelledRef.current = true;
    window.speechSynthesis.cancel();
    setSpeaking(false);
    setPaused(false);
    setChunkIndex(0);
    indexRef.current = 0;
  };

  const handleRestart = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    cancelledRef.current = true;
    window.speechSynthesis.cancel();
    setTimeout(() => {
      cancelledRef.current = false;
      setSpeaking(true);
      setPaused(false);
      speakChunkAt(0, rate);
    }, 60);
  };

  const handleRateChange = (nextRate: number) => {
    setRate(nextRate);
    if (speaking) {
      const currentIdx = indexRef.current;
      cancelledRef.current = true;
      window.speechSynthesis.cancel();
      setTimeout(() => {
        cancelledRef.current = false;
        setPaused(false);
        speakChunkAt(currentIdx, nextRate);
      }, 60);
    }
  };

  const progressPct =
    chunks.length > 0 ? Math.min(100, Math.round(((chunkIndex + 1) / chunks.length) * 100)) : 0;

  if (unsupported) {
    return (
      <div className="rounded-lg border border-[#d8d8e0] bg-[#f6f6f8] px-3.5 py-2.5 text-xs text-[#6e6e77]">
        Browser speech synthesis is unavailable in this environment.
      </div>
    );
  }

  return (
    <div
      className={`rounded-lg border border-[#d8d8e0] bg-[#f6f6f8] ${
        compact ? "p-3" : "p-4"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#7c3aed] text-white">
            <Volume2 className="h-4 w-4" />
          </div>
          <div>
            <p className="text-xs font-bold text-[#0d0d0f]">{label}</p>
            <p className="text-[11px] text-[#6e6e77]">
              {speaking
                ? paused
                  ? `Paused · Part ${chunkIndex + 1} of ${chunks.length}`
                  : `Speaking part ${chunkIndex + 1} of ${chunks.length}`
                : `${chunks.length} spoken segments · Ready`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={chunks.length === 0}
            onClick={handlePlayPause}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#0d0d0f] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#7c3aed] disabled:opacity-40"
          >
            {speaking && !paused ? (
              <>
                <Pause className="h-3.5 w-3.5" />
                Pause
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 fill-current" />
                {paused ? "Resume" : "Listen"}
              </>
            )}
          </button>

          {speaking && (
            <>
              <button
                type="button"
                onClick={handleRestart}
                title="Restart narration"
                className="rounded-md border border-[#d8d8e0] bg-white p-1.5 text-[#0d0d0f] hover:border-[#7c3aed]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={handleStop}
                title="Stop narration"
                className="rounded-md border border-[#d8d8e0] bg-white p-1.5 text-[#0d0d0f] hover:border-red-400 hover:text-red-600"
              >
                <Square className="h-3.5 w-3.5" />
              </button>
            </>
          )}

          <select
            value={rate}
            onChange={(e) => handleRateChange(Number(e.target.value))}
            aria-label="Narration speed"
            className="rounded-md border border-[#d8d8e0] bg-white px-2 py-1.5 text-[11px] font-semibold text-[#0d0d0f]"
          >
            <option value={0.9}>0.9x</option>
            <option value={1}>1.0x</option>
            <option value={1.15}>1.15x</option>
            <option value={1.3}>1.3x</option>
          </select>
        </div>
      </div>

      {speaking && (
        <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-sm bg-[#e5e5ea]">
          <div
            className="h-full bg-[#7c3aed] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      )}
    </div>
  );
}
