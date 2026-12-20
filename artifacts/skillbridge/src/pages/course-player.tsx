import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearch } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Lightbulb,
  PlayCircle,
  Sparkles,
  Trophy,
} from "lucide-react";
import {
  getGetCourseQueryKey,
  useEnrollCourse,
  useGetCourse,
  useToggleModuleCompletion,
  type CourseDetail,
} from "@workspace/api-client-react";
import { Bar, invalidateAll } from "@/lib/sb";
import { ErrorCard } from "@/components/shell";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface LessonContent {
  summary: string;
  keyPoints: string[];
  exampleTitle: string;
  exampleBody: string;
  practiceTask: string;
  checkQuestion: string;
  checkOptions: string[];
  correctIndex: number;
}

function buildLessonContent(
  courseTitle: string,
  trackName: string,
  moduleTitle: string,
  orderIndex: number,
): LessonContent {
  const lower = `${courseTitle} ${moduleTitle}`.toLowerCase();

  if (lower.includes("sql") || lower.includes("join") || lower.includes("database")) {
    return {
      summary: `In this lesson on "${moduleTitle}", you'll learn how real ${trackName} teams pull clean answers out of relational databases without manual spreadsheet copy-pasting.`,
      keyPoints: [
        "Start with SELECT and FROM to inspect 5–10 sample rows before aggregating.",
        "Use WHERE to filter raw rows first, and GROUP BY + HAVING when summarizing totals.",
        "Always check your JOIN keys (INNER vs LEFT JOIN) so you never accidentally drop or double-count records.",
      ],
      exampleTitle: "Real-world example: Customer orders",
      exampleBody:
        "SELECT c.full_name, COUNT(o.id) AS orders, COALESCE(SUM(o.amount), 0) AS total_spent\nFROM customers c\nLEFT JOIN orders o ON c.id = o.customer_id\nGROUP BY c.full_name\nORDER BY total_spent DESC;",
      practiceTask:
        "Write down how you would modify the query above to show only customers who placed at least 2 orders in the last 30 days.",
      checkQuestion: "Which JOIN keeps every customer even if they have 0 orders?",
      checkOptions: ["INNER JOIN", "LEFT JOIN", "CROSS JOIN"],
      correctIndex: 1,
    };
  }

  if (lower.includes("python") || lower.includes("pandas") || lower.includes("javascript") || lower.includes("react") || lower.includes("api")) {
    return {
      summary: `This hands-on module covers "${moduleTitle}" — one of the highest-impact technical building blocks for ${trackName} roles.`,
      keyPoints: [
        "Break every problem into three small steps: inspect the input, transform it cleanly, and verify the output.",
        "Write small, readable functions with descriptive variable names rather than long one-liners.",
        "Test edge cases early (empty values, missing fields, unexpected types) before moving on.",
      ],
      exampleTitle: "Practical code pattern",
      exampleBody:
        "// Step 1: Validate & clean input\n// Step 2: Transform into the structure your team needs\n// Step 3: Verify with 2–3 quick test cases before shipping",
      practiceTask:
        `Open a scratchpad or notebook and build a 10-line mini-example applying "${moduleTitle}" to a small sample dataset or user flow.`,
      checkQuestion: "What is the best first step when tackling a new coding or data problem?",
      checkOptions: [
        "Memorize syntax before looking at the data",
        "Inspect the input and break the task into small verifiable steps",
        "Skip edge cases until production",
      ],
      correctIndex: 1,
    };
  }

  if (lower.includes("cia") || lower.includes("security") || lower.includes("linux") || lower.includes("siem") || lower.includes("threat") || lower.includes("incident")) {
    return {
      summary: `In "${moduleTitle}", you'll build practical defensive judgment used daily by entry-level ${trackName} analysts.`,
      keyPoints: [
        "Confidentiality, Integrity, and Availability (the CIA triad) guide every risk decision.",
        "Always correlate alerts with timestamps, source IPs, and user context before escalating.",
        "Clear, chronological documentation turns a raw alert into an actionable incident report.",
      ],
      exampleTitle: "SOC analyst triage checklist",
      exampleBody:
        "1. Verify: Is the alert a true positive or expected admin activity?\n2. Scope: Which host, account, and timeframe are affected?\n3. Contain & Document: Isolate compromised credentials and record exact evidence.",
      practiceTask:
        `Draft a 4-line incident summary for "${moduleTitle}" explaining what happened, the potential impact, and the recommended next action.`,
      checkQuestion: "In the CIA security triad, what does 'Integrity' protect against?",
      checkOptions: [
        "Unauthorized modification or tampering with data",
        "Slow internet speeds",
        "Forgetting a username",
      ],
      correctIndex: 0,
    };
  }

  if (lower.includes("figma") || lower.includes("wireframe") || lower.includes("ux") || lower.includes("usability") || lower.includes("design")) {
    return {
      summary: `In "${moduleTitle}", you'll practice the exact workflow ${trackName} teams use to turn user needs into clean, intuitive interfaces.`,
      keyPoints: [
        "Start with the user's goal and information hierarchy before picking colors or shadows.",
        "Use consistent spacing, Auto Layout, and reusable components so screens stay effortless to update.",
        "Test your flow with 3–5 real people early — watching where they hesitate reveals more than guessing.",
      ],
      exampleTitle: "Design critique framework",
      exampleBody:
        "Ask on every screen:\n• What is the single primary action here?\n• Can a first-time user understand it in 3 seconds?\n• What happens on empty, loading, and error states?",
      practiceTask:
        `Sketch or wireframe one screen applying "${moduleTitle}" and label the primary user action and one edge case.`,
      checkQuestion: "Why should you test low-fidelity flows before polishing final visuals?",
      checkOptions: [
        "Because fixing structural UX issues is much faster before visual polish",
        "Because colors don't matter in products",
        "To skip talking to users later",
      ],
      correctIndex: 0,
    };
  }

  return {
    summary: `Welcome to Module ${orderIndex}: "${moduleTitle}". This lesson gives you a practical, job-ready understanding of this skill for your ${trackName} career path.`,
    keyPoints: [
      `Understand why "${moduleTitle}" matters to hiring managers and day-to-day ${trackName} teams.`,
      "Connect the core framework to a concrete business scenario instead of memorizing abstract definitions.",
      "Document one short takeaway or artifact you can reference in interviews and portfolio projects.",
    ],
    exampleTitle: `How ${trackName} teams apply this`,
    exampleBody:
      `1. Frame the business goal clearly before diving into tools.\n2. Apply "${moduleTitle}" step by step on a focused scope.\n3. Share a concise 3-bullet summary of insights and next steps for stakeholders.`,
    practiceTask:
      `Spend 5 minutes writing a short 3-bullet note explaining "${moduleTitle}" in your own words as if you were answering a recruiter interview question.`,
    checkQuestion: `What makes a ${trackName} portfolio example stand out most to recruiters?`,
    checkOptions: [
      "Listing tools with no context",
      "Showing a clear business problem, your methodology, and actionable takeaways",
      "Copying a template without explaining your decisions",
    ],
    correctIndex: 1,
  };
}

