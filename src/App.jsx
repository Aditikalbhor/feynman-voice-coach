import { useEffect, useId, useMemo, useRef, useState } from 'react'
import {
  AudioLines,
  BookOpen,
  Check,
  ChevronDown,
  CircleHelp,
  Mic,
  RotateCcw,
  Send,
  Sparkles,
  TriangleAlert,
} from 'lucide-react'

const QUICK_TOPICS = ['Binary Search Trees', 'Photosynthesis', 'Article 370']

const STEPS = [
  { id: 'setup', label: 'Topic' },
  { id: 'recall', label: 'Explain' },
  { id: 'analysis', label: 'Review' },
]

const MOCK_BY_TOPIC = {
  'Binary Search Trees': {
    score: 78,
    nailed: [
      'Smaller values sit to the left of a node and larger values sit to the right.',
      'Search follows a single path from the root instead of checking every node.',
      'You taught the shape of the tree before naming the speed of the lookup.',
    ],
    missing: [
      'Why an unbalanced tree can make search as slow as a straight list.',
      'How deletion works when the node you remove has two children.',
      'That walking the tree in order lists the values from smallest to largest.',
    ],
    fuzzy: [
      '“The tree just knows where to go” — name the comparison made at each node.',
      '“It’s basically fast” — logarithmic time holds when the tree stays balanced.',
    ],
    followUp:
      'If you remove a node that has two children, which value should take its place, and why does the tree still work as a search tree?',
  },
  Photosynthesis: {
    score: 72,
    nailed: [
      'Plants use light to turn carbon dioxide and water into sugar and oxygen.',
      'Chlorophyll in the chloroplast is what captures the light.',
      'You framed the process as how a plant makes its own food.',
    ],
    missing: [
      'The split between the light reactions and the Calvin cycle.',
      'That ATP and NADPH carry energy from the light reactions into sugar-building.',
      'How stomata let carbon dioxide in and oxygen out.',
    ],
    fuzzy: [
      '“The plant eats sunlight” — light is energy, not a raw ingredient in the sugar.',
      '“The green stuff makes food” — name chlorophyll, and say where the carbon atoms come from.',
    ],
    followUp:
      'The oxygen released during photosynthesis comes from one of the inputs. Which one is it — water or carbon dioxide — and how would you show that to a beginner?',
  },
  'Article 370': {
    score: 81,
    nailed: [
      'Article 370 gave Jammu and Kashmir a special constitutional status.',
      'The state could decide many internal matters, while defence, foreign affairs, and communications stayed with the Union.',
      'You explained the relationship before listing legal clauses.',
    ],
    missing: [
      'That the article was written as a temporary provision.',
      'What changed when it was made inoperative in August 2019.',
      'How Article 35A related to who counted as a permanent resident.',
    ],
    fuzzy: [
      '“They almost had their own country” — autonomy was limited and still inside the Union.',
      '“It was just a special law” — it was a constitutional provision, not an ordinary statute.',
    ],
    followUp:
      'In plain language, what changed in the relationship between the Union and Jammu and Kashmir when Article 370 was made inoperative?',
  },
}

function countWords(text) {
  const trimmed = text.trim()
  if (!trimmed) return 0
  return trimmed.split(/\s+/).length
}

function analysisFor(topic) {
  if (MOCK_BY_TOPIC[topic]) return MOCK_BY_TOPIC[topic]
  return {
    score: 74,
    nailed: [
      `You opened with the core idea of ${topic} instead of a memorized paragraph.`,
      'A beginner could follow the order of the explanation.',
      'You stayed in your own words, which is the point of a Feynman pass.',
    ],
    missing: [
      'The one or two mechanisms that make the idea actually work.',
      'A concrete example a new learner could picture.',
      'The common mistake people make with this topic.',
    ],
    fuzzy: [
      'A few phrases stood in for a precise step. Name that step.',
      'Words like “basically” and “sort of” can be swapped for the real relationship.',
    ],
    followUp: `What is the single most important step in ${topic}, and how would you show it with a tiny example?`,
  }
}

