import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import TabStrip from "@/components/browser/TabStrip";
import Toolbar from "@/components/browser/Toolbar";
import StartPage from "@/components/browser/StartPage";
import SearchResults from "@/components/browser/SearchResults";
import ProxyView from "@/components/browser/ProxyView";
import BookmarksPage from "@/components/browser/BookmarksPage";
import HistoryPage from "@/components/browser/HistoryPage";
import SettingsPage from "@/components/browser/SettingsPage";
import { useBrowser } from "@/hooks/useBrowser";
import { ACCENTS, normalizeInput } from "@/lib/browser-utils";

export default function BrowserApp() {
  const browser = useBrowser();
  const { tabs, activeId, activeTab, settings } = browser;
  const [suggestions, setSuggestions] = useState([]);

  useEffect(() => {
    const root = document.documentElement;
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const dark = settings.theme === "dark" || (settings.theme === "system" && prefersDark);
    root.classList.toggle("dark", dark);
    const accent = ACCENTS.find((item) => item.id === settings.accent) || ACCENTS[0];
    root.style.setProperty("--primary", dark ? accent.dark : accent.light);
    root.style.setProperty("--ring", dark ? accent.dark : accent.light);
  }, [settings.theme, settings.accent]);

  useEffect(() => {
    if (!settings.suggestions) {
      setSuggestions([]);
      return;
    }
    let cancelled = false;
    browser
      .suggest("")
      .then((items) => {
        if (!cancelled) setSuggestions(items);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [settings.suggestions, browser.suggest]);

  const handleSuggest = useCallback(
    (term) => {
      if (!settings.suggestions) {
        setSuggestions([]);
        return;
      }
      browser.suggest(term).then(setSuggestions).catch(() => setSuggestions([]));
    },
    [settings.suggestions, browser.suggest]
  );

  const handleGo = (input) => {
    const url = normalizeInput(input);
    if (url) browser.openUrl(url);
    else browser.runSearch(input, "web");
  };

  const toggleTheme = () => {
    browser.updateSettings({ theme: settings.theme === "dark" ? "light" : "dark" });
  };

  const openExternal = () => {
    if (activeTab?.url) window.open(activeTab.url, "_blank", "noopener,noreferrer");
  };

  const openInVela = (url) => {
    browser.openUrl(url);
  };

  if (!activeTab) return null;

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-background text-foreground">
      <header className="chrome-glass sticky top-0 z-30 border-b border-border/60">
        <TabStrip
          tabs={tabs}
          activeId={activeTab.id}
          onSelect={browser.setActiveId}
          onClose={browser.closeTab}
          onNew={browser.addTab}
        />
        <Toolbar
          tab={activeTab}
          canBack={activeTab.back.length > 0}
          canForward={activeTab.forward.length > 0}
          onBack={browser.goBack}
          onForward={browser.goForward}
          onReload={browser.reload}
          onHome={browser.goHome}
          onGo={handleGo}
          onCopy={async () => {
            if (!activeTab.url) return false;
            try {
              await navigator.clipboard.writeText(activeTab.url);
              return true;
            } catch {
              return false;
            }
          }}
          isBookmarked={browser.isBookmarked(activeTab.url)}
          onToggleBookmark={() => browser.toggleBookmark(activeTab.url, activeTab.title)}
          onInternal={(kind) => browser.openInternal(kind === "search" ? "home" : kind, { newTab: true })}
          onNewTab={browser.addTab}
          onOpenExternal={openExternal}
          theme={settings.theme === "dark" ? "dark" : "light"}
          onToggleTheme={toggleTheme}
        />
      </header>

      <main className="relative min-h-0 flex-1">
        {tabs.map((tab) => (
          <div
            key={tab.id}
            className={tab.id === activeTab.id ? "h-full w-full" : "hidden"}
            aria-hidden={tab.id !== activeTab.id}
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={`${tab.id}-${tab.kind}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
                className="h-full w-full"
              >
                {tab.kind === "home" && (
                  <StartPage
                    onSearch={(term, category) => browser.runSearch(term, category || "web")}
                    onGo={handleGo}
                    onOpen={openInVela}
                    onSuggest={handleSuggest}
                    suggestions={suggestions}
                    history={browser.history}
                    bookmarks={browser.bookmarks}
                  />
                )}
                {tab.kind === "search" && (
                  <SearchResults
                    tab={tab}
                    onSearch={(term, category) => browser.runSearch(term, category || "web")}
                    onCategory={(category) => browser.runSearch(tab.query, category)}
                    onOpen={openInVela}
                  />
                )}
                {tab.kind === "page" && (
                  <ProxyView
                    tab={tab}
                    onLoaded={(url, title, ok) => browser.handlePageLoaded(tab.id, url, title, ok)}
                    onRetry={browser.reload}
                    onOpenExternal={openExternal}
                  />
                )}
                {tab.kind === "bookmarks" && (
                  <BookmarksPage
                    bookmarks={browser.bookmarks}
                    folders={settings.folders}
                    onOpen={openInVela}
                    onRemove={browser.removeBookmark}
                    onMove={browser.moveBookmark}
                    onAddFolder={browser.addFolder}
                    onRemoveFolder={browser.removeFolder}
                  />
                )}
                {tab.kind === "history" && (
                  <HistoryPage
                    history={browser.history}
                    onOpen={openInVela}
                    onRemove={browser.removeHistoryEntry}
                    onClear={browser.clearHistory}
                  />
                )}
                {tab.kind === "settings" && (
                  <SettingsPage
                    settings={settings}
                    onChange={browser.updateSettings}
                    historyCount={browser.history.length}
                    bookmarkCount={browser.bookmarks.length}
                    onClearData={browser.clearAllData}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        ))}
      </main>
    </div>
  );
}