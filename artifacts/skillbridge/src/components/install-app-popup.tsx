import { useEffect, useState } from "react";
import { Download, Share, Smartphone, X, CheckCircle2 } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

const DISMISS_KEY = "sb_install_popup_dismissed";

export function InstallAppPopup() {
  const [open, setOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [showInstructions, setShowInstructions] = useState(false);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia?.("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone ===
        true;

    if (isStandalone) return;

    const alreadyDismissed =
      typeof window !== "undefined" &&
      window.localStorage.getItem(DISMISS_KEY) === "1";

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      if (!alreadyDismissed) {
        setOpen(true);
      }
    };

    const handleAppInstalled = () => {
      setInstalled(true);
      setDeferredPrompt(null);
      window.localStorage.setItem(DISMISS_KEY, "1");
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleAppInstalled);

    let timer: number | undefined;
    if (!alreadyDismissed) {
      timer = window.setTimeout(() => setOpen(true), 800);
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleAppInstalled);
      if (timer) window.clearTimeout(timer);
    };
  }, []);

  const dismiss = () => {
    setOpen(false);
    try {
      window.localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // ignore storage errors
    }
  };

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setInstalled(true);
        window.localStorage.setItem(DISMISS_KEY, "1");
      }
      setDeferredPrompt(null);
      return;
    }
    if (showInstructions) {
      dismiss();
      return;
    }
    setShowInstructions(true);
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="install-app-title"
      data-testid="dialog-install-app"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-primary/35 backdrop-blur-[2px] p-4 animate-in fade-in duration-200"
    >
      <div className="w-full max-w-md rounded-3xl bg-card border shadow-2xl p-6 relative animate-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200">
        <button
          type="button"
          onClick={dismiss}
          aria-label="Close install popup"
          data-testid="button-close-install-popup"
          className="absolute right-4 top-4 h-8 w-8 rounded-full grid place-items-center text-muted-foreground hover:bg-secondary hover:text-primary transition-colors"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-3.5">
          <div className="h-12 w-12 rounded-2xl bg-secondary text-primary grid place-items-center shrink-0">
            <Smartphone className="h-6 w-6" />
          </div>
          <div className="pr-6">
            <h2
              id="install-app-title"
              className="text-lg font-extrabold text-foreground leading-tight"
            >
              Install SkillBridge on your phone
            </h2>
            <p className="text-xs font-medium text-muted-foreground mt-0.5">
              Fast, one-tap access from your mobile home screen
            </p>
          </div>
        </div>

        <p className="text-sm text-muted-foreground mt-4 leading-relaxed">
          Install the SkillBridge app on your mobile phone to open your learning
          path, track your job-ready score, and chat with the AI assistant like
          a native app.
        </p>

        {installed ? (
          <div className="mt-4 rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5 flex items-center gap-2.5 text-emerald-800 text-sm font-medium">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            SkillBridge has been added to your device.
          </div>
        ) : showInstructions ? (
          <div className="mt-4 rounded-2xl bg-secondary/70 border border-primary/10 p-4 space-y-2.5 text-xs text-foreground">
            <div className="font-bold text-primary text-sm">
              How to install on your phone:
            </div>
            <div className="flex items-start gap-2">
              <Share className="h-4 w-4 text-primary shrink-0 mt-0.5" />
              <p>
                <span className="font-semibold">iPhone (Safari):</span> Tap the{" "}
                <span className="font-semibold">Share</span> button at the
                bottom, then choose{" "}
                <span className="font-semibold">Add to Home Screen</span>.
              </p>
            </div>
            <div className="flex items-start gap-2">
              <Download className="h-4 w-4 text-primary shrink-0 mt-0.5" />
              <p>
                <span className="font-semibold">Android (Chrome):</span> Tap the{" "}
                <span className="font-semibold">menu (three dots)</span> at the
                top right, then tap{" "}
                <span className="font-semibold">Install app</span> or{" "}
                <span className="font-semibold">Add to Home screen</span>.
              </p>
            </div>
          </div>
        ) : null}

        <div className="mt-5 flex flex-col sm:flex-row gap-2.5">
          {!installed && (
            <button
              type="button"
              onClick={handleInstallClick}
              data-testid="button-install-app"
              className="flex-1 h-11 rounded-xl bg-primary text-primary-foreground font-semibold text-sm flex items-center justify-center gap-2 hover:opacity-95 active:scale-[0.99] transition"
            >
              <Download className="h-4 w-4" />
              {showInstructions ? "Got it" : "Install App"}
            </button>
          )}
          <button
            type="button"
            onClick={dismiss}
            data-testid="button-dismiss-install-app"
            className="h-11 px-5 rounded-xl border border-border bg-card text-foreground font-semibold text-sm hover:bg-secondary/60 transition"
          >
            {installed ? "Done" : "Not now"}
          </button>
        </div>
      </div>
    </div>
  );
}
