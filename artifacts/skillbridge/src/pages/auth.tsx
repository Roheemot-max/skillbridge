import { useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { AlertCircle, ArrowRight, Eye, EyeOff, Sparkles, Target } from "lucide-react";
import { useLoginLearner, useSignUpLearner, useUseDemoProfile } from "@workspace/api-client-react";
import { Logo, invalidateAll } from "@/lib/sb";
import { cn } from "@/lib/utils";

export function AuthFrame({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="min-h-[100dvh] grid lg:grid-cols-[1fr_1.05fr]">
      <div className="flex flex-col px-6 sm:px-10 py-8 max-w-lg w-full mx-auto sb-rise">
        <Link href="/onboarding" data-testid="link-logo"><Logo /></Link>
        <div className="flex-1 flex flex-col justify-center py-10">{children}</div>
      </div>
      <div className="hidden lg:flex relative overflow-hidden bg-primary text-primary-foreground p-12 items-end">
        <div className="absolute -top-24 -right-24 h-96 w-96 rounded-full bg-accent/25" />
        <div className="absolute top-40 -left-16 h-64 w-64 rounded-full bg-white/5" />
        <div className="relative">{aside ?? <DefaultAside />}</div>
      </div>
    </div>
  );
}

function DefaultAside() {
  return (
    <div className="max-w-md">
      <Sparkles className="h-8 w-8 text-accent" />
      <p className="font-display text-3xl font-bold mt-4 leading-tight">One clear path from 0% to job-ready. No endless catalogs.</p>
      <p className="mt-4 text-white/70">Built for learners like Amina in Lagos who have a few hours a week and a real job to land.</p>
    </div>
  );
}

export const field = "w-full h-12 rounded-xl border border-input bg-card px-4 text-[15px] outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition";
export const primaryBtn = "w-full h-12 rounded-xl bg-primary text-primary-foreground font-semibold hover:brightness-110 active:scale-[.99] transition disabled:opacity-60";
export const ghostBtn = "w-full h-12 rounded-xl border border-input bg-card font-semibold text-primary hover:bg-secondary transition";

function GoogleMark() {
  return <svg viewBox="0 0 24 24" className="h-5 w-5"><path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.8-5.5 3.8-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.2 14.6 2.2 12 2.2 6.6 2.2 2.2 6.6 2.2 12s4.4 9.8 9.8 9.8c5.7 0 9.4-4 9.4-9.6 0-.6-.1-1.1-.2-1.6H12z" /></svg>;
}

function useDemo() {
  const qc = useQueryClient();
  const [, go] = useLocation();
  return useUseDemoProfile({ mutation: { onSuccess: () => { invalidateAll(qc); go("/"); } } });
}

export function OnboardingWelcome() {
  return (
    <div className="min-h-[100dvh] flex flex-col max-w-md mx-auto px-6 py-8">
      <Logo />
      <div className="flex-1 flex flex-col justify-center">
        <div className="sb-card p-5 sb-rise relative overflow-hidden">
          <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full sb-blue" />
          <div className="relative flex items-center gap-4">
            <div className="h-14 w-14 rounded-2xl bg-primary grid place-items-center"><Target className="h-7 w-7 text-accent" /></div>
            <div>
              <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">Closest match</div>
              <div className="font-display font-extrabold text-2xl text-primary" data-testid="text-closest-match">62%</div>
              <div className="text-sm">Job-ready for <b>Data Analyst</b></div>
            </div>
          </div>
          <div className="relative mt-4 h-2 rounded-full bg-secondary overflow-hidden"><div className="h-full w-[62%] bg-accent rounded-full" /></div>
        </div>
        <h1 className="mt-10 text-4xl font-extrabold leading-[1.1] sb-rise" style={{ animationDelay: ".1s" }}>Find the skills that get you <span className="text-accent">hired</span>.</h1>
        <p className="mt-3 text-muted-foreground sb-rise" style={{ animationDelay: ".2s" }}>Tell us where you're headed. We'll map the gaps, pick the courses, and track you to job-ready.</p>
        <div className="flex gap-2 mt-8">{[0, 1, 2].map((i) => <span key={i} className={cn("h-2 rounded-full", i === 0 ? "w-6 bg-primary" : "w-2 bg-input")} />)}</div>
      </div>
      <div className="space-y-3">
        <Link href="/signup" className={cn(primaryBtn, "flex items-center justify-center gap-2")} data-testid="button-get-started">Get started <ArrowRight className="h-4 w-4" /></Link>
        <Link href="/login" className={cn(ghostBtn, "flex items-center justify-center")} data-testid="link-have-account">I already have an account</Link>
      </div>
    </div>
  );
}

export function Signup() {
  const qc = useQueryClient();
  const [, go] = useLocation();
  const [f, setF] = useState({ fullName: "", email: "", password: "", country: "Nigeria" });
  const [err, setErr] = useState<string | null>(null);
  const signup = useSignUpLearner({ mutation: { onSuccess: () => { invalidateAll(qc); go("/onboarding/goal"); }, onError: (e) => setErr((e as { data?: { error?: string } })?.data?.error ?? "Couldn't create your account. Try again.") } });
  const demo = useDemo();
  const submit = (e: React.FormEvent) => {
    e.preventDefault(); setErr(null);
    if (!f.fullName.trim()) return setErr("Enter your full name.");
    if (!f.email.includes("@")) return setErr("Enter a valid email.");
    if (f.password.length < 8) return setErr("Password must be at least 8 characters.");
    signup.mutate({ data: f });
  };
  return (
    <AuthFrame>
      <h1 className="text-3xl font-extrabold">Create account</h1>
      <p className="text-muted-foreground mt-1">Start your path to job-ready today.</p>
      <form onSubmit={submit} className="mt-8 space-y-4">
        <label className="block"><span className="text-sm font-medium">Full name</span><input className={cn(field, "mt-1.5")} placeholder="e.g. Amina Bello" value={f.fullName} onChange={(e) => setF({ ...f, fullName: e.target.value })} data-testid="input-fullname" /></label>
        <label className="block"><span className="text-sm font-medium">Email</span><input type="email" className={cn(field, "mt-1.5")} placeholder="you@example.com" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} data-testid="input-email" /></label>
        <label className="block"><span className="text-sm font-medium">Password</span><input type="password" className={cn(field, "mt-1.5")} placeholder="Min. 8 characters" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} data-testid="input-password" />
          <span className={cn("text-xs mt-1 block", f.password.length >= 8 ? "text-[hsl(152_60%_32%)]" : "text-muted-foreground")}>At least 8 characters</span></label>
        <label className="block"><span className="text-sm font-medium">Country</span>
          <select className={cn(field, "mt-1.5 appearance-none")} value={f.country} onChange={(e) => setF({ ...f, country: e.target.value })} data-testid="select-country">
            {["Nigeria", "Ghana", "Kenya", "South Africa", "Egypt", "Rwanda", "United Kingdom", "United States", "Other"].map((c) => <option key={c}>{c}</option>)}
          </select></label>
        {err && <p className="text-sm text-destructive flex items-center gap-1.5" data-testid="text-signup-error"><AlertCircle className="h-4 w-4" />{err}</p>}
        <button className={primaryBtn} disabled={signup.isPending} data-testid="button-create-account">{signup.isPending ? "Creating..." : "Create account"}</button>
      </form>
      <div className="flex items-center gap-3 my-5 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />or<span className="h-px flex-1 bg-border" /></div>
      <button onClick={() => demo.mutate()} disabled={demo.isPending} className={cn(ghostBtn, "flex items-center justify-center gap-2")} data-testid="button-google"><GoogleMark /> Continue with Google</button>
      <p className="text-center text-sm text-muted-foreground mt-6">Already have an account? <Link href="/login" className="text-primary font-semibold" data-testid="link-login">Log in</Link></p>
    </AuthFrame>
  );
}