function App() {
  const [stage, setStage] = useState('setup')
  const [topic, setTopic] = useState('')
  const [notesOpen, setNotesOpen] = useState(false)
  const [notes, setNotes] = useState('')
  const [explanation, setExplanation] = useState('')
  const [reply, setReply] = useState('')
  const [replySent, setReplySent] = useState(false)

  const explanationRef = useRef(null)
  const notesId = useId()
  const topicId = useId()
  const explanationId = useId()
  const replyId = useId()

  const wordCount = useMemo(() => countWords(explanation), [explanation])
  const analysis = useMemo(() => analysisFor(topic.trim() || 'this topic'), [topic])

  useEffect(() => {
    if (stage === 'recall') {
      explanationRef.current?.focus()
    }
  }, [stage])

  function startExplaining() {
    const nextTopic = topic.trim()
    if (!nextTopic) return
    setTopic(nextTopic)
    setExplanation('')
    setReply('')
    setReplySent(false)
    setStage('recall')
  }

  function resetSession() {
    setExplanation('')
    setReply('')
    setReplySent(false)
    setStage('setup')
  }

  function analyze() {
    if (wordCount === 0) return
    setReply('')
    setReplySent(false)
    setStage('analysis')
  }

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-3xl flex-col px-5 py-10 sm:px-8 sm:py-14">
      <header className="mb-8">
        <div className="mb-5 flex items-center gap-2 text-indigo-700">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100">
            <AudioLines className="h-4 w-4" aria-hidden="true" />
          </span>
          <p className="text-xs font-semibold tracking-[0.18em] uppercase">Feynman Voice Coach</p>
        </div>
        <h1 className="font-serif text-4xl leading-tight font-medium text-slate-900 sm:text-[2.75rem]">
          Teach it simply.
          <span className="block text-slate-500">Find what you only almost know.</span>
        </h1>
        <StepIndicator stage={stage} />
      </header>

      <main>
        {stage === 'setup' && (
          <section key="setup" className="stage-enter">
            <TopicSetup
              topic={topic}
              topicId={topicId}
              notes={notes}
              notesId={notesId}
              notesOpen={notesOpen}
              onTopicChange={setTopic}
              onToggleNotes={() => setNotesOpen((open) => !open)}
              onNotesChange={setNotes}
              onStart={startExplaining}
            />
          </section>
        )}

        {stage === 'recall' && (
          <section key="recall" className="stage-enter">
            <VoiceRecall
              topic={topic}
              explanation={explanation}
              explanationId={explanationId}
              explanationRef={explanationRef}
              wordCount={wordCount}
              onExplanationChange={setExplanation}
              onAnalyze={analyze}
              onReset={resetSession}
            />
          </section>
        )}

        {stage === 'analysis' && (
          <section key="analysis" className="stage-enter">
            <GapAnalysis
              topic={topic}
              analysis={analysis}
              reply={reply}
              replyId={replyId}
              replySent={replySent}
              onReplyChange={(value) => {
                setReply(value)
                if (replySent) setReplySent(false)
              }}
              onSubmitReply={() => {
                if (!reply.trim()) return
                setReplySent(true)
              }}
              onReset={resetSession}
            />
          </section>
        )}
      </main>
    </div>
  )
}

