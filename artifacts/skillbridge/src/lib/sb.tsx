import { BarChart3, Code2, Database, LineChart, Palette, Rocket } from "lucide-react";
import type { QueryClient } from "@tanstack/react-query";
import {
  getGetDashboardQueryKey,
  getGetProfileQueryKey,
  getGetProgressQueryKey,
  getListCareerTracksQueryKey,
} from "@workspace/api-client-react";
import { cn } from "@/lib/utils";

const icons = { code: Code2, chart: BarChart3, database: Database, stats: LineChart, design: Palette, product: Rocket };

export function CourseIcon({ type, className, size = "md" }: { type: string; className?: string; size?: "sm" | "md" | "lg" }) {
  const Icon = icons[type as keyof typeof icons] ?? Code2;
  const box = size === "lg" ? "h-20 w-20 rounded-3xl" : size === "sm" ? "h-10 w-10 rounded-xl" : "h-12 w-12 rounded-2xl";
  const ic = size === "lg" ? "h-9 w-9" : size === "sm" ? "h-5 w-5" : "h-6 w-6";
  return (
    <div className={cn("sb-blue grid place-items-center shrink-0 text-primary", box, className)}>
      <Icon className={ic} strokeWidth={2} />
    </div>
  );
}

export function invalidateAll(qc: QueryClient) {
  qc.invalidateQueries({ queryKey: getGetDashboardQueryKey() });
  qc.invalidateQueries({ queryKey: getGetProfileQueryKey() });
  qc.invalidateQueries({ queryKey: getGetProgressQueryKey() });
  qc.invalidateQueries({ queryKey: getListCareerTracksQueryKey() });
  qc.invalidateQueries({ queryKey: ["/api/courses"] });
  qc.invalidateQueries({ predicate: (q) => String(q.queryKey[0] ?? "").startsWith("/api/courses") });
}

export function Logo({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div className="h-8 w-8 rounded-xl bg-primary grid place-items-center">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="hsl(22 92% 60%)" strokeWidth="2.5" strokeLinecap="round">
          <path d="M3 17c3-7 15-7 18 0" />
          <path d="M7 17v-3M12 17v-5M17 17v-3" stroke="white" />
        </svg>
      </div>
      <span className="font-display font-extrabold text-primary text-lg">SkillBridge</span>
    </div>
  );
}

export function ScoreRing({ value, size = 120, stroke = 10, light = false }: { value: number; size?: number; stroke?: number; light?: boolean }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} stroke={light ? "rgba(255,255,255,.18)" : "hsl(214 90% 93%)"} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} strokeLinecap="round"
          stroke="hsl(22 92% 56%)" strokeDasharray={c} strokeDashoffset={c - (c * Math.min(100, value)) / 100}
          style={{ transition: "stroke-dashoffset 1s cubic-bezier(.2,.7,.2,1)" }} />
      </svg>
      <div className="absolute text-center">
        <div className={cn("font-display font-extrabold", light ? "text-white" : "text-primary")} style={{ fontSize: size * 0.26 }}>{value}%</div>
        <div className={cn("text-[10px] uppercase tracking-wider", light ? "text-white/70" : "text-muted-foreground")}>job-ready</div>
      </div>
    </div>
  );
}

export function Bar({ value, className }: { value: number; className?: string }) {
  return (
    <div className={cn("h-2 rounded-full bg-secondary overflow-hidden", className)}>
      <div className="h-full rounded-full bg-primary origin-left transition-transform duration-700" style={{ transform: `scaleX(${Math.min(100, value) / 100})` }} />
    </div>
  );
}
