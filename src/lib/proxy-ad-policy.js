// Only dedicated advertising hosts, never game publishers or asset CDNs.
export function isOptionalAdUrl(value, base = "https://vela.invalid/") {
  try {
    const url = new URL(String(value), base);
    const proxied = /^\/api\/p\/https?\/([^/]+)(?:\/|$)/i.exec(url.pathname);
    const host = (proxied ? new URL(`https://${proxied[1]}`).hostname : url.hostname)
      .toLowerCase().replace(/\.$/, "");
    return /(^|\.)(doubleclick\.net|googlesyndication\.com|googleadservices\.com|googletagservices\.com)$/.test(host);
  } catch {
    return false;
  }
}

export function stripOptionalAdElements(html, base) {
  return String(html).replace(/<(script|iframe)\b([^>]*)>[\s\S]*?<\/\1\s*>/gi, (element, tag, attributes) => {
    const src = /(?:^|\s)src\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(attributes);
    return src && isOptionalAdUrl(src[1] ?? src[2] ?? src[3], base.href) ? "" : element;
  });
}

export function emptyOptionalAdResponse(request, target) {
  const destination = request.headers.get("sec-fetch-dest") || "";
  const headers = { "cache-control": "no-store", "x-robots-tag": "noindex" };
  let body = "";
  if (destination === "script" || /\.(?:m?js)$/i.test(target.pathname)) {
    headers["content-type"] = "application/javascript; charset=utf-8";
  } else if (["document", "iframe", "frame"].includes(destination) || target.searchParams.get("output") === "html") {
    headers["content-type"] = "text/html; charset=utf-8";
    body = "<!doctype html><html><head><title></title></head><body></body></html>";
  } else {
    return new Response(null, { status: 204, headers });
  }
  return new Response(request.method === "HEAD" ? null : body, { status: 200, headers });
}