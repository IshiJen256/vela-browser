import { useState } from "react";
import { ShieldCheck, Sparkles, Trash2 } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { ACCENTS } from "@/lib/browser-utils";
import { cn } from "@/lib/utils";

export default function SettingsPage({ settings, onChange, historyCount, bookmarkCount, onClearData }) {
  const [confirming, setConfirming] = useState(false);

  return (
    <div className="scroll-slim h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-3xl px-5 py-8 sm:px-8">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground">Settings</h1>
        <p className="mt-1 text-xs text-muted-foreground">
          Everything here is stored on this device only.
        </p>

        <Section title="Appearance">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: "dark", label: "Dark" },
              { id: "light", label: "Light" },
              { id: "system", label: "System" },
            ].map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => onChange({ theme: option.id })}
                className={cn(
                  "rounded-full border px-3.5 py-1.5 text-xs transition",
                  settings.theme === option.id
                    ? "border-primary/60 bg-primary/10 text-primary"
                    : "border-border/70 bg-card/60 text-muted-foreground hover:text-foreground"
                )}
              >
                {option.label}
              </button>
            ))}
          </div>

          <p className="mt-4 text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
            Accent
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {ACCENTS.map((accent) => (
              <button
                key={accent.id}
                type="button"
                onClick={() => onChange({ accent: accent.id })}
                className={cn(
                  "flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition",
                  settings.accent === accent.id
                    ? "border-primary/60 text-foreground"
                    : "border-border/70 text-muted-foreground hover:text-foreground"
                )}
              >
                <span
                  className="h-3 w-3 rounded-full"
                  style={{ backgroundColor: `hsl(${accent.dark})` }}
                />
                {accent.name}
              </button>
            ))}
          </div>
        </Section>

        <Section title="Homepage">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: "start", label: "Start page" },
              { id: "bookmarks", label: "Bookmarks" },
              { id: "custom", label: "A website" },
            ].map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => onChange({ homepage: option.id })}
                className={cn(
                  "rounded-full border px-3.5 py-1.5 text-xs transition",
                  settings.homepage === option.id
                    ? "border-primary/60 bg-primary/10 text-primary"
                    : "border-border/70 bg-card/60 text-muted-foreground hover:text-foreground"
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
          {settings.homepage === "custom" && (
            <input
              value={settings.homepageUrl}
              onChange={(event) => onChange({ homepageUrl: event.target.value })}
              placeholder="https://example.com"
              spellCheck={false}
              className="mt-3 w-full rounded-full border border-border/70 bg-card px-3.5 py-2 font-mono text-xs text-foreground placeholder:text-muted-foreground/60 focus:border-primary/60 focus:outline-none"
            />
          )}
        </Section>

        <Section title="Search">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: "duckduckgo", label: "DuckDuckGo" },
              { id: "mojeek", label: "Mojeek" },
            ].map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => onChange({ engine: option.id })}
                className={cn(
                  "rounded-full border px-3.5 py-1.5 text-xs transition",
                  settings.engine === option.id
                    ? "border-primary/60 bg-primary/10 text-primary"
                    : "border-border/70 bg-card/60 text-muted-foreground hover:text-foreground"
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
          <div className="mt-4 space-y-3">
            <Toggle
              label="Autocomplete suggestions"
              hint="Show suggestions while you type"
              checked={settings.suggestions}
              onChange={(value) => onChange({ suggestions: value })}
            />
            <Toggle
              label="Open results in a new tab"
              hint="Keep the current page open"
              checked={settings.openInNewTab}
              onChange={(value) => onChange({ openInNewTab: value })}
            />
          </div>
        </Section>

        <Section title="Privacy">
          <div className="space-y-3">
            <Toggle
              label="Save browsing history"
              hint="Store visits on this device"
              checked={settings.saveHistory}
              onChange={(value) => onChange({ saveHistory: value })}
            />
          </div>
          <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-border/60 bg-card/60 p-3.5">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              Vela keeps history, bookmarks and preferences in this browser only. Nothing is uploaded,
              no accounts are created, and page scripts are switched off inside the proxy view. Cookies are
              not stored for proxied sites, so sites that require a login may not work.
            </p>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {confirming ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onClearData();
                    setConfirming(false);
                  }}
                  className="flex items-center gap-1.5 rounded-full bg-destructive px-3.5 py-2 text-xs font-medium text-destructive-foreground transition hover:opacity-90"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete everything
                </button>
                <button
                  type="button"
                  onClick={() => setConfirming(false)}
                  className="rounded-full border border-border/70 px-3.5 py-2 text-xs text-muted-foreground transition hover:text-foreground"
                >
                  Cancel
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirming(true)}
                className="flex items-center gap-1.5 rounded-full border border-border/70 px-3.5 py-2 text-xs text-muted-foreground transition hover:border-destructive/40 hover:text-destructive"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear browsing data
              </button>
            )}
            <span className="text-[11px] text-muted-foreground/70">
              {historyCount} visits · {bookmarkCount} bookmarks
            </span>
          </div>
        </Section>

        <Section title="About">
          <div className="flex items-start gap-2.5">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              Vela 1.0 · a proxy browser. Pages are fetched by the Vela server, cleaned of scripts, and
              shown in a sandboxed view. Private addresses, logins and paywalls are never bypassed.
            </p>
          </div>
        </Section>
      </div>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <section className="mt-6 rounded-3xl border border-border/60 bg-card/70 p-4 sm:p-5">
      <h2 className="mb-3 font-display text-sm font-semibold tracking-tight text-foreground">{title}</h2>
      {children}
    </section>
  );
}

function Toggle({ label, hint, checked, onChange }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs font-medium text-foreground">{label}</p>
        <p className="text-[11px] text-muted-foreground">{hint}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  );
}