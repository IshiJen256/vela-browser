// Relative imports already resolve under the path-based proxy. Only map
// absolute module specifiers, without evaluating or changing game logic.
export function rewriteModuleUrls(source, base) {
  return source.replace(/(\b(?:from|import)\s*|\bimport\s*\(\s*)(["'])([^"'\r\n]+)\2/g, (match, start, quote, specifier) => {
    if (!/^(?:https?:\/\/|\/)/i.test(specifier) || specifier.startsWith("/api/p/")) return match;
    const url = new URL(specifier, base);
    return `${start}${quote}/api/p/${url.protocol.slice(0, -1)}/${url.host}${url.pathname}${url.search}${url.hash}${quote}`;
  });
}