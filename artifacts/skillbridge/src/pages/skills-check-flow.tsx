import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { ChevronLeft } from "lucide-react";
import { useListCareerTracks, useUpdateProfile } from "@workspace/api-client-react";
import { invalidateAll } from "@/lib/sb";
import { primaryBtn } from "@/pages/auth";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "sb_skills_check_v1";

export interface SkillQuestion {
  id: string;
  area: string;
  prompt: string;
  options: { label: string; score: number; skillTag?: string }[];
}

export interface AreaMeta {
  name: string;
  trackSlug: "data-analyst" | "product-manager" | "ui-ux-designer";
  totalSkills: number;
  defaultPercent: number;
  gapSkills: { name: string; shortLabel?: string; priority: "high" | "medium" }[];
  questions: Omit<SkillQuestion, "area">[];
}

export const SKILL_AREAS: AreaMeta[] = [
  {
    name: "Software Developer",
    trackSlug: "data-analyst",
    totalSkills: 7,
    defaultPercent: 45,
    gapSkills: [
      { name: "Data structures & algorithms", shortLabel: "Algorithms", priority: "high" },
      { name: "REST APIs & backend architecture", shortLabel: "APIs", priority: "high" },
      { name: "Automated testing & Git workflows", shortLabel: "Testing", priority: "medium" },
    ],
    questions: [
      {
        id: "sd_1",
        prompt: "How confident are you building web apps with JavaScript or Python?",
        options: [
          { label: "I've never coded before", score: 15 },
          { label: "I can follow tutorials", score: 35 },
          { label: "I build small projects on my own", score: 65, skillTag: "JavaScript" },
          { label: "I ship production code regularly", score: 90, skillTag: "Full-Stack Development" },
        ],
      },
    ],
  },
  {
    name: "Data Analyst",
    trackSlug: "data-analyst",
    totalSkills: 7,
    defaultPercent: 62,
    gapSkills: [
      { name: "Python for data", shortLabel: "Python", priority: "high" },
      { name: "Data visualisation (Power BI)", shortLabel: "Power BI", priority: "high" },
      { name: "Statistics basics", shortLabel: "Statistics", priority: "medium" },
    ],
    questions: [
      {
        id: "da_sql",
        prompt: "How confident are you using SQL to query data?",
        options: [
          { label: "I've never used it", score: 10 },
          { label: "I know the basics", score: 35 },
          { label: "I can write queries on my own", score: 65, skillTag: "SQL Queries" },
          { label: "I use it confidently in projects or work", score: 90, skillTag: "SQL Queries" },
        ],
      },
      {
        id: "da_excel",
        prompt: "How comfortable are you with Excel or Google Sheets?",
        options: [
          { label: "Never used them", score: 10 },
          { label: "Can format data", score: 35 },
          { label: "Use formulas like VLOOKUP", score: 60, skillTag: "Excel & Sheets" },
          { label: "Build dashboards", score: 88, skillTag: "Excel & Sheets" },
        ],
      },
    ],
  },
  {
    name: "UI/UX Design",
    trackSlug: "ui-ux-designer",
    totalSkills: 6,
    defaultPercent: 35,
    gapSkills: [
      { name: "Design systems & components", shortLabel: "Design Systems", priority: "high" },
      { name: "Interactive prototyping", shortLabel: "Prototyping", priority: "high" },
      { name: "Usability testing", shortLabel: "Usability", priority: "medium" },
    ],
    questions: [
      {
        id: "ux_figma",
        prompt: "How confident are you designing in Figma?",
        options: [
          { label: "Never used it", score: 35 },
          { label: "Basic layouts", score: 50, skillTag: "Wireframing" },
          { label: "Prototypes", score: 72, skillTag: "Figma" },
          { label: "Full apps", score: 92, skillTag: "Figma" },
        ],
      },
    ],
  },
  {
    name: "Product Manager",
    trackSlug: "product-manager",
    totalSkills: 6,
    defaultPercent: 50,
    gapSkills: [
      { name: "Product metrics & analytics", shortLabel: "Metrics", priority: "high" },
      { name: "Roadmap prioritization", shortLabel: "Roadmaps", priority: "high" },
      { name: "Go-to-market planning", shortLabel: "GTM", priority: "medium" },
    ],
    questions: [
      {
        id: "pm_stories",
        prompt: "Have you written user stories?",
        options: [
          { label: "Never", score: 25 },
          { label: "Once or twice", score: 50, skillTag: "User Stories" },
          { label: "Regularly", score: 75, skillTag: "Product Discovery" },
          { label: "I lead requirements", score: 92, skillTag: "Product Strategy" },
        ],
      },
    ],
  },
  {
    name: "Digital Marketing",
    trackSlug: "product-manager",
    totalSkills: 6,
    defaultPercent: 42,
    gapSkills: [
      { name: "Paid acquisition & funnels", shortLabel: "Funnels", priority: "high" },
      { name: "SEO & content strategy", shortLabel: "SEO", priority: "high" },
      { name: "Campaign analytics", shortLabel: "Analytics", priority: "medium" },
    ],
    questions: [
      {
        id: "dm_1",
        prompt: "Have you managed digital campaigns or analytics?",
        options: [
          { label: "Never", score: 15 },
          { label: "Posted on social channels", score: 40 },
          { label: "Run paid ads & track clicks", score: 68, skillTag: "Digital Marketing" },
          { label: "Optimize full growth funnels", score: 90, skillTag: "Growth Marketing" },
        ],
      },
    ],
  },
  {
    name: "Cybersecurity",
    trackSlug: "data-analyst",
    totalSkills: 6,
    defaultPercent: 38,
    gapSkills: [
      { name: "Network security fundamentals", shortLabel: "Networking", priority: "high" },
      { name: "Threat detection & SIEM", shortLabel: "SIEM", priority: "high" },
      { name: "Cloud security compliance", shortLabel: "Compliance", priority: "medium" },
    ],
    questions: [
      {
        id: "cs_1",
        prompt: "How familiar are you with networking and security fundamentals?",
        options: [
          { label: "Just starting out", score: 15 },
          { label: "Know basic concepts", score: 40 },
          { label: "Completed labs or CTFs", score: 68, skillTag: "Security Fundamentals" },
          { label: "Work on security operations", score: 90, skillTag: "Cybersecurity" },
        ],
      },
    ],
  },
  {
    name: "Cloud & DevOps",
    trackSlug: "data-analyst",
    totalSkills: 6,
    defaultPercent: 40,
    gapSkills: [
      { name: "Linux & containers (Docker)", shortLabel: "Docker", priority: "high" },
      { name: "AWS / Cloud architecture", shortLabel: "Cloud", priority: "high" },
      { name: "CI/CD pipelines", shortLabel: "CI/CD", priority: "medium" },
    ],
    questions: [
      {
        id: "cd_1",
        prompt: "How comfortable are you deploying apps to cloud services?",
        options: [
          { label: "Never deployed to cloud", score: 15 },
          { label: "Deployed simple static sites", score: 40 },
          { label: "Use Docker & CI/CD pipelines", score: 70, skillTag: "Cloud & DevOps" },
          { label: "Manage production infrastructure", score: 92, skillTag: "Cloud Infrastructure" },
        ],
      },
    ],
  },
  {
    name: "AI / Machine Learning",
    trackSlug: "data-analyst",
    totalSkills: 7,
    defaultPercent: 44,
    gapSkills: [
      { name: "Python & NumPy/scikit-learn", shortLabel: "Python ML", priority: "high" },
      { name: "Model evaluation & prompting", shortLabel: "Evaluation", priority: "high" },
      { name: "Linear algebra & probability", shortLabel: "Math", priority: "medium" },
    ],
    questions: [
      {
        id: "ai_1",
        prompt: "How experienced are you with Python and machine learning models?",
        options: [
          { label: "Never trained a model", score: 15 },
          { label: "Explored notebooks & AI APIs", score: 42 },
          { label: "Trained & evaluated ML models", score: 72, skillTag: "Machine Learning" },
          { label: "Deployed ML systems in production", score: 92, skillTag: "AI Engineering" },
        ],
      },
    ],
  },
  {
    name: "QA Testing",
    trackSlug: "product-manager",
    totalSkills: 6,
    defaultPercent: 46,
    gapSkills: [
      { name: "Test plans & bug reporting", shortLabel: "Test Plans", priority: "high" },
      { name: "Automated UI & API testing", shortLabel: "Automation", priority: "high" },
      { name: "Regression testing workflows", shortLabel: "Regression", priority: "medium" },
    ],
    questions: [
      {
        id: "qa_1",
        prompt: "Have you written test cases or automated browser tests?",
        options: [
          { label: "Never", score: 15 },
          { label: "Manual testing & bug reports", score: 45, skillTag: "Manual QA" },
          { label: "Write automated tests", score: 72, skillTag: "Test Automation" },
          { label: "Lead QA strategy for releases", score: 90, skillTag: "QA Engineering" },
        ],
      },
    ],
  },
  {
    name: "Business Analyst",
    trackSlug: "data-analyst",
    totalSkills: 6,
    defaultPercent: 52,
    gapSkills: [
      { name: "Stakeholder requirements & BPMN", shortLabel: "Requirements", priority: "high" },
      { name: "SQL & KPI dashboards", shortLabel: "KPIs", priority: "high" },
      { name: "Business case modeling", shortLabel: "Modeling", priority: "medium" },
    ],
    questions: [
      {
        id: "ba_1",
        prompt: "How comfortable are you translating business problems into data & requirements?",
        options: [
          { label: "New to business analysis", score: 18 },
          { label: "Help document team processes", score: 45 },
          { label: "Write specs & analyze KPIs", score: 70, skillTag: "Business Analysis" },
          { label: "Lead stakeholder workshops", score: 90, skillTag: "Stakeholder Management" },
        ],
      },
    ],
  },
];

