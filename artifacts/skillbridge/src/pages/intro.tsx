import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { useUseDemoProfile } from "@workspace/api-client-react";
import { invalidateAll } from "@/lib/sb";
import { ghostBtn, primaryBtn } from "@/pages/auth";
import { cn } from "@/lib/utils";

function SkillBridgeAiWordmark({ large }: { large?: boolean }) {
  return (
    <div className={cn("inline-flex items-center gap-2", large ? "scale-110" : "")}>
      <span className="font-display font-extrabold tracking-tight text-3xl sm:text-4xl">
        <span className="text-accent">Skill</span>
        <span className="text-primary">Bridge</span>
      </span>
      <span className="inline-flex items-center gap-1 rounded-xl bg-primary text-white font-display font-extrabold text-sm sm:text-base px-2.5 py-1 shadow-sm">
        AI <Sparkles className="h-3.5 w-3.5 text-accent" />
      </span>
    </div>
  );
}

export function IntroSplashLogin() {
  const [phase, setPhase] = useState<"splash" | "welcome">("splash");
  const qc = useQueryClient();
  const [, go] = useLocation();

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPhase("welcome");
    }, 1400);
    return () => window.clearTimeout(timer);
  }, []);

  const demo = useUseDemoProfile({
    mutation: {
      onSuccess: () => {
        invalidateAll(qc);
        go("/onboarding/goal");
      },
    },
  });

  return (
    <div className="min-h-[100dvh] w-full overflow-x-hidden relative bg-card sm:sb-canvas">
      <AnimatePresence mode="wait">
        {phase === "splash" ? (
          <motion.div
            key="splash"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.18 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            data-testid="intro-splash"
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-white px-6"
          >
            <motion.div
              initial={{ scale: 0.78, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 180, damping: 18 }}
              className="flex flex-col items-center text-center"
            >
              <SkillBridgeAiWordmark large />
            </motion.div>
          </motion.div>
        ) : (
          <motion.div
            key="welcome"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            data-testid="intro-login-page"
            className="min-h-[100dvh] flex items-stretch sm:items-center justify-center sm:px-4 sm:py-8"
          >
            <div className="w-full max-w-md bg-card sm:rounded-3xl sm:border sm:shadow-xl min-h-[100dvh] sm:min-h-[680px] flex flex-col px-6 py-8">
              <div className="flex-1 flex flex-col justify-center">
                <div className="rounded-3xl sb-blue p-6 relative overflow-hidden">
                  <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-accent/85" />
                  <div className="absolute -left-6 -bottom-6 h-20 w-20 rounded-full bg-primary/10" />
                  <div className="relative bg-white rounded-2xl p-5 shadow-md">
                    <span className="inline-block text-[11px] font-bold rounded-full sb-yellow text-accent px-2.5 py-0.5">
                      Closest match
                    </span>
                    <div className="font-display text-4xl font-extrabold text-foreground mt-2">
                      62%
                    </div>
                    <div className="text-sm text-muted-foreground mt-0.5">
                      Job-ready for <b className="text-foreground">Data Analyst</b>
                    </div>
                    <div className="mt-3.5 h-2 rounded-full bg-secondary overflow-hidden">
                      <div className="h-full w-[62%] bg-primary rounded-full" />
                    </div>
                  </div>
                </div>

                <h1 className="mt-8 font-display text-3xl font-extrabold text-foreground leading-[1.15]">
                  Find the skills that get you hired
                </h1>
                <p className="mt-3 text-sm text-muted-foreground leading-relaxed">
                  Take a quick skills check, see what&apos;s missing for your dream job, and get a learning path made just for you.
                </p>

                <div className="flex gap-1.5 mt-6">
                  <span className="h-1.5 w-6 rounded-full bg-primary" />
                  <span className="h-1.5 w-1.5 rounded-full bg-input" />
                  <span className="h-1.5 w-1.5 rounded-full bg-input" />
                </div>
              </div>

              <div className="space-y-3 pt-8">
                <Link
                  href="/sign-up"
                  data-testid="button-intro-get-started"
                  className={cn(primaryBtn, "flex items-center justify-center text-sm")}
                >
                  Get started
                </Link>
                <Link
                  href="/sign-in"
                  data-testid="button-intro-have-account"
                  className={cn(ghostBtn, "flex items-center justify-center text-sm")}
                >
                  I already have an account
                </Link>
                <button
                  type="button"
                  onClick={() => demo.mutate()}
                  disabled={demo.isPending}
                  data-testid="button-intro-demo"
                  className="w-full h-10 text-xs font-semibold text-muted-foreground hover:text-primary transition"
                >
                  {demo.isPending ? "Loading demo..." : "Or try the step-by-step demo as Amina"}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
