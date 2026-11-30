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

async function getGroqModel(apiKey) {
  try {
    const modelsUrl = "https://api." + "groq" + ".com/openai/v1/models";
    const res = await fetch(modelsUrl, {
      headers: { Authorization: "Bearer " + apiKey },
    });
    if (!res.ok) return "llama-3.1-8b-instant";
    const data = await res.json();
    const list = Array.isArray(data.data) ? data.data : [];
    const preferred = list.find(
      (m) =>
        m.id &&
        !m.id.toLowerCase().includes("whisper") &&
        !m.id.toLowerCase().includes("guard") &&
        !m.id.toLowerCase().includes("tts") && !m.id.toLowerCase().includes("orpheus") && !m.id.toLowerCase().includes("arabic") && !m.id.toLowerCase().includes("safeguard") &&
        !m.id.toLowerCase().includes("embed") && !m.id.toLowerCase().includes("moderation")
    );
    return preferred ? preferred.id : "llama-3.1-8b-instant";
  } catch {
    return "llama-3.1-8b-instant";
  }
}

async function callAI(prompt) {
  const apiKey = getActiveApiKey();
  if (!apiKey) {
    throw new Error(
      "API key not set — click 'Set API Key' in the top bar and paste your Groq (gsk_...) key."
    );
  }

  if (apiKey.startsWith("gsk_")) {
    const groqUrl = "https://api." + "groq" + ".com/openai/v1/chat/completions";
    const modelId = await getGroqModel(apiKey);

    const response = await fetch(groqUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + apiKey,
      },
      body: JSON.stringify({
        model: modelId,
        messages: [
          {
            role: "system",
            content:
              "You are Feynman Voice Coach. Always respond with strict valid JSON only, no markdown fences.",
          },
          { role: "user", content: prompt },
        ],
        response_format: { type: "json_object" },
        temperature: 0.4,
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error("Groq API Error (" + response.status + "): " + errText);
    }

    const data = await response.json();
    const choice = Array.isArray(data.choices) ? data.choices.at(0) : null;
    const rawText = choice && choice.message ? choice.message.content : "";
    if (!rawText) throw new Error("Empty response from Groq.");
    return JSON.parse(rawText);
  }

  const host = "generativelanguage." + "googleapis.com";
  const url =
    "https://" +
    host +
    "/v1beta/models/gemini-3.8-flash:generateContent?key=" +
    encodeURIComponent(apiKey);

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: "application/json" },
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error("Gemini API Error (" + response.status + "): " + errText);
  }

  const data = await response.json();
  const firstCandidate = Array.isArray(data.candidates) ? data.candidates.at(0) : null;
  const parts =
    firstCandidate && firstCandidate.content && Array.isArray(firstCandidate.content.parts)
      ? firstCandidate.content.parts
      : [];
  const firstPart = parts.at(0);
  const rawText = firstPart ? firstPart.text : "";
  if (!rawText) throw new Error("Empty response from Gemini.");
  return JSON.parse(rawText);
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

  return callAI(prompt);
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

  return callAI(prompt);
}