interface StoredFlowState {
  selectedAreas: string[];
  answers: Record<string, number>; // questionId -> optionIndex
}

const DEFAULT_STATE: StoredFlowState = {
  selectedAreas: ["Data Analyst", "Product Manager", "UI/UX Design"],
  answers: {},
};

function loadFlowState(): StoredFlowState {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<StoredFlowState>;
    return {
      selectedAreas:
        Array.isArray(parsed.selectedAreas) && parsed.selectedAreas.length > 0
          ? parsed.selectedAreas
          : DEFAULT_STATE.selectedAreas,
      answers: parsed.answers && typeof parsed.answers === "object" ? parsed.answers : {},
    };
  } catch {
    return DEFAULT_STATE;
  }
}

function saveFlowState(state: StoredFlowState) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export interface AreaResult {
  area: AreaMeta;
  percent: number;
  skillsHave: number;
  totalSkills: number;
  gapsToClose: number;
  earnedTags: string[];
}

function computeResults(state: StoredFlowState): AreaResult[] {
  const results = state.selectedAreas
    .map((name) => SKILL_AREAS.find((a) => a.name === name))
    .filter((a): a is AreaMeta => Boolean(a))
    .map((area) => {
      const scores: number[] = [];
      const earnedTags: string[] = [];
      for (const q of area.questions) {
        const idx = state.answers[q.id];
        const opt = typeof idx === "number" ? q.options[idx] : undefined;
        if (opt) {
          scores.push(opt.score);
          if (opt.skillTag) earnedTags.push(opt.skillTag);
        }
      }
      const avg = scores.length
        ? Math.round(scores.reduce((s, n) => s + n, 0) / scores.length)
        : area.defaultPercent;
      const percent = Math.max(20, Math.min(95, avg));
      const skillsHave = Math.max(
        1,
        Math.min(area.totalSkills - 1, Math.round((percent / 100) * area.totalSkills)),
      );
      const gapsToClose = Math.max(1, area.totalSkills - skillsHave);
      return {
        area,
        percent,
        skillsHave,
        totalSkills: area.totalSkills,
        gapsToClose,
        earnedTags,
      };
    });

  return results.sort((a, b) => b.percent - a.percent);
}

