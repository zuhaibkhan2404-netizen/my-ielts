// Optional pronunciation scoring from audio with Azure AI Speech (short-audio REST API).
// Claude cannot hear audio, so without these keys pronunciation is reported as not assessed.
import { readFile } from "./files";
import { mean } from "./score";
import type { SpeakingReport, Turn } from "./types";

export const pronunciationEnabled = () => Boolean(process.env.AZURE_SPEECH_KEY && process.env.AZURE_SPEECH_REGION);

export async function assessPronunciation(turns: Turn[]): Promise<SpeakingReport["pronunciation"]> {
  if (!pronunciationEnabled()) return { status: "not_configured" };
  const base = process.env.AZURE_SPEECH_ENDPOINT || `https://${process.env.AZURE_SPEECH_REGION}.stt.speech.microsoft.com`;
  // The four longest answers give the most evidence for a small cost.
  const picked = turns.filter((t) => t.wav && t.answer).sort((a, b) => b.seconds - a.seconds).slice(0, 4);
  const results: any[] = [];
  for (const t of picked) {
    try {
      const params = { ReferenceText: t.answer.slice(0, 600), GradingSystem: "HundredMark", Granularity: "Word", Dimension: "Comprehensive" };
      const res = await fetch(`${base}/speech/recognition/conversation/cognitiveservices/v1?language=en-US&format=detailed`, {
        method: "POST",
        headers: {
          "Ocp-Apim-Subscription-Key": process.env.AZURE_SPEECH_KEY!,
          "Content-Type": "audio/wav; codecs=audio/pcm; samplerate=16000",
          Accept: "application/json",
          "Pronunciation-Assessment": Buffer.from(JSON.stringify(params)).toString("base64"),
        },
        body: new Uint8Array(await readFile(t.wav!)),
        signal: AbortSignal.timeout(30000),
      });
      const best = res.ok ? (await res.json()).NBest?.[0] : null;
      if (best) results.push(best);
      else console.error("Pronunciation request failed", res.status);
    } catch (e) { console.error(e); }
  }
  if (!results.length) return { status: "unavailable" };
  const avg = (key: string) => Math.round(mean(results.map((r) => r[key] ?? r.PronunciationAssessment?.[key] ?? 0)));
  const weak = results.flatMap((r) => r.Words ?? []).filter((w: any) => (w.AccuracyScore ?? w.PronunciationAssessment?.AccuracyScore ?? 100) < 60);
  return { status: "assessed", score: avg("PronScore"), accuracy: avg("AccuracyScore"), fluency: avg("FluencyScore"), words: [...new Set<string>(weak.map((w: any) => w.Word))].slice(0, 15) };
}
