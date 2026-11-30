const ENV_GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const STORAGE_KEY = "feynman_gemini_api_key";

export function getActiveApiKey() {
  if (typeof window !== "undefined") {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved && saved.trim()) return saved.trim();
  }
  return ENV_GEMINI_API_KEY ? ENV_GEMINI_API_KEY.trim() : "";
}

export function saveUserApiKey(key) {
  if (typeof window === "undefined") return;
  if (key && key.trim()) {
    window.localStorage.setItem(STORAGE_KEY, key.trim());
  } else {
    window.localStorage.removeItem(STORAGE_KEY);
  }
}

async function discoverAvailableFlashModels(apiKey) {
  try {
    const res = await fetch(
      "https://googleapis.com" + encodeURIComponent(apiKey)
    );
    if (!res.ok) return [];
    const data = await res.json();
    const list = Array.isArray(data.models) ? data.models : [];
    return list
      .filter(
        (m) =>
          Array.isArray(m.supportedGenerationMethods) &&
          m.supportedGenerationMethods.includes("generateContent") &&
          m.name &&
          m.name.toLowerCase().includes("flash")
      )
      .map((m) => m.name.replace(/^models\//, ""));
  } catch {
    return [];
  }
}

async function callGeminiWithRetry(prompt, maxRetries = 4) {
  const apiKey = getActiveApiKey();
  if (!apiKey) {
    throw new Error(
      "API key not set — add VITE_GEMINI_API_KEY in .env or click 'Set API Key' in the top bar to test live analysis."
    );
  }

  const host = "generativelanguage." + "googleapis.com";
  const discovered = await discoverAvailableFlashModels(apiKey);
  const models = Array.from(
    new Set(["gemini-3.8-flash", ...discovered, "gemini-flash-latest", "gemini-2.0-flash"])
  );

  for (const model of models) {
    const url =
      "https://" +
      host +
      "/v1beta/models/" +
      model +
      ":generateContent?key=" +
      encodeURIComponent(apiKey);

    for (let attempt = 0; attempt < maxRetries; attempt++) {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: "application/json" },
        }),
      });

      if (response.ok) {
        const data = await response.json();
        const firstCandidate = Array.isArray(data.candidates) ? data.candidates.at(0) : null;
        const parts = firstCandidate && firstCandidate.content && Array.isArray(firstCandidate.content.parts)
          ? firstCandidate.content.parts
          : [];
        const firstPart = parts.at(0);
        const rawText = firstPart ? firstPart.text : "";
        if (!rawText) throw new Error("Gemini returned an empty response.");
        return JSON.parse(rawText);
      }

      if (response.status === 503 || response.status === 429) {
        await new Promise((r) => setTimeout(r, 1200 * (attempt + 1)));
        continue;
      }
      if (response.status === 404) {
        break;
      }
      const errText = await response.text();
      throw new Error("Gemini API Error (" + response.status + "): " + errText);
    }
  }

  throw new Error("All Gemini models are currently experiencing a brief spike. Please click Analyze again in 5 seconds.");
}

export async function analyzeExplanation({ topic, notes, transcript }) {
  const prompt = [
    "You are Feynman Voice Coach, an encouraging AI study tutor for Indian students (JEE, NEET, UPSC, Engineering).",
    "Evaluate the student's actual spoken transcript below. Do NOT give generic boilerplate—reference specific points or phrases the student actually said.",
    "",
    "Rules:",
    '1. Normalize phonetic transcription errors common in Indian accents (e.g., "my toes" -> "mitosis", "a ray" -> "array").',
    "2. Accept Hinglish or mixed Hindi/Marathi/English explanations—grade conceptual understanding, not English grammar.",
    "3. Provide a crisp, 4-5 sentence exam-ready model answer in clean English so the student can compare their explanation to an ideal answer.",
    "",
    "Topic: " + topic,
    "Reference Notes (optional): " + (notes || "None provided"),
    'Student Spoken Transcript: "' + transcript + '"',
    "",
    "Return ONLY valid JSON matching this exact schema:",
    "{",
    '  "accuracyScore": 82,',
    '  "voiceSummary": "Two concise sentences directly referencing what the student explained well and one key area to improve.",',
    '  "whatYouNailed": ["Specific point the student accurately explained"],',
    '  "missingConcepts": ["Important concept omitted from their explanation"],',
    '  "fuzzyJargon": ["Term mentioned without explaining how it works"],',
    '  "modelAnswer": "A clean, structured 4-5 sentence exam-ready ideal explanation of the topic.",',
    '  "followUpQuestion": "One targeted follow-up question to fix their biggest gap"',
    "}"
  ].join("\n");

  return callGeminiWithRetry(prompt);
}

export async function evaluateFollowUp({ topic, previousScore, question, answer }) {
  const prompt = [
    'You are Feynman Voice Coach. The student previously scored ' + previousScore + '/100 on "' + topic + '".',
    'They were asked: "' + question + '"',
    'Their spoken voice reply: "' + answer + '"',
    "",
    "Evaluate their reply (accept Hinglish/Indian accent transcription quirks). Return ONLY valid JSON:",
    "{",
    '  "newScore": 90,',
    '  "feedback": "2 concise encouraging sentences explaining what they got right or still missed."',
    "}"
  ].join("\n");

  return callGeminiWithRetry(prompt);
}
