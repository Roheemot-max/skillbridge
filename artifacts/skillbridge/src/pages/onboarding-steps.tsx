import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Check, Clock, Lightbulb, Rocket, Sprout, TrendingUp } from "lucide-react";
import { useGetProfile, useListCareerTracks, useUpdateProfile, type ProfileUpdateGoalType } from "@workspace/api-client-react";
import { Logo, invalidateAll } from "@/lib/sb";
import { primaryBtn } from "@/pages/auth";
import { cn } from "@/lib/utils";

function Frame({ back, step, title, sub, children, footer }: { back: string; step?: string; title: string; sub?: string; children: ReactNode; footer: ReactNode }) {
  return (
    <div className="min-h-[100dvh] max-w-xl mx-auto px-6 py-8 flex flex-col">
      <div className="flex items-center justify-between">
        <Link href={back} className="h-10 w-10 grid place-items-center rounded-full bg-card border" data-testid="button-back"><ArrowLeft className="h-5 w-5" /></Link>
        <Logo />
        <span className="w-10" />
      </div>
      <div className="flex-1 sb-rise">
        {step && <div className="mt-8 text-sm font-semibold text-accent">{step}</div>}
        <h1 className={cn("text-3xl font-extrabold", step ? "mt-1" : "mt-8")}>{title}</h1>
        {sub && <p className="text-muted-foreground mt-2">{sub}</p>}
        <div className="mt-8">{children}</div>
      </div>
      <div className="pt-6">{footer}</div>
    </div>
  );
}

function useSave(next: string) {
  const qc = useQueryClient();
  const [, go] = useLocation();
  return useUpdateProfile({ mutation: { onSuccess: () => { invalidateAll(qc); go(next); } } });
}

export function Goal() {
  const { data: p } = useGetProfile();
  const qc = useQueryClient();
  const [, go] = useLocation();
  const [goal, setGoal] = useState<ProfileUpdateGoalType>("level_up");
  useEffect(() => { if (p?.goalType) setGoal(p.goalType); }, [p?.goalType]);
  const save = useUpdateProfile({
    mutation: {
      onSuccess: () => {
        invalidateAll(qc);
        go(goal === "level_up" ? "/onboarding/skills-areas" : "/onboarding/plan");
      },
    },
  });
  const opts = [
    { id: "starting_out" as const, icon: Sprout, t: "I'm just starting out", d: "I want to learn a new skill from the basics." },
    { id: "level_up" as const, icon: TrendingUp, t: "I want to level up", d: "I already have some skills and want to see how job-ready I am." },
  ];
  return (
    <Frame back="/intro" title="What brings you here?" sub="Tell us where you're starting from so we can guide you the right way."
      footer={<button className={primaryBtn} disabled={save.isPending} onClick={() => save.mutate({ data: { goalType: goal } })} data-testid="button-continue">Continue</button>}>
      <div className="space-y-3">
        {opts.map((o) => {
          const on = goal === o.id;
          return (
            <button key={o.id} onClick={() => setGoal(o.id)} data-testid={`card-goal-${o.id}`}
              className={cn("w-full text-left p-5 rounded-2xl border-2 flex gap-4 items-center transition-all", on ? "border-primary sb-blue" : "border-input bg-card hover:border-primary/40")}>
              <div className="flex-1"><div className="font-display font-bold text-foreground">{o.t}</div><div className="text-sm text-muted-foreground mt-0.5">{o.d}</div></div>
              <span className={cn("h-6 w-6 rounded-full border-2 shrink-0 grid place-items-center", on ? "bg-primary border-primary text-white" : "border-input")}>{on && <span className="h-2.5 w-2.5 rounded-full bg-white" />}</span>
            </button>
          );
        })}
      </div>
    </Frame>
  );
}

const HOURS = ["2-4 hours", "5-8 hours", "10+ hours"];

