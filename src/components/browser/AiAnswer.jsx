import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Sparkles } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { askVelaAi } from "@/lib/server-fns";

export default function AiAnswer({ question }) {
  const ask = useServerFn(askVelaAi);
  const [state, setState] = useState({ loading: true, answer: "", error: "" });

  useEffect(() => {
    let cancelled = false;
    setState({ loading: true, answer: "", error: "" });
    ask({ data: { question } })
      .then((res) => {
        if (cancelled) return;
        setState({ loading: false, answer: res?.answer || "", error: "" });
      })
      .catch(() => {
        if (cancelled) return;
        setState({ loading: false, answer: "", error: "Vela AI couldn’t answer that one." });
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question]);

  if (state.error || (!state.loading && !state.answer)) {
    return state.error ? (
      <p className="mt-4 rounded-2xl border border-border/60 bg-card/50 px-4 py-3 text-[11px] text-muted-foreground">
        {state.error}
      </p>
    ) : null;
  }

  return (
    <div className="mt-5 overflow-hidden rounded-3xl border border-primary/25 bg-primary/[0.06]">
      <div className="flex items-center gap-2 border-b border-primary/15 px-4 py-2.5">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/15 text-primary">
          <Sparkles className="h-3.5 w-3.5" />
        </span>
        <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">Vela AI</span>
      </div>
      <div className="px-4 py-3.5">
        {state.loading ? (
          <div className="space-y-2">
            <div className="h-2.5 w-4/5 animate-pulse rounded-full bg-primary/15" />
            <div className="h-2.5 w-11/12 animate-pulse rounded-full bg-primary/15" />
            <div className="h-2.5 w-2/3 animate-pulse rounded-full bg-primary/15" />
          </div>
        ) : (
          <div className="space-y-2 text-sm leading-relaxed text-foreground/90 [&_a]:text-primary [&_a]:underline [&_li]:ml-4 [&_li]:list-disc [&_strong]:font-semibold">
            <ReactMarkdown>{state.answer}</ReactMarkdown>
          </div>
        )}
      </div>
    </div>
  );
}