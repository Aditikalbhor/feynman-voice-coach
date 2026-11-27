const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const GEMINI_URL = `https://googleapis.com{GEMINI_API_KEY}`;

export async function analyzeExplanation({ topic, notes, transcript }) {
  if (!GEMINI_API_KEY) {
    throw new Error("Missing VITE_GEMINI_API_KEY in your .env file.");
  }

  const prompt = `You are Feynman Voice Coach, an encouraging AI study tutor for Indian students (JEE, NEET, UPSC, Engineering).
Evaluate the student's spoken explanation of the topic below.

Rules:
1. Normalize phonetic transcription errors common in Indian accents (e.g., "my toes" -> "mitosis", "a ray" -> "array").
2. Accept Hinglish or mixed Hindi/Marathi/English explanations—grade conceptual understanding, not English grammar, and suggest clean English exam phrasing where helpful.
3. Be encouraging, specific, and practical.

Topic: ${topic}
Reference Notes (optional): ${notes || "None provided"}
Spoken Transcript: ${transcript}

Return ONLY valid JSON matching this exact schema:
{
  "accuracyScore": 82,
  "voiceSummary": "Two concise sentences summarizing how they did.",
  "whatYouNailed": ["Point 1", "Point 2"],
  "missingConcepts": ["Missing point 1", "Missing point 2"],
  "fuzzyJargon": ["Term used without clear explanation"],
  "followUpQuestion": "One targeted follow-up question to fix their biggest gap"
}`;

  const response = await fetch(GEMINI_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: "application/json" }
    })
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Gemini API Error: ${err}`);
  }

  const data = await response.json();
  const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
  return JSON.parse(rawText);
}

export async function evaluateFollowUp({ topic, previousScore, question, answer }) {
  const prompt = `You are Feynman Voice Coach. The student previously scored ${previousScore}/100 on "${topic}".
They were asked: "${question}"
Their spoken voice reply: "${answer}"

Evaluate their reply (accept Hinglish/Indian accent transcription quirks). Return ONLY valid JSON:
{
  "newScore": 90,
  "feedback": "2 concise encouraging sentences explaining what they got right or still missed."
}`;

  const response = await fetch(GEMINI_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: "application/json" }
    })
  });

  if (!response.ok) throw new Error("Failed to evaluate follow-up reply.");
  const data = await response.json();
  return JSON.parse(data.candidates?.[0]?.content?.parts?.[0]?.text);
}
