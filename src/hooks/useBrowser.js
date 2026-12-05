import { useCallback, useEffect, useRef, useState } from "react";
import {
  DEFAULT_SETTINGS,
  STORAGE,
  loadJSON,
  saveJSON,
  normalizeInput,
  prettyUrlTitle,
  uid,
} from "@/lib/browser-utils";

function newTab(kind = "home", extra = {}) {
  return {
    id: uid(),
    kind,
    url: "",
    title: kind === "home" ? "New tab" : "Loading…",
    query: "",
    category: "web",
    results: [],
    note: "",
    loading: false,
    error: "",
    back: [],
    forward: [],
    reloadKey: 0,
    ...extra,
  };
}

async function fetchSearch({ query, category, engine }) {
  const params = new URLSearchParams({ q: query, category, engine });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(`/api/search?${params.toString()}`, { signal: controller.signal });
    if (!res.ok) throw new Error("Search is unavailable right now. Try again in a moment.");
    const data = await res.json();
    return {
      results: Array.isArray(data.results) ? data.results : [],
      note: data.note || "",
    };
  } finally {
    clearTimeout(timer);
  }
}

async function fetchSuggestions(term) {
  const res = await fetch(`/api/suggest?q=${encodeURIComponent(term)}`);
  if (!res.ok) return [];
  const data = await res.json();
  return Array.isArray(data.suggestions) ? data.suggestions : [];
}

