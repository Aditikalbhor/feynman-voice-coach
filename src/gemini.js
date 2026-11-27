const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const MODEL_NAME = "gemini-2.5-flash";

function getEndpointUrl() {
  const base = "https://generativelanguage.googleapis.com/v1beta/models/";
  return `${base}${MODEL_NAME}:generateContent?key=${GEMINI_API_KEY}`;
}

function extractJsonResponse(data) {
  const candidate = data && data.candidates && data.candidates[0];
  const part = candidate && candidate.content && candidate.content.parts && candidate.content.parts[0];
  const rawText = part && part.text;

  if (!rawText) {
    throw new Error("Empty response from Gemini API. Check your API key quota or try again.");
  }

  const cleaned = rawText.replace(/^```json\s*/i, "").replace(/```\s*$/i, "").trim();
  return JSON.parse(cleaned);
}

export async function analyzeExplanation({ topic, notes, transcript }) {
  if (!GEMINI_API_KEY || GEMINI_API_KEY === "paste_your_AIza_key_here") {
    throw new Error(
      "Missing VITE_GEMINI_API_KEY. Add your real Google AI Studio key in .env (and in Vercel Environment Variables) and restart/redeploy."
    );
  }

  const prompt = `You are Feynman Voice Coach, a sharp, encouraging AI study tutor for Indian students (JEE, NEET, UPSC, Engineering).
Critically evaluate the student's ACTUAL spoken transcript below against the given topic. Do NOT give generic textbook summaries—base every single point strictly on what the student actually said or forgot to say.

Evaluation Rules:
1. Quote or reference specific phrases/ideas from the student's spoken transcript in "voiceSummary" and "whatYouNailed" so they know you listened carefully.
2. If the transcript is off-topic, nonsensical, or completely wrong for "${topic}", give a low accuracyScore (0-25) and clearly explain the mismatch.
3. Normalize phonetic transcription quirks common in Indian English accents (e.g., "my toes" -> "mitosis", "a ray" -> "array").
4. Accept Hinglish or mixed Hindi/Marathi/English explanations—grade conceptual understanding rather than English grammar, and suggest clean English exam phrasing where helpful.

Topic: ${topic}
Reference Notes (optional): ${notes || "None provided"}
Student's Spoken Transcript:
"""
${transcript}
"""

Return ONLY valid JSON matching this exact structure:
{
  "accuracyScore": 75,
  "voiceSummary": "Two concise, personalized sentences referencing what they actually explained and the main gap.",
  "whatYouNailed": ["Specific accurate point they actually mentioned (citing their phrasing)"],
  "missingConcepts": ["Crucial syllabus concept for this topic that they completely left out"],
  "fuzzyJargon": ["Technical term they used without explaining how it works (or empty array if none)"],
  "followUpQuestion": "One targeted follow-up question specifically testing their biggest missing concept"
}`;

  const response = await fetch(getEndpointUrl(), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.3
      }
    })
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Gemini API Error (${response.status}): ${errText}`);
  }

  const data = await response.json();
  return extractJsonResponse(data);
}

export async function evaluateFollowUp({ topic, previousScore, question, answer }) {
  if (!GEMINI_API_KEY || GEMINI_API_KEY === "paste_your_AIza_key_here") {
    throw new Error("Missing VITE_GEMINI_API_KEY.");
  }

  const prompt = `You are Feynman Voice Coach. The student previously scored ${previousScore}/100 on "${topic}".
They were asked this follow-up question: "${question}"
Here is their ACTUAL spoken voice reply:
"""
${answer}
"""

Evaluate their reply strictly based on accuracy and relevance to the question (accept Hinglish and Indian accent transcription quirks).
- If the reply is accurate and fills the gap, raise newScore meaningfully (e.g., +8 to +20 points, capped at 100).
- If the reply is wrong, vague, or off-topic, keep newScore the same or lower it slightly and explain why.

Return ONLY valid JSON:
{
  "newScore": 88,
  "feedback": "2 concise, personalized sentences directly addressing what they said in their reply."
}`;

  const response = await fetch(getEndpointUrl(), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.3
      }
    })
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Gemini API Error (${response.status}): ${errText}`);
  }

  const data = await response.json();
  return extractJsonResponse(data);
}
