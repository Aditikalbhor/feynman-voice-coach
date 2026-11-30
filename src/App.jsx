import React, { useState } from "react";
import {
  Mic,
  Volume2,
  VolumeX,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  RotateCcw,
  Sparkles,
  ArrowRight,
  Edit3,
  BookOpen,
  Copy,
  Check,
  KeyRound,
} from "lucide-react";
import { analyzeExplanation, evaluateFollowUp, getActiveApiKey } from "./gemini";

const SAMPLE_TOPICS = ["Binary Search Trees", "Photosynthesis", "Article 370"];

export default function App() {
  const [step, setStep] = useState("setup"); const [showKeyModal, setShowKeyModal] = useState(false); const [apiKeyInput, setApiKeyInput] = useState(() => getActiveApiKey()); // setup | recall | feedback
  const [topic, setTopic] = useState("");
  const [notes, setNotes] = useState("");
  const [showNotes, setShowNotes] = useState(false);

  const [transcript, setTranscript] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const [result, setResult] = useState(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [copiedModelAnswer, setCopiedModelAnswer] = useState(false);

  const [followUpReply, setFollowUpReply] = useState("");
  const [followUpLoading, setFollowUpLoading] = useState(false);
  const [followUpFeedback, setFollowUpFeedback] = useState("");

  const [showKeyModal, setShowKeyModal] = useState(false);
  const [customKey, setCustomKey] = useState(() =>
    typeof window !== "undefined" ? window.localStorage.getItem("feynman_gemini_key") || "" : ""
  );

  const hasApiKey = Boolean(getActiveApiKey());
  const wordCount = transcript.trim() ? transcript.trim().split(/\s+/).length : 0;

  const speakText = (text) => {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.02;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };

  const stopSpeaking = () => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  const handleSaveKey = (e) => {
    e.preventDefault();
    if (typeof window !== "undefined") {
      if (customKey.trim()) {
        window.localStorage.setItem("feynman_gemini_key", customKey.trim());
      } else {
        window.localStorage.removeItem("feynman_gemini_key");
      }
    }
    setShowKeyModal(false);
    setErrorMsg("");
  };

  const handleCopyModelAnswer = async () => {
    if (!result?.modelAnswer) return;
    try {
      await navigator.clipboard.writeText(result.modelAnswer);
      setCopiedModelAnswer(true);
      setTimeout(() => setCopiedModelAnswer(false), 2000);
    } catch {
      // ignore clipboard error
    }
  };

  const handleAnalyze = async () => {
    setErrorMsg("");
    if (wordCount < 8) {
      const msg =
        "I caught too much background noise or too few words. Try moving to a quieter spot or explaining a bit more.";
      setErrorMsg(msg);
      speakText(msg);
      return;
    }

    setLoading(true);
    try {
      const data = await analyzeExplanation({ topic, notes, transcript });
      setResult(data);
      setFollowUpReply("");
      setFollowUpFeedback("");
      setCopiedModelAnswer(false);
      setStep("feedback");
      speakText(
        `${data.voiceSummary} Here is your follow-up question: ${data.followUpQuestion}`
      );
    } catch (err) {
      setErrorMsg(err.message || "Something went wrong analyzing your explanation.");
    } finally {
      setLoading(false);
    }
  };

  const handleFollowUpSubmit = async () => {
    if (!followUpReply.trim()) return;
    setFollowUpLoading(true);
    setErrorMsg("");
    try {
      const res = await evaluateFollowUp({
        topic,
        previousScore: result.accuracyScore,
        question: result.followUpQuestion,
        answer: followUpReply,
      });
      setResult((prev) => ({ ...prev, accuracyScore: res.newScore }));
      setFollowUpFeedback(res.feedback);
      speakText(res.feedback);
    } catch (err) {
      setErrorMsg(err.message || "Could not evaluate your follow-up reply. Please try again.");
    } finally {
      setFollowUpLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      <header className="border-b border-slate-200 bg-white px-6 py-4">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="bg-indigo-600 text-white p-2 rounded-xl">
              <Mic className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-bold text-lg tracking-tight text-slate-900">
                Feynman Voice Coach
              </h1>
              <p className="text-xs text-slate-500">
                Hands-Free Active Recall Powered by Wispr Flow
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowKeyModal(!showKeyModal)}
              className={`text-xs px-3 py-1.5 rounded-full font-medium flex items-center gap-1.5 border transition ${
                hasApiKey
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                  : "bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100"
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              {hasApiKey ? "API Key Active" : "Key Not Set"}
            </button>

            <div className="flex items-center gap-2"><button type="button" onClick={() => setShowKeyModal(!showKeyModal)} className="text-xs bg-indigo-50 hover:bg-indigo-100 text-indigo-700 px-3 py-1.5 rounded-lg font-semibold">Set API Key</button>
          {step !== "setup" && (
              <button
                type="button"
                onClick={() => {
                  stopSpeaking();
                  setStep("setup");
                  setTranscript("");
                  setResult(null);
                  setErrorMsg("");
                }}
                className="text-sm text-slate-600 hover:text-indigo-600 flex items-center gap-1.5 font-medium"
              >
                <RotateCcw className="w-4 h-4" /> New Topic
              </button>
            )}
          </div>
        </div>
      </header>
      {showKeyModal && (<div className="bg-indigo-50 border-b border-indigo-200 px-6 py-3"><div className="max-w-3xl mx-auto flex gap-2 items-center"><input type="password" value={apiKeyInput} onChange={(e) => setApiKeyInput(e.target.value)} placeholder="Paste Groq (gsk_...) API key here..." className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white" /><button type="button" onClick={() => { saveUserApiKey(apiKeyInput); setShowKeyModal(false); }} className="bg-indigo-600 text-white text-xs font-semibold px-4 py-2 rounded-lg">Save Key</button></div></div>)}

      {showKeyModal && (
        <div className="bg-slate-900 text-white px-6 py-4 border-b border-slate-800">
          <form onSubmit={handleSaveKey} className="max-w-3xl mx-auto flex flex-col sm:flex-row gap-3 items-center">
            <div className="flex-1 w-full">
              <label className="block text-xs text-slate-300 mb-1">
                Optional Gemini API Key (stored locally in your browser if .env is not set)
              </label>
              <input
                type="password"
                value={customKey}
                onChange={(e) => setCustomKey(e.target.value)}
                placeholder="Paste AIza... Gemini API key"
                className="w-full rounded-lg bg-slate-800 border border-slate-700 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div className="flex gap-2 self-end">
              <button
                type="submit"
                className="bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold px-4 py-2 rounded-lg"
              >
                Save Key
              </button>
              <button
                type="button"
                onClick={() => setShowKeyModal(false)}
                className="bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm px-3 py-2 rounded-lg"
              >
                Close
              </button>
            </div>
          </form>
        </div>
      )}

      <main className="max-w-3xl mx-auto px-6 py-10">
        {step === "setup" && (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8 space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">
                What concept are you revising today?
              </h2>
              <p className="text-slate-600 mt-1">
                Pick or dictate a topic, then explain it out loud from memory as if teaching a beginner.
              </p>
            </div>

            <div className="space-y-3">
              <label className="block text-sm font-semibold text-slate-700">
                Syllabus Topic
              </label>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Click here and dictate with Wispr Flow, or type a topic..."
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <div className="flex flex-wrap gap-2 pt-1">
                {SAMPLE_TOPICS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setTopic(item)}
                    className="text-xs bg-indigo-50 text-indigo-700 hover:bg-indigo-100 px-3 py-1.5 rounded-full font-medium transition"
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <button
                type="button"
                onClick={() => setShowNotes(!showNotes)}
                className="text-sm text-indigo-600 font-medium hover:underline"
              >
                {showNotes
                  ? "âˆ’ Hide reference notes"
                  : "+ Add optional syllabus / textbook notes"}
              </button>
              {showNotes && (
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Paste key points or formulas you want to make sure you don't miss..."
                  className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              )}
            </div>

            <button
              type="button"
              disabled={!topic.trim()}
              onClick={() => setStep("recall")}
              className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-semibold py-3.5 rounded-xl flex items-center justify-center gap-2 transition shadow-sm"
            >
              Start Explaining <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {step === "recall" && (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                  Active Recall Mode
                </span>
                <h2 className="text-2xl font-bold text-slate-900 mt-0.5">{topic}</h2>
              </div>
              <span className="text-xs bg-slate-100 text-slate-700 px-3 py-1.5 rounded-full font-medium">
                {wordCount} words
              </span>
            </div>

            <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-4 text-sm text-indigo-900">
              <strong>Voice Prompt:</strong> Click the box below, press your{" "}
              <strong>Wispr Flow hotkey</strong>, and explain <em>{topic}</em> out
              loud in English or Hinglish without looking at notes.
            </div>

            <textarea
              autoFocus
              rows={8}
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder="Press your Wispr Flow hotkey and start speaking..."
              className="w-full rounded-xl border border-slate-300 p-4 text-base leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />

            {errorMsg && (
              <div className="bg-amber-50 border border-amber-200 text-amber-900 text-sm p-4 rounded-xl">
                {errorMsg}
              </div>
            )}

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setTranscript("");
                  setErrorMsg("");
                }}
                className="px-5 py-3 rounded-xl border border-slate-300 text-slate-700 font-medium hover:bg-slate-50"
              >
                Reset
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={handleAnalyze}
                className="flex-1 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2 transition"
              >
                <Sparkles className="w-4 h-4" />
                {loading ? "Analyzing Your Explanation..." : "Analyze My Explanation"}
              </button>
            </div>
          </div>
        )}

        {step === "feedback" && result && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 rounded-full border-4 border-indigo-600 flex flex-col items-center justify-center shrink-0">
                  <span className="text-2xl font-extrabold text-indigo-600">
                    {result.accuracyScore}
                  </span>
                  <span className="text-[10px] uppercase font-bold text-slate-400">
                    / 100
                  </span>
                </div>
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    {topic} â€” Gap Analysis
                  </h2>
                  <p className="text-sm text-slate-600 mt-1">{result.voiceSummary}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  isSpeaking
                    ? stopSpeaking()
                    : speakText(`${result.voiceSummary} ${result.followUpQuestion}`)
                }
                className="shrink-0 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2"
              >
                {isSpeaking ? (
                  <VolumeX className="w-4 h-4" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
                {isSpeaking ? "Stop Audio" : "Listen Again"}
              </button>
            </div>

            <div className="grid md:grid-cols-3 gap-4">
              <div className="bg-white rounded-2xl border border-emerald-200 p-5">
                <h3 className="font-bold text-emerald-800 flex items-center gap-2 mb-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" /> What You Nailed
                </h3>
                <ul className="space-y-2 text-sm text-slate-700 list-disc pl-4">
                  {result.whatYouNailed?.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="bg-white rounded-2xl border border-amber-200 p-5">
                <h3 className="font-bold text-amber-800 flex items-center gap-2 mb-3">
                  <AlertTriangle className="w-5 h-5 text-amber-600" /> Missing Concepts
                </h3>
                <ul className="space-y-2 text-sm text-slate-700 list-disc pl-4">
                  {result.missingConcepts?.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="bg-white rounded-2xl border border-sky-200 p-5">
                <h3 className="font-bold text-sky-800 flex items-center gap-2 mb-3">
                  <HelpCircle className="w-5 h-5 text-sky-600" /> Fuzzy Jargon
                </h3>
                <ul className="space-y-2 text-sm text-slate-700 list-disc pl-4">
                  {result.fuzzyJargon?.length ? (
                    result.fuzzyJargon.map((item, i) => <li key={i}>{item}</li>)
                  ) : (
                    <li>No unexplained jargon detectedâ€”great clarity!</li>
                  )}
                </ul>
              </div>
            </div>

            {result.modelAnswer && (
              <div className="bg-white rounded-2xl border border-indigo-200 shadow-sm p-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-bold text-indigo-950 flex items-center gap-2">
                    <BookOpen className="w-5 h-5 text-indigo-600" /> Ideal Exam-Ready Answer
                  </h3>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => speakText(result.modelAnswer)}
                      className="text-xs bg-indigo-50 hover:bg-indigo-100 text-indigo-700 px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition"
                    >
                      <Volume2 className="w-3.5 h-3.5" /> Read Aloud
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyModelAnswer}
                      className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition"
                    >
                      {copiedModelAnswer ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" /> Copy Answer
                        </>
                      )}
                    </button>
                  </div>
                </div>
                <p className="text-sm text-slate-700 leading-relaxed bg-slate-50 border border-slate-200 rounded-xl p-4">
                  {result.modelAnswer}
                </p>
              </div>
            )}

            <div className="bg-indigo-900 text-white rounded-2xl p-6 space-y-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-300">
                  Targeted Follow-Up Challenge
                </span>
                <p className="text-lg font-medium mt-1">{result.followUpQuestion}</p>
              </div>

              <textarea
                rows={3}
                value={followUpReply}
                onChange={(e) => setFollowUpReply(e.target.value)}
                placeholder="Click here and use Wispr Flow to dictate your quick answer..."
                className="w-full rounded-xl bg-indigo-950/70 border border-indigo-700 p-3 text-sm text-white placeholder-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-400"
              />

              {followUpFeedback && (
                <div className="bg-indigo-800/80 border border-indigo-600 rounded-xl p-3.5 text-sm text-indigo-100">
                  {followUpFeedback}
                </div>
              )}

              {errorMsg && (
                <div className="bg-amber-900/60 border border-amber-500 rounded-xl p-3 text-xs text-amber-100">
                  {errorMsg}
                </div>
              )}

              <div className="flex justify-between items-center">
                <button
                  type="button"
                  onClick={() => setStep("recall")}
                  className="text-xs text-indigo-300 hover:text-white flex items-center gap-1"
                >
                  <Edit3 className="w-3.5 h-3.5" /> Edit original transcript & re-run
                </button>
                <button
                  type="button"
                  disabled={followUpLoading || !followUpReply.trim()}
                  onClick={handleFollowUpSubmit}
                  className="bg-white text-indigo-900 hover:bg-indigo-50 disabled:opacity-50 font-semibold px-5 py-2.5 rounded-xl text-sm transition"
                >
                  {followUpLoading ? "Checking..." : "Submit Voice Reply"}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

