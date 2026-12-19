import { useEffect, useState } from "react";
import { Search, SearchX, X } from "lucide-react";
import { useListCourses, getListCoursesQueryKey, type ListCoursesFilter } from "@workspace/api-client-react";
import { CourseCard, CourseSkeleton } from "@/components/course-card";
import { ErrorCard, PageHeader } from "@/components/shell";
import { cn } from "@/lib/utils";

const chips: { id: ListCoursesFilter; label: string }[] = [
  { id: "all", label: "All" }, { id: "free", label: "Free" }, { id: "beginner", label: "Beginner" }, { id: "under4weeks", label: "Under 4 weeks" }, { id: "saved", label: "Saved" },
];

export default function Learn() {
  const [filter, setFilter] = useState<ListCoursesFilter>("all");
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  useEffect(() => { const t = setTimeout(() => setSearch(q.trim()), 250); return () => clearTimeout(t); }, [q]);
  const params = { filter, ...(search ? { search } : {}) };
  const { data, isLoading, isError, refetch } = useListCourses(params, { query: { queryKey: getListCoursesQueryKey(params), placeholderData: (p) => p } });
  const clear = () => { setFilter("all"); setQ(""); setSearch(""); };
  return (
    <div>
      <PageHeader title="Your learning path" sub="Hand-picked courses that close your skill gaps." />
      <div className="relative">
        <Search className="absolute left-4 top-3.5 h-5 w-5 text-muted-foreground" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search courses, skills, providers" data-testid="input-search"
          className="w-full h-12 rounded-2xl border bg-card pl-12 pr-10 outline-none focus:border-primary focus:ring-4 focus:ring-primary/10" />
        {q && <button onClick={() => setQ("")} className="absolute right-3 top-3.5 text-muted-foreground" data-testid="button-clear-search"><X className="h-5 w-5" /></button>}
      </div>
      <div className="flex gap-2 overflow-x-auto py-4 -mx-4 px-4 no-scrollbar">
        {chips.map((c) => (
          <button key={c.id} onClick={() => setFilter(c.id)} data-testid={`chip-filter-${c.id}`}
            className={cn("h-9 px-4 rounded-full text-sm font-medium whitespace-nowrap border transition-all active:scale-95", filter === c.id ? "bg-primary text-primary-foreground border-primary shadow-sm" : "bg-card hover:border-primary/50")}>{c.label}</button>
        ))}
      </div>
      {isError ? <ErrorCard onRetry={() => refetch()} /> : isLoading ? <div className="space-y-3">{[0, 1, 2, 3].map((i) => <CourseSkeleton key={i} />)}</div> :
        data && data.length > 0 ? (
          <div className="grid md:grid-cols-2 gap-3">{data.map((c) => <CourseCard key={c.id} course={c} showProgress />)}</div>
        ) : (
          <div className="sb-card p-10 text-center" data-testid="state-empty-courses">
            <div className="h-16 w-16 mx-auto rounded-2xl sb-blue grid place-items-center text-primary"><SearchX className="h-8 w-8" /></div>
            <h3 className="font-bold text-lg mt-4">No courses match these filters</h3>
            <p className="text-sm text-muted-foreground mt-1">Try a different filter or clear your search.</p>
            <button onClick={clear} className="mt-5 h-10 px-5 rounded-xl bg-primary text-primary-foreground font-semibold" data-testid="button-clear-filters">Clear filters</button>
          </div>
        )}
    </div>
  );
}
