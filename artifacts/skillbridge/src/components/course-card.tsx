import { Link } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { Bookmark, Clock } from "lucide-react";
import { useToggleSaveCourse, type CourseSummary } from "@workspace/api-client-react";
import { Bar, CourseIcon, invalidateAll } from "@/lib/sb";
import { cn } from "@/lib/utils";

export function CourseCard({ course, showProgress }: { course: CourseSummary; showProgress?: boolean }) {
  const qc = useQueryClient();
  const save = useToggleSaveCourse({ mutation: { onSuccess: () => invalidateAll(qc) } });
  const saved = save.isPending ? !course.isSaved : course.isSaved;
  return (
    <div className="sb-card p-4 flex gap-4 items-start hover:-translate-y-0.5 transition-transform group" data-testid={`card-course-${course.id}`}>
      <CourseIcon type={course.iconType} />
      <Link href={`/courses/${course.id}`} className="flex-1 min-w-0" data-testid={`link-course-${course.id}`}>
        <div className="font-display font-bold leading-snug group-hover:text-primary">{course.title}</div>
        <div className="text-sm text-muted-foreground mt-0.5">{course.provider}</div>
        <div className="flex flex-wrap gap-1.5 mt-2.5 text-xs">
          <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5"><Clock className="h-3 w-3" />{course.durationLabel}</span>
          <span className="rounded-full bg-muted px-2 py-0.5">{course.level}</span>
          <span className={cn("rounded-full px-2 py-0.5 font-medium", course.isFree ? "bg-[hsl(152_60%_92%)] text-[hsl(152_60%_28%)]" : "bg-muted")}>{course.costLabel}</span>
          {course.isEnrolled && <span className="rounded-full px-2 py-0.5 bg-primary text-primary-foreground">Enrolled</span>}
        </div>
        {showProgress && course.isEnrolled && (
          <div className="mt-3"><div className="flex justify-between text-xs mb-1 text-muted-foreground"><span>{course.completedModules}/{course.totalModules} modules</span><span className="font-semibold text-primary">{course.progressPercent}%</span></div><Bar value={course.progressPercent} /></div>
        )}
      </Link>
      <button aria-label="Save course" data-testid={`button-save-${course.id}`} onClick={() => save.mutate({ courseId: course.id })}
        className={cn("h-9 w-9 grid place-items-center rounded-full transition-colors", saved ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-primary")}>
        <Bookmark key={String(saved)} className={cn("h-4 w-4 sb-pop", saved && "fill-current")} />
      </button>
    </div>
  );
}

export function CourseSkeleton() {
  return <div className="sb-card p-4 flex gap-4"><div className="h-12 w-12 rounded-2xl bg-muted animate-pulse" /><div className="flex-1 space-y-2"><div className="h-4 w-2/3 bg-muted rounded animate-pulse" /><div className="h-3 w-1/3 bg-muted rounded animate-pulse" /><div className="h-5 w-1/2 bg-muted rounded animate-pulse" /></div></div>;
}
