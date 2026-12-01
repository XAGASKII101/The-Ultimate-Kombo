"use client";

import { polishTranscriptDraft } from "./youtube";

interface WhisperChunk {
  text?: string;
}

interface WhisperOutput {
  text?: string;
  chunks?: WhisperChunk[];
}

type AsrPipeline = (
  audio: Float32Array,
  options?: {
    chunk_length_s?: number;
    stride_length_s?: number;
    return_timestamps?: boolean;
  }
) => Promise<WhisperOutput>;

let cachedPipelinePromise: Promise<AsrPipeline> | null = null;

async function getBrowserWhisperPipeline(
  onProgress?: (status: string) => void
): Promise<AsrPipeline> {
  if (!cachedPipelinePromise) {
    cachedPipelinePromise = (async () => {
      onProgress?.("Loading free Whisper speech AI model (one-time ~40MB download)...");
      // Load via runtime URL import so Next.js/Turbopack never tries to bundle native onnxruntime-node
      const dynamicImport = new Function("u", "return import(u)") as (
        url: string
      ) => Promise<{
        env: { allowLocalModels: boolean };
        pipeline: (
          task: string,
          model: string,
          opts?: {
            progress_callback?: (info: {
              status?: string;
              progress?: number;
              file?: string;
            }) => void;
          }
        ) => Promise<AsrPipeline>;
      }>;

      const { env, pipeline } = await dynamicImport(
        "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.4.0/dist/transformers.min.js"
      );
      env.allowLocalModels = false;

      const asr = await pipeline(
        "automatic-speech-recognition",
        "Xenova/whisper-tiny.en",
        {
          progress_callback: (info) => {
            if (typeof info.progress === "number") {
              onProgress?.(
                `Loading Whisper speech AI... ${Math.round(info.progress)}%`
              );
            }
          },
        }
      );
      return asr;
    })().catch((err) => {
      cachedPipelinePromise = null;
      throw err;
    });
  }
  return cachedPipelinePromise;
}

async function decodeMediaTo16kMono(
  blob: Blob,
  onProgress?: (status: string) => void
): Promise<Float32Array> {
  onProgress?.("Decoding video audio track...");
  const arrayBuffer = await blob.arrayBuffer();
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext })
      .webkitAudioContext;

  const audioCtx = new AudioCtx();
  try {
    const decoded = await audioCtx.decodeAudioData(arrayBuffer);
    const targetSampleRate = 16000;
    const totalSamples = Math.ceil(decoded.duration * targetSampleRate);
    if (totalSamples <= 0) {
      throw new Error("The video appears to have an empty audio track.");
    }

    const offlineCtx = new OfflineAudioContext(
      1,
      totalSamples,
      targetSampleRate
    );
    const source = offlineCtx.createBufferSource();
    source.buffer = decoded;
    source.connect(offlineCtx.destination);
    source.start(0);
    const rendered = await offlineCtx.startRendering();
    return rendered.getChannelData(0);
  } finally {
    await audioCtx.close().catch(() => undefined);
  }
}

/**
 * Decodes any video or audio Blob/File completely inside the user's browser
 * and runs Xenova/whisper-tiny.en (100% free, zero API key) to transcribe
 * every spoken word.
 */
export async function transcribeMediaBlobInBrowser(
  blob: Blob,
  onProgress?: (status: string) => void
): Promise<string> {
  const pcm16k = await decodeMediaTo16kMono(blob, onProgress);
  const asr = await getBrowserWhisperPipeline(onProgress);

  const minutes = Math.max(1, Math.round(pcm16k.length / 16000 / 60));
  onProgress?.(
    `Transcribing everything Kombo said (~${minutes} min of audio)... please wait.`
  );

  const output = await asr(pcm16k, {
    chunk_length_s: 30,
    stride_length_s: 5,
    return_timestamps: true,
  });

  const rawText =
    output.text?.trim() ||
    output.chunks
      ?.map((c) => c.text || "")
      .join(" ")
      .trim() ||
    "";

  if (!rawText) {
    throw new Error("No clear speech could be detected in this audio track.");
  }

  return polishTranscriptDraft(rawText);
}