function StepIndicator({ stage }) {
  const current = STEPS.findIndex((step) => step.id === stage)

  return (
    <ol className="mt-8 flex items-center gap-3 text-sm" aria-label="Session progress">
      {STEPS.map((step, index) => {
        const done = index < current
        const active = index === current
        return (
          <li key={step.id} className="flex items-center gap-3">
            <span className="flex items-center gap-2">
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                  active
                    ? 'bg-indigo-700 text-white'
                    : done
                      ? 'bg-indigo-100 text-indigo-800'
                      : 'bg-white text-slate-400 ring-1 ring-slate-200'
                }`}
              >
                {done ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : index + 1}
              </span>
              <span className={active ? 'font-semibold text-slate-800' : 'text-slate-500'}>
                {step.label}
              </span>
            </span>
            {index < STEPS.length - 1 && (
              <span className={`h-px w-8 sm:w-12 ${done ? 'bg-indigo-300' : 'bg-slate-200'}`} />
            )}
          </li>
        )
      })}
    </ol>
  )
}

function TopicSetup({
  topic,
  topicId,
  notes,
  notesId,
  notesOpen,
  onTopicChange,
  onToggleNotes,
  onNotesChange,
  onStart,
}) {
  return (
    <div className="rounded-3xl bg-white/80 p-6 shadow-[0_20px_50px_-32px_rgba(30,41,59,0.45)] ring-1 ring-slate-200/80 sm:p-8">
      <label htmlFor={topicId} className="block text-sm font-semibold text-slate-700">
        Syllabus topic
      </label>
      <input
        id={topicId}
        value={topic}
        onChange={(event) => onTopicChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') onStart()
        }}
        placeholder="What do you want to teach out loud?"
        className="mt-3 w-full rounded-2xl border border-slate-200 bg-stone-50 px-4 py-3.5 text-lg text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100"
      />

      <div className="mt-4 flex flex-wrap gap-2">
        {QUICK_TOPICS.map((item) => {
          const selected = topic === item
          return (
            <button
              key={item}
              type="button"
              onClick={() => onTopicChange(item)}
              aria-pressed={selected}
              className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
                selected
                  ? 'bg-indigo-700 text-white shadow-sm'
                  : 'bg-indigo-50 text-indigo-800 hover:bg-indigo-100'
              }`}
            >
              {item}
            </button>
          )
        })}
      </div>

      <div className="mt-6 rounded-2xl border border-dashed border-slate-200">
        <button
          type="button"
          onClick={onToggleNotes}
          aria-expanded={notesOpen}
          aria-controls={notesId}
          className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm font-medium text-slate-600"
        >
          <span className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-indigo-600" aria-hidden="true" />
            Reference notes
            <span className="font-normal text-slate-400">optional</span>
          </span>
          <ChevronDown
            className={`h-4 w-4 text-slate-400 transition-transform ${notesOpen ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        </button>
        {notesOpen && (
          <div id={notesId} className="notes-enter px-4 pb-4">
            <label htmlFor={`${notesId}-field`} className="sr-only">
              Reference notes
            </label>
            <textarea
              id={`${notesId}-field`}
              value={notes}
              onChange={(event) => onNotesChange(event.target.value)}
              rows={4}
              placeholder="Paste a definition, formula, or syllabus line to keep beside you. This stays on your side of the desk."
              className="w-full resize-y rounded-xl border border-slate-200 bg-stone-50 px-3.5 py-3 text-sm leading-relaxed text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100"
            />
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={onStart}
        disabled={!topic.trim()}
        className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-700 px-6 py-4 text-lg font-semibold text-white shadow-[0_10px_30px_-12px_rgba(67,56,202,0.8)] transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
      >
        <Mic className="h-5 w-5" aria-hidden="true" />
        Start Explaining
      </button>
    </div>
  )
}

function VoiceRecall({
  topic,
  explanation,
  explanationId,
  explanationRef,
  wordCount,
  onExplanationChange,
  onAnalyze,
  onReset,
}) {
  return (
    <div className="rounded-3xl bg-white/80 p-6 shadow-[0_20px_50px_-32px_rgba(30,41,59,0.45)] ring-1 ring-slate-200/80 sm:p-8">
      <p className="text-xs font-semibold tracking-[0.16em] text-indigo-700 uppercase">Now teaching</p>
      <h2 className="mt-2 font-serif text-3xl font-medium text-slate-900">{topic}</h2>
      <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600">
        Press your Wispr Flow hotkey and explain this concept out loud in your own words as if
        teaching a beginner.
      </p>

      <label htmlFor={explanationId} className="sr-only">
        Spoken explanation
      </label>
      <textarea
        id={explanationId}
        ref={explanationRef}
        value={explanation}
        onChange={(event) => onExplanationChange(event.target.value)}
        rows={10}
        placeholder="Your spoken explanation will land here as Wispr Flow dictates…"
        className="mt-6 w-full resize-y rounded-2xl border border-slate-200 bg-stone-50 px-4 py-4 text-lg leading-relaxed text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100"
      />

      <div className="mt-3 flex items-center justify-between text-sm text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" aria-hidden="true" />
          Listening for dictation in this box
        </span>
        <span aria-live="polite">
          {wordCount} {wordCount === 1 ? 'word' : 'words'}
        </span>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          onClick={onAnalyze}
          disabled={wordCount === 0}
          className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-indigo-700 px-5 py-3.5 text-base font-semibold text-white transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          Analyze My Explanation
        </button>
        <button
          type="button"
          onClick={onReset}
          className="flex items-center justify-center gap-2 rounded-2xl bg-white px-5 py-3.5 text-base font-semibold text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-50"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Reset
        </button>
      </div>
    </div>
  )
}

function GapAnalysis({
  topic,
  analysis,
  reply,
  replyId,
  replySent,
  onReplyChange,
  onSubmitReply,
  onReset,
}) {
  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.16em] text-indigo-700 uppercase">
            Gap analysis
          </p>
          <h2 className="mt-1 font-serif text-3xl font-medium text-slate-900">{topic}</h2>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="mb-1 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-800"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          New topic
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <article className="rounded-3xl bg-white p-5 ring-1 ring-slate-200/80 sm:col-span-2 sm:p-6">
          <p className="text-sm font-medium text-slate-500">Accuracy score</p>
          <p className="mt-2 flex items-baseline gap-1 font-serif text-slate-900">
            <span className="text-5xl font-medium">{analysis.score}</span>
            <span className="text-2xl text-slate-400">/100</span>
          </p>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-indigo-600"
              style={{ width: `${analysis.score}%` }}
            />
          </div>
          <p className="mt-3 text-sm text-slate-500">
            A placeholder reading of how completely this explanation would teach a beginner.
          </p>
        </article>

        <InsightCard
          title="What you nailed"
          tone="green"
          icon={Check}
          items={analysis.nailed}
        />
        <InsightCard
          title="Missing concepts"
          tone="amber"
          icon={TriangleAlert}
          items={analysis.missing}
        />
        <InsightCard
          title="Fuzzy jargon"
          tone="blue"
          icon={CircleHelp}
          items={analysis.fuzzy}
          className="sm:col-span-2"
        />
      </div>

      <article className="rounded-3xl bg-white p-6 ring-1 ring-indigo-100 shadow-[0_18px_40px_-28px_rgba(67,56,202,0.55)]">
        <p className="text-xs font-semibold tracking-[0.16em] text-indigo-700 uppercase">
          Follow-up question
        </p>
        <p className="mt-3 font-serif text-2xl leading-snug text-slate-900">{analysis.followUp}</p>
        <label htmlFor={replyId} className="mt-5 block text-sm font-medium text-slate-600">
          Say your answer out loud. Wispr Flow can dictate it here.
        </label>
        <textarea
          id={replyId}
          value={reply}
          onChange={(event) => onReplyChange(event.target.value)}
          rows={4}
          placeholder="Your spoken reply will appear here…"
          className="mt-2 w-full resize-y rounded-2xl border border-slate-200 bg-stone-50 px-4 py-3 text-base leading-relaxed text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100"
        />
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={onSubmitReply}
            disabled={!reply.trim()}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-indigo-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            Submit Reply
          </button>
          {replySent && (
            <p className="text-sm text-emerald-700" role="status">
              Reply received. A later round can pick up from this answer.
            </p>
          )}
        </div>
      </article>
    </div>
  )
}

const TONES = {
  green: {
    card: 'bg-emerald-50/70 ring-emerald-100',
    icon: 'bg-emerald-100 text-emerald-700',
    bullet: 'text-emerald-600',
    title: 'text-emerald-950',
  },
  amber: {
    card: 'bg-amber-50/80 ring-amber-100',
    icon: 'bg-amber-100 text-amber-700',
    bullet: 'text-amber-600',
    title: 'text-amber-950',
  },
  blue: {
    card: 'bg-sky-50/80 ring-sky-100',
    icon: 'bg-sky-100 text-sky-700',
    bullet: 'text-sky-600',
    title: 'text-sky-950',
  },
}

function InsightCard({ title, tone, icon: Icon, items, className = '' }) {
  const colors = TONES[tone]
  return (
    <article className={`rounded-3xl p-5 ring-1 ${colors.card} ${className}`}>
      <div className="flex items-center gap-2.5">
        <span className={`flex h-8 w-8 items-center justify-center rounded-full ${colors.icon}`}>
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
        <h3 className={`text-sm font-semibold ${colors.title}`}>{title}</h3>
      </div>
      <ul className="mt-4 space-y-2.5">
        {items.map((item) => (
          <li key={item} className="flex gap-2.5 text-sm leading-relaxed text-slate-700">
            <span className={`mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-current ${colors.bullet}`} />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </article>
  )
}

export default App
