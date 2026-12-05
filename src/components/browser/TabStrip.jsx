import { Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { faviconFor } from "@/lib/browser-utils";
import Logo from "@/components/browser/Logo";

export default function TabStrip({ tabs, activeId, onSelect, onClose, onNew }) {
  return (
    <div className="flex items-center gap-1.5 px-2 pt-2 sm:px-3">
      <div className="mr-1 hidden shrink-0 items-center gap-2 pl-1 pr-2 sm:flex">
        <Logo className="h-6 w-6" />
        <span className="font-display text-[13px] font-semibold tracking-tight text-foreground/80">Vela</span>
      </div>

      <div className="scroll-slim flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto pb-0.5">
        {tabs.map((tab) => {
          const isActive = tab.id === activeId;
          return (
            <div
              key={tab.id}
              className={cn(
                "group flex h-9 min-w-[136px] max-w-[220px] flex-1 items-center gap-2 rounded-xl border px-2.5 transition sm:flex-none sm:basis-[180px]",
                isActive
                  ? "border-border/70 bg-card text-foreground shadow-sm"
                  : "border-transparent bg-muted/50 text-muted-foreground hover:bg-muted"
              )}
            >
              <button
                type="button"
                onClick={() => onSelect(tab.id)}
                className="flex min-w-0 flex-1 items-center gap-2 text-left"
                title={tab.title}
              >
                {tab.kind === "page" && tab.url ? (
                  <img
                    src={faviconFor(tab.url, 32)}
                    alt=""
                    className="h-3.5 w-3.5 shrink-0 rounded-sm"
                    onError={(event) => {
                      event.currentTarget.style.visibility = "hidden";
                    }}
                  />
                ) : (
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                )}
                <span className="truncate text-xs">{tab.title || "New tab"}</span>
              </button>
              <button
                type="button"
                onClick={() => onClose(tab.id)}
                className="rounded-md p-1 text-muted-foreground opacity-60 transition hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100"
                aria-label="Close tab"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={onNew}
        className="ml-1 shrink-0 rounded-lg p-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground"
        aria-label="New tab"
      >
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}