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

async function callGeminiWithRetry(prompt, maxRetries = 3) {
  const apiKey = getActiveApiKey();
  if (!apiKey) {
    throw new Error(
      "API key not set — add VITE_GEMINI_API_KEY in .env or click 'Set API Key' in the top bar to test live analysis."
    );
  }

  const host = "generativelanguage.googleapis.com";
  const models = ["gemini-3.8-flash", "gemini-3.8-flash-lite"];
  let lastError = "";

  for (const model of models) {
    const url = "https://" + host + "/v1beta/models/" + model + ":generateContent?key=" + encodeURIComponent(apiKey);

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
        const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!rawText) throw new Error("Gemini returned an empty response.");
        return JSON.parse(rawText);
      }

      lastError = await response.text();
      if (response.status === 503 || response.status === 429) {
        await new Promise((r) => setTimeout(r, 900 * (attempt + 1)));
        continue;
      }
      if (response.status === 404) {
        break;
      }
      throw new Error("Gemini API Error (" + response.status + "): " + lastError);
    }
  }

  throw new Error("Gemini service temporarily busy. Please try again in a few seconds. (" + lastError + ")");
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
