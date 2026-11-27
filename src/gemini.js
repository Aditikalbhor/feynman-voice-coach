const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY;

const MODELS = [
  "gemini-2.5-flash-lite",
  "gemini-2.0-flash-lite",
  "gemini-2.0-flash",
  "gemini-2.5-flash",
  "gemini-3.8-flash",
];

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function callGeminiWithFallback(prompt) {
  if (!GEMINI_API_KEY) {
    throw new Error("Missing VITE_GEMINI_API_KEY in your environment variables.");
  }

  let lastError = null;

  for (const model of MODELS) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`;

    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              responseMimeType: "application/json",
              temperature: 0.4,
            },
          }),
        });

        if (response.ok) {
          const data = await response.json();
          const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
          if (!rawText) {
            throw new Error("Empty response from model.");
          }
          const cleaned = rawText.replace(/^```json\s*/i, "").replace(/```\s*$/i, "").trim();
          return JSON.parse(cleaned);
        }

        const errText = await response.text();
        lastError = `Model ${model} (${response.status}): ${errText}`;

        if (response.status === 503 || response.status === 429) {
          await sleep(600 * (attempt + 1));
          continue;
        }
        break;
      } catch (err) {
        lastError = err.message;
        await sleep(400);
      }
    }
  }

  throw new Error(
    "All Gemini models are momentarily busy due to high traffic. Please wait 5 seconds and click Analyze again."
  );
}

export async function analyzeExplanation({ topic, notes, transcript }) {
  const prompt = `You are Feynman Voice Coach, a sharp, encouraging AI study tutor for Indian students (JEE, NEET, UPSC, Engineering).
Evaluate the student's actual spoken explanation below. Do NOT give generic textbook summaries—directly reference and quote specific points or phrases the student actually said.

Rules:
1. Normalize phonetic transcription errors common in Indian accents (e.g., "my toes" -> "mitosis", "a ray" -> "array", "node left" -> "left child").
2. Accept Hinglish or mixed Hindi/Marathi/English explanations—grade conceptual understanding, not English grammar, and suggest clean English exam phrasing where helpful.
3. Be honest with the accuracyScore: if the explanation is incomplete or vague, score 40-65; if solid, 70-85; if thorough, 86-100.

Topic: ${topic}
Reference Notes (optional): ${notes || "None provided"}
Actual Spoken Transcript: "${transcript}"

Return ONLY valid JSON matching this exact schema:
{
  "accuracyScore": 75,
  "voiceSummary": "Two concise sentences directly referencing what the student explained well and their main gap.",
  "whatYouNailed": ["Specific accurate point from their transcript", "Another point they mentioned"],
  "missingConcepts": ["Crucial syllabus concept they left out", "Another missing detail"],
  "fuzzyJargon": ["Any term they mentioned without clearly explaining how it works"],
  "followUpQuestion": "One targeted follow-up question to fix their biggest missing concept"
}`;

  return callGeminiWithFallback(prompt);
}

export async function evaluateFollowUp({ topic, previousScore, question, answer }) {
  const prompt = `You are Feynman Voice Coach. The student previously scored ${previousScore}/100 on "${topic}".
They were asked: "${question}"
Their spoken voice reply: "${answer}"

Evaluate their actual reply (accept Hinglish/Indian accent transcription quirks). Adjust the score realistically based on whether they answered the gap accurately. Return ONLY valid JSON:
{
  "newScore": 85,
  "feedback": "Two concise encouraging sentences directly referencing what they said in their reply."
}`;

  return callGeminiWithFallback(prompt);
}
