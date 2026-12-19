import { Link } from "wouter";
import { BarChart3, Check } from "lucide-react";
import { useGetProgress } from "@workspace/api-client-react";
import { ScoreRing } from "@/lib/sb";
import { CourseCard } from "@/components/course-card";
import { ErrorCard, PageHeader } from "@/components/shell";
import { cn } from "@/lib/utils";

const pr = { high: "bg-[hsl(22_92%_93%)] text-[hsl(22_80%_38%)]", medium: "bg-[hsl(45_100%_90%)] text-[hsl(38_80%_30%)]", foundation: "bg-secondary text-primary" };

export default function Progress() {
  const { data, isLoading, isError, refetch } = useGetProgress();
  if (isError) return <ErrorCard onRetry={() => refetch()} />;
  if (isLoading || !data) return <div className="space-y-4"><div className="h-10 w-40 bg-muted rounded animate-pulse" /><div className="h-48 rounded-3xl bg-muted animate-pulse" /></div>;
  if (data.enrolledCourses.length === 0) {
    return (
      <div>
        <PageHeader title="My progress" />
        <div className="sb-card p-10 md:p-14 text-center max-w-lg mx-auto" data-testid="state-no-progress">
          <div className="h-20 w-20 mx-auto rounded-3xl sb-blue grid place-items-center text-primary"><BarChart3 className="h-10 w-10" /></div>
          <h2 className="text-xl font-extrabold mt-5">No progress yet</h2>
          <p className="text-muted-foreground mt-2">You haven't started any courses yet. Start your first course to watch your job-ready score grow.</p>
          <Link href="/learn" className="inline-flex mt-6 h-12 px-6 items-center rounded-xl bg-primary text-primary-foreground font-semibold" data-testid="button-find-courses">Find courses</Link>
        </div>
      </div>
    );
  }
  return (
    <div className="space-y-8">
      <PageHeader title="My progress" sub={`${data.trackName} · ${data.weeklyHours} a week`} />
      <section className="sb-card p-6 grid sm:grid-cols-[auto_1fr] gap-6 items-center">
        <ScoreRing value={data.jobReadyScore} size={140} />
        <div className="grid grid-cols-3 gap-3">
          {[["Skills", `${data.completedSkillsCount}/${data.totalSkillsCount}`], ["Hours logged", data.hoursLogged], ["Est. months", data.estimatedMonths]].map(([l, v]) => (
            <div key={String(l)} className="rounded-2xl bg-muted/60 p-4"><div className="font-display text-2xl font-extrabold text-primary">{v}</div><div className="text-xs text-muted-foreground">{l}</div></div>
          ))}
        </div>
      </section>
      <div className="grid lg:grid-cols-[1.4fr_1fr] gap-8">
        <div className="space-y-8">
          <section><h2 className="font-bold text-lg mb-3">Enrolled courses</h2><div className="space-y-3">{data.enrolledCourses.map((c) => <CourseCard key={c.id} course={c} showProgress />)}</div></section>
          <section><h2 className="font-bold text-lg mb-3">Saved for later</h2>
            {data.savedCourses.length ? <div className="space-y-3">{data.savedCourses.map((c) => <CourseCard key={c.id} course={c} />)}</div>
              : <p className="text-sm text-muted-foreground sb-card p-5">Bookmark courses on your path to keep them here.</p>}</section>
        </div>
        <section className="sb-card p-5 h-fit">
          <h2 className="font-bold">Skill progress</h2>
          <ul className="mt-3 divide-y">{data.skills.map((s) => (
            <li key={s.id} className="py-3 flex items-center gap-3" data-testid={`row-skill-${s.id}`}>
              <span className={cn("h-6 w-6 rounded-full grid place-items-center", s.completed ? "bg-[hsl(152_60%_40%)] text-white" : "border-2 border-input")}>{s.completed && <Check className="h-3.5 w-3.5" />}</span>
              <span className="flex-1 text-sm font-medium">{s.name}</span>
              <span className={cn("text-[11px] font-semibold rounded-full px-2 py-0.5 capitalize", pr[s.priority])}>{s.priority}</span>
            </li>))}</ul>
        </section>
      </div>
    </div>
  );
}
