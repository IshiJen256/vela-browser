import { motion } from "framer-motion";
import { ArrowUpRight, Bookmark, Clock } from "lucide-react";
import Logo from "@/components/browser/Logo";
import SearchBar from "@/components/browser/SearchBar";
import { QUICK_LINKS, faviconFor, hostLabel } from "@/lib/browser-utils";

export default function StartPage({ onSearch, onGo, onOpen, onSuggest, suggestions, history, bookmarks }) {
  const recents = history.slice(0, 6);
  const saved = bookmarks.slice(0, 6);

  return (
    <div className="scroll-slim relative h-full overflow-y-auto">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="aurora-blob left-1/2 top-[-14rem] h-[34rem] w-[34rem] -translate-x-1/2"
          style={{ background: "hsl(var(--primary) / 0.22)" }}
        />
        <div
          className="aurora-blob-slow -left-24 top-1/2 h-[24rem] w-[24rem]"
          style={{ background: "hsl(var(--primary) / 0.14)" }}
        />
      </div>

      <div className="relative mx-auto flex min-h-full w-full max-w-3xl flex-col justify-center px-5 py-10 sm:px-8">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col items-center text-center"
        >
          <Logo className="h-14 w-14 drop-shadow-[0_18px_30px_hsl(var(--primary)/0.35)] sm:h-16 sm:w-16" />
          <h1 className="mt-5 font-display text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
            Vela
          </h1>
          <p className="mt-2 max-w-md text-sm text-muted-foreground sm:text-base">
            One calm place to search the web, open any site, and move between them.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 }}
          className="mt-8"
        >
          <SearchBar
            onSubmit={(term, mode) => (mode === "search" ? onSearch(term) : onGo(term))}
            onSuggest={onSuggest}
            suggestions={suggestions}
            autoFocus
          />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.16 }}
          className="mt-10"
        >
          <SectionLabel>Quick links</SectionLabel>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {QUICK_LINKS.map((link) => (
              <button
                key={link.url}
                type="button"
                onClick={() => onOpen(link.url)}
                className="group flex items-center gap-2.5 rounded-2xl border border-border/60 bg-card/70 px-3 py-2.5 text-left transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg"
              >
                <img
                  src={faviconFor(link.url, 64)}
                  alt=""
                  className="h-5 w-5 rounded"
                  onError={(event) => {
                    event.currentTarget.style.visibility = "hidden";
                  }}
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-medium text-foreground">{link.name}</span>
                  <span className="block truncate text-[10px] text-muted-foreground">{hostLabel(link.url)}</span>
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground opacity-0 transition group-hover:opacity-100" />
              </button>
            ))}
          </div>
        </motion.div>

        {recents.length > 0 && (
          <div className="mt-8">
            <SectionLabel icon={<Clock className="h-3.5 w-3.5" />}>Recent</SectionLabel>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {recents.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => onOpen(entry.url)}
                  className="flex max-w-full items-center gap-2 rounded-full border border-border/60 bg-card/60 px-3 py-1.5 text-xs text-muted-foreground transition hover:border-primary/40 hover:text-foreground"
                >
                  <img
                    src={faviconFor(entry.url, 32)}
                    alt=""
                    className="h-3.5 w-3.5 rounded-sm"
                    onError={(event) => {
                      event.currentTarget.style.visibility = "hidden";
                    }}
                  />
                  <span className="max-w-[160px] truncate">{entry.title}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {saved.length > 0 && (
          <div className="mt-8">
            <SectionLabel icon={<Bookmark className="h-3.5 w-3.5" />}>Bookmarked</SectionLabel>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {saved.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => onOpen(entry.url)}
                  className="flex items-center gap-1.5 rounded-full border border-border/70 bg-card/60 px-2.5 py-1 text-xs text-muted-foreground transition hover:border-primary/40 hover:text-foreground"
                >
                  <img
                    src={faviconFor(entry.url)}
                    alt=""
                    className="h-3.5 w-3.5 rounded-sm"
                    onError={(event) => {
                      event.currentTarget.style.visibility = "hidden";
                    }}
                  />
                  <span className="max-w-[140px] truncate">{entry.title}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function SectionLabel({ children, icon }) {
  return (
    <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
      {icon}
      {children}
    </div>
  );
}