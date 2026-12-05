import { ArrowUpRight, SearchX } from "lucide-react";
import SearchBar from "@/components/browser/SearchBar";
import AiAnswer from "@/components/browser/AiAnswer";
import { CATEGORIES, faviconFor, hostLabel } from "@/lib/browser-utils";
import { cn } from "@/lib/utils";

export default function SearchResults({ tab, onSearch, onCategory, onOpen }) {
  const isImageGrid = (tab.results || []).some((result) => result.image || result.thumbnail);

  return (
    <div className="scroll-slim h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-4xl px-5 py-6 sm:px-8">
        <div className="flex flex-col gap-3">
          <SearchBar
            onSubmit={(next) => onSearch(next, tab.category)}
            placeholder={tab.query || "Search the web"}
            size="sm"
          />
          <div className="scroll-slim flex items-center gap-1.5 overflow-x-auto pb-1">
            {CATEGORIES.map((category) => (
              <button
                key={category.id}
                type="button"
                onClick={() => onCategory(category.id)}
                className={cn(
                  "shrink-0 rounded-full border px-3 py-1 text-xs transition",
                  tab.category === category.id
                    ? "border-primary/60 bg-primary/10 text-primary"
                    : "border-border/70 bg-card/60 text-muted-foreground hover:text-foreground"
                )}
              >
                {category.label}
              </button>
            ))}
          </div>
        </div>

        {tab.query && tab.category !== "images" && !tab.error && <AiAnswer question={tab.query} />}

        <div className="mt-6 flex items-baseline justify-between gap-3">
          <h2 className="font-display text-lg font-semibold tracking-tight text-foreground">
            {tab.query ? `Results for “${tab.query}”` : "Results"}
          </h2>
          {!tab.loading && !tab.error && (
            <span className="text-[11px] text-muted-foreground">
              {tab.results.length} {tab.results.length === 1 ? "result" : "results"}
            </span>
          )}
        </div>

        {tab.loading && (
          <div className="mt-4 space-y-3">
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className="rounded-2xl border border-border/50 bg-card/40 p-4">
                <div className="h-3 w-1/3 rounded-full bg-muted" />
                <div className="mt-2.5 h-2.5 w-full rounded-full bg-muted/70" />
                <div className="mt-2 h-2.5 w-2/3 rounded-full bg-muted/70" />
              </div>
            ))}
          </div>
        )}

        {tab.error && (
          <div className="mt-6 flex items-start gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
            <SearchX className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-medium">We couldn’t finish that search.</p>
              <p className="mt-1 text-destructive/80">{tab.error}</p>
            </div>
          </div>
        )}

        {!tab.loading && !tab.error && isImageGrid && (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {tab.results.map((result) => (
              <button
                key={result.url}
                type="button"
                onClick={() => onOpen(result.url)}
                className="group overflow-hidden rounded-2xl border border-border/60 bg-card text-left transition hover:-translate-y-0.5 hover:shadow-xl"
              >
                <span className="block h-32 w-full overflow-hidden bg-muted sm:h-36">
                  <img
                    src={result.thumbnail || result.image}
                    alt={result.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
                  />
                </span>
                <span className="block px-3 py-2.5">
                  <span className="block truncate text-xs font-medium text-foreground">{result.title}</span>
                  <span className="mt-0.5 block truncate text-[10px] text-muted-foreground">
                    {result.host || hostLabel(result.url)}
                  </span>
                </span>
              </button>
            ))}
          </div>
        )}

        {!tab.loading && !tab.error && !isImageGrid && (
          <div className="mt-2 divide-y divide-border/60">
            {tab.results.map((result) => (
              <div key={result.url} className="group py-4">
                <button
                  type="button"
                  onClick={() => onOpen(result.url)}
                  className="flex w-full items-start gap-3 text-left"
                >
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border/60 bg-card">
                    <img
                      src={faviconFor(result.url, 64)}
                      alt=""
                      className="h-4 w-4 rounded-sm"
                      onError={(event) => {
                        event.currentTarget.style.visibility = "hidden";
                      }}
                    />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[11px] text-muted-foreground">
                      {result.host || hostLabel(result.url)}
                    </span>
                    <span className="mt-0.5 block text-[15px] font-medium leading-snug text-primary transition group-hover:underline">
                      {result.title}
                    </span>
                    {result.description && (
                      <span className="mt-1 line-clamp-2 block text-xs leading-relaxed text-muted-foreground">
                        {result.description}
                      </span>
                    )}
                    <span className="mt-1 block truncate text-[10px] text-muted-foreground/60">
                      {result.url}
                    </span>
                  </span>
                  <ArrowUpRight className="mt-1 h-3.5 w-3.5 shrink-0 text-muted-foreground opacity-0 transition group-hover:opacity-100" />
                </button>
              </div>
            ))}
          </div>
        )}

        {!tab.loading && !tab.error && tab.results.length === 0 && (
          <p className="mt-8 text-center text-sm text-muted-foreground">
            No results yet. Try another search.
          </p>
        )}

        {tab.note && (
          <p className="mt-6 text-center text-[11px] text-muted-foreground/80">{tab.note}</p>
        )}
      </div>
    </div>
  );
}