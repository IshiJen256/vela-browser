import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  Copy,
  ExternalLink,
  Globe,
  History,
  Home,
  MoreHorizontal,
  Moon,
  Plus,
  RotateCw,
  Search,
  Settings,
  Sun,
} from "lucide-react";
import { cn } from "@/lib/utils";

export default function Toolbar({
  tab,
  canBack,
  canForward,
  onBack,
  onForward,
  onReload,
  onHome,
  onGo,
  onCopy,
  isBookmarked,
  onToggleBookmark,
  onInternal,
  onNewTab,
  onOpenExternal,
  theme,
  onToggleTheme,
}) {
  const [value, setValue] = useState(tab?.url || "");
  const [copied, setCopied] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setValue(tab?.url || "");
    setCopied(false);
  }, [tab?.url, tab?.id]);

  const submit = () => {
    const next = value.trim();
    if (!next) return;
    onGo(next);
  };

  const copy = async () => {
    const done = await onCopy();
    if (done) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2 px-2 pb-2 pt-1.5 sm:flex-nowrap sm:px-3 sm:pb-3">
      <div className="flex items-center gap-0.5">
        <NavButton label="Back" onClick={onBack} disabled={!canBack}>
          <ArrowLeft className="h-4 w-4" />
        </NavButton>
        <NavButton label="Forward" onClick={onForward} disabled={!canForward}>
          <ArrowRight className="h-4 w-4" />
        </NavButton>
        <NavButton label="Reload" onClick={onReload}>
          <RotateCw className="h-4 w-4" />
        </NavButton>
        <NavButton label="Home" onClick={onHome}>
          <Home className="h-4 w-4" />
        </NavButton>
      </div>

      <div className="order-3 flex w-full min-w-0 items-center gap-1.5 rounded-full border border-border/70 bg-card/70 px-3 py-1.5 transition focus-within:border-primary/60 sm:order-none sm:w-auto sm:flex-1">
        <Globe className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        <input
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              submit();
            }
          }}
          spellCheck={false}
          placeholder="Paste a website address"
          className="min-w-0 flex-1 bg-transparent font-mono text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none"
          aria-label="Website address"
        />
        {tab?.url && (
          <button
            type="button"
            onClick={copy}
            className="rounded-full p-1 text-muted-foreground transition hover:bg-muted hover:text-foreground"
            aria-label="Copy link"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-primary" /> : <Copy className="h-3.5 w-3.5" />}
          </button>
        )}
        <button
          type="button"
          onClick={() => onToggleBookmark()}
          className={cn(
            "rounded-full p-1 transition hover:bg-muted",
            isBookmarked ? "text-primary" : "text-muted-foreground hover:text-foreground"
          )}
          aria-label="Bookmark this page"
        >
          <Bookmark className={cn("h-3.5 w-3.5", isBookmarked && "fill-current")} />
        </button>
      </div>

      <div className="ml-auto flex items-center gap-0.5">
        <NavButton label={theme === "dark" ? "Light mode" : "Dark mode"} onClick={onToggleTheme}>
          {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </NavButton>
        <NavButton label="Search" onClick={() => onInternal("search")}>
          <Search className="h-4 w-4" />
        </NavButton>
        <NavButton label="New tab" onClick={onNewTab}>
          <Plus className="h-4 w-4" />
        </NavButton>
        <div className="relative">
          <NavButton label="Menu" onClick={() => setMenuOpen((prev) => !prev)}>
            <MoreHorizontal className="h-4 w-4" />
          </NavButton>
          {menuOpen && (
            <>
              <button
                type="button"
                className="fixed inset-0 z-40 cursor-default"
                onClick={() => setMenuOpen(false)}
                aria-label="Close menu"
              />
              <div className="absolute right-0 top-[calc(100%+0.5rem)] z-50 w-56 overflow-hidden rounded-2xl border border-border/70 bg-popover/95 p-1.5 shadow-2xl backdrop-blur">
                <MenuItem
                  icon={<Bookmark className="h-4 w-4" />}
                  label="Bookmarks"
                  onClick={() => {
                    setMenuOpen(false);
                    onInternal("bookmarks");
                  }}
                />
                <MenuItem
                  icon={<History className="h-4 w-4" />}
                  label="History"
                  onClick={() => {
                    setMenuOpen(false);
                    onInternal("history");
                  }}
                />
                <MenuItem
                  icon={<Settings className="h-4 w-4" />}
                  label="Settings"
                  onClick={() => {
                    setMenuOpen(false);
                    onInternal("settings");
                  }}
                />
                <div className="my-1 h-px bg-border/70" />
                <MenuItem
                  icon={<ExternalLink className="h-4 w-4" />}
                  label="Open in your browser"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenExternal();
                  }}
                />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function NavButton({ children, label, onClick, disabled }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className="rounded-lg p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent"
    >
      {children}
    </button>
  );
}

function MenuItem({ icon, label, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm text-foreground/90 transition hover:bg-muted"
    >
      <span className="text-muted-foreground">{icon}</span>
      {label}
    </button>
  );
}