function ProtoFrame({
  headerTitle,
  backHref,
  onBack,
  progress,
  children,
  footer,
}: {
  headerTitle: string;
  backHref?: string;
  onBack?: () => void;
  progress?: number;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <div className="min-h-[100dvh] bg-card sm:sb-canvas flex items-stretch sm:items-center justify-center sm:py-8 sm:px-4">
      <div className="w-full max-w-md bg-card sm:rounded-3xl sm:border sm:shadow-xl min-h-[100dvh] sm:min-h-[680px] flex flex-col px-6 py-6">
        <div className="flex items-center gap-2 pb-3">
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="h-8 w-8 -ml-2 grid place-items-center rounded-full hover:bg-muted text-foreground"
              data-testid="button-proto-back"
              aria-label="Go back"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
          ) : (
            <Link
              href={backHref ?? "/onboarding/goal"}
              className="h-8 w-8 -ml-2 grid place-items-center rounded-full hover:bg-muted text-foreground"
              data-testid="button-proto-back"
              aria-label="Go back"
            >
              <ChevronLeft className="h-5 w-5" />
            </Link>
          )}
          <span className="font-display font-bold text-base text-foreground">
            {headerTitle}
          </span>
        </div>

        {typeof progress === "number" && (
          <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden mb-5">
            <div
              className="h-full bg-primary rounded-full transition-all duration-300"
              style={{ width: `${Math.max(8, Math.min(100, progress))}%` }}
            />
          </div>
        )}

        <div className="flex-1 flex flex-col sb-rise">{children}</div>
        <div className="pt-6">{footer}</div>
      </div>
    </div>
  );
}

