import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowUp, RotateCcw, Sparkles } from "lucide-react";
import { useClearAssistantMessages, useListAssistantMessages, useSendAssistantMessage, getListAssistantMessagesQueryKey } from "@workspace/api-client-react";
import { ErrorCard } from "@/components/shell";
import { cn } from "@/lib/utils";

export default function Assistant() {
  const qc = useQueryClient();
  const key = getListAssistantMessagesQueryKey();
  const { data, isLoading, isError, refetch } = useListAssistantMessages();
  const [text, setText] = useState("");
  const [pending, setPending] = useState<string | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);
  const courseContext = new URLSearchParams(window.location.search).get("course");
  const send = useSendAssistantMessage({
    mutation: {
      onError: (e) => {
        setSendError(
          (e as { data?: { error?: string } })?.data?.error ??
            "Could not reach the AI assistant. Please try again.",
        );
      },
      onSuccess: () => setSendError(null),
      onSettled: () => {
        setPending(null);
        qc.invalidateQueries({ queryKey: key });
      },
    },
  });
  const clear = useClearAssistantMessages({ mutation: { onSuccess: () => qc.invalidateQueries({ queryKey: key }) } });
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [data?.messages.length, pending]);
  const ask = (content: string) => {
    const c = content.trim(); if (!c || send.isPending) return;
    setSendError(null);
    setPending(c); setText("");
    send.mutate({ data: { content: c, courseContext: courseContext ?? null } });
  };
  const msgs = data?.messages ?? [];
  return (
    <div className="flex flex-col min-h-[calc(100dvh-8rem)] md:min-h-[calc(100dvh-5rem)]">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-2xl bg-accent grid place-items-center text-white"><Sparkles className="h-5 w-5" /></div>
          <div><h1 className="text-xl font-extrabold">AI Learning Assistant</h1><p className="text-xs text-muted-foreground">{courseContext ? `Helping with ${courseContext}` : "Plain-language answers, any time"}</p></div>
        </div>
        <button onClick={() => clear.mutate()} disabled={clear.isPending || msgs.length === 0} className="h-9 px-3 rounded-full border bg-card text-sm font-medium inline-flex items-center gap-1.5 disabled:opacity-40" data-testid="button-reset-chat"><RotateCcw className="h-4 w-4" />Reset</button>
      </div>
      <div className="flex gap-2 overflow-x-auto py-4 -mx-4 px-4">
        {data?.suggestedPrompts.map((p, i) => (
          <button key={i} onClick={() => ask(p)} className="shrink-0 h-9 px-4 rounded-full sb-blue text-primary text-sm font-medium hover:bg-primary hover:text-primary-foreground transition-colors" data-testid={`chip-suggest-${i}`}>{p}</button>
        ))}
      </div>
      <div className="flex-1 space-y-3 pb-4">
        {isError && <ErrorCard onRetry={() => refetch()} />}
        {isLoading && [0, 1].map((i) => <div key={i} className={cn("h-14 rounded-2xl bg-muted animate-pulse w-2/3", i && "ml-auto")} />)}
        {!isLoading && msgs.length === 0 && !pending && (
          <div className="sb-card p-8 text-center mt-6">
            <Sparkles className="h-8 w-8 text-accent mx-auto" />
            <h3 className="font-bold mt-3">Ask anything about your path</h3>
            <p className="text-sm text-muted-foreground mt-1">"What's a pivot table?" "Which SQL join do I need?" Start with a chip above.</p>
          </div>
        )}
        {msgs.map((m) => (
          <div key={m.id} className={cn("flex sb-rise", m.role === "user" && "justify-end")} data-testid={`message-${m.id}`}>
            <div className={cn("max-w-[85%] md:max-w-[70%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap", m.role === "user" ? "bg-primary text-primary-foreground rounded-br-md" : "bg-card border rounded-bl-md")}>{m.content}</div>
          </div>
        ))}
        {pending && (
          <>
            <div className="flex justify-end"><div className="max-w-[85%] rounded-2xl rounded-br-md px-4 py-3 text-sm bg-primary text-primary-foreground">{pending}</div></div>
            <div className="flex"><div className="rounded-2xl bg-card border px-4 py-3 flex gap-1">{[0, 1, 2].map((i) => <span key={i} className="h-2 w-2 rounded-full bg-muted-foreground/50 animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />)}</div></div>
          </>
        )}
        {sendError && (
          <div className="rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive" data-testid="text-assistant-error">
            {sendError}
          </div>
        )}
        <div ref={end} />
      </div>
      <form onSubmit={(e) => { e.preventDefault(); ask(text); }} className="sticky bottom-24 md:bottom-6 flex items-center gap-2 bg-card border rounded-full p-1.5 pl-5 shadow-lg">
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask a question..." className="flex-1 bg-transparent outline-none text-[15px]" data-testid="input-chat" />
        <button disabled={!text.trim() || send.isPending} className="h-10 w-10 rounded-full bg-primary text-primary-foreground grid place-items-center disabled:opacity-40 active:scale-90 transition" aria-label="Send" data-testid="button-send"><ArrowUp className="h-5 w-5" /></button>
      </form>
    </div>
  );
}
