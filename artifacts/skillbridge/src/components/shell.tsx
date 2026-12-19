import type { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@clerk/react";
import { BookOpen, Home, LineChart, Sparkles, Target, User } from "lucide-react";
import { useGetProfile } from "@workspace/api-client-react";
import { InstallAppPopup } from "@/components/install-app-popup";
import { Logo } from "@/lib/sb";
import { cn } from "@/lib/utils";

const tabs = [
  { href: "/", label: "Home", icon: Home },
  { href: "/learn", label: "Learn", icon: BookOpen },
  { href: "/progress", label: "Progress", icon: LineChart },
  { href: "/profile", label: "Profile", icon: User },
];

const BARE = ["/intro", "/sign-in", "/sign-up", "/onboarding", "/signup", "/login"];

function isActive(loc: string, href: string) {
  if (href === "/") return loc === "/";
  if (href === "/learn") return loc.startsWith("/learn") || loc.startsWith("/courses");
  return loc.startsWith(href);
}

export function AskAiFab() {
  return (
    <Link href="/assistant" data-testid="button-ask-ai-fab"
      className="fixed z-40 right-5 bottom-24 md:bottom-8 md:right-8 flex items-center gap-2 rounded-full bg-accent text-accent-foreground pl-4 pr-5 h-12 font-semibold shadow-[0_10px_30px_-8px_hsl(22_92%_54%/.6)] hover:-translate-y-0.5 active:scale-95 transition-transform">
      <Sparkles className="h-5 w-5" /> Ask AI
    </Link>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const [loc] = useLocation();
  const { isLoaded, isSignedIn } = useAuth();
  const { data: profile, isLoading } = useGetProfile();
  const isUnauthHome = loc === "/" && (!isLoaded || isLoading || (!isSignedIn && !profile?.isAuthenticated));
  if (BARE.some((b) => loc.startsWith(b)) || isUnauthHome) {
    return <div className="min-h-[100dvh] sb-canvas">{children}</div>;
  }
  const initials = (profile?.fullName ?? "S B").split(" ").map((p) => p[0]).slice(0, 2).join("");
  return (
    <div className="min-h-[100dvh] sb-canvas md:flex">
      <aside className="hidden md:flex flex-col w-64 shrink-0 h-[100dvh] sticky top-0 border-r bg-card/80 backdrop-blur px-4 py-6">
        <Link href="/" data-testid="link-logo"><Logo className="px-2" /></Link>
        <nav className="mt-8 space-y-1">
          {[...tabs, { href: "/focus", label: "Career focus", icon: Target }, { href: "/assistant", label: "AI assistant", icon: Sparkles }].map((t) => {
            const a = isActive(loc, t.href);
            return (
              <Link key={t.href} href={t.href} data-testid={`link-nav-${t.label.toLowerCase().replace(/\s/g, "-")}`}
                className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                  a ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary hover:text-primary")}>
                <t.icon className="h-[18px] w-[18px]" /> {t.label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto sb-yellow rounded-2xl p-4 text-sm">
          <div className="font-display font-bold text-primary">{profile?.jobReadyScore ?? 0}% job-ready</div>
          <div className="text-muted-foreground mt-0.5 text-xs">{profile?.selectedTrackName ?? "Pick a track"} · {profile?.weeklyHours ?? ""}</div>
        </div>
        <Link href="/profile" className="mt-3 flex items-center gap-3 rounded-xl p-2 hover:bg-secondary" data-testid="link-sidebar-profile">
          <div className="h-9 w-9 rounded-full bg-secondary text-primary grid place-items-center font-bold text-sm">{initials}</div>
          <div className="min-w-0"><div className="text-sm font-semibold truncate">{profile?.fullName ?? "Guest"}</div>
            <div className="text-xs text-muted-foreground truncate">{profile?.city}{profile?.city ? ", " : ""}{profile?.country}</div></div>
        </Link>
      </aside>
      <main className="flex-1 min-w-0 pb-28 md:pb-12">
        <div key={loc} className="sb-rise max-w-5xl mx-auto px-4 sm:px-6 md:px-10 pt-6 md:pt-10">{children}</div>
      </main>
      {loc !== "/assistant" && <AskAiFab />}
      <InstallAppPopup />
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-card/95 backdrop-blur border-t grid grid-cols-4 pb-[env(safe-area-inset-bottom)]">
        {tabs.map((t) => {
          const a = isActive(loc, t.href);
          return (
            <Link key={t.href} href={t.href} data-testid={`tab-${t.label.toLowerCase()}`}
              className={cn("flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium", a ? "text-primary" : "text-muted-foreground")}>
              <span className={cn("grid place-items-center h-7 w-12 rounded-full transition-colors", a && "bg-secondary")}><t.icon className="h-5 w-5" /></span>
              {t.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

export function PageHeader({ title, sub, right }: { title: string; sub?: string; right?: ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-4 mb-6">
      <div><h1 className="text-2xl md:text-3xl font-extrabold text-foreground">{title}</h1>
        {sub && <p className="text-muted-foreground mt-1">{sub}</p>}</div>
      {right}
    </div>
  );
}

export function ErrorCard({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="sb-card p-8 text-center">
      <h3 className="font-bold text-lg">We couldn't load this</h3>
      <p className="text-muted-foreground text-sm mt-1">Check your connection and try again.</p>
      <button onClick={onRetry} data-testid="button-retry" className="mt-4 h-10 px-5 rounded-xl bg-primary text-primary-foreground font-semibold">Retry</button>
    </div>
  );
}