export function SkillAreasStep() {
  const [, go] = useLocation();
  const [selected, setSelected] = useState<string[]>(() => loadFlowState().selectedAreas);

  const toggle = (name: string) => {
    setSelected((prev) => {
      if (prev.includes(name)) return prev.filter((x) => x !== name);
      if (prev.length >= 3) return prev;
      return [...prev, name];
    });
  };

  const handleContinue = () => {
    const prev = loadFlowState();
    saveFlowState({ ...prev, selectedAreas: selected });
    go("/onboarding/skills-check");
  };

  return (
    <ProtoFrame
      headerTitle="Level up your skills"
      backHref="/onboarding/goal"
      progress={22}
      footer={
        <button
          type="button"
          className={primaryBtn}
          disabled={selected.length === 0}
          onClick={handleContinue}
          data-testid="button-areas-continue"
        >
          Continue
        </button>
      }
    >
      <h1 className="font-display text-2xl font-extrabold leading-tight text-foreground">
        Which areas do you already have skills in?
      </h1>
      <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
        Pick up to 3. We&apos;ll check your level in each one and show how job-ready you are.
      </p>

      <div className="flex flex-wrap gap-2.5 mt-6">
        {SKILL_AREAS.map((area) => {
          const active = selected.includes(area.name);
          const maxed = !active && selected.length >= 3;
          return (
            <button
              key={area.name}
              type="button"
              onClick={() => toggle(area.name)}
              disabled={maxed}
              data-testid={`chip-area-${area.name}`}
              className={cn(
                "px-4 py-2 rounded-full text-sm font-semibold border transition-all active:scale-95",
                active
                  ? "bg-primary text-primary-foreground border-primary shadow-sm"
                  : "bg-card text-foreground border-input hover:border-primary/60",
                maxed && "opacity-45 cursor-not-allowed",
              )}
            >
              {area.name}
            </button>
          );
        })}
      </div>

      <p className="text-xs font-semibold text-primary mt-5" data-testid="text-areas-count">
        {selected.length} of 3 selected
      </p>
    </ProtoFrame>
  );
}

