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
      onProgress?.(
        "Loading free Whisper speech AI model (first run downloads weights, then caches locally)..."
      );
      const dynamicImport = new Function("u", "return import(u)") as (
        url: string
      ) => Promise<{
        env: {
          allowLocalModels: boolean;
          useBrowserCache: boolean;
          backends?: {
            onnx?: {
              wasm?: {
                numThreads?: number;
                proxy?: boolean;
                wasmPaths?: string;
              };
            };
          };
        };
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
      env.useBrowserCache = true;
      // Ensure ONNX WASM loads directly from CDN without needing COOP/COEP headers or relative URLs
      if (env.backends?.onnx?.wasm) {
        env.backends.onnx.wasm.numThreads = 1;
        env.backends.onnx.wasm.proxy = false;
        env.backends.onnx.wasm.wasmPaths =
          "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.4.0/dist/";
      }

      const loadModel = async (modelId: string) =>
        pipeline("automatic-speech-recognition", modelId, {
          progress_callback: (info) => {
            if (typeof info.progress === "number") {
              onProgress?.(
                `Loading Whisper speech AI (${modelId.split("/")[1]})... ${Math.round(info.progress)}%`
              );
            }
          },
        });

      try {
        // whisper-base.en gives markedly better accuracy on names & accents
        return await loadModel("Xenova/whisper-base.en");
      } catch {
        onProgress?.("Switching to lightweight Whisper Tiny speech model...");
        return await loadModel("Xenova/whisper-tiny.en");
      }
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
  onProgress?.("Decoding video audio track to 16kHz PCM...");
  const arrayBuffer = await blob.arrayBuffer();
  if (arrayBuffer.byteLength === 0) {
    throw new Error("Downloaded media file was empty (0 bytes).");
  }

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext })
      .webkitAudioContext;

  const audioCtx = new AudioCtx();
  try {
    const decoded = await audioCtx.decodeAudioData(arrayBuffer.slice(0));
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
 * and runs Xenova/whisper-base.en (fallback: tiny.en) for word-for-word speech transcription.
 */
export async function transcribeMediaBlobInBrowser(
  blob: Blob,
  onProgress?: (status: string) => void
): Promise<string> {
  const pcm16k = await decodeMediaTo16kMono(blob, onProgress);
  const asr = await getBrowserWhisperPipeline(onProgress);

  const secs = Math.max(1, Math.round(pcm16k.length / 16000));
  const durationLabel =
    secs >= 60 ? `~${Math.ceil(secs / 60)} min` : `${secs}s`;
  onProgress?.(
    `Transcribing everything Kombo said word for word (${durationLabel} audio)...`
  );

  const output = await asr(pcm16k, {
    chunk_length_s: 30,
    stride_length_s: 5,
    return_timestamps: false,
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
