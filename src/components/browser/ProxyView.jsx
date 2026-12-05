import { useEffect, useRef, useState } from "react";
import { ExternalLink, RefreshCw, ShieldAlert } from "lucide-react";
import { decodeProxyHref, hostLabel, proxyUrl } from "@/lib/browser-utils";
import { escapeRoadPlayer } from "@/lib/escape-road-player";
import EscapeRoadPlayerNotice from "@/components/browser/EscapeRoadPlayerNotice";

function frameSrc(url, key) {
  // Keep the publisher wrapper on its real origin too, not just the inner
  // game frame. The game validates its immediate publisher's hostname.
  const base = escapeRoadPlayer(url)?.src || proxyUrl(url);
  if (!base) return "about:blank";
  return `${base}${base.includes("?") ? "&" : "?"}_vela=${key}`;
}

export default function ProxyView({ tab, onLoaded, onRetry, onOpenExternal }) {
  const frameRef = useRef(null);
  const lastReported = useRef(tab.url);
  const lastKey = useRef(tab.reloadKey);
  const [src, setSrc] = useState(() => frameSrc(tab.url, tab.reloadKey));
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const player = escapeRoadPlayer(tab.url);

  useEffect(() => {
    const changedPlayer = Boolean(escapeRoadPlayer(tab.url)) && src !== frameSrc(tab.url, tab.reloadKey);
    if (tab.reloadKey === lastKey.current && tab.url === lastReported.current && !changedPlayer) return;
    lastKey.current = tab.reloadKey;
    lastReported.current = tab.url;
    setError("");
    setLoading(true);
    setSrc(frameSrc(tab.url, tab.reloadKey));
  }, [tab.url, tab.reloadKey, src]);

  const handleLoad = () => {
    setLoading(false);
    if (player && src === frameSrc(tab.url, tab.reloadKey)) {
      onLoaded(tab.url, player.title, true);
      return;
    }
    const frame = frameRef.current;
    if (!frame) return;
    try {
      const doc = frame.contentDocument;
      const href = frame.contentWindow?.location?.href || "";
      const blocked = doc?.body?.getAttribute("data-proxy-error") || "";
      const title = doc?.title || "";
      const real = decodeProxyHref(href);
      if (blocked) {
        setError(blocked);
        onLoaded("", "", false);
        return;
      }
      if (real) {
        lastReported.current = real;
        const nextPlayer = escapeRoadPlayer(real);
        if (nextPlayer) {
          setLoading(true);
          setSrc(frameSrc(real, tab.reloadKey));
        }
        onLoaded(real, nextPlayer?.title || title, true);
      } else {
        onLoaded("", title, true);
      }
    } catch {
      onLoaded("", "", true);
    }
  };

  return (
    <div className="relative flex h-full w-full flex-col bg-background">
      {player && <EscapeRoadPlayerNotice />}
      {loading && (
        <div className="absolute inset-x-0 top-0 z-20 h-0.5 overflow-hidden bg-primary/15">
          <div className="h-full w-1/3 animate-[vela-load_1.1s_ease-in-out_infinite] rounded-full bg-primary" />
        </div>
      )}

      <iframe
        ref={frameRef}
        title={player?.title || tab.title || hostLabel(tab.url) || "Website"}
        src={src}
        onLoad={handleLoad}
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals allow-downloads allow-pointer-lock"
        allow="autoplay; fullscreen; encrypted-media; gamepad; clipboard-write"
        referrerPolicy="origin"
        className="min-h-0 w-full flex-1 border-0 bg-background"
      />

      {error && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-background/92 p-6 backdrop-blur">
          <div className="w-full max-w-md rounded-3xl border border-border/70 bg-card p-6 text-center shadow-2xl">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-display text-lg font-semibold text-foreground">
              This site can’t be shown here
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{error}</p>
            <p className="mt-1 break-all text-[11px] text-muted-foreground/70">{tab.url}</p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={onRetry}
                className="flex items-center gap-1.5 rounded-full border border-border/70 px-3.5 py-2 text-xs font-medium text-foreground transition hover:bg-muted"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Try again
              </button>
              <button
                type="button"
                onClick={onOpenExternal}
                className="flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-2 text-xs font-medium text-primary-foreground transition hover:opacity-90"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open in your browser
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}