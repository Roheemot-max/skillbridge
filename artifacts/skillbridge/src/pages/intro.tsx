import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  BookOpen,
  Eye,
  EyeOff,
  Sparkles,
  Target,
} from "lucide-react";
import {
  useLoginLearner,
  useUseDemoProfile,
} from "@workspace/api-client-react";
import { Logo, invalidateAll } from "@/lib/sb";
import { field, ghostBtn, primaryBtn } from "@/pages/auth";
import { cn } from "@/lib/utils";

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.8-5.5 3.8-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.2 14.6 2.2 12 2.2 6.6 2.2 2.2 6.6 2.2 12s4.4 9.8 9.8 9.8c5.7 0 9.4-4 9.4-9.6 0-.6-.1-1.1-.2-1.6H12z"
      />
    </svg>
  );
}

export function IntroSplashLogin() {
  const [phase, setPhase] = useState<"splash" | "login">("splash");
  const qc = useQueryClient();
  const [, go] = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPhase("login");
    }, 1500);
    return () => window.clearTimeout(timer);
  }, []);

  const login = useLoginLearner({
    mutation: {
      onSuccess: () => {
        invalidateAll(qc);
        go("/");
      },
      onError: (e) => {
        const s = (e as { status?: number }).status;
        setErr(
          s === 401
            ? "Incorrect password. Try again or reset it."
            : (e as { data?: { error?: string } })?.data?.error ??
                "Couldn't log in. Try again.",
        );
      },
    },
  });

  const demo = useUseDemoProfile({
    mutation: {
      onSuccess: () => {
        invalidateAll(qc);
        go("/");
      },
    },
  });

  return (
    <div className="min-h-[100dvh] w-full overflow-x-hidden relative sb-canvas">
      <AnimatePresence mode="wait">
        {phase === "splash" ? (
          <motion.div
            key="splash"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.22 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            data-testid="intro-splash"
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-primary text-primary-foreground px-6 overflow-hidden"
          >
            <div className="pointer-events-none absolute -top-28 -right-24 h-80 w-80 rounded-full bg-accent/25 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-28 -left-24 h-80 w-80 rounded-full bg-white/10 blur-3xl" />

            <motion.div
              initial={{ scale: 0.72, opacity: 0, y: 14 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              transition={{
                type: "spring",
                stiffness: 180,
                damping: 18,
                delay: 0.08,
              }}
              className="relative flex flex-col items-center text-center"
            >
              <div className="h-20 w-20 rounded-3xl bg-white/12 border border-white/20 shadow-2xl grid place-items-center mb-5 backdrop-blur-sm">
                <svg viewBox="0 0 28 28" className="h-12 w-12" aria-hidden>
                  <path
                    d="M5 18c2-6 16-6 18 0"
                    fill="none"
                    stroke="hsl(22 92% 54%)"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                  />
                  <path
                    d="M7 18v3M14 14v7M21 18v3"
                    stroke="#fff"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
              <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-white">
                SkillBridge
              </h1>
              <motion.p
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4, duration: 0.45 }}
                className="mt-2.5 text-sm sm:text-base text-white/75 font-medium"
              >
                Find the skills that get you hired
              </motion.p>
            </motion.div>
          </motion.div>
        ) : (
          <motion.div
            key="login"
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            data-testid="intro-login-page"
            className="min-h-[100dvh] flex flex-col items-center justify-center px-5 py-10 sm:py-14"
          >
            <div className="w-full max-w-md">
              {/* Logo + short explanation above */}
              <div className="flex flex-col items-center text-center mb-7">
                <Logo className="justify-center" />
                <h1 className="mt-5 font-display text-2xl sm:text-3xl font-extrabold text-foreground leading-tight">
                  Build the skills that get you{" "}
                  <span className="text-accent">hired</span>
                </h1>
                <p className="mt-2.5 text-sm text-muted-foreground leading-relaxed max-w-sm">
                  SkillBridge maps your career skill gaps, curates the best free
                  courses into a clear starter path, and pairs you with a live
                  AI Learning Assistant.
                </p>

                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full sb-blue text-primary px-3 py-1 text-xs font-semibold">
                    <Target className="h-3.5 w-3.5" /> Job-Ready Score
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full sb-blue text-primary px-3 py-1 text-xs font-semibold">
                    <BookOpen className="h-3.5 w-3.5" /> Free Curated Paths
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full sb-yellow text-primary px-3 py-1 text-xs font-semibold">
                    <Sparkles className="h-3.5 w-3.5 text-accent" /> Live AI
                    Tutor
                  </span>
                </div>
              </div>

              {/* Login card below */}
              <div className="sb-card p-6 sm:p-7">
                <h2 className="text-lg font-extrabold text-foreground">
                  Log in to your account
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Pick up your learning path right where you left off.
                </p>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setErr(null);
                    login.mutate({ data: { email, password } });
                  }}
                  className="mt-5 space-y-4"
                >
                  <label className="block">
                    <span className="text-sm font-medium">Email</span>
                    <input
                      type="email"
                      required
                      className={cn(field, "mt-1.5")}
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      data-testid="input-intro-email"
                    />
                  </label>

                  <label className="block">
                    <span className="text-sm font-medium">Password</span>
                    <div className="relative mt-1.5">
                      <input
                        type={showPassword ? "text" : "password"}
                        required
                        className={cn(
                          field,
                          "pr-12",
                          err &&
                            "border-destructive focus:border-destructive focus:ring-destructive/10",
                        )}
                        placeholder="Enter your password"
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          setErr(null);
                        }}
                        data-testid="input-intro-password"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-3 text-muted-foreground"
                        aria-label="Toggle password"
                      >
                        {showPassword ? (
                          <EyeOff className="h-5 w-5" />
                        ) : (
                          <Eye className="h-5 w-5" />
                        )}
                      </button>
                    </div>
                    {err && (
                      <span
                        className="text-sm text-destructive flex items-center gap-1.5 mt-1.5"
                        data-testid="text-intro-login-error"
                      >
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        {err}
                      </span>
                    )}
                  </label>

                  <button
                    type="submit"
                    className={primaryBtn}
                    disabled={login.isPending}
                    data-testid="button-intro-login"
                  >
                    {login.isPending ? "Logging in..." : "Log in"}
                  </button>
                </form>

                <div className="flex items-center gap-3 my-4 text-xs text-muted-foreground">
                  <span className="h-px flex-1 bg-border" />
                  or
                  <span className="h-px flex-1 bg-border" />
                </div>

                <button
                  type="button"
                  onClick={() => demo.mutate()}
                  disabled={demo.isPending}
                  data-testid="button-intro-google"
                  className={cn(
                    ghostBtn,
                    "flex items-center justify-center gap-2.5 text-sm",
                  )}
                >
                  <GoogleMark />
                  {demo.isPending ? "Signing in..." : "Continue with Google"}
                </button>

                <button
                  type="button"
                  onClick={() => demo.mutate()}
                  disabled={demo.isPending}
                  data-testid="button-intro-demo"
                  className="mt-2.5 w-full h-11 rounded-xl sb-yellow font-semibold text-sm text-primary flex items-center justify-center gap-2 hover:brightness-[.98] transition"
                >
                  <Sparkles className="h-4 w-4 text-accent" />
                  {demo.isPending
                    ? "Loading Amina..."
                    : "Continue as Amina (Demo)"}
                </button>

                <div className="mt-5 pt-4 border-t flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">
                    New to SkillBridge?
                  </span>
                  <Link
                    href="/signup"
                    className="text-primary font-semibold hover:underline"
                    data-testid="link-intro-signup"
                  >
                    Create account
                  </Link>
                </div>
              </div>

              <p className="text-center text-xs text-muted-foreground mt-4">
                Want to preview the career quiz first?{" "}
                <Link
                  href="/onboarding"
                  className="text-primary font-semibold hover:underline"
                >
                  Take the intro tour
                </Link>
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