export function SkillsCheckStep() {
  const [, go] = useLocation();
  const [flow, setFlow] = useState<StoredFlowState>(() => loadFlowState());
  const [qIdx, setQIdx] = useState(0);

  const questions: (SkillQuestion & { careerIndex: number; careerTotal: number })[] = useMemo(() => {
    const list: (SkillQuestion & { careerIndex: number; careerTotal: number })[] = [];
    const areas = flow.selectedAreas
      .map((name) => SKILL_AREAS.find((a) => a.name === name))
      .filter((a): a is AreaMeta => Boolean(a));
    areas.forEach((area, i) => {
      area.questions.forEach((q) => {
        list.push({
          ...q,
          area: area.name,
          careerIndex: i + 1,
          careerTotal: areas.length,
        });
      });
    });
    return list;
  }, [flow.selectedAreas]);

  const current = questions[qIdx];
  const selectedOption = current ? flow.answers[current.id] : undefined;
  const isLast = qIdx >= questions.length - 1;

  useEffect(() => {
    if (questions.length === 0) {
      go("/onboarding/skills-areas");
    }
  }, [questions.length, go]);

  if (!current) return null;

  const choose = (optIndex: number) => {
    const next: StoredFlowState = {
      ...flow,
      answers: { ...flow.answers, [current.id]: optIndex },
    };
    setFlow(next);
    saveFlowState(next);
  };

  const handleNext = () => {
    if (isLast) {
      saveFlowState(flow);
      go("/onboarding/results");
    } else {
      setQIdx((i) => i + 1);
    }
  };

  const handleBack = () => {
    if (qIdx > 0) setQIdx((i) => i - 1);
    else go("/onboarding/skills-areas");
  };

  const progress = Math.round(((qIdx + 1) / questions.length) * 100);

  return (
    <ProtoFrame
      headerTitle="Skills check"
      onBack={handleBack}
      footer={
        <div className="space-y-2">
          <button
            type="button"
            className={primaryBtn}
            disabled={selectedOption === undefined}
            onClick={handleNext}
            data-testid="button-next-question"
          >
            {isLast ? "See my results" : "Next question"}
          </button>
          <button
            type="button"
            onClick={handleBack}
            className="w-full h-10 text-sm font-semibold text-primary hover:underline"
            data-testid="button-question-back"
          >
            Back
          </button>
        </div>
      }
    >
      <div>
        <span className="inline-flex items-center rounded-full sb-blue text-primary px-3 py-1 text-xs font-semibold">
          Career {current.careerIndex} of {current.careerTotal}: {current.area}
        </span>
      </div>

      <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden mt-3 mb-6">
        <div
          className="h-full bg-primary rounded-full transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>

      <h1 className="font-display text-2xl font-extrabold leading-tight text-foreground">
        {current.prompt}
      </h1>

      <div className="space-y-3 mt-6">
        {current.options.map((opt, idx) => {
          const on = selectedOption === idx;
          return (
            <button
              key={opt.label}
              type="button"
              onClick={() => choose(idx)}
              data-testid={`option-answer-${idx}`}
              className={cn(
                "w-full text-left px-4 py-4 rounded-2xl border-2 flex items-center gap-3.5 transition-all",
                on
                  ? "border-primary sb-blue"
                  : "border-input bg-card hover:border-primary/40",
              )}
            >
              <span
                className={cn(
                  "h-5 w-5 rounded-full border-2 shrink-0 grid place-items-center",
                  on ? "border-primary bg-primary" : "border-input",
                )}
              >
                {on && <span className="h-2 w-2 rounded-full bg-white" />}
              </span>
              <span className="text-sm font-medium text-foreground leading-snug">
                {opt.label}
              </span>
            </button>
          );
        })}
      </div>
    </ProtoFrame>
  );
}

