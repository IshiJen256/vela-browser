export const STORAGE = {
  history: "vela.history",
  bookmarks: "vela.bookmarks",
  settings: "vela.settings",
};

export const ACCENTS = [
  { id: "violet", name: "Violet", light: "255 62% 52%", dark: "258 92% 72%" },
  { id: "ocean", name: "Ocean", light: "214 88% 46%", dark: "205 92% 66%" },
  { id: "emerald", name: "Emerald", light: "160 72% 32%", dark: "158 64% 52%" },
  { id: "amber", name: "Amber", light: "28 92% 46%", dark: "36 100% 62%" },
  { id: "rose", name: "Rose", light: "342 82% 50%", dark: "342 92% 68%" },
];

export const DEFAULT_SETTINGS = {
  theme: "dark",
  accent: "violet",
  homepage: "start",
  homepageUrl: "",
  engine: "duckduckgo",
  suggestions: true,
  saveHistory: true,
  openInNewTab: false,
  folders: ["Unsorted"],
};

export const CATEGORIES = [
  { id: "web", label: "Web" },
  { id: "images", label: "Images" },
  { id: "videos", label: "Videos" },
  { id: "news", label: "News" },
  { id: "education", label: "Education" },
  { id: "games", label: "Games" },
];

export const QUICK_LINKS = [
  { name: "YouTube", url: "https://www.youtube.com" },
  { name: "Wikipedia", url: "https://www.wikipedia.org" },
  { name: "GitHub", url: "https://github.com" },
  { name: "Reddit", url: "https://www.reddit.com" },
  { name: "Gmail", url: "https://mail.google.com" },
  { name: "Netflix", url: "https://www.netflix.com" },
  { name: "Khan Academy", url: "https://www.khanacademy.org" },
  { name: "BBC News", url: "https://www.bbc.com/news" },
];

export function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

export function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function saveJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable */
  }
}

export function hostOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

export function prettyUrl(url) {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, "");
    if (!u.pathname || u.pathname === "/") return u.hostname.replace(/^www\./, "");
    const path = decodeURI(u.pathname);
    return host + (path.length > 42 ? `${path.slice(0, 40)}…` : path);
  } catch {
    return url || "";
  }
}

export function prettyUrlTitle(url) {
  if (!url) return "New tab";
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "");
    const path = parsed.pathname === "/" ? "" : parsed.pathname;
    return `${host}${path}`;
  } catch {
    return String(url);
  }
}

export function faviconFor(url, size = 64) {
  const host = (() => {
    try {
      return new URL(url).hostname;
    } catch {
      return "";
    }
  })();
  if (!host) return "";
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=${size}`;
}

export function normalizeInput(input) {
  const value = String(input || "").trim();
  if (!value) return null;
  if (/^https?:\/\//i.test(value)) return value;
  const looksLikeDomain = /^[\w-]+(\.[\w-]+)+([/?#].*)?$/.test(value) && !/\s/.test(value);
  if (looksLikeDomain) return `https://${value}`;
  return null;
}

export function proxyUrl(url) {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return "";
    return `/api/p/${parsed.protocol.slice(0, -1)}/${parsed.host}${parsed.pathname}${parsed.search}`;
  } catch {
    return "";
  }
}

export function decodeProxyHref(href) {
  if (!href) return null;
  try {
    const parsed = new URL(href, "https://vela.local");
    const match = /^\/api\/p\/(https?)\/([^/]+)(.*)$/i.exec(parsed.pathname);
    if (!match) return null;
    parsed.searchParams.delete("_vela");
    const query = parsed.searchParams.toString();
    return `${match[1]}://${match[2]}${match[3] || "/"}${query ? `?${query}` : ""}`;
  } catch {
    return null;
  }
}

export function hostLabel(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}