import { createFileRoute } from "@tanstack/react-router";
import { emptyOptionalAdResponse, isOptionalAdUrl, stripOptionalAdElements } from "@/lib/proxy-ad-policy";
import { installProxyNetwork } from "@/lib/proxy-network-runtime";
import { installProxyDom } from "@/lib/proxy-dom-runtime";
import { rewriteModuleUrls } from "@/lib/proxy-module-rewrite";

const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
const MAX_TEXT_BYTES = 12 * 1024 * 1024;
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
const CACHE = new Map();
const SKIP_SCHEME = /^(#|data:|blob:|mailto:|tel:|javascript:|about:|sms:|magnet:)/i;

function networkPrelude(base) {
  return `(${installProxyNetwork.toString()})(${JSON.stringify(base.href)},${isOptionalAdUrl.toString()});`;
}

function clientShim(base) {
  return `<script>${networkPrelude(base)}(${installProxyDom.toString()})();</script>`;
}

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function blockedHost(hostname) {
  const host = String(hostname || "").toLowerCase().replace(/\.$/, "");
  if (!host) return true;
  if (host === "localhost" || host === "::1" || host === "0.0.0.0") return true;
  if (/\.(localhost|local|internal|lan|home|corp|intranet)$/.test(host)) return true;
  if (/^127\./.test(host)) return true;
  if (/^10\./.test(host)) return true;
  if (/^192\.168\./.test(host)) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(host)) return true;
  if (/^169\.254\./.test(host)) return true;
  if (host.includes(":") && /^(fc|fd|fe80)/i.test(host)) return true;
  return false;
}

function proxiedPath(absolute) {
  const url = new URL(absolute);
  return `/api/p/${url.protocol.slice(0, -1)}/${url.host}${url.pathname}${url.search}`;
}

