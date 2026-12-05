import { useEffect, useRef, useState } from "react";
import { CornerDownLeft, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { normalizeInput, hostLabel } from "@/lib/browser-utils";

export default function SearchBar({
  onSubmit,
  onSuggest,
  suggestions = [],
  placeholder = "Search the web or paste a link",
  size = "lg",
  autoFocus = false,
}) {
  const [value, setValue] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!onSuggest) return;
    const term = value.trim();
    if (!term) return;
    const timer = setTimeout(() => onSuggest(term), 200);
    return () => clearTimeout(timer);
  }, [value, onSuggest]);

  useEffect(() => {
    const handler = (event) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const submit = (term, mode = "auto") => {
    const query = String(term ?? value).trim();
    if (!query) return;
    setOpen(false);
    setActive(-1);
    onSubmit(query, mode);
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      submit(active >= 0 && suggestions[active] ? suggestions[active] : value);
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((prev) => Math.min(prev + 1, suggestions.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((prev) => Math.max(prev - 1, -1));
    } else if (event.key === "Escape") {
      setOpen(false);
    }
  };

  const isLarge = size === "lg";

  return (
    <div ref={wrapRef} className="relative w-full">
      <div
        className={cn(
          "group flex items-center gap-2 rounded-full border border-border/70 bg-card/80 shadow-[0_18px_50px_-30px_hsl(var(--foreground)/0.45)] backdrop-blur transition focus-within:border-primary/60 focus-within:shadow-[0_22px_60px_-28px_hsl(var(--primary)/0.5)]",
          isLarge ? "px-4 py-2.5 sm:px-5 sm:py-3" : "px-3 py-1.5"
        )}
      >
        <Search className={cn("shrink-0 text-muted-foreground", isLarge ? "h-5 w-5" : "h-4 w-4")} />
        <input
          autoFocus={autoFocus}
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            setOpen(true);
            setActive(-1);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className={cn(
            "min-w-0 flex-1 bg-transparent text-foreground placeholder:text-muted-foreground/70 focus:outline-none",
            isLarge ? "text-base sm:text-lg" : "text-sm"
          )}
          aria-label="Search or enter website address"
        />
        {value && (
          <button
            type="button"
            onClick={() => {
              setValue("");
              setOpen(false);
            }}
            className="rounded-full p-1 text-muted-foreground transition hover:bg-muted hover:text-foreground"
            aria-label="Clear"
          >
            <X className="h-4 w-4" />
          </button>
        )}
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => submit(value, "search")}
            className={cn(
              "flex shrink-0 items-center gap-1.5 rounded-full bg-primary font-medium text-primary-foreground transition hover:opacity-90",
              isLarge ? "px-4 py-2 text-sm" : "px-3 py-1.5 text-xs"
            )}
          >
            Search
            <CornerDownLeft className={isLarge ? "h-3.5 w-3.5" : "hidden"} />
          </button>
          <button
            type="button"
            onClick={() => submit(value, "go")}
            className={cn(
              "shrink-0 rounded-full border border-border/70 font-medium text-foreground/80 transition hover:border-primary/50 hover:text-foreground",
              isLarge ? "px-3.5 py-2 text-sm" : "px-2.5 py-1.5 text-xs"
            )}
          >
            Go
          </button>
        </div>
      </div>

      {open && value.trim() && suggestions.length > 0 && (
        <div className="absolute left-0 right-0 top-[calc(100%+0.5rem)] z-40 overflow-hidden rounded-2xl border border-border/70 bg-popover/95 shadow-2xl backdrop-blur">
          {suggestions.map((suggestion, index) => {
            const target = normalizeInput(suggestion);
            return (
              <button
                key={`${suggestion}-${index}`}
                type="button"
                onMouseEnter={() => setActive(index)}
                onClick={() => {
                  setValue(suggestion);
                  submit(suggestion);
                }}
                className={cn(
                  "flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm transition",
                  active === index ? "bg-accent text-accent-foreground" : "text-foreground/90 hover:bg-muted"
                )}
              >
                {target ? (
                  <span className="truncate">{target.replace(/^https?:\/\//, "")}</span>
                ) : (
                  <>
                    <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    <span className="truncate">{suggestion}</span>
                  </>
                )}
                {target && (
                  <span className="ml-auto shrink-0 text-[10px] uppercase tracking-wider text-muted-foreground">
                    {hostLabel(target) ? "site" : ""}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}