export function Login() {
  const qc = useQueryClient();
  const [, go] = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const login = useLoginLearner({ mutation: {
    onSuccess: () => { invalidateAll(qc); go("/"); },
    onError: (e) => { const s = (e as { status?: number }).status; setErr(s === 401 ? "Incorrect password. Try again or reset it." : (e as { data?: { error?: string } })?.data?.error ?? "Couldn't log in. Try again."); },
  } });
  const demo = useDemo();
  return (
    <AuthFrame>
      <h1 className="text-3xl font-extrabold">Welcome back</h1>
      <p className="text-muted-foreground mt-1">Pick up right where you left off.</p>
      <form onSubmit={(e) => { e.preventDefault(); setErr(null); login.mutate({ data: { email, password } }); }} className="mt-8 space-y-4">
        <label className="block"><span className="text-sm font-medium">Email</span><input type="email" required className={cn(field, "mt-1.5")} placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} data-testid="input-email" /></label>
        <label className="block"><span className="text-sm font-medium">Password</span>
          <div className="relative mt-1.5"><input type={show ? "text" : "password"} required className={cn(field, "pr-12", err && "border-destructive focus:border-destructive focus:ring-destructive/10")} value={password} onChange={(e) => { setPassword(e.target.value); setErr(null); }} data-testid="input-password" />
            <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-3 text-muted-foreground" aria-label="Toggle password" data-testid="button-toggle-password">{show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}</button></div>
          {err && <span className="text-sm text-destructive flex items-center gap-1.5 mt-1.5" data-testid="text-login-error"><AlertCircle className="h-4 w-4" />{err}</span>}
        </label>
        <div className="text-right"><button type="button" onClick={() => setErr("Password reset isn't available in this demo yet.")} className="text-sm text-primary font-medium" data-testid="button-forgot">Forgot password?</button></div>
        <button className={primaryBtn} disabled={login.isPending} data-testid="button-login">{login.isPending ? "Logging in..." : "Log in"}</button>
      </form>
      <div className="flex items-center gap-3 my-4 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />or<span className="h-px flex-1 bg-border" /></div>
      <button type="button" onClick={() => demo.mutate()} disabled={demo.isPending} className={cn(ghostBtn, "flex items-center justify-center gap-2")} data-testid="button-google-login"><GoogleMark /> Continue with Google</button>
      <button onClick={() => demo.mutate()} disabled={demo.isPending} className="mt-2.5 w-full h-12 rounded-xl sb-yellow font-semibold text-primary flex items-center justify-center gap-2 hover:brightness-[.98]" data-testid="button-demo">
        <Sparkles className="h-4 w-4 text-accent" />{demo.isPending ? "Loading Amina..." : "Continue as Amina (Demo)"}</button>
      <p className="text-center text-sm text-muted-foreground mt-6">New to SkillBridge? <Link href="/signup" className="text-primary font-semibold" data-testid="link-signup">Sign up</Link></p>
    </AuthFrame>
  );
}
