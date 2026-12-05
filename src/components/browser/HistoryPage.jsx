import { ArrowUpRight, Clock, Trash2 } from "lucide-react";
import { faviconFor, hostLabel } from "@/lib/browser-utils";

function dayLabel(timestamp) {
  const date = new Date(timestamp);
  const today = new Date();
  const yesterday = new Date(today.getTime() - 86400000);
  const sameDay = (a, b) =>
    a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  if (sameDay(date, today)) return "Today";
  if (sameDay(date, yesterday)) return "Yesterday";
  return date.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

export default function HistoryPage({ history, onOpen, onRemove, onClear }) {
  const groups = [];
  history.forEach((entry) => {
    const label = dayLabel(entry.visitedAt);
    const group = groups.find((item) => item.label === label);
    if (group) group.entries.push(entry);
    else groups.push({ label, entries: [entry] });
  });

  return (
    <div className="scroll-slim h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-3xl px-5 py-8 sm:px-8">
        <div className="flex items-center justify-between gap-3">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground">History</h1>
          {history.length > 0 && (
            <button
              type="button"
              onClick={onClear}
              className="flex items-center gap-1.5 rounded-full border border-border/70 px-3 py-1.5 text-xs text-muted-foreground transition hover:border-destructive/40 hover:text-destructive"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear all
            </button>
          )}
        </div>

        {history.length === 0 ? (
          <div className="mt-10 flex flex-col items-center gap-2 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
              <Clock className="h-5 w-5" />
            </div>
            <p className="text-sm text-muted-foreground">
              No visits yet. Pages you open will appear here.
            </p>
          </div>
        ) : (
          groups.map((group) => (
            <section key={group.label} className="mt-7">
              <h2 className="text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                {group.label}
              </h2>
              <div className="mt-2 divide-y divide-border/60">
                {group.entries.map((entry) => (
                  <div key={entry.id} className="group flex items-center gap-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => onOpen(entry.url)}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border/60 bg-card">
                        <img
                          src={faviconFor(entry.url, 64)}
                          alt=""
                          className="h-4 w-4 rounded-sm"
                          onError={(event) => {
                            event.currentTarget.style.visibility = "hidden";
                          }}
                        />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm text-foreground">{entry.title}</span>
                        <span className="block truncate text-[11px] text-muted-foreground">
                          {hostLabel(entry.url)} ·{" "}
                          {new Date(entry.visitedAt).toLocaleTimeString("en-US", {
                            hour: "numeric",
                            minute: "2-digit",
                          })}
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpen(entry.url)}
                      className="rounded-full p-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground"
                      aria-label="Open page"
                    >
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemove(entry.id)}
                      className="rounded-full p-1.5 text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"
                      aria-label="Remove from history"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </section>
          ))
        )}
      </div>
    </div>
  );
}