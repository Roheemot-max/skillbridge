import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useClerk, useAuth } from "@clerk/react";
import { useQueryClient } from "@tanstack/react-query";
import { Bell, ChevronRight, ClipboardCheck, LogOut, MapPin, Pencil, PlayCircle, Settings, X } from "lucide-react";
import { useGetProfile, useListCareerTracks, useLogoutLearner, useUpdateProfile, type LearnerProfile } from "@workspace/api-client-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { ErrorCard } from "@/components/shell";
import { field, primaryBtn } from "@/pages/auth";
import { invalidateAll } from "@/lib/sb";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

function EditDialog({ p, open, onOpenChange }: { p: LearnerProfile; open: boolean; onOpenChange: (o: boolean) => void }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [f, setF] = useState({ fullName: p.fullName, headline: p.headline, city: p.city, country: p.country });
  const [skills, setSkills] = useState<string[]>(p.skills);
  const [newSkill, setNewSkill] = useState("");
  const upd = useUpdateProfile({ mutation: { onSuccess: () => { invalidateAll(qc); onOpenChange(false); toast({ title: "Profile updated" }); } } });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-2xl max-w-md">
        <DialogHeader><DialogTitle className="font-display">Edit profile</DialogTitle></DialogHeader>
        <form onSubmit={(e) => { e.preventDefault(); upd.mutate({ data: { ...f, skills } }); }} className="space-y-3">
          {(["fullName", "headline", "city", "country"] as const).map((k) => (
            <label key={k} className="block"><span className="text-sm font-medium capitalize">{k === "fullName" ? "Full name" : k}</span>
              <input className={cn(field, "mt-1 h-11")} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} data-testid={`input-edit-${k}`} /></label>
          ))}
          <div><span className="text-sm font-medium">Skills</span>
            <div className="flex flex-wrap gap-1.5 mt-1.5">{skills.map((s) => <span key={s} className="inline-flex items-center gap-1 rounded-full sb-blue text-primary text-xs font-medium pl-3 pr-1.5 py-1">{s}<button type="button" onClick={() => setSkills(skills.filter((x) => x !== s))} data-testid={`button-remove-skill-${s}`}><X className="h-3.5 w-3.5" /></button></span>)}</div>
            <div className="flex gap-2 mt-2"><input className={cn(field, "h-10")} placeholder="Add a skill" value={newSkill} onChange={(e) => setNewSkill(e.target.value)} data-testid="input-new-skill" />
              <button type="button" className="h-10 px-4 rounded-xl border font-semibold text-sm" onClick={() => { const s = newSkill.trim(); if (s && !skills.includes(s)) setSkills([...skills, s]); setNewSkill(""); }} data-testid="button-add-skill">Add</button></div>
          </div>
          <button className={primaryBtn} disabled={upd.isPending} data-testid="button-save-profile">{upd.isPending ? "Saving..." : "Save changes"}</button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function Profile() {
  const qc = useQueryClient();
  const [, go] = useLocation();
  const { signOut } = useClerk();
  const { isSignedIn } = useAuth();
  const { data: p, isLoading, isError, refetch } = useGetProfile();
  const { data: tracks } = useListCareerTracks();
  const [edit, setEdit] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const upd = useUpdateProfile({ mutation: { onSuccess: () => invalidateAll(qc) } });
  const logout = useLogoutLearner();
  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout.mutateAsync();
      qc.clear();
      if (isSignedIn) {
        const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");
        await signOut({ redirectUrl: basePath || "/" });
      } else {
        go("/");
      }
    } finally {
      setLoggingOut(false);
    }
  };
  if (isError) return <ErrorCard onRetry={() => refetch()} />;
  if (isLoading || !p) return <div className="h-64 rounded-3xl bg-muted animate-pulse" />;
  const initials = p.fullName.split(" ").map((x) => x[0]).slice(0, 2).join("");
  const row = "flex items-center gap-3 px-5 py-4 w-full text-left hover:bg-muted/50 transition-colors";
  return (
    <div className="space-y-6 max-w-2xl">
      <section className="sb-card overflow-hidden">
        <div className="h-24 bg-primary relative"><div className="absolute right-6 -bottom-10 h-28 w-28 rounded-full bg-accent/30" /></div>
        <div className="px-5 pb-5 -mt-10 relative">
          <div className="h-20 w-20 rounded-full bg-card border-4 border-card shadow grid place-items-center font-display text-2xl font-extrabold text-primary sb-blue">{initials}</div>
          <div className="flex justify-between items-start mt-3 gap-3">
            <div><h1 className="text-2xl font-extrabold" data-testid="text-name">{p.fullName}</h1>
              <p className="text-muted-foreground text-sm flex items-center gap-1 mt-0.5" data-testid="text-headline"><MapPin className="h-3.5 w-3.5" />{p.headline} · {p.city}{p.city && ", "}{p.country}</p></div>
            <button onClick={() => setEdit(true)} className="h-9 px-4 rounded-full border text-sm font-semibold inline-flex items-center gap-1.5 hover:bg-secondary" data-testid="button-edit-profile"><Pencil className="h-3.5 w-3.5" />Edit</button>
          </div>
        </div>
      </section>
      <section className="sb-card p-5">
        <h2 className="font-bold">Career goal</h2>
        <div className="flex flex-wrap gap-2 mt-3">{tracks?.map((t) => (
          <button key={t.id} onClick={() => upd.mutate({ data: { selectedTrackId: t.id } })} data-testid={`chip-goal-${t.id}`}
            className={cn("h-9 px-4 rounded-full border text-sm font-medium transition-all active:scale-95", t.id === p.selectedTrackId ? "bg-primary text-primary-foreground border-primary" : "bg-card hover:border-primary/50")}>{t.name}</button>))}</div>
      </section>
      <section className="sb-card p-5">
        <h2 className="font-bold">Skills</h2>
        {p.skills.length ? <div className="flex flex-wrap gap-2 mt-3">{p.skills.map((s) => <span key={s} className="rounded-full sb-blue text-primary text-sm font-medium px-3 py-1">{s}</span>)}</div>
          : <p className="text-sm text-muted-foreground mt-2">No skills added yet. <button className="text-primary font-semibold" onClick={() => setEdit(true)}>Add some</button></p>}
      </section>
      <section className="sb-card divide-y overflow-hidden">
        <button className={row} onClick={() => setEdit(true)} data-testid="button-account-settings"><Settings className="h-5 w-5 text-primary" /><span className="flex-1 font-medium">Account settings</span><span className="text-xs text-muted-foreground truncate max-w-[40%]">{p.email}</span><ChevronRight className="h-4 w-4 text-muted-foreground" /></button>
        <div className={row}><Bell className="h-5 w-5 text-primary" /><span className="flex-1 font-medium">Notifications</span>
          <Switch checked={p.notificationsEnabled} onCheckedChange={(v) => upd.mutate({ data: { notificationsEnabled: v } })} data-testid="switch-notifications" /></div>
        <Link href="/onboarding/skills-areas" className={row} data-testid="link-retake-check"><ClipboardCheck className="h-5 w-5 text-primary" /><span className="flex-1 font-medium">Retake skills check</span><ChevronRight className="h-4 w-4 text-muted-foreground" /></Link>
        <Link href="/onboarding" className={row} data-testid="link-view-onboarding"><PlayCircle className="h-5 w-5 text-primary" /><span className="flex-1 font-medium">View onboarding</span><ChevronRight className="h-4 w-4 text-muted-foreground" /></Link>
        <button className={cn(row, "text-destructive")} onClick={handleLogout} disabled={loggingOut} data-testid="button-logout"><LogOut className="h-5 w-5" /><span className="flex-1 font-medium">{loggingOut ? "Logging out..." : "Log out"}</span></button>
      </section>
      {edit && <EditDialog p={p} open={edit} onOpenChange={setEdit} />}
    </div>
  );
}
