import { Link } from "wouter";
import { ArrowRight, Check, Clock, PlayCircle, Sparkles } from "lucide-react";
import { useGetDashboard } from "@workspace/api-client-react";
import { Bar, CourseIcon, ScoreRing } from "@/lib/sb";
import { CourseCard, CourseSkeleton } from "@/components/course-card";
import { ErrorCard } from "@/components/shell";
import { cn } from "@/lib/utils";

export default function Home() {
  const { data, isLoading, isError, refetch } = useGetDashboard();
  if (isError) return <ErrorCard onRetry={() => refetch()} />;
  if (isLoading || !data) return <div className="space-y-4"><div className="h-10 w-48 bg-muted rounded animate-pulse" /><div className="h-48 rounded-3xl bg-muted animate-pulse" /><CourseSkeleton /><CourseSkeleton /></div>;
  const { profile, activeTrack, continueCourse, recommendedCourses } = data;
  const first = profile.fullName.split(" ")[0];
  const done = activeTrack.skills.filter((s) => s.completed).length;
  return (
    <div className="space-y-8">
      <div>
        <p className="text-muted-foreground text-sm">{new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</p>
        <h1 className="text-3xl md:text-4xl font-extrabold mt-1" data-testid="text-greeting">Hi {first}</h1>
      </div>

      <section className="rounded-3xl bg-primary text-primary-foreground p-6 md:p-8 relative overflow-hidden grid md:grid-cols-[auto_1fr] gap-6 items-center">
        <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-accent/20" />
        <div className="absolute right-24 -bottom-20 h-40 w-40 rounded-full bg-white/5" />
        <ScoreRing value={profile.jobReadyScore} light size={128} />
        <div className="relative">
          <div className="text-xs uppercase tracking-wider text-white/60 font-semibold">Active career track</div>
          <div className="font-display text-2xl font-extrabold mt-1" data-testid="text-track">{activeTrack.name}</div>
          <div className="flex flex-wrap gap-4 mt-3 text-sm text-white/80">
            <span><b className="text-white">{data.completedModulesCount}</b>/{data.totalModulesCount} modules</span>
            <span><b className="text-white">{data.hoursLogged}</b> hrs logged</span>
            <span><b className="text-white">{activeTrack.gapsToClose}</b> gaps to close</span>
          </div>
          <Link href="/progress" className="inline-flex items-center gap-1.5 mt-4 text-sm font-semibold text-accent" data-testid="link-view-progress">See full progress <ArrowRight className="h-4 w-4" /></Link>
        </div>
      </section>

      <div className="grid lg:grid-cols-[1.4fr_1fr] gap-8">
        <div className="space-y-8">
          <section>
            <h2 className="font-bold text-lg mb-3">Continue learning</h2>
            {continueCourse ? (
              <Link href={`/courses/${continueCourse.id}`} className="sb-card p-5 block hover:-translate-y-0.5 transition-transform" data-testid="card-continue">
                <div className="flex gap-4 items-center">
                  <CourseIcon type={continueCourse.iconType} size="md" />
                  <div className="flex-1 min-w-0"><div className="font-display font-bold">{continueCourse.title}</div><div className="text-sm text-muted-foreground">{continueCourse.provider}</div></div>
                  <PlayCircle className="h-9 w-9 text-accent shrink-0" />
                </div>
                <div className="flex justify-between text-xs mt-4 mb-1.5 text-muted-foreground"><span>{continueCourse.completedModules} of {continueCourse.totalModules} modules</span><span className="font-bold text-primary">{continueCourse.progressPercent}%</span></div>
                <Bar value={continueCourse.progressPercent} />
              </Link>
            ) : (
              <div className="sb-card p-6 text-center border-dashed">
                <p className="font-semibold">Nothing in progress yet</p>
                <p className="text-sm text-muted-foreground mt-1">Pick a course from your path to get moving.</p>
                <Link href="/learn" className="inline-flex mt-4 h-10 px-5 items-center rounded-xl bg-primary text-primary-foreground font-semibold text-sm" data-testid="button-browse">Browse your path</Link>
              </div>
            )}
          </section>
          <section>
            <div className="flex justify-between items-center mb-3"><h2 className="font-bold text-lg">Recommended for you</h2><Link href="/learn" className="text-sm text-primary font-semibold" data-testid="link-see-all">See all</Link></div>
            <div className="space-y-3">{recommendedCourses.map((c) => <CourseCard key={c.id} course={c} />)}</div>
          </section>
        </div>
        <div className="space-y-6">
          <section className="sb-card p-5">
            <div className="flex justify-between items-center"><h2 className="font-bold">Career pathway</h2><span className="text-xs text-muted-foreground">{done}/{activeTrack.skills.length} skills</span></div>
            <ol className="mt-4 relative">
              {activeTrack.skills.map((s, i) => (
                <li key={s.id} className="flex gap-3 pb-4 last:pb-0 relative" data-testid={`row-pathway-${s.id}`}>
                  {i < activeTrack.skills.length - 1 && <span className={cn("absolute left-[11px] top-6 bottom-0 w-0.5", s.completed ? "bg-primary" : "bg-border")} />}
                  <span className={cn("h-6 w-6 rounded-full grid place-items-center shrink-0 z-10", s.completed ? "bg-primary text-white" : "bg-card border-2 border-input")}>{s.completed && <Check className="h-3.5 w-3.5" />}</span>
                  <div className="-mt-0.5"><div className={cn("text-sm font-medium", s.completed && "text-muted-foreground line-through")}>{s.name}</div>{s.subtitle && <div className="text-xs text-muted-foreground">{s.subtitle}</div>}</div>
                </li>
              ))}
            </ol>
          </section>
          <Link href="/assistant" className="block rounded-2xl border-2 border-dashed border-accent/50 p-5 hover:bg-card transition-colors" data-testid="card-ask-ai">
            <Sparkles className="h-6 w-6 text-accent" />
            <div className="font-display font-bold mt-2">Stuck on a concept?</div>
            <p className="text-sm text-muted-foreground mt-1">Ask the AI assistant to explain it simply, with examples from your track.</p>
            <span className="inline-flex items-center gap-1 mt-3 text-sm font-semibold text-accent"><Clock className="h-3.5 w-3.5" />Answers in seconds</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
