const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const MODELS = ["gemini-3.8-flash", "gemini-2.5-flash", "gemini-2.5-flash-lite"];

async function callGeminiWithFallback(prompt) {
  if (!GEMINI_API_KEY) {
    throw new Error("Missing VITE_GEMINI_API_KEY. Please add it to your .env file and Vercel Environment Variables.");
  }

  let lastError = null;

  for (const model of MODELS) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`;

    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const response = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              responseMimeType: "application/json",
              temperature: 0.4
            }
          })
        });

        if (response.status === 503 || response.status === 429) {
          lastError = new Error(`Model ${model} temporarily busy (${response.status}).`);
          await new Promise((r) => setTimeout(r, 800 * attempt));
          continue;
        }

        if (!response.ok) {
          const errText = await response.text();
          lastError = new Error(`Gemini API Error (${response.status}): ${errText}`);
          break;
        }

        const data = await response.json();
        const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;

        if (!rawText) {
          lastError = new Error("Empty response returned from Gemini.");
          break;
        }

        const cleaned = rawText.replace(/^```json\s*/i, "").replace(/```\s*$/, "").trim();
        return JSON.parse(cleaned);
      } catch (err) {
        lastError = err;
        await new Promise((r) => setTimeout(r, 600));
      }
    }
  }

  throw lastError || new Error("All Gemini models are currently busy. Please try again in a few seconds.");
}

export async function analyzeExplanation({ topic, notes, transcript }) {
  const prompt = `You are Feynman Voice Coach, an encouraging AI active-recall study tutor for Indian students (JEE, NEET, UPSC, Engineering).
Analyze ONLY what the student ACTUALLY said in the spoken transcript below. Do NOT generate generic textbook feedback—directly reference and quote specific points, examples, or gaps from their actual words.

Rules:
1. Normalize phonetic transcription errors common in Indian accents (e.g., "my toes" -> "mitosis", "a ray" -> "array").
2. Understand Hinglish or mixed Hindi/Marathi/English explanations—grade conceptual understanding rather than English grammar, and offer clean English exam phrasing in your feedback.
3. Be honest with the accuracyScore (0-100): if the explanation is vague, off-topic, or misses core mechanics, score it accurately (e.g., 35-65) and explain why.

Topic: ${topic}
Reference Notes (optional): ${notes || "None provided"}
Student's Actual Spoken Transcript: "${transcript}"

Return ONLY valid JSON matching this exact schema:
{
  "accuracyScore": 75,
  "voiceSummary": "Two concise, encouraging sentences reacting directly to what the student said.",
  "whatYouNailed": ["Specific accurate point from their transcript (quote or paraphrase their words)"],
  "missingConcepts": ["Specific core concept of ${topic} that they did not mention"],
  "fuzzyJargon": ["Any technical term they mentioned without explaining how it works"],
  "followUpQuestion": "One targeted question addressing the biggest missing concept from their explanation"
}`;

  return callGeminiWithFallback(prompt);
}

export async function evaluateFollowUp({ topic, previousScore, question, answer }) {
  const prompt = `You are Feynman Voice Coach. On the topic "${topic}", the student previously scored ${previousScore}/100.
You asked this follow-up question: "${question}"
Here is the student's actual spoken voice reply: "${answer}"

Evaluate how well their spoken reply answers the question (accept Hinglish and Indian accent transcription quirks). Adjust the score realistically upward if accurate, or keep it/adjust slightly if still incomplete.

Return ONLY valid JSON:
{
  "newScore": 88,
  "feedback": "Two concise, encouraging sentences reacting directly to their spoken reply."
}`;

  return callGeminiWithFallback(prompt);
}
