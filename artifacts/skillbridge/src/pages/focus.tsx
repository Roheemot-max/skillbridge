import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { Check } from "lucide-react";
import { useGetProfile, useListCareerTracks, useUpdateProfile } from "@workspace/api-client-react";
import { ErrorCard, PageHeader } from "@/components/shell";
import { invalidateAll } from "@/lib/sb";
import { cn } from "@/lib/utils";

const pr = { high: "bg-[hsl(22_92%_93%)] text-[hsl(22_80%_38%)]", medium: "bg-[hsl(45_100%_90%)] text-[hsl(38_80%_30%)]", foundation: "bg-secondary text-primary" };
const prLabel = { high: "High priority", medium: "Medium", foundation: "Foundation" };

export default function Focus() {
  const qc = useQueryClient();
  const [, go] = useLocation();
  const { data: p } = useGetProfile();
  const { data: tracks, isLoading, isError, refetch } = useListCareerTracks();
  const [sel, setSel] = useState<number | null>(null);
  useEffect(() => { if (sel === null && (p || tracks)) setSel(p?.selectedTrackId ?? tracks?.find((t) => t.isRecommended)?.id ?? null); }, [p, tracks, sel]);
  const save = useUpdateProfile({ mutation: { onSuccess: () => { invalidateAll(qc); go("/learn"); } } });
  const track = tracks?.find((t) => t.id === sel);
  if (isError) return <ErrorCard onRetry={() => refetch()} />;
  return (
    <div>
      <PageHeader title="Choose your focus" sub="Based on your skills check, here's how close you are to each role." />
      <div className="grid md:grid-cols-3 gap-3">
        {isLoading && [0, 1, 2].map((i) => <div key={i} className="h-40 rounded-2xl bg-muted animate-pulse" />)}
        {tracks?.map((t) => {
          const on = t.id === sel;
          return (
            <button key={t.id} onClick={() => setSel(t.id)} data-testid={`card-track-${t.id}`}
              className={cn("text-left p-5 rounded-2xl border-2 transition-all", on ? "border-primary sb-blue" : "border-transparent bg-card shadow-sm hover:border-input")}>
              <div className="flex justify-between items-start">
                {t.isRecommended ? <span className="text-[11px] font-bold uppercase tracking-wider bg-accent text-white rounded-full px-2 py-0.5">Recommended</span> : <span />}
                <span className={cn("h-6 w-6 rounded-full border-2 grid place-items-center", on ? "bg-primary border-primary text-white" : "border-input")}>{on && <Check className="h-3.5 w-3.5 sb-pop" />}</span>
              </div>
              <div className="font-display font-bold text-lg mt-3">{t.name}</div>
              <div className="flex items-baseline gap-2 mt-1"><span className="font-display text-3xl font-extrabold text-primary">{t.matchPercent}%</span><span className="text-sm text-muted-foreground">match</span></div>
              <div className="h-1.5 rounded-full bg-white/80 mt-3 overflow-hidden"><div className="h-full bg-primary rounded-full" style={{ width: `${t.matchPercent}%` }} /></div>
              <div className="text-xs text-muted-foreground mt-2">{t.gapsToClose} gaps to close · ~{t.estimatedMonths} months</div>
            </button>
          );
        })}
      </div>
      {track && (
        <section className="sb-card p-5 mt-6 sb-rise" key={track.id}>
          <h2 className="font-bold text-lg">Skills for {track.name}</h2>
          <p className="text-sm text-muted-foreground">{track.description}</p>
          <ul className="mt-3 divide-y">{track.skills.map((s) => (
            <li key={s.id} className="py-3 flex items-center gap-3">
              <span className={cn("h-6 w-6 rounded-full grid place-items-center", s.completed ? "bg-[hsl(152_60%_40%)] text-white" : "border-2 border-input")}>{s.completed && <Check className="h-3.5 w-3.5" />}</span>
              <div className="flex-1"><div className="text-sm font-medium">{s.name}</div>{s.subtitle && <div className="text-xs text-muted-foreground">{s.subtitle}</div>}</div>
              <span className={cn("text-[11px] font-semibold rounded-full px-2 py-0.5", pr[s.priority])}>{prLabel[s.priority]}</span>
            </li>))}</ul>
        </section>
      )}
      <button disabled={!sel || save.isPending} onClick={() => sel && save.mutate({ data: { selectedTrackId: sel } })} data-testid="button-build-learning-path"
        className="mt-6 w-full md:w-auto h-12 px-8 rounded-xl bg-primary text-primary-foreground font-semibold disabled:opacity-60">{save.isPending ? "Building..." : "Build my learning path"}</button>
    </div>
  );
}