function targetFromRequest(requestUrl) {
  const path = requestUrl.pathname.replace(/^\/api\/p\//i, "");
  const match = /^(https?)\/([^/]+)(\/.*)?$/i.exec(path);
  if (!match) return null;

  // Keep signed game/CDN queries byte-for-byte, including %20, + and ordering.
  const query = requestUrl.search.slice(1).split("&")
    .filter((part) => !/^_vela(?:_worker)?=/.test(part)).join("&");

  let url;
  try {
    url = new URL(`${match[1].toLowerCase()}://${match[2]}${match[3] || "/"}${query ? `?${query}` : ""}`);
  } catch {
    return null;
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  if (url.username || url.password) return null;
  if (blockedHost(url.hostname)) return null;
  if (url.host === requestUrl.host) return null;
  return url;
}

function proxiedRef(raw, base) {
  const value = String(raw || "").trim();
  if (!value || SKIP_SCHEME.test(value)) return null;
  try {
    if (value.startsWith("/api/p/")) return value;
    const url = new URL(value, base);
    if (/^https?:$/.test(url.protocol)) return proxiedPath(url.href) + url.hash;
  } catch {
    return null;
  }
  return null;
}

function rewriteCss(css, base) {
  return String(css)
    .replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/gi, (match, quote, raw) => {
      const next = proxiedRef(raw, base);
      return next ? `url(${quote}${next}${quote})` : match;
    })
    .replace(/@import\s+(['"])([^'"]+)\1/gi, (match, quote, raw) => {
      const next = proxiedRef(raw, base);
      return next ? `@import ${quote}${next}${quote}` : match;
    });
}

function rewriteHtml(html, base) {
  const bodies = [];
  // Never run HTML-attribute replacements through executable or JSON scripts.
  let out = stripOptionalAdElements(html, base).replace(/(<script\b[^>]*>)([\s\S]*?)(<\/script\s*>)/gi, (_, open, body, close) => {
    const token = `___VELA_SCRIPT_BODY_${bodies.length}___`;
    bodies.push(/\btype\s*=\s*["']module["']/i.test(open) ? rewriteModuleUrls(body, base) : body);
    return open + token + close;
  });

  out = out.replace(/<meta[^>]+http-equiv=["']?(refresh|content-security-policy)["']?[^>]*>/gi, "");
  out = out.replace(/<base\b[^>]*>/gi, "");
  out = out.replace(/\s(?:integrity|nonce|srcdoc|crossorigin)=("[^"]*"|'[^']*')/gi, "");
  out = out.replace(/\sloading=("[^"]*"|'[^']*')/gi, "");
  out = out.replace(/\starget=("[^"]*"|'[^']*')/gi, "");

  out = out.replace(
    /\s(href|src|action|poster|formaction|data-src|data-original|data-lazy-src|data-bg|manifest)\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/gi,
    (match, attr, quoted, dq, sq, bare) => {
      const raw = String(dq ?? sq ?? bare).replace(/&(?:amp|#38|#x26);/gi, "&");
      const next = proxiedRef(raw, base);
      return next ? ` ${attr}="${escapeHtml(next)}"` : match;
    }
  );

  out = out.replace(/\s(srcset|data-srcset)\s*=\s*("([^"]*)"|'([^']*)')/gi, (match, attr, quoted, dq, sq) => {
    const raw = String(dq ?? sq ?? "");
    if (!raw) return match;
    const rewritten = raw
      .split(",")
      .map((part) => {
        const segments = part.trim().split(/\s+/);
        const target = segments.shift();
        if (!target) return part.trim();
        const next = proxiedRef(target, base);
        return next ? [next, ...segments].join(" ") : part.trim();
      })
      .join(", ");
    return ` ${attr}="${rewritten}"`;
  });

  out = out.replace(/<style\b[^>]*>([\s\S]*?)<\/style>/gi, (match, css) => `<style>${rewriteCss(css, base)}</style>`);

  out = out.replace(/\sstyle\s*=\s*("([^"]*)"|'([^']*)')/gi, (match, quoted, dq, sq) => {
    const css = String(dq ?? sq ?? "");
    if (!/url\(/i.test(css)) return match;
    return ` style="${rewriteCss(css, base)}"`;
  });

  out = out.replace(/<img\b([^>]*)>/gi, (match, attrs) => {
    if (/\ssrc=/i.test(attrs)) return match;
    const lazy = attrs.match(/\s(?:data-src|data-original|data-lazy-src)=("([^"]*)"|'([^']*)'|([^\s>]+))/i);
    if (!lazy) return match;
    const next = proxiedRef(lazy[2] ?? lazy[3] ?? lazy[4], base);
    return next ? `<img${attrs} src="${next}">` : match;
  });

  out = out.replace(/___VELA_SCRIPT_BODY_(\d+)___/g, (_, index) => bodies[Number(index)]);
  const bootstrap = `<base href="${escapeHtml(proxiedPath(base.href))}">${clientShim(base)}`;
  if (/<head[^>]*>/i.test(out)) {
    out = out.replace(/<head([^>]*)>/i, (_, attributes) => `<head${attributes}>${bootstrap}`);
  } else {
    out = bootstrap + out;
  }
  return out;
}

function cacheGet(key) {
  const hit = CACHE.get(key);
  if (!hit) return null;
  if (hit.expires < Date.now()) {
    CACHE.delete(key);
    return null;
  }
  return hit.html;
}

function cacheSet(key, html) {
  if (CACHE.size > 40) CACHE.clear();
  CACHE.set(key, { html, expires: Date.now() + 30000 });
}

function errorPage(message, url, status = 502) {
  const safeUrl = escapeHtml(url);
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Page can’t be opened</title>
<style>
  :root { color-scheme: light dark; }
  * { box-sizing: border-box; }
  body {
    margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center;
    padding: 24px; background: #f6f6f9; color: #14141a;
    font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
  }
  .card {
    width: 100%; max-width: 460px; background: #fff; border: 1px solid #e4e4ec;
    border-radius: 24px; padding: 28px; box-shadow: 0 24px 60px -32px rgba(20,20,26,.35);
  }
  .mark {
    width: 44px; height: 44px; border-radius: 14px; background: #ece9ff;
    display: flex; align-items: center; justify-content: center; color: #5b4cff; font-size: 20px;
  }
  h1 { font-size: 18px; margin: 16px 0 8px; letter-spacing: -.01em; }
  p { font-size: 13px; line-height: 1.6; color: #5c5c6b; margin: 0; }
  code { display: block; margin-top: 12px; font-size: 11px; color: #8a8a99; word-break: break-all; }
  a {
    display: inline-block; margin-top: 20px; padding: 10px 18px; border-radius: 999px;
    background: #5b4cff; color: #fff; font-size: 13px; text-decoration: none; font-weight: 500;
  }
  @media (prefers-color-scheme: dark) {
    body { background: #0a0a10; color: #f2f2f7; }
    .card { background: #12121a; border-color: #23232e; }
    .mark { background: #1c1a33; color: #b3a9ff; }
    p { color: #a3a3b2; }
    code { color: #74748a; }
  }
</style>
</head>
<body data-proxy-error="${escapeHtml(message)}">
  <div class="card">
    <div class="mark">◆</div>
    <h1>This page can’t be shown here</h1>
    <p>${escapeHtml(message)}</p>
    <code>${safeUrl}</code>
    <a href="${safeUrl}" target="_blank" rel="noopener noreferrer">Open it in your browser</a>
  </div>
</body>
</html>`;
  return new Response(html, {
    status,
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
  });
}

async function fetchFollowing(target, selfHost, method, body, headers, depth = 0) {
  if (depth > 6) throw new Error("Too many redirects");
  const response = await fetch(target.href, {
    method,
    body,
    redirect: "manual",
    headers,
  });
  if (response.status >= 300 && response.status < 400) {
    const location = response.headers.get("location");
    if (!location) return { response, url: target };
    let next;
    try {
      next = new URL(location, target);
    } catch {
      return { response, url: target };
    }
    if (next.protocol !== "http:" && next.protocol !== "https:") return { response, url: target };
    if (blockedHost(next.hostname) || next.host === selfHost) throw new Error("Blocked redirect");
    const get = response.status === 303 && method !== "HEAD" || [301, 302].includes(response.status) && method === "POST";
    return fetchFollowing(next, selfHost, get ? "GET" : method, get ? undefined : body, headers, depth + 1);
  }
  return { response, url: target };
}

async function handle(request) {
  const requestUrl = new URL(request.url);
  const target = targetFromRequest(requestUrl);
  if (!target) {
    return errorPage(
      "That address can’t be opened through Vela. Only public websites over http or https are supported.",
      requestUrl.pathname,
      400
    );
  }

  // Ad documents must not execute as first-party proxied pages. The client
  // also short-circuits their requests before browser blockers can reject them.
  if (isOptionalAdUrl(target.href)) return emptyOptionalAdResponse(request, target);

  const method = String(request.method || "GET").toUpperCase();
  const isRead = method === "GET" || method === "HEAD";
  const isWorker = requestUrl.searchParams.get("_vela_worker") === "1";
  const cached = isRead && !isWorker ? cacheGet(target.href) : null;
  if (cached) {
    return new Response(cached, {
      status: 200,
      headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
    });
  }

  const headers = {
    "user-agent": UA,
    "accept-language": "en-US,en;q=0.9",
    "accept-encoding": "identity",
    accept:
      request.headers.get("accept") ||
      "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
  };

  for (const name of ["range", "if-range"]) {
    const value = request.headers.get(name);
    if (value) headers[name] = value;
  }

  let body;
  if (!isRead) {
    const raw = await request.arrayBuffer();
    if (raw.byteLength > MAX_UPLOAD_BYTES) {
      return errorPage("That form submission is too large for Vela.", target.href, 413);
    }
    body = raw.byteLength ? raw : undefined;
    headers["content-type"] =
      request.headers.get("content-type") || "application/x-www-form-urlencoded";
  }

  let response;
  let resolvedTarget;
  try {
    ({ response, url: resolvedTarget } = await fetchFollowing(target, requestUrl.host, method, body, headers));
  } catch {
    return errorPage(
      "The website didn’t respond. It may be offline or refusing proxy requests.",
      target.href,
      502
    );
  }

  const type = (response.headers.get("content-type") || "").toLowerCase();
  const isHtml = type.includes("text/html") || type.includes("application/xhtml");
  const isCss = type.includes("text/css");
  const isScript = /(?:javascript|ecmascript)/.test(type) || /\.(?:m?js)$/i.test(resolvedTarget.pathname);

  if ((!isHtml && !isCss && !isScript && !isWorker) || !response.ok || method === "HEAD") {
    const assetHeaders = {
      "content-type": type || "application/octet-stream",
      "cache-control": "public, max-age=300",
      "x-robots-tag": "noindex",
      "access-control-allow-origin": "*",
    };
    // Stream game binaries untouched, with their encoding and range metadata.
    for (const name of ["content-encoding", "content-length", "content-range", "accept-ranges", "etag", "last-modified"]) {
      const value = response.headers.get(name);
      if (value) assetHeaders[name] = value;
    }
    if (/\.wasm$/i.test(resolvedTarget.pathname)) assetHeaders["content-type"] = "application/wasm";

    return new Response(method === "HEAD" || [204, 205, 304].includes(response.status) ? null : response.body, {
      status: response.status,
      headers: assetHeaders,
    });
  }

  const buffer = await response.arrayBuffer();
  if (buffer.byteLength > MAX_TEXT_BYTES) {
    return errorPage("This page is too large to open inside Vela.", target.href, 502);
  }

  const charset = (type.match(/charset=([^;]+)/)?.[1] || "utf-8").trim();
  let text;
  try {
    text = new TextDecoder(charset).decode(buffer);
  } catch {
    text = new TextDecoder("utf-8").decode(buffer);
  }

  if (isScript || isWorker) {
    const script = (isWorker ? networkPrelude(resolvedTarget) : "") + rewriteModuleUrls(text, resolvedTarget);
    return new Response(script, {
      status: 200,
      headers: { "content-type": "application/javascript; charset=utf-8", "cache-control": "no-store", "access-control-allow-origin": "*" },
    });
  }

  if (isCss) {
    return new Response(rewriteCss(text, resolvedTarget), {
      status: 200,
      headers: { "content-type": "text/css; charset=utf-8", "cache-control": "public, max-age=300" },
    });
  }

  if (!response.ok && response.status >= 400 && text.length < 600) {
    return errorPage(`The website returned an error (${response.status}).`, target.href, 502);
  }

  const html = rewriteHtml(text, resolvedTarget);
  if (isRead && response.ok) cacheSet(target.href, html);

  return new Response(method === "HEAD" ? null : html, {
    status: 200,
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" },
  });
}

export const Route = createFileRoute("/api/p/$")({
  server: {
    handlers: {
      GET: async ({ request }) => handle(request),
      HEAD: async ({ request }) => handle(request),
      POST: async ({ request }) => handle(request),
      PUT: async ({ request }) => handle(request),
      PATCH: async ({ request }) => handle(request),
      DELETE: async ({ request }) => handle(request),
    },
  },
});