export default function CoursePlayer() {
  const params = useParams<{ courseId: string }>();
  const search = useSearch();
  const id = Number(params.courseId);
  const qc = useQueryClient();
  const { toast } = useToast();
  const key = getGetCourseQueryKey(id);

  const { data: c, isLoading, isError, refetch } = useGetCourse(id, {
    query: { enabled: !!id, queryKey: key },
  });

  const enroll = useEnrollCourse({
    mutation: { onSuccess: () => invalidateAll(qc) },
  });

  const toggleMod = useToggleModuleCompletion({
    mutation: {
      onMutate: ({ moduleId, data }) => {
        qc.setQueryData<CourseDetail>(key, (old) =>
          old
            ? {
                ...old,
                isEnrolled: true,
                modules: old.modules.map((m) =>
                  m.id === moduleId ? { ...m, completed: data.completed } : m,
                ),
              }
            : old,
        );
      },
      onSettled: () => invalidateAll(qc),
    },
  });

  const sortedModules = useMemo(
    () => (c ? [...c.modules].sort((a, b) => a.orderIndex - b.orderIndex) : []),
    [c],
  );

  const requestedModuleId = useMemo(() => {
    const sp = new URLSearchParams(search);
    const m = Number(sp.get("module"));
    return Number.isFinite(m) && m > 0 ? m : null;
  }, [search]);

  const [activeId, setActiveId] = useState<number | null>(null);
  const [selectedQuiz, setSelectedQuiz] = useState<number | null>(null);

  useEffect(() => {
    if (!c || sortedModules.length === 0) return;
    if (requestedModuleId && sortedModules.some((m) => m.id === requestedModuleId)) {
      setActiveId(requestedModuleId);
      return;
    }
    setActiveId((prev) => {
      if (prev && sortedModules.some((m) => m.id === prev)) return prev;
      const firstIncomplete = sortedModules.find((m) => !m.completed);
      return (firstIncomplete ?? sortedModules[0]).id;
    });
  }, [c, sortedModules, requestedModuleId]);

  useEffect(() => {
    setSelectedQuiz(null);
  }, [activeId]);

  useEffect(() => {
    if (c && !c.isEnrolled && !enroll.isPending) {
      enroll.mutate({ courseId: c.id });
    }
  }, [c, enroll]);

  if (isError) return <ErrorCard onRetry={() => refetch()} />;
  if (isLoading || !c || sortedModules.length === 0) {
    return (
      <div className="space-y-4">
        <div className="h-20 rounded-2xl bg-muted animate-pulse" />
        <div className="h-96 rounded-3xl bg-muted animate-pulse" />
      </div>
    );
  }

  const activeIdx = Math.max(
    0,
    sortedModules.findIndex((m) => m.id === activeId),
  );
  const activeMod = sortedModules[activeIdx];
  const nextMod = sortedModules[activeIdx + 1] ?? null;
  const prevMod = sortedModules[activeIdx - 1] ?? null;
  const doneCount = sortedModules.filter((m) => m.completed).length;
  const pct = Math.round((doneCount / sortedModules.length) * 100);

  const lesson = buildLessonContent(
    c.title,
    c.trackName,
    activeMod.title,
    activeMod.orderIndex,
  );

  const handleCompleteAndNext = () => {
    if (!activeMod.completed) {
      toggleMod.mutate({
        courseId: c.id,
        moduleId: activeMod.id,
        data: { completed: true },
      });
      toast({
        title: "Lesson completed!",
        description: nextMod
          ? `Moving on to: ${nextMod.title}`
          : `You finished all modules in ${c.title}!`,
      });
    }
    if (nextMod) {
      setActiveId(nextMod.id);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <div className="space-y-6">
      {/* Top learning header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/courses/${c.id}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-primary"
          data-testid="link-back-course"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to course overview
        </Link>
        <span className="text-xs font-semibold rounded-full sb-blue text-primary px-3 py-1">
          {doneCount}/{sortedModules.length} lessons completed ({pct}%)
        </span>
      </div>

      <div className="sb-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-primary/70">
              {c.trackName} · {c.provider}
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold mt-0.5">
              {c.title}
            </h1>
          </div>
          <Link
            href={`/assistant?course=${encodeURIComponent(`${c.title} — ${activeMod.title}`)}`}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-accent text-accent-foreground font-semibold text-xs hover:brightness-105 transition"
            data-testid="button-player-ask-ai"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Ask AI Tutor
          </Link>
        </div>
        <Bar value={pct} className="mt-3" />
      </div>

      <div className="grid lg:grid-cols-[280px_1fr] gap-6 items-start">
        {/* Lesson playlist */}
        <aside className="sb-card p-4 lg:sticky lg:top-8">
          <div className="font-display font-bold text-sm px-1 mb-3 flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-primary" />
            Course lessons
          </div>
          <ol className="space-y-1.5">
            {sortedModules.map((m, idx) => {
              const isCurrent = m.id === activeMod.id;
              return (
                <li key={m.id}>
                  <button
                    type="button"
                    onClick={() => setActiveId(m.id)}
                    data-testid={`player-module-${m.id}`}
                    className={cn(
                      "w-full text-left p-3 rounded-xl flex items-start gap-2.5 transition-all",
                      isCurrent
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "hover:bg-secondary/70 text-foreground",
                    )}
                  >
                    <span
                      className={cn(
                        "h-6 w-6 rounded-full shrink-0 grid place-items-center text-xs font-bold mt-0.5",
                        m.completed
                          ? isCurrent
                            ? "bg-accent text-white"
                            : "bg-[hsl(152_60%_40%)] text-white"
                          : isCurrent
                            ? "bg-white/20 text-white"
                            : "bg-secondary text-primary",
                      )}
                    >
                      {m.completed ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : idx + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-semibold leading-snug line-clamp-2">
                        {m.title}
                      </div>
                      <div
                        className={cn(
                          "text-[11px] mt-1 flex items-center gap-1",
                          isCurrent ? "text-white/75" : "text-muted-foreground",
                        )}
                      >
                        <Clock className="h-3 w-3" />
                        {m.durationMinutes} min
                      </div>
                    </div>
                  </button>
                </li>
              );
            })}
          </ol>
        </aside>

        {/* Active lesson content */}
        <article className="space-y-5">
          {pct === 100 && (
            <div className="rounded-2xl bg-[hsl(152_60%_94%)] border border-[hsl(152_50%_78%)] p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Trophy className="h-7 w-7 text-[hsl(152_60%_32%)] shrink-0" />
                <div>
                  <div className="font-display font-bold text-[hsl(152_60%_24%)]">
                    Course complete!
                  </div>
                  <p className="text-xs text-[hsl(152_40%_30%)]">
                    Great work — your Job-Ready Score and Progress page have been updated.
                  </p>
                </div>
              </div>
              <Link
                href="/progress"
                className="h-9 px-4 rounded-xl bg-primary text-primary-foreground text-xs font-semibold inline-flex items-center"
              >
                View progress
              </Link>
            </div>
          )}

          <div className="sb-card p-6 sm:p-7 space-y-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                <span className="rounded-full sb-blue text-primary px-3 py-1 inline-flex items-center gap-1">
                  <PlayCircle className="h-3.5 w-3.5" />
                  Module {activeIdx + 1} of {sortedModules.length}
                </span>
                <span className="rounded-full bg-secondary text-muted-foreground px-3 py-1 inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {activeMod.durationMinutes} min lesson
                </span>
                {activeMod.completed && (
                  <span className="rounded-full bg-[hsl(152_60%_90%)] text-[hsl(152_60%_26%)] px-3 py-1 inline-flex items-center gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Completed
                  </span>
                )}
              </div>

              <h2 className="font-display text-2xl sm:text-3xl font-extrabold mt-3 text-foreground" data-testid="text-lesson-title">
                {activeMod.title}
              </h2>
              <p className="text-sm sm:text-base text-muted-foreground mt-2 leading-relaxed">
                {lesson.summary}
              </p>
            </div>

            <div className="space-y-3">
              <h3 className="font-display font-bold text-base text-foreground">
                Key concepts to master
              </h3>
              <ul className="space-y-2.5">
                {lesson.keyPoints.map((pt, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm leading-relaxed">
                    <span className="h-5 w-5 rounded-full sb-blue text-primary text-xs font-bold grid place-items-center shrink-0 mt-0.5">
                      {i + 1}
                    </span>
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl bg-primary text-primary-foreground p-5">
              <div className="text-xs font-bold uppercase tracking-wider text-accent">
                {lesson.exampleTitle}
              </div>
              <pre className="mt-2.5 text-xs sm:text-sm font-mono whitespace-pre-wrap leading-relaxed text-white/90">
                {lesson.exampleBody}
              </pre>
            </div>

            <div className="sb-yellow rounded-2xl p-5 flex gap-3">
              <Lightbulb className="h-5 w-5 text-accent shrink-0 mt-0.5" />
              <div>
                <div className="font-display font-bold text-sm">
                  5-minute hands-on practice
                </div>
                <p className="text-sm mt-1 leading-relaxed text-foreground/90">
                  {lesson.practiceTask}
                </p>
              </div>
            </div>

            {/* Quick comprehension check */}
            <div className="rounded-2xl border border-input p-5 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-primary">
                Quick check
              </div>
              <div className="font-display font-bold text-sm text-foreground">
                {lesson.checkQuestion}
              </div>
              <div className="space-y-2">
                {lesson.checkOptions.map((opt, idx) => {
                  const picked = selectedQuiz === idx;
                  const isCorrect = idx === lesson.correctIndex;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setSelectedQuiz(idx)}
                      data-testid={`quiz-option-${idx}`}
                      className={cn(
                        "w-full text-left px-4 py-3 rounded-xl border text-sm font-medium transition-all",
                        picked && isCorrect
                          ? "border-[hsl(152_60%_40%)] bg-[hsl(152_60%_94%)] text-[hsl(152_60%_24%)]"
                          : picked && !isCorrect
                            ? "border-destructive bg-red-50 text-red-700"
                            : "border-input bg-card hover:border-primary/50",
                      )}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              {selectedQuiz !== null && (
                <p
                  className={cn(
                    "text-xs font-semibold",
                    selectedQuiz === lesson.correctIndex
                      ? "text-[hsl(152_60%_30%)]"
                      : "text-destructive",
                  )}
                >
                  {selectedQuiz === lesson.correctIndex
                    ? "Spot on! You're ready for the next lesson."
                    : "Not quite — try one of the other options."}
                </p>
              )}
            </div>

            {/* Lesson footer actions */}
            <div className="pt-2 border-t flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                disabled={!prevMod}
                onClick={() => prevMod && setActiveId(prevMod.id)}
                className="h-11 px-4 rounded-xl border text-sm font-semibold inline-flex items-center gap-1.5 disabled:opacity-40 hover:bg-secondary transition"
                data-testid="button-prev-lesson"
              >
                <ArrowLeft className="h-4 w-4" />
                Previous
              </button>

              <button
                type="button"
                onClick={handleCompleteAndNext}
                disabled={toggleMod.isPending}
                data-testid="button-complete-lesson"
                className="h-11 px-6 rounded-xl bg-primary text-primary-foreground text-sm font-semibold inline-flex items-center gap-2 hover:brightness-110 transition disabled:opacity-60"
              >
                {activeMod.completed
                  ? nextMod
                    ? "Next lesson"
                    : "Completed"
                  : nextMod
                    ? "Mark complete & next lesson"
                    : "Complete final lesson"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}