export function Plan() {
  const { data: p } = useGetProfile();
  const { data: tracks, isLoading } = useListCareerTracks();
  const [track, setTrack] = useState<number | null>(null);
  const [hours, setHours] = useState("5-8 hours");
  useEffect(() => { if (p) { setTrack((t) => t ?? p.selectedTrackId); if (HOURS.includes(p.weeklyHours)) setHours(p.weeklyHours); } }, [p]);
  const save = useSave("/onboarding/starter-path");
  return (
    <Frame back="/onboarding/goal" step="Step 1 of 2" title="What would you like to learn?" sub="Pick a career track and how much time you can give each week."
      footer={<button className={primaryBtn} disabled={!track || save.isPending} onClick={() => track && save.mutate({ data: { selectedTrackId: track, weeklyHours: hours } })} data-testid="button-build-path">{save.isPending ? "Building..." : "Build my starter path"}</button>}>
      <div className="text-sm font-semibold mb-3">Career track</div>
      <div className="flex flex-wrap gap-2">
        {isLoading && [0, 1, 2].map((i) => <div key={i} className="h-10 w-32 rounded-full bg-muted animate-pulse" />)}
        {tracks?.map((t) => (
          <button key={t.id} onClick={() => setTrack(t.id)} data-testid={`chip-track-${t.id}`}
            className={cn("h-10 px-4 rounded-full border text-sm font-medium transition-all active:scale-95", track === t.id ? "bg-primary text-primary-foreground border-primary" : "bg-card hover:border-primary")}>{t.name}</button>
        ))}
      </div>
      <div className="text-sm font-semibold mt-8 mb-3 flex items-center gap-2"><Clock className="h-4 w-4" />Time per week</div>
      <div className="grid grid-cols-3 gap-2">
        {HOURS.map((h) => (
          <button key={h} onClick={() => setHours(h)} data-testid={`option-hours-${h}`}
            className={cn("h-16 rounded-2xl border-2 font-display font-bold transition-all", hours === h ? "border-primary sb-blue text-primary" : "border-transparent bg-card shadow-sm")}>{h}</button>
        ))}
      </div>
    </Frame>
  );
}

export function StarterPath() {
  const { data: p, isLoading } = useGetProfile();
  const { data: tracks } = useListCareerTracks();
  const t = tracks?.find((x) => x.id === p?.selectedTrackId) ?? tracks?.[0];
  const save = useSave("/learn");
  return (
    <Frame back="/onboarding/plan" step="Step 2 of 2" title="Your starter path" sub="Here's the shortest route we can see from where you are."
      footer={<button className={primaryBtn} disabled={save.isPending} onClick={() => save.mutate({ data: { onboardingCompleted: true } })} data-testid="button-start-learning">Start learning</button>}>
      {isLoading || !t ? <div className="h-64 rounded-2xl bg-muted animate-pulse" /> : (
        <>
          <div className="rounded-2xl bg-primary text-primary-foreground p-6 relative overflow-hidden">
            <div className="absolute -right-10 -bottom-10 h-40 w-40 rounded-full bg-accent/30" />
            <Rocket className="h-6 w-6 text-accent" />
            <div className="font-display text-2xl font-extrabold mt-3" data-testid="text-track">{t.name}</div>
            <div className="mt-4 flex items-center gap-3 text-sm"><span className="font-bold">0%</span><div className="flex-1 h-1.5 rounded-full bg-white/20"><div className="h-full w-1/12 bg-accent rounded-full" /></div><span className="font-bold">Job-ready</span></div>
            <div className="mt-3 text-white/75 text-sm">About <b className="text-white">{t.estimatedMonths} months</b> at {p?.weeklyHours} a week</div>
          </div>
          <div className="mt-6 text-sm font-semibold mb-2">Skills you'll build</div>
          <ol className="space-y-2">
            {t.skills.slice(0, 5).map((s, i) => (
              <li key={s.id} className="sb-card p-3.5 flex items-center gap-3" data-testid={`row-skill-${s.id}`}>
                <span className="h-7 w-7 rounded-full sb-blue text-primary text-xs font-bold grid place-items-center">{i + 1}</span>
                <span className="font-medium flex-1">{s.name}</span>
              </li>
            ))}
          </ol>
          <div className="sb-yellow rounded-2xl p-4 mt-5 flex gap-3 text-sm">
            <Lightbulb className="h-5 w-5 text-accent shrink-0" />
            <div>Already know some of this? <Link href="/focus" className="font-semibold text-primary underline underline-offset-2" data-testid="link-skills-check">Take a quick skills check</Link> to skip what you've mastered.</div>
          </div>
        </>
      )}
    </Frame>
  );
}
