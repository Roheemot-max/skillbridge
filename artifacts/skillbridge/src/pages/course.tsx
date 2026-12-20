import { Link, useLocation, useParams } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Bookmark, Check, CircleCheck, Clock, Lightbulb, Play, Sparkles } from "lucide-react";
import { useEnrollCourse, useGetCourse, useToggleModuleCompletion, useToggleSaveCourse, getGetCourseQueryKey, type CourseDetail } from "@workspace/api-client-react";
import { Bar, CourseIcon, invalidateAll } from "@/lib/sb";
import { ErrorCard } from "@/components/shell";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

export default function Course() {
  const params = useParams<{ courseId: string }>();
  const id = Number(params.courseId);
  const [, go] = useLocation();
  const qc = useQueryClient();
  const { toast } = useToast();
  const key = getGetCourseQueryKey(id);
  const { data: c, isLoading, isError, refetch } = useGetCourse(id, { query: { enabled: !!id, queryKey: key } });
  const enroll = useEnrollCourse({ mutation: { onSuccess: () => { invalidateAll(qc); toast({ title: "You're enrolled", description: "Check off modules as you finish them." }); } } });
  const save = useToggleSaveCourse({ mutation: { onSuccess: (r) => { invalidateAll(qc); toast({ title: (r as { isSaved?: boolean })?.isSaved === false ? "Removed from saved" : "Saved for later" }); } } });
  const mod = useToggleModuleCompletion({ mutation: {
    onMutate: ({ moduleId, data }) => {
      qc.setQueryData<CourseDetail>(key, (old) => old ? { ...old, modules: old.modules.map((m) => m.id === moduleId ? { ...m, completed: data.completed } : m) } : old);
    },
    onSettled: () => invalidateAll(qc),
  } });

  if (isError) return <ErrorCard onRetry={() => refetch()} />;
  if (isLoading || !c) return <div className="space-y-4"><div className="h-56 rounded-3xl bg-muted animate-pulse" /><div className="h-32 rounded-2xl bg-muted animate-pulse" /></div>;
  const done = c.modules.filter((m) => m.completed).length;
  const pct = c.modules.length ? Math.round((done / c.modules.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <Link href="/learn" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-primary" data-testid="link-back"><ArrowLeft className="h-4 w-4" />Back to path</Link>
      <section className="sb-blue rounded-3xl p-6 md:p-8 relative overflow-hidden">
        <div className="absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/60" />
        <div className="relative flex flex-col md:flex-row gap-5 md:items-center">
          <CourseIcon type={c.iconType} size="lg" className="bg-card shadow-sm" />
          <div className="flex-1">
            <div className="text-xs font-semibold uppercase tracking-wider text-primary/70">{c.trackName}</div>
            <h1 className="text-2xl md:text-3xl font-extrabold mt-1" data-testid="text-course-title">{c.title}</h1>
            <div className="flex flex-wrap gap-2 mt-3 text-xs font-medium">
              <span className="rounded-full bg-card px-3 py-1">{c.provider}</span>
              <span className="rounded-full bg-card px-3 py-1 inline-flex items-center gap-1"><Clock className="h-3 w-3" />{c.durationLabel}</span>
              <span className="rounded-full bg-card px-3 py-1">{c.level}</span>
              <span className={cn("rounded-full px-3 py-1", c.isFree ? "bg-[hsl(152_60%_88%)] text-[hsl(152_60%_26%)]" : "bg-card")}>{c.costLabel}</span>
            </div>
          </div>
        </div>
      </section>

      <div className="grid lg:grid-cols-[1.5fr_1fr] gap-6 items-start">
        <div className="space-y-6">
          <div className="sb-yellow rounded-2xl p-5 flex gap-3">
            <Lightbulb className="h-5 w-5 text-accent shrink-0 mt-0.5" />
            <div><div className="font-display font-bold">Why this course?</div><p className="text-sm mt-1 leading-relaxed">{c.whyThisCourse}</p></div>
          </div>
          <section className="sb-card p-5">
            <h2 className="font-bold text-lg">What you'll learn</h2>
            <ul className="mt-3 space-y-2.5">{c.learningOutcomes.map((o, i) => <li key={i} className="flex gap-2.5 text-sm"><CircleCheck className="h-5 w-5 text-[hsl(152_60%_38%)] shrink-0" />{o}</li>)}</ul>
          </section>
          <section className="sb-card p-5">
            <div className="flex justify-between items-center"><h2 className="font-bold text-lg">Modules</h2><span className="text-sm text-muted-foreground" data-testid="text-module-count">{done}/{c.modules.length} done</span></div>
            <Bar value={pct} className="mt-3" />
            {!c.isEnrolled && <p className="text-xs text-muted-foreground mt-3">Start the course to check off modules.</p>}
            <ul className="mt-4 divide-y">
              {[...c.modules].sort((a, b) => a.orderIndex - b.orderIndex).map((m) => (
                <li key={m.id} className="flex items-center gap-2 py-3">
                  <button disabled={!c.isEnrolled} onClick={() => mod.mutate({ courseId: c.id, moduleId: m.id, data: { completed: !m.completed } })} data-testid={`checkbox-module-${m.id}`}
                    className="flex items-center gap-3 flex-1 text-left disabled:opacity-60 group">
                    <span className={cn("h-7 w-7 rounded-lg border-2 shrink-0 grid place-items-center transition-colors", m.completed ? "bg-primary border-primary text-white" : "border-input group-hover:border-primary")}>
                      {m.completed && <Check key="c" className="h-4 w-4 sb-pop" strokeWidth={3} />}
                    </span>
                    <span className={cn("flex-1 text-sm font-medium transition-colors", m.completed && "text-muted-foreground line-through")}>{m.title}</span>
                  </button>
                  <span className="text-xs text-muted-foreground shrink-0">{m.durationMinutes} min</span>
                  {c.isEnrolled && (
                    <Link
                      href={`/courses/${c.id}/learn?module=${m.id}`}
                      className="text-xs font-semibold text-primary hover:underline px-2 py-1 rounded-lg hover:bg-secondary shrink-0"
                      data-testid={`link-open-module-${m.id}`}
                    >
                      Open
                    </Link>
                  )}
                </li>
              ))}
            </ul>
            {c.isEnrolled && (
              <div className="mt-5 pt-4 border-t flex flex-wrap items-center justify-between gap-3">
                <div className="text-sm text-muted-foreground">
                  {pct === 0
                    ? "Ready to begin your first lesson?"
                    : pct === 100
                      ? "You've completed all modules in this course."
                      : `Pick up right where you left off (${done}/${c.modules.length} done).`}
                </div>
                <button
                  type="button"
                  onClick={() => go(`/courses/${c.id}/learn`)}
                  data-testid="button-start-learning-bottom"
                  className="h-11 px-6 rounded-xl bg-primary text-primary-foreground font-semibold text-sm inline-flex items-center gap-2 hover:brightness-110 transition"
                >
                  <Play className="h-4 w-4 fill-current" />
                  {pct === 0 ? "Start course" : pct === 100 ? "Review course" : "Continue course"}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </section>
        </div>
        <div className="space-y-4 lg:sticky lg:top-8">
          <div className="sb-card p-5 space-y-3">
            {c.isEnrolled ? (
              <>
                <div className="rounded-xl bg-primary text-primary-foreground p-4" data-testid="status-enrolled">
                  <div className="text-sm text-white/70">You're enrolled</div>
                  <div className="font-display text-2xl font-extrabold">{pct}% complete</div>
                </div>
                <button
                  type="button"
                  onClick={() => go(`/courses/${c.id}/learn`)}
                  data-testid="button-go-to-course"
                  className="w-full h-12 rounded-xl bg-accent text-accent-foreground font-semibold flex items-center justify-center gap-2 hover:brightness-105 active:scale-[.99] transition shadow-sm"
                >
                  <Play className="h-4 w-4 fill-current" />
                  {pct === 0 ? "Start course" : pct === 100 ? "Review course" : "Continue course"}
                </button>
              </>
            ) : (
              <button onClick={() => enroll.mutate({ courseId: c.id })} disabled={enroll.isPending} className="w-full h-12 rounded-xl bg-primary text-primary-foreground font-semibold disabled:opacity-60" data-testid="button-start-course">{enroll.isPending ? "Enrolling..." : "Enroll in course"}</button>
            )}
            <button onClick={() => save.mutate({ courseId: c.id })} disabled={save.isPending} data-testid="button-save-course"
              className={cn("w-full h-12 rounded-xl border font-semibold flex items-center justify-center gap-2 transition-colors", c.isSaved ? "bg-secondary text-primary border-primary/30" : "bg-card text-primary hover:bg-secondary")}>
              <Bookmark key={String(c.isSaved)} className={cn("h-4 w-4 sb-pop", c.isSaved && "fill-current")} />{c.isSaved ? "Saved" : "Save for later"}
            </button>
          </div>
          <div className="rounded-2xl border-2 border-dashed border-input p-5 bg-card/50">
            <p className="text-sm"><b className="font-display">Stuck on something?</b> Ask the AI assistant to explain it simply.</p>
            <Link href={`/assistant?course=${encodeURIComponent(c.title)}`} className="mt-3 inline-flex items-center gap-2 h-10 px-4 rounded-full bg-accent text-accent-foreground font-semibold text-sm" data-testid="button-ask-ai-course"><Sparkles className="h-4 w-4" />Ask AI</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