export function ResultsStep() {
  const [, go] = useLocation();
  const results = useMemo(() => computeResults(loadFlowState()), []);
  const top = results[0];

  if (!top) {
    go("/onboarding/skills-areas");
    return null;
  }

  const gapNames = top.area.gapSkills.map((g) => g.shortLabel ?? g.name).join(", ");

  return (
    <ProtoFrame
      headerTitle="Your results"
      backHref="/onboarding/skills-check"
      footer={
        <button
          type="button"
          className={primaryBtn}
          onClick={() => go("/onboarding/focus")}
          data-testid="button-choose-focus"
        >
          Choose my focus
        </button>
      }
    >
      <div>
        <span className="inline-flex items-center rounded-full sb-blue text-primary px-3 py-1 text-xs font-semibold">
          AI skills analysis
        </span>
      </div>

      <h1 className="font-display text-2xl font-extrabold leading-tight text-foreground mt-3">
        How job-ready are you?
      </h1>
      <p className="text-sm text-muted-foreground mt-1.5">
        Based on your skills check across the {results.length} career
        {results.length === 1 ? "" : "s"} you picked.
      </p>

      <div className="space-y-3 mt-5">
        {results.map((r, i) => (
          <div
            key={r.area.name}
            data-testid={`card-result-${i}`}
            className={cn(
              "rounded-2xl p-4 border-2 transition-all",
              i === 0 ? "border-primary bg-card shadow-sm" : "border-input bg-card",
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-display font-bold text-base text-foreground">
                  {r.area.name}
                </span>
                {i === 0 && (
                  <span className="text-[11px] font-bold rounded-full sb-yellow text-accent px-2.5 py-0.5">
                    Closest match
                  </span>
                )}
              </div>
              <span className="font-display font-extrabold text-lg text-primary">
                {r.percent}%
              </span>
            </div>

            <div className="h-2 rounded-full bg-secondary overflow-hidden mt-3">
              <div
                className="h-full bg-primary rounded-full"
                style={{ width: `${r.percent}%` }}
              />
            </div>

            <p className="text-xs text-muted-foreground mt-2">
              You have {r.skillsHave} of {r.totalSkills} key skills
            </p>
          </div>
        ))}
      </div>

      <div className="rounded-2xl sb-yellow p-4 mt-5">
        <div className="font-display font-bold text-sm text-foreground">
          You&apos;re closest to {top.area.name}
        </div>
        <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
          Close {top.gapsToClose} skill gaps ({gapNames}) to become job-ready.
        </p>
      </div>
    </ProtoFrame>
  );
}

export function ChooseFocusStep() {
  const qc = useQueryClient();
  const [, go] = useLocation();
  const results = useMemo(() => computeResults(loadFlowState()), []);
  const { data: tracks } = useListCareerTracks();
  const [selectedName, setSelectedName] = useState<string>(
    results[0]?.area.name ?? "Data Analyst",
  );

  const selectedResult =
    results.find((r) => r.area.name === selectedName) ?? results[0];

  const save = useUpdateProfile({
    mutation: {
      onSuccess: () => {
        invalidateAll(qc);
        go("/");
      },
    },
  });

  const handleBuild = () => {
    if (!selectedResult) return;
    const matchedTrack =
      tracks?.find((t) => t.slug === selectedResult.area.trackSlug) ?? tracks?.[0];
    const earnedSkills = Array.from(
      new Set(results.flatMap((r) => r.earnedTags)),
    );
    save.mutate({
      data: {
        goalType: "level_up",
        selectedTrackId: matchedTrack?.id,
        headline: `Aspiring ${selectedResult.area.name}`,
        skills: earnedSkills.length ? earnedSkills : undefined,
        onboardingCompleted: true,
      },
    });
  };

  if (!selectedResult) return null;

  return (
    <ProtoFrame
      headerTitle="Choose your focus"
      backHref="/onboarding/results"
      footer={
        <button
          type="button"
          className={primaryBtn}
          disabled={save.isPending}
          onClick={handleBuild}
          data-testid="button-build-my-path"
        >
          {save.isPending ? "Building..." : "Build my learning path"}
        </button>
      }
    >
      <h1 className="font-display text-2xl font-extrabold leading-tight text-foreground">
        Which career do you want to work towards first?
      </h1>
      <p className="text-sm text-muted-foreground mt-1.5">
        Your learning path, dashboard and progress will follow this goal.
      </p>

      <div className="space-y-2.5 mt-5">
        {results.map((r, i) => {
          const on = r.area.name === selectedResult.area.name;
          return (
            <button
              key={r.area.name}
              type="button"
              onClick={() => setSelectedName(r.area.name)}
              data-testid={`card-focus-${i}`}
              className={cn(
                "w-full text-left p-4 rounded-2xl border-2 flex items-center gap-3.5 transition-all",
                on
                  ? "border-primary sb-blue"
                  : "border-input bg-card hover:border-primary/40",
              )}
            >
              <span
                className={cn(
                  "h-5 w-5 rounded-full border-2 shrink-0 grid place-items-center",
                  on ? "border-primary bg-primary" : "border-input",
                )}
              >
                {on && <span className="h-2 w-2 rounded-full bg-white" />}
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-display font-bold text-sm text-foreground">
                    {r.area.name}
                  </span>
                  {i === 0 && (
                    <span className="text-[11px] font-bold rounded-full sb-yellow text-accent px-2 py-0.5">
                      Recommended
                    </span>
                  )}
                </div>
                <div className="text-xs text-muted-foreground mt-0.5">
                  {r.gapsToClose} gaps to close
                </div>
              </div>
              <span className="font-display font-extrabold text-base text-primary">
                {r.percent}%
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-6">
        <div className="font-display font-bold text-sm text-foreground">
          Skills you&apos;ll build for {selectedResult.area.name}
        </div>
        <ul className="mt-3 space-y-2.5">
          {selectedResult.area.gapSkills.map((s) => (
            <li
              key={s.name}
              className="flex items-center justify-between gap-2 text-sm"
            >
              <span className="text-foreground">{s.name}</span>
              <span
                className={cn(
                  "text-[11px] font-semibold rounded-full px-2.5 py-0.5 shrink-0",
                  s.priority === "high"
                    ? "bg-red-50 text-red-600"
                    : "bg-secondary text-primary",
                )}
              >
                {s.priority === "high" ? "High priority" : "Medium priority"}
              </span>
            </li>
          ))}
        </ul>
        <p className="text-xs text-muted-foreground mt-4">
          You can switch focus anytime from your profile.
        </p>
      </div>
    </ProtoFrame>
  );
}