export function useBrowser() {
  const [tabs, setTabs] = useState(() => [newTab("home")]);
  const [activeId, setActiveId] = useState(() => tabs[0].id);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [history, setHistory] = useState([]);
  const [bookmarks, setBookmarks] = useState([]);
  const [ready, setReady] = useState(false);
  const searchSeq = useRef(0);

  const activeTab = tabs.find((t) => t.id === activeId) || tabs[0];

  const openUrl = useCallback(
    (raw, opts = {}) => {
      const url = normalizeInput(raw);
      if (!url) return;
      if (opts.newTab || settings.openInNewTab) {
        const tab = newTab("page", { url, title: prettyUrlTitle(url), loading: true });
        setTabs((prev) => [...prev, tab]);
        setActiveId(tab.id);
        return;
      }
      setTabs((prev) =>
        prev.map((tab) =>
          tab.id === activeId
            ? {
                ...tab,
                kind: "page",
                url,
                title: prettyUrlTitle(url),
                loading: true,
                error: "",
                back: tab.url ? [...tab.back, tab.url] : tab.back,
                forward: [],
                reloadKey: tab.reloadKey + 1,
              }
            : tab
        )
      );
    },
    [activeId, settings.openInNewTab]
  );

  const openInTab = useCallback((tabId, raw) => {
    const url = normalizeInput(raw) || (String(raw || "").startsWith("about:") ? raw : null);
    if (!url) return;
    setTabs((prev) =>
      prev.map((tab) =>
        tab.id === tabId
          ? {
              ...tab,
              kind: "page",
              url,
              title: prettyUrlTitle(url),
              loading: true,
              error: "",
              back: tab.url ? [...tab.back, tab.url] : tab.back,
              forward: [],
              reloadKey: tab.reloadKey + 1,
            }
          : tab
      )
    );
  }, []);

  const runSearch = useCallback(
    async (rawQuery, category = "web") => {
      const query = String(rawQuery || "").trim();
      if (!query) return;
      const tabId = activeId;
      if (!tabId) return;
      const seq = (searchSeq.current += 1);
      setTabs((prev) =>
        prev.map((tab) =>
          tab.id === tabId
            ? {
                ...tab,
                kind: "search",
                query,
                category,
                results: [],
                note: "",
                error: "",
                loading: true,
                url: "",
                title: `${query} — Search`,
                back: tab.url ? [...tab.back, tab.url] : tab.back,
                forward: [],
              }
            : tab
        )
      );
      try {
        const data = await fetchSearch({ query, category, engine: settings.engine });
        if (seq !== searchSeq.current) return;
        setTabs((prev) =>
          prev.map((tab) =>
            tab.id === tabId
              ? {
                  ...tab,
                  loading: false,
                  results: data.results || [],
                  note: data.note || "",
                  error: "",
                  title: `${query} — Search`,
                }
              : tab
          )
        );
      } catch (err) {
        if (seq !== searchSeq.current) return;
        setTabs((prev) =>
          prev.map((tab) =>
            tab.id === tabId
              ? { ...tab, loading: false, error: err?.message || "Search failed. Try again." }
              : tab
          )
        );
      }
    },
    [activeId, settings.engine]
  );

  const suggest = useCallback(async (term) => {
    if (!term) return [];
    try {
      return await fetchSuggestions(term);
    } catch {
      return [];
    }
  }, []);

  const addHistoryEntry = useCallback(
    (url, title) => {
      if (!url) return;
      setHistory((prev) => {
        const entry = { id: uid(), url, title: title || prettyUrlTitle(url), visitedAt: Date.now() };
        return [entry, ...prev.filter((h) => h.url !== url)].slice(0, 200);
      });
    },
    []
  );

  const handlePageLoaded = useCallback(
    (tabId, url, title, ok = true) => {
      setTabs((prev) =>
        prev.map((tab) => {
          if (tab.id !== tabId) return tab;
          const next = { ...tab, loading: false };
          if (!ok) {
            next.error = "This site could not be displayed.";
            return next;
          }
          if (url && url !== tab.url) {
            next.url = url;
            next.title = title || prettyUrlTitle(url);
            next.back = tab.url ? [...tab.back, tab.url] : tab.back;
            next.forward = [];
          } else if (title) {
            next.title = title;
          }
          return next;
        })
      );
      if (ok && url && settings.saveHistory) addHistoryEntry(url, title);
    },
    [addHistoryEntry, settings.saveHistory]
  );

  const goBack = useCallback(() => {
    if (!activeId) return;
    setTabs((prev) =>
      prev.map((tab) => {
        if (tab.id !== activeId || !tab.back.length) return tab;
        const back = [...tab.back];
        const previous = back.pop();
        return {
          ...tab,
          url: previous,
          kind: "page",
          title: prettyUrlTitle(previous),
          loading: true,
          error: "",
          back,
          forward: tab.url ? [tab.url, ...tab.forward] : tab.forward,
          reloadKey: tab.reloadKey + 1,
        };
      })
    );
  }, [activeId]);

  const goForward = useCallback(() => {
    if (!activeId) return;
    setTabs((prev) =>
      prev.map((tab) => {
        if (tab.id !== activeId || !tab.forward.length) return tab;
        const forward = [...tab.forward];
        const nextUrl = forward.shift();
        return {
          ...tab,
          url: nextUrl,
          kind: "page",
          title: prettyUrlTitle(nextUrl),
          loading: true,
          error: "",
          back: tab.url ? [...tab.back, tab.url] : tab.back,
          forward,
          reloadKey: tab.reloadKey + 1,
        };
      })
    );
  }, [activeId]);

  const reload = useCallback(() => {
    if (!activeId) return;
    setTabs((prev) =>
      prev.map((tab) =>
        tab.id === activeId ? { ...tab, loading: true, error: "", reloadKey: tab.reloadKey + 1 } : tab
      )
    );
  }, [activeId]);

  const goHome = useCallback(() => {
    if (!activeId) return;
    const target =
      settings.homepage === "bookmarks"
        ? "bookmarks"
        : settings.homepage === "custom" && settings.homepageUrl
        ? "page"
        : "home";
    setTabs((prev) =>
      prev.map((tab) => {
        if (tab.id !== activeId) return tab;
        if (target === "page") {
          return {
            ...tab,
            kind: "page",
            url: settings.homepageUrl,
            title: prettyUrlTitle(settings.homepageUrl),
            loading: true,
            error: "",
            reloadKey: tab.reloadKey + 1,
          };
        }
        return {
          ...tab,
          kind: target,
          url: "",
          title: target === "home" ? "New tab" : "Bookmarks",
          loading: false,
          error: "",
          results: [],
        };
      })
    );
  }, [activeId, settings.homepage, settings.homepageUrl]);

  const openInternal = useCallback(
    (kind, { newTab: forceNew = false } = {}) => {
      if (forceNew || !activeId) {
        const tab = newTab(kind, { title: internalTitle(kind) });
        setTabs((prev) => [...prev, tab]);
        setActiveId(tab.id);
        return;
      }
      setTabs((prev) =>
        prev.map((tab) =>
          tab.id === activeId
            ? { ...tab, kind, url: "", title: internalTitle(kind), loading: false, error: "" }
            : tab
        )
      );
    },
    [activeId]
  );

  const addTab = useCallback(() => {
    const tab = newTab("home");
    setTabs((prev) => [...prev, tab]);
    setActiveId(tab.id);
  }, []);

  const closeTab = useCallback(
    (id) => {
      const index = tabs.findIndex((tab) => tab.id === id);
      if (index === -1) return;
      const next = tabs.filter((tab) => tab.id !== id);
      if (!next.length) {
        const fresh = newTab("home");
        setTabs([fresh]);
        setActiveId(fresh.id);
        return;
      }
      setTabs(next);
      if (id === activeId) setActiveId(next[Math.max(0, index - 1)].id);
    },
    [tabs, activeId]
  );

  const toggleBookmark = useCallback((url, title) => {
    if (!url) return;
    setBookmarks((prev) => {
      if (prev.some((b) => b.url === url)) return prev.filter((b) => b.url !== url);
      return [
        { id: uid(), url, title: title || prettyUrlTitle(url), folder: "Unsorted", createdAt: Date.now() },
        ...prev,
      ];
    });
  }, []);

  const isBookmarked = useCallback((url) => bookmarks.some((b) => b.url === url), [bookmarks]);

  const removeBookmark = useCallback((id) => {
    setBookmarks((prev) => prev.filter((b) => b.id !== id));
  }, []);

  const moveBookmark = useCallback((id, folder) => {
    setBookmarks((prev) => prev.map((b) => (b.id === id ? { ...b, folder } : b)));
  }, []);

  const addFolder = useCallback((name) => {
    const clean = String(name || "").trim();
    if (!clean) return;
    setSettings((prev) =>
      prev.folders.includes(clean) ? prev : { ...prev, folders: [...prev.folders, clean] }
    );
  }, []);

  const removeFolder = useCallback((folder) => {
    if (folder === "Unsorted") return;
    setSettings((prev) => ({ ...prev, folders: prev.folders.filter((f) => f !== folder) }));
    setBookmarks((prev) => prev.map((b) => (b.folder === folder ? { ...b, folder: "Unsorted" } : b)));
  }, []);

  const removeHistoryEntry = useCallback((id) => {
    setHistory((prev) => prev.filter((h) => h.id !== id));
  }, []);

  const clearHistory = useCallback(() => setHistory([]), []);

  const clearAllData = useCallback(() => {
    setHistory([]);
    setBookmarks([]);
    setSettings((prev) => ({ ...DEFAULT_SETTINGS, theme: prev.theme, accent: prev.accent }));
  }, []);

  const updateSettings = useCallback((patch) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  useEffect(() => {
    setSettings({ ...DEFAULT_SETTINGS, ...loadJSON(STORAGE.settings, {}) });
    setHistory(loadJSON(STORAGE.history, []));
    setBookmarks(loadJSON(STORAGE.bookmarks, []));
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) saveJSON(STORAGE.settings, settings);
  }, [settings, ready]);

  useEffect(() => {
    if (ready) saveJSON(STORAGE.history, history);
  }, [history, ready]);

  useEffect(() => {
    if (ready) saveJSON(STORAGE.bookmarks, bookmarks);
  }, [bookmarks, ready]);

  return {
    tabs,
    activeId,
    activeTab,
    settings,
    history,
    bookmarks,
    setActiveId,
    openUrl,
    openInTab,
    runSearch,
    suggest,
    handlePageLoaded,
    goBack,
    goForward,
    reload,
    goHome,
    openInternal,
    addTab,
    closeTab,
    toggleBookmark,
    isBookmarked,
    removeBookmark,
    moveBookmark,
    addFolder,
    removeFolder,
    removeHistoryEntry,
    clearHistory,
    addHistoryEntry,
    setHistory,
    setBookmarks,
    updateSettings,
    clearAllData,
  };
}

function internalTitle(kind) {
  if (kind === "bookmarks") return "Bookmarks";
  if (kind === "history") return "History";
  if (kind === "settings") return "Settings";
  return "New tab";
}