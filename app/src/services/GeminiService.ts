/**
 * GeminiService — AI integration for image analysis, narratives, and transcription
 *
 * Clean rewrite with proper TypeScript and error handling.
 */

import { useSettingsStore } from "../stores/useSettingsStore";

const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta";

type GeminiModel = "gemini-2.0-flash" | "gemini-2.0-flash-lite";

interface GeminiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
  }>;
}

function getApiKey(): string {
  const key = useSettingsStore.getState().geminiApiKey;
  if (!key)
    throw new Error("Gemini API key not configured. Set it in Settings.");
  return key;
}

async function callGemini(
  prompt: string,
  options: {
    model?: GeminiModel;
    imageBase64?: string;
    imageMimeType?: string;
    maxTokens?: number;
    temperature?: number;
  } = {},
): Promise<string> {
  const {
    model = "gemini-2.0-flash",
    imageBase64,
    imageMimeType = "image/jpeg",
    maxTokens = 2048,
    temperature = 0.7,
  } = options;

  const apiKey = getApiKey();

  const parts: any[] = [{ text: prompt }];

  if (imageBase64) {
    parts.unshift({
      inlineData: { mimeType: imageMimeType, data: imageBase64 },
    });
  }

  const response = await fetch(
    `${GEMINI_API_BASE}/models/${model}:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts }],
        generationConfig: {
          maxOutputTokens: maxTokens,
          temperature,
        },
      }),
    },
  );

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Gemini API error (${response.status}): ${err}`);
  }

  const data: GeminiResponse = await response.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!text) throw new Error("Empty response from Gemini");

  return text.trim();
}

// ─── Public API ─────────────────────────────────────────────

export const GeminiService = {
  /**
   * Analyze an inspection photo and suggest tags
   */
  async analyzePhoto(
    imageBase64: string,
    context: string = "",
  ): Promise<{
    category?: string;
    item?: string;
    damaged?: boolean;
    damageType?: string;
    condition?: string;
    notes?: string;
  }> {
    const prompt = `You are an insurance inspection AI. Analyze this photo and return a JSON object with:
- category: the general category (e.g., "Roofing", "Siding", "Windows", "HVAC")
- item: specific item (e.g., "3-Tab Shingle", "Vinyl Siding", "Double-Hung Window")
- damaged: boolean, whether damage is visible
- damageType: if damaged, type of damage (e.g., "Hail Impact", "Wind Lift", "Cracking")
- condition: "good", "fair", "poor", or "failed"
- notes: brief observation (one sentence)

${context ? `Context: ${context}` : ""}

Return ONLY valid JSON, no markdown.`;

    const text = await callGemini(prompt, {
      imageBase64,
      temperature: 0.3,
      maxTokens: 512,
    });

    try {
      return JSON.parse(text.replace(/```json\n?|\n?```/g, ""));
    } catch {
      return { notes: text };
    }
  },

  /**
   * Generate a narrative summary of the entire inspection
   */
  async generateNarrative(jobData: {
    address: string;
    jobType: string;
    items: any[];
    dateOfLoss?: string;
  }): Promise<string> {
    const photoCount = jobData.items.reduce(
      (sum: number, it: any) => sum + (it.photos?.length || 0),
      0,
    );
    const zones = [...new Set(jobData.items.map((it: any) => it.zoneId))];
    const damaged = jobData.items.filter((it: any) =>
      it.photos?.some((p: any) => p.tags?.damaged),
    ).length;

    const prompt = `Write a professional insurance inspection narrative for:

Property: ${jobData.address}
Inspection Type: ${jobData.jobType}
${jobData.dateOfLoss ? `Date of Loss: ${jobData.dateOfLoss}` : ""}
Zones Inspected: ${zones.join(", ")}
Total Photos: ${photoCount}
Damaged Items: ${damaged}

Write 2-3 paragraphs in professional, third-person prose suitable for an insurance claim report.
Focus on scope of damage, affected areas, and general condition observations.
Do NOT use bullet points. Write formal narrative paragraphs.`;

    return callGemini(prompt, { temperature: 0.5, maxTokens: 1024 });
  },

  /**
   * Transcribe audio (voice note) to text
   */
  async transcribeAudio(audioBase64: string): Promise<string> {
    const prompt =
      "Transcribe this audio recording accurately. Return only the transcribed text.";

    return callGemini(prompt, {
      imageBase64: audioBase64,
      imageMimeType: "audio/m4a",
      model: "gemini-2.0-flash",
      temperature: 0.1,
    });
  },

  /**
   * Generate roof sketch from satellite image
   */
  async generateRoofSketch(satelliteImageBase64: string): Promise<string> {
    const prompt = `Analyze this satellite/aerial image and describe the roof geometry in detail:
- Overall shape (hip, gable, combination, etc.)
- Number of facets/planes
- Approximate dimensions/proportions
- Ridge lines and eave lines
- Any visible features (dormers, skylights, valleys)

Provide measurements in relative terms if exact dimensions aren't visible.`;

    return callGemini(prompt, {
      imageBase64: satelliteImageBase64,
      temperature: 0.3,
      maxTokens: 1024,
    });
  },
};
