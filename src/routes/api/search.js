import { createFileRoute } from "@tanstack/react-router";

const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

const HEADERS = {
  "user-agent": UA,
  "accept-language": "en-US,en;q=0.9",
  accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
};

async function fetchWithTimeout(url, options = {}, ms = 8000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function decodeEntities(text) {
  return String(text || "")
    .replace(/<!\[CDATA\[|\]\]>/g, "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(Number(dec)))
    .replace(/\s+/g, " ")
    .trim();
}

function hostOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

function decodeRedirect(href) {
  try {
    const parsed = new URL(href, "https://duckduckgo.com");
    const target = parsed.searchParams.get("uddg");
    return target ? decodeURIComponent(target) : parsed.href;
  } catch {
    return null;
  }
}

function parseDuckDuckGoLite(html) {
  const results = [];
  const anchorRe = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi;
  let match;
  while ((match = anchorRe.exec(html))) {
    const attrs = match[1];
    if (!/result-link/i.test(attrs)) continue;
    const href = attrs.match(/href\s*=\s*"([^"]*)"/i)?.[1] || attrs.match(/href\s*=\s*'([^']*)'/i)?.[1];
    const url = href ? decodeRedirect(href) : null;
    if (!url || !/^https?:\/\//i.test(url)) continue;
    const title = decodeEntities(match[2]);
    if (!title) continue;
    results.push({ title, url, description: "", host: hostOf(url) });
  }
  const snippetRe = /class\s*=\s*'?result-snippet'?[^>]*>([\s\S]*?)<\/td>/gi;
  let index = 0;
  let snippet;
  while ((snippet = snippetRe.exec(html))) {
    if (results[index]) results[index].description = decodeEntities(snippet[1]);
    index += 1;
  }
  return results;
}

function parseDuckDuckGoHtml(html) {
  const results = [];
  const snippets = [];
  const snippetRe = /class="[^"]*result__snippet[^"]*"[^>]*>([\s\S]*?)<\/(?:a|div|td)>/gi;
  let match;
  while ((match = snippetRe.exec(html))) snippets.push(decodeEntities(match[1]));

  const anchorRe = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi;
  let index = 0;
  while ((match = anchorRe.exec(html))) {
    const attrs = match[1];
    if (!/result__a/.test(attrs)) continue;
    const href = attrs.match(/href\s*=\s*"([^"]*)"/i)?.[1] || attrs.match(/href\s*=\s*'([^']*)'/i)?.[1];
    const url = href ? decodeRedirect(href) : null;
    if (!url || !/^https?:\/\//i.test(url)) continue;
    const title = decodeEntities(match[2]);
    if (!title) continue;
    results.push({ title, url, description: snippets[index] || "", host: hostOf(url) });
    index += 1;
  }
  return results;
}

function parseMojeek(html) {
  const results = [];
  const itemRe = /<li[^>]*>([\s\S]*?)<\/li>/gi;
  let match;
  while ((match = itemRe.exec(html))) {
    const block = match[1];
    const link =
      block.match(/<a[^>]+class="[^"]*\btitle\b[^"]*"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i) ||
      block.match(/<a[^>]+href="([^"]+)"[^>]*class="[^"]*\btitle\b[^"]*"[^>]*>([\s\S]*?)<\/a>/i);
    if (!link) continue;
    const url = link[1];
    if (!/^https?:\/\//i.test(url)) continue;
    const description =
      block.match(/<p[^>]*class="[^"]*\bs\b[^"]*"[^>]*>([\s\S]*?)<\/p>/i)?.[1] || "";
    results.push({
      title: decodeEntities(link[2]),
      url,
      description: decodeEntities(description),
      host: hostOf(url),
    });
  }
  return results;
}

function isAd(url) {
  try {
    const parsed = new URL(url);
    if (/(^|\.)duckduckgo\.com$/i.test(parsed.hostname)) return true;
    if (/(^|\.)bing\.com$/i.test(parsed.hostname)) return true;
    if (/(^|\.)googleadservices\.com$/i.test(parsed.hostname)) return true;
    return false;
  } catch {
    return true;
  }
}

function tidy(results) {
  const seen = new Set();
  return results.filter((item) => {
    if (!item.url || isAd(item.url)) return false;
    if (seen.has(item.url)) return false;
    seen.add(item.url);
    return true;
  });
}

function unwrapBing(url) {
  try {
    const parsed = new URL(url);
    if (/(^|\.)bing\.com$/i.test(parsed.hostname)) {
      const target = parsed.searchParams.get("url");
      if (target && /^https?:\/\//i.test(target)) return target;
    }
    return parsed.href;
  } catch {
    return url;
  }
}

function parseRss(xml) {
  const results = [];
  const itemRe = /<item>([\s\S]*?)<\/item>/gi;
  let match;
  while ((match = itemRe.exec(xml))) {
    const block = match[1];
    const title = block.match(/<title>([\s\S]*?)<\/title>/i)?.[1] || "";
    const link = block.match(/<link>([\s\S]*?)<\/link>/i)?.[1] || "";
    const description = block.match(/<description>([\s\S]*?)<\/description>/i)?.[1] || "";
    const url = unwrapBing(decodeEntities(link));
    if (!url || !/^https?:\/\//i.test(url)) continue;
    results.push({
      title: decodeEntities(title) || hostOf(url),
      url,
      description: decodeEntities(description),
      host: hostOf(url),
    });
  }
  return results;
}

async function searchBingRss(query) {
  const res = await fetchWithTimeout(
    `https://www.bing.com/search?q=${encodeURIComponent(query)}&format=rss`,
    { headers: HEADERS }
  );
  return tidy(parseRss(await res.text()));
}

async function searchWeb(query, engine) {
  const engines =
    engine === "mojeek"
      ? ["mojeek", "duckduckgo", "bing"]
      : engine === "bing"
      ? ["bing", "duckduckgo", "mojeek"]
      : ["duckduckgo", "bing", "mojeek"];
  for (const name of engines) {
    try {
      if (name === "bing") {
        const results = await searchBingRss(query);
        if (results.length) return { results, engine: "Bing" };
      } else if (name === "duckduckgo") {
        const lite = await fetchWithTimeout(`https://lite.duckduckgo.com/lite/?q=${encodeURIComponent(query)}`, {
          headers: HEADERS,
        });
        const liteHtml = await lite.text();
        const liteResults = tidy(parseDuckDuckGoLite(liteHtml));
        if (liteResults.length) return { results: liteResults, engine: "DuckDuckGo" };

        const htmlRes = await fetch(`https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`, {
          headers: HEADERS,
        });
        const htmlResults = tidy(parseDuckDuckGoHtml(await htmlRes.text()));
        if (htmlResults.length) return { results: htmlResults, engine: "DuckDuckGo" };
      } else {
        const res = await fetch(`https://www.mojeek.com/search?q=${encodeURIComponent(query)}`, {
          headers: HEADERS,
        });
        const results = tidy(parseMojeek(await res.text()));
        if (results.length) return { results, engine: "Mojeek" };
      }
    } catch {
      // try the next engine
    }
  }
  return { results: [], engine: "" };
}

async function searchImages(query) {
  try {
    const landing = await fetch(
      `https://duckduckgo.com/?q=${encodeURIComponent(query)}&iax=images&ia=images`,
      { headers: HEADERS }
    );
    const landingHtml = await landing.text();
    const vqd =
      landingHtml.match(/vqd=["']?([\d-]+)["']?/)?.[1] || landingHtml.match(/vqd=([\d-]+)/)?.[1];
    if (!vqd) return [];
    const res = await fetch(
      `https://duckduckgo.com/i.js?l=us-en&o=json&q=${encodeURIComponent(query)}&vqd=${vqd}&f=,,,&p=1`,
      {
        headers: {
          ...HEADERS,
          referer: "https://duckduckgo.com/",
          accept: "application/json",
        },
      }
    );
    const data = await res.json();
    const list = Array.isArray(data?.results) ? data.results : [];
    return list.slice(0, 36).map((item) => ({
      title: decodeEntities(item.title) || hostOf(item.url),
      url: unwrapBing(item.url),
      description: "",
      host: hostOf(item.url),
      image: item.image,
      thumbnail: item.thumbnail,
    }));
  } catch {
    return [];
  }
}

async function searchNews(query) {
  try {
    const res = await fetch(
      `https://www.bing.com/news/search?q=${encodeURIComponent(query)}&format=RSS`,
      { headers: HEADERS }
    );
    return parseRss(await res.text()).slice(0, 30);
  } catch {
    return [];
  }
}

async function searchVideos(query) {
  try {
    const res = await fetch(
      `https://www.bing.com/videos/search?q=${encodeURIComponent(query)}&format=RSS`,
      { headers: HEADERS }
    );
    return tidy(parseRss(await res.text())).slice(0, 24);
  } catch {
    return [];
  }
}

export const Route = createFileRoute("/api/search")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const query = String(url.searchParams.get("q") || "").trim().slice(0, 200);
        const category = String(url.searchParams.get("category") || "web");
        const engine = String(url.searchParams.get("engine") || "duckduckgo");

        if (!query) {
          return Response.json({ results: [], note: "", engine: "", query, category });
        }

        let payload = { results: [], engine: "", note: "" };

        if (category === "images") {
          const images = await searchImages(query);
          if (images.length) payload = { results: images, engine: "DuckDuckGo Images", note: "" };
        } else if (category === "news") {
          const news = await searchNews(query);
          if (news.length) payload = { results: news, engine: "Bing News", note: "" };
        } else if (category === "videos") {
          const videos = await searchVideos(query);
          if (videos.length) payload = { results: videos, engine: "Bing Videos", note: "" };
        }

        if (!payload.results.length) {
          const refined =
            category === "education"
              ? `${query} tutorial course`
              : category === "games"
              ? `${query} game`
              : category === "videos"
              ? `${query} video`
              : category === "news"
              ? `${query} news`
              : query;
          const web = await searchWeb(refined, engine);
          payload = {
            results: web.results,
            engine: web.engine,
            note: web.results.length
              ? category === "images"
                ? "Showing web pages for this image search."
                : ""
              : "No results came back. Try a different wording.",
          };
        }

        return Response.json({ ...payload, query, category });
      },
    },
  },
});